# Swift Classroom

Interactive teaching workspace for Swift English School.

**Production:** https://swiftenglish.github.io/classroom/  
**Release candidate:** v10.0.0-rc.1 (architecture and stability).

## Run locally

Requires Node.js 22 for development and tests. The published application is still a static site: no server, framework, or build step is required on a teacher's device.

```sh
npm install
npm run build
npm test
npx playwright install chromium
npm run test:browser
```

Serve the repository over HTTP on localhost (for example, `python -m http.server 8000`) or HTTPS. Offline caching requires a secure context; opening the HTML directly via file:// does not provide equivalent functionality.

## Source structure

- `index.html`: teacher interface and dialogs.
- `assets/classroom-v10-rc1.css`: shared editor and classroom TV visual design.
- `assets/cloud-config-v10-rc1.js`: public browser OAuth configuration and restricted Google Picker API key. Never add a client secret or access token. Keep website and API restrictions in Google Cloud.
- `src/00-core.js`: shared state, helpers, and licensed local QR implementation.
- `src/10-activities.js`: specialist English teaching activities.
- `src/20-templates.js`: editable lesson templates.
- `src/30-board.js`, `src/40-widgets.js`, `src/50-workspace.js`: board history, widget rendering, lesson pages, and annotation.
- `src/60-media.js`, `src/65-storage.js`: IndexedDB media and portable lesson validation/import/export.
- `src/70-drive.js`: Google Drive and Picker integration.
- `src/80-tv.js`, `src/95-presenter.js`: classroom TV and private presentation controls.
- `src/90-interface.js`, `src/92-editing.js`: toolbar, inspector, multi-selection, clipboard, and media intake.
- `src/presenter-state.ts`: initial strictly typed, pure presentation state helpers.
- `src/99-startup.js`: startup, autosave, offline status.
- `scripts/build.cjs`: compiles the typed helpers and concatenates the ordered JavaScript source units into the checked-in browser bundle. Do not edit the generated bundle directly.
- `sw.js`: versioned application-shell and Montserrat caching.
- `tests/`: source/build, template geometry, storage compatibility markers, offline scope, and browser smoke checks.

The first migration keeps the original shared classic-script scope and startup order intentionally. The source units are not yet isolated ES modules. Expand TypeScript in small, tested steps; do not rewrite working classroom functionality solely to change languages.

## Release procedure

1. Edit the appropriate source file and run the build and tests.
2. Commit source and generated assets together. GitHub Actions verifies that the generated bundle matches its source and runs the Chromium smoke test.
3. For each new published release, give the generated JS, stylesheet and public configuration a new versioned filename. Update the HTML links, build output, service worker release identifier and asset list, and test fixtures together. The service worker treats these filenames as immutable and installs the complete release before switching caches.
4. Test Google sign-in/Picker using an authorised academy account, media playback, physical HDMI TV operation and saved lesson import/export before declaring the release stable. Automated browser tests do not substitute for these checks.
5. Keep existing storage keys and portable lesson version unless an explicit backward-compatible migration is implemented. Export important lessons before deployment or clearing browser data.

Offline caching contains only the static classroom application and public Montserrat font assets; user lesson data stays in browser storage, media in IndexedDB, and Google access tokens in memory. Google Drive requires an internet connection and the user's permissions. On first online use after an upgrade, wait for the offline-ready status in the Screen menu before disconnecting. Browser storage eviction may require reconnecting to the internet.
