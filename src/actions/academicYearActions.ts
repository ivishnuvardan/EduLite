'use server'

import { createServiceSupabaseClient } from '@/lib/supabase'
import { requireAuthSecure } from '@/lib/server-auth'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { handleServerActionError, ValidationError } from '@/lib/errors'
import type { AcademicYear, AcademicTerm } from '@/types'

// Input validation schemas
const academicYearSchema = z.object({
  name: z.string()
    .min(9, 'Academic year name must be at least 9 characters (e.g., 2022-2025)')
    .max(9, 'Academic year name must be exactly 9 characters')
    .regex(/^\d{4}-\d{4}$/, 'Academic year must be in format YYYY-YYYY (e.g., 2022-2025)')
    .refine((name) => {
      const [startYear, endYear] = name.split('-').map(Number);
      const duration = endYear - startYear;
      return duration >= 2 && duration <= 4;
    }, 'Academic year duration must be 2-4 years (PG: 2 years, UG: 3-4 years)'),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Start date must be in YYYY-MM-DD format'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'End date must be in YYYY-MM-DD format'),
})

const academicTermSchema = z.object({
  academicYearId: z.string().uuid('Invalid academic year ID'),
  name: z.string().min(3, 'Term name must be at least 3 characters').max(50, 'Term name must be less than 50 characters'),
  termNumber: z.number().int().min(1, 'Term number must be at least 1').max(10, 'Term number must be less than 10'),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Start date must be in YYYY-MM-DD format'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'End date must be in YYYY-MM-DD format'),
})

/**
 * Get all academic years with optional terms
 */
export async function getAcademicYears(includeTerms: boolean = false): Promise<AcademicYear[]> {
  try {
    await requireAuthSecure(['admin', 'accountant'])
    
    const supabase = createServiceSupabaseClient()
    
    const query = supabase
      .from('academic_years')
      .select(includeTerms ? `
        *,
        academic_terms:academic_terms(*)
      ` : '*')
      .order('start_date', { ascending: false })

    const { data, error } = await query

    if (error) {
      // If tables don't exist yet, return empty array instead of throwing error
      if (error.code === 'PGRST200' || error.message?.includes('Could not find a relationship')) {
        console.log('Academic years tables not found. Please run the setup first.')
        return []
      }
      handleServerActionError(error, 'getAcademicYears')
    }

    if (!data) return []

    // Transform database fields to match TypeScript interface
    return data.map((year: any) => ({
      id: year.id,
      name: year.name,
      startDate: year.start_date,
      endDate: year.end_date,
      isCurrent: year.is_current,
      isActive: year.is_active,
      createdAt: year.created_at,
      updatedAt: year.updated_at,
      ...(includeTerms && year.academic_terms && {
        terms: year.academic_terms.map((term: any) => ({
          id: term.id,
          academicYearId: term.academic_year_id,
          name: term.name,
          termNumber: term.term_number,
          startDate: term.start_date,
          endDate: term.end_date,
          isCurrent: term.is_current,
          isActive: term.is_active,
          createdAt: term.created_at,
          updatedAt: term.updated_at,
        }))
      })
    }))
  } catch (error) {
    handleServerActionError(error, 'getAcademicYears')
  }
}

/**
 * Get active academic years
 */
export async function getActiveAcademicYears(): Promise<AcademicYear[]> {
  try {
    const supabase = createServiceSupabaseClient()
    const { data, error } = await supabase
      .from('academic_years')
      .select(`
        *,
        academic_terms:academic_terms(*)
      `)
      .eq('is_active', true)
      .order('start_date', { ascending: false })

    if (error) {
      handleServerActionError(error, 'getActiveAcademicYears')
    }

    if (!data) return []

    return data.map((year: any) => ({
      id: year.id,
      name: year.name,
      startDate: year.start_date,
      endDate: year.end_date,
      isCurrent: year.is_current,
      isActive: year.is_active,
      createdAt: year.created_at,
      updatedAt: year.updated_at,
      terms: year.academic_terms?.map((term: any) => ({
        id: term.id,
        academicYearId: term.academic_year_id,
        name: term.name,
        termNumber: term.term_number,
        startDate: term.start_date,
        endDate: term.end_date,
        isCurrent: term.is_current,
        isActive: term.is_active,
        createdAt: term.created_at,
        updatedAt: term.updated_at,
      })) || []
    }))
  } catch (error) {
    handleServerActionError(error, 'getActiveAcademicYears')
  }
}

/**
 * Create a new academic year
 */
