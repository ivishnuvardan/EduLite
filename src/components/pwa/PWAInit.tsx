'use client';

import { useEffect } from 'react';

/**
 * PWA Initialization Component
 * Registers service worker and handles PWA functionality
 */
export function PWAInit() {
  useEffect(() => {
    // Only load PWA features if supported and in production
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    // Lazy load PWA functionality
    import('@/lib/pwa').then(({ registerServiceWorker }) => {
      registerServiceWorker();
    });

    // Handle app updates
    const handleAppUpdate = () => {
      console.log('App update available');
      // You can show a toast notification here
    };

    window.addEventListener('app-update-available', handleAppUpdate);

    return () => {
      window.removeEventListener('app-update-available', handleAppUpdate);
    };
  }, []);

  return null; // This component doesn't render anything
}