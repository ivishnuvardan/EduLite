'use client';

import React from 'react';
import { Wifi, WifiOff, AlertTriangle } from 'lucide-react';
import { useOffline } from '@/hooks/useOffline';
import { useConnectionStatus } from '@/hooks/useRealtime';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface ConnectionStatusProps {
  showLabel?: boolean;
  className?: string;
}

export function ConnectionStatus({ showLabel = false, className }: ConnectionStatusProps) {
  const { isOffline } = useOffline();
  const { isOnline, lastSeen } = useConnectionStatus();

  const getStatusInfo = () => {
    if (isOffline) {
      return {
        icon: WifiOff,
        label: 'Offline',
        variant: 'destructive' as const,
        tooltip: 'You are currently offline. Some features may be limited.',
      };
    }

    if (isOnline) {
      return {
        icon: Wifi,
        label: 'Online',
        variant: 'secondary' as const,
        tooltip: `Connected - Last seen: ${lastSeen.toLocaleTimeString()}`,
      };
    }

    return {
      icon: AlertTriangle,
      label: 'Connecting',
      variant: 'outline' as const,
      tooltip: 'Attempting to connect...',
    };
  };

  const { icon: Icon, label, variant, tooltip } = getStatusInfo();

  const content = (
    <Badge variant={variant} className={`flex items-center gap-1 ${className}`}>
      <Icon className="h-3 w-3" />
      {showLabel && <span className="text-xs">{label}</span>}
    </Badge>
  );

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          {content}
        </TooltipTrigger>
        <TooltipContent>
          <p>{tooltip}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}