export async function createAcademicYear(formData: FormData): Promise<AcademicYear> {
  try {
    await requireAuthSecure(['admin'])
    
    const rawData = {
      name: formData.get('name') as string,
      startDate: formData.get('startDate') as string,
      endDate: formData.get('endDate') as string,
    }
    
    const validatedData = academicYearSchema.parse(rawData)
    
    // Validate date logic
    const startDate = new Date(validatedData.startDate)
    const endDate = new Date(validatedData.endDate)
    
    if (endDate <= startDate) {
      throw new ValidationError('End date must be after start date')
    }
    
    const supabase = createServiceSupabaseClient()

    const { data, error } = await supabase
      .from('academic_years')
      .insert({
        name: validatedData.name,
        start_date: validatedData.startDate,
        end_date: validatedData.endDate,
      })
      .select()
      .single()

    if (error) {
      if (error.code === '23505') { // Unique constraint violation
        throw new ValidationError('An academic year with this name already exists')
      }
      handleServerActionError(error, 'createAcademicYear')
    }

    revalidatePath('/academic-years')
    
    return {
      id: data.id,
      name: data.name,
      startDate: data.start_date,
      endDate: data.end_date,
      isCurrent: data.is_current,
      isActive: data.is_active,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    }
  } catch (error) {
    handleServerActionError(error, 'createAcademicYear')
  }
}

/**
 * Update an academic year
 */
