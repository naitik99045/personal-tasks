# Project Execution Roadmap
**Status:** Active
**Instruction for Execution Agent:** Pick the first unchecked `[ ]` task in the current active phase, implement it completely without placeholders, verify it, and mark it `[x]`.

## Phase 1: Foundation, Config & Scaffolding
- [x] **Task 1.1: Project Initialization & Dependencies**
  - *Action:* Initialize Vite + React 18 + TypeScript, install core packages (`firebase`, `three`, `@react-three/fiber`, `@react-three/drei`, `lucide-react`, `@capacitor/core`, `@capacitor/android`, `@capacitor/local-notifications`, `@capacitor/haptics`).
  - *Target Files:* `package.json`, `tsconfig.json`, `capacitor.config.ts`, `.env.example`
  - *Done When:* Project builds with zero errors and Capacitor Android platform is configured.
- [x] **Task 1.2: Base Layout, Routing & Design Tokens (qwenton-ui)**
  - *Action:* Set up global solid OKLCH design tokens, 3-tier dark mode surfaces, glare-attenuated Inter typography, and 3D Clock Canvas component.
  - *Target Files:* `src/styles/theme.css`, `src/components/Clock3D.tsx`, `index.html`
  - *Done When:* Layout renders responsive mobile shell with interactive 3D clock dial and zero gradients.

## Phase 2: Data Layer, State & Authentication
- [x] **Task 2.1: Database Schema & Local State Store**
  - *Action:* Implement task models, score audit log schemas, sprint models, and TaskContext gamification loop (+10 complete, -20 deadline miss, +50 sprint mastery).
  - *Target Files:* `src/types/index.ts`, `src/context/TaskContext.tsx`, `src/services/notifications.ts`
  - *Done When:* Local state persists offline and calculates real-time deadline penalties every second.
- [x] **Task 2.2: Auth / Session & Firebase Integration**
  - *Action:* Connect Firebase Auth (Google 1-Tap OAuth & Email/Password) and Cloud Firestore persistent storage (`personal-tasks-5f879`).
  - *Target Files:* `src/services/firebase.ts`, `src/components/AuthModal.tsx`
  - *Done When:* Users can authenticate via Google or Email and sync scores/tasks to Firebase.

## Phase 3: Core Feature Modules (Iterative Build)
- [x] **Task 3.1: Task End Responses & Multi-Day Sprints**
  - *Action:* Build single & batch multi-task creator, deliverable proof-of-work submission modal, and 3/4/5-day sprint timer with background push notification alarms.
  - *Target Files:* `src/components/CreateTaskModal.tsx`, `src/components/EndTaskModal.tsx`, `src/components/SprintBanner.tsx`, `src/components/SprintReportModal.tsx`
  - *Done When:* Operatives can deploy batch tasks, complete with deliverables, and run multi-day sprints with notification alarms.
- [x] **Task 3.2: Native Android Home Screen Widget Engine**
  - *Action:* Implement Native Android AppWidgetProvider classes (`ChronoScoreWidgetProvider.java`, `ChronoTasksWidgetProvider.java`), XML widget layouts (`widget_score_glance.xml`, `widget_tasks_desk.xml`), widget provider info metadata, and manifest receivers.
  - *Target Files:*
    - `android/app/src/main/java/com/qwenton/chronotask/ChronoScoreWidgetProvider.java`
    - `android/app/src/main/java/com/qwenton/chronotask/ChronoTasksWidgetProvider.java`
    - `android/app/src/main/res/layout/widget_score_glance.xml`
    - `android/app/src/main/res/layout/widget_tasks_desk.xml`
    - `android/app/src/main/res/xml/widget_score_info.xml`
    - `android/app/src/main/res/xml/widget_tasks_info.xml`
    - `android/app/src/main/AndroidManifest.xml`
  - *Done When:* Android launcher recognizes both widgets (2x1 Score Glance & 4x2 Tasks Desk) in the widget drawer.
- [x] **Task 3.3: Capacitor Widget Data Bridge & State Synchronization**
  - *Action:* Create a Capacitor custom plugin (`WidgetBridgePlugin.java`) registered in `MainActivity.java` that writes app state into Android `SharedPreferences` and triggers `AppWidgetManager.ACTION_APPWIDGET_UPDATE`. Build a TypeScript service (`src/services/widgetBridge.ts`) and integrate into `TaskContext.tsx`.
  - *Target Files:*
    - `android/app/src/main/java/com/qwenton/chronotask/WidgetBridgePlugin.java`
    - `android/app/src/main/java/com/qwenton/chronotask/MainActivity.java`
    - `src/services/widgetBridge.ts`
    - `src/context/TaskContext.tsx`
  - *Done When:* Any change to tasks, score, or sprint in the React app instantly updates the home screen widgets without latency.

## Phase 4: UI Polish, Edge Cases & Interactive States
- [x] **Task 4.1: Widget PendingIntents, Deeplinking & Empty States**
  - *Action:* Wire up Android `PendingIntent` triggers on the widgets: tapping the score opens the Score Ledger, tapping `(+)` opens the Task Creation modal, and tapping a task opens that task's end modal. Add polished empty state views when no tasks are active.
  - *Target Files:*
    - `android/app/src/main/java/com/qwenton/chronotask/ChronoTasksWidgetProvider.java`
    - `src/App.tsx` (Deep link intent consumer)
  - *Done When:* Tapping widget actions launches `MainActivity` directly into the appropriate view.
- [x] **Task 4.2: qwenton-ui Solid Contrast & Dark Theme Widget Styling**
  - *Action:* Style widget XML drawables with strict solid OKLCH hex equivalents (`#161722`, `#202236`, `#26293f`), ensure APCA-compliant contrast ratios, and verify rounded corners on Android 12+ (Material You rounded surfaces).
  - *Target Files:* `android/app/src/main/res/drawable/widget_bg.xml`, `android/app/src/main/res/values/colors.xml`
  - *Done When:* Widget matches the in-app `qwenton-ui` Apple-minimalist aesthetic seamlessly.

## Phase 5: Security Audit, CI/CD Pipeline & GitHub Releases APK Automation
- [ ] **Task 5.1: Automated GitHub Actions APK Build & GitHub Releases Workflow**
  - *Action:* Create `.github/workflows/build-apk.yml` configured to build web assets (`npm ci && npm run build`), sync Capacitor Android container (`npx cap sync android`), compile the native Android APK via `./gradlew assembleDebug`, and automatically attach the APK to a GitHub Release using `softprops/action-gh-release@v2`. Support tag pushes (`v*`) and manual on-demand triggers (`workflow_dispatch`).
  - *Target Files:* `.github/workflows/build-apk.yml`
  - *Done When:* Workflow file is pushed to `main` and passes syntax verification.
- [ ] **Task 5.2: Release Build Verification & Push Release Tag**
  - *Action:* Commit workflow, create a git tag (e.g. `v1.0.0`), and push to GitHub origin (`git push origin v1.0.0`).
  - *Target Files:* Git repository remote `origin/main`
  - *Done When:* GitHub Actions builds the APK and publishes the release on GitHub Releases.
- [ ] **Task 5.3: Defensive Audit & Final Verification**
  - *Action:* Run defensive checks, ensure inputs and secrets are sanitized, and verify security report.
  - *Target Files:* `.agent/security_report.md`
  - *Done When:* All security checks pass and documentation is synced.
