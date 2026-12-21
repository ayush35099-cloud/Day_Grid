# DayGrid Chrome Extension (MV3 Foundation)

This directory contains the Manifest V3 Chrome Extension foundation for **DayGrid**.

## Current Scope (Phase 2 Architecture Preparation)
- **`manifest.json`**: Configured with Manifest V3 and minimal required permissions (`alarms`, `notifications`, `storage`).
- **`background.js`**: Background service worker that:
  - Schedules task reminders using `chrome.alarms`.
  - Dispatches desktop notifications via `chrome.notifications`.
  - Guards against completed or deleted tasks triggering unwanted reminders (`syncTaskAlarms` + `onAlarm` verification).

## Upcoming Phases
- **Phase 4**: Build the Chrome Extension popup UI using the DayGrid dark-mode palette (`#0D1117`, `#161B22`, `#39D353`).
- **Phase 5**: Synchronize tasks, completion logs, and reminder statuses between the React web app and Chrome Extension via **Supabase**.