export async function updateAcademicYear(id: string, formData: FormData): Promise<AcademicYear> {
  try {
    await requireAuthSecure(['admin'])
    
    const rawData = {
      name: formData.get('name') as string,
      startDate: formData.get('startDate') as string,
      endDate: formData.get('endDate') as string,
    }
    
    const validatedData = academicYearSchema.parse(rawData)
    
    // Validate date logic
    const startDate = new Date(validatedData.startDate)
    const endDate = new Date(validatedData.endDate)
    
    if (endDate <= startDate) {
      throw new ValidationError('End date must be after start date')
    }
    
    const supabase = createServiceSupabaseClient()

    const { data, error } = await supabase
      .from('academic_years')
      .update({
        name: validatedData.name,
        start_date: validatedData.startDate,
        end_date: validatedData.endDate,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single()

    if (error) {
      if (error.code === '23505') { // Unique constraint violation
        throw new ValidationError('An academic year with this name already exists')
      }
      handleServerActionError(error, 'updateAcademicYear')
    }

    revalidatePath('/academic-years')
    
    return {
      id: data.id,
      name: data.name,
      startDate: data.start_date,
      endDate: data.end_date,
      isCurrent: data.is_current,
      isActive: data.is_active,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    }
  } catch (error) {
    handleServerActionError(error, 'updateAcademicYear')
  }
}

/**
 * Toggle academic year active status
 */
export async function toggleAcademicYearStatus(id: string, isActive: boolean): Promise<void> {
  try {
    await requireAuthSecure(['admin'])
    
    const supabase = createServiceSupabaseClient()

    const { error } = await supabase
      .from('academic_years')
      .update({ is_active: isActive, updated_at: new Date().toISOString() })
      .eq('id', id)

    if (error) {
      handleServerActionError(error, 'toggleAcademicYearStatus')
    }

    revalidatePath('/academic-years')
  } catch (error) {
    handleServerActionError(error, 'toggleAcademicYearStatus')
  }
}

/**
 * Delete an academic year
 */
export async function deleteAcademicYear(id: string): Promise<void> {
  try {
    await requireAuthSecure(['admin'])
    
    const supabase = createServiceSupabaseClient()
    
    // Check if this academic year has associated data
    const { data: associatedData } = await supabase
      .from('applications')
      .select('id')
      .eq('academic_year_id', id)
      .limit(1)
    
    if (associatedData && associatedData.length > 0) {
      throw new ValidationError('Cannot delete academic year. It has associated applications or records.')
    }

    const { error } = await supabase
      .from('academic_years')
      .delete()
      .eq('id', id)

    if (error) {
      if (error.code === '23503') { // Foreign key constraint violation
        throw new ValidationError('Cannot delete academic year. It has associated terms or records.')
      }
      handleServerActionError(error, 'deleteAcademicYear')
    }

    revalidatePath('/academic-years')
  } catch (error) {
    handleServerActionError(error, 'deleteAcademicYear')
  }
}

/**
 * Get academic terms for a specific year
 */
export async function getAcademicTerms(academicYearId: string): Promise<AcademicTerm[]> {
  try {
    await requireAuthSecure(['admin', 'accountant'])
    
    const supabase = createServiceSupabaseClient()
    const { data, error } = await supabase
      .from('academic_terms')
      .select('*')
      .eq('academic_year_id', academicYearId)
      .order('term_number')

    if (error) {
      handleServerActionError(error, 'getAcademicTerms')
    }

    if (!data) return []

    return data.map((term: any) => ({
      id: term.id,
      academicYearId: term.academic_year_id,
      name: term.name,
      termNumber: term.term_number,
      startDate: term.start_date,
      endDate: term.end_date,
      isCurrent: term.is_current,
      isActive: term.is_active,
      createdAt: term.created_at,
      updatedAt: term.updated_at,
    }))
  } catch (error) {
    handleServerActionError(error, 'getAcademicTerms')
  }
}

/**
 * Create a new academic term
 */
export async function createAcademicTerm(formData: FormData): Promise<AcademicTerm> {
  try {
    await requireAuthSecure(['admin'])
    
    const rawData = {
      academicYearId: formData.get('academicYearId') as string,
      name: formData.get('name') as string,
      termNumber: parseInt(formData.get('termNumber') as string),
      startDate: formData.get('startDate') as string,
      endDate: formData.get('endDate') as string,
    }
    
    const validatedData = academicTermSchema.parse(rawData)
    
    // Validate date logic
    const startDate = new Date(validatedData.startDate)
    const endDate = new Date(validatedData.endDate)
    
    if (endDate <= startDate) {
      throw new ValidationError('End date must be after start date')
    }
    
    const supabase = createServiceSupabaseClient()

    const { data, error } = await supabase
      .from('academic_terms')
      .insert({
        academic_year_id: validatedData.academicYearId,
        name: validatedData.name,
        term_number: validatedData.termNumber,
        start_date: validatedData.startDate,
        end_date: validatedData.endDate,
      })
      .select()
      .single()

    if (error) {
      if (error.code === '23505') { // Unique constraint violation
        throw new ValidationError('A term with this number or name already exists for this academic year')
      }
      handleServerActionError(error, 'createAcademicTerm')
    }

    revalidatePath('/academic-years')
    
    return {
      id: data.id,
      academicYearId: data.academic_year_id,
      name: data.name,
      termNumber: data.term_number,
      startDate: data.start_date,
      endDate: data.end_date,
      isCurrent: data.is_current,
      isActive: data.is_active,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    }
  } catch (error) {
    handleServerActionError(error, 'createAcademicTerm')
  }
}

/**
 * Toggle academic term active status
 */
export async function toggleAcademicTermStatus(id: string, isActive: boolean): Promise<void> {
  try {
    await requireAuthSecure(['admin'])
    
    const supabase = createServiceSupabaseClient()

    const { error } = await supabase
      .from('academic_terms')
      .update({ is_active: isActive, updated_at: new Date().toISOString() })
      .eq('id', id)

    if (error) {
      handleServerActionError(error, 'toggleAcademicTermStatus')
    }

    revalidatePath('/academic-years')
  } catch (error) {
    handleServerActionError(error, 'toggleAcademicTermStatus')
  }
}

/**
 * Set current academic term
 */
export async function setCurrentAcademicTerm(termId: string): Promise<void> {
  try {
    await requireAuthSecure(['admin'])
    
    const supabase = createServiceSupabaseClient()

    // First, unset all terms as current
    await supabase
      .from('academic_terms')
      .update({ is_current: false })
      .neq('id', termId)

    // Then set the specified term as current
    const { error } = await supabase
      .from('academic_terms')
      .update({ is_current: true, updated_at: new Date().toISOString() })
      .eq('id', termId)

    if (error) {
      handleServerActionError(error, 'setCurrentAcademicTerm')
    }

    revalidatePath('/academic-years')
  } catch (error) {
    handleServerActionError(error, 'setCurrentAcademicTerm')
  }
}

/**
 * Delete an academic term
 */
export async function deleteAcademicTerm(id: string): Promise<void> {
  try {
    await requireAuthSecure(['admin'])
    
    const supabase = createServiceSupabaseClient()

    const { error } = await supabase
      .from('academic_terms')
      .delete()
      .eq('id', id)

    if (error) {
      if (error.code === '23503') { // Foreign key constraint violation
        throw new ValidationError('Cannot delete academic term. It has associated records.')
      }
      handleServerActionError(error, 'deleteAcademicTerm')
    }

    revalidatePath('/academic-years')
  } catch (error) {
    handleServerActionError(error, 'deleteAcademicTerm')
  }
}
