'use client';

import { useState, useEffect } from 'react';

export interface OfflineStatus {
  isOnline: boolean;
  isOffline: boolean;
  wasOffline: boolean;
}

/**
 * Hook to detect online/offline status
 */
export function useOfflineStatus(): OfflineStatus {
  const [isOnline, setIsOnline] = useState(true);
  const [wasOffline, setWasOffline] = useState(false);

  useEffect(() => {
    // Check initial status
    setIsOnline(navigator.onLine);

    const handleOnline = () => {
      setIsOnline(true);
      if (wasOffline) {
        // Show reconnection message
        console.log('Connection restored');
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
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
    isOnline,
    isOffline: !isOnline,
    wasOffline,
  };
}

/**
 * Hook for enhanced error handling with retry logic
 */
export function useErrorHandler() {
  const [error, setError] = useState<Error | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [isRetrying, setIsRetrying] = useState(false);

  const handleError = (error: Error) => {
    setError(error);
    console.error('Error handled:', error);
  };

  const retry = async (fn: () => Promise<any>, maxRetries = 3) => {
    if (retryCount >= maxRetries) {
      throw new Error(`Max retries (${maxRetries}) exceeded`);
    }

    setIsRetrying(true);
    try {
      const result = await fn();
      setError(null);
      setRetryCount(0);
      return result;
    } catch (err) {
      setRetryCount(prev => prev + 1);
      setError(err as Error);
      throw err;
    } finally {
      setIsRetrying(false);
    }
  };

  const clearError = () => {
    setError(null);
    setRetryCount(0);
  };

  return {
    error,
    retryCount,
    isRetrying,
    handleError,
    retry,
    clearError,
  };
}