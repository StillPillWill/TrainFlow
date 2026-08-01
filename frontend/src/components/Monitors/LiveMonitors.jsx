// LiveMonitors — Fixed right panel stacking monitor sub-components
// Container: Right sidebar panel
// Compiled by: Hermes Leaf Compiler v11

import React from 'react';
import LossChart from './LossChart';
import GpuMemory from './GpuMemory';
import StepCounter from './StepCounter';

const styles = {
  panel: {
    position: 'fixed',
    top: 0,
    right: 0,
    width: '320px',
    height: '100vh',
    background: '#0f172a',
    borderLeft: '1px solid rgba(255,255,255,0.08)',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    padding: '20px 16px',
    overflowY: 'auto',
    boxSizing: 'border-box',
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
  },
  header: {
    fontSize: '14px',
    fontWeight: 600,
    color: '#4a9eff',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    margin: 0,
    paddingBottom: '8px',
    borderBottom: '1px solid rgba(74,158,255,0.2)',
  },
  section: {
    background: 'rgba(255,255,255,0.03)',
    borderRadius: '8px',
    border: '1px solid rgba(255,255,255,0.06)',
    padding: '14px',
  },
};

export default function LiveMonitors({ metrics }) {
  const {
    lossHistory = [],
    gpuMemory = { used: 0, total: 0 },
    currentStep = 0,
    totalSteps = 0,
    elapsedSeconds = 0,
  } = metrics || {};

  return (
    <aside style={styles.panel}>
      <h2 style={styles.header}>Live Monitors</h2>
      <div style={styles.section}>
        <LossChart data={lossHistory} />
      </div>
      <div style={styles.section}>
        <GpuMemory used={gpuMemory.used} total={gpuMemory.total} />
      </div>
      <div style={styles.section}>
        <StepCounter
          current={currentStep}
          total={totalSteps}
          elapsed={elapsedSeconds}
        />
      </div>
    </aside>
  );
}
