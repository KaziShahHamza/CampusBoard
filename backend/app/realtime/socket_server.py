"""
Socket.IO AsyncServer and JWT Handshake Authentication for CampusBoard.

Configures python-socketio with strict CORS origins, authenticates every
WebSocket/polling handshake using Supabase PyJWT verification, auto-provisions
or loads the verified Profile, and mounts cleanly onto FastAPI under /socket.io.
"""

from collections.abc import Callable
from typing import Any

import socketio
from fastapi import HTTPException
from socketio.exceptions import ConnectionRefusedError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import AsyncSessionLocal
from app.core.security import load_or_provision_profile, verify_supabase_jwt

# Type alias for async SQLAlchemy session factory used by socket handlers
SessionFactory = Callable[[], AsyncSession]


# Extract Bearer token from Socket.IO auth payload or HTTP Authorization header
def extract_handshake_token(environ: dict[str, Any], auth: dict[str, Any] | None) -> str | None:
    if isinstance(auth, dict):
        raw_token = auth.get("token")
        if isinstance(raw_token, str) and raw_token.strip():
            cleaned = raw_token.strip()
            if cleaned.lower().startswith("bearer "):
                return cleaned[7:].strip() or None
            return cleaned

    # Fallback to ASGI scope headers when auth payload is omitted
    asgi_scope = environ.get("asgi.scope")
    if isinstance(asgi_scope, dict):
        for header_name, header_val in asgi_scope.get("headers", []):
            if header_name.lower() == b"authorization":
                decoded = header_val.decode("latin-1", errors="ignore").strip()
                if decoded.lower().startswith("bearer "):
                    return decoded[7:].strip() or None
    return None


# Verify JWT handshake credentials and return authenticated session payload
async def authenticate_socket_handshake(
    environ: dict[str, Any],
    auth: dict[str, Any] | None,
    session_factory: SessionFactory = AsyncSessionLocal,
) -> dict[str, Any]:
    token = extract_handshake_token(environ, auth)
    if not token:
        raise ConnectionRefusedError("Missing authentication token.")

    try:
        claims = verify_supabase_jwt(token)
    except HTTPException as exc:
        raise ConnectionRefusedError(str(exc.detail)) from exc

    async with session_factory() as db:
        profile = await load_or_provision_profile(claims, db)

    return {
        "user_id": str(profile.id),
        "full_name": profile.full_name,
        "avatar_url": profile.avatar_url,
        "department": profile.department,
        "role": profile.role,
    }


# Register core Socket.IO lifecycle and chat handlers on a server
def register_core_handlers(
    sio: socketio.AsyncServer,
    session_factory: SessionFactory = AsyncSessionLocal,
) -> None:
    from app.realtime.chat_handlers import (
        ChannelPresenceTracker,
        SocketRateLimiter,
        register_chat_handlers,
    )

    presence = ChannelPresenceTracker()
    rate_limiter = SocketRateLimiter()

    # Authenticate incoming Socket.IO connections before accepting handshake
    @sio.event
    async def connect(
        sid: str, environ: dict[str, Any], auth: dict[str, Any] | None = None
    ) -> None:
        user_session = await authenticate_socket_handshake(environ, auth, session_factory)
        await sio.save_session(sid, user_session)

    # Clean up channel presence and broadcast updated counts on disconnect
    @sio.event
    async def disconnect(sid: str) -> None:
        for slug, online_count in presence.disconnect(sid):
            await sio.emit(
                "presence_update",
                {"channel_slug": slug, "online_count": online_count},
                room=slug,
            )

    register_chat_handlers(
        sio=sio,
        session_factory=session_factory,
        presence=presence,
        rate_limiter=rate_limiter,
    )


# Build a configured python-socketio AsyncServer with strict CORS origins
def create_socketio_server(
    cors_origins: list[str] | None = None,
    session_factory: SessionFactory = AsyncSessionLocal,
) -> socketio.AsyncServer:
    origins = cors_origins if cors_origins is not None else get_settings().cors_origins_list
    sio = socketio.AsyncServer(
        async_mode="asgi",
        cors_allowed_origins=origins,
    )
    register_core_handlers(sio, session_factory=session_factory)
    return sio


# Wrap a Socket.IO AsyncServer as an ASGI sub-application mounted at /socket.io
def build_socketio_asgi_app(sio: socketio.AsyncServer) -> socketio.ASGIApp:
    return socketio.ASGIApp(sio, socketio_path="")
