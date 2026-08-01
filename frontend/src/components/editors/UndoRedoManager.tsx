import { useLiteGraphStore } from '../../lib/litegraph-store';

export default function UndoRedoManager() {
  const { undo, redo } = useLiteGraphStore();

  return (
    <div className="flex items-center gap-1 px-2">
      <button className="tf-btn tf-btn-ghost p-1.5" onClick={undo} title="Undo (Ctrl+Z)">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="1 4 1 10 7 10" />
          <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
        </svg>
      </button>
      <button className="tf-btn tf-btn-ghost p-1.5" onClick={redo} title="Redo (Ctrl+Shift+Z)">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="23 4 23 10 17 10" />
          <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
        </svg>
      </button>
    </div>
  );
}