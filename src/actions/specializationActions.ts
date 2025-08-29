'use server';

import { revalidatePath } from 'next/cache';
import { createServiceSupabaseClient } from '@/lib/supabase';
import { requireAuth } from '@/lib/server-auth';
import { z } from 'zod';
import { handleServerActionError } from '@/lib/errors';
// Pagination imports removed as they're not used in this file

// Types
export interface Specialization {
  id: string;
  name: string;
  code: string;
  description?: string;
  course_id: string;
  requirements?: string[];
  career_prospects?: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SpecializationWithCourse extends Specialization {
  course_name: string;
}

// Validation schemas
const specializationSchema = z.object({
  name: z.string().min(2, 'Specialization name must be at least 2 characters').max(100),
  code: z.string().min(2, 'Specialization code must be at least 2 characters').max(20),
  description: z.string().max(1000).optional(),
  course_id: z.string().uuid('Invalid course ID'),
  requirements: z.array(z.string()).default([]),
  career_prospects: z.array(z.string()).default([]),
  is_active: z.boolean().default(true),
});

/**
 * Get all specializations for a specific course
 */
export async function getSpecializationsByCourse(courseId: string): Promise<Specialization[]> {
  try {
    const supabase = createServiceSupabaseClient();
    
    const { data: specializations, error } = await supabase
      .from('specializations')
      .select('*')
      .eq('course_id', courseId)
      .eq('is_active', true)
      .order('name');

    if (error) {
      handleServerActionError(error, 'getSpecializationsByCourse');
    }

    return specializations || [];
  } catch (error) {
    handleServerActionError(error, 'getSpecializationsByCourse');
  }
}

/**
 * Get all specializations with course information
 */
export async function getSpecializationsWithCourses(): Promise<SpecializationWithCourse[]> {
  try {
    const supabase = createServiceSupabaseClient();
    
    const { data: specializations, error } = await supabase
      .from('specializations')
      .select(`
        *,
        courses!inner(name)
      `)
      .eq('is_active', true)
      .order('name');

    if (error) {
      handleServerActionError(error, 'getSpecializationsWithCourses');
    }

    // Transform the data to flatten the course name
    const transformedData: SpecializationWithCourse[] = (specializations || []).map(spec => ({
      ...spec,
      course_name: (spec.courses as any)?.name || 'Unknown Course'
    }));

    return transformedData;
  } catch (error) {
    handleServerActionError(error, 'getSpecializationsWithCourses');
  }
}

/**
 * Create a new specialization
 */
export async function createSpecialization(
  specializationData: Omit<Specialization, 'id' | 'created_at' | 'updated_at'>,
  idToken: string
): Promise<Specialization> {
  try {
    await requireAuth(idToken, ['admin']);
    
    // Validate input data
    const validatedData = specializationSchema.parse(specializationData);
    
    const supabase = createServiceSupabaseClient();
    
    const { data: newSpecialization, error } = await supabase
      .from('specializations')
      .insert(validatedData)
      .select()
      .single();

    if (error) {
      handleServerActionError(error, 'createSpecialization');
    }

    revalidatePath('/courses');
    revalidatePath('/apply');
    
    return newSpecialization;
  } catch (error) {
    handleServerActionError(error, 'createSpecialization');
  }
}

/**
 * Update an existing specialization
 */
export async function updateSpecialization(
  id: string,
  specializationData: Partial<Omit<Specialization, 'id' | 'created_at' | 'updated_at'>>,
  idToken: string
): Promise<Specialization> {
  try {
    await requireAuth(idToken, ['admin']);
    
    const supabase = createServiceSupabaseClient();
    
    const { data: updatedSpecialization, error } = await supabase
      .from('specializations')
      .update({
        ...specializationData,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      handleServerActionError(error, 'updateSpecialization');
    }

    revalidatePath('/courses');
    revalidatePath('/apply');
    
    return updatedSpecialization;
  } catch (error) {
    handleServerActionError(error, 'updateSpecialization');
  }
}

/**
 * Delete a specialization
 */
export async function deleteSpecialization(id: string, idToken: string): Promise<{ success: boolean }> {
  try {
    await requireAuth(idToken, ['admin']);
    
    const supabase = createServiceSupabaseClient();
    
    // Soft delete by setting is_active to false
    const { error } = await supabase
      .from('specializations')
      .update({ 
        is_active: false,
        updated_at: new Date().toISOString()
      })
      .eq('id', id);

    if (error) {
      handleServerActionError(error, 'deleteSpecialization');
    }

    revalidatePath('/courses');
    revalidatePath('/apply');
    
    return { success: true };
  } catch (error) {
    handleServerActionError(error, 'deleteSpecialization');
  }
}

/**
 * Get a single specialization by ID
 */
export async function getSpecializationById(id: string): Promise<Specialization | null> {
  try {
    const supabase = createServiceSupabaseClient();
    
    const { data: specialization, error } = await supabase
      .from('specializations')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null; // Specialization not found
      }
      handleServerActionError(error, 'getSpecializationById');
    }

    return specialization;
  } catch (error) {
    handleServerActionError(error, 'getSpecializationById');
  }
}

/**
 * Get courses with their specializations for dropdowns and forms
 */
export async function getCoursesWithSpecializations(): Promise<Array<{
  id: string;
  name: string;
  code: string;
  specializations: Specialization[];
}>> {
  try {
    const supabase = createServiceSupabaseClient();
    
    // Get all active courses
    const { data: courses, error: coursesError } = await supabase
      .from('courses')
      .select('id, name, code')
      .eq('is_active', true)
      .order('name');

    if (coursesError) {
      handleServerActionError(coursesError, 'getCoursesWithSpecializations');
    }

    if (!courses || courses.length === 0) {
      return [];
    }

    // Get all specializations for these courses
    const { data: specializations, error: specsError } = await supabase
      .from('specializations')
      .select('*')
      .in('course_id', courses.map(c => c.id))
      .eq('is_active', true)
      .order('name');

    if (specsError) {
      handleServerActionError(specsError, 'getCoursesWithSpecializations');
    }

    // Group specializations by course
    const coursesWithSpecs = courses.map(course => ({
      ...course,
      specializations: (specializations || []).filter(spec => spec.course_id === course.id)
    }));

    return coursesWithSpecs;
  } catch (error) {
    handleServerActionError(error, 'getCoursesWithSpecializations');
  }
}
