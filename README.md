# DayGrid

**A modern, Spotify-inspired personal productivity and task-management web application.**

- **Repository:** https://github.com/ayush35099-cloud/Day_Grid
- **Live application:** https://ayush35099-cloud.github.io/Day_Grid/
- **Current release:** Phase 6 — Advanced Task Automation & Management
- **Deployment:** GitHub Pages through GitHub Actions
- **Persistence:** Browser localStorage + IndexedDB (profiles & custom focus alarm audio)

---

## Overview

DayGrid brings task management, daily planning, focus sessions and productivity analytics into one responsive web application.

It helps users prioritize work, build consistent habits and understand how they spend their time.

The application runs entirely in the browser. It currently does not require a backend, account sign-in or cloud synchronization.

## Features

### 1. Task Management
- Create, edit, delete, complete and reopen tasks.
- Add descriptions, due dates, categories, tags and reminders.
- Four priority levels: P0 Urgent, P1 High, P2 Medium and P3 Low.
- Search and filter tasks by priority, category, status and date.
- Automatically sort pending tasks by priority and due date.
- Preserve task completion and reopen history.

### 2. Reminders and Smart Accountability
- Configure reminder dates and times.
- In-app reminder scheduler.
- Browser notifications when permission is granted.
- Rolling seven-day missed-task detection.
- Three-level escalating accountability reminders.
- Sound controls, volume, snooze and dismiss actions.
- Persistent accountability settings.

### 3. Productivity Overview and Heatmap
- Contribution-style activity heatmap based on actual task-completion events.
- Unchecking a completed task removes its corresponding completion event immediately and recalculates the square intensity (resetting to empty if no completed tasks remain for that date).
- Current and longest completion streaks.
- Total, completed and pending task statistics.
- Weekly and monthly productivity summaries.
- Earlier historical completion records remain intact when tasks are modified or unchecked today.

### 4. Focus Mode
- 25-minute focus session.
- 5-minute short break.
- 15-minute long break.
- Start, pause, resume and reset controls.
- Associate focus sessions with pending tasks.
- Mute control and session-completion notification.
- **Custom Music Alarm:** Upload MP3, WAV, OGG, or M4A audio files (up to 15 MB) stored locally as raw Blobs in IndexedDB (`daygrid_focus_audio_db_v1`), preview the selected alarm, adjust volume and playback duration (`15s`, `30s`, `60s`, or until stopped), stop active alarms, or reset to the default DayGrid chime with safe fallback when custom audio is missing or unplayable.
- Once-per-session alarm trigger guard preventing duplicate playback on re-renders.
- Persistent completed-session history.
- Today's focus time and completed session count.
- Break sessions excluded from focus-time totals.

### 5. Smart Daily Planning
- Create a plan using existing tasks.
- Add and remove planned tasks without deleting the original task.
- Reorder tasks and apply smart ordering.
- Configure available working hours.
- Enter estimated task durations.
- Track planned, completed and remaining tasks.
- Calculate workload and remaining capacity.
- Start Focus Mode directly from a planned task.
- Prevent duplicate planned-task entries.

### 6. Weekly Productivity Reports
- Weekly completed and created task counts.
- Completion rate.
- Total focus time and completed focus sessions.
- Daily task-completion trends.
- Weekly focus-time trends.
- Priority-wise completion breakdown.
- Compare the current week with the previous week.
- Navigate available historical weeks.

### 7. Smart Task Suggestions
- Local rule-based recommendations.
- Considers priority, due dates, overdue status, planned duration and daily capacity.
- Provides an explanation for every recommendation.
- Add suggested tasks to Daily Plan.
- Start Focus Mode directly.
- Mark suggested tasks complete.

No external AI service or API is required.

### 8. Advanced Task Management — Phase 6

**Recurring Tasks**
- Daily, weekly and monthly recurrence.
- Custom every-N-day schedules.
- Optional recurrence end date.
- Automatic next-occurrence generation.
- Duplicate occurrence prevention.

**Subtasks and Checklists**
- Add, edit, reorder and delete subtasks.
- Mark individual subtasks complete.
- Display checklist progress.

**Task Dependencies**
- Define prerequisite tasks.
- Identify blocked tasks.
- Prevent circular dependency selection.
- Show dependency status.

