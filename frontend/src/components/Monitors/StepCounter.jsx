// StepCounter — Displays training step progress, percentage, and ETA
// Container: LiveMonitors section
// Compiled by: Hermes Leaf Compiler v11

import React, { useMemo } from 'react';

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  stepText: {
    fontSize: '15px',
    fontWeight: 600,
    color: '#f8fafc',
    fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
    letterSpacing: '0.02em',
  },
  progressBar: {
    width: '100%',
    height: '6px',
    background: 'rgba(255,255,255,0.06)',
    borderRadius: '3px',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: '3px',
    background: 'linear-gradient(90deg, #4a9eff, #10b981)',
    transition: 'width 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  statsRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  percentage: {
    fontSize: '13px',
    fontWeight: 500,
    color: '#4a9eff',
  },
  eta: {
    fontSize: '12px',
    color: 'rgba(248,250,252,0.5)',
  },
};

function formatETA(seconds) {
  if (!isFinite(seconds) || seconds < 0) return 'ETA: —';
  if (seconds < 60) return `ETA: ~${Math.round(seconds)}s`;
  if (seconds < 3600) {
    const m = Math.floor(seconds / 60);
    const s = Math.round(seconds % 60);
    return `ETA: ~${m}m ${s}s`;
  }
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  return `ETA: ~${h}h ${m}m`;
}

function formatNumber(n) {
  return n.toLocaleString('en-US');
}

export default function StepCounter({ current = 0, total = 0, elapsed = 0 }) {
  const progress = useMemo(() => {
    if (total <= 0 || current <= 0) return { pct: 0, etaText: 'ETA: —' };
    const pct = Math.min((current / total) * 100, 100);
    const secPerStep = elapsed / current;
    const remaining = secPerStep * (total - current);
    return { pct, etaText: formatETA(remaining) };
  }, [current, total, elapsed]);

  return (
    <div style={styles.container}>
      <div style={styles.stepText}>
        Step: {formatNumber(current)} / {formatNumber(total)}
      </div>
      <div style={styles.progressBar}>
        <div
          style={{
            ...styles.progressFill,
            width: `${progress.pct}%`,
          }}
        />
      </div>
      <div style={styles.statsRow}>
        <span style={styles.percentage}>
          {progress.pct.toFixed(1)}%
        </span>
        <span style={styles.eta}>
          {progress.etaText}
        </span>
      </div>
    </div>
  );
}
