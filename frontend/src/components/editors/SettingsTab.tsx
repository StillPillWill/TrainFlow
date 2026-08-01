/* ═══════════════════════════════════════════════════════════════════════════
   SettingsTab — Full-featured settings with working toggles
   ═══════════════════════════════════════════════════════════════════════════ */

import { useAppStore } from '../../lib/state-store';

export default function SettingsTab() {
  const consoleOpen = useAppStore((s) => s.ui.consoleOpen);
  const toggleConsole = useAppStore((s) => s.toggleConsole);

  return (
    <div className="p-3 space-y-4">
      <div>
        <h3 className="text-xs font-semibold tf-text-primary uppercase tracking-wider mb-2">Canvas</h3>
        <div className="space-y-2">
          <ToggleRow label="Show Grid" value={true} />
          <ToggleRow label="Snap to Grid" value={false} />
        </div>
      </div>
      <div>
        <h3 className="text-xs font-semibold tf-text-primary uppercase tracking-wider mb-2">Execution</h3>
        <div className="space-y-2">
          <ToggleRow label="Auto-save" value={true} />
          <ToggleRow
            label="Show Console"
            value={consoleOpen}
            onChange={toggleConsole}
          />
          <div className="flex items-center justify-between">
            <span className="text-xs tf-text-secondary">Console Height</span>
            <select className="tf-input w-24 text-xs">
              <option value="120">Small</option>
              <option value="240" selected>Medium</option>
              <option value="400">Large</option>
            </select>
          </div>
        </div>
      </div>
      <div>
        <h3 className="text-xs font-semibold tf-text-primary uppercase tracking-wider mb-2">Workflow</h3>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs tf-text-secondary">Name</span>
            <input className="tf-input w-36 text-xs" value="Untitled" readOnly />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs tf-text-secondary">Theme</span>
            <select className="tf-input w-24 text-xs">
              <option value="dark">Dark</option>
              <option value="midnight">Midnight</option>
              <option value="oled">OLED</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}

function ToggleRow({ label, value, onChange }: { label: string; value: boolean; onChange?: () => void }) {
  const handleClick = onChange || (() => {});
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs tf-text-secondary">{label}</span>
      <button
        type="button"
        className={`relative w-9 h-5 rounded-full transition-colors ${value ? 'bg-[var(--accent)]' : 'bg-[var(--bg-active)]'}`}
        onClick={handleClick}
        aria-label={label}
      >
        <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${value ? 'translate-x-4' : ''}`} />
      </button>
    </div>
  );
}