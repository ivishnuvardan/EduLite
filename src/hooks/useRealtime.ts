'use client';

import { useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase-client';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

export interface RealtimeConfig {
  table: string;
  event?: 'INSERT' | 'UPDATE' | 'DELETE' | '*';
  filter?: string;
  queryKeys?: string[]; // Query keys to invalidate on changes
  onInsert?: (payload: any) => void;
  onUpdate?: (payload: any) => void;
  onDelete?: (payload: any) => void;
  showNotifications?: boolean;
}

/**
 * Hook for real-time database subscriptions
 */
export function useRealtime(config: RealtimeConfig) {
  const supabase = createClient();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const subscriptionRef = useRef<any>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  useEffect(() => {
    const {
      table,
      event = '*',
      filter,
      queryKeys = [],
      onInsert,
      onUpdate,
      onDelete,
      showNotifications = false,
    } = config;

    // Create subscription
    const subscription = supabase
      .channel(`realtime-${table}`)
      .on(
        'postgres_changes' as any,
        {
          event,
          schema: 'public',
          table,
          filter,
        },
        (payload: any) => {
          console.log('Realtime update:', payload);

          // Handle different event types
          switch (payload.eventType) {
            case 'INSERT':
              onInsert?.(payload);
              if (showNotifications) {
                toast({
                  title: 'New Record Added',
                  description: `A new ${table.slice(0, -1)} has been added.`,
                });
              }
              break;

            case 'UPDATE':
              onUpdate?.(payload);
              if (showNotifications) {
                toast({
                  title: 'Record Updated',
                  description: `A ${table.slice(0, -1)} has been updated.`,
                });
              }
              break;

            case 'DELETE':
              onDelete?.(payload);
              if (showNotifications) {
                toast({
                  title: 'Record Deleted',
                  description: `A ${table.slice(0, -1)} has been deleted.`,
                  variant: 'destructive',
                });
              }
              break;
          }

          // Invalidate related queries
          queryKeys.forEach(queryKey => {
            queryClient.invalidateQueries({ queryKey: [queryKey] });
          });
        }
      )
      .subscribe((status) => {
        console.log('Realtime subscription status:', status);
        
        if (status === 'SUBSCRIBED') {
          setIsConnected(true);
          setConnectionError(null);
        } else if (status === 'CHANNEL_ERROR') {
          setIsConnected(false);
          setConnectionError('Failed to connect to real-time updates');
        } else if (status === 'TIMED_OUT') {
          setIsConnected(false);
          setConnectionError('Real-time connection timed out');
        }
      });

    subscriptionRef.current = subscription;

    // Cleanup subscription
    return () => {
      if (subscriptionRef.current) {
        supabase.removeChannel(subscriptionRef.current);
        subscriptionRef.current = null;
      }
    };
  }, [config, queryClient, supabase, toast]);

  return {
    isConnected,
    connectionError,
    disconnect: () => {
      if (subscriptionRef.current) {
        supabase.removeChannel(subscriptionRef.current);
        subscriptionRef.current = null;
        setIsConnected(false);
      }
    },
  };
}

/**
 * Hook for real-time applications updates
 */
export function useRealtimeApplications() {
  return useRealtime({
    table: 'applications',
    queryKeys: ['applications', 'dashboard-stats'],
    showNotifications: true,
    onUpdate: (payload) => {
      console.log('Application updated:', payload.new);
    },
  });
}

/**
 * Hook for real-time student updates
 */
export function useRealtimeStudents() {
  return useRealtime({
    table: 'students',
    queryKeys: ['students', 'dashboard-stats'],
    showNotifications: true,
  });
}

/**
 * Hook for real-time leads updates
 */
export function useRealtimeLeads() {
  return useRealtime({
    table: 'leads',
    queryKeys: ['leads', 'dashboard-stats'],
    showNotifications: true,
  });
}

/**
 * Hook for real-time fee updates
 */
export function useRealtimeFees() {
  return useRealtime({
    table: 'student_fees',
    queryKeys: ['fees', 'financial-reports'],
    showNotifications: true,
  });
}

/**
 * Hook for connection status monitoring
 */
export function useConnectionStatus() {
  const [isOnline, setIsOnline] = useState(true);
  const [lastSeen, setLastSeen] = useState<Date>(new Date());

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setLastSeen(new Date());
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    // Check initial status
    setIsOnline(navigator.onLine);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Periodic connectivity check
    const interval = setInterval(() => {
      if (navigator.onLine) {
        setLastSeen(new Date());
      }
    }, 30000); // Check every 30 seconds

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
    };
  }, []);

  return {
    isOnline,
    isOffline: !isOnline,
    lastSeen,
  };
}