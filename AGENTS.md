# AGENTS.md — CampusBoard Engineering Rules

This document defines mandatory engineering, Git, security, and quality rules for all agents and contributors working on CampusBoard.

## 1. Git & Branching Rules (STRICT)
- **`main` is protected and untouched.** Never commit directly to `main`.
- Always work on a dedicated feature branch per phase (e.g., `feat/phase-0-docs-and-agents`, `feat/phase-1-backend-core`).
- Commit work **commit-by-commit** in small, atomic, conventional commits (`docs:`, `feat:`, `fix:`, `test:`, `refactor:`, `chore:`).
- Before pushing a phase branch and opening a GitHub Pull Request into `main`, every phase MUST pass:
  1. **Automated Tests** (backend `pytest` + `ruff`; frontend `tsc` + `vitest` + Playwright where applicable)
  2. **Code Review Gate** (`code-reviewer` subagent / `code-review-gate` skill)
  3. **Security Review Gate** (`security-reviewer` subagent / `security-review-gate` skill)
- Always open a GitHub PR for the user to merge once all GitHub Actions workflows (`repo-guard.yml`, `backend-ci.yml`, `frontend-ci.yml`) report green checks.

## 2. Code Style & File Limits (STRICT)
- **Max 350 lines per file:** No source file (`.ts`, `.tsx`, `.py`, `.css`, `.sql`) may exceed **350 lines of code**. Split components, hooks, services, routers, and schemas cleanly before approaching 300 lines.
- **Multiline file header comment:** Every source file MUST begin with a multiline comment describing the file's purpose, key responsibilities, and module role.
  - TypeScript/TSX: `/** ... */`
  - Python: `""" ... """`
- **Single-line comments before key functions and variables:** Every exported/key function, class, React component, hook, API route handler, and non-trivial constant/state variable MUST have a concise single-line comment (`// ...` or `# ...`) directly above it explaining what it does.
- **Form validation everywhere:** All frontend forms MUST use **React Hook Form + Zod**. All backend endpoints MUST validate inputs with **Pydantic v2** schemas.

## 3. UI & Figma Design Fidelity
- Pure **Tailwind CSS** + **Lucide React** icons (do **not** install or use `shadcn/ui`).
- The user designs pages in Figma (with Gemini) and shares PNG exports.
- When implementing a page or component from a pasted Figma PNG:
  - Follow the `figma-to-tailwind` skill.
  - Match layout, spacing, hierarchy, colors, typography, borders, and states faithfully.
  - Keep interactive components accessible (semantic HTML, keyboard focus, ARIA labels).

## 4. Product Scope & Domain Rules
- **Single campus-wide Facebook Group layout** with views for: **Feed**, **Complain Board**, **Upcoming Events**, **Live Chat**, and **Profiles** (NO Request Board, NO Members page).
- **Roles:** `student` and `admin`.
  - Students: create/delete own posts, mark own posts solved, create/edit/delete own Upcoming Events, comment/reply (1-level nested), upvote/downvote, chat, update own profile & avatar.
  - Admins: all student permissions + edit/delete any Upcoming Event, pin announcements, moderate/delete any post, mark any complaint solved.
- **Posts:** Title + Body text only (no post image uploads). Optional anonymous toggle on Complaints.
- **Supabase Storage:** Used exclusively for user profile pictures (`avatars` bucket).
- **Live Chat (Socket.IO):** Preset channels (`#general`, `#academics`, `#campus-life`, `#help`), persisted in PostgreSQL, **strictly keeping only the last 100 messages per channel** (older messages deleted automatically).
- **AI + Local Moderation:** All posts, comments, and chat messages MUST pass:
  1. Custom English + Bangla (including Banglish & obfuscated variations) slang/profanity filter.
  2. Google Gemini API (`google-genai`) structured JSON moderation (`{ allowed, reason }`).
  - If Gemini is unavailable/rate-limited, fall back to the local filter so the app stays available.

## 5. Security Non-Negotiables
- Never trust client-supplied `user_id` or `role`; always derive identity from verified Supabase JWTs (`PyJWT`) and database role lookup.
- Enforce ownership checks on delete/edit/mark-solved routes and `admin` role checks on admin routes.
- Never commit `.env`, API keys, or secrets. Keep `.env.example` updated.
- Never use raw SQL string interpolation; use parameterized SQLAlchemy queries.
- Restrict CORS in both FastAPI and `python-socketio` to configured origins.

## 6. Project Documentation
Always keep `docs/` synchronized when architecture, schema, or endpoints change:
- [docs/architecture.md](docs/architecture.md)
- [docs/tech-stack.md](docs/tech-stack.md)
- [docs/pages-and-design.md](docs/pages-and-design.md)
- [docs/database-schema.md](docs/database-schema.md)
- [docs/api-contract.md](docs/api-contract.md)
- [docs/plan.md](docs/plan.md)
