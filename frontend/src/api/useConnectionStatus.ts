// api/useConnectionStatus.ts — Polls /health every 5s, writes to appStore
import { useEffect, useState } from 'react';
import { healthCheck } from './rest';
import { useAppStore } from '../lib/state-store';

export function useConnectionStatus() {
  const setConnectionStatus = useAppStore((s) => s.setConnectionStatus);
  const connectionStatus = useAppStore((s) => s.connection.status);
  const [version, setVersion] = useState('');

  useEffect(() => {
    let active = true;
    let consecutiveFails = 0;

    const poll = async () => {
      try {
        const res = await healthCheck();
        if (active) {
          consecutiveFails = 0;
          setVersion(res.version);
          setConnectionStatus('connected');
        }
      } catch {
        if (active) {
          consecutiveFails++;
          if (consecutiveFails >= 2) {
            setConnectionStatus('disconnected');
          }
        }
      }
    };

    poll();
    const id = setInterval(poll, 5000);

    return () => {
      active = false;
      clearInterval(id);
    };
  }, [setConnectionStatus]);

  return { status: connectionStatus, version };
}
