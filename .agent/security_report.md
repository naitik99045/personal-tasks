# Security & Integrity Review (v2.0.0)

Scope: Static review of code paths modified for `v2.0.0` across web services, React UI components, Android Java native bridge/widgets/alarms, and GitHub Actions workflow.

## Verified Safeguards

### 1. Authentication & Credential Hygiene (`src/services/firebase.ts`, `android/app/src/main/res/values/strings.xml`)
- **Native Google Sign-In**: On native Android (`Capacitor.isNativePlatform()`), `loginWithGoogle()` uses `@capacitor-firebase/authentication` (`FirebaseAuthentication.signInWithGoogle()`) and passes the signed Google `idToken` to `GoogleAuthProvider.credential(idToken)` -> `signInWithCredential(auth, credential)`.
- **No Private Keys in Repo**: Only public Firebase Web/Android client configuration (`google-services.json`, Web Client ID, API key restricted to app identity) is present. No Firebase Admin SDK service accounts, OAuth client secrets, or custom release keystores are committed to git.

### 2. Cloud Firestore Write Integrity & Account Isolation (`src/services/firebase.ts`, `src/context/TaskContext.tsx`)
- **Per-UID Scoping**: All cloud reads and writes target `users/{uid}`, `users/{uid}/tasks`, `users/{uid}/history`, `users/{uid}/state/current_sprint`, and `users/{uid}/sprint_reports`.
- **Safe Schema Serialization**: `stripUndefined(...)` recursively strips `undefined` values before `setDoc(..., { merge: true })`, preventing runtime write failures when optional fields (`outputUrl`, `reflectionNotes`, `photoURL`) are absent.
- **Note for Firebase Console Rules**: Ensure Cloud Firestore security rules allow access strictly where `request.auth != null && request.auth.uid == userId`.

### 3. External URL Sanitization (`src/components/TaskCard.tsx`)
- **Protocol Allowlist**: Submitted deliverable URLs (`task.submission.outputUrl`) pass through `getSafeExternalUrl(raw)` using the browser `URL` parser and are rendered only when `parsed.protocol === 'http:' || parsed.protocol === 'https:'`, preventing `javascript:` or custom-scheme injection links, paired with `target="_blank" rel="noopener noreferrer"`.

### 4. Android Native Components (`MorningBriefingScheduler.java`, `WidgetBridgePlugin.java`, `ChronoTasksWidgetProvider.java`)
- **Private Storage**: Widget snapshots and pending task lists reside strictly in `Context.MODE_PRIVATE` `SharedPreferences` (`ChronoWidgetPrefs`).
- **Immutable PendingIntents**: All `PendingIntent` instances used by alarms, morning briefing notifications, and widget actions include `PendingIntent.FLAG_IMMUTABLE` on API 23+.
- **Runtime Permission & Exact Alarm Handling**: `MorningBriefingScheduler` checks `Manifest.permission.POST_NOTIFICATIONS` on Android 13+ (API 33+) and catches `SecurityException` when exact alarms are disallowed, gracefully degrading to `setAndAllowWhileIdle`.