**Task Templates**
- Save reusable task details and subtasks.
- Edit and delete templates.
- Create tasks from saved templates.
- Starter templates included.

**Bulk Actions**
- Select multiple tasks.
- Complete or delete selected tasks.
- Update priority and category in bulk.

**Backup and Restore**
- Export application data as JSON.
- Validate imported backup files.
- Preview backup contents.
- Confirm before restoring data.

### 9. Local Device Authentication & User Profiles
- Device-local registration (`/register`) and login (`/login`) with no backend or external auth providers.
- Profile fields: full name, profession, optional profile picture upload (validated PNG/JPEG/WebP/GIF up to 2 MB), Gmail/email identifier, and password.
- Password security: Web Crypto API (`PBKDF2-HMAC-SHA256`, 100,000 iterations) with a unique 16-byte random salt per profile stored in IndexedDB (`daygrid_auth_db_v1`); plain-text passwords are never stored or logged.
- Session management: in-memory authenticated session (never persisted as an insecure `localStorage` flag), automatic 30-minute inactivity lock, multi-tab lock/logout coordination via `BroadcastChannel`, and route protection (`ProtectedRoute`).
- Profile scoping: each profile's tasks, completion history, focus sessions, daily plans, templates, and alarms are isolated via profile-scoped `localStorage` keys, while existing pre-auth tasks are migrated to the first registered profile.
- **Limitations:** Local device accounts only — Gmail ownership is not verified, passwords cannot be recovered via email, and profiles/data do not sync across devices unless exported/imported via JSON Backup.

---

## Application Navigation

| Page | Route | Purpose |
|---|---|---|
| Overview | `/` | Dashboard and task suggestions |
| My Tasks | `/tasks` | Task management |
| Daily Plan | `/daily-plan` | Daily scheduling |
| Focus Mode | `/focus` | Pomodoro timer |
| Weekly Reports | `/reports` | Productivity analytics |
| Productivity | `/productivity` | Heatmap and streaks |
| Calendar | `/calendar` | Calendar-based task view |
| Settings | `/settings` | Preferences and backup/restore |

---

## Technology Stack

| Layer | Technology |
|---|---|
| UI Framework | React 19 |
| Language | JavaScript ES Modules |
| Routing | React Router DOM 7 |
| Build Tool | Vite 6 |
| Styling | Tailwind CSS 4 |
| Icons | Lucide React |
| State Management | React Context and Hooks |
| Local Persistence | Browser localStorage |
| Hosting | GitHub Pages |
| CI/CD | GitHub Actions |

**Architecture note:** DayGrid currently uses browser-based localStorage. Data is not automatically synchronized between different browsers or devices. Export a backup before clearing browser data or moving to another device.

---

## Project Structure

```text
To_Do_List/
├── public/
├── src/
│   ├── components/
│   ├── context/
│   │   ├── TaskContext.jsx
│   │   └── FocusContext.jsx
│   ├── data/
│   ├── pages/
│   │   ├── Dashboard.jsx
│   │   ├── Tasks.jsx
│   │   ├── DailyPlan.jsx
│   │   ├── Focus.jsx
│   │   ├── WeeklyReports.jsx
│   │   ├── Productivity.jsx
│   │   ├── Calendar.jsx
│   │   └── Settings.jsx
│   ├── services/
│   │   ├── taskService.js
│   │   ├── focusService.js
│   │   ├── focusAudioDbService.js
│   │   ├── authDbService.js
│   │   ├── dailyPlanService.js
│   │   ├── weeklyReportService.js
│   │   ├── suggestionService.js
│   │   ├── templateService.js
│   │   ├── backupService.js
│   │   ├── productivityService.js
│   │   └── accountabilityService.js
│   ├── utils/
│   │   ├── dateUtils.js
│   │   ├── taskUtils.js
│   │   ├── recurrenceUtils.js
│   │   ├── dependencyUtils.js
│   │   ├── streakUtils.js
│   │   ├── productivityUtils.js
│   │   └── audioAlarm.js
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── tests/
│   ├── auth.test.mjs
│   ├── contributionAndFocusAudio.test.mjs
│   └── daygrid.test.mjs
├── .github/
│   └── workflows/
│       └── deploy.yml
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

---

## Architecture

- **TaskContext:** Central source of truth for tasks, completion events, daily plans, templates, reminders and accountability settings.
- **FocusContext:** Manages timer state, selected tasks and completed focus sessions.
- **Service layer:** Separates task, focus, planning, reporting, template, backup and accountability logic from UI components.
- **Persistence:** Stores application data in versioned localStorage records.
- **Routing:** React Router uses the Vite base path for GitHub Pages compatibility.

---

## Getting Started

### Prerequisites
- Node.js 20 or newer.
- npm 10 or newer.

### Clone the repository

```bash
git clone https://github.com/ayush35099-cloud/To_Do_List.git
cd To_Do_List
```

### Install dependencies

```bash
npm install
```

### Run locally

```bash
npm run dev
```

### Run automated tests

```bash
npm test
```

### Build production version

```bash
npm run build
```

### Preview production build

```bash
npm run preview
```

---

## Design System

DayGrid uses a Spotify-inspired dark theme.

| Element | Color |
|---|---|
| Background | `#121212` |
| Cards and sidebar | `#181818` |
| Elevated surfaces | `#282828` |
| Hover | `#2A2A2A` |
| Primary green | `#1DB954` |
| Bright green | `#1ED760` |
| Primary text | `#FFFFFF` |
| Secondary text | `#B3B3B3` |
| Borders | `#303030` |

