"""
Real-Time Chat REST, 100-Message Retention, and Socket.IO Integration Tests.

Verifies preset channel listing, cursor pagination, strict 100-message rolling
retention per channel, Socket.IO JWT handshake authentication, presence/typing
events, dual-layer chat moderation, and WebSocket rate limiting.
"""

from collections.abc import Callable
from datetime import timedelta
from typing import Any

import pytest
from httpx import AsyncClient
from socketio.exceptions import ConnectionRefusedError
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.chat import CHAT_MAX_MESSAGES_PER_CHANNEL, ChatMessage
from app.models.profile import Profile
from app.realtime.chat_handlers import (
    ChannelPresenceTracker,
    SocketRateLimiter,
    register_chat_handlers,
)
from app.realtime.socket_server import authenticate_socket_handshake
from app.services.chat_service import get_channel_by_slug, save_chat_message
from tests.conftest import make_jwt


# Lightweight async context manager wrapping a shared pytest AsyncSession
class _SharedSessionContext:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def __aenter__(self) -> AsyncSession:
        return self._session

    async def __aexit__(self, *args: object) -> None:
        return None


# Minimal fake Socket.IO AsyncServer capturing rooms, sessions, and emitted events
class _FakeSocketServer:
    def __init__(self) -> None:
        self.handlers: dict[str, Callable[..., Any]] = {}
        self.sessions: dict[str, dict[str, Any]] = {}
        self.rooms: dict[str, set[str]] = {}
        self.emitted: list[dict[str, Any]] = []

    # Register an event handler by name
    def on(self, event_name: str) -> Callable[[Callable[..., Any]], Callable[..., Any]]:
        def decorator(fn: Callable[..., Any]) -> Callable[..., Any]:
            self.handlers[event_name] = fn
            return fn

        return decorator

    # Retrieve the stored authenticated session for a socket ID
    async def get_session(self, sid: str) -> dict[str, Any]:
        return self.sessions[sid]

    # Add a socket ID to a room
    async def enter_room(self, sid: str, room: str) -> None:
        self.rooms.setdefault(room, set()).add(sid)

    # Remove a socket ID from a room
    async def leave_room(self, sid: str, room: str) -> None:
        self.rooms.get(room, set()).discard(sid)

    # Record an emitted Socket.IO event for test assertions
    async def emit(
        self,
        event: str,
        data: Any,
        *,
        room: str | None = None,
        to: str | None = None,
        skip_sid: str | None = None,
    ) -> None:
        self.emitted.append(
            {"event": event, "data": data, "room": room, "to": to, "skip_sid": skip_sid}
        )


