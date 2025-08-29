
'use server';

import { createServiceSupabaseClient } from '@/lib/supabase';
import type { Notification } from '@/types';
import { requireAuthSecure } from '@/lib/server-auth';
import { z } from 'zod';
import { handleServerActionError } from '@/lib/errors';
import { 
  validatePaginationParams, 
  applyPagination, 
  createPaginatedResult,
  type PaginationParams,
  type PaginatedResult 
} from '@/lib/pagination';

// Input validation schemas
const _createNotificationSchema = z.object({
  userId: z.string().uuid('Invalid user ID'),
  message: z.string().min(1, 'Message is required').max(500, 'Message must be less than 500 characters'),
  link: z.string().url('Invalid link URL').optional(),
});

const markNotificationSchema = z.object({
  notificationId: z.string().uuid('Invalid notification ID'),
});




// This is an internal function to be called by other server actions.
// It doesn't need its own auth check as the calling action is already secured.
export async function createNotification(data: Omit<Notification, 'id' | 'createdAt' | 'read'>): Promise<Notification> {
  try {
    // Use service client since this is called by admin operations
    const supabase = createServiceSupabaseClient();
    
    // Map camelCase fields to snake_case database columns
    const notificationPayload = {
      user_id: data.userId,
      title: data.message, // Use message as title since title is required
      message: data.message,
      type: 'info', // Default type
      read: false,
      created_at: new Date().toISOString(),
    };

    const { data: newNotification, error } = await supabase
      .from('notifications')
      .insert(notificationPayload)
      .select()
      .single();

    if (error) {
      console.error("Supabase error creating notification:", error);
      throw new Error(`Database error: ${error.message}`);
    }

    if (!newNotification) {
      throw new Error('Could not retrieve created notification data.');
    }

    // No revalidate path here, as this is internal and updates are polled on the client.
    // Map snake_case database fields back to camelCase for TypeScript interface
    return JSON.parse(JSON.stringify({
      id: newNotification.id,
      userId: newNotification.user_id,
      message: newNotification.message,
      read: newNotification.read,
      createdAt: newNotification.created_at,
    }));
  } catch (error: unknown) {
    console.error("Error creating notification:", error);
    
    if (error instanceof Error && error.message?.includes('fetch failed')) {
      throw new Error("Network connection failed. Could not create notification.");
    }
    
    if (error instanceof Error && (error.message?.includes('Database error:') || error.message?.includes('Could not retrieve'))) {
      throw error; // Re-throw specific errors as-is
    }
    
    throw new Error("An unexpected error occurred while creating the notification.");
  }
}

/**
 * Secure version of getNotifications with pagination support
 */
export async function getNotificationsSecure(
  paginationParams?: Partial<PaginationParams>
): Promise<PaginatedResult<Notification>> {
  try {
    const { id: uid } = await requireAuthSecure(['admin', 'student', 'accountant', 'staff']);
    
    const supabase = createServiceSupabaseClient();
    const params = validatePaginationParams(paginationParams || { limit: 20 });
    
    // Build query with pagination
    let query = supabase
      .from('notifications')
      .select('*', { count: 'exact' })
      .eq('user_id', uid);

    // Apply pagination
    query = applyPagination(query, { ...params, sortBy: 'created_at' });

    const { data: notifications, error, count } = await query;

    if (error) {
      handleServerActionError(error, 'getNotificationsSecure');
    }

    const processedNotifications: Notification[] = (notifications || []).map((notification: any) => ({
      id: notification.id,
      userId: notification.user_id,
      message: notification.message,
      read: notification.read,
      createdAt: notification.created_at,
      link: notification.link,
    }));
    
    return createPaginatedResult(processedNotifications, params, count || 0);
  } catch (error) {
    handleServerActionError(error, 'getNotificationsSecure');
  }
}

export async function getNotifications(): Promise<Notification[]> {
  try {
    const { id: uid } = await requireAuthSecure(['admin', 'student', 'accountant', 'staff']);

    const supabase = createServiceSupabaseClient();
    const { data: notifications, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', uid)
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) {
      handleServerActionError(error, 'getNotifications');
    }

    if (!notifications || notifications.length === 0) {
      return [];
    }

    const processedNotifications: Notification[] = notifications.map((notification: any) => ({
      id: notification.id,
      userId: notification.user_id,
      message: notification.message,
      read: notification.read,
      createdAt: notification.created_at,
      link: notification.link,
    }));

    return processedNotifications;
  } catch (error: unknown) {
    console.error("Error fetching notifications:", error);

    // Provide more specific error messages
    if (error instanceof Error && error.message?.includes('fetch failed')) {
      throw new Error("Network connection failed. Please check your internet connection and try again.");
    }

    if (error instanceof Error && error.message?.includes('Database error:')) {
      throw error; // Re-throw database errors as-is
    }

    if (error instanceof Error && error.message?.includes('Authentication')) {
      throw error; // Re-throw auth errors as-is
    }

    throw new Error("An unexpected error occurred while fetching notifications. Please try again.");
  }
}

