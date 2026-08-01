import { useState, useEffect, useRef, useCallback } from 'react';
import AgentLogEntry from './AgentLogEntry';

const AgentActionLog = ({ isOpen, onToggle }) => {
  const [entries, setEntries] = useState([]);
  const [wsConnected, setWsConnected] = useState(false);
  const wsRef = useRef(null);
  const listRef = useRef(null);
  const reconnectTimer = useRef(null);

  const connectWs = useCallback(() => {
    try {
      const ws = new WebSocket('ws://localhost:8765/agent-log');
      wsRef.current = ws;

      ws.onopen = () => setWsConnected(true);

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          setEntries((prev) => [
            ...prev,
            { ...data, id: `${Date.now()}-${prev.length}` },
          ]);
        } catch (e) {
          console.error('[agent-log] Failed to parse message:', e);
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        wsRef.current = null;
        reconnectTimer.current = setTimeout(connectWs, 3000);
      };

      ws.onerror = (e) => {
        console.error('[agent-log] WebSocket error:', e);
        ws.close();
      };
    } catch (e) {
      console.error('[agent-log] Connection failed:', e);
      reconnectTimer.current = setTimeout(connectWs, 3000);
    }
  }, []);

  useEffect(() => {
    connectWs();
    return () => {
      clearTimeout(reconnectTimer.current);
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }
    };
  }, [connectWs]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [entries]);

  return (
    <div
      className={`fixed top-0 right-0 h-full w-80 bg-gray-900/95 backdrop-blur border-l border-gray-700 transform transition-transform duration-300 ease-in-out z-50 ${
        isOpen ? 'translate-x-0' : 'translate-x-full'
      }`}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-700">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-gray-100">Agent Log</h2>
          <span
            className={`inline-block w-2 h-2 rounded-full ${
              wsConnected ? 'bg-green-500' : 'bg-red-500'
            }`}
          />
        </div>
        <button
          onClick={onToggle}
          className="p-1 rounded hover:bg-gray-700 text-gray-400 hover:text-gray-200 transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
      </div>

      <div ref={listRef} className="overflow-y-auto h-[calc(100%-52px)] p-2">
        {entries.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500 text-sm">
            No activity yet
          </div>
        ) : (
          entries.map((entry) => (
            <AgentLogEntry
              key={entry.id}
              timestamp={entry.timestamp}
              actionType={entry.actionType}
              status={entry.status}
              details={entry.details}
            />
          ))
        )}
      </div>
    </div>
  );
};

export default AgentActionLog;
