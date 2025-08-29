const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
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

async function executeSQL(sql) {
  try {
    // Use direct SQL execution through the REST API
    const { data, error } = await supabase
      .from('_supabase_migration_temp')
      .select('*')
      .limit(1);

    // Since we can't execute raw SQL directly, we'll need to use a different approach
    // Let's try using the Supabase client's direct query capability
    const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${supabaseServiceKey}`,
        'apikey': supabaseServiceKey
      },
      body: JSON.stringify({ sql })
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('SQL Error:', errorData);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Execution Error:', error);
    return false;
  }
}

async function applyMigration(migrationName, migrationPath) {
  console.log(`\n🔄 Applying migration: ${migrationName}`);
  console.log('='.repeat(50));

  try {
    const sql = fs.readFileSync(migrationPath, 'utf-8');

    // Split SQL into statements and filter out comments and empty lines
    const statements = sql
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));

    console.log(`📝 Found ${statements.length} SQL statements to execute`);

    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      console.log(`\n⚡ Executing statement ${i + 1}/${statements.length}...`);

      // Show first 100 characters of the statement
      const preview = statement.length > 100 ? statement.substring(0, 100) + '...' : statement;
      console.log(`   SQL: ${preview}`);

      const success = await executeSQL(statement);

      if (!success) {
        console.error(`❌ Failed to execute statement ${i + 1}`);
        return false;
      }

      console.log(`✅ Statement ${i + 1} executed successfully`);
    }

    console.log(`\n🎉 Migration ${migrationName} completed successfully!`);
    return true;

  } catch (error) {
    console.error(`❌ Error applying migration ${migrationName}:`, error);
    return false;
  }
}

async function applyAllMigrations() {
  console.log('🚀 Starting Supabase Migration Process');
  console.log('=====================================');

  const migrations = [
    {
      name: 'add_base_course_code',
      path: path.join(__dirname, 'supabase/migrations/add_base_course_code.sql')
    },
    {
      name: 'cleanup_and_restructure_data',
      path: path.join(__dirname, 'supabase/migrations/cleanup_and_restructure_data.sql')
    }
  ];

  let successCount = 0;

  for (const migration of migrations) {
    if (fs.existsSync(migration.path)) {
      const success = await applyMigration(migration.name, migration.path);
      if (success) {
        successCount++;
      }
    } else {
      console.log(`⚠️  Migration file not found: ${migration.path}`);
    }
  }

  console.log(`\n📊 Migration Summary:`);
  console.log(`   ✅ Successful: ${successCount}/${migrations.length}`);
  console.log(`   ❌ Failed: ${migrations.length - successCount}/${migrations.length}`);

  if (successCount === migrations.length) {
    console.log('\n🎊 All migrations completed successfully!');
  } else {
    console.log('\n⚠️  Some migrations failed. Please check the errors above.');
  }
}

// Run the migrations
applyAllMigrations().catch(console.error);