import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { toast } from './toast.js';

/** Load data from the server, and reload it whenever the path changes. */
export function useData(path, initial = []) {
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(true);
  const latest = useRef(path);
  latest.current = path;

  const reload = useCallback(async () => {
    if (!path) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const result = await api(path);
      if (latest.current === path) setData(result);
    } catch (error) {
      toast(error.message, 'bad');
    } finally {
      setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    reload();
  }, [reload]);

  return [data, reload, loading];
}

/** USB and Bluetooth barcode scanners type very fast and press Enter. Catch that anywhere on the screen. */
export function useScanner(onScan) {
  const handler = useRef(onScan);
  handler.current = onScan;

  useEffect(() => {
    let buffer = '';
    let lastKey = 0;
    const onKey = (event) => {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName) || event.ctrlKey || event.metaKey || event.altKey) return;
      const now = performance.now();
      if (now - lastKey > 80) buffer = '';
      lastKey = now;
      if (event.key === 'Enter') {
        if (buffer.length >= 3) {
          event.preventDefault();
          handler.current(buffer);
        }
        buffer = '';
      } else if (event.key.length === 1) {
        buffer += event.key;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

/** The part of the address after "#/". */
export function useHashRoute() {
  const read = () => window.location.hash.replace(/^#\/?/, '');
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onChange = () => {
      setRoute(read());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

export const go = (route) => {
  window.location.hash = '#/' + route;
};
