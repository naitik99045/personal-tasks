import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import type {
  Task,
  ScoreLog,
  UserProfile,
  TaskPriority,
  Sprint,
  SprintReport,
  TaskSubmission,
  MorningBriefingConfig
} from '../types';
import {
  auth,
  handlePendingRedirectSignIn,
  ensureUserProfile,
  loadUserCloudData,
  saveUserProfileToCloud,
  saveTaskToCloud,
  deleteTaskFromCloud,
  logScoreChangeToCloud,
  saveSprintStateToCloud,
  saveSprintReportToCloud,
  loginWithGoogle,
  loginWithEmail,
  registerWithEmail,
  loginAnonymously,
  logoutUser
} from '../services/firebase';
import {
  playChime,
  triggerHaptic,
  scheduleTaskDeadlineAlarm,
  cancelTaskDeadlineAlarm,
  scheduleSprintDeadlineAlarm,
  cancelSprintDeadlineAlarm
} from '../services/notifications';
import {
  syncWidgetSnapshot,
  getMorningBriefingConfig,
  setMorningBriefingConfig,
  previewMorningBriefingNotification
} from '../services/widgetBridge';
import { onAuthStateChanged, User } from 'firebase/auth';

interface NewTaskInput {
  title: string;
  notes?: string;
  priority: TaskPriority;
  deadlineDate: Date;
}

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'error';

interface TaskContextType {
  user: User | null;
  profile: UserProfile;
  tasks: Task[];
  scoreLogs: ScoreLog[];
  activeSprint: Sprint | null;
  sprintReports: SprintReport[];
  isLoading: boolean;
  syncStatus: SyncStatus;
  syncError: string | null;
  lastSyncedAt: string | null;
  morningBriefing: MorningBriefingConfig;
  scoreNotification: { delta: number; text: string; id: number } | null;
  isSprintReportModalOpen: boolean;
  setIsSprintReportModalOpen: (open: boolean) => void;
  taskToEnd: Task | null;
  setTaskToEnd: (task: Task | null) => void;
  addTask: (title: string, notes: string, priority: TaskPriority, deadlineDate: Date) => Promise<void>;
  addMultipleTasks: (tasksList: NewTaskInput[]) => Promise<void>;
  completeTaskWithSubmission: (
    taskId: string,
    submission: { deliverableSummary: string; outputUrl?: string; reflectionNotes?: string }
  ) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  updateNotes: (taskId: string, notes: string) => Promise<void>;
  resetScoreToBaseline: () => Promise<void>;
  startSprint: (durationDays: number, name?: string) => Promise<void>;
  cancelSprint: () => Promise<void>;
  submitSprintReport: (userNotes: string) => Promise<void>;
  updateMorningBriefing: (config: MorningBriefingConfig) => Promise<void>;
  sendMorningBriefingPreview: () => Promise<{ ok: boolean; title: string; body: string }>;
  syncNow: () => Promise<void>;
  signInGoogle: () => Promise<void>;
  signInEmail: (email: string, pass: string) => Promise<void>;
  signUpEmail: (email: string, pass: string) => Promise<void>;
  signInGuest: () => Promise<void>;
  signOut: () => Promise<void>;
}

const TaskContext = createContext<TaskContextType | undefined>(undefined);

function storageKey(uid: string, suffix: string): string {
  return `chronotask_${uid}_${suffix}`;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // Ignore parse error
  }
  return fallback;
}

function writeJson(key: string, value: unknown): void {
  try {
    if (value === null) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Ignore storage quota errors
  }
}

function createStarterProfile(uid = 'guest_local'): UserProfile {
  return {
    uid,
    email: null,
    displayName: 'Guest',
    photoURL: null,
    isAnonymous: true,
    score: 100,
    tasksCompleted: 0,
    tasksMissed: 0,
    createdAt: new Date().toISOString()
  };
}

