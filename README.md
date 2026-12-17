# CampusBoard

A full-stack university community, discussion, and issue-reporting platform designed with a clean **Facebook Groups** experience — built with **Next.js (App Router)**, **FastAPI**, **Socket.IO**, **Supabase**, and **Google Gemini AI**.

> **Live Demo:** [https://campusboard-five-ebon.vercel.app](https://campusboard-five-ebon.vercel.app)  
> **UI/UX Design in Figma:** [View the full CampusBoard Figma Design System & Screens](https://www.figma.com/design/sPRXUQUE1JFRa4xVzCDVHk/CampusBoard?node-id=0-1&t=Nx5aWrEOSODgDQNI-1)

---

## App Preview

### Campus Discussion Feed
![CampusBoard Discussion Feed](docs/designs/04-feed-desktop.png)

### Complain Board (Anonymous Reporting & Solved Tracking)
![CampusBoard Complain Board](docs/designs/05-complaints-desktop.png)

### Upcoming Campus Events & Live RSVPs
![CampusBoard Upcoming Events](docs/designs/08-events-desktop.png)

### Real-Time Student Chat (Socket.IO)
![CampusBoard Real-Time Live Chat](docs/designs/09-chat-desktop.png)

---

## Core Features
- **Authentication, Onboarding & 1-Click Demo Login:** Email/password, **Login with Google** via Supabase Auth, first-login onboarding (Full Name, Department, optional Bio & Batch), and **4 pre-seeded Demo Accounts** (1 Admin + 3 Students across CSE, EEE, BBA) for instant preview.
- **Facebook Groups-Style Feed & Complain Board:**
  - Single campus-wide community with tabs for **Feed**, **Complain Board**, **Upcoming Events**, and **Live Chat**.
  - Text posts (Title + Body) with category/department tags, optional anonymous posting on Complaints, upvote/downvote, Solved badge, pinned announcements (Admin), delete own posts, and 1-level nested comment replies.
  - Pagination and filtering (board type, category, department, solved status, timeframe).
- **Upcoming Events:** Open event creation for any authenticated student or admin, creator-or-admin editing and deletion, upcoming/past filtering, and live RSVP counts.
- **Real-Time Chat (Socket.IO):** Preset channels (`#general`, `#academics`, `#campus-life`, `#help`) with online presence, typing indicators, and automatic 100-message rolling retention per channel.
- **Dual-Layer Moderation:** Custom English & Bangla/Banglish slang detector + **Google Gemini API** structured JSON moderation before saving or broadcasting any post, comment, or chat message.
- **User Profiles:** Personal profile page with avatar upload (Supabase Storage), own posts/comments, and public profile views when clicking any student's name or avatar.
- **Light / Dark / System Mode:** Class-based dark mode with zero-flash persistence, custom CampusBoard brand icon, and subtle CSS micro-interactions respecting `prefers-reduced-motion`.

---

## Pre-Seeded Demo Accounts
When deployed with `SEED_DEMO_DATA=true` (or seeded via `python -m scripts.seed_demo --force`), four accounts are provisioned automatically (password: `CampusBoard@2026`):

| Role | Name | Department | Email |
| :--- | :--- | :--- | :--- |
| **Admin** | Dr. Nadia Rahman | Administration | `admin@campusboard.edu` |
| **Student** | Rafiul Islam | CSE | `rafi.cse@campusboard.edu` |
| **Student** | Tanvir Ahmed | EEE | `tanvir.eee@campusboard.edu` |
| **Student** | Mehzabin Chowdhury | BBA | `mehzabin.bba@campusboard.edu` |

---

## Repository Structure
```text
CampusBoard/
├── client/          # Next.js (App Router), TypeScript, Tailwind CSS, Lucide React
├── server/          # FastAPI, SQLAlchemy 2.0, Alembic, python-socketio, Gemini API
├── docs/            # Architecture, schema, API contract, Figma designs, deploy runbook
└── render.yaml      # Render production blueprint (auto-migrates & seeds demo data)
```

## Documentation
- [Figma Design File](https://www.figma.com/design/sPRXUQUE1JFRa4xVzCDVHk/CampusBoard?node-id=0-1&t=Nx5aWrEOSODgDQNI-1)
- [Architecture](docs/architecture.md)
- [Tech Stack (Full Inventory)](docs/tech-stack.md)
- [Pages & Figma Design Plan](docs/pages-and-design.md)
- [Database Schema](docs/database-schema.md)
- [API & Socket.IO Contract](docs/api-contract.md)
- [Production Deployment Runbook](docs/deployment.md)
- [Phase & Commit Plan](docs/plan.md)
- [Agent & Engineering Rules](AGENTS.md)
