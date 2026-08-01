import { useEffect } from 'react';
import { useToastStore } from '../lib/toast-store';

const ICONS: Record<string, string> = {
  success: '✓',
  error: '✕',
  warning: '⚠',
  info: 'ℹ',
};

const COLORS: Record<string, { bg: string; border: string; icon: string }> = {
  success: { bg: 'rgba(81,207,102,0.12)', border: 'rgba(81,207,102,0.4)', icon: '#51cf66' },
  error: { bg: 'rgba(255,107,107,0.12)', border: 'rgba(255,107,107,0.4)', icon: '#ff6b6b' },
  warning: { bg: 'rgba(255,212,59,0.12)', border: 'rgba(255,212,59,0.4)', icon: '#ffd43b' },
  info: { bg: 'rgba(74,158,255,0.12)', border: 'rgba(74,158,255,0.4)', icon: '#4a9eff' },
};

export default function ToastContainer() {
  const { toasts, removeToast } = useToastStore();

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => {
        const c = COLORS[t.type];
        return (
          <div
            key={t.id}
            className="pointer-events-auto flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs shadow-lg animate-in"
            style={{
              background: c.bg,
              border: `1px solid ${c.border}`,
              color: '#e8e8e8',
              minWidth: 200,
              maxWidth: 360,
              animation: 'slideInToast 0.2s ease-out',
            }}
            onClick={() => removeToast(t.id)}
          >
            <span style={{ color: c.icon, fontWeight: 'bold', fontSize: 13 }}>{ICONS[t.type]}</span>
            <span className="flex-1">{t.message}</span>
            <button className="opacity-40 hover:opacity-100 text-[10px]" onClick={(e) => { e.stopPropagation(); removeToast(t.id); }}>✕</button>
          </div>
        );
      })}
    </div>
  );
}