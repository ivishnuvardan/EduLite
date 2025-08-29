
'use server';

import { revalidatePath } from 'next/cache';
import { createServiceSupabaseClient } from '@/lib/supabase';
import { requireAuth, requireAuthSecure } from '@/lib/server-auth';
import { z } from 'zod';
import { handleServerActionError } from '@/lib/errors';
import { ensureArray } from '@/lib/type-guards';
import { 
  validatePaginationParams, 
  applyPagination, 
  applyTextSearch, 
  createPaginatedResult,
  validateSortField,
  type PaginationParams,
  type PaginatedResult 
} from '@/lib/pagination';
import type { Course } from '@/types';
import { getSpecializationsByCourse } from './specializationActions';

// Input validation schemas
const courseSchema = z.object({
  name: z.string().min(2, 'Course name must be at least 2 characters').max(100, 'Course name must be less than 100 characters'),
  code: z.string().min(2, 'Course code must be at least 2 characters').max(20, 'Course code must be less than 20 characters'),
  description: z.string().max(1000, 'Description must be less than 1000 characters').optional(),
  instructor: z.string().min(2, 'Instructor name must be at least 2 characters').max(100, 'Instructor name must be less than 100 characters'),
  duration_months: z.number().min(1, 'Duration must be at least 1 month').max(60, 'Duration must be less than 60 months').optional(),
  semesters: z.array(z.any()).default([]), // More specific validation can be added later
  specializations: z.array(z.string()).default([]),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Start date must be in YYYY-MM-DD format').optional(),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'End date must be in YYYY-MM-DD format').optional(),
  is_active: z.boolean().default(true),
});



/**
 * Secure version of getCourses with pagination support
 */
export async function getCoursesSecure(
  paginationParams?: Partial<PaginationParams>
): Promise<PaginatedResult<Course>> {
  try {
    const supabase = createServiceSupabaseClient();
    const params = validatePaginationParams(paginationParams || {});
    
    // Validate sort field
    const sortBy = validateSortField(params.sortBy, 'courses') || 'name';
    const validatedParams = { ...params, sortBy };

    // Build base query
    let query = supabase
      .from('courses')
      .select('*', { count: 'exact' });

    // Apply search if provided
    if (validatedParams.search) {
      query = applyTextSearch(query, validatedParams.search, ['name', 'code', 'instructor']);
    }

    // Apply pagination and sorting
    query = applyPagination(query, validatedParams);

    const { data: courses, error, count } = await query;

    if (error) {
      handleServerActionError(error, 'getCoursesSecure');
    }

    // Ensure that semesters are always arrays and handle specializations
    const processedCourses: Course[] = (courses || []).map(course => ({
      ...course,
      semesters: ensureArray(course.semesters),
      specializations: course.specializations || [],
    }));

    return createPaginatedResult(processedCourses, validatedParams, count || 0);
  } catch (error) {
    handleServerActionError(error, 'getCoursesSecure');
  }
}

/**
 * Public function for course info (needed for application forms)
 */
