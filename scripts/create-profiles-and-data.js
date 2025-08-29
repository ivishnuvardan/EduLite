/**
 * Script to create profiles for existing auth users and sample data
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

const testUsers = [
  { email: 'admin@edulite.co', role: 'admin', full_name: 'Admin User' },
  { email: 'accountant@edulite.co', role: 'accountant', full_name: 'Accountant User' },
  { email: 'student1@edulite.co', role: 'student', full_name: 'John Doe' },
  { email: 'student2@edulite.co', role: 'student', full_name: 'Jane Smith' },
  { email: 'student3@edulite.co', role: 'student', full_name: 'Mike Johnson' }
];

async function createProfiles() {
  console.log('🚀 Creating profiles for existing auth users...\n');

  // Get all auth users
  const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers();
  
  if (authError) {
    console.error('❌ Failed to fetch auth users:', authError.message);
    return;
  }

  console.log(`Found ${authUsers.users.length} auth users`);

  for (const testUser of testUsers) {
    try {
      // Find the auth user by email
      const authUser = authUsers.users.find(u => u.email === testUser.email);
      
      if (!authUser) {
        console.log(`⚠️ Auth user not found for ${testUser.email}`);
        continue;
      }

      // Check if profile already exists
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', authUser.id)
        .single();

      if (existingProfile) {
        console.log(`✅ Profile already exists for ${testUser.email}`);
        continue;
      }

      // Create profile
      const { error: profileError } = await supabase
        .from('profiles')
        .insert({
          id: authUser.id,
          email: testUser.email,
          full_name: testUser.full_name,
          role: testUser.role
        });

      if (profileError) {
        console.error(`❌ Failed to create profile for ${testUser.email}:`, profileError.message);
      } else {
        console.log(`✅ Profile created for ${testUser.email} (${testUser.role})`);
      }

    } catch (error) {
      console.error(`❌ Error processing ${testUser.email}:`, error.message);
    }
  }
}

async function createSampleData() {
  console.log('\n🎯 Creating sample applications and fees...\n');

  try {
    // Get student profiles
    const { data: students } = await supabase
      .from('profiles')
      .select('id, email, full_name')
      .eq('role', 'student');

    // Get courses
    const { data: courses } = await supabase
      .from('courses')
      .select('id, name')
      .eq('is_active', true);

    if (!students || students.length === 0) {
      console.log('⚠️ No student profiles found');
      return;
    }

    if (!courses || courses.length === 0) {
      console.log('⚠️ No courses found');
      return;
    }

    console.log(`Found ${students.length} students and ${courses.length} courses`);

    // Create sample applications
    for (let i = 0; i < Math.min(students.length, 3); i++) {
      const student = students[i];
      const course = courses[i % courses.length];

      // Check if application already exists
      const { data: existingApp } = await supabase
        .from('applications')
        .select('id')
        .eq('user_id', student.id)
        .eq('course_id', course.id)
        .single();

      if (existingApp) {
        console.log(`✅ Application already exists for ${student.email} -> ${course.name}`);
        continue;
      }

      const { data: application, error: appError } = await supabase
        .from('applications')
        .insert({
          user_id: student.id,
          course_id: course.id,
          full_name: student.full_name,
          email: student.email,
          phone: `+1-555-010${i + 1}`,
          date_of_birth: '1995-01-01',
          mothers_name: 'Mother Name',
          fathers_name: 'Father Name',
          religion: 'Not specified',
          education_details: {
            qualifications: ['12th Grade'],
            completion_year: '2023'
          },
          status: i === 0 ? 'approved' : 'pending',
          reference_source: 'Website'
        })
        .select()
        .single();

      if (appError) {
        console.error(`❌ Failed to create application for ${student.email}:`, appError.message);
        continue;
      }

      console.log(`✅ Application created for ${student.email} -> ${course.name}`);

      // Create sample fee for approved application
      if (i === 0) {
        const { error: feeError } = await supabase
          .from('student_fees')
          .insert({
            student_id: student.id,
            course_id: course.id,
            application_id: application.id,
            fee_items: [
              { name: 'Admission Fee', amount: 5000 },
              { name: 'Tuition Fee', amount: 15000 },
              { name: 'Exam Fee', amount: 2000 }
            ],
            total_amount: 22000,
            paid_amount: 5000,
            due_amount: 17000,
            status: 'partial',
            due_date: '2024-12-31'
          });

        if (feeError) {
          console.error(`❌ Failed to create fee for ${student.email}:`, feeError.message);
        } else {
          console.log(`✅ Fee record created for ${student.email}`);
        }
      }
    }

  } catch (error) {
    console.error('❌ Error creating sample data:', error.message);
  }
}

async function main() {
  try {
    await createProfiles();
    await createSampleData();
    console.log('\n🎉 All done! Database is now fully populated with test data.');
    console.log('\n📋 Test User Credentials:');
    console.log('Admin: admin@edulite.co / admin123');
    console.log('Accountant: accountant@edulite.co / accountant123');
    console.log('Student 1: student1@edulite.co / student123');
    console.log('Student 2: student2@edulite.co / student123');
    console.log('Student 3: student3@edulite.co / student123');
  } catch (error) {
    console.error('❌ Script failed:', error.message);
    process.exit(1);
  }
}

main();