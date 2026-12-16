"""
SQLAlchemy ORM Models Package for CampusBoard.

Re-exports all database models so Alembic and application services can import
the complete metadata registry from a single module.
"""

from app.models.chat import ChatChannel, ChatMessage
from app.models.comment import Comment
from app.models.event import Event, EventRsvp
from app.models.post import Post, PostVote
from app.models.profile import Profile

# Public model exports registered on SQLAlchemy Base.metadata
__all__ = [
    "ChatChannel",
    "ChatMessage",
    "Comment",
    "Event",
    "EventRsvp",
    "Post",
    "PostVote",
    "Profile",
]
