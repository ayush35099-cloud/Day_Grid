# DayGrid

**A GitHub-inspired daily productivity tracker and priority-based task management platform (Web App + Chrome Extension).**

- **GitHub Repository:** https://github.com/ayush35099-cloud/To_Do_List
- **Web Deployment:** https://ayush35099-cloud.github.io/To_Do_List/ (GitHub Pages via GitHub Actions)
- **Chrome Extension Status:** MV3 Foundation & Unpacked Build Ready (Full Popup UI in Phase 4)
- **Current Phase:** Phase 3 Completed — Ready for Phase 4

---

## About DayGrid

**DayGrid** helps individuals, students, and developers turn daily execution into visible, measurable momentum.

- **The Problem It Solves:** Standard to-do lists hide long-term consistency behind flat checklists. DayGrid pairs structured daily task execution with a visual activity calendar so users can see both *what needs to be done right now* and *how consistent they have been over the past 365 days*.
- **Productivity Contribution Graph:** A 365-day calendar grid inspired by contribution heatmaps. Zero-work days appear dark (`#1D242E`), while completed work scales across four green intensity levels (`#0E4429` → `#006D32` → `#26A641` → `#39D353`) based on configurable thresholds (`0`, `1`, `2–3`, `4–5`, `6+` completed tasks), with hover tooltips and a clickable day-detail modal powered by real completion history.
- **Priority-Based Task Management:** Tasks are automatically ranked from **P0 (Urgent)** to **P3 (Low)**, with nearest due-date tie-breaking so the highest-impact work always surfaces first.
- **Chrome Notifications & Reminders:** Tasks support optional reminder dates and times. In the web app, an in-app scheduler surfaces reminders when due; in the companion Chrome Extension, a Manifest V3 background service worker uses `chrome.alarms` and `chrome.notifications` while guarding against completed or deleted tasks firing stale alerts.

---

## Key Features

### Task Management
- [x] Create tasks with title, description, priority, due date, category, reminder, and tags
- [x] Edit existing tasks inline via modal
- [x] Delete tasks with confirmation dialog
- [x] Mark tasks completed and reopen completed tasks (preserving completion/reopen timestamp history)
- [x] Separate views: `All Tasks`, `Today`, `Upcoming`, `Completed`, `Overdue`
- [x] Search and multi-criteria filtering (priority, category, status)
- [x] Automatic `localStorage` persistence with safe empty/corrupted storage handling

### Priority Management
- [x] 4-tier priority system: `P0 – Urgent`, `P1 – High`, `P2 – Medium`, `P3 – Low`
- [x] Automatic sorting of incomplete tasks by priority, then nearest due date
- [x] Separate display of completed tasks

### Productivity Tracking & Contribution Heatmap
- [x] 365-day contribution heatmap UI with month labels, weekday labels, 5 intensity levels, `Less`–`More` legend, and hover tooltips
- [x] Live Dashboard stats (`Total Tasks`, `Completed Tasks`, `Pending Tasks`, `Current Streak`)
- [x] Live heatmap updates driven by real append-only task completion history (`daygrid_completion_history_v1`)
- [x] Interactive `DayDetailModal` showing completed task names, completion times, and priorities
- [x] Dynamic current & longest streak calculations (timezone-aware local calendar dates)
- [x] Dynamic Weekly & Monthly productivity summaries

### Analytics
- [x] Static weekly output preview on the `Productivity` page
- [ ] Interactive productivity analytics, completion trends, and category breakdowns *(Phase 4)*

### Chrome Extension
- [x] Manifest V3 configuration (`extension/manifest.json`) with minimal permissions (`alarms`, `notifications`, `storage`)
- [x] Background service worker (`extension/background.js`) with alarm reconciliation
- [x] Self-contained build & ZIP packaging (`dist-extension/` and `release/daygrid-extension-v0.1.0.zip`)
- [x] Minimal unpacked popup preview (`popup.html`, `popup.css`, `popup.js`)
- [ ] Full Chrome Extension popup UI *(Phase 4)*

