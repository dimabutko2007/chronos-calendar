# Chronos — Expedition Field Journal Calendar

**Chronos** is a full-stack collaborative time-management and calendar application styled as an **Expedition Field Journal** (*National Geographic Vintage Modern*), featuring a translucent frosted-glass calendar workspace layered over 10 historical eras synchronized to time.

---

## Key Features

### Core Functionality (Act: Basic)
- **Authentication & Regional Profiles**:
  - Registration & Login (JWT + `bcryptjs` hashing) with clear validation messages.
  - Automatic creation of a protected, non-deletable, always-visible **Personal Expedition** default calendar upon registration.
  - **Explorer Avatars**: Upload a profile photo or use a styled color badge with 1–2 uppercase initials. Photos and the registration palette color are persisted in MongoDB.
  - **Regional National Holidays**: Built-in national holiday calendar powered by `date-holidays` matching the user's selected region (e.g., `UA`, `US`, `GB`, `PL`, `DE`).
- **Calendars Management**:
  - Create, edit (title, description, color), toggle visibility, and delete additional calendars.
  - Share calendars with registered users by username or email with **Role-Based Access Control** (`Owner`, `Editor`, `Viewer`).
  - Personal display color override for shared calendars and shared events.
- **Events & Categories**:
  - Three distinct categories: **Arrangement** (default 1-hour span & participants), **Reminder** (point-in-time alert), and **Task** (deadline + completion status).
  - **Three Event Creation Flows**:
    1. Click any empty day or hour cell → inline modal (no redirect).
    2. Click **Create Event** button → dedicated `/events/new` route.
    3. Press hotkey **`N`** → instant quick-create modal.
  - Custom per-event color override, editing, deletion, clickable detail preview, and accurate duration/overlap rendering.
- **Interface & Navigation**:
  - **Week** (with **ISO week numbers** `W01–W53`), **Month** (with `Wk` column), and **Year** views.
  - Date pagination (`<`, `Today`, `>`), scrollable 24-hour time ruler, live title search, and category/calendar filters.
  - Fully responsive layout (desktop, tablet, mobile drawer).

### Creative & Expedition Features (Act: Creative)
- **10-Era Time Machine & Theme Engine**:
  - Smooth `1.2s` CSS opacity crossfade across 10 pre-rendered historical eras (*Mesozoic Era* → *Future Earth*).
  - Synchronized globally by default to the current hour (`new Date().getHours() % 10`), with a **Time Machine** popover containing a Light/Dark segmented switch, a 10-point compass slider (auto-enabling **Freeze Time**), and `localStorage` persistence.
- **Real-Time Collaboration (`Socket.io`)**: Live synchronization of created, updated, or deleted events/calendars and real-time event mini-chat messages across connected sessions.
- **Email Invites & Cron Reminders (`Nodemailer` + `node-cron`)**: Automatic HTML email invitations when adding participants and background scheduled reminders (email + browser push notification).
- **Find a Time**: Checks participant availability for a selected date and highlights conflict-free hourly slots.
- **Recurring Events**: Daily, weekly, and monthly recurrence expansion.
- **Public Share Links & `.ics` Export**: Generate read-only public URLs (`/shared/:token`) or download standard iCalendar `.ics` files.
- **Additional Views**: Chronological **Agenda** list and 3-column **Tasks Kanban Board** (`To Do`, `In Progress`, `Done`).
- **Keyboard Hotkeys**: `N` (New Event), `T` (Today), `W` / `M` / `Y` (Week / Month / Year), `Esc` (Close modals).

---

## Tech Stack & Architecture

- **Frontend**: React 18 (Vite), Tailwind CSS, Axios, `date-fns`, `lucide-react`, `socket.io-client`
- **Backend**: Node.js, Express, Mongoose, JWT, `bcryptjs`, Zod, `date-holidays`, `nodemailer`, `node-cron`, `socket.io`
- **Database & Infrastructure**: MongoDB 7, Mailpit (local SMTP testing UI), Docker & Docker Compose, Nginx

