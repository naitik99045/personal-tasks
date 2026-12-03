import React, { useState } from 'react';
import { useTasks } from '../context/TaskContext';
import { Bell, Clock, X, Check } from 'lucide-react';
import { formatPendingSummaryForWeb } from '../services/notifications';

interface MorningBriefingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MorningBriefingModal: React.FC<MorningBriefingModalProps> = ({ isOpen, onClose }) => {
  const { tasks, profile, morningBriefing, updateMorningBriefing, sendMorningBriefingPreview } =
    useTasks();
  const [previewMsg, setPreviewMsg] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  if (!isOpen) return null;

  const summary = formatPendingSummaryForWeb(tasks, profile.score);
  const pendingCount = tasks.filter(t => t.status === 'active').length;

  const timeString = `${String(morningBriefing.hour).padStart(2, '0')}:${String(
    morningBriefing.minute
  ).padStart(2, '0')}`;

  const handleToggle = async () => {
    await updateMorningBriefing({
      ...morningBriefing,
      enabled: !morningBriefing.enabled
    });
  };

  const handleTimeChange = async (value: string) => {
    const [hStr, mStr] = value.split(':');
    const hour = Number(hStr);
    const minute = Number(mStr);
    if (!Number.isNaN(hour) && !Number.isNaN(minute)) {
      await updateMorningBriefing({
        ...morningBriefing,
        hour,
        minute
      });
    }
  };

  const handlePreview = async () => {
    setIsSending(true);
    const res = await sendMorningBriefingPreview();
    setPreviewMsg(
      res.ok
        ? 'Notification sent to your device bar.'
        : 'Enable notifications in device settings to receive alerts.'
    );
    setIsSending(false);
    setTimeout(() => setPreviewMsg(null), 4000);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="bottom-sheet" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '20px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Bell size={18} strokeWidth={1.5} color="var(--text-secondary)" />
            <h2 style={{ fontSize: 'var(--text-md)', fontWeight: 500 }}>Daily morning briefing</h2>
          </div>
          <button onClick={onClose} className="btn-icon" aria-label="Close">
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Enable Toggle Row */}
          <div
            style={{
              padding: '16px',
              backgroundColor: 'var(--bg-raised)',
              borderRadius: '12px',
              border: '1px solid var(--border-hairline)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px'
            }}
          >
            <div>
              <div style={{ fontSize: 'var(--text-base)', fontWeight: 500 }}>
                Daily 7:00 AM summary
              </div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: '4px' }}>
                Lists all pending tasks and their remaining time each morning.
              </div>
            </div>

            <button
              type="button"
              onClick={handleToggle}
              style={{
                minWidth: '64px',
                height: '32px',
                borderRadius: '8px',
                backgroundColor: morningBriefing.enabled ? 'var(--accent)' : 'var(--bg-card)',
                color: morningBriefing.enabled ? '#ffffff' : 'var(--text-muted)',
                border: '1px solid var(--border-hairline)',
                fontSize: 'var(--text-xs)',
                fontWeight: 500
              }}
            >
              {morningBriefing.enabled ? 'On' : 'Off'}
            </button>
          </div>

          {/* Briefing Time Selector */}
          <div
            style={{
              padding: '16px',
              backgroundColor: 'var(--bg-raised)',
              borderRadius: '12px',
              border: '1px solid var(--border-hairline)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Clock size={16} strokeWidth={1.5} color="var(--text-secondary)" />
              <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)' }}>
                Briefing time
              </span>
            </div>

            <input
              type="time"
              value={timeString}
              onChange={e => handleTimeChange(e.target.value)}
              disabled={!morningBriefing.enabled}
              style={{
                width: '128px',
                padding: '8px 12px',
                fontSize: 'var(--text-sm)',
                fontFamily: 'var(--font-mono)',
                colorScheme: 'dark'
              }}
            />
          </div>

          {/* Live Notification Preview */}
          <div
            style={{
              padding: '16px',
              backgroundColor: 'var(--bg-recessed)',
              borderRadius: '12px',
              border: '1px solid var(--border-hairline)'
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '8px'
              }}
            >
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                Notification preview
              </span>
              <span className="mono" style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                {pendingCount} pending
              </span>
            </div>
            <div style={{ fontSize: 'var(--text-sm)', fontWeight: 500, color: 'var(--text-primary)' }}>
              {summary.title}
            </div>
            <div
              style={{
                fontSize: 'var(--text-xs)',
                color: 'var(--text-secondary)',
                marginTop: '4px',
                lineHeight: 1.5
              }}
            >
              {summary.body}
            </div>
          </div>

          {previewMsg && (
            <div
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                backgroundColor: 'var(--positive-soft)',
                color: 'var(--positive)',
                fontSize: 'var(--text-xs)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <Check size={14} strokeWidth={1.5} />
              <span>{previewMsg}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handlePreview}
            disabled={isSending}
            className="btn-primary"
            style={{ width: '100%' }}
          >
            Send briefing preview now
          </button>
        </div>
      </div>
    </div>
  );
};
