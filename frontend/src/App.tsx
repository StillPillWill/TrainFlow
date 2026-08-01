import { useEffect } from 'react';
import { registerAllNodes, registerCustomNode } from './components/canvas';
import AppLayout from './components/AppLayout';
import type { SavedNodeDef } from './components/NodeCreatorModal';
import { setupAutoSave, loadAutoSave } from './lib/workflow-persistence';

const STORAGE_KEY = 'trainflow_custom_nodes';

function App() {
  // Register node types on mount (before canvas init)
  useEffect(() => {
    registerAllNodes();

    // Load custom nodes from localStorage and register them with LiteGraph
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const customNodes: SavedNodeDef[] = JSON.parse(stored);
        for (const def of customNodes) {
          registerCustomNode(def);
        }
        console.log('[App] Registered', customNodes.length, 'custom node(s) from localStorage');
      }
    } catch (e) {
      console.error('[App] Failed to load custom nodes from localStorage:', e);
    }

    // Start auto-save (every 30s by default)
    const stopAutoSave = setupAutoSave();
    console.log('[App] Auto-save started');

    // Verify loadAutoSave works on mount
    const saved = loadAutoSave();
    if (saved) {
      console.log('[App] Found auto-saved workflow:', saved.metadata?.title ?? 'untitled',
        '- nodes:', saved.nodes?.length ?? 0, 'links:', saved.links?.length ?? 0);
    }

    return () => {
      stopAutoSave();
    };
  }, []);

  return <AppLayout />;
}

export default App;
