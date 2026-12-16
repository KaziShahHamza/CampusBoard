# CampusBoard (v2)

A full-stack university discussion, issue-reporting, and community platform where students can:
- **Authentication:** Register/login with email/password or **Login with Google** (Supabase Auth).
- **User Profiles:**
  - Personal profile page showing the user's own posts, comments, department, full name, and **profile picture upload** (stored in Supabase Storage).
  - Clicking a user's name or profile picture on posts/comments opens their public profile info (full name, department, profile pic, etc.).
- **Home Feed & Posts:**
  - Create, upvote/downvote, mark as solved, **delete own posts**, and comment.
  - **Pagination & Filtering** on the home feed (filter by problem type, department, time, etc.).
- **Dedicated Boards:** Complain Board, Request Board, and **Upcoming Events** section.
- **Real-Time Chat:** Live student chat using **Socket.IO**.
- **AI Moderation:** All posts, comments, and chat messages are checked for slang/inappropriate language using the **Google Gemini API** before saving/broadcasting.

## Tech Stack
- **Frontend:** Next.js (App Router, TypeScript) + Tailwind CSS → deployed on **Vercel**
- **Backend:** Python + **FastAPI** + **`python-socketio`** (ASGI) + **`google-genai`** (Gemini API) → deployed on **Render**
- **Database, Auth & Storage:** **Supabase** (PostgreSQL + Supabase Auth for Google/email login + Supabase Storage for profile/post images)

## Architecture Notes
- `frontend/` (Next.js) and `backend/` (FastAPI) in a monorepo structure.
- Verify Supabase JWTs in FastAPI for protected routes (creating/deleting posts, commenting, updating profile).
- Configure CORS in both FastAPI and `python-socketio` for the Vercel frontend URL.
- Use environment variables for all secrets (`DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_JWT_SECRET`, `GEMINI_API_KEY`, `NEXT_PUBLIC_API_URL`).
