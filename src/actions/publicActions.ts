'use server';
import { createServiceSupabaseClient } from '@/lib/supabase';
import type { CourseFeeStructure } from '@/types';



/**
 * Fetches the fee structure for a given course. This is a public action and does not require authentication.
 * @param courseId The ID of the course.
 * @returns The course fee structure or null if not found.
 */
export async function getPublicCourseFeeStructure(courseId: string): Promise<CourseFeeStructure | null> {
  const supabase = createServiceSupabaseClient();
  try {
    const { data: feeStructure, error } = await supabase
      .from('coursefeestructures')
      .select('*')
      .eq('id', courseId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null; // Fee structure not found
      }
      throw error;
    }

    return JSON.parse(JSON.stringify(feeStructure as CourseFeeStructure));
  } catch (error: unknown) {
    console.error("Error fetching course fee structure from Supabase:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to fetch course fee structure: ${errorMessage}`);
  }
}
