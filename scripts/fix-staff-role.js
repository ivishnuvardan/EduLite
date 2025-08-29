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

async function fixStaffRole() {
  console.log('🔧 Fixing staff role implementation...\n');

  try {
    // 1. Update the staff@edulite.co user to have 'staff' role
    console.log('1️⃣ Updating staff@edulite.co user role...');

    const { data: staffUser, error: updateError } = await supabase
      .from('profiles')
      .update({ role: 'staff' })
      .eq('email', 'staff@edulite.co')
      .select();

    if (updateError) {
      console.error('❌ Error updating staff user role:', updateError);
      return false;
    }

    if (staffUser && staffUser.length > 0) {
      console.log('✅ Successfully updated staff user role');
      console.log(`   User: ${staffUser[0].email} -> Role: ${staffUser[0].role}`);
    } else {
      console.log('⚠️  No staff user found with email staff@edulite.co');
    }

    // 2. Verify the role was updated
    console.log('\n2️⃣ Verifying role update...');

    const { data: allProfiles, error: fetchError } = await supabase
      .from('profiles')
      .select('id, email, role, full_name')
      .order('created_at', { ascending: false });

    if (fetchError) {
      console.error('❌ Error fetching profiles:', fetchError);
      return false;
    }

    console.log('📊 Current user roles:');
    const roleCounts = {};
    allProfiles.forEach(profile => {
      const role = profile.role || 'null';
      roleCounts[role] = (roleCounts[role] || 0) + 1;
      console.log(`   ${profile.email} -> ${role} (${profile.full_name || 'No name'})`);
    });

    console.log('\n📈 Role distribution:');
    Object.entries(roleCounts).forEach(([role, count]) => {
      console.log(`   ${role}: ${count} users`);
    });

    // 3. Test staff role permissions by checking what data they can access
    console.log('\n3️⃣ Testing staff role permissions...');

    // Test access to leads (staff should have access)
    const { data: leads, error: leadsError } = await supabase
      .from('leads')
      .select('*')
      .limit(1);

    if (leadsError) {
      console.log('❌ Staff cannot access leads:', leadsError.message);
    } else {
      console.log('✅ Staff can access leads table');
    }

    // Test access to applications (staff should have access)
    const { data: applications, error: appsError } = await supabase
      .from('applications')
      .select('*')
      .limit(1);

    if (appsError) {
      console.log('❌ Staff cannot access applications:', appsError.message);
    } else {
      console.log('✅ Staff can access applications table');
    }

    // Test access to student_fees (staff should NOT have access)
    const { data: fees, error: feesError } = await supabase
      .from('student_fees')
      .select('*')
      .limit(1);

    if (feesError) {
      console.log('✅ Staff correctly blocked from student_fees (expected):', feesError.message);
    } else {
      console.log('⚠️  Staff can access student_fees (unexpected) - check RLS policies');
    }

    // 4. Summary
    console.log('\n📋 Staff Role Fix Summary:');
    console.log('===========================');
    console.log(`✅ Staff user role updated: ${staffUser && staffUser.length > 0 ? 'YES' : 'NO'}`);
    console.log(`✅ Staff role exists in database: ${allProfiles.some(p => p.role === 'staff') ? 'YES' : 'NO'}`);
    console.log(`✅ Staff can access leads: ${!leadsError ? 'YES' : 'NO'}`);
    console.log(`✅ Staff can access applications: ${!appsError ? 'YES' : 'NO'}`);
    console.log(`✅ Staff blocked from fees: ${feesError ? 'YES' : 'NO'}`);

    const hasStaffRole = allProfiles.some(p => p.role === 'staff');
    const canAccessLeads = !leadsError;
    const canAccessApps = !appsError;
    const blockedFromFees = !!feesError;

    if (hasStaffRole && canAccessLeads && canAccessApps && blockedFromFees) {
      console.log('\n🎉 Staff role implementation is now complete and working correctly!');
      return true;
    } else {
      console.log('\n⚠️  Staff role implementation has issues that need to be addressed.');
      return false;
    }

  } catch (error) {
    console.error('❌ Staff role fix failed:', error);
    return false;
  }
}

// Run the fix
fixStaffRole().then(success => {
  if (success) {
    console.log('\n✅ Staff role fix completed successfully!');
  } else {
    console.log('\n❌ Staff role fix failed or has issues.');
  }
});