export async function getCourses(): Promise<Course[]> {
  const supabase = createServiceSupabaseClient();
  try {
    const { data: courses, error } = await supabase
      .from('courses')
      .select('*')
      .order('name');

    if (error) {
      handleServerActionError(error, 'getCourses');
    }

    if (!courses) {
      return [];
    }

    // Ensure that semesters are always arrays and handle specializations
    const processedCourses: Course[] = courses.map(course => ({
      ...course,
      semesters: ensureArray(course.semesters),
      specializations: course.specializations || [],
    }));

    return processedCourses;
  } catch (error: unknown) {
    console.error("Error fetching courses from Supabase:", error);
    
    // Provide more specific error messages based on error type
    if (error && typeof error === 'object' && 'code' in error && error.code === 'PGRST116') {
      console.log("Courses table not found. Returning empty array. This is expected if no courses have been created yet.");
      return [];
    }
    
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to fetch courses: ${errorMessage}`);
  }
}

/**
 * Fetches a single course by ID
 * This function can be public as course info is needed for application forms
 */
export async function getCourseById(courseId: string): Promise<Course | null> {
  try {
    if (!courseId) {
      return null;
    }

    // Validate courseId format (should be UUID)
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(courseId)) {
      return null;
    }

    const supabase = createServiceSupabaseClient();
    
    const { data: course, error } = await supabase
      .from('courses')
      .select('*')
      .eq('id', courseId)
      .single();

    if (error) {
      console.error('Supabase error in getCourseById:', {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint
      });
      
      if (error.code === 'PGRST116') {
        console.log('Course not found (PGRST116), returning null');
        return null; // Course not found
      }
      
      handleServerActionError(error, 'getCourseById');
      throw new Error(`Supabase error: ${error?.message || 'Unknown error'} (Code: ${error?.code || 'Unknown'})`);
    }

    if (!course) {
      console.log('No course data returned for ID:', courseId);
      return null;
    }

    console.log('Course found:', course.name);
    
    // Ensure that semesters are always arrays and handle specializations
    const result = {
      ...course,
      semesters: course.semesters || [],
      specializations: course.specializations || [],
    } as Course;
    
    console.log('Returning processed course data');
    return JSON.parse(JSON.stringify(result));
  } catch (error: unknown) {
    console.error("Exception in getCourseById:", error);
    
    if (error instanceof Error) {
      console.error("Error details:", {
        name: error.name,
        message: error.message,
        stack: error.stack
      });
      throw new Error(`Failed to fetch course: ${error.message}`);
    } else {
      console.error("Unknown error type:", typeof error, error);
      throw new Error(`Failed to fetch course: Unknown error type`);
    }
  }
}

/**
 * Secure version of createCourse with comprehensive validation
 */
export async function createCourseSecure(courseData: Omit<Course, 'id'>): Promise<Course> {
  try {
    await requireAuthSecure(['admin']);
    
    // Validate input data
    const validatedData = courseSchema.parse(courseData);
    
    const supabase = createServiceSupabaseClient();
    const coursePayload = {
      ...validatedData,
      semesters: ensureArray(validatedData.semesters),
    };

    const { data: newCourse, error } = await supabase
      .from('courses')
      .insert(coursePayload)
      .select()
      .single();

    if (error) {
      handleServerActionError(error, 'createCourseSecure');
    }

    revalidatePath('/courses');
    revalidatePath('/apply');
    revalidatePath('/my-courses');
    
    return {
      ...newCourse,
      semesters: ensureArray(newCourse.semesters),
      specializations: ensureArray(newCourse.specializations),
    };
  } catch (error) {
    handleServerActionError(error, 'createCourseSecure');
  }
}

export async function createCourse(courseData: Omit<Course, 'id'>, idToken: string): Promise<Course> {
  try {
    await requireAuth(idToken, ['admin']);

    // Validate input data
    const validatedData = courseSchema.parse(courseData);

    const supabase = createServiceSupabaseClient();

    const coursePayload = {
      ...validatedData,
      semesters: ensureArray(validatedData.semesters),
      specializations: validatedData.specializations,
    };

    const { data: newCourse, error } = await supabase
      .from('courses')
      .insert(coursePayload)
      .select()
      .single();

    if (error) {
      handleServerActionError(error, 'createCourse');
    }

    revalidatePath('/courses');
    revalidatePath('/apply');
    revalidatePath('/my-courses');

    return {
      ...newCourse,
      semesters: ensureArray(newCourse.semesters),
      specializations: newCourse.specializations || [],
    };
  } catch (error) {
    handleServerActionError(error, 'createCourse');
  }
}

export async function updateCourse(courseData: Course, idToken: string): Promise<Course | null> {
  await requireAuth(idToken, ['admin']);

  const supabase = createServiceSupabaseClient();
  const { id, ...dataToUpdate } = courseData;

  // Ensure semesters is an array, as it's optional on the type but required for logic
  const updatedData = { ...dataToUpdate, semesters: dataToUpdate.semesters || [] };

  const { data: updatedCourse, error } = await supabase
    .from('courses')
    .update(updatedData)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update course: ${error.message}`);
  }
  
  revalidatePath('/courses');
  revalidatePath('/apply');
  revalidatePath('/my-courses');
  revalidatePath(`/my-courses/${id}`);
  return JSON.parse(JSON.stringify(updatedCourse));
}

