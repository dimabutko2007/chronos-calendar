# Chronos — Expedition Field Journal Calendar

## 1. Short Description

- **Name:** **Chronos** (*Expedition Field Journal Calendar*)
- **Overview:** Chronos is a full-stack collaborative and personal time-management web application styled as an **Expedition Field Journal** (*National Geographic Vintage Modern*). Its translucent frosted-glass workspace (`glass-tablet`) is layered over 10 historical eras with dedicated Day and Night visuals, combining structured scheduling views (Week, Month, Year, Agenda, Tasks Kanban), real-time Socket.io collaboration, participant availability discovery, and email reminders.
- **Tech Stack:**
  - **Frontend:** React 18 (`react`, `react-dom`), Vite 6, React Router DOM 6, Tailwind CSS 3, Axios, `date-fns`, `lucide-react`, `socket.io-client`
  - **Backend:** Node.js 22, Express 4, Mongoose 8, Zod, JSON Web Token (`jsonwebtoken`), `bcryptjs`, `date-holidays`, `nodemailer`, `node-cron`, `socket.io`, `helmet`, `cors`, `cookie-parser`, `morgan`
  - **Database & Infrastructure:** MongoDB 7, Mailpit (local SMTP server and inbox UI), Nginx, Docker & Docker Compose

---

## 2. Screenshots of Your Solution

1. **Week View (Light / Day Era)** — main calendar workspace featuring a 24-hour time grid, ISO week numbers (`W01–W53`), national holidays, 50% default surface opacity, and overlap-aware event layout.  
   ![Week View Day Era](./docs/screenshots/01-week-view-day.png)

2. **Time Machine & Dark Mode (Dark / Night Era)** — Time Machine popover for switching between `Light (Day)` and `Dark (Night)` lighting with dedicated `/eras/day` and `/eras/night` illustrations, selecting any of the 10 eras, toggling **Freeze Time**, and adjusting **Tablet Opacity**.  
   ![Time Machine and Night Theme](./docs/screenshots/02-time-machine-night.png)

3. **Event Details & Real-Time Event Discussion** — event preview modal displaying participants, RSVP statuses, `.ics` export, public share link generation, and an interactive event mini-chat with editing and deleting of own messages.  
   ![Event Details and Discussion](./docs/screenshots/03-event-details-chat.png)

4. **Month, Year, Agenda & Tasks Kanban Views** — alternative schedule representations including the monthly grid (`Wk` column) and the 3-column task board (`To Do`, `In Progress`, `Done`).  
   ![Month and Kanban Views](./docs/screenshots/04-month-kanban-views.png)

5. **Authentication, Password Reset & Explorer Profile** — login and email-based password reset flow alongside the profile settings modal (avatar upload/initials badge, timezone selector, and holiday region).  
   ![Auth Password Reset and Profile](./docs/screenshots/05-auth-password-reset.png)

6. **Responsive Mobile Layout & Deep Space 404 Page** — compact mobile top bar preserving live search and current time on the 3rd row, and the dedicated `404` page with a fixed `/21-space.webp` backdrop, Lunar typography, and locked opacity/era controls.  
   ![Mobile Layout and 404 Page](./docs/screenshots/06-mobile-and-404.png)

---

## 3. Requirements and Dependencies

### Containerized Setup (Recommended)
- **Docker** and **Docker Compose v2** (`docker compose`)
- Available host ports: `5173` (Frontend / Nginx), `5000` (Backend REST API & Socket.io), `27017` (MongoDB), `8025` (Mailpit Web UI), `1025` (Mailpit SMTP)

### Local Development Setup (Without Docker)
- **Node.js** v20+ (`node:22-alpine` is used in Docker) and **npm**
- Running **MongoDB 7** instance (or connection string in `MONGO_URI`)
- SMTP server (local **Mailpit** or external SMTP credentials for email verification, password reset links, invitations, and reminders)

### Core Project Dependencies
- **Client (`chronos/client/package.json`):** `react`, `react-dom`, `react-router-dom`, `axios`, `date-fns`, `lucide-react`, `socket.io-client`, `tailwindcss`, `vite`
- **Server (`chronos/server/package.json`):** `express`, `mongoose`, `zod`, `jsonwebtoken`, `bcryptjs`, `date-holidays`, `nodemailer`, `node-cron`, `socket.io`, `helmet`, `cors`, `cookie-parser`, `dotenv`, `morgan`

---

## 4. How to Run Your Solution

### Option 1: Docker Compose (Single Command)

1. Navigate to `chronos/` and create `.env` from `.env.example` if needed:
   ```bash
   cd chronos
   cp .env.example .env
   ```
2. Build and start all services (`mongo`, `mailpit`, `server`, `client`):
   ```bash
   docker compose up -d --build
   ```
