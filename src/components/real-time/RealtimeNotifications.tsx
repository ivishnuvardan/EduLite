'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { 
  Bell, 
  BellOff, 
  X, 
  Users, 
  FileText, 
  DollarSign, 
  BookOpen,
  AlertCircle,
  CheckCircle,
  Info,
  Trash2
} from 'lucide-react';
import { useRealtimeSubscription } from './RealtimeProvider';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';

interface RealtimeNotification {
  id: string;
  type: 'student' | 'application' | 'fee' | 'course' | 'system';
  event: 'INSERT' | 'UPDATE' | 'DELETE';
  title: string;
  message: string;
  timestamp: Date;
  data?: any;
  read?: boolean;
  priority?: 'low' | 'medium' | 'high';
}

interface RealtimeNotificationsProps {
  className?: string;
  maxNotifications?: number;
  showToasts?: boolean;
}

export function RealtimeNotifications({ 
  className, 
  maxNotifications = 50,
  showToasts = true 
}: RealtimeNotificationsProps) {
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<RealtimeNotification[]>([]);
  const [isEnabled, setIsEnabled] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  // Create notification from real-time payload
  const createNotification = useCallback((payload: any, table: string): RealtimeNotification => {
    const timestamp = new Date();
    const eventType = payload.eventType as 'INSERT' | 'UPDATE' | 'DELETE';
    
    const notificationMap = {
      students: {
        type: 'student' as const,
        icon: Users,
        INSERT: { title: 'New Student', message: 'A new student has been added to the system.' },
        UPDATE: { title: 'Student Updated', message: 'Student information has been modified.' },
        DELETE: { title: 'Student Removed', message: 'A student record has been deleted.' }
      },
      applications: {
        type: 'application' as const,
        icon: FileText,
        INSERT: { title: 'New Application', message: 'A new application has been submitted.' },
        UPDATE: { title: 'Application Updated', message: 'An application status has been changed.' },
        DELETE: { title: 'Application Removed', message: 'An application has been deleted.' }
      },
      student_fees: {
        type: 'fee' as const,
        icon: DollarSign,
        INSERT: { title: 'New Fee Record', message: 'A new fee has been created.' },
        UPDATE: { title: 'Fee Updated', message: 'Fee payment status has been updated.' },
        DELETE: { title: 'Fee Removed', message: 'A fee record has been deleted.' }
      },
      courses: {
        type: 'course' as const,
        icon: BookOpen,
        INSERT: { title: 'New Course', message: 'A new course has been added.' },
        UPDATE: { title: 'Course Updated', message: 'Course information has been modified.' },
        DELETE: { title: 'Course Removed', message: 'A course has been deleted.' }
      }
    };

    const config = notificationMap[table as keyof typeof notificationMap];
    const eventConfig = config?.[eventType];

    return {
      id: `${table}-${eventType}-${timestamp.getTime()}`,
      type: config?.type || 'system',
      event: eventType,
      title: eventConfig?.title || `${table} ${eventType}`,
      message: eventConfig?.message || `A ${table} record has been ${eventType.toLowerCase()}.`,
      timestamp,
      data: payload,
      read: false,
      priority: eventType === 'DELETE' ? 'high' : 'medium'
    };
  }, []);

  // Handle real-time updates
  const handleRealtimeUpdate = useCallback((payload: any, table: string) => {
    if (!isEnabled) return;

    const notification = createNotification(payload, table);
    
    setNotifications(prev => {
      const updated = [notification, ...prev].slice(0, maxNotifications);
      return updated;
    });

    setUnreadCount(prev => prev + 1);

    // Show toast notification
    if (showToasts) {
      const config = {
        students: { icon: Users, color: 'text-blue-600' },
        applications: { icon: FileText, color: 'text-green-600' },
        student_fees: { icon: DollarSign, color: 'text-yellow-600' },
        courses: { icon: BookOpen, color: 'text-purple-600' }
      };

      const tableConfig = config[table as keyof typeof config];
      
      toast({
        title: notification.title,
        description: notification.message,
        duration: 4000,
      });
    }
  }, [isEnabled, createNotification, maxNotifications, showToasts, toast]);

  // Subscribe to real-time updates for all major tables
  useRealtimeSubscription({
    table: 'students',
    onUpdate: (payload) => handleRealtimeUpdate(payload, 'students'),
    showNotifications: false // We handle notifications manually
  });

  useRealtimeSubscription({
    table: 'applications',
    onUpdate: (payload) => handleRealtimeUpdate(payload, 'applications'),
    showNotifications: false
  });

  useRealtimeSubscription({
    table: 'student_fees',
    onUpdate: (payload) => handleRealtimeUpdate(payload, 'student_fees'),
    showNotifications: false
  });

  useRealtimeSubscription({
    table: 'courses',
    onUpdate: (payload) => handleRealtimeUpdate(payload, 'courses'),
    showNotifications: false
  });

  // Mark notification as read
  const markAsRead = (notificationId: string) => {
    setNotifications(prev => 
      prev.map(n => 
        n.id === notificationId ? { ...n, read: true } : n
      )
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  // Mark all as read
  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
  };

  // Remove notification
  const removeNotification = (notificationId: string) => {
    setNotifications(prev => {
      const notification = prev.find(n => n.id === notificationId);
      const filtered = prev.filter(n => n.id !== notificationId);
      
      if (notification && !notification.read) {
        setUnreadCount(count => Math.max(0, count - 1));
      }
      
      return filtered;
    });
  };

  // Clear all notifications
  const clearAll = () => {
    setNotifications([]);
    setUnreadCount(0);
  };

  // Get icon for notification type
  const getNotificationIcon = (type: RealtimeNotification['type']) => {
    const icons = {
      student: Users,
      application: FileText,
      fee: DollarSign,
      course: BookOpen,
      system: AlertCircle
    };
    return icons[type] || AlertCircle;
  };

  // Get priority color
  const getPriorityColor = (priority: RealtimeNotification['priority']) => {
    const colors = {
      low: 'text-gray-500',
      medium: 'text-blue-500',
      high: 'text-red-500'
    };
    return colors[priority || 'medium'];
  };

  return (
    <Card className={cn("w-full max-w-md", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            <CardTitle className="text-lg">Live Updates</CardTitle>
            {unreadCount > 0 && (
              <Badge variant="destructive" className="text-xs">
                {unreadCount}
              </Badge>
            )}
          </div>
          
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsEnabled(!isEnabled)}
              className="h-8 w-8 p-0"
            >
              {isEnabled ? (
                <Bell className="h-4 w-4" />
              ) : (
                <BellOff className="h-4 w-4 text-muted-foreground" />
              )}
            </Button>
            
            {notifications.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearAll}
                className="h-8 w-8 p-0"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
        
        {unreadCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={markAllAsRead}
            className="w-full h-8 text-xs"
          >
            Mark all as read
          </Button>
        )}
      </CardHeader>

      <CardContent className="p-0">
        {notifications.length === 0 ? (
          <div className="p-6 text-center text-muted-foreground">
            <Bell className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No recent updates</p>
            <p className="text-xs">Real-time notifications will appear here</p>
          </div>
        ) : (
          <ScrollArea className="h-96">
            <div className="space-y-1 p-4">
              {notifications.map((notification, index) => {
                const Icon = getNotificationIcon(notification.type);
                
                return (
                  <div key={notification.id}>
                    <div
                      className={cn(
                        "flex items-start gap-3 p-3 rounded-lg cursor-pointer transition-colors",
                        notification.read 
                          ? "bg-muted/30 opacity-75" 
                          : "bg-muted/50 hover:bg-muted/70"
                      )}
                      onClick={() => !notification.read && markAsRead(notification.id)}
                    >
                      <div className={cn(
                        "p-1.5 rounded-full bg-background",
                        getPriorityColor(notification.priority)
                      )}>
                        <Icon className="h-4 w-4" />
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-sm font-medium truncate">
                            {notification.title}
                          </h4>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeNotification(notification.id);
                            }}
                            className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100"
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                        
                        <p className="text-xs text-muted-foreground mb-1">
                          {notification.message}
                        </p>
                        
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">
                            {formatDistanceToNow(notification.timestamp, { addSuffix: true })}
                          </span>
                          
                          <div className="flex items-center gap-1">
                            <Badge variant="outline" className="text-xs">
                              {notification.type}
                            </Badge>
                            {!notification.read && (
                              <div className="w-2 h-2 bg-blue-500 rounded-full" />
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {index < notifications.length - 1 && (
                      <Separator className="my-1" />
                    )}
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}

// Compact notification bell for navigation
export function NotificationBell({ className }: { className?: string }) {
  const [notifications, setNotifications] = useState<RealtimeNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Handle real-time updates (simplified version)
  const handleRealtimeUpdate = useCallback((payload: any, table: string) => {
    const notification: RealtimeNotification = {
      id: `${table}-${payload.eventType}-${Date.now()}`,
      type: table.includes('student') ? 'student' : 'system',
      event: payload.eventType,
      title: `${table} updated`,
      message: `A ${table} record has been modified.`,
      timestamp: new Date(),
      data: payload,
      read: false
    };
    
    setNotifications(prev => [notification, ...prev].slice(0, 10));
    setUnreadCount(prev => prev + 1);
  }, []);

  // Subscribe to updates
  useRealtimeSubscription({
    table: 'students',
    onUpdate: (payload) => handleRealtimeUpdate(payload, 'students'),
    showNotifications: false
  });

  return (
    <Button
      variant="ghost"
      size="sm"
      className={cn("relative", className)}
    >
      <Bell className="h-5 w-5" />
      {unreadCount > 0 && (
        <Badge 
          variant="destructive" 
          className="absolute -top-1 -right-1 h-5 w-5 p-0 text-xs flex items-center justify-center"
        >
          {unreadCount > 9 ? '9+' : unreadCount}
        </Badge>
      )}
    </Button>
  );
}