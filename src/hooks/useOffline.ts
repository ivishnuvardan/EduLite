'use client';

import { useState, useEffect } from 'react';

export interface OfflineState {
  isOffline: boolean;
  isOnline: boolean;
  wasOffline: boolean;
}

export function useOffline(): OfflineState {
  const [isOffline, setIsOffline] = useState(false);
  const [wasOffline, setWasOffline] = useState(false);

  useEffect(() => {
    // Initial state
    setIsOffline(!navigator.onLine);

    const handleOnline = () => {
      setIsOffline(false);
      // Keep track that we were offline for reconnection logic
      if (wasOffline) {
        console.log('Connection restored');
        // You can trigger data refetch here
      }
    };

    const handleOffline = () => {
      setIsOffline(true);
      setWasOffline(true);
      console.log('Connection lost');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [wasOffline]);

  return {
    isOffline,
    isOnline: !isOffline,
    wasOffline,
  };
}

// Hook for handling offline-aware operations
export function useOfflineAware() {
  const { isOffline, isOnline, wasOffline } = useOffline();

  const executeWhenOnline = (callback: () => void | Promise<void>) => {
    if (isOnline) {
      callback();
    } else {
      console.warn('Operation queued - device is offline');
      // You could implement a queue here for offline operations
    }
  };

  const showOfflineMessage = () => {
    return isOffline ? 'You are currently offline. Some features may be limited.' : null;
  };

  return {
    isOffline,
    isOnline,
    wasOffline,
    executeWhenOnline,
    showOfflineMessage,
  };
}