3. Access the running services:
   - **Chronos Web App (Frontend):** http://localhost:5173
   - **Backend REST API & Healthcheck:** http://localhost:5000/api/health
   - **Mailpit Web UI (Email Inbox):** http://localhost:8025
   - **MongoDB:** `mongodb://localhost:27017/chronos`
4. Stop the stack (MongoDB data persists in the `mongo_data` volume):
   ```bash
   docker compose down
   ```

### Option 2: Local Development (Without Docker)

1. Ensure MongoDB is running and environment variables are configured in `chronos/.env`.
2. Start the backend server:
   ```bash
   cd chronos/server
   npm install
   npm run dev
   ```
3. In another terminal, start the frontend development server:
   ```bash
   cd chronos/client
   npm install
   npm run dev
   ```

### Running Unit Tests

```bash
cd chronos/server && npm test
cd chronos/client && node --test tests/*.test.js
```

---

## 5. Features (Act: Basic & Act: Creative)

### Core Functionality (Act: Basic)
- **Authentication & Explorer Profiles:**
  - User registration and login backed by JWT tokens, `bcryptjs` password hashing, and `Zod` request validation.
  - Email verification (`/verify-email`), email change verification, and **Forgot / Reset Password** (`/forgot-password`, `/reset-password`) via email links.
  - Profile management: custom avatar image upload (`image/jpeg` up to `512kb`) or deterministic colored initials badge, timezone selection, and national holiday region selection (theme-aware dropdown styling in both Light and Dark modes).
- **Calendars & Role-Based Access Control (RBAC):**
  - Automatic creation of a protected, non-deletable, always-visible **Personal Expedition** default calendar upon registration.
  - Full CRUD for additional calendars, visibility toggles, and personal display color overrides.
  - Calendar sharing by email or username with **RBAC** permissions (`Owner`, `Editor`, `Viewer`).
- **Events, Categories & Grid Interaction:**
  - Three entry categories: **Arrangement** (time-bounded meeting with participants), **Reminder** (point-in-time alert), and **Task** (action item with status tracking).
  - Three creation flows: clicking any empty day/hour cell, navigating to `/events/new`, or pressing hotkey **`N`**.
  - **10-minute drag-and-drop snapping**: each hour cell is subdivided into six 10-minute intervals, and events can be dropped into time slots that already contain existing events.
  - Readable compact & overlapping layout (`MIN_VISUAL_MINUTES = 20`, `HOUR_HEIGHT_PX = 84`): overlapping short tasks keep both title and time visible without clipping, and boundary events (e.g., `17:55–18:00` or zero-duration `19:00–19:00`) stay strictly inside their respective hour cell.
- **Navigation, Search & Responsiveness:**
  - **Week** (with ISO week numbers `W01–W53`), **Month** (with `Wk` column), and **Year** views.
  - Live title search, category and calendar filters, timezone badge, and live clock.
  - Responsive mobile UI with a slide-over drawer and a 3-row top header on narrow screens so search and current time remain accessible.
  - Regional national holidays powered by `date-holidays`.

### Creative Functionality (Act: Creative)
- **10-Era Time Machine & Day/Night Theme Engine:**
  - Smooth `1.2s` crossfades across 10 historical eras (*Mesozoic Era* → *Future Earth*), using dedicated `/eras/day/` (`01`–`10`) and `/eras/night/` (`11`–`20`) webp backgrounds matched to Light and Dark themes.
  - Automatic hourly era synchronization (`new Date().getHours() % 10`) with manual **Freeze Time** override.
  - **Tablet Opacity** slider defaulting to **50%**, automatically locked at 50% on authentication/password-reset pages, `/events/new`, and the `404` page.
- **Dedicated 404 Deep Space Page:**
  - Fixed `/21-space.webp` cosmic backdrop for both Light and Dark themes, locked 50% surface opacity, locked `Deep Space` era selector, and a centered Lunar-styled **404** headline.
- **Real-Time Collaboration & Event Discussion (`Socket.io`):**
  - Live updates across connected sessions when calendars or events are created, modified, or removed.
  - Per-event real-time mini-chat (**Event Discussion**) supporting **editing and deleting own messages**.
- **Email Dispatch & Cron Reminders (`Nodemailer` + `node-cron`):**
  - HTML email notifications for event invitations, verification, and password recovery.
  - Scheduled background reminders (`node-cron`) delivering both email alerts and in-app notifications.
- **Find a Time:** Conflict-free slot detection across invited participants for a chosen date (`/api/events/find-a-time`).
- **Recurring Events:** Daily, weekly, and monthly recurrence expansion with single-occurrence or series editing.
- **Public Share Links & `.ics` Export:** Unauthenticated read-only event view (`/shared/:token`) and standard iCalendar (`.ics`) file export.
- **Agenda, Kanban & Hotkeys:** Chronological **Agenda** view, 3-column **Tasks Kanban** board (`To Do`, `In Progress`, `Done`), and keyboard shortcuts (`N`, `T`, `W`, `M`, `Y`, `Esc`).

