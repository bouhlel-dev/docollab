import { useEffect, useState } from 'react';

function currentStatus(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine;
}

/**
 * Tracks the browser's network state. `offline`/`online` events are not
 * perfectly reliable on their own, but they are the only signal available
 * before a request fails, and pairing them with provider status covers the
 * common "server is unreachable" case too.
 */
export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(currentStatus);

  useEffect(() => {
    const update = () => setOnline(currentStatus());
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    // Catch a change that happened between first render and subscription.
    update();
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  return online;
}
