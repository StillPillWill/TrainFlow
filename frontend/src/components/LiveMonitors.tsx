import { memo } from 'react';
import { useAppStore } from '../lib/state-store';

export default memo(function LiveMonitors() {
  const kernel = useAppStore((s) => s.kernel);
  const metrics = useAppStore((s) => s.metrics);
  const connection = useAppStore((s) => s.connection);

  const vramPercent = kernel.vramTotalMb > 0
    ? Math.round((kernel.vramUsedMb / kernel.vramTotalMb) * 100)
    : 0;

  return (
    <div className="flex flex-col gap-0.5 p-2 text-xs tf-text-primary">
      <div className="tf-panel-section">
        <div className="tf-section-header">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="4" y="4" width="16" height="16" rx="2" />
            <path d="M9 9h6M9 13h6M9 17h4" />
          </svg>
          System
        </div>
        <div className="px-3 py-2 space-y-1.5">
          <div className="flex justify-between items-center">
            <span className="tf-text-secondary">Status</span>
            <span className={`tf-badge ${connection.status === 'connected' ? 'tf-badge-success' : 'tf-badge-error'}`}>
              {connection.status === 'connected' ? 'Connected' : 'Disconnected'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="tf-text-secondary">VRAM</span>
            <span>{kernel.vramUsedMb}MB / {kernel.vramTotalMb}MB</span>
          </div>
          <div className="w-full h-2 rounded-full" style={{ background: 'var(--bg-input)' }}>
            <div className="h-full rounded-full transition-all" style={{ width: `${vramPercent}%`, background: vramPercent > 80 ? 'var(--error)' : 'var(--accent)' }} />
          </div>
          <div className="flex justify-between">
            <span className="tf-text-secondary">Step</span>
            <span>{kernel.stepCount}</span>
          </div>
        </div>
      </div>

      <div className="tf-panel-section">
        <div className="tf-section-header">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="22,12 18,12 15,21 9,3 6,12 2,12" />
          </svg>
          Metrics
        </div>
        <div className="px-3 py-2 space-y-1.5">
          <div className="flex justify-between">
            <span className="tf-text-secondary">Loss</span>
            <span>{metrics.currentLoss.toFixed(4)}</span>
          </div>
          <div className="flex justify-between">
            <span className="tf-text-secondary">LR</span>
            <span>{metrics.currentLr.toExponential(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="tf-text-secondary">History</span>
            <span>{metrics.lossHistory.length} pts</span>
          </div>
        </div>
      </div>
    </div>
  );
});