# CampusBoard — Phase & Commit Plan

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
  5. `feat(backend): add profile endpoints + pytest suite`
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

## Phase 7: Events, Live Chat, Profiles & E2E Deployment *(Awaits Figma PNG Batch 3)*
- **Branch:** `feat/phase-7-events-chat-profiles`
- **Commits:**
  1. `feat(frontend): build Upcoming Events page and Admin Create/Edit Event modal`
  2. `feat(frontend): build Live Chat workspace with Socket.IO channels, presence, and typing indicators`
  3. `feat(frontend): build Personal Profile (with avatar upload) and Public Profile pages`
  4. `test(e2e): add Playwright end-to-end tests for auth, posting, complaints, events, and chat`
  5. `chore(deploy): add Render config (render.yaml), Vercel settings, and deployment runbook`
- **Gate:** Full backend `pytest` + frontend `vitest` + Playwright E2E + Final Code & Security Review → PR into `main`.

---

## Phase 8: Client/Server Rename, Open Events & 4 Demo Accounts Seed
- **Branch:** `feat/phase-8-rename-events-seed`
- **Decisions Locked:**
  - Rename `frontend/` → `client/` and `backend/` → `server/` across the repository, GitHub Actions CI workflows, `render.yaml`, `AGENTS.md`, and `docs/`.
  - **Open Event Creation:** Any authenticated student can create events (no moderation required); only the event creator (`created_by == current_user.id`) or an `admin` can edit or delete an event.
  - **4 Demo Accounts & Seed Data:** Idempotent server seed script provisioning **1 Admin + 3 Students (CSE, EEE, BBA)** in Supabase Auth + PostgreSQL along with rich demo posts, complaints (including anonymous), nested comments, votes, upcoming/past events, RSVPs, and chat messages, plus **1-click Demo Login buttons** on `/login`.
- **Commits:**
  1. `chore(repo): rename frontend/ to client/ and backend/ to server/ across repo, CI, render.yaml, and docs`
  2. `feat(server): allow any authenticated user to create events and enforce creator-or-admin edit/delete`
  3. `feat(server): add idempotent seed script for 4 demo accounts (1 admin, 3 students) and campus demo data`
  4. `feat(client): add 1-click Demo Login buttons on /login and update Events UI for creator/admin permissions`
  5. `test(full): update server and client tests for open event creation, creator RBAC, and demo login`
- **Gate:** `pytest` + `ruff check` + `ruff format --check` + `tsc --noEmit` + `vitest` + `next build` + Code Review + Security Review → PR into `main` → tag `v0.8.0` on merge.

---

## Phase 9: App Icon, Dark Mode, UI Micro-Interactions & README Showcase
- **Branch:** `feat/phase-9-dark-mode-polish`
- **Decisions Locked:**
  - **App Icon:** Custom CampusBoard SVG brand icon (`#2563EB` rounded square with crisp white graduation cap) as Next.js `client/src/app/icon.svg` favicon, Apple touch icon, web manifest, and shared `BrandLogo` component.
  - **Dark Mode:** Class-based Light / Dark / System theme (defaulting to system preference, persisted in `localStorage`, with a zero-flash inline theme script in `layout.tsx`) and a Sun/Moon toggle button in `TopNavbar` and Auth pages.
  - **UI Polish & Minimal Motions:** Pure Tailwind CSS transitions and custom CSS keyframes (subtle card lift/shadow on hover, tactile button press scale, smooth modal fade/zoom, tab transitions, skeleton shimmer, and `prefers-reduced-motion` support) with zero extra JS bundle weight.
  - **README Visual Showcase & Figma Link:** Update `README.md` with a curated set of high-resolution, clearly legible PNG screenshots of the finished app (e.g., Campus Feed, Complain Board / Dark Mode, Upcoming Events, Live Chat) stored in `docs/screenshots/` so visitors can easily see the UI at a glance, and link the official Figma design file (`https://www.figma.com/design/sPRXUQUE1JFRa4xVzCDVHk/CampusBoard?node-id=0-1&t=Nx5aWrEOSODgDQNI-1`).
- **Commits:**
  1. `feat(client): add custom CampusBoard SVG app icon, web manifest, and shared BrandLogo component`
  2. `feat(client): implement class-based Light/Dark/System theme provider, no-flash script, and navbar toggle`
  3. `feat(client): apply dark mode palette across Auth, Shell, Feed, Complaints, Detail, Events, Chat, and Profile`
  4. `feat(client): add hover effects, subtle transitions, modal/card micro-motions, and reduced-motion support`
  5. `test(client): add Vitest tests for theme toggle persistence and updated UI interactions`
  6. `docs: update README with high-res app PNG screenshots and Figma design link`
- **Gate:** `tsc --noEmit` + `vitest` + `next build` + Code Review + Security Review → PR into `main` → tag `v1.0.0` on merge.

---

## Phase 10: Modern Elevated SaaS UI Polish, Micro-Motions & Mobile Ergonomics
- **Branch:** `feat/phase-10-ui-elevation`
- **Decisions Locked (via `/grill-me`):**
  - **Visual Direction:** Modern Elevated SaaS — layered surfaces, subtle blue/indigo gradient cover banners, soft shadows, crisp badges, and full light + dark mode contrast parity.
  - **Motion Engine:** Pure Tailwind CSS + custom CSS keyframes (`0 kB` extra JS, 60fps, full `prefers-reduced-motion` support).
  - **Mobile Ergonomics:** Sticky thumb-friendly bottom navigation bar (`MobileBottomNav`, `md:hidden`) for Feed, Complaints, Events, Chat, and Profile.
- **Commits:**
  1. `feat(client): add elevated gradient cover header, frosted navbar, and mobile bottom nav`
  2. `feat(client): add staggered feed entrance, shimmer skeletons, and vote pop micro-animations`
  3. `feat(client): elevate Events countdown chips, RSVP glow, and Live Chat typing/message motion`
  4. `feat(client): elevate Profile cover banner with stats strip and glassmorphic Auth cards`
  5. `test(client): add Vitest tests for MobileBottomNav and updated Phase 10 UI components`
- **Gate:** `tsc --noEmit` + `vitest` + `next build` + Code Review + Security Review → PR into `main` → tag `v1.1.0` on merge.
