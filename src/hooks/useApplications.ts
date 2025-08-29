/**
 * React Query hooks for applications data
 * Provides caching, background updates, and optimistic updates
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { getApplications, updateApplicationStatus, deleteApplication } from '@/actions/applicationActions';
import { queryKeys, optimisticUpdates } from '@/lib/react-query';
import { useToast } from '@/hooks/use-toast';
import type { StudentApplication } from '@/types';
import React from 'react';

// Hook to fetch applications with caching
export function useApplications() {
  const { user, getIdToken, session } = useAuth();

  return useQuery({
    queryKey: queryKeys.applications.all(),
    queryFn: async () => {
      if (!user || !session) return [];
      try {
        const idToken = await getIdToken();
        return getApplications(idToken);
      } catch (error) {
        console.error('Failed to get ID token:', error);
        return [];
      }
    },
    enabled: !!user && !!session,
    staleTime: 3 * 60 * 1000, // 3 minutes for applications
  });
}

// Hook to update application status with optimistic updates
export function useUpdateApplicationStatus() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { getIdToken } = useAuth();
  
  return useMutation({
    mutationFn: async ({ 
      applicationId, 
      newStatus 
    }: { 
      applicationId: string; 
      newStatus: StudentApplication['status'] 
    }) => {
      const idToken = await getIdToken();
      return updateApplicationStatus(applicationId, newStatus, idToken);
    },
    onMutate: async ({ applicationId, newStatus }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.applications.all() });
      
      const previousApplications = queryClient.getQueryData(queryKeys.applications.all());
      
      // Optimistically update
      optimisticUpdates.updateApplication(applicationId, { status: newStatus });
      
      return { previousApplications };
    },
    onError: (error, variables, context) => {
      if (context?.previousApplications) {
        queryClient.setQueryData(queryKeys.applications.all(), context.previousApplications);
      }
      
      toast({
        title: "Error",
        description: "Failed to update application status. Please try again.",
        variant: "destructive",
      });
    },
    onSuccess: (data, { newStatus }) => {
      toast({
        title: "Status Updated",
        description: `Application status changed to ${newStatus}.`,
      });
      
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: queryKeys.students.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.fees.all() });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.applications.all() });
    },
  });
}

// Hook to delete application with optimistic updates
export function useDeleteApplication() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { getIdToken } = useAuth();
  
  return useMutation({
    mutationFn: async (applicationId: string) => {
      const idToken = await getIdToken();
      return deleteApplication(applicationId, idToken);
    },
    onMutate: async (applicationId) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.applications.all() });
      
      const previousApplications = queryClient.getQueryData(queryKeys.applications.all());
      
      // Optimistically remove
      queryClient.setQueryData(queryKeys.applications.all(), (old: StudentApplication[] | undefined) =>
        old?.filter(app => app.id !== applicationId)
      );
      
      return { previousApplications };
    },
    onError: (error, applicationId, context) => {
      if (context?.previousApplications) {
        queryClient.setQueryData(queryKeys.applications.all(), context.previousApplications);
      }
      
      toast({
        title: "Error",
        description: "Failed to delete application. Please try again.",
        variant: "destructive",
      });
    },
    onSuccess: () => {
      toast({
        title: "Application Deleted",
        description: "The application has been permanently removed.",
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.applications.all() });
    },
  });
}

// Hook for filtered applications with caching
export function useFilteredApplications(statusFilters: Record<string, boolean>) {
  const { data: applications = [], isLoading, error } = useApplications();
  
  const filteredApplications = React.useMemo(() => {
    const activeFilters = Object.entries(statusFilters)
      .filter(([, isActive]) => isActive)
      .map(([status]) => status);
    
    if (activeFilters.length === 0) return [];
    
    return applications.filter(app => activeFilters.includes(app.status));
  }, [applications, statusFilters]);
  
  return {
    applications: filteredApplications,
    isLoading,
    error,
    totalCount: applications.length,
  };
}

// Hook for application statistics
export function useApplicationStats() {
  const { data: applications = [] } = useApplications();
  
  return React.useMemo(() => {
    const stats = applications.reduce((acc, app) => {
      acc[app.status] = (acc[app.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    return {
      total: applications.length,
      pending: stats.Pending || 0,
      reviewed: stats.Reviewed || 0,
      accepted: stats.Accepted || 0,
      rejected: stats.Rejected || 0,
      ...stats,
    };
  }, [applications]);
}