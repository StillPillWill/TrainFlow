// useGraphExecution — Graph execution hook
// Compiled by: Hermes Leaf Compiler v11

import { useState, useCallback } from 'react';

const API_BASE = '/api/graph';

const useGraphExecution = () => {
  const [executionStatus, setExecutionStatus] = useState('idle');
  const [nodeResults, setNodeResults] = useState({});
  const [error, setError] = useState(null);

  const executeGraph = useCallback(async (graphData) => {
    try {
      setExecutionStatus('running');
      setError(null);
      setNodeResults({});

      const response = await fetch(`${API_BASE}/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ graph: graphData }),
      });

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error(errBody.detail || `Execution failed (${response.status})`);
      }

      const result = await response.json();
      const results = {};

      if (result.nodes && Array.isArray(result.nodes)) {
        result.nodes.forEach((node) => {
          results[node.id] = {
            status: node.status || 'completed',
            output: node.output ?? null,
            error: node.error || undefined,
          };
        });
      }

      setNodeResults(results);
      setExecutionStatus('completed');
      return { success: true, results };
    } catch (err) {
      const message = err.message || 'Unknown execution error';
      setError(message);
      setExecutionStatus('failed');
      return { success: false, error: message };
    }
  }, []);

  const cancelExecution = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE}/cancel`, {
        method: 'POST',
      });

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error(errBody.detail || `Cancel failed (${response.status})`);
      }

      setExecutionStatus('idle');
      return { success: true };
    } catch (err) {
      const message = err.message || 'Cancel request failed';
      setError(message);
      return { success: false, error: message };
    }
  }, []);

  return { executeGraph, cancelExecution, executionStatus, nodeResults, error };
};

export default useGraphExecution;
