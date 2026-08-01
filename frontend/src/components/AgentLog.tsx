import { useAppStore } from '../lib/state-store';

export default function AgentLog() {
  const agentActions = useAppStore((s) => s.agent.actions);
  const isConnected = useAppStore((s) => s.agent.isConnected);

  return (
    <div className="tf-panel-section mx-2 mb-2">
      <div className="tf-section-header justify-between">
        <div className="flex items-center gap-2">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 2a10 10 0 1 0 10 10H12V2z" />
          </svg>
          Agent Log
        </div>
        <span className={`inline-block h-1.5 w-1.5 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
      </div>
      <div className="max-h-48 overflow-y-auto px-3 py-2 space-y-1">
        {agentActions.length === 0 && (
          <p className="text-center py-4 tf-text-muted" style={{ fontSize: 11 }}>No agent actions yet</p>
        )}
        {agentActions.slice(0, 20).map((action) => (
          <div key={action.id} className="rounded px-2 py-1 text-xs tf-bg-input" style={{ border: '1px solid var(--border-subtle)' }}>
            <div className="flex justify-between items-center">
              <span style={{ color: 'var(--accent)' }}>{action.agentId}</span>
              <span className="tf-text-muted" style={{ fontSize: 10 }}>{new Date(action.timestamp).toLocaleTimeString()}</span>
            </div>
            <div className="tf-text-secondary" style={{ marginTop: 2 }}>{action.action}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
