import React, { useState } from 'react';
import { useTasks } from '../context/TaskContext';
import { X, FileText } from 'lucide-react';

interface SprintReportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SprintReportModal: React.FC<SprintReportModalProps> = ({ isOpen, onClose }) => {
  const { activeSprint, profile, submitSprintReport } = useTasks();
  const [userNotes, setUserNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !activeSprint) return null;

  const tasksDone = Math.max(0, profile.tasksCompleted - activeSprint.startCompletedCount);
  const tasksMissed = Math.max(0, profile.tasksMissed - activeSprint.startMissedCount);
  const totalTasks = tasksDone + tasksMissed;
  const completionRate =
    totalTasks > 0 ? Math.round((tasksDone / totalTasks) * 100) : tasksDone > 0 ? 100 : 0;
  const netScoreDelta = profile.score - activeSprint.startScore;
  const isMastery = completionRate >= 80 && tasksDone > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    await submitSprintReport(userNotes);
    setUserNotes('');
    setIsSubmitting(false);
    onClose();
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
            <FileText size={18} strokeWidth={1.5} color="var(--text-secondary)" />
            <div>
              <h2 style={{ fontSize: 'var(--text-md)', fontWeight: 500 }}>Sprint report</h2>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                {activeSprint.name} · {activeSprint.durationDays} days
              </div>
            </div>
          </div>
          <button onClick={onClose} className="btn-icon" aria-label="Close">
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        {/* Summary Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '8px',
            marginBottom: '16px'
          }}
        >
          <div
            style={{
              padding: '12px',
              backgroundColor: 'var(--bg-raised)',
              borderRadius: '10px',
              border: '1px solid var(--border-hairline)'
            }}
          >
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Done</div>
            <div className="tabular" style={{ fontSize: '22px', fontWeight: 500, marginTop: '4px' }}>
              {tasksDone}
            </div>
          </div>

          <div
            style={{
              padding: '12px',
              backgroundColor: 'var(--bg-raised)',
              borderRadius: '10px',
              border: '1px solid var(--border-hairline)'
            }}
          >
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Missed</div>
            <div className="tabular" style={{ fontSize: '22px', fontWeight: 500, marginTop: '4px' }}>
              {tasksMissed}
            </div>
          </div>

          <div
            style={{
              padding: '12px',
              backgroundColor: 'var(--bg-raised)',
              borderRadius: '10px',
              border: '1px solid var(--border-hairline)'
            }}
          >
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Completion</div>
            <div className="tabular" style={{ fontSize: '22px', fontWeight: 500, marginTop: '4px' }}>
              {completionRate}%
            </div>
          </div>

          <div
            style={{
              padding: '12px',
              backgroundColor: 'var(--bg-raised)',
              borderRadius: '10px',
              border: '1px solid var(--border-hairline)'
            }}
          >
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Score change</div>
            <div
              className="tabular"
              style={{
                fontSize: '22px',
                fontWeight: 500,
                marginTop: '4px',
                color: netScoreDelta >= 0 ? 'var(--positive)' : 'var(--negative)'
              }}
            >
              {netScoreDelta >= 0 ? `+${netScoreDelta}` : netScoreDelta}
            </div>
          </div>
        </div>

        {isMastery && (
          <div
            style={{
              padding: '12px',
              borderRadius: '8px',
              backgroundColor: 'var(--positive-soft)',
              color: 'var(--positive)',
              fontSize: 'var(--text-xs)',
              marginBottom: '16px'
            }}
          >
            Completion rate reached {completionRate}%. Submitting this report awards +50 bonus pts.
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label
              style={{
                display: 'block',
                fontSize: 'var(--text-xs)',
                color: 'var(--text-secondary)',
                marginBottom: '8px'
              }}
            >
              Summary of completed work
            </label>
            <textarea
              required
              rows={3}
              placeholder="Write what you finished during this sprint"
              value={userNotes}
              onChange={e => setUserNotes(e.target.value)}
            />
          </div>

          <button type="submit" disabled={isSubmitting} className="btn-primary">
            Submit sprint report
          </button>
        </form>
      </div>
    </div>
  );
};
