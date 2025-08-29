'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { createClient } from '@/lib/supabase-client';
import { useConnectionStatus } from '@/hooks/useRealtime';

interface RealtimeContextType {
  isConnected: boolean;
  connectionError: string | null;
  lastUpdate: Date | null;
  subscriptions: Map<string, any>;
  subscribe: (config: RealtimeSubscriptionConfig) => string;
  unsubscribe: (subscriptionId: string) => void;
  reconnect: () => void;
}

interface RealtimeSubscriptionConfig {
  table: string;
  event?: 'INSERT' | 'UPDATE' | 'DELETE' | '*';
  filter?: string;
  queryKeys?: string[];
  onUpdate?: (payload: any) => void;
  showNotifications?: boolean;
}

const RealtimeContext = createContext<RealtimeContextType | null>(null);

export function useRealtimeContext() {
  const context = useContext(RealtimeContext);
  if (!context) {
    throw new Error('useRealtimeContext must be used within a RealtimeProvider');
  }
  return context;
}

interface RealtimeProviderProps {
  children: React.ReactNode;
}

export function RealtimeProvider({ children }: RealtimeProviderProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { isOnline } = useConnectionStatus();
  
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [subscriptions] = useState(new Map<string, any>());
  const [supabase] = useState(() => createClient());

  // Auto-reconnect when coming back online
  useEffect(() => {
    if (isOnline && !isConnected && subscriptions.size > 0) {
      console.log('Network restored, attempting to reconnect real-time subscriptions');
      reconnect();
    }
  }, [isOnline, isConnected, subscriptions.size]);

  const subscribe = (config: RealtimeSubscriptionConfig): string => {
    if (!user) {
      console.warn('Cannot subscribe to real-time updates without authenticated user');
      return '';
    }

    const subscriptionId = `${config.table}-${Date.now()}-${Math.random()}`;
    
    try {
      const subscription = supabase
        .channel(`realtime-${subscriptionId}`)
        .on(
          'postgres_changes' as any,
          {
            event: config.event || '*',
            schema: 'public',
            table: config.table,
            filter: config.filter,
          },
          (payload: any) => {
            console.log(`Real-time update for ${config.table}:`, payload);
            
            setLastUpdate(new Date());
            
            // Handle custom update callback
            config.onUpdate?.(payload);
            
            // Show notifications if enabled
            if (config.showNotifications) {
              const eventType = payload.eventType?.toLowerCase() || 'updated';
              const tableName = config.table.slice(0, -1); // Remove 's' from table name
              
              toast({
                title: `${tableName.charAt(0).toUpperCase() + tableName.slice(1)} ${eventType}`,
                description: `A ${tableName} record has been ${eventType}.`,
                duration: 3000,
              });
            }
            
            // Invalidate related queries
            if (config.queryKeys) {
              config.queryKeys.forEach(queryKey => {
                queryClient.invalidateQueries({ queryKey: [queryKey] });
              });
            }
            
            // Invalidate dashboard stats for any data change
            queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
          }
        )
        .subscribe((status) => {
          console.log(`Subscription ${subscriptionId} status:`, status);
          
          if (status === 'SUBSCRIBED') {
            setIsConnected(true);
            setConnectionError(null);
          } else if (status === 'CHANNEL_ERROR') {
            setIsConnected(false);
            setConnectionError('Failed to connect to real-time updates');
          } else if (status === 'TIMED_OUT') {
            setIsConnected(false);
            setConnectionError('Real-time connection timed out');
          } else if (status === 'CLOSED') {
            setIsConnected(false);
          }
        });

      subscriptions.set(subscriptionId, subscription);
      return subscriptionId;
    } catch (error) {
      console.error('Failed to create real-time subscription:', error);
      setConnectionError('Failed to create subscription');
      return '';
    }
  };

  const unsubscribe = (subscriptionId: string) => {
    const subscription = subscriptions.get(subscriptionId);
    if (subscription) {
      supabase.removeChannel(subscription);
      subscriptions.delete(subscriptionId);
      
      // Update connection status if no more subscriptions
      if (subscriptions.size === 0) {
        setIsConnected(false);
      }
    }
  };

  const reconnect = () => {
    console.log('Reconnecting real-time subscriptions...');
    
    // Clear existing subscriptions
    subscriptions.forEach((subscription) => {
      supabase.removeChannel(subscription);
    });
    subscriptions.clear();
    
    setIsConnected(false);
    setConnectionError(null);
    
    // Trigger re-subscription by components
    window.dispatchEvent(new CustomEvent('realtime-reconnect'));
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      subscriptions.forEach((subscription) => {
        supabase.removeChannel(subscription);
      });
      subscriptions.clear();
    };
  }, [subscriptions, supabase]);

  const contextValue: RealtimeContextType = {
    isConnected,
    connectionError,
    lastUpdate,
    subscriptions,
    subscribe,
    unsubscribe,
    reconnect,
  };

  return (
    <RealtimeContext.Provider value={contextValue}>
      {children}
    </RealtimeContext.Provider>
  );
}

// Hook for easy real-time subscription management
export function useRealtimeSubscription(config: RealtimeSubscriptionConfig) {
  const { subscribe, unsubscribe } = useRealtimeContext();
  const [subscriptionId, setSubscriptionId] = useState<string>('');

  useEffect(() => {
    const id = subscribe(config);
    setSubscriptionId(id);

    // Listen for reconnect events
    const handleReconnect = () => {
      if (id) {
        unsubscribe(id);
        const newId = subscribe(config);
        setSubscriptionId(newId);
      }
    };

    window.addEventListener('realtime-reconnect', handleReconnect);

    return () => {
      if (id) {
        unsubscribe(id);
      }
      window.removeEventListener('realtime-reconnect', handleReconnect);
    };
  }, [subscribe, unsubscribe]);

  return subscriptionId;
}