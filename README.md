# Swift Classroom

Interactive teaching workspace for Swift English School.

**Production:** https://swiftenglish.github.io/classroom/  
**Release candidate:** v10.5.1-rc.1 (interaction polish).

## Run locally

Requires Node.js 22 for development and tests. The published application is still a static site: no server, framework, or build step is required on a teacher's device.

```sh
npm install
npm run build
npm test
npx playwright install chromium
npm run test:browser
npm run test:bank
npm run test:board
npm run test:speaking
npm run test:pronunciation
npm run test:exam-suite
```

Serve the repository over HTTP on localhost (for example, `python -m http.server 8000`) or HTTPS. Offline caching requires a secure context; opening the HTML directly via file:// does not provide equivalent functionality.

## Source structure

- `index.html`: teacher interface and dialogs.
- `assets/classroom-v10-5-polish1.css`: shared editor and classroom TV visual design.
- `assets/cloud-config-v10-rc1.js`: public browser OAuth configuration and restricted Google Picker API key. Never add a client secret or access token. Keep website and API restrictions in Google Cloud.
- `src/00-core.js`: shared state, helpers, and licensed local QR implementation.
- `src/10-activities.js`: specialist English teaching activities.
- `src/15-bank-data.js`, `src/16-bank-ui.js`: validated reusable activity banks, local bank library and six activity widgets.
- `src/17-communicative-data.js`, `src/18-communicative-ui.js`: validated speaking tasks, timers, private cards, print views and shared activity state.
- `src/19-pronunciation-data.js`, `src/19-pronunciation-ui.js`: phonemic chart, editable pronunciation banks, local voice selection and exercise progress.
- `src/19-exam-suite-data.js`, `src/19-exam-suite-ui.js`: original A2–C2 practice tasks, editable questions, writing planner, private listening scripts and practice stages.
- `src/20-templates.js`: editable lesson templates.
- `src/30-board.js`, `src/40-widgets.js`, `src/50-workspace.js`: board history, widget rendering, lesson pages, and annotation.
- `src/45-board-tools.js`: annotation geometry, word/picture tiles, and clone source behaviour.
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

## Reusable activity banks (v10.1)

Open **Activities → Activity bank**. Choose a sample or create a bank with a title, CEFR level and optional topic/coursebook/unit. Paste spreadsheet rows, CSV, TSV or pipe-separated records, or import a CSV/TSV file. Use the fixed column order `term, meaning, category, gap, answers`; an optional matching header is recognised. Quote CSV fields containing commas or newlines. Write exactly one `___` in a cloze prompt and separate alternative accepted answers with semicolons. Meanings, categories and cloze fields are optional when they are not needed by the selected activity. Up to 100 entries per bank.

Save the bank locally and use it in matching, category sorting, gap fill, flashcards, random wheel and memory games. Matching and memory use up to six unambiguous pairs, sorting up to ten entries, and the wheel up to twelve prompts per round. New round chooses a fresh subset; reset keeps the same entries. All six can be used without student devices or a network connection. The wheel highlights a random selection without an animated spin.

Banks are stored on this browser only (maximum 30, with an aggregate size limit). Each widget stores a self-contained snapshot and its progress. Updating/deleting a saved bank does not mutate existing lesson widgets. Use **Change activity bank** to replace a widget's snapshot explicitly. Portable lesson exports carry the bank content and progress; the reusable bank library itself is not synced or exported as part of a lesson. Older app versions may not support the new widget types. Use the updated release to import lessons containing them.

## Advanced whiteboard tools (v10.2)

The Board menu contains the existing whiteboard widget, Word tiles and Picture tile. Paste one word or phrase per line to create word tiles; select a tile to edit its text or colour in Properties. A picture tile accepts an uploaded PNG, JPEG or WebP. Drag the tile face to move it in editing or single-screen presentation mode. Arrow keys move a focused tile (Shift for larger steps). Enable Infinite cloning in a tile's Properties to keep that tile as a master: dragging its face creates an independent movable copy; Enter also creates a copy. Move a master via its normal editor grip or keyboard while unlocked. A page is limited to 100 widgets; bulk word creation is additionally limited by available board space.

The Board tools button opens pen, highlighter, straight line, arrow, rectangle, ellipse and eraser controls. The screen shade covers the lower portion of the board; drag it up or down or change the reveal slider. Spotlight darkens the board outside a movable circular area; change its diameter using the size slider. Click or drag on the board to position either focus mask, or use arrow keys while the focus canvas is focused. Switch Board tools off to interact with the board while keeping the mask; select Clear mask to remove it. Masks are temporary visual aids, not access controls. They are never saved and reset on page changes, history restoration and reload. Annotations, tiles and clone source settings are saved with the lesson. The separate TV mirrors the visible annotation/focus canvas, subject to its live/frozen/blank modes. The TV is not independently interactive.

## Communicative ELT activities (v10.3)

