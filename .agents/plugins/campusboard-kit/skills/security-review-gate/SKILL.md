---
name: security-review-gate
description: >-
  Pre-PR security audit checklist for CampusBoard covering Supabase JWT
  verification, RBAC/IDOR checks, anonymous complaint privacy, SQLi/XSS,
  CORS, rate limiting, and AI moderation bypass resilience.
---

# CampusBoard Security Review Gate

Run this security audit on every feature branch before opening a PR into `main`.

## Security Checklist
1. **Authentication & JWT Integrity:**
   - All protected REST routes verify Supabase JWTs server-side via `PyJWT` (signature, expiration, audience).
   - Socket.IO handshake rejects unauthenticated or expired JWT connections.
   - Never trust `user_id`, `email`, or `role` from request bodies or query parameters.
2. **Authorization (RBAC & IDOR):**
   - Post/comment deletion checks `author_id == current_user.id` OR `current_user.role == 'admin'`.
   - Mark-solved checks `author_id == current_user.id` OR `current_user.role == 'admin'`.
   - Pinning posts strictly requires `current_user.role == 'admin'`; editing/deleting Events requires `event.created_by == current_user.id` OR `current_user.role == 'admin'`.
   - Anonymous complaint responses strip `author_id` and author profile fields so identity cannot be inferred from JSON payloads.
3. **Input Validation & Injection Prevention:**
   - Zero raw string-interpolated SQL; use SQLAlchemy parameterized queries only.
   - No `dangerouslySetInnerHTML` in React components.
   - Avatar uploads validate MIME type (`jpeg`, `png`, `webp`), max size (`2 MB`), and user-scoped storage paths.
4. **Moderation & Prompt Injection Resilience:**
   - Gemini moderation prompt isolates untrusted user content in structured delimiters and enforces strict JSON output schema.
   - Local English + Bangla/Banglish filter handles Unicode normalization, zero-width characters, and leetspeak obfuscation.
5. **CORS, Rate Limiting & Secrets:**
   - CORS origins are explicitly configured (no wildcard `*` with credentials) in both FastAPI and `python-socketio`.
   - SlowAPI rate limits protect write/moderation/voting endpoints.
   - Zero hardcoded secrets, tokens, or `.env` files tracked in git (`git status` / `git diff`).
