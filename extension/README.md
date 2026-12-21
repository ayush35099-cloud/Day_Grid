# DayGrid Chrome Extension (Manifest V3)

Self-contained Chrome Extension companion for **DayGrid**, configured for local **Load Unpacked** installation and Chrome Web Store ZIP packaging.

## Structure
- `manifest.json` — Manifest V3 configuration with minimal permissions (`alarms`, `notifications`, `storage`).
- `background.js` — MV3 background service worker for scheduling `chrome.alarms` and firing `chrome.notifications` (with guards against completed/deleted tasks).
- `popup.html`, `popup.css`, `popup.js` — Self-contained extension popup UI (no external dev-server or CDN dependencies).
- `icons/` — `icon16.png`, `icon48.png`, `icon128.png`.

## Build & Package Commands

Run from the project root:

```bash
# Build production-ready unpacked extension into dist-extension/
npm run build:extension

# Build extension AND generate Chrome Web Store ZIP in release/
npm run package:extension
```

## Installing Locally (Chrome Load Unpacked)
1. Run `npm run build:extension`.
2. Open Chrome and navigate to `chrome://extensions`.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked**.
5. Select the generated `dist-extension/` folder (note: `manifest.json` is at its root).

## Updating the Extension
1. Make changes in `extension/` and re-run `npm run build:extension`.
2. Open `chrome://extensions`.
3. Click the **Reload** icon on the **DayGrid** extension card.

## Debugging
- **Popup UI**: Right-click the DayGrid extension icon → **Inspect popup** to open DevTools for `popup.html` / `popup.js`.
- **Background Service Worker**: On `chrome://extensions`, click **Inspect views: service worker** on the DayGrid card to view `background.js` console logs, `chrome.alarms`, and `chrome.storage.local`.

## Security & Sync Roadmap
- Zero API secrets or service-role keys are bundled in `dist-extension/`.
- **Accountability Audio Note**: Chrome Manifest V3 service workers cannot directly play Web Audio. The DayGrid web application plays the Smart Accountability Alarm ringtone while active, while the extension delivers background desktop notifications via `chrome.alarms` and `chrome.notifications`.
- **Phase 5**: Connect website `localStorage` and extension `chrome.storage.local` synchronization securely via **Supabase** (using public anon key + Row Level Security).
