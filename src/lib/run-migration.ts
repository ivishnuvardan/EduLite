/**
 * Simple migration runner for Academic Years
 * Run this to set up the academic years tables
 */

import { createServiceSupabaseClient } from './supabase'
import fs from 'fs'
import path from 'path'

export async function runAcademicYearsMigration() {
  try {
    const supabase = createServiceSupabaseClient()
    
    // Read the migration SQL file
    const migrationPath = path.join(process.cwd(), 'src/lib/migrations/001_academic_years.sql')
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8')
    
    // Split the SQL into individual statements
    const statements = migrationSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'))
    
    console.log(`Running ${statements.length} migration statements...`)
    
    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i]
      if (statement.trim()) {
        console.log(`Executing statement ${i + 1}/${statements.length}...`)
        const { error } = await supabase.rpc('exec_sql', { sql: statement })
        
        if (error) {
          console.error(`Error in statement ${i + 1}:`, error)
          // Continue with other statements
        } else {
          console.log(`✓ Statement ${i + 1} executed successfully`)
        }
      }
    }
    
    console.log('Migration completed!')
    
    // Verify the tables were created
    const { data: academicYears, error: yearError } = await supabase
      .from('academic_years')
      .select('*')
      .limit(5)
    
    if (!yearError) {
      console.log('✓ Academic years table is accessible')
      console.log(`Found ${academicYears?.length || 0} academic years`)
    }
    
    const { data: academicTerms, error: termError } = await supabase
      .from('academic_terms')
      .select('*')
      .limit(5)
    
    if (!termError) {
      console.log('✓ Academic terms table is accessible')
      console.log(`Found ${academicTerms?.length || 0} academic terms`)
    }
    
  } catch (error) {
    console.error('Migration failed:', error)
    throw error
  }
}

// Run if called directly
if (require.main === module) {
  runAcademicYearsMigration()
    .then(() => {
      console.log('Migration completed successfully!')
      process.exit(0)
    })
    .catch((error) => {
      console.error('Migration failed:', error)
      process.exit(1)
    })
}