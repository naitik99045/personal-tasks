export type TaskPriority = 'low' | 'medium' | 'high';

export type TaskStatus = 'active' | 'completed' | 'missed';

export interface TaskSubmission {
  deliverableSummary: string;
  outputUrl?: string;
  reflectionNotes?: string;
  completedAt: string;
}

export interface Task {
  id: string;
  title: string;
  notes: string;
  priority: TaskPriority;
  deadline: string; // ISO String
  createdAt: string; // ISO String
  status: TaskStatus;
  penaltyApplied: boolean;
  rewardApplied: boolean;
  completedAt?: string;
  submission?: TaskSubmission;
}

export interface ScoreLog {
  id: string;
  delta: number; // +10, -20, or +50
  reason: string;
  taskId: string;
  taskTitle: string;
  scoreAfter: number;
  timestamp: string;
}

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string;
  photoURL?: string | null;
  isAnonymous: boolean;
  score: number;
  tasksCompleted: number;
  tasksMissed: number;
  createdAt: string;
  updatedAt?: string;
}

export type ScoreTier = 'Master' | 'Punctual' | 'At Risk' | 'Critical';

export function getScoreTier(score: number): {
  tier: ScoreTier;
  label: string;
  tone: 'positive' | 'accent' | 'warning' | 'negative';
} {
  if (score >= 150) {
    return { tier: 'Master', label: 'Master', tone: 'positive' };
  }
  if (score >= 100) {
    return { tier: 'Punctual', label: 'Punctual', tone: 'accent' };
  }
  if (score >= 50) {
    return { tier: 'At Risk', label: 'At risk', tone: 'warning' };
  }
  return { tier: 'Critical', label: 'Critical', tone: 'negative' };
}

export interface Sprint {
  id: string;
  name: string;
  durationDays: number;
  startDate: string; // ISO
  endDate: string; // ISO
  status: 'active' | 'ended' | 'reported';
  startCompletedCount: number;
  startMissedCount: number;
  startScore: number;
}

export interface SprintReport {
  id: string;
  sprintId: string;
  sprintName: string;
  durationDays: number;
  startDate: string;
  endDate: string;
  submittedAt: string;
  tasksDoneCount: number;
  tasksMissedCount: number;
  completionRate: number;
  netScoreChange: number;
  userNotes: string;
  bonusAwarded: number;
}

export interface MorningBriefingConfig {
  enabled: boolean;
  hour: number;
  minute: number;
}