export async function deleteCourse(courseId: string, idToken: string): Promise<{ success: boolean }> {
  await requireAuth(idToken, ['admin']);
  
  const supabase = createServiceSupabaseClient();
  
  // First, check for dependencies that would prevent deletion
  try {
    // Check for leads referencing this course
    const { data: leads, error: leadsError } = await supabase
      .from('leads')
      .select('id')
      .eq('desired_course', courseId)
      .limit(1);
    
    if (leadsError) {
      console.error('Error checking leads dependencies:', leadsError);
    }
    
    if (leads && leads.length > 0) {
      throw new Error('Cannot delete course: There are leads that reference this course. Please update or delete those leads first.');
    }
    
    // Check for applications referencing this course
    const { data: applications, error: applicationsError } = await supabase
      .from('applications')
      .select('id')
      .eq('desired_course', courseId)
      .limit(1);
    
    if (applicationsError) {
      console.error('Error checking applications dependencies:', applicationsError);
    }
    
    if (applications && applications.length > 0) {
      throw new Error('Cannot delete course: There are applications for this course. Please handle those applications first.');
    }
    
    // Check for enrolled students (fees) referencing this course
    const { data: fees, error: feesError } = await supabase
      .from('student_fees')
      .select('id')
      .eq('course_id', courseId)
      .limit(1);
    
    if (feesError) {
      console.error('Error checking fees dependencies:', feesError);
    }
    
    if (fees && fees.length > 0) {
      throw new Error('Cannot delete course: There are students enrolled with fees for this course. Please handle those fees first.');
    }
    
  } catch (error: unknown) {
    // If it's one of our dependency errors, re-throw it
    if (error instanceof Error && error.message?.includes('Cannot delete course:')) {
      throw error;
    }
    // For other errors, log and continue (dependency checks are not critical)
    console.warn('Warning: Could not fully check dependencies before course deletion:', error);
  }
  
  // Now attempt to delete the course
  const { error: courseError } = await supabase
    .from('courses')
    .delete()
    .eq('id', courseId);

  if (courseError) {
    // Provide more specific error messages for foreign key constraints
    if (courseError.message?.includes('foreign key constraint')) {
      throw new Error('Cannot delete course: This course is still referenced by other records. Please ensure all related leads, applications, and student enrollments are handled first.');
    }
    throw new Error(`Failed to delete course: ${courseError.message}`);
  }
  
  // Also delete associated fee structure
  try {
    const { error: feeError } = await supabase
      .from('coursefeestructures')
      .delete()
      .eq('id', courseId);
    
    if (feeError && feeError.code !== 'PGRST116') {
      console.warn(`Could not delete fee structure for course ${courseId}: ${feeError.message}`);
    }
  } catch (_e) {
    console.warn(`Could not delete fee structure for course ${courseId}. It might not have existed.`);
  }

  revalidatePath('/courses');
  revalidatePath('/apply');
  revalidatePath('/my-courses');
  return { success: true };
}

/**
 * Get courses with their specializations from the new specializations table
 */
export async function getCoursesWithSpecializations(): Promise<Course[]> {
  try {
    const supabase = createServiceSupabaseClient();

    const { data: courses, error } = await supabase
      .from('courses')
      .select('*')
      .eq('is_active', true)
      .order('name');

    if (error) {
      handleServerActionError(error, 'getCoursesWithSpecializations');
    }

    if (!courses || courses.length === 0) {
      return [];
    }

    // Get specializations for each course
    const coursesWithSpecs = await Promise.all(
      courses.map(async (course) => {
        const specializations = await getSpecializationsByCourse(course.id);
        return {
          ...course,
          semesters: ensureArray(course.semesters),
          specializations: specializations.map(spec => spec.name), // Convert to string array for compatibility
        } as Course;
      })
    );

    return coursesWithSpecs;
  } catch (error) {
    handleServerActionError(error, 'getCoursesWithSpecializations');
  }
}