### Notifications & Reminders
- [x] Task reminder data model (`reminderDate`, `reminderTime`, `reminderAt`, `notificationStatus`)
- [x] In-app reminder scheduler and `ReminderToast` notifications
- [x] Automatic cancellation of scheduled reminders when tasks are completed or deleted
- [x] Chrome `chrome.alarms` + `chrome.notifications` background service worker handlers
- [x] **Smart Accountability Alarm**: rolling 7-day missed-task detection, 3-tier escalation (gentle reminder → warning chime → repeating Web Audio ringtone), persistent snooze, and Settings controls

### Cloud Synchronization & Authentication
- [ ] Supabase PostgreSQL database schema & Row Level Security *(Phase 5)*
- [ ] User authentication & session management *(Phase 5)*
- [ ] Real-time sync between React web app and Chrome Extension *(Phase 5)*

---

## Technology Stack

| Layer | Technology | Status |
| :--- | :--- | :--- |
| Frontend Framework | React 19 | Implemented |
| Routing | React Router DOM 7 | Implemented |
| Build Tool | Vite 6 | Implemented |
| Styling | Tailwind CSS 4 | Implemented |
| Icons | Lucide React | Implemented |
| Language | JavaScript (ES Modules) | Implemented |
| Local Persistence | Browser `localStorage` | Implemented |
| Chrome Extension | Chrome Manifest V3 (`alarms`, `notifications`, `storage`) | Foundation Implemented |
| Backend & Database | Supabase + PostgreSQL | Planned (Phase 5) |
| Hosting | GitHub Pages | Planned (Phase 6) |

---

## Project Architecture

### Repository Folder Structure

```text
daygrid/
├── extension/                  # Chrome Extension (Manifest V3) source
│   ├── icons/                  # 16px, 48px, 128px PNG icons
│   ├── background.js           # MV3 service worker (chrome.alarms & chrome.notifications)
│   ├── manifest.json           # Extension manifest (MV3)
│   ├── popup.css               # Popup dark-mode styles
│   ├── popup.html              # Popup entry HTML
│   ├── popup.js                # Popup task list & completion logic
│   └── README.md               # Extension install, debug & publish guide
├── scripts/
│   └── package-extension.mjs   # Builds dist-extension/ & Chrome Web Store ZIP
├── src/
│   ├── assets/                 # Static assets
│   ├── components/
│   │   ├── AccountabilityAlarmPanel.jsx
│   │   ├── ConfirmDeleteModal.jsx
│   │   ├── ContributionGraph.jsx
│   │   ├── DayDetailModal.jsx
│   │   ├── ReminderToast.jsx
│   │   ├── Sidebar.jsx
│   │   ├── StatCard.jsx
│   │   ├── TaskItem.jsx
│   │   ├── TaskModal.jsx
│   │   ├── TaskPreview.jsx
│   │   └── Topbar.jsx
│   ├── context/
│   │   └── TaskContext.jsx     # Centralized task state, stats & reminder scheduler
│   ├── data/
│   │   └── mockData.js         # User profile metadata
│   ├── pages/
│   │   ├── Calendar.jsx
│   │   ├── Dashboard.jsx
│   │   ├── Productivity.jsx
│   │   ├── Settings.jsx
│   │   └── Tasks.jsx
│   ├── services/
│   │   ├── accountabilityService.js # Missed-task detection, 7-day escalation & snooze
│   │   ├── productivityService.js # Append-only completion event log (localStorage)
│   │   └── taskService.js      # Isolated storage & CRUD layer (swappable for Supabase)
│   ├── utils/
│   │   ├── audioAlarm.js       # Local Web Audio API ringtone & warning chime
│   │   ├── dateUtils.js        # Local YYYY-MM-DD, leap-year & midnight-safe helpers
│   │   ├── productivityUtils.js # Configurable intensity thresholds, 365-day grid & summaries
│   │   ├── streakUtils.js      # Current & longest streak calculation
│   │   └── taskUtils.js        # Priority sorting, date & reminder helpers
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── index.html
├── package.json
├── vite.config.js              # Web app Vite configuration
├── vite.extension.config.js    # Separate Chrome Extension Vite configuration
└── README.md
```

