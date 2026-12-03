import React, { useState } from 'react';
import { useTasks } from '../context/TaskContext';
import { X, Check, Link2 } from 'lucide-react';

export const EndTaskModal: React.FC = () => {
  const { taskToEnd, setTaskToEnd, completeTaskWithSubmission } = useTasks();
  const [deliverableSummary, setDeliverableSummary] = useState('');
  const [outputUrl, setOutputUrl] = useState('');
  const [reflectionNotes, setReflectionNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!taskToEnd) return null;

  const isOnTime = new Date(taskToEnd.deadline).getTime() > Date.now();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deliverableSummary.trim()) return;

    setIsSubmitting(true);
    await completeTaskWithSubmission(taskToEnd.id, {
      deliverableSummary,
      outputUrl,
      reflectionNotes
    });

    setDeliverableSummary('');
    setOutputUrl('');
    setReflectionNotes('');
    setIsSubmitting(false);
  };

  return (
    <div className="modal-backdrop" onClick={() => setTaskToEnd(null)}>
      <div className="bottom-sheet" onClick={e => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '16px'
          }}
        >
          <h2 style={{ fontSize: 'var(--text-md)', fontWeight: 500 }}>End task</h2>
          <button
            onClick={() => setTaskToEnd(null)}
            className="btn-icon"
            aria-label="Close"
          >
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        {/* Task Target */}
        <div
          style={{
            padding: '12px 16px',
            backgroundColor: 'var(--bg-raised)',
            borderRadius: '12px',
            border: '1px solid var(--border-hairline)',
            marginBottom: '16px'
          }}
        >
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Task</div>
          <div style={{ fontSize: 'var(--text-base)', fontWeight: 500, marginTop: '4px' }}>
            {taskToEnd.title}
          </div>
          {taskToEnd.notes && (
            <div
              style={{
                fontSize: 'var(--text-xs)',
                color: 'var(--text-secondary)',
                marginTop: '4px',
                whiteSpace: 'pre-wrap'
              }}
            >
              {taskToEnd.notes}
            </div>
          )}
        </div>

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
              What did you complete
            </label>
            <input
              type="text"
              required
              autoFocus
              placeholder="Summarize what you built or finished"
              value={deliverableSummary}
              onChange={e => setDeliverableSummary(e.target.value)}
            />
          </div>

          <div>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: 'var(--text-xs)',
                color: 'var(--text-secondary)',
                marginBottom: '8px'
              }}
            >
              <Link2 size={14} strokeWidth={1.5} />
              <span>Link (optional)</span>
            </label>
            <input
              type="url"
              placeholder="https://"
              value={outputUrl}
              onChange={e => setOutputUrl(e.target.value)}
            />
          </div>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: 'var(--text-xs)',
                color: 'var(--text-secondary)',
                marginBottom: '8px'
              }}
            >
              Notes (optional)
            </label>
            <textarea
              rows={2}
              placeholder="Any notes for your record"
              value={reflectionNotes}
              onChange={e => setReflectionNotes(e.target.value)}
            />
          </div>

          <div
            style={{
              padding: '10px 12px',
              borderRadius: '8px',
              backgroundColor: isOnTime ? 'var(--positive-soft)' : 'var(--bg-raised)',
              color: isOnTime ? 'var(--positive)' : 'var(--text-secondary)',
              fontSize: 'var(--text-xs)'
            }}
          >
            {isOnTime
              ? 'Submitted before deadline: +10 pts will be added to your score.'
              : 'Deadline passed: submission will be logged to your history.'}
          </div>

          <button type="submit" disabled={isSubmitting} className="btn-primary">
            <Check size={16} strokeWidth={1.5} />
            <span>{isOnTime ? 'Submit and claim +10 pts' : 'Submit completion'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