### Architectural Patterns
- **Backend Layered Architecture (`Controller → Service → Repository → Model`)**:
  - `controllers/`: HTTP request/response handling only.
  - `services/`: Business logic (RBAC permission checks, default calendar creation, recurrence expansion, email dispatch, availability calculation).
  - `repositories/`: Isolated Mongoose data-access queries.
  - `models/`: Mongoose schemas (`User`, `Calendar`, `Event`, `EventMessage`).
- **Frontend Context & Hooks Architecture**:
  - `context/`: `AuthContext`, `ThemeEraContext`, `SocketContext`, `ToastContext`.
  - `hooks/`: `useCalendarData` encapsulating API fetching and Socket.io live sync.
  - `utils/`: Pure functions for overlap partitioning, ISO week calculations, and initials extraction.

---

## Event Overlap Partitioning Algorithm

When multiple events overlap in time within a single day column in **Week View**, Chronos executes `layoutOverlappingEvents` (`client/src/utils/overlapLayout.js`):

1. **Normalize & Clamp**: Each event is mapped to `[startMin, endMin]` within `[0, 1440]` minutes (enforcing a minimum visual height of 28 minutes so point reminders remain clickable).
2. **Chronological Sort**: Events are sorted by `startMin` ascending, then `endMin` descending.
3. **Connected Cluster Grouping**: Events are grouped into transitive overlap clusters — if an event starts before the running `clusterMaxEnd`, it joins the active cluster; otherwise a new cluster begins.
4. **Greedy Column Packing**: Within each cluster, each event is placed into the first column whose previous event ends at or before `item.startMin`. If none is free, a new column is opened.
5. **Geometric Projection**: Every event in the cluster receives:
   - `widthPercent = 100 / totalCols`
   - `leftPercent = colIndex * widthPercent`
   - `topPercent = (startMin / 1440) * 100`
   - `heightPercent = ((endMin - startMin) / 1440) * 100`

---

## Challenge-Based Learning (CBL) Stages

1. **Engage**: Identified the challenge of building a collaborative, timezone-aware calendar that combines strict scheduling utility with an inspiring visual identity.
2. **Investigate**: Selected the MERN stack with layered backend separation, Zod validation, `date-holidays` for offline-safe regional holidays, `date-fns` for ISO week math, and a custom CSS Grid for exact overlap control.
3. **Act (Basic + Creative)**:
   - *Infrastructure*: Containerized `mongo`, `mailpit`, `server`, and `client` via `docker-compose.yml`.
   - *Core*: Implemented JWT auth, deterministic initials avatars, calendar/event CRUD, 3 creation flows, overlap algorithm, RBAC sharing, and live search/filtering.
   - *Creative*: Built the 10-Era Time Machine, Light/Dark Expedition themes, Socket.io sync, event mini-chat, Find a Time, recurring events, `.ics`/public link sharing, Agenda/Kanban views, and cron email/push reminders.

---

## Getting Started (Docker Compose)

Run the entire stack with a single command from `chronos/`:

```bash
cd chronos
docker compose up -d
```

To stop the stack (MongoDB data is preserved):

```bash
docker compose down
```

After changing the application code, rebuild and start the stack with `docker compose up -d --build`.

Once running:
- **Frontend (Chronos App)**: http://localhost:5173
- **Backend REST API & Healthcheck**: http://localhost:5000/api/health
- **Mailpit Web UI (Email Invites & Reminders Inbox)**: http://localhost:8025
- **MongoDB**: `mongodb://localhost:27017/chronos`

### Local Development (Without Docker)

1. Start MongoDB locally (or update `MONGO_URI` in `.env`).
2. Start Backend:
   ```bash
   cd chronos/server
   npm install
   npm run dev
   ```
3. Start Frontend:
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
