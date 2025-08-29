/**
 * React Query hooks for courses data
 * Provides caching and course management functionality
 */

import { useQuery } from '@tanstack/react-query';
import { getCourses } from '@/actions/courseActions';
import { queryKeys } from '@/lib/react-query';
import type { Course } from '@/types';
import React from 'react';

// Hook to fetch all courses with caching
export function useCourses() {
  return useQuery({
    queryKey: queryKeys.courses.all(),
    queryFn: getCourses,
    staleTime: 10 * 60 * 1000, // 10 minutes for courses (relatively static)
  });
}

// Hook to fetch only active courses
export function useActiveCourses() {
  const { data: courses = [], isLoading, error } = useCourses();
  
  const activeCourses = React.useMemo(() => {
    // For now, return all courses since there's no is_active property
    // This can be updated when the Course type includes an active status
    return courses;
  }, [courses]);
  
  return {
    courses: activeCourses,
    isLoading,
    error,
  };
}

// Hook for individual course data
export function useCourse(courseId: string) {
  const { data: courses = [] } = useCourses();
  
  return React.useMemo(() => {
    return courses.find(course => course.id === courseId);
  }, [courses, courseId]);
}

// Hook for course statistics
export function useCourseStats() {
  const { data: courses = [] } = useCourses();
  
  return React.useMemo(() => {
    const stats = {
      total: courses.length,
      active: courses.length, // Assume all courses are active for now
      inactive: 0,
      byDuration: courses.reduce((acc, course) => {
        // Calculate duration from start/end dates if available
        const duration = course.startDate && course.endDate 
          ? Math.ceil((new Date(course.endDate).getTime() - new Date(course.startDate).getTime()) / (1000 * 60 * 60 * 24 * 30))
          : 12; // Default to 12 months
        acc[duration] = (acc[duration] || 0) + 1;
        return acc;
      }, {} as Record<number, number>),
      withSpecializations: courses.filter(c => c.specializations && c.specializations.length > 0).length,
    };
    
    return stats;
  }, [courses]);
}

// Hook for course search and filtering
export function useCourseSearch(searchTerm: string, activeOnly: boolean = false) {
  const { data: allCourses = [], isLoading, error } = useCourses();
  
  const filteredCourses = React.useMemo(() => {
    let courses = allCourses;
    
    // Filter by active status if requested (for now, all courses are considered active)
    if (activeOnly) {
      courses = allCourses; // No filtering since we don't have is_active property
    }
    
    // Filter by search term
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase();
      courses = courses.filter(course =>
        course.name.toLowerCase().includes(searchLower) ||
        course.code.toLowerCase().includes(searchLower) ||
        course.instructor?.toLowerCase().includes(searchLower)
      );
    }
    
    return courses;
  }, [allCourses, searchTerm, activeOnly]);
  
  return {
    courses: filteredCourses,
    isLoading,
    error,
    totalCount: allCourses.length,
  };
}