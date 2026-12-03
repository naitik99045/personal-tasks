import React, { useState } from 'react';
import { useTasks } from '../context/TaskContext';
import { X, Calendar } from 'lucide-react';

interface StartSprintModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const StartSprintModal: React.FC<StartSprintModalProps> = ({ isOpen, onClose }) => {
  const { startSprint } = useTasks();
  const [selectedDays, setSelectedDays] = useState<number>(3);
  const [sprintName, setSprintName] = useState<string>('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = sprintName.trim() || `${selectedDays}-day sprint`;
    await startSprint(selectedDays, finalName);
    setSprintName('');
    onClose();
  };

  const dayPresets = [
    { days: 3, label: '3 days', desc: 'Short cycle' },
    { days: 4, label: '4 days', desc: 'Mid-week focus' },
    { days: 5, label: '5 days', desc: 'Work week' },
    { days: 7, label: '7 days', desc: 'Full week' }
  ];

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
            <Calendar size={18} strokeWidth={1.5} color="var(--text-secondary)" />
            <h2 style={{ fontSize: 'var(--text-md)', fontWeight: 500 }}>Start multi-day sprint</h2>
          </div>
          <button onClick={onClose} className="btn-icon" aria-label="Close">
            <X size={16} strokeWidth={1.5} />
          </button>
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
              Duration
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              {dayPresets.map(preset => (
                <button
                  key={preset.days}
                  type="button"
                  onClick={() => setSelectedDays(preset.days)}
                  style={{
                    padding: '12px',
                    borderRadius: '10px',
                    border: `1px solid ${
                      selectedDays === preset.days
                        ? 'var(--accent-border)'
                        : 'var(--border-hairline)'
                    }`,
                    backgroundColor:
                      selectedDays === preset.days ? 'var(--accent-soft)' : 'var(--bg-raised)',
                    color:
                      selectedDays === preset.days ? 'var(--accent)' : 'var(--text-primary)',
                    textAlign: 'left'
                  }}
                >
                  <div style={{ fontSize: 'var(--text-base)', fontWeight: 500 }}>{preset.label}</div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                    {preset.desc}
                  </div>
                </button>
              ))}
            </div>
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
              Sprint name (optional)
            </label>
            <input
              type="text"
              placeholder={`${selectedDays}-day focus`}
              value={sprintName}
              onChange={e => setSprintName(e.target.value)}
            />
          </div>

          <div
            style={{
              padding: '12px',
              backgroundColor: 'var(--bg-raised)',
              borderRadius: '8px',
              border: '1px solid var(--border-hairline)',
              fontSize: 'var(--text-xs)',
              color: 'var(--text-secondary)',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px'
            }}
          >
            <div>You will receive a notification when the {selectedDays}-day timer ends to submit your completion report.</div>
            <div style={{ color: 'var(--positive)' }}>
              Completing 80% or more of tasks awards +50 bonus pts.
            </div>
          </div>

          <button type="submit" className="btn-primary">
            Start {selectedDays}-day timer
          </button>
        </form>
      </div>
    </div>
  );
};