### Architecture & Data Flow
- **Website Architecture:** `TaskContext` manages in-memory React state, delegates all CRUD, sorting, and reminder state transitions to `src/services/taskService.js` and `src/utils/taskUtils.js`, and persists automatically to `localStorage` (`daygrid_tasks_v1`). Separating `taskService.js` from UI components allows Phase 5 to replace `localStorage` with Supabase cleanly.
- **Chrome Extension Architecture:** `vite.extension.config.js` bundles `extension/popup.html` into `dist-extension/` with relative paths and zero dev-server dependencies. `extension/background.js` listens to `chrome.storage.onChanged` and `chrome.alarms.onAlarm` to schedule, cancel, and fire desktop notifications via `chrome.notifications`.
- **Backend & Database Architecture:** Planned for Phase 5 using Supabase (PostgreSQL + Auth + Row Level Security) to synchronize tasks, completion logs, and reminder statuses between the web app and extension.

---

## Development Roadmap

| Phase | Name | Status | Commit Reference |
| :--- | :--- | :--- | :--- |
| **Phase 1** | Foundation & UI Design | **COMPLETED** | `30b608d` |
| **Phase 2** | Task Management & Reminders | **COMPLETED** | `7cf4068`, `5f32c4d`, `4ac26a7` |
| **Phase 3** | Productivity Heatmap | **COMPLETED** | Phase 3 commit |
| **Phase 4** | Analytics & Chrome Extension UI | **PENDING** | — |
| **Phase 5** | Backend & Extension Integration | **PENDING** | — |
| **Phase 6** | Testing & Deployment | **PENDING** | — |

### Phase 1 – Foundation & UI Design (`COMPLETED`)
- **Objective:** Establish the DayGrid dark-mode SaaS shell, navigation, and 365-day contribution heatmap UI.
- **Implemented:** Collapsible sidebar, topbar with search and date, 4 dashboard stat cards, 365-day `ContributionGraph` with tooltips and legend, `TaskPreview`, and 5 routed pages (`Dashboard`, `Tasks`, `Productivity`, `Calendar`, `Settings`).
- **Tests Performed:** `npm run build` verified; Vite dev server verified returning HTTP `200` on `/` and `/tasks`.
- **Commit:** `30b608d`

### Phase 2 – Task Management & Reminders (`COMPLETED`)
- **Objective:** Build the full task management engine, `localStorage` persistence, reminder data model, and Chrome Extension MV3 packaging foundation.
- **Implemented:** Add/Edit/Delete task modals with validation, `P0`–`P3` priority + due-date sorting, completion/reopen history tracking, `My Tasks` multi-view & multi-filter interface, live Dashboard integration, optional task reminders (`reminderDate`, `reminderTime`, `reminderAt`, `notificationStatus`), `ReminderToast`, `extension/` MV3 service worker + unpacked popup, and `package-extension.mjs` ZIP packager.
- **Tests Performed:** Node ESM unit checks for CRUD, corrupted storage safety, `P0`–`P3` sorting, completion/reopen history, and reminder status transitions (`scheduled` → `cancelled` → `scheduled` → `sent`); `npm run build` and `npm run package:extension` verified.
- **Commits:** `7cf4068`, `5f32c4d`, `4ac26a7`

### Phase 3 – Productivity Heatmap (`COMPLETED`)
- **Objective:** Connect completed tasks to the 365-day contribution heatmap and calculate daily productivity scores and streaks dynamically.
- **Implemented:** Append-only `productivityService.js` (`daygrid_completion_history_v1`) preserving historical completion events across task reopening and deletion, configurable 5-level `INTENSITY_THRESHOLDS` (`0`, `1`, `2–3`, `4–5`, `6+`), timezone-aware `dateUtils.js` & `streakUtils.js` (current streak ending today/yesterday + longest streak), interactive `DayDetailModal.jsx`, dynamic `ContributionGraph.jsx`, live `Dashboard.jsx` & `Calendar.jsx`, and dynamic Weekly/Monthly summaries in `Productivity.jsx`.
- **Tests Performed:** 15-case Node ESM test suite (`ALL_PHASE_3_TESTS_PASSED`) covering zero/multiple completions, reopening & re-completing tasks, duplicate event prevention, deletion preservation, current/longest streaks, month/year/leap-year boundaries, midnight local dates, and `localStorage` reload persistence; `npm run build` and `npm run build:extension` verified.

