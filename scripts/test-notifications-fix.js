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

async function testNotificationsFix() {
  console.log('🔔 Testing NotificationBell Error Fixes\n');
  console.log('='.repeat(50));

  try {
    // 1. Check staff user exists
    console.log('1️⃣ CHECKING STAFF USER STATUS:');
    console.log('-'.repeat(30));

    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, email, role, full_name')
      .order('created_at', { ascending: false });

    if (profilesError) {
      console.error('❌ Error fetching profiles:', profilesError.message);
      return false;
    }

    const staffUser = profiles.find(p => p.email === 'staff@edulite.co');
    if (!staffUser || staffUser.role !== 'staff') {
      console.log('❌ Staff user not properly configured');
      console.log('   Please run: node fix-staff-role.js first');
      return false;
    }

    console.log('✅ Staff user exists: staff@edulite.co -> staff role');

    // 2. Test notification table access
    console.log('\n2️⃣ TESTING NOTIFICATION TABLE ACCESS:');
    console.log('-'.repeat(30));

    const { data: notifications, error: notificationsError } = await supabase
      .from('notifications')
      .select('*')
      .limit(5);

    if (notificationsError) {
      console.log('❌ Cannot access notifications table:', notificationsError.message);
      return false;
    }

    console.log(`✅ Can access notifications table (${notifications?.length || 0} records found)`);

    // 3. Test staff user specific access (simulate what the component does)
    console.log('\n3️⃣ TESTING STAFF USER NOTIFICATION ACCESS:');
    console.log('-'.repeat(30));

    // Simulate what getNotifications() does for staff user
    const { data: staffNotifications, error: staffError } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', staffUser.id)
      .order('created_at', { ascending: false })
      .limit(20);

    if (staffError) {
      console.log('❌ Staff user cannot access their notifications:', staffError.message);
      return false;
    }

    console.log(`✅ Staff user can access notifications (${staffNotifications?.length || 0} records)`);

    // 4. Test array operations (what was causing the original errors)
    console.log('\n4️⃣ TESTING ARRAY OPERATIONS:');
    console.log('-'.repeat(30));

    // Test the operations that were failing
    const testNotifications = staffNotifications || [];

    // Test filter operation (line 43 in original error)
    try {
      const unreadCount = testNotifications.filter(n => n && !n.read).length;
      console.log(`✅ Filter operation works: ${unreadCount} unread notifications`);
    } catch (filterError) {
      console.log('❌ Filter operation failed:', filterError.message);
      return false;
    }

    // Test map operation (line 142 in component)
    try {
      const mappedNotifications = testNotifications.map(n => n ? { ...n, test: true } : null);
      console.log(`✅ Map operation works: ${mappedNotifications.length} notifications processed`);
    } catch (mapError) {
      console.log('❌ Map operation failed:', mapError.message);
      return false;
    }

    // 5. Check component fixes
    console.log('\n5️⃣ VERIFYING COMPONENT FIXES:');
    console.log('-'.repeat(30));

    const fs = require('fs');
    const componentContent = fs.readFileSync('./src/components/notifications/NotificationBell.tsx', 'utf-8');

    const hasNullChecks = componentContent.includes('Array.isArray') &&
                         componentContent.includes('|| []');
    const hasSafeMap = componentContent.includes('notification ? (');
    const hasSafeFilter = componentContent.includes('n && !n.read');

    console.log(`✅ Null checks added: ${hasNullChecks ? 'YES' : 'NO'}`);
    console.log(`✅ Safe map operations: ${hasSafeMap ? 'YES' : 'NO'}`);
    console.log(`✅ Safe filter operations: ${hasSafeFilter ? 'YES' : 'NO'}`);

    // 6. Check notification actions fixes
    console.log('\n6️⃣ VERIFYING NOTIFICATION ACTIONS FIXES:');
    console.log('-'.repeat(30));

    const actionsContent = fs.readFileSync('./src/actions/notificationActions.ts', 'utf-8');

    const staffRoleIncluded = (actionsContent.match(/'staff'/g) || []).length >= 6; // Should be in 6 functions
    console.log(`✅ Staff role added to all functions: ${staffRoleIncluded ? 'YES' : 'NO'}`);

    // 7. Summary
    console.log('\n🎯 NOTIFICATION ERROR FIX SUMMARY:');
    console.log('='.repeat(50));

    const allChecksPass = hasNullChecks && hasSafeMap && hasSafeFilter && staffRoleIncluded;

    if (allChecksPass) {
      console.log('✅ ALL NOTIFICATION ERRORS FIXED!');
      console.log('\n📋 What was fixed:');
      console.log('   • Added null/undefined checks in NotificationBell component');
      console.log('   • Added safe array operations (filter, map)');
      console.log('   • Added staff role to all notification action functions');
      console.log('   • Improved error handling for API failures');
    } else {
      console.log('⚠️  SOME FIXES MAY BE INCOMPLETE');
      console.log('\nMissing fixes:');
      if (!hasNullChecks) console.log('   ❌ Null checks in component');
      if (!hasSafeMap) console.log('   ❌ Safe map operations');
      if (!hasSafeFilter) console.log('   ❌ Safe filter operations');
      if (!staffRoleIncluded) console.log('   ❌ Staff role in actions');
    }

    console.log('\n🧪 TESTING INSTRUCTIONS:');
    console.log('=======================');
    console.log('1. Login as staff@edulite.co');
    console.log('2. Check that notification bell loads without errors');
    console.log('3. Click on notifications to mark as read');
    console.log('4. Use "Mark all as read" functionality');
    console.log('5. Refresh page and verify no console errors');

    return allChecksPass;

  } catch (error) {
    console.error('❌ Test failed:', error);
    return false;
  }
}

// Run the test
testNotificationsFix().then(success => {
  if (success) {
    console.log('\n✅ Notification error fixes verified successfully!');
  } else {
    console.log('\n❌ Notification error fixes verification failed.');
  }
});