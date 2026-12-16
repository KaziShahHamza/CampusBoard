# CampusBoard (v2) — API & Socket.IO Contract

Base REST prefix: `/api/v1`
Auth Header (for protected endpoints): `Authorization: Bearer <supabase_access_token>`

---

## 1. Auth & Profiles (`/api/v1/profiles`)
| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/profiles/me` | Required | Get (or auto-provision) current user's profile |
| `PATCH` | `/profiles/me` | Required | Update Full Name, Department, Batch, Bio, Avatar URL, Onboarding flag |
| `GET` | `/profiles/{user_id}` | Required | Public profile + non-anonymous posts & comments |
| `GET` | `/members` | Required | Paginated Members Directory (`?search=&department=&page=&limit=`) |

## 2. Posts & Complain Board (`/api/v1/posts`)
| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/posts` | Required | Paginated feed (`?board_type=&department=&category=&is_solved=&timeframe=&sort=&search=&page=&limit=`) |
| `POST` | `/posts` | Required | Create post (Zod/Pydantic validated + **Dual-Layer Moderation**) |
| `GET` | `/posts/{post_id}` | Required | Get single post details |
| `PATCH` | `/posts/{post_id}/solve` | Author / Admin | Toggle `is_solved` status |
| `PATCH` | `/posts/{post_id}/pin` | **Admin Only** | Toggle `is_pinned` status |
| `DELETE` | `/posts/{post_id}` | Author / Admin | Delete post |
| `POST` | `/posts/{post_id}/vote` | Required | Body `{ "value": 1 | -1 | 0 }` (toggle or switch upvote/downvote) |

**Anonymous Complaint Privacy Rule:**
When `post.is_anonymous == True`, the API returns `author: null`, `author_display_name: "Anonymous Student"`, and `is_owner: (post.author_id == current_user.id)` so the author can still delete/solve their own post without exposing their identity to other students.

## 3. Comments (`/api/v1/posts/{post_id}/comments`)
| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/posts/{post_id}/comments` | Required | List top-level comments with 1-level nested `replies[]` |
| `POST` | `/posts/{post_id}/comments` | Required | Add comment or reply (`parent_id` optional) — **Dual-Layer Moderated** |
| `DELETE` | `/comments/{comment_id}` | Author / Admin | Delete comment (and its replies) |

## 4. Upcoming Events (`/api/v1/events`)
| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/events` | Required | List events (`?scope=upcoming|past&page=&limit=`) |
| `POST` | `/events` | **Admin Only** | Create upcoming event |
| `PATCH` | `/events/{event_id}` | **Admin Only** | Update event |
| `DELETE` | `/events/{event_id}` | **Admin Only** | Delete event |
| `POST` | `/events/{event_id}/rsvp` | Required | Toggle interested/going RSVP for current user |

## 5. Chat History REST (`/api/v1/chat`)
| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/chat/channels` | Required | List preset channels (`#general`, `#academics`, `#campus-life`, `#help`) |
| `GET` | `/chat/channels/{slug}/messages` | Required | Cursor-paginated messages (max 100 retained per channel) |

---

## 6. Socket.IO Real-Time Events (`/socket.io`)
**Handshake Auth:** `io(SOCKET_URL, { auth: { token: supabaseAccessToken } })`
Rejected immediately if JWT is invalid.

### Client → Server Events
| Event | Payload | Behavior |
| :--- | :--- | :--- |
| `join_channel` | `{ channel_slug: string }` | Joins room, broadcasts updated channel online count |
| `leave_channel` | `{ channel_slug: string }` | Leaves room, broadcasts updated online count |
| `send_message` | `{ channel_slug: string, content: string }` | Runs **Dual-Layer Moderation** → saves to DB → trims channel to last 100 messages → broadcasts `new_message` |
| `typing_start` | `{ channel_slug: string }` | Broadcasts `user_typing` to channel peers |
| `typing_stop` | `{ channel_slug: string }` | Broadcasts `user_stopped_typing` to channel peers |

### Server → Client Events
| Event | Payload | Description |
| :--- | :--- | :--- |
| `new_message` | `{ id, channel_slug, content, created_at, sender: { id, full_name, avatar_url, department, role } }` | Broadcasts approved message |
| `moderation_error` | `{ reason: string }` | Emitted only to sender when message is blocked by slang/Gemini filter |
| `presence_update` | `{ channel_slug: string, online_count: number }` | Live online users in channel |
| `user_typing` | `{ channel_slug: string, user_id: string, full_name: string }` | Typing indicator |
| `user_stopped_typing` | `{ channel_slug: string, user_id: string }` | Clears typing indicator |

---

## 7. Standard Error Format
```json
{
  "detail": "Your message was flagged by community moderation: contains inappropriate slang.",
  "code": "MODERATION_BLOCKED"
}
```
HTTP Status Codes: `400` validation/moderation, `401` invalid/missing JWT, `403` forbidden (non-owner or non-admin), `404` not found, `429` rate limit exceeded.
