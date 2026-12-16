# CampusBoard — Production Deployment Runbook

CampusBoard deploys as a three-tier stack:
- **Database, Auth & Avatar Storage:** Supabase (PostgreSQL + Auth + `avatars` Storage bucket)
- **Backend API & Live Chat (Socket.IO):** Render Web Service ([render.yaml](../render.yaml))
- **Frontend (Next.js App Router):** Vercel ([client/vercel.json](../client/vercel.json))

---

## 1. Supabase Setup
1. Create a new Supabase project and note:
   - **Project URL** (`SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_URL`)
   - **Anon Public Key** (`NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - **JWT Secret** (`SUPABASE_JWT_SECRET`, under *Project Settings → API → JWT Settings*)
   - **Direct / Pooler PostgreSQL Connection String** (`DATABASE_URL`, prefixed with `postgresql+asyncpg://`)
2. **Authentication Providers:**
   - Enable **Email** (password) and **Google OAuth** under *Authentication → Providers*.
   - Under *Authentication → URL Configuration*, set:
     - **Site URL:** `https://<your-vercel-domain>`
     - **Redirect URLs:** `https://<your-vercel-domain>/auth/callback` and `http://localhost:3000/auth/callback`
3. **Avatar Storage Bucket (`avatars`):**
   - Create a public Storage bucket named `avatars`.
   - Enforce file size limit `2 MB` and MIME types `image/jpeg`, `image/png`, `image/webp`.
   - Add RLS policies on `storage.objects` allowing authenticated users to `INSERT` / `UPDATE` only when `(storage.foldername(name))[1] = auth.uid()::text`.

---

## 2. Backend Deployment (Render)
1. In Render, click **New → Blueprint** and connect the `CampusBoard` GitHub repository (Render reads `render.yaml` automatically).
2. Configure the secret environment variables:
   - `DATABASE_URL`: `postgresql+asyncpg://...` (from Supabase)
   - `SUPABASE_URL`: `https://<project-ref>.supabase.co`
   - `SUPABASE_SERVICE_ROLE_KEY`: Supabase service role key (used by `scripts.seed_demo` to provision the 4 demo accounts idempotently)
   - `SEED_DEMO_DATA`: `true` (automatically seeds the 4 demo accounts and sample campus data on deploy; set `false` to skip)
   - `SUPABASE_JWT_SECRET`: Supabase JWT secret (HS256)
   - `CORS_ORIGINS`: `https://<your-vercel-domain>` (comma-separated if multiple; never `*`)
   - `GEMINI_API_KEY`: Google AI Studio API key (for Layer-2 moderation)
   - `ALLOWED_EMAIL_DOMAINS` *(optional)*: e.g. `university.edu` to restrict signups
3. Deploy — Render runs `alembic upgrade head && python -m scripts.seed_demo` automatically on startup (creating all tables, preset chat channels, and idempotent demo data when `SEED_DEMO_DATA=true`), then starts Uvicorn.
4. Verify `GET https://<your-render-service>.onrender.com/health` returns `{"status":"ok","environment":"production"}`.

---

## 3. Frontend Deployment (Vercel)
1. Import the `CampusBoard` GitHub repository in Vercel.
2. Set **Root Directory** to `client`.
3. Configure Environment Variables:
   - `NEXT_PUBLIC_API_URL`: `https://<your-render-service>.onrender.com`
   - `NEXT_PUBLIC_SOCKET_URL`: `https://<your-render-service>.onrender.com`
   - `NEXT_PUBLIC_SUPABASE_URL`: `https://<project-ref>.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Supabase anon public key
4. Deploy and confirm your Vercel domain matches `CORS_ORIGINS` on Render and Redirect URLs on Supabase.

---

## 4. Promote First Admin & Smoke Test
1. Sign up and complete `/onboarding` with your admin email.
2. Promote your user to `admin` in Supabase SQL Editor:
   ```sql
   UPDATE profiles SET role = 'admin' WHERE email = 'admin@university.edu';
   ```
3. Run end-to-end verification against production:
   ```bash
   cd client
   PLAYWRIGHT_BASE_URL=https://<your-vercel-domain> npm run test:e2e
   ```
4. Confirm:
   - Login / Register / Google OAuth + first-login `/onboarding` work.
   - Slang/profanity in English and Bangla/Banglish is blocked on posts, comments, and chat.
   - Anonymous complaints hide author identity from other students.
   - Admin can pin announcements and create/edit/delete Upcoming Events.
   - Live Chat broadcasts messages in real time and retains strictly the latest 100 messages per channel.
