'use client';

import React, { useState, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    Bell,
    BellRing,
    Check,
    CheckCheck,
    AlertCircle,
    RefreshCw,
    MoreHorizontal,
    Filter,
    Search
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    getNotificationsSecure,
    markNotificationAsReadSecure,
    markAllNotificationsAsReadSecure
} from '@/actions/notificationActions';
import type { PaginatedResult, Notification } from '@/types';
import { formatDistanceToNow } from 'date-fns';
import { useDebounce } from '@/hooks/useDebounce';

interface SecureNotificationCenterProps {
    initialData?: {
        notifications?: PaginatedResult<Notification>;
    };
}

export function SecureNotificationCenter({ initialData }: SecureNotificationCenterProps): JSX.Element {
    const [currentPage, setCurrentPage] = useState(1);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState<'all' | 'read' | 'unread'>('all');

    const debouncedSearchTerm = useDebounce(searchTerm, 300);
    const { toast } = useToast();
    const queryClient = useQueryClient();

    // Fetch notifications with secure API
    const {
        data: notificationsData,
        isLoading: isLoadingNotifications,
    } = useQuery({
        queryKey: ['notifications-secure', currentPage, debouncedSearchTerm, filterStatus],
        queryFn: async () => {
            return await getNotificationsSecure({
                page: currentPage,
                limit: 20,
                search: debouncedSearchTerm || undefined,
            });
        },
        initialData: initialData?.notifications,
        staleTime: 10000, // 10 seconds for notifications
        refetchOnWindowFocus: true,
        refetchInterval: 30000, // Refresh every 30 seconds
    });

    // Mark as read mutation
    const markAsReadMutation = useMutation<unknown, Error, string>({
        mutationFn: async (notificationId: string) => {
            return await markNotificationAsReadSecure(notificationId);
        },
        onSuccess: () => {
            toast({
                title: 'Notification Updated',
                description: 'Notification marked as read.',
            });
            queryClient.invalidateQueries({ queryKey: ['notifications-secure'] });
        },
        onError: (error: Error) => {
            toast({
                title: 'Update Failed',
                description: error.message || 'Failed to update notification.',
                variant: 'destructive',
            });
        },
    });

    // Mark all as read mutation
    const markAllAsReadMutation = useMutation<{count?: number}, Error, void>({
        mutationFn: async () => {
            return await markAllNotificationsAsReadSecure();
        },
        onSuccess: (data) => {
            toast({
                title: 'All Notifications Updated',
                description: `Marked ${data.count || 0} notifications as read.`,
            });
            queryClient.invalidateQueries({ queryKey: ['notifications-secure'] });
        },
        onError: (error: Error) => {
            toast({
                title: 'Update Failed',
                description: error.message || 'Failed to update notifications.',
                variant: 'destructive',
            });
        },
    });

    // Refresh data
    const refreshMutation = useMutation<void, Error, void>({
        mutationFn: async () => {
            await queryClient.invalidateQueries({ queryKey: ['notifications-secure'] });
        },
        onSuccess: () => {
            toast({
                title: 'Notifications Refreshed',
                description: 'Latest notifications have been loaded.',
            });
        },
        onError: (error: Error) => {
            toast({
                title: 'Refresh Failed',
                description: 'Failed to refresh notifications. Please try again.',
                variant: 'destructive',
            });
        },
    });

    // Handle search
    const handleSearchChange = useCallback((value: string) => {
        setSearchTerm(value);
        setCurrentPage(1);
    }, []);

    // Handle filter change
    const handleFilterChange = useCallback((status: 'all' | 'read' | 'unread') => {
        setFilterStatus(status);
        setCurrentPage(1);
    }, []);

    // Handle page change
    const handlePageChange = useCallback((page: number) => {
        setCurrentPage(page);
    }, []);

    // This function is used in the SecureNotificationsList component

    // Error display component
    const ErrorDisplay = ({ error, onRetry }: { error: Error; onRetry: () => void }): React.ReactElement => (
        <Alert variant="destructive" className="mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="flex items-center justify-between">
                <span>Failed to load notifications: {error.message}</span>
                <Button variant="outline" size="sm" onClick={onRetry}>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Retry
                </Button>
            </AlertDescription>
        </Alert>
    );

    // Loading state
    if (isLoadingNotifications && !notificationsData) {
        return <NotificationsSkeleton />;
    }

    const notifications = notificationsData?.data || [];
    const pagination = notificationsData?.pagination;
    const unreadCount = notifications.filter(n => !n.read).length;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Notifications</h1>
                    <p className="text-muted-foreground">
                        Stay updated with important information and alerts
                    </p>
                </div>
                <div className="flex items-center space-x-2">
                    <Button
                        variant="outline"
                        onClick={() => refreshMutation.mutate()}
                        disabled={refreshMutation.isPending}
                    >
                        <RefreshCw className={`h-4 w-4 mr-2 ${refreshMutation.isPending ? 'animate-spin' : ''}`} />
                        Refresh
                    </Button>
                    {unreadCount > 0 && (
                        <Button
                            variant="outline"
                            onClick={() => markAllAsReadMutation.mutate()}
                            disabled={markAllAsReadMutation.isPending}
                        >
                            <CheckCheck className="h-4 w-4 mr-2" />
                            Mark All Read
                        </Button>
                    )}
                </div>
            </div>

            

            {/* Stats Card */}
            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Notifications</CardTitle>
                        <Bell className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {pagination?.total || 0}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            All notifications
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Unread</CardTitle>
                        <BellRing className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-blue-600">
                            {unreadCount}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Require attention
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">This Page</CardTitle>
                        <Filter className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {notifications.length}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Notifications shown
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Notifications Management */}
            <Card>
                <CardHeader>
                    <CardTitle>Notification Center</CardTitle>
                    <CardDescription>
                        View and manage your notifications
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col sm:flex-row gap-4 mb-6">
                        <div className="flex-1">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                                <Input
                                    placeholder="Search notifications..."
                                    value={searchTerm}
                                    onChange={(e) => handleSearchChange(e.target.value)}
                                    className="pl-10"
                                />
                            </div>
                        </div>
                        <Select value={filterStatus} onValueChange={handleFilterChange}>
                            <SelectTrigger className="w-[180px]">
                                <SelectValue placeholder="Filter by status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Notifications</SelectItem>
                                <SelectItem value="unread">Unread Only</SelectItem>
                                <SelectItem value="read">Read Only</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Notifications List */}
                    {isLoadingNotifications ? (
                        <NotificationsListSkeleton />
                    ) : notifications.length === 0 ? (
                        <div className="text-center py-12">
                            <Bell className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                            <h3 className="text-lg font-semibold mb-2">No notifications found</h3>
                            <p className="text-muted-foreground">
                                {searchTerm || filterStatus !== 'all'
                                    ? 'No notifications match your current filters.'
                                    : 'You have no notifications at this time.'}
                            </p>
                        </div>
                    ) : (
                        <SecureNotificationsList
                            notifications={notifications}
                            pagination={pagination}
                            onPageChange={handlePageChange}
                            onMarkAsRead={(id) => markAsReadMutation.mutate(id)}
                        />
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

// Notifications List Component
interface SecureNotificationsListProps {
    notifications: Notification[];
    pagination?: PaginatedResult<Notification>['pagination'];
    onPageChange: (page: number) => void;
    onMarkAsRead: (id: string) => void;
}

function SecureNotificationsList({
    notifications,
    pagination,
    onPageChange,
    onMarkAsRead
}: SecureNotificationsListProps) {
    const formatTime = (dateString: string) => {
        try {
            const date = new Date(dateString);
            return formatDistanceToNow(date, { addSuffix: true });
        } catch {
            return dateString;
        }
    };

    return (
        <div className="space-y-4">
            <div className="space-y-2">
                {notifications.map((notification) => (
                    <div
                        key={notification.id}
                        className={`p-4 rounded-lg border transition-colors ${notification.read
                            ? 'bg-background border-border'
                            : 'bg-blue-50 border-blue-200 dark:bg-blue-950/20 dark:border-blue-800'
                            }`}
                    >
                        <div className="flex items-start justify-between">
                            <div className="flex items-start space-x-3 flex-1">
                                <div className={`mt-1 ${notification.read ? 'text-muted-foreground' : 'text-blue-600'}`}>
                                    {notification.read ? <Bell className="h-4 w-4" /> : <BellRing className="h-4 w-4" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center space-x-2 mb-1">
                                        {!notification.read && (
                                            <Badge variant="default" className="text-xs">
                                                New
                                            </Badge>
                                        )}
                                        <span className="text-xs text-muted-foreground">
                                            {formatTime(notification.createdAt)}
                                        </span>
                                    </div>
                                    <p className={`text-sm ${notification.read ? 'text-muted-foreground' : 'text-foreground'}`}>
                                        {notification.message}
                                    </p>
                                    {notification.link && (
                                        <a
                                            href={notification.link}
                                            className="text-xs text-blue-600 hover:underline mt-1 inline-block"
                                        >
                                            View Details →
                                        </a>
                                    )}
                                </div>
                            </div>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" className="h-8 w-8 p-0">
                                        <span className="sr-only">Open menu</span>
                                        <MoreHorizontal className="h-4 w-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    {!notification.read && (
                                        <DropdownMenuItem
                                            onClick={() => onMarkAsRead(notification.id)}
                                        >
                                            <Check className="mr-2 h-4 w-4" />
                                            Mark as Read
                                        </DropdownMenuItem>
                                    )}
                                    <DropdownMenuItem
                                        onClick={() => navigator.clipboard.writeText(notification.message)}
                                    >
                                        <Bell className="mr-2 h-4 w-4" />
                                        Copy Message
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </div>
                ))}
            </div>

            {/* Pagination */}
            {pagination && pagination.totalPages > 1 && (
                <div className="flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                        Showing {((pagination.page - 1) * pagination.limit) + 1} to{' '}
                        {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
                        {pagination.total} results
                    </div>
                    <div className="flex items-center space-x-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onPageChange(1)}
                            disabled={pagination.page === 1}
                        >
                            First
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onPageChange(pagination.page - 1)}
                            disabled={!pagination.hasPreviousPage}
                        >
                            Previous
                        </Button>
                        <div className="flex items-center space-x-1">
                            <span className="text-sm">Page</span>
                            <span className="text-sm font-medium">{pagination.page}</span>
                            <span className="text-sm">of</span>
                            <span className="text-sm font-medium">{pagination.totalPages}</span>
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onPageChange(pagination.page + 1)}
                            disabled={!pagination.hasNextPage}
                        >
                            Next
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onPageChange(pagination.totalPages)}
                            disabled={pagination.page === pagination.totalPages}
                        >
                            Last
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}

// Skeleton Components
function NotificationsSkeleton() {
    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="space-y-2">
                    <Skeleton className="h-8 w-48" />
                    <Skeleton className="h-4 w-96" />
                </div>
                <div className="flex space-x-2">
                    <Skeleton className="h-10 w-24" />
                    <Skeleton className="h-10 w-32" />
                </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
                {Array.from({ length: 3 }).map((_, i) => (
                    <Card key={i}>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <Skeleton className="h-4 w-20" />
                            <Skeleton className="h-4 w-4" />
                        </CardHeader>
                        <CardContent>
                            <Skeleton className="h-8 w-16" />
                            <Skeleton className="h-3 w-24 mt-1" />
                        </CardContent>
                    </Card>
                ))}
            </div>

            <Card>
                <CardHeader>
                    <Skeleton className="h-6 w-48" />
                    <Skeleton className="h-4 w-96" />
                </CardHeader>
                <CardContent>
                    <NotificationsListSkeleton />
                </CardContent>
            </Card>
        </div>
    );
}

function NotificationsListSkeleton() {
    return (
        <div className="space-y-4">
            <div className="flex gap-4">
                <Skeleton className="h-10 flex-1" />
                <Skeleton className="h-10 w-48" />
            </div>
            <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="p-4 rounded-lg border">
                        <div className="flex items-start justify-between">
                            <div className="flex items-start space-x-3 flex-1">
                                <Skeleton className="h-4 w-4 mt-1" />
                                <div className="flex-1 space-y-2">
                                    <div className="flex items-center space-x-2">
                                        <Skeleton className="h-4 w-12" />
                                        <Skeleton className="h-3 w-20" />
                                    </div>
                                    <Skeleton className="h-4 w-full" />
                                    <Skeleton className="h-4 w-3/4" />
                                </div>
                            </div>
                            <Skeleton className="h-8 w-8" />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}