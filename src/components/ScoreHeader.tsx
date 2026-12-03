import React from 'react';
import { useTasks } from '../context/TaskContext';
import { Bell, History, LayoutGrid, User as UserIcon } from 'lucide-react';

interface ScoreHeaderProps {
  onOpenHistory: () => void;
  onOpenAuth: () => void;
  onOpenBriefing: () => void;
  onOpenWidgets: () => void;
}

export const ScoreHeader: React.FC<ScoreHeaderProps> = ({
  onOpenHistory,
  onOpenAuth,
  onOpenBriefing,
  onOpenWidgets
}) => {
  const { user, syncStatus, morningBriefing, scoreNotification } = useTasks();

  const isSignedIn = Boolean(user && !user.isAnonymous);
  const accountLabel = isSignedIn
    ? user?.email?.split('@')[0] || user?.displayName || 'Account'
    : 'Sign in';

  const statusDotColor =
    syncStatus === 'synced'
      ? 'var(--positive)'
      : syncStatus === 'error'
      ? 'var(--negative)'
      : syncStatus === 'syncing'
      ? 'var(--warning)'
      : 'var(--text-muted)';

  return (
    <header
      style={{
        padding: '16px 16px 8px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}
    >
      <div
        style={{
          height: '40px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px'
        }}
      >
        {/* Account & Sync Trigger */}
        <button
          onClick={onOpenAuth}
          style={{
            height: '36px',
            padding: '0 12px 0 8px',
            borderRadius: 'var(--radius-control)',
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-hairline)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            maxWidth: '220px'
          }}
          title={isSignedIn ? `Signed in as ${user?.email}` : 'Sign in with Google or Email'}
        >
          {isSignedIn && user?.photoURL ? (
            <img
              src={user.photoURL}
              alt=""
              style={{
                width: '20px',
                height: '20px',
                borderRadius: '6px',
                objectFit: 'cover'
              }}
            />
          ) : (
            <UserIcon size={16} strokeWidth={1.5} color="var(--text-secondary)" />
          )}
          <span
            style={{
              fontSize: 'var(--text-xs)',
              fontWeight: 500,
              color: 'var(--text-primary)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            {accountLabel}
          </span>
          <span
            style={{
              width: '6px',
              height: '6px',
              borderRadius: '999px',
              backgroundColor: statusDotColor,
              flexShrink: 0
            }}
            aria-label={`Sync status: ${syncStatus}`}
          />
        </button>

        {/* Quiet Action Icons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            onClick={onOpenBriefing}
            className="btn-icon"
            title="Daily 7:00 AM briefing"
            aria-label="Daily 7:00 AM briefing"
            style={{
              color: morningBriefing.enabled ? 'var(--text-primary)' : 'var(--text-muted)'
            }}
          >
            <Bell size={16} strokeWidth={1.5} />
          </button>

          <button
            onClick={onOpenWidgets}
            className="btn-icon"
            title="Android home widgets"
            aria-label="Android home widgets"
          >
            <LayoutGrid size={16} strokeWidth={1.5} />
          </button>

          <button
            onClick={onOpenHistory}
            className="btn-icon"
            title="Score history"
            aria-label="Score history"
          >
            <History size={16} strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Quiet Toast Feedback */}
      {scoreNotification && (
        <div
          style={{
            padding: '8px 12px',
            borderRadius: 'var(--radius-control)',
            backgroundColor:
              scoreNotification.delta > 0
                ? 'var(--positive-soft)'
                : scoreNotification.delta < 0
                ? 'var(--negative-soft)'
                : 'var(--bg-raised)',
            border: `1px solid ${
              scoreNotification.delta > 0
                ? 'rgba(76, 195, 138, 0.24)'
                : scoreNotification.delta < 0
                ? 'rgba(229, 72, 77, 0.24)'
                : 'var(--border-hairline)'
            }`,
            color:
              scoreNotification.delta > 0
                ? 'var(--positive)'
                : scoreNotification.delta < 0
                ? 'var(--negative)'
                : 'var(--text-primary)',
            fontSize: 'var(--text-xs)',
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <span>{scoreNotification.text}</span>
          {scoreNotification.delta !== 0 && (
            <span className="mono">
              {scoreNotification.delta > 0 ? `+${scoreNotification.delta}` : scoreNotification.delta}
            </span>
          )}
        </div>
      )}
    </header>
  );
};
