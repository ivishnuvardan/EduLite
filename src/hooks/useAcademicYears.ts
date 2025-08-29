/**
 * React Query hooks for academic years data
 * Provides caching and optimized data fetching
 */

import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { getAcademicYears } from '@/actions/academicYearActions';
import { queryKeys } from '@/lib/react-query';
import type { AcademicYear } from '@/types';

// Hook to fetch all academic years
export function useAcademicYears(includeTerms: boolean = false) {
  const { user, getIdToken } = useAuth();
  
  return useQuery({
    queryKey: queryKeys.academicYears?.all?.() || ['academic-years', includeTerms],
    queryFn: async () => {
      if (!user) return [];
      const idToken = await getIdToken();
      return getAcademicYears(includeTerms);
    },
    enabled: !!user && ['admin', 'accountant'].includes(user.role || ''),
    staleTime: 10 * 60 * 1000, // 10 minutes for academic years (relatively static data)
  });
}

// Hook to get active academic years only
export function useActiveAcademicYears() {
  const { data: academicYears = [], ...rest } = useAcademicYears();
  
  const activeAcademicYears = academicYears.filter(year => year.isActive);
  
  return {
    data: activeAcademicYears,
    ...rest
  };
}

// Hook to get current academic year
export function useCurrentAcademicYear() {
  const { data: academicYears = [], ...rest } = useAcademicYears();
  
  const currentAcademicYear = academicYears.find(year => year.isCurrent);
  
  return {
    data: currentAcademicYear,
    ...rest
  };
}