export async function markNotificationAsRead(notificationId: string): Promise<{ success: boolean }> {
  try {
    const { id: uid } = await requireAuthSecure(['admin', 'student', 'accountant', 'staff']);

    const supabase = createServiceSupabaseClient();
    // First check if notification exists and belongs to user
    const { data: notification, error: fetchError } = await supabase
      .from('notifications')
      .select('user_id')
      .eq('id', notificationId)
      .single();

    if (fetchError || !notification || notification.user_id !== uid) {
      throw new Error("Notification not found or you don't have permission to modify it.");
    }

    const { error: updateError } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', notificationId);

    if (updateError) {
      console.error("Supabase error marking notification as read:", updateError);
      throw new Error(`Database error: ${updateError.message}`);
    }

    return { success: true };
  } catch (error: unknown) {
    console.error("Error marking notification as read:", error);

    if (error instanceof Error && error.message?.includes('fetch failed')) {
      throw new Error("Network connection failed. Please check your internet connection and try again.");
    }

    if (error instanceof Error && (error.message?.includes('Database error:') || error.message?.includes('Notification not found'))) {
      throw error; // Re-throw specific errors as-is
    }

    throw new Error("An unexpected error occurred while updating the notification. Please try again.");
  }
}

export async function markAllNotificationsAsRead(): Promise<{ success: boolean; count: number }> {
  try {
    const { id: uid } = await requireAuthSecure(['admin', 'student', 'accountant', 'staff']);

    const supabase = createServiceSupabaseClient();
    const { data: updatedNotifications, error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_id', uid)
      .eq('read', false)
      .select('id');

    if (error) {
      console.error("Supabase error marking all notifications as read:", error);
      throw new Error(`Database error: ${error.message}`);
    }

    const count = updatedNotifications ? updatedNotifications.length : 0;
    return { success: true, count };
  } catch (error: unknown) {
    console.error("Error marking all notifications as read:", error);

    if (error instanceof Error && error.message?.includes('fetch failed')) {
      throw new Error("Network connection failed. Please check your internet connection and try again.");
    }

    if (error instanceof Error && error.message?.includes('Database error:')) {
      throw error; // Re-throw database errors as-is
    }

    if (error instanceof Error && error.message?.includes('Authentication')) {
      throw error; // Re-throw auth errors as-is
    }

    throw new Error("An unexpected error occurred while updating notifications. Please try again.");
  }
}
/**
 * Secure version of markNotificationAsRead
 */
export async function markNotificationAsReadSecure(notificationId: string): Promise<{ success: boolean }> {
  try {
    const { id: uid } = await requireAuthSecure(['admin', 'student', 'accountant', 'staff']);
    
    // Validate input
    const validatedData = markNotificationSchema.parse({ notificationId });
    
    const supabase = createServiceSupabaseClient();

    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', validatedData.notificationId)
      .eq('user_id', uid);

    if (error) {
      handleServerActionError(error, 'markNotificationAsReadSecure');
    }

    return { success: true };
  } catch (error) {
    handleServerActionError(error, 'markNotificationAsReadSecure');
  }
}

/**
 * Secure version of markAllNotificationsAsRead
 */
export async function markAllNotificationsAsReadSecure(): Promise<{ success: boolean; count: number }> {
  try {
    const { id: uid } = await requireAuthSecure(['admin', 'student', 'accountant', 'staff']);

    const supabase = createServiceSupabaseClient();

    // First, count unread notifications
    const { count } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', uid)
      .eq('read', false);

    // Update all unread notifications to read
    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_id', uid)
      .eq('read', false);

    if (error) {
      handleServerActionError(error, 'markAllNotificationsAsReadSecure');
    }

    return { success: true, count: count || 0 };
  } catch (error) {
    handleServerActionError(error, 'markAllNotificationsAsReadSecure');
  }
}