import React, { useState } from 'react';
import { useTasks } from '../context/TaskContext';
import { getScoreTier } from '../types';
import { pinHomeWidget } from '../services/widgetBridge';
import { LayoutGrid, X, Plus, Check } from 'lucide-react';

interface WidgetsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const WidgetsModal: React.FC<WidgetsModalProps> = ({ isOpen, onClose }) => {
  const { profile, tasks, activeSprint } = useTasks();
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const tierInfo = getScoreTier(profile.score);
  const pendingTasks = tasks
    .filter(t => t.status === 'active')
    .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
    .slice(0, 3);

  const handlePin = async (type: 'score' | 'tasks') => {
    const res = await pinHomeWidget(type);
    if (res.requested) {
      setStatusMessage('Prompt sent to Android launcher. Confirm to add widget.');
    } else {
      setStatusMessage(
        'Long-press your Android home screen, tap Widgets, and choose ChronoTask.'
      );
    }
    setTimeout(() => setStatusMessage(null), 5000);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="bottom-sheet" onClick={e => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '16px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <LayoutGrid size={18} strokeWidth={1.5} color="var(--text-secondary)" />
            <h2 style={{ fontSize: 'var(--text-md)', fontWeight: 500 }}>Android home widgets</h2>
          </div>
          <button onClick={onClose} className="btn-icon" aria-label="Close">
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', marginBottom: '16px' }}>
          Track your score and pending timers directly on your home screen without opening the app.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Widget 1: Score Glance (2x1) */}
          <div
            style={{
              padding: '16px',
              backgroundColor: 'var(--bg-raised)',
              borderRadius: '12px',
              border: '1px solid var(--border-hairline)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 'var(--text-sm)', fontWeight: 500 }}>
                  Score glance (2x1)
                </div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                  Live score, tier, and pending count
                </div>
              </div>
              <button
                type="button"
                onClick={() => handlePin('score')}
                className="btn-quiet"
              >
                <Plus size={14} strokeWidth={1.5} />
                <span>Pin widget</span>
              </button>
            </div>

            {/* Live Preview */}
            <div
              style={{
                padding: '12px 16px',
                backgroundColor: 'var(--bg-page)',
                borderRadius: '12px',
                border: '1px solid var(--border-hairline)',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>ChronoTask</span>
                <span className="tag tag-accent" style={{ fontSize: '11px', padding: '2px 8px' }}>
                  {tierInfo.label}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                <span className="tabular" style={{ fontSize: '24px', fontWeight: 500 }}>
                  {profile.score}
                </span>
                <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  pts
                </span>
              </div>
              <div className="tabular" style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                {pendingTasks.length} pending · {profile.tasksCompleted} done · {profile.tasksMissed} missed
              </div>
            </div>
          </div>

          {/* Widget 2: Tasks & Timers Desk (4x2) */}
          <div
            style={{
              padding: '16px',
              backgroundColor: 'var(--bg-raised)',
              borderRadius: '12px',
              border: '1px solid var(--border-hairline)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 'var(--text-sm)', fontWeight: 500 }}>
                  Tasks & timers desk (4x2)
                </div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                  Top pending tasks, live countdowns, quick add
                </div>
              </div>
              <button
                type="button"
                onClick={() => handlePin('tasks')}
                className="btn-quiet"
              >
                <Plus size={14} strokeWidth={1.5} />
                <span>Pin widget</span>
              </button>
            </div>

            {/* Live Preview */}
            <div
              style={{
                padding: '12px 16px',
                backgroundColor: 'var(--bg-page)',
                borderRadius: '12px',
                border: '1px solid var(--border-hairline)',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>ChronoTask</div>
                  <div style={{ fontSize: '12px', fontWeight: 500 }}>
                    {activeSprint ? `${activeSprint.durationDays}d sprint` : 'Daily tasks'}
                  </div>
                </div>
                <span className="tag mono" style={{ fontSize: '11px' }}>
                  {profile.score} pts
                </span>
              </div>

              {pendingTasks.length === 0 ? (
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', padding: '8px 0' }}>
                  No pending tasks
                </div>
              ) : (
                pendingTasks.map(t => (
                  <div
                    key={t.id}
                    style={{
                      padding: '8px 10px',
                      backgroundColor: 'var(--bg-card)',
                      borderRadius: '8px',
                      border: '1px solid var(--border-hairline)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      fontSize: '12px'
                    }}
                  >
                    <span
                      style={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {t.title}
                    </span>
                    <span className="mono" style={{ fontSize: '11px', color: 'var(--text-secondary)', flexShrink: 0 }}>
                      {Math.max(1, Math.round((new Date(t.deadline).getTime() - Date.now()) / 60000))}m
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {statusMessage && (
            <div
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent)',
                fontSize: 'var(--text-xs)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <Check size={14} strokeWidth={1.5} />
              <span>{statusMessage}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
