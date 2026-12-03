import { registerPlugin, Capacitor } from '@capacitor/core';
import type { Task, Sprint, UserProfile, MorningBriefingConfig } from '../types';
import { getScoreTier } from '../types';
import { initNotificationEngine, formatPendingSummaryForWeb, playChime } from './notifications';

interface WidgetBridgePluginType {
  updateWidgetData: (options: {
    score: number;
    tier: string;
    tasksCompleted: number;
    tasksMissed: number;
    sprintText: string;
    sprintEndMs: number;
    sprintDurationDays: number;
    tasksJson: string;
    allPendingTasksJson: string;
  }) => Promise<{ success: boolean }>;
  configureMorningBriefing: (options: MorningBriefingConfig) => Promise<MorningBriefingConfig>;
  getMorningBriefingStatus: () => Promise<MorningBriefingConfig>;
  testMorningBriefing: () => Promise<{ success: boolean }>;
  requestPinWidget: (options: { type: 'score' | 'tasks' }) => Promise<{ supported: boolean; requested: boolean }>;
  getLaunchIntent: () => Promise<{ openModal: string; navigate: string; openTaskId: string }>;
  clearLaunchIntent: () => Promise<{ success: boolean }>;
}

const WidgetBridge = registerPlugin<WidgetBridgePluginType>('WidgetBridge');

const WEB_BRIEFING_KEY = 'chronotask_morning_briefing_v1';

function formatRemainingTime(deadlineIso: string): string {
  const diff = new Date(deadlineIso).getTime() - Date.now();
  if (diff <= 0) {
    const mins = Math.max(1, Math.floor(Math.abs(diff) / 60000));
    return `Late ${mins}m`;
  }
  const totalMins = Math.max(1, Math.floor(diff / 60000));
  const days = Math.floor(totalMins / (60 * 24));
  const hours = Math.floor((totalMins % (60 * 24)) / 60);
  const mins = totalMins % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

export async function syncWidgetSnapshot(
  profile: UserProfile,
  tasks: Task[],
  activeSprint: Sprint | null
): Promise<void> {
  const tierInfo = getScoreTier(profile.score);

  const sortedPending = tasks
    .filter(t => t.status === 'active')
    .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
    .map(t => ({
      id: t.id,
      title: t.title,
      deadlineMs: new Date(t.deadline).getTime(),
      deadlineText: formatRemainingTime(t.deadline),
      priority: t.priority
    }));

  const topFour = sortedPending.slice(0, 4);

  let sprintText = 'Daily tasks';
  let sprintEndMs = 0;
  let sprintDurationDays = 0;

  if (activeSprint) {
    sprintEndMs = new Date(activeSprint.endDate).getTime();
    sprintDurationDays = activeSprint.durationDays;
    const diff = sprintEndMs - Date.now();
    if (diff <= 0) {
      sprintText = `${activeSprint.durationDays}d sprint ended`;
    } else {
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      sprintText = `${activeSprint.durationDays}d sprint · ${days}d ${hours}h left`;
    }
  }

  const payload = {
    score: profile.score,
    tier: tierInfo.tier,
    tasksCompleted: profile.tasksCompleted,
    tasksMissed: profile.tasksMissed,
    sprintText,
    sprintEndMs,
    sprintDurationDays,
    tasksJson: JSON.stringify(topFour),
    allPendingTasksJson: JSON.stringify(sortedPending)
  };

  if (Capacitor.isNativePlatform()) {
    try {
      await WidgetBridge.updateWidgetData(payload);
    } catch (err) {
      console.warn('Native widget sync notice:', err);
    }
  }
}

export async function getMorningBriefingConfig(): Promise<MorningBriefingConfig> {
  if (Capacitor.isNativePlatform()) {
    try {
      return await WidgetBridge.getMorningBriefingStatus();
    } catch {
      return { enabled: true, hour: 7, minute: 0 };
    }
  }
  try {
    const saved = localStorage.getItem(WEB_BRIEFING_KEY);
    if (saved) return JSON.parse(saved);
  } catch {
    // ignore
  }
  return { enabled: true, hour: 7, minute: 0 };
}

export async function setMorningBriefingConfig(
  config: MorningBriefingConfig
): Promise<MorningBriefingConfig> {
  if (Capacitor.isNativePlatform()) {
    await initNotificationEngine();
    return await WidgetBridge.configureMorningBriefing(config);
  }
  localStorage.setItem(WEB_BRIEFING_KEY, JSON.stringify(config));
  return config;
}

export async function previewMorningBriefingNotification(
  tasks: Task[],
  score: number
): Promise<{ ok: boolean; title: string; body: string }> {
  const summary = formatPendingSummaryForWeb(tasks, score);
  await initNotificationEngine();

  if (Capacitor.isNativePlatform()) {
    try {
      await WidgetBridge.testMorningBriefing();
      return { ok: true, ...summary };
    } catch (err) {
      console.warn('Preview morning briefing failed:', err);
      return { ok: false, ...summary };
    }
  }

  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(summary.title, { body: summary.body });
  }
  playChime('success');
  return { ok: true, ...summary };
}

export async function pinHomeWidget(type: 'score' | 'tasks'): Promise<{ supported: boolean; requested: boolean }> {
  if (Capacitor.isNativePlatform()) {
    try {
      return await WidgetBridge.requestPinWidget({ type });
    } catch {
      return { supported: false, requested: false };
    }
  }
  return { supported: false, requested: false };
}

export async function checkWidgetLaunchIntent(): Promise<{
  openModal: string;
  navigate: string;
  openTaskId: string;
}> {
  if (Capacitor.isNativePlatform()) {
    try {
      const res = await WidgetBridge.getLaunchIntent();
      if (res.openModal || res.navigate || res.openTaskId) {
        await WidgetBridge.clearLaunchIntent();
      }
      return res;
    } catch {
      return { openModal: '', navigate: '', openTaskId: '' };
    }
  }
  return { openModal: '', navigate: '', openTaskId: '' };
}
