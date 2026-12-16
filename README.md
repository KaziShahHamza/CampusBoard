# CampusBoard

A full-stack university community, discussion, and issue-reporting platform designed with a **Facebook Groups** experience.

## Core Features
- **Authentication & Onboarding:** Email/password and **Login with Google** via Supabase Auth, with a first-login onboarding flow (Full Name, Department, optional Bio & Batch).
- **Facebook Groups-Style Feed & Complain Board:**
  - Single campus-wide community with tabs for **Feed**, **Complain Board**, **Upcoming Events**, and **Live Chat**.
  - Text posts (Title + Body) with category/department tags, optional anonymous posting on Complaints, upvote/downvote, Solved badge, pinned announcements (Admin), delete own posts, and 1-level nested comment replies.
  - Pagination and filtering (board type, category, department, solved status, timeframe).
- **User Profiles:** Personal profile page with avatar upload (Supabase Storage), own posts/comments, and public profile views when clicking any student's name or avatar.
- **Upcoming Events:** Campus events calendar/board where any authenticated user can create events, creators/admins can edit or delete, and students can RSVP with live interested counts.
- **Real-Time Chat (Socket.IO):** Preset channels (`#general`, `#academics`, `#campus-life`, `#help`) with online presence, typing indicators, and automatic 100-message rolling retention per channel.
- **Dual-Layer Moderation:** Custom English & Bangla/Banglish slang detector + **Google Gemini API** structured JSON moderation before saving or broadcasting any post, comment, or chat message.

## Documentation
- [Architecture](docs/architecture.md)
- [Tech Stack (Full Inventory)](docs/tech-stack.md)
- [Pages & Figma Design Plan](docs/pages-and-design.md)
- [Database Schema](docs/database-schema.md)
- [API & Socket.IO Contract](docs/api-contract.md)
- [Phase & Commit Plan](docs/plan.md)
- [Agent & Engineering Rules](AGENTS.md)
