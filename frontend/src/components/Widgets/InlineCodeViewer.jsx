import { useEffect, useCallback } from 'react';
import SyntaxHighlighter from './SyntaxHighlighter';

export default function InlineCodeViewer({ code, language = 'python', onClose }) {
  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Escape') onClose();
  }, [onClose]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const hasCode = code && code.trim().length > 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center"
      onClick={onClose}
    >
      <div
        className="bg-gray-900 rounded-lg shadow-2xl border border-gray-700 w-full max-w-[700px] max-h-[80vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-2 border-b border-gray-700">
          <span className="text-xs text-gray-400 font-mono">{language}</span>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-lg">&times;</button>
        </div>
        <div className="overflow-y-auto p-4 flex-1">
          {hasCode ? (
            <SyntaxHighlighter code={code} language={language} />
          ) : (
            <p className="text-gray-500 text-sm">No source available</p>
          )}
        </div>
      </div>
    </div>
  );
}
