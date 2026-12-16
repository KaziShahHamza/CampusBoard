# CampusBoard (v2) — Pages & Figma Design Plan

CampusBoard follows a **single campus-wide Facebook Group** mental model. Below is the complete list of pages and modals to design in Figma. Once you share the PNGs for each page, we will implement them pixel-faithfully in Tailwind CSS + Lucide React.

---

## Global Group Shell (Persistent across authenticated pages)
Like Facebook Groups, authenticated pages share a consistent layout shell:
- **Top Navigation Bar:** CampusBoard logo/title, quick search input, notification/admin badge, and logged-in user avatar dropdown (My Profile, Edit Profile, Logout).
- **Group Header Banner (on Feed / Complaints / Events / Members):** Campus cover banner, group title ("CampusBoard — University Community"), member count, and horizontal **Group Navigation Tabs**:
  1. **Discussion (Feed)** (`/`)
  2. **Complain Board** (`/complaints`)
  3. **Upcoming Events** (`/events`)
  4. **Live Chat** (`/chat`)
  5. **Members** (`/members`)
- **3-Column Desktop Layout (collapses cleanly on tablet/mobile):**
  - **Left Sidebar:** Quick navigation links, Department filter shortcuts, and user mini-card.
  - **Center Column:** Main feed, complaints list, events list, or post detail.
  - **Right Sidebar:** Pinned Announcements widget, Next Upcoming Event preview card, and Group Rules / Moderation notice.

---

## Page-by-Page Inventory (9 Pages + 4 Key Modals)

### 1. Login Page (`/login`)
- Email + Password form (React Hook Form + Zod validation).
- **"Continue with Google"** primary OAuth button.
- Link to `/register`.
- Clean university-themed split or centered card layout.

### 2. Register Page (`/register`)
- Full Name, Email, Password, Confirm Password form with inline Zod validation.
- **"Continue with Google"** OAuth button.
- Link to `/login`.

### 3. First-Login Onboarding Page (`/onboarding`)
- Shown automatically once after first email or Google login if profile is incomplete.
- Required: **Full Name**, **Department** (dropdown: CSE, EEE, BBA, Civil, Architecture, English, Law, Pharmacy, etc.).
- Optional: **Batch / Year**, **Short Bio**, **Profile Picture upload**.

### 4. Main Discussion Feed (`/`)
- **"What's on your mind?"** composer bar at top (clicking opens Create Post Modal).
- **Pinned Announcements** section at top of feed (Admin-pinned posts).
- **Filter & Sort Bar:** Filter by Department, Category (`Academic`, `Hostel`, `Transport`, `IT`, `Campus Life`, `General`), Solved Status (`All`, `Open`, `Solved`), Timeframe (`Today`, `This Week`, `This Month`, `All Time`), and Sort (`Newest`, `Most Upvoted`).
- **Post Cards (Facebook Group style):**
  - Author avatar & name (clickable → opens Public Profile), Department badge, relative timestamp, Board badge (`Discussion` / `Complaint`), Category tag, and **Solved** green badge (if solved).
  - Post **Title** + **Body** text (no post images).
  - Action bar: Upvote / Downvote with net score, Comment count button, Mark as Solved button (Author or Admin), Pin toggle (Admin), Delete button (Author or Admin).
- **Pagination Controls:** "Load More" or numbered pagination via TanStack Query.

### 5. Complain Board (`/complaints`)
- Dedicated filtered view of `board_type = 'complaint'` posts.
- Highlighted **"Report an Issue / File Complaint"** button (opens composer pre-selected to Complaint with **Anonymous posting toggle**).
- Status summary strip (Total Open vs. Solved Complaints) + Department/Category/Time filters.
- Anonymous complaints display `"Anonymous Student"` + masked avatar (never exposing the real author to non-admins).

### 6. Single Post Detail Page (`/posts/[id]`)
- Full post card with voting, solved status, and author/admin actions.
- **Comments Section:**
  - Top-level comment composer (Zod validated + AI moderated).
  - Comment list with clickable author name/avatar, timestamp, delete own comment, and **"Reply"** button for **1-level nested replies**.

### 7. Upcoming Events Page (`/events`)
- Grid or vertical list of upcoming campus events (Title, Date/Time, Location, Organizer/Department, Description, Interested/Going count + RSVP toggle button).
- Filter: `Upcoming` vs. `Past Events`.
- **Admin-only:** `"+ Create Event"` button, Edit Event, and Delete Event actions.

### 8. Live Chat Page (`/chat`)
- Full-height split chat workspace (no right sidebar):
  - **Left Channel List:** `#general`, `#academics`, `#campus-life`, `#help` + live online user count indicator.
  - **Main Chat Window:** Last 100 messages in the selected channel (auto-scrolling, clickable sender avatar/name, timestamps, typing indicator `"X is typing..."`, and message composer with moderation feedback).

### 9. Members Directory (`/members`) & User Profile Pages (`/profile` & `/users/[id]`)
- **Members Directory (`/members`):** Searchable/filterable list of students by Name or Department, showing Admins badge and clicking any member opens `/users/[id]`.
- **Personal Profile (`/profile`):**
  - Cover/header with Avatar upload button (Supabase Storage `avatars` bucket), Full Name, Department, Batch, Bio, Role badge, and **Edit Profile** button.
  - Tabs: **My Posts** and **My Comments**.
- **Public Profile (`/users/[id]`):**
  - Read-only view of a student's avatar, Full Name, Department, Batch, Bio, and their public (non-anonymous) posts and comments.

---

## Key Modals / Drawers to Design
1. **Create Post Modal** (Board toggle: Discussion / Complaint, Title, Body, Category, Department, Anonymous toggle if Complaint, inline moderation error banner).
2. **Create / Edit Event Modal** (Admin only: Title, Description, Date & Time, Location, Department/Organizer).
3. **Edit Profile Modal** (Full Name, Department, Batch, Bio, Avatar upload preview).
4. **Public Profile Quick-View Modal or Navigation** (Optional quick popover when clicking a user's avatar/name, with "View Full Profile" link to `/users/[id]`).

---

## Figma Handoff Order (Suggested)
1. **Batch 1 (Auth):** `/login`, `/register`, `/onboarding`
2. **Batch 2 (Core Group Shell & Feed):** `/` (Feed), `/complaints`, Create Post Modal, `/posts/[id]`
3. **Batch 3 (Community Features):** `/events`, `/chat`, `/members`, `/profile` & `/users/[id]`
