/**
 * Type Guards and Utilities for EduLite
 * 
 * This module provides type-safe utilities to handle database joins and transformations
 * without unsafe type casting.
 */

import type { Course, EnrolledStudent } from '@/types'

/**
 * Type guard to check if a value is a valid course object
 */
export function isCourse(value: unknown): value is Course {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    'name' in value &&
    'code' in value &&
    typeof (value as any).id === 'string' &&
    typeof (value as any).name === 'string' &&
    typeof (value as any).code === 'string'
  )
}

/**
 * Type guard to check if a value is a valid course reference (from joins)
 */
export function isCourseReference(value: unknown): value is { id: string; name: string; code: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    'name' in value &&
    'code' in value &&
    typeof (value as any).id === 'string' &&
    typeof (value as any).name === 'string' &&
    typeof (value as any).code === 'string'
  )
}

/**
 * Safely extracts course name from a database join result
 */
export function extractCourseName(courseData: unknown): string {
  if (isCourseReference(courseData)) {
    return courseData.name
  }
  return 'Unknown Course'
}

/**
 * Safely extracts course ID from a database join result
 */
export function extractCourseId(courseData: unknown): string | null {
  if (isCourseReference(courseData)) {
    return courseData.id
  }
  return null
}

/**
 * Type-safe transformation for student application with course data
 */
export interface StudentApplicationWithCourse {
  id: string
  user_id: string
  full_name: string
  email: string
  mobile_number: string
  created_at: string
  desired_course: string
  academic_year_id: string
  courses: {
    id: string
    name: string
    code: string
  } | null
  academic_years: {
    id: string
    name: string
  } | null
}

/**
 * Transforms raw database result to EnrolledStudent with type safety
 */
export function transformToEnrolledStudent(
  rawStudent: StudentApplicationWithCourse
): EnrolledStudent {
  return {
    id: rawStudent.user_id, // Use user_id as the student ID
    userId: rawStudent.user_id,
    name: rawStudent.full_name,
    email: rawStudent.email,
    phone: rawStudent.mobile_number || undefined,
    courseName: extractCourseName(rawStudent.courses),
    courseId: extractCourseId(rawStudent.courses) || rawStudent.desired_course,
    applicationId: rawStudent.id, // Use the application ID from the applications table
    admissionDate: rawStudent.created_at 
      ? new Date(rawStudent.created_at).toISOString().split('T')[0] 
      : new Date().toISOString().split('T')[0],
    academicYear: rawStudent.academic_years?.name || 'Not assigned',
  }
}

/**
 * Validates UUID format
 */
export function isValidUUID(id: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  return uuidRegex.test(id)
}

/**
 * Safely extracts course ID from course selection format (handles "courseId:specialization")
 */
export function extractCourseIdFromSelection(courseValue: string | undefined): string | null {
  if (!courseValue || courseValue === '_none_') return null
  
  const id = courseValue.includes(':') ? courseValue.split(':')[0] : courseValue
  return isValidUUID(id) ? id : null
}

/**
 * Type-safe date formatting
 */
export function formatDateSafely(dateValue: unknown): string {
  if (typeof dateValue === 'string') {
    const date = new Date(dateValue)
    if (!isNaN(date.getTime())) {
      return date.toISOString().split('T')[0]
    }
  }
  
  if (dateValue instanceof Date && !isNaN(dateValue.getTime())) {
    return dateValue.toISOString().split('T')[0]
  }
  
  return new Date().toISOString().split('T')[0]
}

/**
 * Safely parses JSON with fallback
 */
export function parseJSONSafely<T>(jsonString: string, fallback: T): T {
  try {
    return JSON.parse(jsonString) as T
  } catch {
    return fallback
  }
}

/**
 * Type-safe array access
 */
export function getArrayItem<T>(array: T[] | null | undefined, index: number): T | null {
  if (!Array.isArray(array) || index < 0 || index >= array.length) {
    return null
  }
  return array[index]
}

/**
 * Ensures a value is an array
 */
export function ensureArray<T>(value: T | T[] | null | undefined): T[] {
  if (Array.isArray(value)) {
    return value
  }
  if (value === null || value === undefined) {
    return []
  }
  return [value]
}