import React, { useEffect, useState } from 'react';
import { getScoreTier } from '../types';

interface TimepieceDialProps {
  score: number;
  activeCount: number;
  completedCount: number;
  missedCount: number;
  onOpenScore: () => void;
}

export const TimepieceDial: React.FC<TimepieceDialProps> = ({
  score,
  activeCount,
  completedCount,
  missedCount,
  onOpenScore
}) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const seconds = now.getSeconds();
  const minutes = now.getMinutes() + seconds / 60;
  const hours = (now.getHours() % 12) + minutes / 60;

  const secDeg = seconds * 6;
  const minDeg = minutes * 6;
  const hourDeg = hours * 30;

  const tierInfo = getScoreTier(score);
  const timeFormatted = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });

  const tierColor =
    tierInfo.tone === 'positive'
      ? 'var(--positive)'
      : tierInfo.tone === 'accent'
      ? 'var(--accent)'
      : tierInfo.tone === 'warning'
      ? 'var(--warning)'
      : 'var(--negative)';

  return (
    <section
      className="card"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px',
        padding: '20px'
      }}
    >
      {/* Crafted Analog Timepiece Moment */}
      <div
        style={{
          width: '104px',
          height: '104px',
          flexShrink: 0,
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
        aria-label="Live clock dial"
      >
        <svg width="104" height="104" viewBox="0 0 104 104">
          {/* Outer Case */}
          <circle
            cx="52"
            cy="52"
            r="49"
            fill="#141415"
            stroke="rgba(237, 237, 237, 0.12)"
            strokeWidth="1"
          />
          <circle
            cx="52"
            cy="52"
            r="44"
            fill="none"
            stroke="rgba(237, 237, 237, 0.05)"
            strokeWidth="1"
          />

          {/* 12 Hour Markers */}
          {Array.from({ length: 12 }).map((_, i) => {
            const angle = (i * 30 * Math.PI) / 180;
            const isQuarter = i % 3 === 0;
            const rOuter = 44;
            const rInner = isQuarter ? 37 : 40;
            const x1 = 52 + Math.sin(angle) * rInner;
            const y1 = 52 - Math.cos(angle) * rInner;
            const x2 = 52 + Math.sin(angle) * rOuter;
            const y2 = 52 - Math.cos(angle) * rOuter;
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={isQuarter ? '#a1a1a6' : 'rgba(237, 237, 237, 0.18)'}
                strokeWidth={isQuarter ? '1.5' : '1'}
                strokeLinecap="round"
              />
            );
          })}

          {/* Hour Hand */}
          <line
            x1="52"
            y1="52"
            x2={52 + Math.sin((hourDeg * Math.PI) / 180) * 23}
            y2={52 - Math.cos((hourDeg * Math.PI) / 180) * 23}
            stroke="#ededed"
            strokeWidth="2.2"
            strokeLinecap="round"
          />

          {/* Minute Hand */}
          <line
            x1="52"
            y1="52"
            x2={52 + Math.sin((minDeg * Math.PI) / 180) * 33}
            y2={52 - Math.cos((minDeg * Math.PI) / 180) * 33}
            stroke="#d4d4d8"
            strokeWidth="1.5"
            strokeLinecap="round"
          />

          {/* Second Hand (Single gentle accent) */}
          <line
            x1="52"
            y1="58"
            x2={52 + Math.sin((secDeg * Math.PI) / 180) * 37}
            y2={52 - Math.cos((secDeg * Math.PI) / 180) * 37}
            stroke="#6392f2"
            strokeWidth="1"
            strokeLinecap="round"
            transform={`rotate(0 52 52)`}
          />

          {/* Center Pin */}
          <circle cx="52" cy="52" r="2.5" fill="#6392f2" />
        </svg>
      </div>

      {/* Right Column: Score & Live Time Readout */}
      <div
        onClick={onOpenScore}
        role="button"
        tabIndex={0}
        onKeyDown={e => e.key === 'Enter' && onOpenScore()}
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          cursor: 'pointer'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
            Reliability score
          </span>
          <span
            style={{
              fontSize: 'var(--text-xs)',
              fontWeight: 500,
              color: tierColor
            }}
          >
            {tierInfo.label}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
          <span
            className="tabular"
            style={{
              fontSize: 'var(--text-figure)',
              fontWeight: 500,
              lineHeight: 1,
              letterSpacing: '-0.02em',
              color: score >= 100 ? 'var(--text-primary)' : 'var(--negative)'
            }}
          >
            {score}
          </span>
          <span className="mono" style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
            pts
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingTop: '8px',
            borderTop: '1px solid var(--border-hairline)',
            fontSize: 'var(--text-xs)',
            color: 'var(--text-muted)'
          }}
        >
          <span className="mono">{timeFormatted}</span>
          <span className="tabular">
            {activeCount} pending · {completedCount} done · {missedCount} missed
          </span>
        </div>
      </div>
    </section>
  );
};
