/**
 * Migration Runner for Academic Years
 * 
 * This script helps run database migrations for the academic year feature.
 * Run this once to set up the academic years and terms tables.
 */

import { createServiceSupabaseClient } from '@/lib/supabase'
import { readFileSync } from 'fs'
import { join } from 'path'

export async function runAcademicYearsMigration() {
  try {
    const supabase = createServiceSupabaseClient()
    
    // Read the migration SQL file
    const migrationPath = join(process.cwd(), 'src/lib/migrations/001_academic_years.sql')
    const migrationSQL = readFileSync(migrationPath, 'utf-8')
    
    // Split the SQL into individual statements
    const statements = migrationSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'))
    
    console.log(`Running ${statements.length} migration statements...`)
    
    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i]
      console.log(`Executing statement ${i + 1}/${statements.length}...`)
      
      const { error } = await supabase.rpc('exec_sql', { sql: statement })
      
      if (error) {
        console.error(`Error in statement ${i + 1}:`, error)
        throw error
      }
    }
    
    console.log('✅ Academic years migration completed successfully!')
    
    // Verify the migration by checking if tables exist
    const { data: _academicYears, error: verifyError } = await supabase
      .from('academic_years')
      .select('*')
      .limit(1)
    
    if (verifyError) {
      console.error('❌ Migration verification failed:', verifyError)
      throw verifyError
    }
    
    console.log('✅ Migration verification passed!')
    return true
    
  } catch (error) {
    console.error('❌ Migration failed:', error)
    throw error
  }
}

// Alternative approach using direct SQL execution
export async function runAcademicYearsMigrationDirect() {
  try {
    const supabase = createServiceSupabaseClient()
    
    console.log('Creating academic_years table...')
    
    // Create academic_years table
    const { error: yearTableError } = await supabase.rpc('exec_sql', {
      sql: `
        CREATE TABLE IF NOT EXISTS academic_years (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          name VARCHAR(50) NOT NULL UNIQUE,
          start_date DATE NOT NULL,
          end_date DATE NOT NULL,
          is_current BOOLEAN DEFAULT false,
          is_active BOOLEAN DEFAULT true,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          CONSTRAINT academic_years_date_order CHECK (end_date > start_date),
          CONSTRAINT academic_years_name_format CHECK (name ~ '^[0-9]{4}-[0-9]{4}$')
        );
      `
    })
    
    if (yearTableError) {
      console.error('Error creating academic_years table:', yearTableError)
      throw yearTableError
    }
    
    console.log('Creating academic_terms table...')
    
    // Create academic_terms table
    const { error: termTableError } = await supabase.rpc('exec_sql', {
      sql: `
        CREATE TABLE IF NOT EXISTS academic_terms (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          academic_year_id UUID NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
          name VARCHAR(50) NOT NULL,
          term_number INTEGER NOT NULL,
          start_date DATE NOT NULL,
          end_date DATE NOT NULL,
          is_current BOOLEAN DEFAULT false,
          is_active BOOLEAN DEFAULT true,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          CONSTRAINT academic_terms_date_order CHECK (end_date > start_date),
          CONSTRAINT academic_terms_term_number_positive CHECK (term_number > 0),
          UNIQUE(academic_year_id, term_number),
          UNIQUE(academic_year_id, name)
        );
      `
    })
    
    if (termTableError) {
      console.error('Error creating academic_terms table:', termTableError)
      throw termTableError
    }
    
    console.log('Creating indexes...')
    
    // Create indexes
    const indexes = [
      'CREATE INDEX IF NOT EXISTS idx_academic_years_current ON academic_years(is_current) WHERE is_current = true;',
      'CREATE INDEX IF NOT EXISTS idx_academic_years_active ON academic_years(is_active) WHERE is_active = true;',
      'CREATE INDEX IF NOT EXISTS idx_academic_terms_current ON academic_terms(is_current) WHERE is_current = true;',
      'CREATE INDEX IF NOT EXISTS idx_academic_terms_year ON academic_terms(academic_year_id);',
      'CREATE INDEX IF NOT EXISTS idx_academic_terms_active ON academic_terms(is_active) WHERE is_active = true;'
    ]
    
    for (const indexSQL of indexes) {
      const { error } = await supabase.rpc('exec_sql', { sql: indexSQL })
      if (error) {
        console.warn('Index creation warning:', error)
      }
    }
    
    console.log('Inserting default academic year...')
    
    // Insert default academic year if none exists
    const { data: existingYears } = await supabase
      .from('academic_years')
      .select('id')
      .limit(1)
    
    if (!existingYears || existingYears.length === 0) {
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
        throw insertError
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
        throw termsError
      }
    }
    
    console.log('✅ Academic years migration completed successfully!')
    return true
    
  } catch (error) {
    console.error('❌ Migration failed:', error)
    throw error
  }
}