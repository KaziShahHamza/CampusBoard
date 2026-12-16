# CampusBoard (v2) — Tech Stack Inventory

CampusBoard uses **25 core technologies and libraries** across 6 layers (Frontend, Backend, Database/Auth/Storage, AI Moderation, Testing/Quality, and Deployment).

## Summary Count by Layer
| Layer | Count | Technologies |
| :--- | :---: | :--- |
| **Frontend** | 9 | Next.js, TypeScript, Tailwind CSS, React Hook Form, Zod, TanStack Query, Lucide React, Sonner, `socket.io-client` |
| **Backend** | 7 | Python 3.12, FastAPI, Uvicorn, `python-socketio`, SQLAlchemy 2.0 (async) + `asyncpg`, Alembic, Pydantic v2 (`pydantic-settings`) |
| **Auth, DB & Security** | 4 | Supabase (PostgreSQL, Auth, Storage), `@supabase/ssr`, PyJWT, SlowAPI |
| **AI Moderation** | 1 | Google Gemini API (`google-genai` SDK) |
| **Testing & Linting** | 4 | `pytest` (`pytest-asyncio` + `httpx`), Ruff, Vitest (+ React Testing Library), Playwright |
| **Total** | **25** | *(Deployed on Vercel + Render + Supabase)* |

---

## Detailed Breakdown & Rationale

### 1. Frontend (9 Technologies)
1. **Next.js (App Router)** — File-based routing, SSR/RSC support, middleware auth guards, seamless Vercel deployment.
2. **TypeScript** — End-to-end type safety for API contracts, forms, and Socket.IO payloads.
3. **Tailwind CSS** — Utility-first styling (no `shadcn/ui`) for 1:1 fidelity with pasted Figma PNG designs.
4. **React Hook Form** — Performant, minimal re-render form state management for login, onboarding, post composer, comments, events, and profile editing.
5. **Zod** — Declarative runtime schema validation paired with React Hook Form (`@hookform/resolvers/zod`) so every form validates cleanly on submit and blur.
6. **TanStack Query (React Query)** — Server state caching, cursor/offset pagination, filter invalidation, and optimistic UI updates for upvotes/downvotes and RSVP toggles.
7. **Lucide React** — Crisp, lightweight icon library matching modern Facebook Groups UI patterns.
8. **Sonner** — Clean toast notifications for moderation errors, post creation, deletion, and real-time alerts.
9. **`socket.io-client`** — Real-time WebSocket client with auto-reconnect, rooms, typing indicators, and online presence.

### 2. Backend (7 Technologies)
10. **Python 3.12** — Modern async runtime with strong typing support.
11. **FastAPI** — High-performance async REST framework with automatic OpenAPI docs.
12. **Uvicorn** — Production ASGI server running both FastAPI and `python-socketio`.
13. **`python-socketio`** — Async Socket.IO server supporting rooms, presence, and CORS configuration.
14. **SQLAlchemy 2.0 (async) + `asyncpg`** — Type-safe async PostgreSQL ORM and high-speed driver.
15. **Alembic** — Version-controlled database schema migrations.
16. **Pydantic v2 + `pydantic-settings`** — Strict backend payload validation and typed environment variable loading.

### 3. Database, Auth, Storage & Security (4 Technologies)
17. **Supabase (PostgreSQL + Auth + Storage)** — Managed PostgreSQL database, Email/Password + Google OAuth authentication, and `avatars` Storage bucket for profile pictures.
18. **`@supabase/ssr`** — Cookie-based Supabase Auth integration for Next.js App Router & Middleware.
19. **PyJWT** — Cryptographic verification of Supabase JWT access tokens in FastAPI and Socket.IO handshakes.
20. **SlowAPI** — Request rate limiting on auth, post creation, moderation, and voting endpoints.

### 4. AI Moderation (1 Technology)
21. **Google Gemini API (`google-genai`)** — Contextual English & Bangla/Banglish content moderation using structured JSON output, paired with a custom local slang detector fallback.

### 5. Testing & Code Quality (4 Technologies)
22. **`pytest` + `pytest-asyncio` + `httpx`** — Fast async unit and integration tests for FastAPI routes, moderation, RBAC, and chat retention.
23. **Ruff** — Ultra-fast Python linter and formatter.
24. **Vitest + React Testing Library** — Unit and component tests for Zod schemas, forms, and UI components.
25. **Playwright** — End-to-end browser verification for core flows (auth, posting, commenting, voting, chat).

### Infrastructure / Hosting
- **Vercel** (Next.js Frontend)
- **Render** (FastAPI + Socket.IO ASGI Backend)
- **Supabase** (PostgreSQL + Auth + Storage)
- **GitHub** (Version control, branch protection, PR reviews)