---

## 6. Progress After Every CBL Stage

1. **Engage:**
   - Defined the core challenge: building a collaborative, timezone-aware calendar application that pairs strict scheduling precision with an engaging, atmospheric visual identity inspired by historical eras and expedition journals.
   - Mapped core user scenarios: personal and shared team calendars, visual overlap clarity, task tracking, and contextual discussion inside events.

2. **Investigate:**
   - Evaluated and selected the MERN stack with layered backend separation (`Routes → Controllers → Services → Repositories → Models`).
   - Selected `Zod` for schema validation, `date-fns` for ISO week and date arithmetic, `date-holidays` for offline-capable regional holidays, and `Socket.io` for live multi-client state updates.
   - Designed a custom geometric overlap-partitioning layout engine in place of heavy third-party calendar UI libraries.

3. **Act: Basic:**
   - Containerized `mongo`, `mailpit`, `server`, and `client` (Nginx) in `docker-compose.yml`.
   - Implemented JWT authentication, email verification, password reset via email, user profiles with avatars/timezones/holiday regions, calendar CRUD, RBAC sharing, event CRUD, 3 creation flows, Week/Month/Year views, live filtering, 10-minute drag-and-drop with overlap allowance, and `MIN_VISUAL_MINUTES = 20` visual sizing.

4. **Act: Creative:**
   - Built the 10-Era Time Machine with separate Day/Night webp sets, Tablet Opacity control (default 50% with locks on standalone forms and 404), and the Deep Space Lunar `404` page.
   - Added real-time Socket.io sync, Event Discussion with message edit/delete, Find a Time availability checks, recurring events, `.ics` export, public `/shared/:token` links, Agenda and Kanban views, and `node-cron` email/in-app reminders.
   - Added automated unit tests for both server and client utilities using `node --test`.

---

## 7. Algorithm of the Whole Program

1. **Client Initialization & Context Hydration (`App.jsx`):**
   - `ThemeEraProvider` restores theme (`light`/`dark`), `surfaceOpacity` (defaulting to `0.5`), and `freezeTime`/`eraIndex` from `localStorage`, applying CSS custom properties and selecting `/eras/day/` or `/eras/night/` background assets.
   - `AuthProvider` validates the active JWT session via `/api/auth/me`; once authenticated, `SocketProvider` establishes the `Socket.io` connection.

2. **Routing & Surface Isolation (`App.jsx`):**
   - `ProtectedRoute` guards `CalendarWorkspace` (`/`) and `CreateEventPage` (`/events/new`).
   - Public routes handle `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `/invitation`, and `/shared/:token`.
   - Unmatched routes (`*`) render `NotFoundPage` with `/21-space.webp`, fixed 50% surface opacity, and locked era selection.

3. **Data Fetching & Live Synchronization (`useCalendarData`):**
   - Fetches visible calendars, date-range events (with timezone conversion and recurrence expansion), and regional national holidays from `/api/holidays`.
   - Listens to `Socket.io` broadcasts to update local calendars, events, and Event Discussion messages immediately without manual refresh.

4. **Week Grid Geometry, Overlap Partitioning & Drag-and-Drop (`WeekView.jsx` + `overlapLayout.js`):**
   - `layoutOverlappingEvents` converts each event on a day into `[startMin, endMin]` within `[0, 1440]` minutes.
   - Enforces `MIN_VISUAL_MINUTES = 20` while clamping expanded short events against hour boundaries so boundary events (such as `17:55–18:00`) do not spill into `18:00`, and zero-duration boundary points (such as `19:00–19:00`) stay anchored at `19:00–19:20`.
   - Sorts intervals chronologically, groups overlapping events into connected clusters, greedily assigns non-overlapping columns (`widthPercent = 100 / totalCols`, `leftPercent`), and projects cards onto the 24-hour grid (`HOUR_HEIGHT_PX = 84`).
   - During drag-and-drop, pointer offsets in a day column snap via `snapTenMinuteOffset` to 10-minute increments—allowing drops onto occupied slots—and persist updates via `PATCH /api/events/:id`.

5. **Backend Request Pipeline & Scheduled Jobs (`chronos/server`):**
   - Incoming `/api/*` requests pass through `helmet`, `cors`, JWT `requireAuth`, and `Zod` validation middleware.
   - Controllers delegate to domain services (RBAC enforcement for `Owner`/`Editor`/`Viewer`, recurrence expansion, `findATime` slot calculation, `.ics` formatting), backed by Mongoose repositories and models (`User`, `Calendar`, `Event`, `EventMessage`, `Notification`).
   - `email.service.js` dispatches transactional emails via `Nodemailer`, while `reminder.service.js` runs periodic `node-cron` sweeps to trigger upcoming event reminders.
