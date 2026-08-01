import { useState, useCallback, useRef } from 'react';
import HeaderBar from './HeaderBar';
import NodePalette from './NodePalette';
import LiveMonitors from './LiveMonitors';
import VariablesPanel from './VariablesPanel';
import AgentLog from './AgentLog';
import ConsoleViewer from './ConsoleViewer';
import LiteGraphCanvas from './canvas/LiteGraphCanvas';
import EditorManager from './editors/EditorManager';
import ErrorBoundary from './ErrorBoundary';
import ToastContainer from './ToastContainer';
import WorkflowTabs from './WorkflowTabs';
import '../styles/PropertyPanel.css';
import { useGraphExecution } from '../api/useGraphExecution';
import { useAppStore } from '../lib/state-store';
import { useEditorStore } from '../lib/editor-store';
import { useToastStore } from '../lib/toast-store';

const LEFT_WIDTH = 260;
const RIGHT_WIDTH = 280;

export default function AppLayout() {
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [selectedNode, setSelectedNode] = useState<any>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<number | null>(null);
  const graphRef = useRef<any>(null);
  const consoleOpen = useAppStore((s) => s.ui.consoleOpen);
  const addToast = useToastStore((s) => s.addToast);

  const { isExecuting, executingNodeIds, queuePartialPrompt, stopExecutionAndClear } = useGraphExecution();

  const handleGraphReady = useCallback((graph: any, _canvas: any) => { graphRef.current = graph; }, []);

  const handleNodeSelect = useCallback((nodeId: number | null) => {
    setSelectedNodeId(nodeId);
    if (!graphRef.current || nodeId === null) { setSelectedNode(null); return; }
    const node = graphRef.current._nodes?.find((n: any) => n.id === nodeId);
    setSelectedNode(node || null);
  }, []);

  const handleDeleteSelected = useCallback(() => {
    const graph = graphRef.current;
    if (!graph) return;
    const lgCanvas = (window as any).__tf_lg_canvas;
    const selectedNodes = lgCanvas?.selected_nodes;
    const actualCount = selectedNodes ? Object.keys(selectedNodes).length : (selectedNodeId !== null ? 1 : 0);
    if (!actualCount) return;
    const lg = lgCanvas?.graph;
    if (lg) {
      if (selectedNodes && Object.keys(selectedNodes).length > 0) {
        for (const id in selectedNodes) lg.remove(selectedNodes[id]);
        lgCanvas.deselectAll();
      } else if (selectedNodeId !== null) {
        const node = lg._nodes?.find((n: any) => n.id === selectedNodeId);
        if (node) lg.remove(node);
      }
      lg.setDirty(true, true);
    }
    addToast('info', `Deleted ${actualCount} node(s)`);
    setSelectedNode(null);
    setSelectedNodeId(null);
  }, [selectedNodeId, addToast]);

  const handleRunThisNode = useCallback(async (nodeId: string) => {
    if (!graphRef.current) return;
    addToast('info', 'Running upstream...');
    await queuePartialPrompt(nodeId, 'upstream', graphRef.current.serialize());
  }, [queuePartialPrompt, addToast]);

  const handleRunFromHere = useCallback(async (nodeId: string) => {
    if (!graphRef.current) return;
    addToast('info', 'Running downstream...');
    await queuePartialPrompt(nodeId, 'downstream', graphRef.current.serialize());
  }, [queuePartialPrompt, addToast]);

  const handleStopExecution = useCallback(async () => {
    addToast('warning', 'Stopping...');
    await stopExecutionAndClear();
  }, [stopExecutionAndClear, addToast]);

  const leftWidth = leftOpen ? LEFT_WIDTH : 0;
  const rightWidth = rightOpen ? RIGHT_WIDTH : 0;

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden tf-bg-base">
      {/* Header */}
      <HeaderBar selectedNodeId={selectedNodeId} onDeleteSelected={handleDeleteSelected} />

      {/* Workflow tabs */}
      <WorkflowTabs />

      {/* Main area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left sidebar */}
        <div
          className="shrink-0 overflow-hidden tf-bg-panel"
          style={{
            width: leftWidth,
            borderRight: leftOpen ? '1px solid var(--border-subtle)' : 'none',
            transition: 'width 0.2s ease',
          }}
        >
          {leftOpen && <NodePalette />}
        </div>

        {/* Canvas area */}
        <div className="relative flex-1 min-w-0">
          <ErrorBoundary>
            <LiteGraphCanvas
              className="h-full w-full"
              onGraphReady={handleGraphReady}
              onNodeSelect={handleNodeSelect}
              onDeleteSelected={handleDeleteSelected}
              executingNodeIds={executingNodeIds}
              isExecuting={isExecuting}
              onRunThisNode={handleRunThisNode}
              onRunFromHere={handleRunFromHere}
              onStopExecution={handleStopExecution}
            />
          </ErrorBoundary>

          {/* Sidebar toggle buttons */}
          <button
            onClick={() => setLeftOpen(v => !v)}
            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center w-5 h-12 rounded-r tf-hover"
            style={{ background: 'var(--bg-active)', border: '1px solid var(--border-default)', borderLeft: 'none' }}
            title={leftOpen ? 'Collapse left panel' : 'Expand left panel'}
          >
            <span style={{ color: 'var(--text-secondary)', fontSize: 10 }}>{leftOpen ? '◀' : '▶'}</span>
          </button>
          <button
            onClick={() => setRightOpen(v => !v)}
            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center w-5 h-12 rounded-l tf-hover"
            style={{ background: 'var(--bg-active)', border: '1px solid var(--border-default)', borderRight: 'none' }}
            title={rightOpen ? 'Collapse right panel' : 'Expand right panel'}
          >
            <span style={{ color: 'var(--text-secondary)', fontSize: 10 }}>{rightOpen ? '▶' : '◀'}</span>
          </button>
        </div>

        {/* Right sidebar */}
        <div
          className="shrink-0 overflow-hidden tf-bg-panel"
          style={{
            width: rightWidth,
            borderLeft: rightOpen ? '1px solid var(--border-subtle)' : 'none',
            transition: 'width 0.2s ease',
          }}
        >
          {rightOpen && (
            <div className="flex h-full flex-col overflow-y-auto">
              <LiveMonitors />
              <VariablesPanel />
              <AgentLog />
            </div>
          )}
        </div>
      </div>

      {/* Editor panel (overlay) */}
      <ErrorBoundary>
        <EditorManager node={selectedNode} onClose={() => setSelectedNode(null)} />
      </ErrorBoundary>

      {/* Console */}
      {consoleOpen && <ConsoleViewer />}

      <ToastContainer />
    </div>
  );
}