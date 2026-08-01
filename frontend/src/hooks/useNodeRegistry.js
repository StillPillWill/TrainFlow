import { useState, useEffect } from 'react';

export default function useNodeRegistry() {
  const [schema, setSchema] = useState({ nodeTypes: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch('/api/nodes')
      .then((res) => {
        if (!res.ok) throw new Error(`GET /api/nodes ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (!cancelled) setSchema(data);
      })
      .catch((err) => {
        console.error('useNodeRegistry: fetch failed', err);
        if (!cancelled) setError(err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  const getNodeType = (typeId) =>
    (schema.nodeTypes || []).find((t) => t.id === typeId) || null;

  return { schema, loading, error, getNodeType };
}
