import React from 'react';

const GpuMemory = ({ usedMB = 0, totalMB = 1 }) => {
  const percentage = totalMB > 0 ? Math.min((usedMB / totalMB) * 100, 100) : 0;

  const getColor = (pct) => {
    if (pct >= 90) return '#ef4444';
    if (pct >= 80) return '#eab308';
    return '#22c55e';
  };

  const barColor = getColor(percentage);

  return (
    <div style={styles.container}>
      <div style={styles.label}>
        GPU Memory: {Math.round(usedMB)} / {Math.round(totalMB)} MB ({Math.round(percentage)}%)
      </div>
      <div style={styles.barBackground}>
        <div
          style={{
            ...styles.barFill,
            width: `${percentage}%`,
            backgroundColor: barColor,
          }}
        />
      </div>
    </div>
  );
};

const styles = {
  container: {
    padding: '12px 16px',
    borderRadius: '8px',
    backgroundColor: '#1e293b',
    color: '#f8fafc',
    fontFamily: 'monospace',
    fontSize: '13px',
  },
  label: {
    marginBottom: '8px',
    letterSpacing: '0.02em',
  },
  barBackground: {
    width: '100%',
    height: '10px',
    backgroundColor: '#334155',
    borderRadius: '5px',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: '5px',
    transition: 'width 0.4s ease-in-out, background-color 0.4s ease-in-out',
  },
};

export default GpuMemory;
