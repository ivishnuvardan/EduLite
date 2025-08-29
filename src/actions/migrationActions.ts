'use server'

import { createServiceSupabaseClient } from '@/lib/supabase'
import { requireAuthSecure } from '@/lib/server-auth'
import { handleServerActionError } from '@/lib/errors'

/**
 * Run the academic years migration
 * This is a simplified version that assumes tables are created manually via SQL
 */
export async function runAcademicYearsMigration(): Promise<{ success: boolean; message: string }> {
  try {
    await requireAuthSecure(['admin'])
    
    const supabase = createServiceSupabaseClient()
    
    console.log('Starting academic years migration...')
    
    // Check if tables already exist and have data
    const { data: existingYears, error: checkError } = await supabase
      .from('academic_years')
      .select('id')
      .limit(1)
    
    if (!checkError && existingYears && existingYears.length > 0) {
      return {
        success: true,
        message: 'Academic years tables already exist with data. Migration not needed.'
      }
    }
    
    // If we get here, either tables don't exist or they're empty
    if (checkError) {
      // Tables likely don't exist
      return {
        success: false,
        message: 'Academic years tables do not exist. Please run the SQL migration manually first using the provided SQL file (src/lib/migrations/001_academic_years.sql) in your Supabase SQL editor.'
      }
    }
    
    console.log('Tables exist but are empty. Inserting default data...')
    
    // Insert default academic year if none exists
    const { data: newYear, error: insertError } = await supabase
      .from('academic_years')
      .insert({
        name: '2024-2025',
        start_date: '2024-07-01',
        end_date: '2025-06-30',
        is_current: true,
        is_active: true
      })
      .select()
      .single()
    
    if (insertError) {
      console.error('Error inserting default academic year:', insertError)
      throw new Error(`Failed to insert default academic year: ${insertError.message}`)
    }
    
    console.log('Creating default terms...')
    
    // Insert default terms
    const terms = [
      {
        academic_year_id: newYear.id,
        name: 'Semester 1',
        term_number: 1,
        start_date: '2024-07-01',
        end_date: '2024-12-31',
        is_current: true
      },
      {
        academic_year_id: newYear.id,
        name: 'Semester 2',
        term_number: 2,
        start_date: '2025-01-01',
        end_date: '2025-06-30',
        is_current: false
      }
    ]
    
    const { error: termsError } = await supabase
      .from('academic_terms')
      .insert(terms)
    
    if (termsError) {
      console.error('Error inserting default terms:', termsError)
      throw new Error(`Failed to insert default terms: ${termsError.message}`)
    }
    
    console.log('✅ Academic years migration completed successfully!')
    
    return {
      success: true,
      message: 'Academic years migration completed successfully! Default academic year 2024-2025 with 2 semesters has been created. You can now use the Academic Years feature.'
    }
    
  } catch (error) {
    console.error('❌ Migration failed:', error)
    handleServerActionError(error, 'runAcademicYearsMigration')
  }
}

/**
 * Check if academic years migration has been run
 */
export async function checkAcademicYearsMigration(): Promise<boolean> {
  try {
    const supabase = createServiceSupabaseClient()
    
    const { data: _data, error } = await supabase
      .from('academic_years')
      .select('id')
      .limit(1)
    
    // If no error and we get data (even empty), tables exist
    return !error
  } catch (_error) {
    return false
  }
}

/**
 * Run the academic integration migration (Phase 2)
 */
export async function runAcademicIntegrationMigration(): Promise<{ success: boolean; message: string }> {
  try {
    await requireAuthSecure(['admin'])
    
    const supabase = createServiceSupabaseClient()
    
    console.log('Starting academic integration migration (Phase 2)...')
    
    // Check if academic years tables exist first
    const tablesExist = await checkAcademicYearsMigration()
    if (!tablesExist) {
      return {
        success: false,
        message: 'Academic years tables do not exist. Please run Phase 1 migration first.'
      }
    }
    
    // Get current academic year
    const { data: currentYear, error: currentYearError } = await supabase
      .from('academic_years')
      .select('id, name')
      .eq('is_current', true)
      .single()
    
    if (currentYearError || !currentYear) {
      return {
        success: false,
        message: 'No current academic year found. Please set a current academic year first.'
      }
    }
    
    console.log(`Using current academic year: ${currentYear.name}`)
    
    // Check if integration has already been done by looking for academic_year_id in applications
    const { data: sampleApp } = await supabase
      .from('applications')
      .select('academic_year_id')
      .not('academic_year_id', 'is', null)
      .limit(1)
    
    if (sampleApp && sampleApp.length > 0) {
      return {
        success: true,
        message: 'Academic integration has already been completed.'
      }
    }
    
    console.log('Associating existing applications with current academic year...')
    
    // Associate existing applications with current academic year
    const { error: appsError } = await supabase
      .from('applications')
      .update({ academic_year_id: currentYear.id })
      .is('academic_year_id', null)
    
    if (appsError) {
      console.warn('Warning updating applications:', appsError)
    }
    
    console.log('Associating existing student fees with current academic year...')
    
    // Associate existing student fees with current academic year
    const { error: feesError } = await supabase
      .from('student_fees')
      .update({ academic_year_id: currentYear.id })
      .is('academic_year_id', null)
    
    if (feesError) {
      console.warn('Warning updating student fees:', feesError)
    }
    
    console.log('Associating existing leads with current academic year...')
    
    // Associate existing leads with current academic year
    const { error: leadsError } = await supabase
      .from('leads')
      .update({ academic_year_id: currentYear.id })
      .is('academic_year_id', null)
    
    if (leadsError) {
      console.warn('Warning updating leads:', leadsError)
    }
    
    console.log('✅ Academic integration migration completed successfully!')
    
    return {
      success: true,
      message: `Academic integration completed successfully! Existing data has been associated with the current academic year: ${currentYear.name}`
    }
    
  } catch (error) {
    console.error('❌ Integration migration failed:', error)
    handleServerActionError(error, 'runAcademicIntegrationMigration')
  }
}

/**
 * Check if academic integration migration has been run
 */
export async function checkAcademicIntegrationMigration(): Promise<boolean> {
  try {
    const supabase = createServiceSupabaseClient()
    
    // Check if applications table has academic_year_id column with data
    const { data, error } = await supabase
      .from('applications')
      .select('academic_year_id')
      .not('academic_year_id', 'is', null)
      .limit(1)
    
    return !error && data && data.length > 0
  } catch (_error) {
    return false
  }
}