The Activities menu adds Taboo, Role-play, Picture description, Information gap, Storytelling and Ranking task. Each comes with original editable example content and a timer. Edit speaking task allows teachers to set the CEFR level, public instructions, useful language, duration and activity-specific content. Taboo supports two team scores and can import target words from a saved vocabulary bank; forbidden words must be authored by the teacher. Role-play and information gaps use separate private cards for each partner, with an optional teacher answer key. Open printable card opens only the selected learner card in a separate print view. Picture description includes an original vector illustration or a teacher-uploaded picture. Storytelling combines four editable prompt pools, and ranking uses accessible move-up/down controls.

Private cards and keys stay outside the TV content DOM; the public board includes the shared task, timing, scores or prompts. Use Windows extended displays, not Duplicate, when opening private cards. The cards are not encrypted; exported lessons include the private content and should be shared only with authorised recipients. Timer progress, scores, pictures and activity state are saved in the portable lesson. Timers do not keep running after reload. Printing requires the browser's normal print dialog.

## Pronunciation studio (v10.4)

Open **Activities → Pronunciation studio**. Select one of seven modes: phonemic chart, minimal pairs, word stress, syllables, sentence stress, connected speech, or ending sounds. The chart uses the conventional 44-symbol British English teaching inventory (12 pure vowels, 8 diphthongs and 24 consonants); pronunciation varies by accent, especially centring diphthongs. Fifty-two original exercises are provided. Teachers may edit each exercise bank; stress and syllable divisions are authored rather than inferred from spelling. Marked sentence stress and connected-speech examples are teacher-led discussion and modelling tasks, not automatically graded speaking tests.

Optional device speech synthesis selects only a voice reported as local by the browser, preferring en-GB. Normal and slower speeds are available; synthesis reads whole words or phrases, not isolated phoneme recordings. If no local English voice is available, the teacher models the pronunciation. The minimal-pair target can be viewed privately on the teacher's extended display. Do not duplicate the teacher screen. Synthetic speech is not guaranteed to reproduce marked stress, weak forms, linking or assimilation. The app does not record microphones, send speech to a server, recognise speech or score spoken pronunciation.

Exercise banks, selected mode and progress travel with portable lessons. Multiple-choice scores measure answers to recognition/classification tasks, not the quality of a learner's spoken English. All visual activities work offline; actual local audio depends on installed browser/OS voices. Automated tests stub the speech interface and do not assess sound quality.

## Cambridge-format practice suite (v10.5)

Open **Activities → Cambridge practice** and choose a qualification and a task. Forty-eight original short classroom activities cover A2 Key, B1 Preliminary, B2 First, C1 Advanced and C2 Proficiency. Reading includes multiple choice, matching and text cohesion; B2–C2 Use of English includes cloze, word formation and transformations. These are shortened independent teaching exercises, not official sample papers, exhaustive coverage of every exam part or full mock tests. Formats reference Cambridge English's published qualification format pages at https://www.cambridgeenglish.org/exams-and-tests/qualifications/.

Edit practice task changes the current task's title, instructions, material, private notes, duration and questions. Changing a sample or applying edits resets its progress. The accepted-answer checker uses case/space-normalised exact alternatives, approximate whitespace word counts and unchanged key words where specified. It is not official Cambridge marking, partial-credit scoring or Cambridge English Scale conversion; teachers must judge valid alternatives and exam-specific word-count rules.

Listening uses a private script read by the teacher or the optional local device voice. Authentic recordings can be played with the existing Audio widget. Writing planning and drafts are teacher-screen-only, with an approximate word count and task-specific target; teachers assess the writing. Photograph tasks use teacher-provided images added via Board → Picture tile. B2/C1 collaborative tasks provide separate discussion and decision timers. A separate extended TV display is required to conceal teacher-side notes. Exports contain the task, answer keys, listening scripts and writing drafts; only share with authorised recipients. All visual activities work offline. No external exam service, AI scoring or student accounts are required.

## Swift interaction polish (v10.5.1)

Teacher-side menus, properties panel and dialogs have restrained, finite entrance feedback. Motion is disabled when the operating system requests reduced motion. Lesson objects, drag geometry, TV content, authentication and storage formats are unchanged. Static focus and selected/pressed states remain available. No new dependencies.

## Release procedure

1. Edit the appropriate source file and run the build and tests.
2. Commit source and generated assets together. GitHub Actions verifies that the generated bundle matches its source and runs the Chromium smoke test.
3. For each new published release, give changed generated JS, stylesheet and public configuration assets new versioned filenames (unchanged immutable configuration can be reused). Update the HTML links, build output, service worker release identifier and asset list, and test fixtures together. The service worker treats these filenames as immutable and installs the complete release before switching caches.
4. Test Google sign-in/Picker using an authorised academy account, media playback, physical HDMI TV operation and saved lesson import/export before declaring the release stable. Automated browser tests do not substitute for these checks.
5. Keep existing storage keys and portable lesson version unless an explicit backward-compatible migration is implemented. Export important lessons before deployment or clearing browser data.

Offline caching contains only the static classroom application and public Montserrat font assets; user lesson data stays in browser storage, media in IndexedDB, and Google access tokens in memory. Google Drive requires an internet connection and the user's permissions. On first online use after an upgrade, wait for the offline-ready status in the Screen menu before disconnecting. Browser storage eviction may require reconnecting to the internet.
