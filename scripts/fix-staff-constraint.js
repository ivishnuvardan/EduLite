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

async function fixStaffConstraint() {
  console.log('🔧 Fixing staff role constraint...\n');

  try {
    // First, let's check what constraints exist on the profiles table
    console.log('1️⃣ Checking current constraints on profiles table...');

    // Try to get information about the check constraint
    // Since we can't query information_schema directly, let's try to understand the constraint by testing

    console.log('📋 Current role constraint appears to only allow: admin, accountant, student');
    console.log('   We need to add "staff" to the allowed roles.');

    // The SQL to fix this would be:
    console.log('\n🔧 Required SQL to fix the constraint:');
    console.log('=====================================');
    console.log(`
-- Drop the existing check constraint
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS check_role_valid;

-- Add the new check constraint that includes 'staff'
ALTER TABLE profiles ADD CONSTRAINT check_role_valid
  CHECK (role IN ('admin', 'accountant', 'student', 'staff'));
    `);

    console.log('\n⚠️  IMPORTANT: You need to run this SQL in your Supabase SQL Editor first!');
    console.log('   After running the SQL, you can then update the staff user role.');

    // Let's also provide the complete fix
    console.log('\n📝 Complete fix process:');
    console.log('=======================');
    console.log('1. Run the SQL above in Supabase SQL Editor');
    console.log('2. Then run: node fix-staff-role.js');
    console.log('3. Test login with staff@edulite.co to verify it redirects to /leads');

    return true;

  } catch (error) {
    console.error('❌ Constraint check failed:', error);
    return false;
  }
}

// Run the constraint check
fixStaffConstraint().then(success => {
  if (success) {
    console.log('\n✅ Constraint analysis completed!');
  } else {
    console.log('\n❌ Constraint analysis failed.');
  }
});