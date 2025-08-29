/**
 * React Query hooks for students data
 * Provides caching and optimized search functionality
 */

import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { getEnrolledStudents } from '@/actions/studentActions';
import { queryKeys } from '@/lib/react-query';
import { useDebouncedSearch } from '@/hooks/useDebounce';
import type { EnrolledStudent } from '@/types';
import React from 'react';

// Hook to fetch enrolled students with caching
export function useStudents() {
  const { user, getIdToken } = useAuth();
  
  return useQuery({
    queryKey: queryKeys.students.enrolled(),
    queryFn: async () => {
      if (!user) return [];
      const idToken = await getIdToken();
      return getEnrolledStudents(idToken);
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000, // 5 minutes for student data
  });
}

// Hook for searching students with debouncing and caching
export function useStudentSearch(searchTerm: string) {
  const { debouncedSearchTerm, isSearching } = useDebouncedSearch(searchTerm, 300);
  const { data: students = [], isLoading: isLoadingStudents, error } = useStudents();
  
  const filteredStudents = React.useMemo(() => {
    if (!debouncedSearchTerm.trim()) {
      return students;
    }
    
    const searchLower = debouncedSearchTerm.toLowerCase();
    return students.filter(student =>
      student.name.toLowerCase().includes(searchLower) ||
      student.email.toLowerCase().includes(searchLower) ||
      student.courseName.toLowerCase().includes(searchLower)
    );
  }, [students, debouncedSearchTerm]);
  
  return {
    students: filteredStudents,
    isLoading: isLoadingStudents,
    isSearching,
    error,
    totalCount: students.length,
    searchTerm: debouncedSearchTerm,
  };
}

// Hook for student statistics
export function useStudentStats() {
  const { data: students = [] } = useStudents();
  
  return React.useMemo(() => {
    const courseStats = students.reduce((acc, student) => {
      acc[student.courseName] = (acc[student.courseName] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const topCourses = Object.entries(courseStats)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5);
    
    return {
      totalStudents: students.length,
      courseDistribution: courseStats,
      topCourses,
      averageStudentsPerCourse: students.length > 0 
        ? Math.round(students.length / Object.keys(courseStats).length) 
        : 0,
    };
  }, [students]);
}

// Hook for individual student data
export function useStudent(studentId: string) {
  const { data: students = [] } = useStudents();
  
  return React.useMemo(() => {
    return students.find(student => student.id === studentId);
  }, [students, studentId]);
}