import { useEffect, useRef, useState } from 'react';
import { api, ApiError } from './api';

/** Fetch `path` now and every `intervalMs`, pausing while the tab is hidden. */
export function usePolling<T>(path: string, intervalMs: number) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [updated, setUpdated] = useState<Date | null>(null);
  const requestId = useRef(0);

  useEffect(() => {
    let timer: number | undefined;

    async function load() {
      const id = ++requestId.current;
      try {
        const res = await api<T>(path);
        if (id !== requestId.current) return; // a newer request started: drop this one
        setData(res);
        setError('');
        setUpdated(new Date());
      } catch (err) {
        if (id !== requestId.current) return;
        setError(err instanceof ApiError ? err.message : 'Could not load data.');
      }
    }

    const start = () => { timer = window.setInterval(load, intervalMs); };
    const stop = () => { window.clearInterval(timer); timer = undefined; };
    const onVisibility = () => {
      if (document.hidden) stop();
      else { load(); if (timer === undefined) start(); }
    };

    load();
    if (!document.hidden) start();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stop();
      requestId.current++; // ignore any request still in flight after unmount
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [path, intervalMs]);

  return { data, error, updated };
}