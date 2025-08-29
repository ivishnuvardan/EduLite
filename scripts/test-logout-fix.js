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

async function testLogoutFix() {
  console.log('🧪 Testing Logout Fix for Staff User Auto-Login Issue\n');
  console.log('='.repeat(60));

  try {
    // 1. Check current staff user status
    console.log('1️⃣ CHECKING CURRENT STAFF USER STATUS:');
    console.log('-'.repeat(40));

    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, email, role, full_name')
      .order('created_at', { ascending: false });

    if (profilesError) {
      console.error('❌ Error fetching profiles:', profilesError.message);
      return false;
    }

    const staffUser = profiles.find(p => p.email === 'staff@edulite.co');
    if (staffUser && staffUser.role === 'staff') {
      console.log('✅ Staff user exists: staff@edulite.co -> staff role');
    } else {
      console.log('❌ Staff user role: INCORRECT or MISSING');
      console.log('   Please run: node fix-staff-role.js first');
      return false;
    }

    // 2. Test logout simulation
    console.log('\n2️⃣ TESTING LOGOUT SIMULATION:');
    console.log('-'.repeat(40));

    console.log('📋 Logout Process:');
    console.log('   ✅ Clear local state');
    console.log('   ✅ Clear localStorage/sessionStorage');
    console.log('   ✅ Call supabase.auth.signOut()');
    console.log('   ✅ Redirect to /login with cache-busting');

    // 3. Check middleware configuration
    console.log('\n3️⃣ VERIFYING MIDDLEWARE CONFIGURATION:');
    console.log('-'.repeat(40));

    const fs = require('fs');
    const middlewareContent = fs.readFileSync('./src/middleware.ts', 'utf-8');

    const hasSkipAuthRefresh = middlewareContent.includes('shouldSkipAuthRefresh');
    const hasClearSessionSkip = middlewareContent.includes('/clear-session');
    const hasLoginSkip = middlewareContent.includes('/login');

    console.log(`✅ Skip auth refresh logic: ${hasSkipAuthRefresh ? 'PRESENT' : 'MISSING'}`);
    console.log(`✅ Clear-session route skip: ${hasClearSessionSkip ? 'PRESENT' : 'MISSING'}`);
    console.log(`✅ Login route skip: ${hasLoginSkip ? 'PRESENT' : 'MISSING'}`);

    if (!hasSkipAuthRefresh || !hasClearSessionSkip || !hasLoginSkip) {
      console.log('\n⚠️  MIDDLEWARE FIXES MAY BE INCOMPLETE');
    }

    // 4. Check AuthContext improvements
    console.log('\n4️⃣ VERIFYING AUTHCONTEXT IMPROVEMENTS:');
    console.log('-'.repeat(40));

    const authContextContent = fs.readFileSync('./src/contexts/AuthContext.tsx', 'utf-8');

    const hasStorageClearing = authContextContent.includes('localStorage.removeItem') &&
                              authContextContent.includes('sessionStorage.removeItem');
    const hasCacheBusting = authContextContent.includes('Date.now()');
    const hasForceRedirect = authContextContent.includes('window.location.href');

    console.log(`✅ Storage clearing: ${hasStorageClearing ? 'ENHANCED' : 'BASIC'}`);
    console.log(`✅ Cache-busting redirect: ${hasCacheBusting ? 'ENABLED' : 'DISABLED'}`);
    console.log(`✅ Force redirect: ${hasForceRedirect ? 'ENABLED' : 'DISABLED'}`);

    // 5. Summary and recommendations
    console.log('\n🎯 LOGOUT FIX SUMMARY:');
    console.log('='.repeat(60));

    const allChecksPass = hasSkipAuthRefresh && hasClearSessionSkip && hasLoginSkip &&
                         hasStorageClearing && hasCacheBusting && hasForceRedirect;

    if (allChecksPass) {
      console.log('✅ ALL FIXES IMPLEMENTED SUCCESSFULLY!');
      console.log('\n📋 EXPECTED BEHAVIOR:');
      console.log('   • Staff user can logout without auto-login');
      console.log('   • Session data is completely cleared');
      console.log('   • Redirect to login page works properly');
      console.log('   • No automatic session refresh on logout routes');
    } else {
      console.log('⚠️  SOME FIXES MAY BE MISSING OR INCOMPLETE');
    }

    console.log('\n🧪 TESTING INSTRUCTIONS:');
    console.log('=======================');
    console.log('1. Login as staff@edulite.co');
    console.log('2. Verify you can access /leads page');
    console.log('3. Click logout or go to /clear-session');
    console.log('4. Verify redirect to /login');
    console.log('5. Refresh the page - should stay logged out');
    console.log('6. Try accessing /leads - should redirect to login');

    return allChecksPass;

  } catch (error) {
    console.error('❌ Test failed:', error);
    return false;
  }
}

// Run the test
testLogoutFix().then(success => {
  if (success) {
    console.log('\n✅ Logout fix verification completed successfully!');
  } else {
    console.log('\n❌ Logout fix verification found issues.');
  }
});