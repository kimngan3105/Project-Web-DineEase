import { useEffect, useRef, useState } from 'react';
import { USE_MOCK } from '../api/client.js';

export function useOrderStream(onEvent, enabled = true) {
  const handler = useRef(onEvent);
  const [live, setLive] = useState(false);

  useEffect(() => {
    handler.current = onEvent;
  });

  useEffect(() => {
    if (USE_MOCK || !enabled || typeof EventSource === 'undefined') return undefined;
    const source = new EventSource('/api/v1/orders/stream', { withCredentials: true });
    source.addEventListener('ready', () => setLive(true));
    source.addEventListener('order', (e) => {
      try {
        handler.current?.(JSON.parse(e.data));
      } catch {
        handler.current?.(null);
      }
    });
    source.onerror = () => setLive(false);
    return () => {
      source.close();
      setLive(false);
    };
  }, [enabled]);

  return live;
}
