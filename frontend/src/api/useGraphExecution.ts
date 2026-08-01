// api/useGraphExecution.ts — Queue Prompt: validate → execute (full + partial)
import { useState, useCallback } from 'react';
import { executeGraph, executePartialGraph, validateGraph, stopExecution } from './rest';
import graphStore from '../stores/graphStore';

export type ExecutionMode = 'full' | 'upstream' | 'downstream';

export function useGraphExecution() {
  const [isExecuting, setIsExecuting] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);
  const [lastPromptId, setLastPromptId] = useState<string | null>(null);
  const [executingNodeIds, setExecutingNodeIds] = useState<string[]>([]);
  const [executionId, setExecutionId] = useState<string | null>(null);

  const queuePrompt = useCallback(async () => {
    if (isExecuting) return;
    setIsExecuting(true);
    setLastError(null);
    try {
      const graphData = graphStore.getState();
      const validation = await validateGraph(graphData);
      if (!validation.valid) {
        setLastError(validation.errors?.join(', ') ?? 'Validation failed');
        return;
      }
      const result = await executeGraph(graphData);
      setLastPromptId(result.prompt_id);
    } catch (err: any) {
      setLastError(err.message ?? 'Unknown error');
    } finally {
      setIsExecuting(false);
    }
  }, [isExecuting]);

  const queuePartialPrompt = useCallback(async (
    nodeId: string,
    mode: 'upstream' | 'downstream',
    graphData?: any,
  ) => {
    if (isExecuting) return;
    setIsExecuting(true);
    setLastError(null);
    try {
      const data = graphData || graphStore.getState();
      const result = await executePartialGraph(data, nodeId, mode);
      setExecutionId(result.execution_id);
      setLastPromptId(result.execution_id);
      setExecutingNodeIds(result.executed_nodes || []);
      return result;
    } catch (err: any) {
      setLastError(err.message ?? 'Unknown error');
    } finally {
      // Don't clear executing state immediately — visual feedback stays until stop
      setIsExecuting(false);
    }
  }, [isExecuting]);

  const stopExecutionAndClear = useCallback(async () => {
    try {
      await stopExecution(executionId || undefined);
    } catch {
      // Best effort — clear local state even if backend call fails
    }
    setIsExecuting(false);
    setExecutingNodeIds([]);
    setExecutionId(null);
    setLastError(null);
  }, [executionId]);

  return {
    isExecuting,
    lastError,
    lastPromptId,
    executingNodeIds,
    executionId,
    queuePrompt,
    queuePartialPrompt,
    stopExecutionAndClear,
  };
}
