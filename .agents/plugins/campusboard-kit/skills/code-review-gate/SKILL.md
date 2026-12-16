---
name: code-review-gate
description: >-
  Pre-PR code review checklist for CampusBoard. Enforces the 350-line file limit,
  commenting standards, Git branch discipline, Zod/Pydantic validation, and clean
  architecture across Next.js and FastAPI.
---

# CampusBoard Code Review Gate

Run this checklist on every changed file in the current feature branch before pushing or opening a PR into `main`.

## Mandatory Checks
1. **Git Branch Check:**
   - Verify current branch is NOT `main` (`git branch --show-current`).
   - Verify commits are atomic and follow conventional commit messages.
2. **350-Line File Limit Check:**
   - Run `wc -l` on all modified/created `.ts`, `.tsx`, `.py`, `.css`, `.sql` files.
   - **FAIL** if any source file exceeds **350 lines**.
3. **Commenting Standard Check:**
   - Every source file starts with a multiline header comment (`/** ... */` or `""" ... """`).
   - Every key function, component, route handler, and non-trivial variable has a single-line comment above it.
4. **Validation & Typing Check:**
   - Frontend forms use React Hook Form + Zod; no `any` types without justification.
   - Backend endpoints use Pydantic v2 schemas and async SQLAlchemy 2.0 sessions.
   - No `shadcn/ui` imports or dependencies introduced.
5. **Moderation & Domain Rules:**
   - Posts have Title + Body only (no post image uploads).
   - Chat retention trims each channel to the latest 100 messages.
   - Anonymous complaints never leak `author_id` or real author metadata to non-owners.
6. **Docs Sync:**
   - If any route, table, or env var changed, `docs/` is updated accordingly.