# Verify GET /chat/channels lists all 4 presets and enforces auth
async def test_chat_channels_list_and_auth(client: AsyncClient) -> None:
    unauth = await client.get("/api/v1/chat/channels")
    assert unauth.status_code == 401

    _, token = make_jwt(email="chat1@campus.edu", full_name="Chat User")
    resp = await client.get(
        "/api/v1/chat/channels",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 200
    slugs = [item["slug"] for item in resp.json()]
    assert slugs == ["general", "academics", "campus-life", "help"]


# Verify strict 100-message rolling retention per channel and cursor pagination
async def test_100_message_rolling_retention_and_cursor_pagination(
    client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    user_id, token = make_jwt(email="pruner@campus.edu", full_name="Pruner User")
    headers = {"Authorization": f"Bearer {token}"}
    assert (await client.get("/api/v1/profiles/me", headers=headers)).status_code == 200

    sender = (await db_session.execute(select(Profile).where(Profile.id == user_id))).scalar_one()
    general = await get_channel_by_slug(db_session, "general")
    academics = await get_channel_by_slug(db_session, "academics")
    assert general is not None and academics is not None

    # Save 3 messages in #academics (must remain untouched by #general pruning)
    for idx in range(1, 4):
        await save_chat_message(db_session, academics, sender, f"Academic msg {idx}")

    # Save 105 messages in #general; only the latest 100 must remain
    for idx in range(1, 106):
        await save_chat_message(db_session, general, sender, f"General msg {idx}")

    general_count = (
        await db_session.execute(
            select(func.count(ChatMessage.id)).where(ChatMessage.channel_id == general.id)
        )
    ).scalar_one()
    academics_count = (
        await db_session.execute(
            select(func.count(ChatMessage.id)).where(ChatMessage.channel_id == academics.id)
        )
    ).scalar_one()
    assert general_count == CHAT_MAX_MESSAGES_PER_CHANNEL
    assert academics_count == 3

    # Verify REST history returns messages 6..105 in chronological order across cursor pages
    page1 = await client.get(
        "/api/v1/chat/channels/general/messages?limit=60",
        headers=headers,
    )
    assert page1.status_code == 200
    p1 = page1.json()
    assert len(p1["items"]) == 60
    assert p1["items"][0]["content"] == "General msg 46"
    assert p1["items"][-1]["content"] == "General msg 105"
    assert p1["has_more"] is True and p1["next_cursor"] is not None

    page2 = await client.get(
        f"/api/v1/chat/channels/general/messages?limit=60&cursor={p1['next_cursor']}",
        headers=headers,
    )
    assert page2.status_code == 200
    p2 = page2.json()
    assert len(p2["items"]) == 40
    assert p2["items"][0]["content"] == "General msg 6"
    assert p2["items"][-1]["content"] == "General msg 45"
    assert p2["has_more"] is False

    # Unknown channel and malformed cursor return 404 and 400 respectively
    assert (
        await client.get("/api/v1/chat/channels/nonexistent/messages", headers=headers)
    ).status_code == 404
    assert (
        await client.get("/api/v1/chat/channels/general/messages?cursor=bad", headers=headers)
    ).status_code == 400


# Verify Socket.IO handshake rejects missing/expired/tampered JWTs and accepts valid ones
async def test_socket_handshake_jwt_authentication(db_session: AsyncSession) -> None:
    session_factory = lambda: _SharedSessionContext(db_session)  # noqa: E731

    # Missing token fails
    with pytest.raises(ConnectionRefusedError):
        await authenticate_socket_handshake({}, None, session_factory=session_factory)

    # Expired token fails
    _, expired_token = make_jwt(email="exp@campus.edu", expires_delta=timedelta(minutes=-5))
    with pytest.raises(ConnectionRefusedError):
        await authenticate_socket_handshake(
            {}, {"token": expired_token}, session_factory=session_factory
        )

    # Tampered signature fails
    _, bad_token = make_jwt(email="bad@campus.edu", secret="wrong-secret-key-not-valid-32-chars")
    with pytest.raises(ConnectionRefusedError):
        await authenticate_socket_handshake(
            {}, {"token": bad_token}, session_factory=session_factory
        )

    # Valid auth token succeeds and provisions Profile
    user_id, valid_token = make_jwt(email="socket@campus.edu", full_name="Socket Student")
    session_data = await authenticate_socket_handshake(
        {}, {"token": valid_token}, session_factory=session_factory
    )
    assert session_data["user_id"] == str(user_id)
    assert session_data["full_name"] == "Socket Student"
    assert session_data["role"] == "student"

    # Valid Authorization Bearer header fallback succeeds
    header_environ = {
        "asgi.scope": {"headers": [(b"authorization", f"Bearer {valid_token}".encode())]}
    }
    header_session = await authenticate_socket_handshake(
        header_environ, None, session_factory=session_factory
    )
    assert header_session["user_id"] == str(user_id)


# Verify join/leave presence, typing indicators, moderation blocking, and rate limiting
async def test_socket_chat_presence_typing_moderation_and_rate_limit(
    client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    user1_id, token1 = make_jwt(email="u1@campus.edu", full_name="User One")
    user2_id, token2 = make_jwt(email="u2@campus.edu", full_name="User Two")
    assert (
        await client.get("/api/v1/profiles/me", headers={"Authorization": f"Bearer {token1}"})
    ).status_code == 200
    assert (
        await client.get("/api/v1/profiles/me", headers={"Authorization": f"Bearer {token2}"})
    ).status_code == 200

    fake_sio = _FakeSocketServer()
    fake_sio.sessions["sid-1"] = {"user_id": str(user1_id), "full_name": "User One"}
    fake_sio.sessions["sid-2"] = {"user_id": str(user2_id), "full_name": "User Two"}
    presence = ChannelPresenceTracker()
    rate_limiter = SocketRateLimiter(max_messages=2, window_seconds=60.0)
    register_chat_handlers(
        sio=fake_sio,  # type: ignore[arg-type]
        session_factory=lambda: _SharedSessionContext(db_session),  # type: ignore[arg-type]
        presence=presence,
        rate_limiter=rate_limiter,
    )

    # Join channel updates unique online count and broadcasts presence_update
    j1 = await fake_sio.handlers["join_channel"]("sid-1", {"channel_slug": "general"})
    assert j1 == {"ok": True, "channel_slug": "general", "online_count": 1}
    j2 = await fake_sio.handlers["join_channel"]("sid-2", {"channel_slug": "general"})
    assert j2 == {"ok": True, "channel_slug": "general", "online_count": 2}

    # Typing indicators emit to room while skipping sender
    await fake_sio.handlers["typing_start"]("sid-1", {"channel_slug": "general"})
    await fake_sio.handlers["typing_stop"]("sid-1", {"channel_slug": "general"})
    typing_events = [e for e in fake_sio.emitted if e["event"].startswith("user_")]
    assert len(typing_events) == 2
    assert typing_events[0]["event"] == "user_typing"
    assert typing_events[0]["skip_sid"] == "sid-1"
    assert typing_events[1]["event"] == "user_stopped_typing"

    # Profane message is blocked: emits moderation_error ONLY to sender, nothing saved
    bad_ack = await fake_sio.handlers["send_message"](
        "sid-1", {"channel_slug": "general", "content": "Tui ekta bokachoda"}
    )
    assert bad_ack["ok"] is False and bad_ack["code"] == "MODERATION_BLOCKED"
    mod_errors = [e for e in fake_sio.emitted if e["event"] == "moderation_error"]
    assert len(mod_errors) == 1 and mod_errors[0]["to"] == "sid-1"

    # Clean message succeeds, persists to DB, and broadcasts new_message
    ok_ack = await fake_sio.handlers["send_message"](
        "sid-1", {"channel_slug": "general", "content": "Anyone studying for OS exam?"}
    )
    assert ok_ack["ok"] is True
    assert ok_ack["message"]["sender"]["id"] == str(user1_id)
    new_msgs = [e for e in fake_sio.emitted if e["event"] == "new_message"]
    assert len(new_msgs) == 1 and new_msgs[0]["room"] == "general"

    # Third message within window hits SocketRateLimiter (max_messages=2)
    throttled = await fake_sio.handlers["send_message"](
        "sid-1", {"channel_slug": "general", "content": "Third burst message"}
    )
    assert throttled == {"ok": False, "code": "RATE_LIMITED"}

    # Leaving channel decrements presence count
    leave_ack = await fake_sio.handlers["leave_channel"]("sid-2", {"channel_slug": "general"})
    assert leave_ack == {"ok": True, "channel_slug": "general", "online_count": 1}