---

## Data Backup and Restore

DayGrid stores data in the current browser profile.

1. Open Settings.
2. Locate the backup and restore section.
3. Export a JSON backup.
4. Keep the file in a safe location.
5. To restore, select a previously exported backup.
6. Review the validation preview.
7. Confirm restoration only when you intend to replace current application data.

**Important:** Restoration is a replacement operation, not a merge. Export your current data before restoring an older backup.

---

## Deployment

**Live application:** https://ayush35099-cloud.github.io/Day_Grid/

The production website is deployed through GitHub Actions.

The Vite configuration uses the repository base path:

`/Day_Grid/`

To deploy:

1. Push verified changes to `main`.
2. Open the repository's Actions tab.
3. Confirm the deployment workflow completes successfully.
4. Open the live application and verify the updated pages.

---

## Testing and Verification

Feature-level checks reported during development cover:

- Task CRUD and local persistence.
- Completion history and productivity heatmap.
- Streak calculations.
- Accountability escalation and snooze behavior.
- Focus timer presets and session persistence.
- Daily Plan operations and capacity calculations.
- Weekly report calculations and previous-week comparison.
- Smart Suggestions ranking and explanations.
- Recurrence calculations.
- Subtasks and dependency validation.
- Template creation and application.
- Bulk task operations.
- Backup validation and restoration.

Run the automated test suite and production build:

```bash
npm test
npm run build
```

A successful build and test run confirm compilation and core logic integrity, though browser-level testing of notifications and audio is still recommended after deployment.

---

## Development Roadmap

| Phase | Scope | Status |
|---|---|---|
| Phase 1 | Foundation and dashboard UI | Completed |
| Phase 2 | Task management and reminders | Completed |
| Phase 3 | Productivity heatmap and streaks | Completed |
| Phase 4 | Smart Accountability Alarm | Completed |
| Phase 5 | Focus Mode, Daily Planning, Weekly Reports and Smart Suggestions | Completed |
| Phase 6 | Recurring tasks, subtasks, dependencies, templates, bulk actions and backup/restore | Completed |

### Phase 4 — Smart Accountability
- Rolling missed-task detection.
- Three-level escalation.
- Persistent snooze and sound settings.

### Phase 5 — Smart Productivity Suite
- Pomodoro Focus Mode.
- Smart Daily Planning.
- Weekly Productivity Reports.
- Rule-based Smart Task Suggestions.

### Phase 6 — Advanced Task Automation
- Recurring tasks.
- Subtasks and checklists.
- Task dependencies.
- Reusable templates.
- Bulk actions.
- JSON backup and restore.

---

## Contributing

1. Create a feature branch.
2. Make focused changes.
3. Preserve existing application functionality.
4. Run `npm run build`.
5. Test affected features in the browser.
6. Submit a pull request with a summary and verification notes.

---

## License

No license file is currently documented in this repository. Add a LICENSE file if you intend to grant others explicit reuse rights.
