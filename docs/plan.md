# CampusBoard (v2) — Phase & Commit Plan

Every phase is developed on its own feature branch (never directly on `main`) in small, atomic commits. Each phase ends with **Automated Tests + Code Review Gate + Security Review Gate** before opening a GitHub Pull Request into `main`.

---

## Phase 0: Project Docs, Rules & Agent Tooling
- **Branch:** `feat/phase-0-docs-and-agents`
- **Commits:**
  1. `docs: add AGENTS.md and update README for Facebook Groups v2 scope`
  2. `docs: add architecture, tech stack, pages, DB schema, API contract, and plan`
  3. `chore: add campusboard-kit plugin with Figma, code review, security, and test skills`
- **Gate:** Review all docs for consistency and line limits → push branch & open PR.

---

## Phase 1: Backend Foundation, Database & Auth
- **Branch:** `feat/phase-1-backend-core`
- **Commits:**
  1. `chore(backend): scaffold FastAPI project, pyproject.toml, Ruff, and env config`
  2. `feat(backend): configure SQLAlchemy 2.0 async engine, Alembic, and base models`
  3. `feat(backend): add profiles, posts, comments, votes, events, and chat models + initial migration`
  4. `feat(backend): implement Supabase JWT auth middleware, role guards, and SlowAPI rate limiter`
  5. `feat(backend): add profile & members directory endpoints + pytest suite`
- **Gate:** `pytest` + `ruff check` + Code Review + Security Review → PR into `main`.

---

## Phase 2: Dual-Layer Moderation (English/Bangla Slang + Gemini)
- **Branch:** `feat/phase-2-moderation`
- **Commits:**
  1. `feat(backend): implement English and Bangla/Banglish slang & obfuscation detector`
  2. `feat(backend): integrate Google Gemini structured JSON moderation with fallback`
  3. `test(backend): add comprehensive unit tests for English, Bangla, Banglish, and Gemini fallback`
- **Gate:** `pytest` + `ruff check` + Code Review + Security Review → PR into `main`.

---

## Phase 3: Posts, Complain Board, Comments & Events APIs
- **Branch:** `feat/phase-3-community-apis`
- **Commits:**
  1. `feat(backend): implement posts & complain board CRUD, pagination, filtering, and anonymity`
  2. `feat(backend): add voting, solve toggle, and admin pin endpoints`
  3. `feat(backend): implement 1-level nested comments endpoints with moderation`
  4. `feat(backend): add upcoming events admin CRUD and student RSVP endpoints`
  5. `test(backend): add integration tests for posts, anonymity, RBAC, comments, and events`
- **Gate:** `pytest` + `ruff check` + Code Review + Security Review → PR into `main`.

---

## Phase 4: Real-Time Chat (Socket.IO) with 100-Message Retention
- **Branch:** `feat/phase-4-realtime-chat`
- **Commits:**
  1. `feat(backend): mount python-socketio ASGI server with JWT handshake auth and CORS`
  2. `feat(backend): add chat channels REST endpoints and 100-message rolling retention service`
  3. `feat(backend): implement join/leave, presence, typing indicators, and moderated send_message`
  4. `test(backend): add tests for 100-message pruning, socket auth, and chat moderation`
- **Gate:** `pytest` + `ruff check` + Code Review + Security Review → PR into `main`.

---

## Phase 5: Frontend Foundation & Auth Pages *(Awaits Figma PNG Batch 1)*
- **Branch:** `feat/phase-5-frontend-auth`
- **Commits:**
  1. `chore(frontend): scaffold Next.js App Router, TypeScript, Tailwind, Lucide, TanStack Query, RHF+Zod, Sonner, Vitest`
  2. `feat(frontend): configure @supabase/ssr clients, auth middleware, and typed API client`
  3. `feat(frontend): build Login, Register, and Onboarding pages following Figma PNGs`
  4. `test(frontend): add Zod schema and auth form unit tests`
- **Gate:** `tsc --noEmit` + `vitest` + Code Review + Security Review → PR into `main`.

---

## Phase 6: Group Shell, Feed, Complain Board & Post Detail *(Awaits Figma PNG Batch 2)*
- **Branch:** `feat/phase-6-feed-and-complaints`
- **Commits:**
  1. `feat(frontend): build Facebook Groups shell (Topbar, Cover Header, Tabs, 3-column layout)`
  2. `feat(frontend): build Feed & Complain Board with filters, pagination, and post cards`
  3. `feat(frontend): build Create Post Modal with Zod validation and moderation error handling`
  4. `feat(frontend): build Single Post Detail page with 1-level nested comments and voting`
  5. `test(frontend): add component tests for feed filtering, post composer, and voting`
- **Gate:** `tsc --noEmit` + `vitest` + Code Review + Security Review → PR into `main`.

---

## Phase 7: Events, Live Chat, Members, Profiles & E2E Deployment *(Awaits Figma PNG Batch 3)*
- **Branch:** `feat/phase-7-events-chat-profiles`
- **Commits:**
  1. `feat(frontend): build Upcoming Events page and Admin Create/Edit Event modal`
  2. `feat(frontend): build Live Chat workspace with Socket.IO channels, presence, and typing indicators`
  3. `feat(frontend): build Members Directory, Personal Profile (with avatar upload), and Public Profile pages`
  4. `test(e2e): add Playwright end-to-end tests for auth, posting, complaints, events, and chat`
  5. `chore(deploy): add Render config (render.yaml), Vercel settings, and deployment runbook`
- **Gate:** Full backend `pytest` + frontend `vitest` + Playwright E2E + Final Code & Security Review → PR into `main`.