### Phase 4 – Analytics & Chrome Extension UI (`PENDING`)
- **Objective:** Build detailed productivity analytics and the full Chrome Extension popup interface.
- **Planned:** Category & priority distribution charts, weekly/monthly productivity trends, and full task creation/filtering inside the Chrome Extension popup.

### Phase 5 – Backend & Extension Integration (`PENDING`)
- **Objective:** Replace `localStorage` with Supabase authentication and cloud sync across web and extension.
- **Planned:** Supabase PostgreSQL schema, Row Level Security (RLS), user auth, and bidirectional task/reminder sync.

### Phase 6 – Testing & Deployment (`PENDING`)
- **Objective:** End-to-end verification, GitHub Pages deployment, and Chrome Web Store submission readiness.
- **Planned:** Full E2E testing, production GitHub Pages deployment, and Chrome Web Store listing assets.

---

## Installation Guide

### Prerequisites
- Node.js 20+ and npm 10+
- Google Chrome (for loading the extension unpacked)

### 1. Clone the Repository
```bash
git clone https://github.com/ayush35099-cloud/To_Do_List.git
cd To_Do_List
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Run the Website Locally
```bash
npm run dev
```

### 4. Build the Production Website
```bash
npm run build
```

### 5. Build the Chrome Extension
```bash
# Generates the unpacked extension in dist-extension/
npm run build:extension

# Generates dist-extension/ AND release/daygrid-extension-v0.1.0.zip
npm run package:extension
```

### 6. Load the Extension Unpacked in Chrome
1. Run `npm run build:extension`.
2. Open Chrome and go to `chrome://extensions`.
3. Enable **Developer mode** (top right).
4. Click **Load unpacked** and select the `dist-extension/` folder.

---

## Chrome Extension Guide

- **Manifest Version:** Chrome Manifest V3 (`extension/manifest.json`).
- **Permissions:** Strictly minimal — `alarms`, `notifications`, and `storage`. No broad host permissions or API secrets are included.
- **Background Service Worker:** `extension/background.js` listens to `chrome.storage.onChanged` and `chrome.runtime.onInstalled` to reconcile `chrome.alarms` against incomplete tasks with `notificationStatus === 'scheduled'`.
- **Alarm & Notification Guard:** When an alarm fires (`chrome.alarms.onAlarm`), the worker re-checks `chrome.storage.local` to confirm the task still exists and is not completed before calling `chrome.notifications.create`, then updates `notificationStatus` to `'sent'`.
- **Popup Interface:** `extension/popup.html`, `extension/popup.css`, and `extension/popup.js` provide a self-contained dark-mode popup with zero external dev-server dependencies.
- **Updating & Debugging:** After editing `extension/`, run `npm run build:extension` and click **Reload** on the DayGrid card in `chrome://extensions`. Use **Inspect popup** for popup DevTools and **Inspect views: service worker** for background alarm logs.
- **Chrome Web Store Publishing:** Run `npm run package:extension` and upload `release/daygrid-extension-v0.1.0.zip` to the Chrome Web Store Developer Dashboard.

---

## Database Documentation

> **Status: PENDING (Phase 5)**  
> Supabase PostgreSQL tables, Row Level Security (RLS) policies, authentication flows, synchronization logic, and `.env.example` variables will be documented here once implemented in Phase 5. Never commit `.env` files, API keys, or service-role keys.

---

## Deployment Guide

- **Website Production Build:** `vite.config.js` sets `base: '/To_Do_List/'` and `src/main.jsx` configures `BrowserRouter` with `basename={import.meta.env.BASE_URL}` plus a `dist/404.html` SPA fallback so nested routes work on GitHub Pages.
- **GitHub Pages Setup (Required One-Time Setting):**
  1. Open the repository on GitHub: **Settings → Pages → Build and deployment**.
  2. Set **Source** to **GitHub Actions** (do not use legacy Jekyll branch publishing).
  3. Every push to `main` (or manual `workflow_dispatch`) triggers `.github/workflows/deploy.yml`, which runs `npm ci`, `npm run build`, and deploys `dist/` to `https://ayush35099-cloud.github.io/To_Do_List/`.
- **Chrome Extension Build:** Run `npm run package:extension` to output `dist-extension/` and `release/daygrid-extension-v0.1.0.zip` for Chrome Web Store submission.
- **Backend Configuration:** Deferred to Phase 5 (Supabase).

