import { useCallback, useEffect, useRef, useState } from 'react';

export function useScreenWakeLock(active: boolean) {
  const sentinelRef = useRef<WakeLockSentinel | null>(null);
  const [isSupported] = useState<boolean>(() => {
    if (typeof navigator === 'undefined') return false;
    return 'wakeLock' in navigator;
  });
  const [isLocked, setIsLocked] = useState(false);

  const releaseWakeLock = useCallback(async () => {
    const sentinel = sentinelRef.current;
    sentinelRef.current = null;
    if (sentinel) {
      try {
        await sentinel.release();
      } catch {
        // Ignore release errors when document is already hidden/unloaded
      }
    }
    setIsLocked(false);
  }, []);

  const requestWakeLock = useCallback(async () => {
    if (!('wakeLock' in navigator)) return;

    try {
      if (sentinelRef.current) return;
      const sentinel = await navigator.wakeLock.request('screen');
      sentinelRef.current = sentinel;
      setIsLocked(true);

      sentinel.addEventListener('release', () => {
        sentinelRef.current = null;
        setIsLocked(false);
      });
    } catch {
      setIsLocked(false);
    }
  }, []);

  useEffect(() => {
    if (!active || !isSupported) {
      void releaseWakeLock();
      return;
    }

    void requestWakeLock();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && active) {
        void requestWakeLock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      void releaseWakeLock();
    };
  }, [active, isSupported, requestWakeLock, releaseWakeLock]);

  return { isSupported, isLocked };
}
