import React, { useState, useEffect } from 'react';
import { useTasks } from '../context/TaskContext';
import { Calendar, X, ArrowRight } from 'lucide-react';

interface SprintBannerProps {
  onOpenStartModal: () => void;
  onOpenReportModal: () => void;
}

export const SprintBanner: React.FC<SprintBannerProps> = ({
  onOpenStartModal,
  onOpenReportModal
}) => {
  const { activeSprint, cancelSprint } = useTasks();
  const [countdownText, setCountdownText] = useState('');
  const [progressPercent, setProgressPercent] = useState(0);
  const [isEnded, setIsEnded] = useState(false);

  useEffect(() => {
    if (!activeSprint) return;

    const updateTimer = () => {
      const now = Date.now();
      const start = new Date(activeSprint.startDate).getTime();
      const end = new Date(activeSprint.endDate).getTime();
      const total = Math.max(1, end - start);
      const remaining = end - now;

      if (remaining <= 0) {
        setIsEnded(true);
        setCountdownText('Timer ended');
        setProgressPercent(100);
      } else {
        setIsEnded(false);
        const elapsed = Math.min(total, Math.max(0, now - start));
        setProgressPercent(Math.min(100, Math.round((elapsed / total) * 100)));

        const days = Math.floor(remaining / (1000 * 60 * 60 * 24));
        const hours = Math.floor((remaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((remaining % (1000 * 60)) / 1000);

        setCountdownText(`${days}d ${hours}h ${minutes}m ${seconds}s`);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [activeSprint]);

  if (!activeSprint) {
    return (
      <div
        className="card"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              backgroundColor: 'var(--bg-raised)',
              border: '1px solid var(--border-hairline)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-secondary)',
              flexShrink: 0
            }}
          >
            <Calendar size={16} strokeWidth={1.5} />
          </div>
          <div>
            <div style={{ fontSize: 'var(--text-sm)', fontWeight: 500 }}>Multi-day sprint</div>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
              Set a 3, 4, or 5 day commitment timer
            </div>
          </div>
        </div>

        <button onClick={onOpenStartModal} className="btn-quiet" style={{ flexShrink: 0 }}>
          <span>Start</span>
          <ArrowRight size={14} strokeWidth={1.5} />
        </button>
      </div>
    );
  }

  return (
    <div
      className="card"
      style={{
        borderColor: isEnded ? 'rgba(229, 72, 77, 0.28)' : 'var(--border-hairline)',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
          <span className={`tag ${isEnded ? 'tag-negative' : ''}`}>
            {activeSprint.durationDays} days
          </span>
          <span
            style={{
              fontSize: 'var(--text-sm)',
              fontWeight: 500,
              color: 'var(--text-primary)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            {activeSprint.name}
          </span>
        </div>

        <button
          onClick={cancelSprint}
          style={{
            width: '28px',
            height: '28px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-muted)',
            borderRadius: '6px'
          }}
          title="End sprint early"
          aria-label="Cancel sprint"
        >
          <X size={16} strokeWidth={1.5} />
        </button>
      </div>

      {/* Countdown & Progress */}
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <span
          className="mono"
          style={{
            fontSize: 'var(--text-md)',
            fontWeight: 500,
            color: isEnded ? 'var(--negative)' : 'var(--text-primary)'
          }}
        >
          {countdownText}
        </span>
        <span className="mono" style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
          {progressPercent}% elapsed
        </span>
      </div>

      <div
        style={{
          width: '100%',
          height: '4px',
          backgroundColor: 'var(--bg-recessed)',
          borderRadius: '4px',
          overflow: 'hidden'
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${progressPercent}%`,
            backgroundColor: isEnded ? 'var(--negative)' : 'var(--accent)',
            transition: 'transform 300ms var(--ease)'
          }}
        />
      </div>

      {/* Footer Action */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 'var(--text-xs)'
        }}
      >
        <span style={{ color: isEnded ? 'var(--negative)' : 'var(--text-muted)' }}>
          {isEnded ? 'Timer ended. Submit your report' : 'Report prompt triggers at 0'}
        </span>
        <button
          onClick={onOpenReportModal}
          style={{
            color: isEnded ? 'var(--text-primary)' : 'var(--accent)',
            fontSize: 'var(--text-xs)',
            fontWeight: 500
          }}
        >
          {isEnded ? 'Submit report' : 'View progress'}
        </button>
      </div>
    </div>
  );
};
