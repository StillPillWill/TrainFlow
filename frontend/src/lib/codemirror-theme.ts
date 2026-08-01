// codemirror-theme.ts — Shared CodeMirror 6 dark theme
import { EditorView } from '@codemirror/view';

export const trainflowTheme = EditorView.theme({
  '&': {
    backgroundColor: '#1e1e22',
    color: '#e8e8e8',
    fontSize: '13px',
    fontFamily: '"SF Mono", "Cascadia Code", "Fira Code", "Consolas", monospace',
  },
  '.cm-content': { caretColor: '#4a9eff', padding: '8px 0' },
  '.cm-cursor': { borderLeftColor: '#4a9eff', borderLeftWidth: '2px' },
  '&.cm-focused .cm-cursor': { borderLeftColor: '#4a9eff' },
  '.cm-activeLine': { backgroundColor: 'rgba(74, 158, 255, 0.06)' },
  '.cm-activeLineGutter': { backgroundColor: 'rgba(74, 158, 255, 0.08)' },
  '.cm-gutters': {
    backgroundColor: '#1a1a1e', color: '#555',
    borderRight: '1px solid rgba(255,255,255,0.06)',
  },
  '.cm-gutter .cm-gutterElement': { padding: '0 8px' },
  '.cm-selectionBackground': { backgroundColor: 'rgba(74, 158, 255, 0.2) !important' },
  '&.cm-focused .cm-selectionBackground': { backgroundColor: 'rgba(74, 158, 255, 0.3) !important' },
  '.cm-matchingBracket': {
    backgroundColor: 'rgba(74, 158, 255, 0.2)',
    outline: '1px solid rgba(74, 158, 255, 0.4)',
  },
  '.cm-tooltip': {
    backgroundColor: '#2a2a2e', border: '1px solid rgba(255,255,255,0.06)',
    borderRadius: '6px', boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
  },
  '.cm-tooltip-autocomplete': {
    '& > ul > li': { padding: '4px 8px' },
    '& > ul > li[aria-selected]': { backgroundColor: 'rgba(74, 158, 255, 0.15)', color: '#e8e8e8' },
  },
  '.cm-panels': { backgroundColor: '#222226', color: '#e8e8e8' },
  '.cm-panels.cm-panels-bottom': { borderTop: '1px solid rgba(255,255,255,0.06)' },
  '.cm-panels.cm-panels-top': { borderBottom: '1px solid rgba(255,255,255,0.06)' },
  '.cm-searchMatch': { backgroundColor: 'rgba(255, 212, 59, 0.2)', outline: '1px solid rgba(255, 212, 59, 0.4)' },
  '.cm-searchMatch.cm-searchMatch-selected': { backgroundColor: 'rgba(74, 158, 255, 0.3)' },
});