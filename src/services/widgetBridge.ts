import { registerPlugin, Capacitor } from '@capacitor/core';
import type { Task, Sprint, UserProfile } from '../types';
import { getScoreTier } from '../types';

interface WidgetBridgePluginType {
  updateWidgetData: (options: {
    score: number;
    tier: string;
    tasksCompleted: number;
    tasksMissed: number;
    sprintText: string;
    tasksJson: string;
  }) => Promise<{ success: boolean }>;
  getLaunchIntent: () => Promise<{ openModal: string; navigate: string }>;
  clearLaunchIntent: () => Promise<{ success: boolean }>;
}

const WidgetBridge = registerPlugin<WidgetBridgePluginType>('WidgetBridge');

function formatRemainingTime(deadlineIso: string): string {
  const diff = new Date(deadlineIso).getTime() - Date.now();
  if (diff <= 0) return 'Overdue';
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  if (hours > 0) return `${hours}h ${mins}m left`;
  return `${mins}m left`;
}

export async function syncWidgetSnapshot(
  profile: UserProfile,
  tasks: Task[],
  activeSprint: Sprint | null
): Promise<void> {
  const tierInfo = getScoreTier(profile.score);

  // Active tasks sorted by nearest deadline
  const activeTasks = tasks
    .filter(t => t.status === 'active')
    .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
    .slice(0, 3)
    .map(t => ({
      id: t.id,
      title: t.title,
      deadlineText: formatRemainingTime(t.deadline),
      priority: t.priority
    }));

  let sprintText = 'Sprint Standby';
  if (activeSprint) {
    const diff = new Date(activeSprint.endDate).getTime() - Date.now();
    if (diff <= 0) {
      sprintText = `${activeSprint.durationDays}D Sprint Ended!`;
    } else {
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      sprintText = `${activeSprint.durationDays}D Sprint: ${days}d ${hours}h left`;
    }
  }

  const payload = {
    score: profile.score,
    tier: tierInfo.tier,
    tasksCompleted: profile.tasksCompleted,
    tasksMissed: profile.tasksMissed,
    sprintText,
    tasksJson: JSON.stringify(activeTasks)
  };

  if (Capacitor.isNativePlatform()) {
    try {
      await WidgetBridge.updateWidgetData(payload);
    } catch (err) {
      console.warn('Native widget sync notice:', err);
    }
  }
}

export async function checkWidgetLaunchIntent(): Promise<{ openModal: string; navigate: string }> {
  if (Capacitor.isNativePlatform()) {
    try {
      const res = await WidgetBridge.getLaunchIntent();
      await WidgetBridge.clearLaunchIntent();
      return res;
    } catch (e) {
      return { openModal: '', navigate: '' };
    }
  }
  return { openModal: '', navigate: '' };
}
