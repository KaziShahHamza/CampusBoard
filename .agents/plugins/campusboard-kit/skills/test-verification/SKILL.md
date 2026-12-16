---
name: test-verification
description: >-
  Standardized test and lint verification runbook for CampusBoard backend
  (pytest, ruff) and frontend (tsc, vitest, playwright) prior to PR creation.
---

# CampusBoard Test Verification Runbook

Run the applicable checks for every phase before opening a Pull Request into `main`.

## Backend Verification (`backend/`)
1. **Lint & Format:**
   ```bash
   ruff check .
   ruff format --check .
   ```
2. **Unit & Integration Tests:**
   ```bash
   pytest -v
   ```
3. **Required Coverage Areas:**
   - JWT validation (valid, expired, tampered, missing).
   - RBAC & IDOR (student vs. admin, owner vs. non-owner).
   - Anonymous complaint masking.
   - English + Bangla/Banglish slang filter & Gemini fallback.
   - 100-message chat retention pruning.

## Frontend Verification (`frontend/`)
1. **Typecheck:**
   ```bash
   npx tsc --noEmit
   ```
2. **Unit & Component Tests:**
   ```bash
   npm run test
   ```
3. **E2E Tests (Phase 7 & major UI milestones):**
   ```bash
   npx playwright test
   ```

## Line Count Verification (Repo-Wide)
Check that no source file exceeds 350 lines before pushing:
```bash
find frontend/src backend/app -type f \( -name "*.ts" -o -name "*.tsx" -o -name "*.py" \) -exec wc -l {} + | sort -nr | head -n 20
```
