# ChronoTask — Project Living State (`v2.0.0`)

## Active Release Baseline
- **Package ID / App ID**: `com.qwenton.tasks`
- **Firebase Project**: `personal-tasks-5f879` (`google-services (1).json` & `android/app/google-services.json`)
- **Version**: `2.0.0` (`versionCode 2`, `package.json: 2.0.0`)
- **Repository**: `https://github.com/naitik99045/personal-tasks`

## Implemented Modules (v2.0.0)
- **Native + Web Google Sign-In & Auth (`src/services/firebase.ts`)**: Uses `@capacitor-firebase/authentication` (`rgcfaIncludeGoogle = true`, `default_web_client_id` configured in `android/app/src/main/res/values/strings.xml`) on Android and popup/redirect fallback on web, alongside Email/Password and Guest mode.
- **Per-Account Cloud Sync (`src/services/firebase.ts`, `src/context/TaskContext.tsx`)**: Upserts `users/{uid}` (including `email`, `score`, `tasksCompleted`, `tasksMissed`) via `setDoc(..., { merge: true })` and `stripUndefined(...)`; loads `tasks`, `history`, `state/current_sprint`, and `sprint_reports` on login without cross-account `localStorage` contamination.
- **Daily 7:00 AM Morning Briefing (`MorningBriefingScheduler.java`, `MorningBriefingReceiver.java`, `BootCompletedReceiver.java`, `MorningBriefingModal.tsx`)**: Native `AlarmManager` schedule persisting across reboots and closed app state, summarizing pending tasks and exact remaining/overdue times.
- **Home Screen Widgets (`ChronoScoreWidgetProvider.java`, `ChronoTasksWidgetProvider.java`, `WidgetBridgePlugin.java`, `WidgetsModal.tsx`)**: Live score glance (`2x1`) and pending task desk (`4x2`) computing remaining countdowns dynamically from `deadlineMs`, plus refresh (`ACTION_REFRESH_WIDGET`), `+` quick-add launch, and Android 8.0+ `requestPinAppWidget` support.
- **Quiet Dark UI (`unslop` Refactor)**: Graphite neutral tokens (`src/styles/theme.css`), `TimepieceDial.tsx` SVG clock replacing `Clock3D.tsx`, `tabular-nums`, sentence case, zero gradients, zero emojis, hairline borders. Damir Sokolovsky (`@heydamir`, CC BY 4.0) credited for `unslop`.
- **Automated CI/CD (`.github/workflows/build-apk.yml`)**: Updated to Node 22, Temurin JDK 17, pre-installed `ubuntu-latest` Android SDK license acceptance, CRLF normalization for `android/gradlew`, debug keystore SHA-1/SHA-256 printout, and `softprops/action-gh-release@v2` (`make_latest: true`).
