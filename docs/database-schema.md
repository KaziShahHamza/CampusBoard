# CampusBoard (v2) — Database Schema

CampusBoard uses **Supabase PostgreSQL** managed via **SQLAlchemy 2.0 (async)** and **Alembic** migrations. User UUIDs in `profiles.id` mirror `auth.users.id` from Supabase Auth.

## Entity Relationship Diagram
```mermaid
erDiagram
    profiles ||--o{ posts : authors
    profiles ||--o{ comments : writes
    profiles ||--o{ post_votes : casts
    profiles ||--o{ events : creates
    profiles ||--o{ event_rsvps : responds
    profiles ||--o{ chat_messages : sends
    posts ||--o{ comments : has
    posts ||--o{ post_votes : receives
    comments ||--o{ comments : replies_to
    events ||--o{ event_rsvps : tracks
    chat_channels ||--o{ chat_messages : contains
```

---

## Tables

### 1. `profiles`
Stores campus user metadata synced with Supabase Auth (`auth.users.id`).
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY` | Matches Supabase `auth.users.id` |
| `email` | `VARCHAR(255)` | `UNIQUE NOT NULL` | User email |
| `full_name` | `VARCHAR(120)` | `NOT NULL` | Display name |
| `department` | `VARCHAR(80)` | `NULLABLE` | Required during onboarding |
| `batch` | `VARCHAR(30)` | `NULLABLE` | Optional (e.g., `"2023"`, `"Fall 24"`) |
| `bio` | `TEXT` | `NULLABLE` | Optional short bio (max 300 chars) |
| `avatar_url` | `TEXT` | `NULLABLE` | Public URL in Supabase Storage `avatars` |
| `role` | `VARCHAR(20)` | `NOT NULL DEFAULT 'student'` | `student` or `admin` |
| `onboarding_completed` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Gates `/onboarding` redirect |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Account creation time |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Last profile update |

### 2. `posts`
Text-only posts (Title + Body) for both the main Discussion Feed and Complain Board.
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Post ID |
| `author_id` | `UUID` | `FK -> profiles.id ON DELETE CASCADE` | Real author (hidden in API when anonymous) |
| `board_type` | `VARCHAR(20)` | `NOT NULL` | `'discussion'` or `'complaint'` |
| `title` | `VARCHAR(200)` | `NOT NULL` | Post title |
| `body` | `TEXT` | `NOT NULL` | Post body text |
| `category` | `VARCHAR(50)` | `NOT NULL` | `academic`, `hostel`, `transport`, `it`, `campus_life`, `general` |
| `department` | `VARCHAR(80)` | `NOT NULL` | Target or author department |
| `is_anonymous` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Allowed only when `board_type = 'complaint'` |
| `is_solved` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Marked solved by author or admin |
| `is_pinned` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Pinned announcement (Admin only) |
| `vote_score` | `INTEGER` | `NOT NULL DEFAULT 0` | Denormalized net score (`upvotes - downvotes`) |
| `comment_count` | `INTEGER` | `NOT NULL DEFAULT 0` | Denormalized comment counter |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Indexed for pagination/time filters |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Last edit time |

**Indexes:** `(board_type, is_pinned DESC, created_at DESC)`, `(department, created_at DESC)`, `(category, is_solved)`, `(author_id)`.

### 3. `post_votes`
Tracks one upvote (`+1`) or downvote (`-1`) per user per post.
| Column | Type | Constraints |
| :--- | :--- | :--- |
| `post_id` | `UUID` | `FK -> posts.id ON DELETE CASCADE` |
| `user_id` | `UUID` | `FK -> profiles.id ON DELETE CASCADE` |
| `value` | `SMALLINT` | `CHECK (value IN (-1, 1))` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` |
- **Primary Key:** `(post_id, user_id)`

### 4. `comments`
Supports top-level comments and **1-level nested replies** (`parent_id` must reference a comment where `parent_id IS NULL`).
| Column | Type | Constraints |
| :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `post_id` | `UUID` | `FK -> posts.id ON DELETE CASCADE` |
| `author_id` | `UUID` | `FK -> profiles.id ON DELETE CASCADE` |
| `parent_id` | `UUID` | `NULLABLE FK -> comments.id ON DELETE CASCADE` |
| `body` | `TEXT` | `NOT NULL` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` |

**Indexes:** `(post_id, created_at ASC)`, `(parent_id)`, `(author_id)`.

### 5. `events` & `event_rsvps`
Admin-created Upcoming Events and student RSVP tracking.
| Column (`events`) | Type | Constraints |
| :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `created_by` | `UUID` | `FK -> profiles.id ON DELETE SET NULL` |
| `title` | `VARCHAR(200)` | `NOT NULL` |
| `description` | `TEXT` | `NOT NULL` |
| `location` | `VARCHAR(200)` | `NOT NULL` |
| `organizer` | `VARCHAR(120)` | `NOT NULL` |
| `starts_at` | `TIMESTAMPTZ` | `NOT NULL` |
| `ends_at` | `TIMESTAMPTZ` | `NULLABLE` |
| `rsvp_count` | `INTEGER` | `NOT NULL DEFAULT 0` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` |

`event_rsvps`: `(event_id UUID FK, user_id UUID FK, created_at TIMESTAMPTZ)` with `PRIMARY KEY (event_id, user_id)`.

### 6. `chat_channels` & `chat_messages`
Preset channels seeded via Alembic migration: `general`, `academics`, `campus-life`, `help`.
| Column (`chat_channels`) | Type | Constraints |
| :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `slug` | `VARCHAR(50)` | `UNIQUE NOT NULL` |
| `name` | `VARCHAR(80)` | `NOT NULL` |
| `description` | `VARCHAR(255)` | `NOT NULL` |

| Column (`chat_messages`) | Type | Constraints |
| :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `channel_id` | `UUID` | `FK -> chat_channels.id ON DELETE CASCADE` |
| `sender_id` | `UUID` | `FK -> profiles.id ON DELETE CASCADE` |
| `content` | `TEXT` | `NOT NULL` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` |

**100-Message Rolling Retention Rule:**
After inserting a new message into `chat_messages` for `channel_id`, the backend runs an atomic cleanup query deleting any rows in that `channel_id` not in the latest 100 (`ORDER BY created_at DESC, id DESC LIMIT 100`).

---

## Supabase Storage Policy (`avatars` Bucket)
- **Bucket Name:** `avatars` (public read, authenticated write).
- **Allowed MIME types:** `image/jpeg`, `image/png`, `image/webp`.
- **Max File Size:** `2 MB`.
- **Path Pattern:** `{user_id}/avatar.{ext}` — users may only upload/overwrite files under their own `{user_id}/` prefix.
