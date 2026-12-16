"""
Socket.IO Live Chat Event Handlers, Presence Tracking, and Moderation.

Implements join_channel, leave_channel, typing_start, typing_stop, and
moderated send_message events with in-memory channel presence tracking,
per-user WebSocket rate limiting, and 100-message rolling DB retention.
"""

import time
import uuid
from collections import deque
from typing import Any

import socketio
from pydantic import ValidationError
from sqlalchemy import select

from app.models.profile import Profile
from app.realtime.socket_server import SessionFactory
from app.schemas.chat import ChannelActionPayload, SendMessagePayload
from app.services.chat_service import get_channel_by_slug, save_chat_message
from app.services.moderation import moderate_content

# Maximum live chat messages allowed per user within the sliding window
SOCKET_RATE_LIMIT_MAX_MESSAGES = 20

# Sliding window duration in seconds for per-user WebSocket rate limiting
SOCKET_RATE_LIMIT_WINDOW_SECONDS = 60.0


# In-memory tracker mapping channel rooms to active socket/user memberships
class ChannelPresenceTracker:
    def __init__(self) -> None:
        # Maps channel_slug -> {sid: user_id}
        self._channels: dict[str, dict[str, str]] = {}
        # Maps sid -> set of joined channel slugs for fast disconnect cleanup
        self._sid_channels: dict[str, set[str]] = {}

    # Record a socket joining a channel and return unique online user count
    def join(self, sid: str, user_id: str, channel_slug: str) -> int:
        room = self._channels.setdefault(channel_slug, {})
        room[sid] = user_id
        self._sid_channels.setdefault(sid, set()).add(channel_slug)
        return self.online_count(channel_slug)

    # Remove a socket from a single channel and return updated unique user count
    def leave(self, sid: str, channel_slug: str) -> int:
        room = self._channels.get(channel_slug)
        if room is not None:
            room.pop(sid, None)
            if not room:
                self._channels.pop(channel_slug, None)
        joined = self._sid_channels.get(sid)
        if joined is not None:
            joined.discard(channel_slug)
            if not joined:
                self._sid_channels.pop(sid, None)
        return self.online_count(channel_slug)

    # Remove a disconnected socket from all channels and return affected counts
    def disconnect(self, sid: str) -> list[tuple[str, int]]:
        joined = list(self._sid_channels.pop(sid, set()))
        updates: list[tuple[str, int]] = []
        for slug in joined:
            count = self.leave(sid, slug)
            updates.append((slug, count))
        return updates

    # Return True if the given socket is currently a member of the channel
    def is_in_channel(self, sid: str, channel_slug: str) -> bool:
        return channel_slug in self._sid_channels.get(sid, set())

    # Return the count of distinct authenticated users currently in a channel
    def online_count(self, channel_slug: str) -> int:
        room = self._channels.get(channel_slug)
        return len(set(room.values())) if room else 0


# In-memory sliding-window rate limiter protecting Socket.IO send_message
class SocketRateLimiter:
    def __init__(
        self,
        max_messages: int = SOCKET_RATE_LIMIT_MAX_MESSAGES,
        window_seconds: float = SOCKET_RATE_LIMIT_WINDOW_SECONDS,
    ) -> None:
        self._max_messages = max_messages
        self._window_seconds = window_seconds
        self._timestamps: dict[str, deque[float]] = {}

    # Return True if the user is within the rate limit, False if throttled
    def allow(self, user_id: str) -> bool:
        now = time.monotonic()
        cutoff = now - self._window_seconds
        bucket = self._timestamps.setdefault(user_id, deque())
        while bucket and bucket[0] < cutoff:
            bucket.popleft()
        if len(bucket) >= self._max_messages:
            return False
        bucket.append(now)
        return True


# Emit a standardized chat error exclusively to the triggering socket
async def _emit_chat_error(sio: socketio.AsyncServer, sid: str, reason: str) -> None:
    await sio.emit("moderation_error", {"reason": reason}, to=sid)


