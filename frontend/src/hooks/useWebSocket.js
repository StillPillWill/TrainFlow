// useWebSocket — Socket.IO connection hook for TrainFlow
// Manages real-time streaming of training metrics, kernel state, and agent events

import { useState, useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';

const RECONNECT_DELAYS = [1000, 2000, 4000, 8000, 16000, 30000];

export function useWebSocket(url) {
  const socketRef = useRef(null);
  const reconnectAttempt = useRef(0);
  const reconnectTimer = useRef(null);

  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const [lastMetric, setLastMetric] = useState(null);
  const [lastKernelState, setLastKernelState] = useState(null);
  const [lastAgentEvent, setLastAgentEvent] = useState(null);

  const scheduleReconnect = useCallback(() => {
    const delay = RECONNECT_DELAYS[Math.min(reconnectAttempt.current, RECONNECT_DELAYS.length - 1)];
    reconnectAttempt.current += 1;
    reconnectTimer.current = setTimeout(() => {
      setConnectionStatus('connecting');
      connectSocket();
    }, delay);
  }, []);

  const connectSocket = useCallback(() => {
    const backendUrl = url || window.location.origin;
    const socket = io(backendUrl, {
      transports: ['websocket', 'polling'],
      reconnection: false,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      reconnectAttempt.current = 0;
      setConnectionStatus('connected');
    });

    socket.on('disconnect', () => {
      setConnectionStatus('disconnected');
      scheduleReconnect();
    });

    socket.on('connect_error', () => {
      setConnectionStatus('error');
      scheduleReconnect();
    });

    socket.on('metric:update', (data) => {
      setLastMetric(data);
    });

    socket.on('kernel:state', (data) => {
      setLastKernelState(data);
    });

    socket.on('agent:event', (data) => {
      setLastAgentEvent(data);
    });

    socket.on('node:update', () => {});
  }, [url, scheduleReconnect]);

  useEffect(() => {
    connectSocket();
    return () => {
      clearTimeout(reconnectTimer.current);
      if (socketRef.current) {
        socketRef.current.removeAllListeners();
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [connectSocket]);

  const emit = useCallback((event, data) => {
    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit(event, data);
    }
  }, []);

  return {
    socket: socketRef.current,
    connectionStatus,
    lastMetric,
    lastKernelState,
    lastAgentEvent,
    emit,
  };
}
