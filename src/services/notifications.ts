import { LocalNotifications } from '@capacitor/local-notifications';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Capacitor } from '@capacitor/core';
import type { Task, Sprint } from '../types';

let audioContext: AudioContext | null = null;
const CHANNEL_ID = 'chronotask_alarms';

function getAudioContext(): AudioContext {
  if (!audioContext) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioContext = new AudioCtx();
  }
  return audioContext;
}

export async function initNotificationEngine(): Promise<boolean> {
  if (Capacitor.isNativePlatform()) {
    try {
      const perm = await LocalNotifications.requestPermissions();

      await LocalNotifications.createChannel({
        id: CHANNEL_ID,
        name: 'ChronoTask Alarms & Morning Briefing',
        description: 'Daily 7:00 AM pending task summaries and deadline alerts',
        importance: 5,
        visibility: 1,
        vibration: true,
        lights: true,
        lightColor: '#6392F2'
      });

      return perm.display === 'granted';
    } catch (err) {
      console.warn('Native notification init error:', err);
      return false;
    }
  } else if ('Notification' in window) {
    try {
      if (Notification.permission === 'default') {
        const result = await Notification.requestPermission();
        return result === 'granted';
      }
      return Notification.permission === 'granted';
    } catch (err) {
      console.warn('Web notification init error:', err);
      return false;
    }
  }
  return false;
}

export function playChime(type: 'success' | 'penalty' | 'tick' | 'alarm'): void {
  try {
    const ctx = getAudioContext();
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;

    if (type === 'success') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.09);
      osc.frequency.setValueAtTime(783.99, now + 0.18);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.start(now);
      osc.stop(now + 0.55);
    } else if (type === 'penalty' || type === 'alarm') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.setValueAtTime(220, now + 0.14);
      osc.frequency.setValueAtTime(160, now + 0.28);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.start(now);
      osc.stop(now + 0.5);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(760, now);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
      osc.start(now);
      osc.stop(now + 0.04);
    }
  } catch {
    // Web Audio requires initial user gesture
  }
}

export async function triggerHaptic(type: 'success' | 'penalty' | 'tap'): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      if (type === 'success') {
        await Haptics.notification({ type: NotificationType.Success });
      } else if (type === 'penalty') {
        await Haptics.notification({ type: NotificationType.Error });
      } else {
        await Haptics.impact({ style: ImpactStyle.Light });
      }
    } catch {
      // Ignore
    }
  } else if ('vibrate' in navigator) {
    if (type === 'success') navigator.vibrate([50, 40, 80]);
    else if (type === 'penalty') navigator.vibrate([160, 80, 220]);
    else navigator.vibrate(20);
  }
}

export async function scheduleTaskDeadlineAlarm(task: Task): Promise<void> {
  const deadlineDate = new Date(task.deadline);
  const now = new Date();
  const diffMs = deadlineDate.getTime() - now.getTime();

  if (diffMs <= 0) return;

  const notifId =
    Math.abs(task.id.split('').reduce((acc, char) => (acc << 5) - acc + char.charCodeAt(0), 0)) %
    100000;

  if (Capacitor.isNativePlatform()) {
    try {
      await LocalNotifications.schedule({
        notifications: [
          {
            title: `Task timer ended: ${task.title}`,
            body: 'Submit what you completed or a 20 point deduction applies.',
            id: notifId,
            schedule: { at: deadlineDate },
            channelId: CHANNEL_ID,
            sound: 'beep.wav',
            actionTypeId: '',
            extra: { taskId: task.id }
          }
        ]
      });
    } catch (err) {
      console.warn('Native task notification schedule error:', err);
    }
  } else if ('Notification' in window && Notification.permission === 'granted') {
    setTimeout(() => {
      new Notification(`Task timer ended: ${task.title}`, {
        body: 'Submit what you completed or a 20 point deduction applies.'
      });
      playChime('alarm');
    }, Math.min(diffMs, 2147483647));
  }
}

export async function cancelTaskDeadlineAlarm(taskId: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      const notifId =
        Math.abs(taskId.split('').reduce((acc, char) => (acc << 5) - acc + char.charCodeAt(0), 0)) %
        100000;
      await LocalNotifications.cancel({ notifications: [{ id: notifId }] });
    } catch (err) {
      console.warn('Cancel task notification error:', err);
    }
  }
}

export async function scheduleSprintDeadlineAlarm(sprint: Sprint): Promise<void> {
  const endDate = new Date(sprint.endDate);
  const now = new Date();
  const diffMs = endDate.getTime() - now.getTime();

  if (diffMs <= 0) return;

  const notifId = 888000 + sprint.durationDays;

  if (Capacitor.isNativePlatform()) {
    try {
      await LocalNotifications.schedule({
        notifications: [
          {
            title: `${sprint.durationDays}-day sprint completed`,
            body: 'Your timer has ended. Submit your report on how many tasks were completed.',
            id: notifId,
            schedule: { at: endDate },
            channelId: CHANNEL_ID,
            sound: 'beep.wav',
            actionTypeId: '',
            extra: { sprintId: sprint.id }
          }
        ]
      });
    } catch (err) {
      console.warn('Native sprint notification schedule error:', err);
    }
  } else if ('Notification' in window && Notification.permission === 'granted') {
    setTimeout(() => {
      new Notification(`${sprint.durationDays}-day sprint completed`, {
        body: 'Your timer has ended. Submit your report on how many tasks were completed.'
      });
      playChime('alarm');
    }, Math.min(diffMs, 2147483647));
  }
}

export async function cancelSprintDeadlineAlarm(sprint: Sprint): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      const notifId = 888000 + sprint.durationDays;
      await LocalNotifications.cancel({ notifications: [{ id: notifId }] });
    } catch (err) {
      console.warn('Cancel sprint notification error:', err);
    }
  }
}

export function formatPendingSummaryForWeb(tasks: Task[], score: number): { title: string; body: string } {
  const now = Date.now();
  const active = tasks
    .filter(t => t.status === 'active')
    .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());

  if (active.length === 0) {
    return {
      title: 'Morning briefing: No pending tasks',
      body: `All tasks cleared. Score: ${score} pts.`
    };
  }

  const lines = active.slice(0, 4).map(t => {
    const diff = new Date(t.deadline).getTime() - now;
    let timeText = '';
    if (diff <= 0) {
      const mins = Math.max(1, Math.floor(Math.abs(diff) / 60000));
      timeText = `Overdue ${mins}m`;
    } else {
      const totalMins = Math.max(1, Math.floor(diff / 60000));
      const days = Math.floor(totalMins / (60 * 24));
      const hrs = Math.floor((totalMins % (60 * 24)) / 60);
      const mins = totalMins % 60;
      timeText = days > 0 ? `${days}d ${hrs}h left` : hrs > 0 ? `${hrs}h ${mins}m left` : `${mins}m left`;
    }
    return `${t.title} (${timeText})`;
  });

  return {
    title: `Morning briefing: ${active.length} pending ${active.length === 1 ? 'task' : 'tasks'}`,
    body: lines.join(' · ')
  };
}
