/**
 * React Query configuration and setup
 * Provides intelligent caching and background updates
 */

import { QueryClient } from '@tanstack/react-query';

// Create a client with optimized defaults
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Cache data for 5 minutes by default
      staleTime: 5 * 60 * 1000,
      // Keep data in cache for 10 minutes
      cacheTime: 10 * 60 * 1000,
      // Retry failed requests 2 times
      retry: 2,
      // Retry with exponential backoff
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      // Refetch on window focus for fresh data
      refetchOnWindowFocus: true,
      // Don't refetch on reconnect by default (can be overridden)
      refetchOnReconnect: 'always',
    },
    mutations: {
      // Retry mutations once on failure
      retry: 1,
      // Shorter retry delay for mutations
      retryDelay: 1000,
    },
  },
});

// Query keys factory for consistent key management
export const queryKeys = {
  // User-related queries
  user: {
    profile: (userId: string) => ['user', 'profile', userId],
    courses: (userId: string) => ['user', 'courses', userId],
    fees: (userId: string) => ['user', 'fees', userId],
    applications: (userId: string) => ['user', 'applications', userId],
  },
  
  // Admin queries
  leads: {
    all: () => ['leads'],
    byStatus: (status: string) => ['leads', 'status', status],
    byId: (id: string) => ['leads', id],
  },
  
  applications: {
    all: () => ['applications'],
    byStatus: (status: string) => ['applications', 'status', status],
    byId: (id: string) => ['applications', id],
  },
  
  students: {
    all: () => ['students'],
    enrolled: () => ['students', 'enrolled'],
    byId: (id: string) => ['students', id],
  },
  
  courses: {
    all: () => ['courses'],
    active: () => ['courses', 'active'],
    byId: (id: string) => ['courses', id],
    feeStructure: (courseId: string) => ['courses', courseId, 'feeStructure'],
  },
  
  academicYears: {
    all: () => ['academic-years'],
    active: () => ['academic-years', 'active'],
    current: () => ['academic-years', 'current'],
    byId: (id: string) => ['academic-years', id],
  },
  
  fees: {
    all: () => ['fees'],
    byStudent: (studentId: string) => ['fees', 'student', studentId],
    byStudentId: (studentId: string) => ['fees', 'student', studentId],
    byId: (id: string) => ['fees', id],
    reports: () => ['fees', 'reports'],
    transactions: () => ['fees', 'transactions'],
  },
  
  progress: {
    byStudentId: (studentId: string) => ['progress', 'student', studentId],
    byCourseId: (courseId: string) => ['progress', 'course', courseId],
  },
  
  // System queries
  settings: () => ['settings'],
  notifications: (userId: string) => ['notifications', userId],
} as const;

// Cache invalidation helpers
export const invalidateQueries = {
  leads: () => queryClient.invalidateQueries({ queryKey: queryKeys.leads.all() }),
  applications: () => queryClient.invalidateQueries({ queryKey: queryKeys.applications.all() }),
  students: () => queryClient.invalidateQueries({ queryKey: queryKeys.students.all() }),
  courses: () => queryClient.invalidateQueries({ queryKey: queryKeys.courses.all() }),
  fees: () => queryClient.invalidateQueries({ queryKey: queryKeys.fees.all() }),
  userData: (userId: string) => {
    queryClient.invalidateQueries({ queryKey: ['user', userId] });
  },
  all: () => queryClient.invalidateQueries(),
};

// Prefetch helpers for better UX
export const prefetchQueries = {
  courses: async () => {
    await queryClient.prefetchQuery({
      queryKey: queryKeys.courses.all(),
      staleTime: 10 * 60 * 1000, // 10 minutes
    });
  },
  
  userProfile: async (userId: string) => {
    await queryClient.prefetchQuery({
      queryKey: queryKeys.user.profile(userId),
      staleTime: 5 * 60 * 1000, // 5 minutes
    });
  },
};

// Optimistic update helpers
export const optimisticUpdates = {
  updateLead: (leadId: string, updatedData: any) => {
    queryClient.setQueryData(queryKeys.leads.byId(leadId), updatedData);
    queryClient.setQueryData(queryKeys.leads.all(), (old: any) => 
      old?.map((lead: any) => lead.id === leadId ? { ...lead, ...updatedData } : lead)
    );
  },
  
  updateApplication: (appId: string, updatedData: any) => {
    queryClient.setQueryData(queryKeys.applications.byId(appId), updatedData);
    queryClient.setQueryData(queryKeys.applications.all(), (old: any) =>
      old?.map((app: any) => app.id === appId ? { ...app, ...updatedData } : app)
    );
  },
  
  addLead: (newLead: any) => {
    queryClient.setQueryData(queryKeys.leads.all(), (old: any) => [newLead, ...(old || [])]);
  },
  
  removeLead: (leadId: string) => {
    queryClient.setQueryData(queryKeys.leads.all(), (old: any) =>
      old?.filter((lead: any) => lead.id !== leadId)
    );
  },
};