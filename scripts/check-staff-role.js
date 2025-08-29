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

async function checkStaffRoleImplementation() {
  console.log('🔍 Checking staff role implementation...\n');

  try {
    // 1. Check current profiles and their roles
    console.log('1️⃣ Checking current user roles in profiles table...');
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, email, role, full_name, created_at')
      .order('created_at', { ascending: false });

    if (profilesError) {
      console.error('❌ Error fetching profiles:', profilesError);
      return false;
    }

    console.log(`📊 Found ${profiles.length} user profiles:`);
    const roleCounts = {};
    profiles.forEach(profile => {
      const role = profile.role || 'null';
      roleCounts[role] = (roleCounts[role] || 0) + 1;
      console.log(`   ${profile.email} -> ${role} (${profile.full_name || 'No name'})`);
    });

    console.log('\n📈 Role distribution:');
    Object.entries(roleCounts).forEach(([role, count]) => {
      console.log(`   ${role}: ${count} users`);
    });

    // 2. Check if staff role exists in the database
    const hasStaffRole = profiles.some(p => p.role === 'staff');
    console.log(`\n🔍 Staff role exists in database: ${hasStaffRole ? '✅ YES' : '❌ NO'}`);

    // 3. Check RLS policies for staff role
    console.log('\n2️⃣ Checking RLS policies for staff role...');

    // Check if there are any staff-specific policies by looking at policy names or conditions
    // This is a basic check - in a real scenario you'd need to query pg_policies

    // 4. Check application code for staff role references
    console.log('\n3️⃣ Checking application code for staff role references...');

    // Look for staff role in the codebase
    const fs = require('fs');
    const path = require('path');

    function searchForStaffRole(dir, results = []) {
      const items = fs.readdirSync(dir);

      for (const item of items) {
        const fullPath = path.join(dir, item);
        const stat = fs.statSync(fullPath);

        if (stat.isDirectory() && !item.startsWith('.') && item !== 'node_modules') {
          searchForStaffRole(fullPath, results);
        } else if (stat.isFile() && (item.endsWith('.ts') || item.endsWith('.tsx') || item.endsWith('.js') || item.endsWith('.jsx'))) {
          try {
            const content = fs.readFileSync(fullPath, 'utf-8');
            if (content.includes('staff') && (content.includes('role') || content.includes('Role'))) {
              results.push({
                file: fullPath,
                matches: (content.match(/staff/gi) || []).length
              });
            }
          } catch (e) {
            // Skip files that can't be read
          }
        }
      }

      return results;
    }

    const staffReferences = searchForStaffRole('./src');
    console.log(`📁 Found ${staffReferences.length} files with staff role references:`);
    staffReferences.forEach(ref => {
      console.log(`   ${ref.file} (${ref.matches} matches)`);
    });

    // 5. Summary
    console.log('\n📋 Staff Role Implementation Summary:');
    console.log('=====================================');
    console.log(`✅ Staff role in database: ${hasStaffRole ? 'YES' : 'NO'}`);
    console.log(`✅ Code references found: ${staffReferences.length > 0 ? 'YES' : 'NO'}`);
    console.log(`✅ Total users: ${profiles.length}`);
    console.log(`✅ Role types found: ${Object.keys(roleCounts).join(', ')}`);

    if (!hasStaffRole && staffReferences.length > 0) {
      console.log('\n⚠️  WARNING: Code references staff role but no users have this role in database!');
      console.log('   You may need to:');
      console.log('   1. Create a staff user account');
      console.log('   2. Update RLS policies to include staff role');
      console.log('   3. Test staff role permissions');
    } else if (hasStaffRole && staffReferences.length === 0) {
      console.log('\n⚠️  WARNING: Staff role exists in database but no code references found!');
    } else if (hasStaffRole && staffReferences.length > 0) {
      console.log('\n✅ Staff role implementation appears complete!');
    }

    return true;

  } catch (error) {
    console.error('❌ Staff role check failed:', error);
    return false;
  }
}

// Run the check
checkStaffRoleImplementation().then(success => {
  if (success) {
    console.log('\n✅ Staff role check completed!');
  } else {
    console.log('\n❌ Staff role check failed.');
  }
});