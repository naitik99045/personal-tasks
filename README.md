# ChronoTask — Android Notes, Clock & Accountability Tasks

ChronoTask pairs quick notes with live countdown timers, an accountability score loop, multi-day sprint tracking, proof-of-work completion notes, native Android home screen widgets, and a daily 7:00 AM pending-task briefing.

---

## Core Mechanics & Scoring

```mermaid
flowchart LR
    A["Account Start<br/>100 Base Points"] --> B["Arm Task Timer"]
    B --> C{"Outcome"}
    C -- "Finished on Time" --> D["Submit Deliverable<br/>+10 Points"]
    C -- "Deadline Missed" --> E["Timeout Penalty<br/>-20 Points"]
    D --> F["Score, Ledger & Widgets Updated"]
    E --> F
    F --> G["Multi-Day Sprint Report<br/>80%+ Completion = +50 Bonus"]
```

| Event / Action | Point Impact | Behavior |
| :--- | :---: | :--- |
| **Account Baseline** | `100 pts` | Starting accountability score stored per user UID in Firestore |
| **Punctual Completion** | `+10 pts` | Requires deliverable summary upon ending task |
| **Missed Deadline** | `-20 pts` | Applied automatically when a task deadline expires |
| **Sprint Mastery Bonus** | `+50 pts` | Awarded on end-of-sprint audit when completion rate >= 80% |

### Discipline Tiers
- **Master**: `150+ pts`
- **Punctual**: `100 – 149 pts`
- **At Risk**: `50 – 99 pts`
- **Critical**: `< 50 pts`

---

## Key Features (v2.0.0)

### 1. Daily 7:00 AM Morning Briefing Notification
- Native Android `AlarmManager` scheduler (`MorningBriefingScheduler` + `MorningBriefingReceiver` + `BootCompletedReceiver`) fires at **7:00 AM** even when the app is closed and re-arms after device reboot.
- Reads pending tasks from `ChronoWidgetPrefs` (`SharedPreferences`) and calculates exact remaining time (e.g. `2h 15m left`, `1d 4h left`) or overdue duration (`Overdue 18m`) alongside your current score.
- Configurable time, enable toggle, and one-tap **Send test briefing** inside the in-app **Morning** sheet (`MorningBriefingModal.tsx`).

### 2. Native Android Home Screen Widgets
- **Score Glance (`ChronoScoreWidgetProvider`, 2x1)**: Live numeric score, tier label, pending count, completed count, and direct refresh trigger.
- **Pending Tasks & Timers Desk (`ChronoTasksWidgetProvider`, 4x2)**: Live score, active sprint remaining duration, up to 4 upcoming pending tasks with dynamic deadline countdowns computed natively from `deadlineMs`, clean empty state when all tasks are clear, refresh (`↻`) button, and `+` quick-add shortcut.
- **In-App Pinning (`WidgetsModal.tsx`)**: Calls native `WidgetBridge.requestPinWidget` (`AppWidgetManager.requestPinAppWidget` on Android 8.0+) so widgets can be pinned directly onto supported launchers.

### 3. Native Google Sign-In, Email Auth & Cloud Score Sync
- **Native Google Auth on Android**: Uses `@capacitor-firebase/authentication` to obtain a Google ID token natively and exchange it via `GoogleAuthProvider.credential(idToken)` + `signInWithCredential`, avoiding WebView `disallowed_useragent` errors. Includes popup/redirect fallback on web browsers.
- **Email & Password + Guest Mode**: Sign in, register, or start anonymously.
- **Per-Account Cloud Persistence (`users/{uid}`)**:
  - Automatically records `email`, `displayName`, `score`, `tasksCompleted`, `tasksMissed`, `createdAt`, and `updatedAt` using idempotent `setDoc(..., { merge: true })` and `stripUndefined(...)`.
  - Loads and syncs per-account collections (`tasks`, `history`, `state/current_sprint`, `sprint_reports`) without sharing `localStorage` across different logins.

### 4. Multi-Task Batching, Deliverables & Multi-Day Sprints
- **Single & Multi-Task Deployment**: Add individual tasks with notes or deploy multiple titles simultaneously with a shared timer (`15m`, `30m`, `1h`, `2h`, `4h`).
- **Task End Responses (`EndTaskModal.tsx`)**: Record what was built, an optional verified `http://`/`https://` deliverable URL, and reflection notes.
- **3, 4, 5, or 7-Day Sprints**: Countdown banner with scheduled end-of-sprint notification and post-sprint report submission.