---

## Testing

| Check | Scope | Result |
| :--- | :--- | :--- |
| Web App Production Build | `npm run build` (`vite build`) | Passed (0 errors, `dist/` generated in 4.58s) |
| Extension Build & ZIP Package | `npm run package:extension` | Passed (`dist-extension/` & `release/daygrid-extension-v0.1.0.zip` verified) |
| Web Dev Server Route Check | HTTP `200` on `/` and `/tasks` | Passed (Phase 1) |
| Task Engine Unit Checks | `taskService.js` & `taskUtils.js` (CRUD, corrupted storage, `P0`–`P3` sorting, completion/reopen history) | Passed (`ALL_TASK_ENGINE_CHECKS_PASSED`) |
| Reminder & Manifest Checks | MV3 manifest permissions & reminder lifecycle (`scheduled` → `cancelled` → `scheduled` → `sent`) | Passed (`ALL_REMINDER_AND_EXTENSION_CHECKS_PASSED`) |
| Phase 3 Heatmap & Streak Suite | 15-case suite (`dateUtils`, `streakUtils`, `productivityUtils`, `productivityService`) | Passed (`ALL_PHASE_3_TESTS_PASSED`) |
| Smart Accountability Alarm Suite | 13-case suite (missed detection, 7-day escalation, snooze persistence, audio settings, reminders) | Passed (`ALL_PHASE_4_ACCOUNTABILITY_TESTS_PASSED`) |

---

## Screenshots

> Screenshots of the live application will be added here once captured and committed to the repository.

---

## Changelog

### Phase 4 (Smart Accountability Alarm) (2026-12-22)
- **Features Added:** Persistent missed-task detection (`accountabilityService.js`), 7-day rolling escalation (Level 1 gentle reminder, Level 2 warning chime, Level 3 repeating Web Audio ringtone via `audioAlarm.js`), `AccountabilityAlarmPanel` with Stop/Snooze/Complete/View actions, `Settings` controls (alerts toggle, sound toggle, ringtone preview, volume slider, snooze duration, notification permission), and MV3 background accountability notifications in `extension/background.js`.

### Phase 3 – Dynamic Productivity Heatmap (2026-12-21)
- **Features Added:** Real append-only completion history (`productivityService.js`), configurable 5-level intensity thresholds (`productivityUtils.js`), timezone-aware streak calculations (`streakUtils.js`, `dateUtils.js`), interactive `DayDetailModal`, dynamic 365-day & year-selectable `ContributionGraph` (with 12-month calendar view and 4-stat summary grid on `Productivity`), and live `Calendar` view.

### Phase 2 – Task Management, Reminders & Extension Foundation (2026-12-21)
- **Features Added:** Full task CRUD with validation modals, `P0`–`P3` priority & due-date sorting, `My Tasks` views (`All`, `Today`, `Upcoming`, `Completed`, `Overdue`) and filters, `localStorage` persistence, completion/reopen timestamp history, task reminders (`reminderDate`, `reminderTime`, `notificationStatus`), `ReminderToast`, Chrome Extension MV3 foundation (`manifest.json`, `background.js`, `popup.*`, icons), and `package-extension.mjs` ZIP packager.
- **Commits:** `7cf4068`, `5f32c4d`, `4ac26a7`

### Phase 1 – Foundation & UI Design (2026-12-21)
- **Features Added:** Dark-mode SaaS shell (`#0D1117`, `#161B22`, `#39D353`), collapsible sidebar, topbar with search, 4 dashboard stat cards, 365-day contribution heatmap with hover tooltips and legend, `TaskPreview`, and 5 routed pages.
- **Commit:** `30b608d`

---

## Known Issues and Future Improvements

- **Analytics & Extension UI:** Advanced category/priority analytics and the full Chrome Extension popup interface are scheduled for Phase 4.
- **Cross-Context Sync:** Website (`localStorage`) and Chrome Extension (`chrome.storage.local`) operate independently until Supabase cloud sync is added in Phase 5.
- **Automated Browser E2E Suite:** Formal E2E UI tests and GitHub Pages CI/CD are scheduled for Phase 6.

---

## Contributors

- **ayush35099-cloud** — Repository owner & maintainer ([GitHub](https://github.com/ayush35099-cloud))
