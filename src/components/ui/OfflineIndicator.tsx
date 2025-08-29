'use client';

import React from 'react';
import { WifiOff, Wifi, AlertTriangle } from 'lucide-react';
import { useOffline } from '@/hooks/useOffline';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';

interface OfflineIndicatorProps {
  variant?: 'badge' | 'alert' | 'icon';
  className?: string;
}

export function OfflineIndicator({ variant = 'badge', className }: OfflineIndicatorProps) {
  const { isOffline, isOnline } = useOffline();

  if (isOnline) {
    return null; // Don't show anything when online
  }

  switch (variant) {
    case 'icon':
      return (
        <div className={`flex items-center text-destructive ${className}`}>
          <WifiOff className="h-4 w-4" />
        </div>
      );

    case 'alert':
      return (
        <Alert variant="destructive" className={className}>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            You are currently offline. Some features may be limited until your connection is restored.
          </AlertDescription>
        </Alert>
      );

    case 'badge':
    default:
      return (
        <Badge variant="destructive" className={`flex items-center gap-1 ${className}`}>
          <WifiOff className="h-3 w-3" />
          Offline
        </Badge>
      );
  }
}

// Connection status indicator (shows both online/offline)
export function ConnectionStatus({ className }: { className?: string }) {
  const { isOffline, isOnline } = useOffline();

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {isOnline ? (
        <Badge variant="secondary" className="flex items-center gap-1">
          <Wifi className="h-3 w-3 text-green-600" />
          Online
        </Badge>
      ) : (
        <Badge variant="destructive" className="flex items-center gap-1">
          <WifiOff className="h-3 w-3" />
          Offline
        </Badge>
      )}
    </div>
  );
}