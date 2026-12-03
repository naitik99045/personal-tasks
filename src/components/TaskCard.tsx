import React, { useState, useEffect } from 'react';
import type { Task } from '../types';
import { useTasks } from '../context/TaskContext';
import {
  Clock,
  Check,
  FileText,
  Trash2,
  ChevronDown,
  ChevronUp,
  ExternalLink
} from 'lucide-react';

interface TaskCardProps {
  task: Task;
}

function getSafeExternalUrl(raw?: string): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export const TaskCard: React.FC<TaskCardProps> = ({ task }) => {
  const { setTaskToEnd, deleteTask, updateNotes } = useTasks();
  const [timeRemaining, setTimeRemaining] = useState<string>('');
  const [isOverdue, setIsOverdue] = useState<boolean>(false);
  const [isUrgent, setIsUrgent] = useState<boolean>(false);
  const [isNotesExpanded, setIsNotesExpanded] = useState<boolean>(false);
  const [isDeliverableExpanded, setIsDeliverableExpanded] = useState<boolean>(false);
  const [editingNotes, setEditingNotes] = useState<boolean>(false);
  const [noteContent, setNoteContent] = useState<string>(task.notes);

  useEffect(() => {
    setNoteContent(task.notes);
  }, [task.notes]);

  useEffect(() => {
    const updateCountdown = () => {
      const now = Date.now();
      const deadline = new Date(task.deadline).getTime();
      const diff = deadline - now;

      if (diff <= 0) {
        setIsOverdue(true);
        setIsUrgent(false);
        const overdueMinutes = Math.max(1, Math.floor(Math.abs(diff) / 60000));
        setTimeRemaining(`Overdue ${overdueMinutes}m`);
      } else {
        setIsOverdue(false);
        setIsUrgent(diff <= 15 * 60 * 1000);
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);

        if (days > 0) {
          setTimeRemaining(`${days}d ${hours}h ${minutes}m`);
        } else if (hours > 0) {
          setTimeRemaining(`${hours}h ${minutes}m ${seconds}s`);
        } else {
          setTimeRemaining(`${minutes}m ${seconds}s`);
        }
      }
    };

    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);
    return () => clearInterval(timer);
  }, [task.deadline]);

  const handleSaveNotes = async () => {
    await updateNotes(task.id, noteContent);
    setEditingNotes(false);
  };

  const dotColor =
    task.status === 'completed'
      ? 'var(--positive)'
      : task.status === 'missed' || isOverdue
      ? 'var(--negative)'
      : isUrgent
      ? 'var(--warning)'
      : 'var(--accent)';

  const priorityLabel =
    task.priority === 'high' ? 'High' : task.priority === 'medium' ? 'Medium' : 'Low';

  return (
    <article
      className="card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}
    >
      {/* Header Row */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', flex: 1, minWidth: 0 }}>
          {/* Signature quiet status dot */}
          <span
            style={{
              width: '6px',
              height: '6px',
              borderRadius: '999px',
              backgroundColor: dotColor,
              marginTop: '7px',
              flexShrink: 0
            }}
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontSize: 'var(--text-base)',
                fontWeight: 500,
                color: task.status === 'completed' ? 'var(--text-muted)' : 'var(--text-primary)',
                textDecoration: task.status === 'completed' ? 'line-through' : 'none',
                wordBreak: 'break-word'
              }}
            >
              {task.title}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginTop: '4px',
                fontSize: 'var(--text-xs)',
                color: 'var(--text-muted)'
              }}
            >
              <span>{priorityLabel}</span>
              {task.status === 'completed' && (
                <span style={{ color: 'var(--positive)' }}>
                  {task.rewardApplied ? '+10 pts' : 'Completed'}
                </span>
              )}
              {task.status === 'missed' && (
                <span style={{ color: 'var(--negative)' }}>-20 pts</span>
              )}
            </div>
          </div>
        </div>

        <button
          onClick={() => deleteTask(task.id)}
          style={{
            width: '28px',
            height: '28px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-muted)',
            borderRadius: '6px',
            flexShrink: 0
          }}
          title="Delete task"
          aria-label="Delete task"
        >
          <Trash2 size={16} strokeWidth={1.5} />
        </button>
      </div>

      {/* Timer & Action Row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 12px',
          borderRadius: '8px',
          backgroundColor: 'var(--bg-raised)',
          border: '1px solid var(--border-hairline)',
          gap: '12px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Clock size={16} strokeWidth={1.5} color="var(--text-secondary)" />
          <span
            className="mono"
            style={{
              fontSize: 'var(--text-xs)',
              color:
                task.status === 'completed'
                  ? 'var(--text-muted)'
                  : isOverdue
                  ? 'var(--negative)'
                  : isUrgent
                  ? 'var(--warning)'
                  : 'var(--text-primary)'
            }}
          >
            {task.status === 'completed'
              ? 'Finished'
              : task.status === 'missed'
              ? 'Missed'
              : timeRemaining}
          </span>
        </div>

        {task.status === 'active' && (
          <button
            onClick={() => setTaskToEnd(task)}
            style={{
              height: '32px',
              padding: '0 12px',
              borderRadius: '6px',
              backgroundColor: 'var(--text-primary)',
              color: 'var(--bg-page)',
              fontSize: 'var(--text-xs)',
              fontWeight: 500,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Check size={14} strokeWidth={1.5} />
            <span>End task</span>
          </button>
        )}
      </div>

      {/* Proof of Work Deliverable (when submitted) */}
      {task.submission && (
        <div
          style={{
            padding: '12px',
            backgroundColor: 'var(--bg-recessed)',
            borderRadius: '8px',
            border: '1px solid var(--border-hairline)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--positive)', fontWeight: 500 }}>
              Submitted work
            </span>
            {(task.submission.outputUrl || task.submission.reflectionNotes) && (
              <button
                onClick={() => setIsDeliverableExpanded(!isDeliverableExpanded)}
                style={{ color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center' }}
                aria-label="Toggle deliverable details"
              >
                {isDeliverableExpanded ? (
                  <ChevronUp size={16} strokeWidth={1.5} />
                ) : (
                  <ChevronDown size={16} strokeWidth={1.5} />
                )}
              </button>
            )}
          </div>

          <div
            style={{
              fontSize: 'var(--text-sm)',
              color: 'var(--text-primary)',
              marginTop: '4px',
              wordBreak: 'break-word'
            }}
          >
            {task.submission.deliverableSummary}
          </div>

          {isDeliverableExpanded && (
            <div
              style={{
                marginTop: '8px',
                paddingTop: '8px',
                borderTop: '1px solid var(--border-hairline)',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px'
              }}
            >
              {(() => {
                const safeUrl = getSafeExternalUrl(task.submission.outputUrl);
                if (!safeUrl) return null;
                return (
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      color: 'var(--accent)',
                      fontSize: 'var(--text-xs)',
                      textDecoration: 'none'
                    }}
                  >
                    <span>Open link</span>
                    <ExternalLink size={12} strokeWidth={1.5} />
                  </a>
                );
              })()}
              {task.submission.reflectionNotes && (
                <div
                  style={{
                    fontSize: 'var(--text-xs)',
                    color: 'var(--text-secondary)',
                    whiteSpace: 'pre-wrap'
                  }}
                >
                  {task.submission.reflectionNotes}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Notes Accordion */}
      <div>
        <button
          onClick={() => setIsNotesExpanded(!isNotesExpanded)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            color: 'var(--text-secondary)',
            fontSize: 'var(--text-xs)',
            height: '28px'
          }}
        >
          <FileText size={16} strokeWidth={1.5} color="var(--text-muted)" />
          <span>{task.notes ? 'Notes' : 'Add notes'}</span>
          {isNotesExpanded ? (
            <ChevronUp size={14} strokeWidth={1.5} />
          ) : (
            <ChevronDown size={14} strokeWidth={1.5} />
          )}
        </button>

        {isNotesExpanded && (
          <div
            style={{
              marginTop: '8px',
              padding: '12px',
              backgroundColor: 'var(--bg-raised)',
              borderRadius: '8px',
              border: '1px solid var(--border-hairline)'
            }}
          >
            {editingNotes ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <textarea
                  value={noteContent}
                  onChange={e => setNoteContent(e.target.value)}
                  placeholder="Notes, checklist, or links"
                  style={{ minHeight: '80px', backgroundColor: 'var(--bg-card)' }}
                />
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                  <button
                    onClick={() => {
                      setNoteContent(task.notes);
                      setEditingNotes(false);
                    }}
                    className="btn-quiet"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveNotes}
                    className="btn-primary"
                    style={{ height: '36px', padding: '0 12px', fontSize: 'var(--text-xs)' }}
                  >
                    Save
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div
                  style={{
                    fontSize: 'var(--text-xs)',
                    color: task.notes ? 'var(--text-secondary)' : 'var(--text-muted)',
                    whiteSpace: 'pre-wrap'
                  }}
                >
                  {task.notes || 'No notes written.'}
                </div>
                <div>
                  <button
                    onClick={() => setEditingNotes(true)}
                    style={{
                      color: 'var(--accent)',
                      fontSize: 'var(--text-xs)',
                      fontWeight: 500
                    }}
                  >
                    Edit notes
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
};
