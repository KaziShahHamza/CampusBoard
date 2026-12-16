"""
Rate Limiting Configuration Module using SlowAPI.

Provides a shared SlowAPI Limiter instance keyed by client IP address to protect
authentication, content creation, voting, and moderation endpoints from abuse.
"""

from slowapi import Limiter
from slowapi.util import get_remote_address

# Shared SlowAPI rate limiter instance attached to the FastAPI app state
limiter = Limiter(key_func=get_remote_address, default_limits=["120/minute"])
