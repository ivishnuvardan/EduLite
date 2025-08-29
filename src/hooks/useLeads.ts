/**
 * React Query hooks for leads data
 * Provides caching, background updates, and optimistic updates
 */

import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { getLeads, createLead, updateLead, deleteLead } from '@/actions/leadActions';
import { queryKeys, optimisticUpdates } from '@/lib/react-query';
import { useToast } from '@/hooks/use-toast';
import type { Lead } from '@/types';

// Hook to fetch all leads with caching
export function useLeads() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: queryKeys.leads.all(),
    queryFn: async () => {
      if (!user || (user.role !== 'admin' && user.role !== 'accountant')) {
        return [];
      }
      return getLeads();
    },
    enabled: !!user && (user.role === 'admin' || user.role === 'accountant'),
    staleTime: 2 * 60 * 1000, // 2 minutes for leads (more dynamic data)
  });
}

// Hook to create a new lead with optimistic updates
export function useCreateLead() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: createLead,
    onMutate: async (newLead) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: queryKeys.leads.all() });
      
      // Snapshot previous value
      const previousLeads = queryClient.getQueryData(queryKeys.leads.all());
      
      // Optimistically update with temporary ID
      const optimisticLead = {
        ...newLead,
        id: `temp-${Date.now()}`,
        inquiryDate: new Date().toISOString().split('T')[0],
        status: 'New' as const,
      };
      
      optimisticUpdates.addLead(optimisticLead);
      
      return { previousLeads, optimisticLead };
    },
    onError: (error, newLead, context) => {
      // Rollback on error
      if (context?.previousLeads) {
        queryClient.setQueryData(queryKeys.leads.all(), context.previousLeads);
      }
      
      toast({
        title: "Error",
        description: "Failed to create lead. Please try again.",
        variant: "destructive",
      });
    },
    onSuccess: (data, variables, context) => {
      // Replace optimistic update with real data
      queryClient.setQueryData(queryKeys.leads.all(), (old: Lead[] | undefined) => {
        if (!old) return [data];
        return old.map(lead => 
          lead.id === context?.optimisticLead.id ? data : lead
        );
      });
      
      toast({
        title: "Success",
        description: "Lead created successfully.",
      });
    },
    onSettled: () => {
      // Always refetch after mutation
      queryClient.invalidateQueries({ queryKey: queryKeys.leads.all() });
    },
  });
}

// Hook to update a lead with optimistic updates
export function useUpdateLead() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async (leadData: Lead) => {
      return updateLead(leadData);
    },
    onMutate: async (updatedLead) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.leads.all() });
      
      const previousLeads = queryClient.getQueryData(queryKeys.leads.all());
      
      // Optimistically update
      optimisticUpdates.updateLead(updatedLead.id, updatedLead);
      
      return { previousLeads };
    },
    onError: (error, updatedLead, context) => {
      if (context?.previousLeads) {
        queryClient.setQueryData(queryKeys.leads.all(), context.previousLeads);
      }
      
      toast({
        title: "Error",
        description: "Failed to update lead. Please try again.",
        variant: "destructive",
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Lead updated successfully.",
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.leads.all() });
    },
  });
}

// Hook to delete a lead with optimistic updates
export function useDeleteLead() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async (leadId: string) => {
      return deleteLead(leadId);
    },
    onMutate: async (leadId) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.leads.all() });
      
      const previousLeads = queryClient.getQueryData(queryKeys.leads.all());
      
      // Optimistically remove
      optimisticUpdates.removeLead(leadId);
      
      return { previousLeads };
    },
    onError: (error, leadId, context) => {
      if (context?.previousLeads) {
        queryClient.setQueryData(queryKeys.leads.all(), context.previousLeads);
      }
      
      toast({
        title: "Error",
        description: "Failed to delete lead. Please try again.",
        variant: "destructive",
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Lead deleted successfully.",
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.leads.all() });
    },
  });
}

// Hook for filtered leads (client-side filtering with caching)
export function useFilteredLeads(statusFilter: string = 'all') {
  const { data: leads = [], isLoading, error } = useLeads();
  
  const filteredLeads = React.useMemo(() => {
    if (statusFilter === 'all') return leads;
    return leads.filter(lead => lead.status === statusFilter);
  }, [leads, statusFilter]);
  
  return {
    leads: filteredLeads,
    isLoading,
    error,
    totalCount: leads.length,
  };
}