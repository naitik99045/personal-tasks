import React, { useState } from 'react';
import { useTasks } from '../context/TaskContext';
import type { TaskPriority } from '../types';
import { X, Plus, Trash2 } from 'lucide-react';

interface CreateTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface BatchItem {
  id: string;
  title: string;
  notes: string;
  priority: TaskPriority;
}

export const CreateTaskModal: React.FC<CreateTaskModalProps> = ({ isOpen, onClose }) => {
  const { addTask, addMultipleTasks } = useTasks();
  const [mode, setMode] = useState<'single' | 'batch'>('single');

  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [timerMinutes, setTimerMinutes] = useState<number>(30);
  const [useCustomDate, setUseCustomDate] = useState<boolean>(false);
  const [customDateTime, setCustomDateTime] = useState<string>('');

  const [batchItems, setBatchItems] = useState<BatchItem[]>([
    { id: '1', title: '', notes: '', priority: 'medium' },
    { id: '2', title: '', notes: '', priority: 'medium' }
  ]);
  const [batchTimerMinutes, setBatchTimerMinutes] = useState<number>(60);

  if (!isOpen) return null;

  const timerPresets = [
    { label: '15m', minutes: 15 },
    { label: '30m', minutes: 30 },
    { label: '1h', minutes: 60 },
    { label: '2h', minutes: 120 },
    { label: '4h', minutes: 240 }
  ];

  const handleSingleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const deadlineDate =
      useCustomDate && customDateTime
        ? new Date(customDateTime)
        : new Date(Date.now() + timerMinutes * 60 * 1000);

    await addTask(title, notes, priority, deadlineDate);
    setTitle('');
    setNotes('');
    setPriority('medium');
    onClose();
  };

  const handleBatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = batchItems.filter(b => b.title.trim().length > 0);
    if (!validItems.length) return;

    const deadlineDate = new Date(Date.now() + batchTimerMinutes * 60 * 1000);
    await addMultipleTasks(
      validItems.map(item => ({
        title: item.title,
        notes: item.notes,
        priority: item.priority,
        deadlineDate
      }))
    );

    setBatchItems([
      { id: '1', title: '', notes: '', priority: 'medium' },
      { id: '2', title: '', notes: '', priority: 'medium' }
    ]);
    onClose();
  };

  const addBatchRow = () => {
    setBatchItems(prev => [
      ...prev,
      { id: Date.now().toString(), title: '', notes: '', priority: 'medium' }
    ]);
  };

  const removeBatchRow = (id: string) => {
    if (batchItems.length <= 1) return;
    setBatchItems(prev => prev.filter(b => b.id !== id));
  };

  const updateBatchRow = (id: string, field: keyof BatchItem, value: string) => {
    setBatchItems(prev => prev.map(b => (b.id === id ? { ...b, [field]: value } : b)));
  };

  const validBatchCount = batchItems.filter(b => b.title.trim().length > 0).length;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="bottom-sheet" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '16px'
          }}
        >
          <div>
            <h2 style={{ fontSize: 'var(--text-md)', fontWeight: 500 }}>
              {mode === 'single' ? 'New task' : 'Add multiple tasks'}
            </h2>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: '2px' }}>
              Finish before timer ends for +10 pts. Missed timers deduct 20 pts.
            </p>
          </div>
          <button onClick={onClose} className="btn-icon" aria-label="Close">
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        {/* Mode Segmented Control */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '4px',
            padding: '4px',
            backgroundColor: 'var(--bg-recessed)',
            borderRadius: '10px',
            border: '1px solid var(--border-hairline)',
            marginBottom: '16px'
          }}
        >
          <button
            type="button"
            onClick={() => setMode('single')}
            style={{
              height: '32px',
              borderRadius: '6px',
              backgroundColor: mode === 'single' ? 'var(--bg-raised)' : 'transparent',
              color: mode === 'single' ? 'var(--text-primary)' : 'var(--text-muted)',
              fontSize: 'var(--text-xs)'
            }}
          >
            Single task
          </button>
          <button
            type="button"
            onClick={() => setMode('batch')}
            style={{
              height: '32px',
              borderRadius: '6px',
              backgroundColor: mode === 'batch' ? 'var(--bg-raised)' : 'transparent',
              color: mode === 'batch' ? 'var(--text-primary)' : 'var(--text-muted)',
              fontSize: 'var(--text-xs)'
            }}
          >
            Multiple tasks
          </button>
        </div>

        {mode === 'single' ? (
          <form onSubmit={handleSingleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: 'var(--text-xs)',
                  color: 'var(--text-secondary)',
                  marginBottom: '8px'
                }}
              >
                Task title
              </label>
              <input
                type="text"
                required
                autoFocus
                placeholder="Write a clear objective"
                value={title}
                onChange={e => setTitle(e.target.value)}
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
                Notes
              </label>
              <textarea
                placeholder="Checklist items or details"
                value={notes}
                onChange={e => setNotes(e.target.value)}
                rows={2}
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
                Priority
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                {(['low', 'medium', 'high'] as TaskPriority[]).map(p => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    style={{
                      height: '36px',
                      borderRadius: '8px',
                      border: `1px solid ${
                        priority === p ? 'var(--accent-border)' : 'var(--border-hairline)'
                      }`,
                      backgroundColor: priority === p ? 'var(--accent-soft)' : 'var(--bg-raised)',
                      color: priority === p ? 'var(--accent)' : 'var(--text-secondary)',
                      fontSize: 'var(--text-xs)',
                      textTransform: 'capitalize'
                    }}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '8px'
                }}
              >
                <label style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                  Timer duration
                </label>
                <button
                  type="button"
                  onClick={() => setUseCustomDate(!useCustomDate)}
                  style={{ color: 'var(--accent)', fontSize: 'var(--text-xs)' }}
                >
                  {useCustomDate ? 'Use presets' : 'Pick date & time'}
                </button>
              </div>

              {!useCustomDate ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '8px' }}>
                  {timerPresets.map(preset => (
                    <button
                      key={preset.minutes}
                      type="button"
                      onClick={() => setTimerMinutes(preset.minutes)}
                      className="mono"
                      style={{
                        height: '36px',
                        borderRadius: '8px',
                        border: `1px solid ${
                          timerMinutes === preset.minutes
                            ? 'var(--accent-border)'
                            : 'var(--border-hairline)'
                        }`,
                        backgroundColor:
                          timerMinutes === preset.minutes ? 'var(--accent-soft)' : 'var(--bg-raised)',
                        color:
                          timerMinutes === preset.minutes ? 'var(--accent)' : 'var(--text-primary)',
                        fontSize: 'var(--text-xs)'
                      }}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              ) : (
                <input
                  type="datetime-local"
                  required={useCustomDate}
                  value={customDateTime}
                  onChange={e => setCustomDateTime(e.target.value)}
                  style={{ colorScheme: 'dark' }}
                />
              )}
            </div>

            <button type="submit" className="btn-primary">
              Add task
            </button>
          </form>
        ) : (
          <form onSubmit={handleBatchSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: 'var(--text-xs)',
                  color: 'var(--text-secondary)',
                  marginBottom: '8px'
                }}
              >
                Timer for batch
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '8px' }}>
                {timerPresets.map(preset => (
                  <button
                    key={preset.minutes}
                    type="button"
                    onClick={() => setBatchTimerMinutes(preset.minutes)}
                    className="mono"
                    style={{
                      height: '36px',
                      borderRadius: '8px',
                      border: `1px solid ${
                        batchTimerMinutes === preset.minutes
                          ? 'var(--accent-border)'
                          : 'var(--border-hairline)'
                      }`,
                      backgroundColor:
                        batchTimerMinutes === preset.minutes
                          ? 'var(--accent-soft)'
                          : 'var(--bg-raised)',
                      color:
                        batchTimerMinutes === preset.minutes
                          ? 'var(--accent)'
                          : 'var(--text-primary)',
                      fontSize: 'var(--text-xs)'
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '8px'
                }}
              >
                <label style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                  Tasks ({batchItems.length})
                </label>
                <button
                  type="button"
                  onClick={addBatchRow}
                  style={{
                    color: 'var(--accent)',
                    fontSize: 'var(--text-xs)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <Plus size={14} strokeWidth={1.5} />
                  <span>Add row</span>
                </button>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  maxHeight: '240px',
                  overflowY: 'auto'
                }}
              >
                {batchItems.map((item, index) => (
                  <div
                    key={item.id}
                    style={{
                      padding: '12px',
                      backgroundColor: 'var(--bg-raised)',
                      borderRadius: '12px',
                      border: '1px solid var(--border-hairline)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px'
                    }}
                  >
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <span
                        className="mono"
                        style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', width: '20px' }}
                      >
                        {index + 1}.
                      </span>
                      <input
                        type="text"
                        placeholder={`Task ${index + 1}`}
                        value={item.title}
                        onChange={e => updateBatchRow(item.id, 'title', e.target.value)}
                        style={{ flex: 1, padding: '8px 12px', fontSize: 'var(--text-sm)', backgroundColor: 'var(--bg-card)' }}
                      />
                      {batchItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeBatchRow(item.id)}
                          style={{ color: 'var(--text-muted)', padding: '4px' }}
                          aria-label="Remove task row"
                        >
                          <Trash2 size={14} strokeWidth={1.5} />
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      placeholder="Notes"
                      value={item.notes}
                      onChange={e => updateBatchRow(item.id, 'notes', e.target.value)}
                      style={{ padding: '8px 12px', fontSize: 'var(--text-xs)', backgroundColor: 'var(--bg-card)' }}
                    />
                  </div>
                ))}
              </div>
            </div>

            <button type="submit" className="btn-primary" disabled={validBatchCount === 0}>
              Add {validBatchCount || 0} {validBatchCount === 1 ? 'task' : 'tasks'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
