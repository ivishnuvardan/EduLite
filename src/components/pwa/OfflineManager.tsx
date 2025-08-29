'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { 
  Wifi, 
  WifiOff, 
  Download, 
  Upload, 
  Database,
  Clock,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  Trash2,
  HardDrive
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface OfflineAction {
  id: string;
  type: 'create' | 'update' | 'delete';
  entity: 'student' | 'lead' | 'application' | 'fee';
  data: any;
  timestamp: Date;
  synced: boolean;
  error?: string;
}

interface CacheInfo {
  name: string;
  size: number;
  lastUpdated: Date;
  itemCount: number;
}

interface OfflineManagerProps {
  className?: string;
}

export function OfflineManager({ className }: OfflineManagerProps) {
  const { toast } = useToast();
  const [isOnline, setIsOnline] = useState(true);
  const [offlineActions, setOfflineActions] = useState<OfflineAction[]>([]);
  const [cacheInfo, setCacheInfo] = useState<CacheInfo[]>([]);
  const [syncProgress, setSyncProgress] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [storageUsage, setStorageUsage] = useState({ used: 0, quota: 0 });

  // Monitor online/offline status
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      toast({
        title: 'Back Online',
        description: 'Connection restored. Syncing offline changes...',
      });
      syncOfflineActions();
    };

    const handleOffline = () => {
      setIsOnline(false);
      toast({
        title: 'Gone Offline',
        description: 'Working in offline mode. Changes will sync when connection is restored.',
        variant: 'destructive',
      });
    };

    // Set initial status
    setIsOnline(navigator.onLine);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [toast]);

  // Load offline data on component mount
  useEffect(() => {
    loadOfflineData();
    updateCacheInfo();
    updateStorageUsage();
  }, []);

  // Load offline actions from localStorage
  const loadOfflineData = () => {
    try {
      const stored = localStorage.getItem('offline-actions');
      if (stored) {
        const actions = JSON.parse(stored).map((action: any) => ({
          ...action,
          timestamp: new Date(action.timestamp)
        }));
        setOfflineActions(actions);
      }
    } catch (error) {
      console.error('Failed to load offline data:', error);
    }
  };

  // Save offline actions to localStorage
  const saveOfflineData = (actions: OfflineAction[]) => {
    try {
      localStorage.setItem('offline-actions', JSON.stringify(actions));
      setOfflineActions(actions);
    } catch (error) {
      console.error('Failed to save offline data:', error);
    }
  };

  // Add offline action
  const addOfflineAction = (action: Omit<OfflineAction, 'id' | 'timestamp' | 'synced'>) => {
    const newAction: OfflineAction = {
      ...action,
      id: `offline-${Date.now()}-${Math.random()}`,
      timestamp: new Date(),
      synced: false
    };

    const updatedActions = [...offlineActions, newAction];
    saveOfflineData(updatedActions);

    toast({
      title: 'Action Queued',
      description: 'Action saved for sync when connection is restored.',
    });
  };

  // Sync offline actions
  const syncOfflineActions = async () => {
    if (!isOnline || offlineActions.length === 0) return;

    setIsSyncing(true);
    setSyncProgress(0);

    const unsyncedActions = offlineActions.filter(action => !action.synced);
    let syncedCount = 0;

    for (const action of unsyncedActions) {
      try {
        // Simulate API call to sync action
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Mark as synced
        action.synced = true;
        syncedCount++;
        
        setSyncProgress((syncedCount / unsyncedActions.length) * 100);
      } catch (error) {
        action.error = 'Sync failed';
        console.error('Failed to sync action:', action, error);
      }
    }

    saveOfflineData(offlineActions);
    setIsSyncing(false);
    setSyncProgress(0);

    if (syncedCount > 0) {
      toast({
        title: 'Sync Complete',
        description: `Successfully synced ${syncedCount} offline action(s).`,
      });
    }
  };

  // Clear synced actions
  const clearSyncedActions = () => {
    const unsyncedActions = offlineActions.filter(action => !action.synced);
    saveOfflineData(unsyncedActions);
    
    toast({
      title: 'Cleared Synced Actions',
      description: 'Removed successfully synced actions from queue.',
    });
  };

  // Update cache information
  const updateCacheInfo = async () => {
    if ('caches' in window) {
      try {
        const cacheNames = await caches.keys();
        const cacheInfoPromises = cacheNames.map(async (name) => {
          const cache = await caches.open(name);
          const keys = await cache.keys();
          
          return {
            name,
            size: keys.length * 1024, // Rough estimate
            lastUpdated: new Date(),
            itemCount: keys.length
          };
        });

        const info = await Promise.all(cacheInfoPromises);
        setCacheInfo(info);
      } catch (error) {
        console.error('Failed to get cache info:', error);
      }
    }
  };

  // Update storage usage
  const updateStorageUsage = async () => {
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      try {
        const estimate = await navigator.storage.estimate();
        setStorageUsage({
          used: estimate.usage || 0,
          quota: estimate.quota || 0
        });
      } catch (error) {
        console.error('Failed to get storage usage:', error);
      }
    }
  };

  // Clear cache
  const clearCache = async (cacheName?: string) => {
    if ('caches' in window) {
      try {
        if (cacheName) {
          await caches.delete(cacheName);
        } else {
          const cacheNames = await caches.keys();
          await Promise.all(cacheNames.map(name => caches.delete(name)));
        }
        
        updateCacheInfo();
        updateStorageUsage();
        
        toast({
          title: 'Cache Cleared',
          description: cacheName ? `Cleared ${cacheName} cache` : 'Cleared all caches',
        });
      } catch (error) {
        toast({
          title: 'Clear Failed',
          description: 'Failed to clear cache',
          variant: 'destructive',
        });
      }
    }
  };

  // Format bytes
  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const unsyncedActions = offlineActions.filter(action => !action.synced);
  const syncedActions = offlineActions.filter(action => action.synced);
  const failedActions = offlineActions.filter(action => action.error);

  return (
    <div className={cn("space-y-6", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {isOnline ? (
            <Wifi className="h-8 w-8 text-green-600" />
          ) : (
            <WifiOff className="h-8 w-8 text-red-600" />
          )}
          <div>
            <h2 className="text-2xl font-bold">Offline Manager</h2>
            <p className="text-muted-foreground">
              Manage offline data and synchronization
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Badge variant={isOnline ? "default" : "destructive"}>
            {isOnline ? 'Online' : 'Offline'}
          </Badge>
          
          {isOnline && unsyncedActions.length > 0 && (
            <Button
              onClick={syncOfflineActions}
              disabled={isSyncing}
              size="sm"
            >
              <RefreshCw className={cn("h-4 w-4 mr-2", isSyncing && "animate-spin")} />
              Sync Now
            </Button>
          )}
        </div>
      </div>

      {/* Connection Status */}
      <Alert variant={isOnline ? "default" : "destructive"}>
        {isOnline ? (
          <CheckCircle className="h-4 w-4" />
        ) : (
          <AlertCircle className="h-4 w-4" />
        )}
        <AlertDescription>
          {isOnline 
            ? 'Connected to the internet. All features available.'
            : 'Working offline. Some features may be limited. Changes will sync when connection is restored.'
          }
        </AlertDescription>
      </Alert>

      {/* Sync Progress */}
      {isSyncing && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <RefreshCw className="h-5 w-5 animate-spin" />
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Syncing offline actions...</span>
                  <span className="text-sm text-muted-foreground">{Math.round(syncProgress)}%</span>
                </div>
                <Progress value={syncProgress} className="h-2" />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Offline Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Offline Actions
            </CardTitle>
            <CardDescription>
              Actions queued for synchronization
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-yellow-600">{unsyncedActions.length}</div>
                <div className="text-xs text-muted-foreground">Pending</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-green-600">{syncedActions.length}</div>
                <div className="text-xs text-muted-foreground">Synced</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-red-600">{failedActions.length}</div>
                <div className="text-xs text-muted-foreground">Failed</div>
              </div>
            </div>

            {offlineActions.length > 0 && (
              <>
                <Separator />
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {offlineActions.slice(-10).map((action) => (
                    <div key={action.id} className="flex items-center justify-between p-2 border rounded">
                      <div className="flex items-center gap-2">
                        {action.synced ? (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        ) : action.error ? (
                          <AlertCircle className="h-4 w-4 text-red-600" />
                        ) : (
                          <Clock className="h-4 w-4 text-yellow-600" />
                        )}
                        <div>
                          <div className="text-sm font-medium">
                            {action.type} {action.entity}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {action.timestamp.toLocaleString()}
                          </div>
                        </div>
                      </div>
                      <Badge variant={
                        action.synced ? "default" : 
                        action.error ? "destructive" : 
                        "secondary"
                      }>
                        {action.synced ? 'Synced' : action.error ? 'Failed' : 'Pending'}
                      </Badge>
                    </div>
                  ))}
                </div>

                {syncedActions.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={clearSyncedActions}
                    className="w-full"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Clear Synced Actions
                  </Button>
                )}
              </>
            )}

            {offlineActions.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                <Database className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No offline actions</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Storage & Cache */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HardDrive className="h-5 w-5" />
              Storage & Cache
            </CardTitle>
            <CardDescription>
              Local storage usage and cache management
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Storage Usage */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Storage Usage</span>
                <span className="text-sm text-muted-foreground">
                  {formatBytes(storageUsage.used)} / {formatBytes(storageUsage.quota)}
                </span>
              </div>
              <Progress 
                value={storageUsage.quota > 0 ? (storageUsage.used / storageUsage.quota) * 100 : 0} 
                className="h-2"
              />
            </div>

            <Separator />

            {/* Cache Information */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium">Cache Information</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => clearCache()}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Clear All
                </Button>
              </div>

              {cacheInfo.length > 0 ? (
                <div className="space-y-2">
                  {cacheInfo.map((cache) => (
                    <div key={cache.name} className="flex items-center justify-between p-2 border rounded">
                      <div>
                        <div className="text-sm font-medium">{cache.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {cache.itemCount} items • {formatBytes(cache.size)}
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => clearCache(cache.name)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4 text-muted-foreground">
                  <div className="text-sm">No cache data</div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}