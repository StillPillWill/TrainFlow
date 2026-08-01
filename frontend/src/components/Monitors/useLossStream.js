// useLossStream — Sliding window hook for real-time loss charting
// Accepts data array from metrics.lossHistory, returns { labels, values }

import { useState, useRef, useMemo } from 'react';

const WINDOW_SIZE = 100;

function extractValue(point) {
  if (typeof point === 'number') return point;
  if (point && typeof point === 'object' && 'loss' in point) return point.loss;
  return 0;
}

export default function useLossStream(data) {
  const bufferRef = useRef([]);
  const offsetRef = useRef(0);
  const [tick, setTick] = useState(0);

  // Append new points without re-rendering — the ref holds the mutable buffer
  if (data && data.length > 0) {
    const buf = bufferRef.current;
    const prevLen = buf.length;
    let changed = false;

    for (let i = 0; i < data.length; i++) {
      const val = extractValue(data[i]);
      if (buf.length < WINDOW_SIZE) {
        buf.push(val);
        changed = true;
      } else {
        // Shift left and push — only for overflow
        buf.shift();
        buf.push(val);
        changed = true;
        offsetRef.current += 1;
      }
    }

    // Only trigger re-render if buffer contents actually changed
    if (changed && buf.length > 0) {
      // Compare last value to detect real changes (avoids re-render on same ref object)
      if (buf.length !== prevLen || buf[buf.length - 1] !== buf[prevLen - 1]) {
        setTick((t) => t + 1);
      }
    }
  }

  const result = useMemo(() => {
    const buf = bufferRef.current;
    const offset = offsetRef.current;
    return {
      labels: buf.map((_, i) => offset + i),
      values: [...buf],
    };
  }, [tick]);

  return result;
}