# Register all real-time chat event handlers on a Socket.IO AsyncServer
def register_chat_handlers(
    sio: socketio.AsyncServer,
    session_factory: SessionFactory,
    presence: ChannelPresenceTracker,
    rate_limiter: SocketRateLimiter,
) -> None:
    # Join a preset chat channel room and broadcast updated presence count
    @sio.on("join_channel")
    async def handle_join_channel(sid: str, data: dict[str, Any] | None) -> dict[str, Any]:
        try:
            payload = ChannelActionPayload.model_validate(data or {})
        except ValidationError:
            return {"ok": False, "error": "Invalid channel_slug."}

        session = await sio.get_session(sid)
        async with session_factory() as db:
            channel = await get_channel_by_slug(db, payload.channel_slug)
        if channel is None:
            return {"ok": False, "error": "Chat channel not found."}

        await sio.enter_room(sid, channel.slug)
        online_count = presence.join(sid, str(session["user_id"]), channel.slug)
        await sio.emit(
            "presence_update",
            {"channel_slug": channel.slug, "online_count": online_count},
            room=channel.slug,
        )
        return {"ok": True, "channel_slug": channel.slug, "online_count": online_count}

    # Leave a chat channel room and broadcast updated presence count
    @sio.on("leave_channel")
    async def handle_leave_channel(sid: str, data: dict[str, Any] | None) -> dict[str, Any]:
        try:
            payload = ChannelActionPayload.model_validate(data or {})
        except ValidationError:
            return {"ok": False, "error": "Invalid channel_slug."}

        slug = payload.channel_slug.lower()
        was_member = presence.is_in_channel(sid, slug)
        await sio.leave_room(sid, slug)
        online_count = presence.leave(sid, slug)
        if was_member:
            await sio.emit(
                "presence_update",
                {"channel_slug": slug, "online_count": online_count},
                room=slug,
            )
        return {"ok": True, "channel_slug": slug, "online_count": online_count}

    # Broadcast typing indicator to other peers in the joined channel
    @sio.on("typing_start")
    async def handle_typing_start(sid: str, data: dict[str, Any] | None) -> None:
        try:
            payload = ChannelActionPayload.model_validate(data or {})
        except ValidationError:
            return
        slug = payload.channel_slug.lower()
        if not presence.is_in_channel(sid, slug):
            return
        session = await sio.get_session(sid)
        await sio.emit(
            "user_typing",
            {
                "channel_slug": slug,
                "user_id": session["user_id"],
                "full_name": session["full_name"],
            },
            room=slug,
            skip_sid=sid,
        )

    # Clear typing indicator for other peers in the joined channel
    @sio.on("typing_stop")
    async def handle_typing_stop(sid: str, data: dict[str, Any] | None) -> None:
        try:
            payload = ChannelActionPayload.model_validate(data or {})
        except ValidationError:
            return
        slug = payload.channel_slug.lower()
        if not presence.is_in_channel(sid, slug):
            return
        session = await sio.get_session(sid)
        await sio.emit(
            "user_stopped_typing",
            {"channel_slug": slug, "user_id": session["user_id"]},
            room=slug,
            skip_sid=sid,
        )

    # Moderate, persist (with 100-message pruning), and broadcast a chat message
    @sio.on("send_message")
    async def handle_send_message(sid: str, data: dict[str, Any] | None) -> dict[str, Any]:
        try:
            payload = SendMessagePayload.model_validate(data or {})
        except ValidationError:
            await _emit_chat_error(sio, sid, "Message cannot be empty or exceed 2000 characters.")
            return {"ok": False, "code": "VALIDATION_ERROR"}

        session = await sio.get_session(sid)
        user_id_str = str(session["user_id"])

        # Enforce per-user Socket.IO rate limiting before moderation/DB writes
        if not rate_limiter.allow(user_id_str):
            await _emit_chat_error(sio, sid, "You are sending messages too quickly. Please wait.")
            return {"ok": False, "code": "RATE_LIMITED"}

        # Run dual-layer moderation (local English/Bangla slang + Gemini)
        moderation = await moderate_content(payload.content)
        if not moderation.allowed:
            reason = f"Your message was blocked by community moderation: {moderation.reason}"
            await _emit_chat_error(sio, sid, reason)
            return {"ok": False, "code": "MODERATION_BLOCKED", "reason": reason}

        # Persist message, prune older rows beyond 100, and broadcast to channel
        async with session_factory() as db:
            channel = await get_channel_by_slug(db, payload.channel_slug)
            if channel is None:
                await _emit_chat_error(sio, sid, "Chat channel not found.")
                return {"ok": False, "code": "CHANNEL_NOT_FOUND"}

            profile_row = await db.execute(
                select(Profile).where(Profile.id == uuid.UUID(user_id_str))
            )
            sender = profile_row.scalar_one_or_none()
            if sender is None:
                await _emit_chat_error(sio, sid, "Authenticated user profile not found.")
                return {"ok": False, "code": "PROFILE_NOT_FOUND"}

            saved = await save_chat_message(db, channel, sender, payload.content)

        serialized = saved.model_dump(mode="json")
        await sio.emit("new_message", serialized, room=channel.slug)
        return {"ok": True, "message": serialized}
