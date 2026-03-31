import { useEffect, useRef, useState } from 'react';
import api, { getAccessToken } from '@/lib/api';

interface UseRealtimeFeedOptions {
  enabled?: boolean;
  onEvent?: (event: { type: string; payload: unknown; sentAt: string }) => void;
}

const buildStreamUrl = (token: string) => {
  const basePath = api.defaults.baseURL || '/api';
  const url = new URL(basePath, typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000');
  url.pathname = `${url.pathname.replace(/\/$/, '')}/realtime/stream`;
  url.searchParams.set('token', token);
  return url.toString();
};

export function useRealtimeFeed({ enabled = true, onEvent }: UseRealtimeFeedOptions = {}) {
  const [connected, setConnected] = useState(false);
  const offlineTimerRef = useRef<number | null>(null);
  const onEventRef = useRef(onEvent);

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') {
      return undefined;
    }

    const token = getAccessToken();

    if (!token) {
      return undefined;
    }

    const eventSource = new EventSource(buildStreamUrl(token));
    const clearOfflineTimer = () => {
      if (offlineTimerRef.current) {
        window.clearTimeout(offlineTimerRef.current);
        offlineTimerRef.current = null;
      }
    };

    eventSource.onopen = () => {
      clearOfflineTimer();
      setConnected(true);
    };

    eventSource.onerror = () => {
      clearOfflineTimer();
      offlineTimerRef.current = window.setTimeout(() => {
        setConnected(false);
      }, 4000);
    };

    const handleMessage = (event: MessageEvent) => {
      try {
        const parsed = JSON.parse(event.data) as { type: string; payload: unknown; sentAt: string };
        onEventRef.current?.(parsed);
      } catch {
        // Ignore malformed server messages and wait for the next event.
      }
    };

    ['realtime.connected', 'task.changed', 'task.reordered', 'category.changed', 'activity.logged', 'task.reminder-sent']
      .forEach((eventName) => eventSource.addEventListener(eventName, handleMessage));

    return () => {
      clearOfflineTimer();
      setConnected(false);
      eventSource.close();
    };
  }, [enabled]);

  return {
    connected,
  };
}