function createStarterTasks(): Task[] {
  const initialDeadline = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  return [
    {
      id: 'task-starter-1',
      title: 'Plan today’s first task',
      notes: 'Add a task with a timer to earn +10 pts on completion. Missed timers deduct 20 pts.',
      priority: 'medium',
      deadline: initialDeadline,
      createdAt: new Date().toISOString(),
      status: 'active',
      penaltyApplied: false,
      rewardApplied: false
    }
  ];
}

function createStarterLogs(): ScoreLog[] {
  return [
    {
      id: 'init-log-0',
      delta: 100,
      reason: 'Starting baseline',
      taskId: 'system',
      taskTitle: 'Account initialized',
      scoreAfter: 100,
      timestamp: new Date().toISOString()
    }
  ];
}

export const TaskProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [isSprintReportModalOpen, setIsSprintReportModalOpen] = useState(false);
  const [taskToEnd, setTaskToEnd] = useState<Task | null>(null);
  const [morningBriefing, setMorningBriefing] = useState<MorningBriefingConfig>({
    enabled: true,
    hour: 7,
    minute: 0
  });

  const [profile, setProfile] = useState<UserProfile>(() =>
    readJson(storageKey('guest_local', 'profile'), createStarterProfile('guest_local'))
  );
  const [tasks, setTasks] = useState<Task[]>(() =>
    readJson(storageKey('guest_local', 'tasks'), createStarterTasks())
  );
  const [scoreLogs, setScoreLogs] = useState<ScoreLog[]>(() =>
    readJson(storageKey('guest_local', 'logs'), createStarterLogs())
  );
  const [activeSprint, setActiveSprint] = useState<Sprint | null>(() =>
    readJson<Sprint | null>(storageKey('guest_local', 'sprint'), null)
  );
  const [sprintReports, setSprintReports] = useState<SprintReport[]>(() =>
    readJson<SprintReport[]>(storageKey('guest_local', 'reports'), [])
  );
  const [scoreNotification, setScoreNotification] = useState<{
    delta: number;
    text: string;
    id: number;
  } | null>(null);

  // Refs for atomic interval checks and async syncs
  const userRef = useRef<User | null>(user);
  const profileRef = useRef<UserProfile>(profile);
  const tasksRef = useRef<Task[]>(tasks);
  const logsRef = useRef<ScoreLog[]>(scoreLogs);
  const sprintRef = useRef<Sprint | null>(activeSprint);
  const activeUidRef = useRef<string>('guest_local');

  useEffect(() => {
    userRef.current = user;
  }, [user]);
  useEffect(() => {
    profileRef.current = profile;
    writeJson(storageKey(activeUidRef.current, 'profile'), profile);
  }, [profile]);
  useEffect(() => {
    tasksRef.current = tasks;
    writeJson(storageKey(activeUidRef.current, 'tasks'), tasks);
  }, [tasks]);
  useEffect(() => {
    logsRef.current = scoreLogs;
    writeJson(storageKey(activeUidRef.current, 'logs'), scoreLogs);
  }, [scoreLogs]);
  useEffect(() => {
    sprintRef.current = activeSprint;
    writeJson(storageKey(activeUidRef.current, 'sprint'), activeSprint);
  }, [activeSprint]);
  useEffect(() => {
    writeJson(storageKey(activeUidRef.current, 'reports'), sprintReports);
  }, [sprintReports]);

  // Sync live snapshot to Android Home Screen Widgets whenever data changes
  useEffect(() => {
    syncWidgetSnapshot(profile, tasks, activeSprint);
  }, [profile, tasks, activeSprint]);

  // Load saved morning briefing preference on startup
  useEffect(() => {
    getMorningBriefingConfig().then(cfg => setMorningBriefing(cfg));
  }, []);

  const showNotice = useCallback((delta: number, text: string) => {
    setScoreNotification({ delta, text, id: Date.now() });
    setTimeout(() => {
      setScoreNotification(prev => (prev && prev.text === text ? null : prev));
    }, 3500);
  }, []);

  const persistProfileCloud = useCallback(async (nextProfile: UserProfile) => {
    const fbUser = userRef.current;
    if (!fbUser) return;
    setSyncStatus('syncing');
    const res = await saveUserProfileToCloud(nextProfile);
    if (res.ok) {
      setSyncStatus('synced');
      setSyncError(null);
      setLastSyncedAt(new Date().toISOString());
    } else {
      setSyncStatus('error');
      setSyncError(res.error || 'Could not save score to Firebase');
    }
  }, []);

  const hydrateForSignedInUser = useCallback(async (fbUser: User) => {
    setSyncStatus('syncing');
    setSyncError(null);

    const uid = fbUser.uid;
    activeUidRef.current = uid;

    // Load cached data for this specific UID first for instant UI
    const cachedProfile = readJson<UserProfile | null>(storageKey(uid, 'profile'), null);
    const cachedTasks = readJson<Task[] | null>(storageKey(uid, 'tasks'), null);
    const cachedLogs = readJson<ScoreLog[] | null>(storageKey(uid, 'logs'), null);
    const cachedSprint = readJson<Sprint | null>(storageKey(uid, 'sprint'), null);
    const cachedReports = readJson<SprintReport[] | null>(storageKey(uid, 'reports'), null);

    if (cachedProfile) setProfile(cachedProfile);
    if (cachedTasks) setTasks(cachedTasks);
    if (cachedLogs) setScoreLogs(cachedLogs);
    if (cachedSprint !== null) setActiveSprint(cachedSprint);
    if (cachedReports) setSprintReports(cachedReports);

    // Fetch authoritative cloud state from Firestore
    const profileRes = await ensureUserProfile(fbUser);
    const cloudData = await loadUserCloudData(uid);

    if (profileRes.synced && cloudData.synced) {
      let nextProfile = profileRes.profile;
      let nextTasks = cloudData.tasks;
      let nextLogs = cloudData.scoreLogs;
      let nextSprint = cloudData.activeSprint;
      const nextReports = cloudData.sprintReports;

      // If brand new account and user had created real tasks in guest mode, migrate them
      if (profileRes.isNewUser) {
        const guestTasks = readJson<Task[]>(storageKey('guest_local', 'tasks'), []).filter(
          t => t.id !== 'task-starter-1'
        );
        const guestProfile = readJson<UserProfile | null>(storageKey('guest_local', 'profile'), null);

        if (guestTasks.length > 0 && nextTasks.length === 0) {
          nextTasks = guestTasks;
          for (const t of guestTasks) {
            await saveTaskToCloud(uid, t);
          }
          if (guestProfile) {
            nextProfile = {
              ...nextProfile,
              score: guestProfile.score,
              tasksCompleted: guestProfile.tasksCompleted,
              tasksMissed: guestProfile.tasksMissed
            };
            await saveUserProfileToCloud(nextProfile);
          }
        } else if (nextTasks.length === 0) {
          nextTasks = createStarterTasks();
          await saveTaskToCloud(uid, nextTasks[0]);
        }

        if (nextLogs.length === 0) {
          nextLogs = createStarterLogs();
          await logScoreChangeToCloud(uid, nextLogs[0]);
        }
      } else {
        // Existing cloud user: preserve starter log display if history empty
        if (nextLogs.length === 0) {
          nextLogs = [
            {
              id: 'init-log-0',
              delta: nextProfile.score,
              reason: 'Account score synced',
              taskId: 'system',
              taskTitle: nextProfile.email || nextProfile.displayName,
              scoreAfter: nextProfile.score,
              timestamp: nextProfile.createdAt || new Date().toISOString()
            }
          ];
        }
      }

      setProfile(nextProfile);
      setTasks(nextTasks);
      setScoreLogs(nextLogs);
      setActiveSprint(nextSprint);
      setSprintReports(nextReports);

      setSyncStatus('synced');
      setSyncError(null);
      setLastSyncedAt(new Date().toISOString());
    } else {
      // Fallback if offline
      setProfile(cachedProfile || profileRes.profile);
      setSyncStatus('error');
      setSyncError(profileRes.error || cloudData.error || 'Offline: using local cache');
    }
  }, []);

  // Firebase Auth Observer
  useEffect(() => {
    let mounted = true;
    handlePendingRedirectSignIn().catch(() => null);

    const unsubscribe = onAuthStateChanged(auth, async fbUser => {
      if (!mounted) return;
      setIsLoading(true);
      if (fbUser) {
        setUser(fbUser);
        userRef.current = fbUser;
        await hydrateForSignedInUser(fbUser);
      } else {
        setUser(null);
        userRef.current = null;
        activeUidRef.current = 'guest_local';
        setProfile(readJson(storageKey('guest_local', 'profile'), createStarterProfile('guest_local')));
        setTasks(readJson(storageKey('guest_local', 'tasks'), createStarterTasks()));
        setScoreLogs(readJson(storageKey('guest_local', 'logs'), createStarterLogs()));
        setActiveSprint(readJson<Sprint | null>(storageKey('guest_local', 'sprint'), null));
        setSprintReports(readJson<SprintReport[]>(storageKey('guest_local', 'reports'), []));
        setSyncStatus('local');
        setSyncError(null);
      }
      if (mounted) setIsLoading(false);
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [hydrateForSignedInUser]);

  // Real-time 1s deadline & sprint watcher (pure ref reads, no side effects in updaters)
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      const currentSprint = sprintRef.current;

      if (currentSprint && currentSprint.status === 'active') {
        const sprintEnd = new Date(currentSprint.endDate).getTime();
        if (sprintEnd <= now) {
          const endedSprint: Sprint = { ...currentSprint, status: 'ended' };
          setActiveSprint(endedSprint);
          setIsSprintReportModalOpen(true);
          playChime('penalty');
          triggerHaptic('penalty');
          showNotice(0, `${currentSprint.durationDays}-day sprint ended. Submit your report.`);
          if (userRef.current) {
            saveSprintStateToCloud(userRef.current.uid, endedSprint);
          }
        }
      }

      const currentTasks = tasksRef.current;
      const expiredTasks = currentTasks.filter(
        t => t.status === 'active' && !t.penaltyApplied && new Date(t.deadline).getTime() <= now
      );

      if (expiredTasks.length > 0) {
        const expiredIds = new Set(expiredTasks.map(t => t.id));
        const currentProfile = profileRef.current;
        let runningScore = currentProfile.score;
        const newLogs: ScoreLog[] = [];

        const updatedTasks = currentTasks.map(task => {
          if (expiredIds.has(task.id)) {
            runningScore = Math.max(0, runningScore - 20);
            const log: ScoreLog = {
              id: `log-penalty-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              delta: -20,
              reason: 'Missed task timer',
              taskId: task.id,
              taskTitle: task.title,
              scoreAfter: runningScore,
              timestamp: new Date().toISOString()
            };
            newLogs.push(log);
            return {
              ...task,
              status: 'missed' as const,
              penaltyApplied: true
            };
          }
          return task;
        });

        const nextProfile: UserProfile = {
          ...currentProfile,
          score: runningScore,
          tasksMissed: currentProfile.tasksMissed + expiredTasks.length,
          updatedAt: new Date().toISOString()
        };

        setTasks(updatedTasks);
        setProfile(nextProfile);
        setScoreLogs(prev => [...newLogs, ...prev]);

        playChime('penalty');
        triggerHaptic('penalty');
        showNotice(
          -20 * expiredTasks.length,
          expiredTasks.length === 1
            ? `Timer missed: -20 pts`
            : `${expiredTasks.length} timers missed: -${20 * expiredTasks.length} pts`
        );

        const fbUser = userRef.current;
        if (fbUser) {
          persistProfileCloud(nextProfile);
          expiredTasks.forEach(t => {
            saveTaskToCloud(fbUser.uid, { ...t, status: 'missed', penaltyApplied: true });
          });
          newLogs.forEach(log => {
            logScoreChangeToCloud(fbUser.uid, log);
          });
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [persistProfileCloud, showNotice]);

  // Add Single Task
  const addTask = async (
    title: string,
    notes: string,
    priority: TaskPriority,
    deadlineDate: Date
  ) => {
    const newTask: Task = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim(),
      notes: notes.trim(),
      priority,
      deadline: deadlineDate.toISOString(),
      createdAt: new Date().toISOString(),
      status: 'active',
      penaltyApplied: false,
      rewardApplied: false
    };

    setTasks(prev => [newTask, ...prev]);
    await scheduleTaskDeadlineAlarm(newTask);

    if (userRef.current) {
      await saveTaskToCloud(userRef.current.uid, newTask);
      setLastSyncedAt(new Date().toISOString());
    }
  };

  // Add Multiple Tasks
  const addMultipleTasks = async (tasksList: NewTaskInput[]) => {
    if (!tasksList.length) return;

    const createdTasks: Task[] = tasksList.map((input, idx) => ({
      id: `task-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      title: input.title.trim(),
      notes: (input.notes || '').trim(),
      priority: input.priority,
      deadline: input.deadlineDate.toISOString(),
      createdAt: new Date().toISOString(),
      status: 'active',
      penaltyApplied: false,
      rewardApplied: false
    }));

    setTasks(prev => [...createdTasks, ...prev]);
    showNotice(0, `Added ${createdTasks.length} tasks`);

    for (const task of createdTasks) {
      await scheduleTaskDeadlineAlarm(task);
      if (userRef.current) {
        await saveTaskToCloud(userRef.current.uid, task);
      }
    }
    if (userRef.current) {
      setLastSyncedAt(new Date().toISOString());
    }
  };

  // Complete Task with Proof-of-Work Deliverable Submission (+10 pts if on time)
  const completeTaskWithSubmission = async (
    taskId: string,
    submissionData: { deliverableSummary: string; outputUrl?: string; reflectionNotes?: string }
  ) => {
    const target = tasksRef.current.find(t => t.id === taskId);
    if (!target || target.status === 'completed') return;

    const isOnTime = new Date(target.deadline).getTime() > Date.now();
    const pointsDelta = isOnTime ? 10 : 0;
    const currentProfile = profileRef.current;
    const newScore = currentProfile.score + pointsDelta;

    const submission: TaskSubmission = {
      deliverableSummary: submissionData.deliverableSummary.trim(),
      completedAt: new Date().toISOString(),
      ...(submissionData.outputUrl?.trim() ? { outputUrl: submissionData.outputUrl.trim() } : {}),
      ...(submissionData.reflectionNotes?.trim()
        ? { reflectionNotes: submissionData.reflectionNotes.trim() }
        : {})
    };

    const updatedTask: Task = {
      ...target,
      status: 'completed',
      rewardApplied: isOnTime,
      completedAt: submission.completedAt,
      submission
    };

    const nextProfile: UserProfile = {
      ...currentProfile,
      score: newScore,
      tasksCompleted: currentProfile.tasksCompleted + 1,
      updatedAt: new Date().toISOString()
    };

    setTasks(prev => prev.map(t => (t.id === taskId ? updatedTask : t)));
    setProfile(nextProfile);
    setTaskToEnd(null);

    await cancelTaskDeadlineAlarm(taskId);

    if (pointsDelta > 0) {
      const log: ScoreLog = {
        id: `log-reward-${Date.now()}`,
        delta: 10,
        reason: 'Completed on time',
        taskId: target.id,
        taskTitle: `${target.title} — ${submission.deliverableSummary}`,
        scoreAfter: newScore,
        timestamp: new Date().toISOString()
      };
      setScoreLogs(prev => [log, ...prev]);
      playChime('success');
      triggerHaptic('success');
      showNotice(10, 'Task completed: +10 pts');

      if (userRef.current) {
        await logScoreChangeToCloud(userRef.current.uid, log);
      }
    } else {
      playChime('success');
      triggerHaptic('tap');
      showNotice(0, 'Task marked complete');
    }

    if (userRef.current) {
      await persistProfileCloud(nextProfile);
      await saveTaskToCloud(userRef.current.uid, updatedTask);
    }
  };

  const deleteTask = async (taskId: string) => {
    setTasks(prev => prev.filter(t => t.id !== taskId));
    await cancelTaskDeadlineAlarm(taskId);
    if (userRef.current) {
      await deleteTaskFromCloud(userRef.current.uid, taskId);
    }
  };

  const updateNotes = async (taskId: string, notes: string) => {
    const target = tasksRef.current.find(t => t.id === taskId);
    setTasks(prev => prev.map(t => (t.id === taskId ? { ...t, notes } : t)));
    if (target && userRef.current) {
      await saveTaskToCloud(userRef.current.uid, { ...target, notes });
    }
  };

  const startSprint = async (durationDays: number, name?: string) => {
    const startDate = new Date();
    const endDate = new Date(startDate.getTime() + durationDays * 24 * 60 * 60 * 1000);
    const currentProfile = profileRef.current;

    const newSprint: Sprint = {
      id: `sprint-${Date.now()}-${durationDays}d`,
      name: name?.trim() || `${durationDays}-day sprint`,
      durationDays,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      status: 'active',
      startCompletedCount: currentProfile.tasksCompleted,
      startMissedCount: currentProfile.tasksMissed,
      startScore: currentProfile.score
    };

    setActiveSprint(newSprint);
    await scheduleSprintDeadlineAlarm(newSprint);

    if (userRef.current) {
      await saveSprintStateToCloud(userRef.current.uid, newSprint);
    }

    showNotice(0, `${durationDays}-day sprint started`);
  };

  const cancelSprint = async () => {
    if (sprintRef.current) {
      await cancelSprintDeadlineAlarm(sprintRef.current);
    }
    setActiveSprint(null);
    if (userRef.current) {
      await saveSprintStateToCloud(userRef.current.uid, null);
    }
  };

  const submitSprintReport = async (userNotes: string) => {
    const currentSprint = sprintRef.current;
    if (!currentSprint) return;

    const currentProfile = profileRef.current;
    const tasksDone = Math.max(0, currentProfile.tasksCompleted - currentSprint.startCompletedCount);
    const tasksMissed = Math.max(0, currentProfile.tasksMissed - currentSprint.startMissedCount);
    const totalAttempted = tasksDone + tasksMissed;
    const completionRate = totalAttempted > 0 ? Math.round((tasksDone / totalAttempted) * 100) : 100;
    const netScoreDelta = currentProfile.score - currentSprint.startScore;

    const isMastery = completionRate >= 80 && tasksDone > 0;
    const bonusAwarded = isMastery ? 50 : 0;

    let finalProfile = currentProfile;
    if (bonusAwarded > 0) {
      const finalScore = currentProfile.score + bonusAwarded;
      finalProfile = {
        ...currentProfile,
        score: finalScore,
        updatedAt: new Date().toISOString()
      };
      setProfile(finalProfile);

      const bonusLog: ScoreLog = {
        id: `log-sprint-bonus-${Date.now()}`,
        delta: bonusAwarded,
        reason: `${currentSprint.durationDays}-day sprint mastery`,
        taskId: currentSprint.id,
        taskTitle: `${currentSprint.name} (${completionRate}%)`,
        scoreAfter: finalScore,
        timestamp: new Date().toISOString()
      };

      setScoreLogs(prev => [bonusLog, ...prev]);
      playChime('success');
      triggerHaptic('success');
      showNotice(bonusAwarded, `Sprint bonus: +${bonusAwarded} pts`);

      if (userRef.current) {
        await persistProfileCloud(finalProfile);
        await logScoreChangeToCloud(userRef.current.uid, bonusLog);
      }
    }

    const report: SprintReport = {
      id: `report-${Date.now()}`,
      sprintId: currentSprint.id,
      sprintName: currentSprint.name,
      durationDays: currentSprint.durationDays,
      startDate: currentSprint.startDate,
      endDate: currentSprint.endDate,
      submittedAt: new Date().toISOString(),
      tasksDoneCount: tasksDone,
      tasksMissedCount: tasksMissed,
      completionRate,
      netScoreChange: netScoreDelta + bonusAwarded,
      userNotes: userNotes.trim(),
      bonusAwarded
    };

    setSprintReports(prev => [report, ...prev]);
    setActiveSprint(null);
    setIsSprintReportModalOpen(false);

    if (userRef.current) {
      await saveSprintReportToCloud(userRef.current.uid, report);
      await saveSprintStateToCloud(userRef.current.uid, null);
    }
  };

  const resetScoreToBaseline = async () => {
    const nextProfile: UserProfile = {
      ...profileRef.current,
      score: 100,
      updatedAt: new Date().toISOString()
    };
    setProfile(nextProfile);

    const log: ScoreLog = {
      id: `log-reset-${Date.now()}`,
      delta: 0,
      reason: 'Score reset to 100',
      taskId: 'system',
      taskTitle: 'Baseline restored',
      scoreAfter: 100,
      timestamp: new Date().toISOString()
    };
    setScoreLogs(prev => [log, ...prev]);
    showNotice(0, 'Score reset to 100 pts');

    if (userRef.current) {
      await persistProfileCloud(nextProfile);
      await logScoreChangeToCloud(userRef.current.uid, log);
    }
  };

  const updateMorningBriefing = async (config: MorningBriefingConfig) => {
    const saved = await setMorningBriefingConfig(config);
    setMorningBriefing(saved);
  };

  const sendMorningBriefingPreview = async () => {
    return await previewMorningBriefingNotification(tasksRef.current, profileRef.current.score);
  };

  const syncNow = async () => {
    const fbUser = userRef.current;
    if (!fbUser) return;
    setSyncStatus('syncing');
    const profRes = await saveUserProfileToCloud(profileRef.current);
    for (const t of tasksRef.current) {
      await saveTaskToCloud(fbUser.uid, t);
    }
    if (profRes.ok) {
      setSyncStatus('synced');
      setSyncError(null);
      setLastSyncedAt(new Date().toISOString());
      showNotice(0, `Saved to ${fbUser.email || 'Firebase'}`);
    } else {
      setSyncStatus('error');
      setSyncError(profRes.error || 'Sync failed');
    }
  };

  const signInGoogle = async () => {
    await loginWithGoogle();
  };

  const signInEmail = async (email: string, pass: string) => {
    await loginWithEmail(email, pass);
  };

  const signUpEmail = async (email: string, pass: string) => {
    await registerWithEmail(email, pass);
  };

  const signInGuest = async () => {
    await loginAnonymously();
  };

  const signOut = async () => {
    await logoutUser();
  };

  return (
    <TaskContext.Provider
      value={{
        user,
        profile,
        tasks,
        scoreLogs,
        activeSprint,
        sprintReports,
        isLoading,
        syncStatus,
        syncError,
        lastSyncedAt,
        morningBriefing,
        scoreNotification,
        isSprintReportModalOpen,
        setIsSprintReportModalOpen,
        taskToEnd,
        setTaskToEnd,
        addTask,
        addMultipleTasks,
        completeTaskWithSubmission,
        deleteTask,
        updateNotes,
        resetScoreToBaseline,
        startSprint,
        cancelSprint,
        submitSprintReport,
        updateMorningBriefing,
        sendMorningBriefingPreview,
        syncNow,
        signInGoogle,
        signInEmail,
        signUpEmail,
        signInGuest,
        signOut
      }}
    >
      {children}
    </TaskContext.Provider>
  );
};

export const useTasks = (): TaskContextType => {
  const ctx = useContext(TaskContext);
  if (!ctx) {
    throw new Error('useTasks must be used within a TaskProvider');
  }
  return ctx;
};
