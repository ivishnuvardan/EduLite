'use client';

import React, { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Wifi, 
  WifiOff, 
  RefreshCw, 
  AlertCircle, 
  CheckCircle,
  Clock,
  Activity
} from 'lucide-react';
import { useRealtimeContext } from './RealtimeProvider';
import { useConnectionStatus } from '@/hooks/useRealtime';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';

interface ConnectionStatusProps {
  className?: string;
  showDetails?: boolean;
  compact?: boolean;
}

export function ConnectionStatus({ 
  className, 
  showDetails = false, 
  compact = false 
}: ConnectionStatusProps): JSX.Element {
  const { isConnected, connectionError, lastUpdate, reconnect } = useRealtimeContext();
  const { isOnline, lastSeen } = useConnectionStatus();
  const [isReconnecting, setIsReconnecting] = useState(false);

  const handleReconnect = async () => {
    setIsReconnecting(true);
    try {
      await reconnect();
      // Wait a moment for reconnection to complete
      setTimeout(() => setIsReconnecting(false), 2000);
    } catch (error) {
      console.error('Reconnection failed:', error);
      setIsReconnecting(false);
    }
  };

  // Determine overall connection status
  const getConnectionStatus = () => {
    if (!isOnline) return 'offline';
    if (connectionError) return 'error';
    if (isConnected) return 'connected';
    return 'connecting';
  };

  const status = getConnectionStatus();

  // Status configurations
  const statusConfig = {
    connected: {
      icon: CheckCircle,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      borderColor: 'border-green-200',
      badge: 'default' as const,
      label: 'Connected',
      description: 'Real-time updates active'
    },
    connecting: {
      icon: Activity,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-50',
      borderColor: 'border-yellow-200',
      badge: 'secondary' as const,
      label: 'Connecting',
      description: 'Establishing connection...'
    },
    error: {
      icon: AlertCircle,
      color: 'text-red-600',
      bgColor: 'bg-red-50',
      borderColor: 'border-red-200',
      badge: 'destructive' as const,
      label: 'Error',
      description: connectionError || 'Connection failed'
    },
    offline: {
      icon: WifiOff,
      color: 'text-gray-600',
      bgColor: 'bg-gray-50',
      borderColor: 'border-gray-200',
      badge: 'secondary' as const,
      label: 'Offline',
      description: 'No internet connection'
    }
  };

  const config = statusConfig[status];
  const Icon = config.icon;

  if (compact) {
    return (
      <div className={cn("flex items-center gap-2", className)}>
        <Icon className={cn("h-4 w-4", config.color)} />
        <Badge variant={config.badge} className="text-xs">
          {config.label}
        </Badge>
        {(status === 'error' || status === 'offline') && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReconnect}
            disabled={isReconnecting}
            className="h-6 px-2"
          >
            <RefreshCw className={cn("h-3 w-3", isReconnecting && "animate-spin")} />
          </Button>
        )}
      </div>
    );
  }

  return (
    <Card className={cn("w-full", config.bgColor, config.borderColor, className)}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={cn("p-2 rounded-full", config.bgColor)}>
              <Icon className={cn("h-5 w-5", config.color)} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-medium">{config.label}</span>
                <Badge variant={config.badge} className="text-xs">
                  Real-time
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                {config.description}
              </p>
            </div>
          </div>

          {(status === 'error' || status === 'offline') && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleReconnect}
              disabled={isReconnecting}
            >
              <RefreshCw className={cn("mr-2 h-4 w-4", isReconnecting && "animate-spin")} />
              {isReconnecting ? 'Reconnecting...' : 'Reconnect'}
            </Button>
          )}
        </div>

        {showDetails && (
          <div className="mt-4 pt-4 border-t border-border/50">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="flex items-center gap-2">
                <Wifi className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Network:</span>
                <Badge variant={isOnline ? "default" : "secondary"} className="text-xs">
                  {isOnline ? 'Online' : 'Offline'}
                </Badge>
              </div>
              
              {lastUpdate && (
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Last update:</span>
                  <span className="text-xs">
                    {formatDistanceToNow(lastUpdate, { addSuffix: true })}
                  </span>
                </div>
              )}
              
              {!isOnline && lastSeen && (
                <div className="flex items-center gap-2 col-span-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Last seen:</span>
                  <span className="text-xs">
                    {formatDistanceToNow(lastSeen, { addSuffix: true })}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Minimal status indicator for headers/navigation
export function ConnectionIndicator({ className }: { className?: string }) {
  const { isConnected, connectionError } = useRealtimeContext();
  const { isOnline } = useConnectionStatus();

  const getStatus = () => {
    if (!isOnline) return 'offline';
    if (connectionError) return 'error';
    if (isConnected) return 'connected';
    return 'connecting';
  };

  const status = getStatus();
  
  const statusColors = {
    connected: 'bg-green-500',
    connecting: 'bg-yellow-500 animate-pulse',
    error: 'bg-red-500',
    offline: 'bg-gray-400'
  };

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div 
        className={cn(
          "w-2 h-2 rounded-full",
          statusColors[status]
        )}
        title={`Real-time status: ${status}`}
      />
      <span className="text-xs text-muted-foreground capitalize">
        {status}
      </span>
    </div>
  );
}