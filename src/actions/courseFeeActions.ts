'use server';

import { revalidatePath } from 'next/cache';
import { createServiceSupabaseClient } from '@/lib/supabase';
import { requireAuth } from '@/lib/server-auth';
import type { CourseFeeStructure, FeeItem } from '@/types';

export async function getCourseFeeStructureByCourseId(courseId: string, idToken: string): Promise<CourseFeeStructure | null> {
  await requireAuth(idToken, ['admin', 'accountant']);
  
  const supabase = createServiceSupabaseClient();
  try {
    const { data: feeStructure, error } = await supabase
      .from('coursefeestructures')
      .select('*')
      .eq('course_id', courseId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null; // Fee structure not found
      }
      throw error;
    }

    return JSON.parse(JSON.stringify({
      id: feeStructure.id,
      courseId: feeStructure.course_id,
      items: feeStructure.items || []
    } as CourseFeeStructure));
  } catch (error: unknown) {
    console.error("Error fetching course fee structure from Supabase:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to fetch course fee structure: ${errorMessage}`);
  }
}

export async function createCourseFeeStructure(courseId: string, items: FeeItem[], idToken: string): Promise<CourseFeeStructure> {
  await requireAuth(idToken, ['admin']);
  
  const supabase = createServiceSupabaseClient();
  
  const feeStructureData = {
    id: courseId, // Use courseId as the fee structure ID for simplicity
    course_id: courseId,
    items: items
  };

  const { data: newFeeStructure, error } = await supabase
    .from('coursefeestructures')
    .insert(feeStructureData)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create course fee structure: ${error.message}`);
  }

  revalidatePath('/courses');
  revalidatePath('/apply');
  
  return JSON.parse(JSON.stringify({
    id: newFeeStructure.id,
    courseId: newFeeStructure.course_id,
    items: newFeeStructure.items || []
  } as CourseFeeStructure));
}

export async function updateCourseFeeStructure(courseId: string, items: FeeItem[], idToken: string): Promise<CourseFeeStructure | null> {
  await requireAuth(idToken, ['admin']);
  
  const supabase = createServiceSupabaseClient();
  
  const { data: updatedFeeStructure, error } = await supabase
    .from('coursefeestructures')
    .update({ items: items })
    .eq('course_id', courseId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update course fee structure: ${error.message}`);
  }

  revalidatePath('/courses');
  revalidatePath('/apply');
  
  return JSON.parse(JSON.stringify({
    id: updatedFeeStructure.id,
    courseId: updatedFeeStructure.course_id,
    items: updatedFeeStructure.items || []
  } as CourseFeeStructure));
}