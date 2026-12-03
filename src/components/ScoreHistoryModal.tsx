import React from 'react';
import { useTasks } from '../context/TaskContext';
import { getScoreTier } from '../types';
import { X, ArrowUpRight, ArrowDownRight, RotateCcw, RefreshCw } from 'lucide-react';

interface ScoreHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ScoreHistoryModal: React.FC<ScoreHistoryModalProps> = ({ isOpen, onClose }) => {
  const {
    user,
    profile,
    scoreLogs,
    syncStatus,
    syncError,
    lastSyncedAt,
    resetScoreToBaseline,
    syncNow
  } = useTasks();

  if (!isOpen) return null;

  const tierInfo = getScoreTier(profile.score);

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
          <h2 style={{ fontSize: 'var(--text-md)', fontWeight: 500 }}>Score ledger</h2>
          <button onClick={onClose} className="btn-icon" aria-label="Close">
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        {/* Summary Card */}
        <div
          style={{
            padding: '16px',
            backgroundColor: 'var(--bg-raised)',
            borderRadius: '12px',
            border: '1px solid var(--border-hairline)',
            marginBottom: '16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <div>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
              Current score
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginTop: '4px' }}>
              <span className="tabular" style={{ fontSize: '28px', fontWeight: 500 }}>
                {profile.score}
              </span>
              <span className="mono" style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                pts
              </span>
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <span className="tag">{tierInfo.label}</span>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
              {user && !user.isAnonymous ? user.email : 'Local account'}
            </div>
          </div>
        </div>

        {/* Firebase Sync Bar */}
        {user && (
          <div
            style={{
              padding: '10px 12px',
              backgroundColor: 'var(--bg-recessed)',
              borderRadius: '8px',
              border: '1px solid var(--border-hairline)',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              fontSize: 'var(--text-xs)'
            }}
          >
            <div style={{ color: syncStatus === 'error' ? 'var(--negative)' : 'var(--text-secondary)' }}>
              {syncStatus === 'syncing'
                ? 'Syncing with Firebase...'
                : syncStatus === 'error'
                ? syncError || 'Sync failed'
                : lastSyncedAt
                ? `Saved to Firebase at ${new Date(lastSyncedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit'
                  })}`
                : `Connected as ${user.email || 'Guest'}`}
            </div>
            <button onClick={syncNow} className="btn-quiet" style={{ height: '28px', padding: '0 8px' }}>
              <RefreshCw size={12} strokeWidth={1.5} />
              <span>Sync</span>
            </button>
          </div>
        )}

        {/* Scoring Rules */}
        <div
          style={{
            padding: '12px',
            backgroundColor: 'var(--bg-raised)',
            borderRadius: '8px',
            border: '1px solid var(--border-hairline)',
            marginBottom: '16px',
            fontSize: 'var(--text-xs)',
            color: 'var(--text-secondary)',
            display: 'flex',
            justifyContent: 'space-between'
          }}
        >
          <span>Start: 100 pts</span>
          <span style={{ color: 'var(--positive)' }}>On time: +10</span>
          <span style={{ color: 'var(--negative)' }}>Missed: -20</span>
        </div>

        {/* History List */}
        <div style={{ marginBottom: '16px' }}>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: '8px' }}>
            History
          </div>
          {scoreLogs.length === 0 ? (
            <div
              style={{
                fontSize: 'var(--text-xs)',
                color: 'var(--text-muted)',
                textAlign: 'center',
                padding: '20px 0'
              }}
            >
              No activity recorded yet.
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                maxHeight: '220px',
                overflowY: 'auto'
              }}
            >
              {scoreLogs.map(log => (
                <div
                  key={log.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--bg-raised)',
                    border: '1px solid var(--border-hairline)',
                    gap: '12px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <div
                      style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '6px',
                        backgroundColor:
                          log.delta > 0
                            ? 'var(--positive-soft)'
                            : log.delta < 0
                            ? 'var(--negative-soft)'
                            : 'var(--bg-card)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color:
                          log.delta > 0
                            ? 'var(--positive)'
                            : log.delta < 0
                            ? 'var(--negative)'
                            : 'var(--text-muted)',
                        flexShrink: 0
                      }}
                    >
                      {log.delta > 0 ? (
                        <ArrowUpRight size={14} strokeWidth={1.5} />
                      ) : log.delta < 0 ? (
                        <ArrowDownRight size={14} strokeWidth={1.5} />
                      ) : (
                        <RotateCcw size={12} strokeWidth={1.5} />
                      )}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 'var(--text-xs)', fontWeight: 500, color: 'var(--text-primary)' }}>
                        {log.reason}
                      </div>
                      <div
                        style={{
                          fontSize: '11px',
                          color: 'var(--text-muted)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {log.taskTitle}
                      </div>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div
                      className="mono"
                      style={{
                        fontSize: 'var(--text-xs)',
                        fontWeight: 500,
                        color:
                          log.delta > 0
                            ? 'var(--positive)'
                            : log.delta < 0
                            ? 'var(--negative)'
                            : 'var(--text-muted)'
                      }}
                    >
                      {log.delta > 0 ? `+${log.delta}` : log.delta}
                    </div>
                    <div className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      {log.scoreAfter} pts
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <button onClick={resetScoreToBaseline} className="btn-secondary" style={{ width: '100%' }}>
          <RotateCcw size={14} strokeWidth={1.5} />
          <span>Reset score to 100</span>
        </button>
      </div>
    </div>
  );
};