### 5. UI System (`unslop` Standard)
- Built using the Graphite neutral surface ramp (`#0a0a0b` canvas, `#141415` raised surface), hairline borders, 4px spacing increments, tabular numerals (`tabular-nums`), sentence case labels, zero gradients, zero emojis, and a calm calibrated SVG `TimepieceDial`.
- Design methodology credit: [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky (`@heydamir`), licensed under CC BY 4.0.

---

## Technical Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, Lucide React |
| **Mobile Container** | Capacitor 6 (`@capacitor/android`, `@capacitor/app`, `@capacitor/haptics`, `@capacitor/local-notifications`, `@capacitor-firebase/authentication`) |
| **Native Android** | Java (AppWidgets, `AlarmManager`, `BootCompletedReceiver`, Capacitor `WidgetBridgePlugin`) |
| **Backend** | Firebase Auth & Cloud Firestore (`personal-tasks-5f879`) |
| **CI/CD** | GitHub Actions (`ubuntu-latest`, Node 22, JDK 17, pre-installed Android SDK) |

---

## Directory Overview

```text
task manager android/
├── .github/workflows/build-apk.yml   # Automated APK build & GitHub Release pipeline
├── .agent/                           # Project living state and security review
├── .plan/                            # Execution plans and roadmap
├── android/                          # Native Android Gradle & Capacitor project
│   └── app/src/main/java/com/qwenton/chronotask/
│       ├── BootCompletedReceiver.java
│       ├── ChronoScoreWidgetProvider.java
│       ├── ChronoTasksWidgetProvider.java
│       ├── MainActivity.java
│       ├── MorningBriefingReceiver.java
│       ├── MorningBriefingScheduler.java
│       └── WidgetBridgePlugin.java
├── src/
│   ├── components/
│   │   ├── AuthModal.tsx
│   │   ├── CreateTaskModal.tsx
│   │   ├── EndTaskModal.tsx
│   │   ├── MorningBriefingModal.tsx
│   │   ├── ScoreHeader.tsx
│   │   ├── ScoreHistoryModal.tsx
│   │   ├── SprintBanner.tsx
│   │   ├── SprintReportModal.tsx
│   │   ├── StartSprintModal.tsx
│   │   ├── TaskCard.tsx
│   │   ├── TimepieceDial.tsx
│   │   └── WidgetsModal.tsx
│   ├── context/TaskContext.tsx
│   ├── services/
│   │   ├── firebase.ts
│   │   ├── notifications.ts
│   │   └── widgetBridge.ts
│   ├── styles/theme.css
│   └── types/index.ts
├── capacitor.config.ts
├── google-services (1).json
└── package.json
```

---

## Download Android APK (GitHub Releases)

1. Open [**GitHub Releases**](https://github.com/naitik99045/personal-tasks/releases).
2. Download the attached **`ChronoTask-v2.0.0.apk`** file under **Assets**.
3. Open the `.apk` file on your Android device (allow installs from unknown sources if prompted).
4. Grant notification and alarm permissions when prompted so the 7:00 AM briefing triggers on time.

### Google Sign-In SHA-1 Setup Note
If native Google Sign-In reports error `10` (`DEVELOPER_ERROR`) on a CI debug-signed APK:
- Copy the **SHA-1** fingerprint printed in the GitHub Release notes (generated from `~/.android/debug.keystore`).
- In Firebase Console -> **Project settings** -> **Your apps** -> `com.qwenton.tasks`, add that SHA-1 fingerprint.
- Email & Password authentication works immediately out of the box without SHA-1 registration.

---

## Local Development

```powershell
# Install dependencies & run web dev server
npm.cmd install
npm.cmd run dev

# Build web assets & sync Capacitor Android
npm.cmd run build
npx.cmd cap sync android
npx.cmd cap open android
```

---

## Firebase Configuration
- **Project ID**: `personal-tasks-5f879`
- **Android Package**: `com.qwenton.tasks`
- **Firestore Paths**:
  - `users/{uid}` — Email, display name, discipline score, completed & missed totals
  - `users/{uid}/tasks/{taskId}` — Tasks, notes, timers, deliverables
  - `users/{uid}/history/{logId}` — Score adjustment ledger
  - `users/{uid}/state/current_sprint` — Active multi-day sprint cycle
  - `users/{uid}/sprint_reports/{reportId}` — Submitted sprint audit reports

---

## License
MIT License. UI design refactored following [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky (`@heydamir`, CC BY 4.0).
