import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithCredential,
  GoogleAuthProvider,
  signOut as fbSignOut,
  User
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  getDocs,
  collection,
  query,
  orderBy,
  limit,
  deleteDoc
} from 'firebase/firestore';
import { Capacitor } from '@capacitor/core';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import type { Task, ScoreLog, UserProfile, Sprint, SprintReport } from '../types';

// Firebase Configuration matching google-services (1).json (personal-tasks-5f879)
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyA92kJnWtggKbkBO3d5zQgta57ABs-ezhg",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "personal-tasks-5f879.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "personal-tasks-5f879",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "personal-tasks-5f879.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "380396481621",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:380396481621:android:1790a641c7aa457753f8dc"
};

export const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const db = getFirestore(app);

// Firestore rejects `undefined` property values; recursively strip them before writes
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map(item => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object' && !(value instanceof Date)) {
    const cleaned: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        cleaned[k] = stripUndefined(v);
      }
    }
    return cleaned as T;
  }
  return value;
}

export function formatAuthError(err: unknown): string {
  const error = err as { code?: string; message?: string };
  const raw = error?.message || '';
  const code = error?.code || '';

  if (code === 'auth/popup-closed-by-user' || raw.includes('12501') || raw.toLowerCase().includes('canceled')) {
    return 'Sign in was cancelled.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Invalid email or password.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists.';
  }
  if (code === 'auth/weak-password') {
    return 'Password should be at least 6 characters.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'This domain is not authorized in Firebase Authentication settings.';
  }
  if (raw.includes('10:') || raw.includes('DEVELOPER_ERROR') || raw.includes('NoCredential')) {
    return 'Google Sign-In requires this APK SHA-1 fingerprint to be added in Firebase Console for com.qwenton.tasks. You can also sign in with Email and Password.';
  }
  return raw.replace(/^Firebase:\s*/i, '').trim() || 'Authentication could not be completed.';
}

// Check pending web redirect login on app startup
export async function handlePendingRedirectSignIn(): Promise<User | null> {
  if (Capacitor.isNativePlatform()) return null;
  try {
    const res = await getRedirectResult(auth);
    return res?.user || null;
  } catch (err) {
    console.warn('Redirect auth result check:', err);
    return null;
  }
}

// Google Sign-In: Native Capacitor plugin on Android/iOS, Popup/Redirect on Web
export async function loginWithGoogle(): Promise<User> {
  if (Capacitor.isNativePlatform()) {
    const result = await FirebaseAuthentication.signInWithGoogle();
    const idToken = result.credential?.idToken;
    if (!idToken) {
      throw new Error('Google sign-in did not return an ID token.');
    }
    const credential = GoogleAuthProvider.credential(idToken);
    const userCred = await signInWithCredential(auth, credential);
    return userCred.user;
  }

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    const cred = await signInWithPopup(auth, provider);
    return cred.user;
  } catch (err: unknown) {
    const error = err as { code?: string };
    if (error?.code === 'auth/popup-blocked') {
      await signInWithRedirect(auth, provider);
      throw new Error('Redirecting to Google sign-in.');
    }
    throw err;
  }
}

export async function loginAnonymously(): Promise<User> {
  const userCredential = await signInAnonymously(auth);
  return userCredential.user;
}

export async function loginWithEmail(email: string, pass: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), pass);
  return cred.user;
}

export async function registerWithEmail(email: string, pass: string): Promise<User> {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), pass);
  return cred.user;
}

export async function logoutUser(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      await FirebaseAuthentication.signOut();
    } catch (err) {
      console.warn('Native sign out notice:', err);
    }
  }
  await fbSignOut(auth);
}

// Ensure user profile exists in Firestore and always records email + displayName
export async function ensureUserProfile(
  user: User
): Promise<{ profile: UserProfile; isNewUser: boolean; synced: boolean; error?: string }> {
  const fallbackName =
    user.displayName ||
    (user.email ? user.email.split('@')[0] : user.isAnonymous ? 'Guest' : 'User');

  try {
    const userDocRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userDocRef);
    const nowIso = new Date().toISOString();

    if (snap.exists()) {
      const existing = snap.data() as Partial<UserProfile>;
      const merged: UserProfile = {
        uid: user.uid,
        email: user.email || existing.email || null,
        displayName: user.displayName || existing.displayName || fallbackName,
        photoURL: user.photoURL || existing.photoURL || null,
        isAnonymous: user.isAnonymous,
        score: typeof existing.score === 'number' ? existing.score : 100,
        tasksCompleted: typeof existing.tasksCompleted === 'number' ? existing.tasksCompleted : 0,
        tasksMissed: typeof existing.tasksMissed === 'number' ? existing.tasksMissed : 0,
        createdAt: existing.createdAt || nowIso,
        updatedAt: nowIso
      };
      await setDoc(userDocRef, stripUndefined(merged), { merge: true });
      return { profile: merged, isNewUser: false, synced: true };
    }

    const initialProfile: UserProfile = {
      uid: user.uid,
      email: user.email || null,
      displayName: fallbackName,
      photoURL: user.photoURL || null,
      isAnonymous: user.isAnonymous,
      score: 100,
      tasksCompleted: 0,
      tasksMissed: 0,
      createdAt: nowIso,
      updatedAt: nowIso
    };
    await setDoc(userDocRef, stripUndefined(initialProfile), { merge: true });
    return { profile: initialProfile, isNewUser: true, synced: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unable to reach Firestore.';
    console.warn('ensureUserProfile fallback:', err);
    return {
      profile: {
        uid: user.uid,
        email: user.email,
        displayName: fallbackName,
        photoURL: user.photoURL || null,
        isAnonymous: user.isAnonymous,
        score: 100,
        tasksCompleted: 0,
        tasksMissed: 0,
        createdAt: new Date().toISOString()
      },
      isNewUser: false,
      synced: false,
      error: message
    };
  }
}

