# CampusBoard (v2) — System Architecture

## 1. High-Level Overview
CampusBoard uses a clean **monorepo** structure with a Next.js App Router frontend deployed on **Vercel**, a FastAPI + `python-socketio` ASGI backend deployed on **Render**, and **Supabase** providing managed PostgreSQL, Authentication (Email/Password + Google OAuth), and Storage (profile avatars only).

```mermaid
flowchart LR
    Browser["Next.js Client (Vercel)"] -->|REST + Supabase JWT| FastAPI["FastAPI ASGI (Render)"]
    Browser -->|WebSocket + JWT| SocketIO["python-socketio ASGI (Render)"]
    Browser -->|Auth & Avatar Upload| SupabaseAuth["Supabase Auth & Storage"]
    FastAPI -->|SQLAlchemy Async / asyncpg| Postgres[("Supabase PostgreSQL")]
    SocketIO -->|SQLAlchemy Async / asyncpg| Postgres
    FastAPI -->|Pre-save Check| Mod["Moderation Pipeline"]
    SocketIO -->|Pre-broadcast Check| Mod
    Mod -->|Layer 1: Instant| LocalFilter["English + Bangla Slang Filter"]
    Mod -->|Layer 2: Context AI| Gemini["Google Gemini API (google-genai)"]
```

## 2. Monorepo Directory Structure
```text
CampusBoard/
├── AGENTS.md                         # Engineering, Git, review & style rules
├── README.md                         # Project overview
├── docs/                             # Architecture, DB, API, pages, plan
├── .agents/                          # Workspace plugin, skills, review gates
│   └── plugins/campusboard-kit/
│       ├── plugin.json
│       └── skills/
├── frontend/                         # Next.js (App Router, TypeScript, Tailwind)
│   ├── src/
│   │   ├── app/                      # Route groups: (auth), (group), onboarding
│   │   ├── components/               # UI components (max 350 lines each)
│   │   ├── hooks/                    # TanStack Query & Socket.IO hooks
│   │   ├── lib/                      # Supabase clients, API fetcher, Zod schemas
│   │   └── types/                    # Shared TypeScript interfaces
│   ├── tests/                        # Vitest unit & Playwright E2E tests
│   └── package.json
└── backend/                          # Python 3.12 + FastAPI + python-socketio
    ├── app/
    │   ├── core/                     # Config, security (JWT), rate limiting, DB
    │   ├── models/                   # SQLAlchemy 2.0 async ORM models
    │   ├── schemas/                  # Pydantic v2 request/response schemas
    │   ├── routers/                  # FastAPI route modules (posts, comments, etc.)
    │   ├── services/                 # Business logic + moderation + chat retention
    │   ├── sockets/                  # python-socketio event handlers & presence
    │   └── main.py                   # ASGI entrypoint combining FastAPI + Socket.IO
    ├── alembic/                      # Database migrations
    ├── tests/                        # pytest + httpx async test suite
    └── pyproject.toml
```

## 3. Authentication & Authorization Flow
1. User signs in via **Supabase Auth** (Email/Password or Google OAuth) on Next.js using `@supabase/ssr`.
2. Next.js middleware checks the Supabase session and redirects unauthenticated users to `/login` (or `/onboarding` if `onboarding_completed = false`).
3. Every protected API call sends `Authorization: Bearer <supabase_access_token>`.
4. FastAPI validates the JWT signature and claims via `PyJWT` (`SUPABASE_JWT_SECRET` / JWKS), extracts `sub` (UUID), and loads the user profile + `role` (`student` | `admin`) from PostgreSQL.
5. Role & ownership dependencies enforce:
   - **Self-only:** delete own post/comment, mark own post solved, edit own profile.
   - **Admin-only:** create/edit/delete Upcoming Events, pin/unpin posts, delete any post/comment, mark any complaint solved.
6. Optional `ALLOWED_EMAIL_DOMAINS` env var allows restricting signups to a university email domain when desired (blank by default for open testing).

## 4. Dual-Layer Content Moderation Pipeline
Every post (title + body), comment, and chat message passes through `ModerationService` **before** saving to PostgreSQL or broadcasting via Socket.IO:
1. **Layer 1 — Custom English + Bangla/Banglish Slang Detector (`backend/app/services/slang_filter.py`):**
   - Normalizes Unicode, strips zero-width chars, collapses repeated letters (`f***`, `b0k@`, `sh@la`, `m@g1`), maps leetspeak (`@->a`, `0->o`, `1->i`, `3->e`, `$->s`), and detects English profanity, Bengali Unicode script (`বাংলা`), and phonetic Banglish slang variations.
   - Blocks obvious slurs/profanity immediately in `<1ms` with zero API cost.
2. **Layer 2 — Google Gemini API (`google-genai`):**
   - Evaluates nuance, harassment, threats, and disguised slang in English/Bangla using structured JSON output (`{ "allowed": bool, "reason": str, "category": str }`).
   - **Graceful Fallback:** If Gemini times out or hits rate limits, the pipeline logs a warning and falls back to Layer 1 so CampusBoard never goes down.

## 5. Real-Time Chat Architecture (Socket.IO)
- `python-socketio` (`AsyncServer`, `asgi_app`) is mounted alongside FastAPI in `backend/app/main.py` so a single Render web service serves both HTTP and WebSockets.
- Clients authenticate on handshake using the Supabase JWT (`auth: { token }`).
- Users join preset channels (`#general`, `#academics`, `#campus-life`, `#help`).
- **100-Message Rolling Retention:** Whenever a message is inserted into a channel, a single atomic SQL cleanup deletes any messages beyond the newest 100 rows for that channel.

## 6. Deployment & Environment Variables
- **Frontend (Vercel):** `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SOCKET_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- **Backend (Render):** `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_JWT_SECRET`, `GEMINI_API_KEY`, `CORS_ORIGINS`, `ALLOWED_EMAIL_DOMAINS`.
- CORS is explicitly configured identically in both FastAPI `CORSMiddleware` and `socketio.AsyncServer(cors_allowed_origins=...)`.
