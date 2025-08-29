const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase configuration in .env.local');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function checkDatabaseSchema() {
  try {
    console.log('🔍 Checking current Supabase database schema...\n');

    // Try to query each expected table to see if it exists
    const expectedTables = [
      'profiles',
      'courses',
      'specializations',
      'applications',
      'leads',
      'student_fees',
      'payment_transactions',
      'notifications',
      'student_progress',
      'academic_years',
      'academic_terms'
    ];

    console.log('📋 Checking Tables:');
    console.log('===================');

    for (const tableName of expectedTables) {
      try {
        // Try to select from the table (limit 1 to minimize data transfer)
        const { data, error } = await supabase
          .from(tableName)
          .select('*')
          .limit(1);

        if (error) {
          if (error.code === 'PGRST116') {
            console.log(`\n📊 Table: ${tableName} - ❌ DOES NOT EXIST`);
          } else {
            console.log(`\n📊 Table: ${tableName} - ⚠️  EXISTS but error: ${error.message}`);
          }
        } else {
          console.log(`\n📊 Table: ${tableName} - ✅ EXISTS`);

          // If table exists, try to get a sample row to understand structure
          if (data && data.length > 0) {
            const sampleRow = data[0];
            console.log('   Sample columns:', Object.keys(sampleRow).join(', '));
            console.log(`   Sample data: ${JSON.stringify(sampleRow, null, 2).substring(0, 200)}...`);
          } else {
            console.log('   No data in table');
          }
        }
      } catch (tableError) {
        console.log(`\n📊 Table: ${tableName} - ❌ Error checking: ${tableError.message}`);
      }
    }

    console.log('\n✅ Schema check completed!');

  } catch (error) {
    console.error('❌ Error checking schema:', error);
  }
}

checkDatabaseSchema();