
'use server';

import { createServiceSupabaseClient } from '@/lib/supabase';
import { requireAuth } from '@/lib/server-auth';
import type { StudentCourseProgress } from '@/types';
import { revalidatePath } from 'next/cache';

const _PROGRESS_COLLECTION = 'student_progress';

/**
 * Fetches the progress for a specific student in a specific course.
 * @param studentId The UID of the student.
 * @param courseId The ID of the course.
 * @param idToken The Supabase JWT token of the calling user.
 * @returns The student's progress object or null if not found.
 */
export async function getStudentProgressForCourse(studentId: string, courseId: string, idToken: string): Promise<StudentCourseProgress | null> {
    const authenticatedUser = await requireAuth(idToken, ['student', 'admin', 'accountant']);

    // A student can only view their own progress. Admins and accountants can view any.
    if (authenticatedUser.role === 'student' && authenticatedUser.id !== studentId) {
        throw new Error("Forbidden: You can only view your own progress.");
    }

    const supabase = createServiceSupabaseClient();
    const { data: progress, error } = await supabase
        .from('student_progress')
        .select('*')
        .eq('student_id', studentId)
        .eq('course_id', courseId)
        .single();

    if (error) {
        if (error.code === 'PGRST116') {
            return null; // No progress found
        }
        throw new Error(`Failed to fetch student progress: ${error.message}`);
    }

    // Transform database fields to match TypeScript interface
    const transformedProgress: StudentCourseProgress = {
        id: progress.id,
        studentId: progress.student_id,
        courseId: progress.course_id,
        completedUnits: progress.completed_units || []
    };

    return transformedProgress;
}

/**
 * Updates or creates a student's progress for a course.
 * @param studentId The UID of the student.
 * @param courseId The ID of the course.
 * @param completedUnits An array of completed unit IDs.
 * @param idToken The Supabase JWT token of the calling user.
 * @returns The updated progress object.
 */
export async function updateStudentProgress(studentId: string, courseId: string, completedUnits: string[], idToken: string): Promise<StudentCourseProgress> {
    const authenticatedUser = await requireAuth(idToken, ['student']);

    // A student can only update their own progress.
    if (authenticatedUser.id !== studentId) {
        throw new Error("Forbidden: You can only update your own progress.");
    }

    const _progressData: Omit<StudentCourseProgress, 'id'> = {
        studentId,
        courseId,
        completedUnits,
    };

    const supabase = createServiceSupabaseClient();
    // Try to update existing progress first
    const { data: updatedProgress, error: updateError } = await supabase
        .from('student_progress')
        .update({ completed_units: completedUnits })
        .eq('student_id', studentId)
        .eq('course_id', courseId)
        .select()
        .single();

    if (updateError && updateError.code === 'PGRST116') {
        // No existing progress found, create new one
        const { data: newProgress, error: insertError } = await supabase
            .from('student_progress')
            .insert({
                student_id: studentId,
                course_id: courseId,
                completed_units: completedUnits
            })
            .select()
            .single();

        if (insertError) {
            throw new Error(`Failed to create student progress: ${insertError.message}`);
        }

        // Transform database fields to match TypeScript interface
        const transformedNewProgress: StudentCourseProgress = {
            id: newProgress.id,
            studentId: newProgress.student_id,
            courseId: newProgress.course_id,
            completedUnits: newProgress.completed_units || []
        };

        revalidatePath(`/my-courses/${courseId}`);
        return transformedNewProgress;
    } else if (updateError) {
        throw new Error(`Failed to update student progress: ${updateError.message}`);
    }

    // Transform database fields to match TypeScript interface
    const transformedUpdatedProgress: StudentCourseProgress = {
        id: updatedProgress.id,
        studentId: updatedProgress.student_id,
        courseId: updatedProgress.course_id,
        completedUnits: updatedProgress.completed_units || []
    };

    revalidatePath(`/my-courses/${courseId}`);
    return transformedUpdatedProgress;
}

/**
 * Fetches all progress records for a given student across all their courses.
 * @param studentId The UID of the student.
 * @param idToken The Supabase JWT token of the calling user.
 * @returns An array of student progress objects.
 */
export async function getStudentProgressForAllCourses(studentId: string, idToken: string): Promise<StudentCourseProgress[]> {
    const authenticatedUser = await requireAuth(idToken, ['student', 'admin', 'accountant']);

    if (authenticatedUser.role === 'student' && authenticatedUser.id !== studentId) {
        throw new Error("Forbidden: You can only view your own progress.");
    }

    const supabase = createServiceSupabaseClient();
    const { data: progressList, error } = await supabase
        .from('student_progress')
        .select('*')
        .eq('student_id', studentId);

    if (error) {
        throw new Error(`Failed to fetch student progress: ${error.message}`);
    }

    if (!progressList || progressList.length === 0) {
        return [];
    }

    // Transform database fields to match TypeScript interface
    const transformedProgressList: StudentCourseProgress[] = progressList.map(progress => ({
        id: progress.id,
        studentId: progress.student_id,
        courseId: progress.course_id,
        completedUnits: progress.completed_units || []
    }));

    return transformedProgressList;
}