export interface CloudUserData {
  tasks: Task[];
  scoreLogs: ScoreLog[];
  activeSprint: Sprint | null;
  sprintReports: SprintReport[];
  synced: boolean;
  error?: string;
}

export async function loadUserCloudData(uid: string): Promise<CloudUserData> {
  try {
    const [tasksSnap, logsSnap, sprintSnap, reportsSnap] = await Promise.all([
      getDocs(query(collection(db, 'users', uid, 'tasks'), orderBy('createdAt', 'desc'))),
      getDocs(query(collection(db, 'users', uid, 'history'), orderBy('timestamp', 'desc'), limit(60))),
      getDoc(doc(db, 'users', uid, 'state', 'current_sprint')),
      getDocs(query(collection(db, 'users', uid, 'sprint_reports'), orderBy('submittedAt', 'desc'), limit(20)))
    ]);

    const tasks = tasksSnap.docs.map(d => d.data() as Task);
    const scoreLogs = logsSnap.docs.map(d => d.data() as ScoreLog);
    const activeSprint = sprintSnap.exists() ? (sprintSnap.data() as Sprint) : null;
    const sprintReports = reportsSnap.docs.map(d => d.data() as SprintReport);

    return {
      tasks,
      scoreLogs,
      activeSprint,
      sprintReports,
      synced: true
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Cloud read error';
    console.warn('loadUserCloudData failed:', err);
    return {
      tasks: [],
      scoreLogs: [],
      activeSprint: null,
      sprintReports: [],
      synced: false,
      error: message
    };
  }
}

// Always upsert via setDoc(..., { merge: true }) so scores & emails save reliably
export async function saveUserProfileToCloud(profile: UserProfile): Promise<{ ok: boolean; error?: string }> {
  try {
    const userDocRef = doc(db, 'users', profile.uid);
    const payload = stripUndefined({
      ...profile,
      updatedAt: new Date().toISOString()
    });
    await setDoc(userDocRef, payload, { merge: true });
    return { ok: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Score save failed';
    console.warn('saveUserProfileToCloud failed:', err);
    return { ok: false, error: msg };
  }
}

export async function saveTaskToCloud(uid: string, task: Task): Promise<{ ok: boolean; error?: string }> {
  try {
    const taskRef = doc(db, 'users', uid, 'tasks', task.id);
    await setDoc(taskRef, stripUndefined(task), { merge: true });
    return { ok: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Task save failed';
    console.warn('saveTaskToCloud failed:', err);
    return { ok: false, error: msg };
  }
}

export async function deleteTaskFromCloud(uid: string, taskId: string): Promise<void> {
  try {
    const taskRef = doc(db, 'users', uid, 'tasks', taskId);
    await deleteDoc(taskRef);
  } catch (err) {
    console.warn('Failed to delete cloud task:', err);
  }
}

export async function logScoreChangeToCloud(uid: string, log: ScoreLog): Promise<{ ok: boolean; error?: string }> {
  try {
    const logRef = doc(db, 'users', uid, 'history', log.id);
    await setDoc(logRef, stripUndefined(log), { merge: true });
    return { ok: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'History save failed';
    console.warn('logScoreChangeToCloud failed:', err);
    return { ok: false, error: msg };
  }
}

export async function saveSprintStateToCloud(uid: string, sprint: Sprint | null): Promise<void> {
  try {
    const sprintRef = doc(db, 'users', uid, 'state', 'current_sprint');
    if (sprint) {
      await setDoc(sprintRef, stripUndefined(sprint), { merge: true });
    } else {
      await deleteDoc(sprintRef);
    }
  } catch (err) {
    console.warn('Sprint state save warning:', err);
  }
}

export async function saveSprintReportToCloud(uid: string, report: SprintReport): Promise<void> {
  try {
    const reportRef = doc(db, 'users', uid, 'sprint_reports', report.id);
    await setDoc(reportRef, stripUndefined(report), { merge: true });
  } catch (err) {
    console.warn('Sprint report save warning:', err);
  }
}
