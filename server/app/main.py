"""
FastAPI Application Entrypoint for CampusBoard.

Creates and configures the FastAPI application instance, CORS middleware,
healthcheck endpoint, and versioned REST routers.
"""

import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware

from app.core.config import get_settings
from app.core.rate_limit import limiter
from app.realtime.socket_server import build_socketio_asgi_app, create_socketio_server
from app.routers import chat, comments, events, posts, profiles

# Module logger for unexpected server errors
logger = logging.getLogger("campusboard.api")


# Build and configure the FastAPI application instance
def create_app() -> FastAPI:
    # Load validated environment settings
    settings = get_settings()

    # Initialize FastAPI app with metadata
    application = FastAPI(
        title="CampusBoard API",
        version="2.0.0",
        description="University community, discussion, complain board, events, and live chat API.",
    )

    # Attach SlowAPI rate limiter state, middleware, and 429 exception handler
    application.state.limiter = limiter
    application.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
    application.add_middleware(SlowAPIMiddleware)

    # Ensure unexpected 500 errors return JSON inside CORSMiddleware (preserving CORS headers)
    @application.exception_handler(Exception)
    async def unhandled_exception_handler(_request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled server exception: %s", type(exc).__name__)
        return JSONResponse(
            status_code=500,
            content={"detail": "An unexpected server error occurred. Please try again."},
        )

    # Configure strict CORS policy matching configured frontend origins
    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )

    # Lightweight healthcheck endpoint for Render and monitoring
    @application.get("/health", tags=["Health"])
    async def health_check() -> dict[str, str]:
        return {"status": "ok", "environment": settings.ENVIRONMENT}

    # Mount versioned REST API routers
    application.include_router(profiles.router, prefix=settings.API_V1_PREFIX)
    application.include_router(posts.router, prefix=settings.API_V1_PREFIX)
    application.include_router(comments.router, prefix=settings.API_V1_PREFIX)
    application.include_router(events.router, prefix=settings.API_V1_PREFIX)
    application.include_router(chat.router, prefix=settings.API_V1_PREFIX)

    # Mount python-socketio ASGI server with JWT handshake auth and strict CORS
    sio = create_socketio_server(cors_origins=settings.cors_origins_list)
    application.state.sio = sio
    application.mount("/socket.io", build_socketio_asgi_app(sio))

    return application


# Default ASGI application instance for Uvicorn
app = create_app()
