/**
 * Script to create test users in Supabase
 * This script creates admin, accountant, and student users for testing
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase environment variables');
  console.error('Please ensure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set in .env.local');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

const testUsers = [
  {
    email: 'admin@edulite.co',
    password: 'admin123',
    role: 'admin',
    full_name: 'Admin User',
    user_metadata: {
      role: 'admin',
      full_name: 'Admin User'
    }
  },
  {
    email: 'accountant@edulite.co',
    password: 'accountant123',
    role: 'accountant',
    full_name: 'Accountant User',
    user_metadata: {
      role: 'accountant',
      full_name: 'Accountant User'
    }
  },
  {
    email: 'staff@edulite.co',
    password: 'staff123',
    role: 'staff',
    full_name: 'Staff User',
    user_metadata: {
      role: 'staff',
      full_name: 'Staff User'
    }
  },
  {
    email: 'student1@edulite.co',
    password: 'student123',
    role: 'student',
    full_name: 'John Doe',
    user_metadata: {
      role: 'student',
      full_name: 'John Doe'
    }
  },
  {
    email: 'student2@edulite.co',
    password: 'student123',
    role: 'student',
    full_name: 'Jane Smith',
    user_metadata: {
      role: 'student',
      full_name: 'Jane Smith'
    }
  },
  {
    email: 'student3@edulite.co',
    password: 'student123',
    role: 'student',
    full_name: 'Mike Johnson',
    user_metadata: {
      role: 'student',
      full_name: 'Mike Johnson'
    }
  }
];

async function createTestUsers() {
  console.log('🚀 Creating test users in Supabase...\n');

  for (const userData of testUsers) {
    try {
      console.log(`Creating user: ${userData.email} (${userData.role})`);

      // Create user with Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email: userData.email,
        password: userData.password,
        user_metadata: userData.user_metadata,
        email_confirm: true // Auto-confirm email for test users
      });

      if (authError) {
        console.error(`❌ Failed to create auth user ${userData.email}:`, authError.message);
        continue;
      }

      console.log(`✅ Auth user created: ${authData.user.id}`);

      // Create profile record
      const { error: profileError } = await supabase
        .from('profiles')
        .insert({
          id: authData.user.id,
          email: userData.email,
          full_name: userData.full_name,
          role: userData.role
        });

      if (profileError) {
        console.error(`❌ Failed to create profile for ${userData.email}:`, profileError.message);
        continue;
      }

      console.log(`✅ Profile created for ${userData.email}`);
      console.log('---');

    } catch (error) {
      console.error(`❌ Unexpected error creating user ${userData.email}:`, error.message);
    }
  }

  console.log('\n🎉 Test user creation completed!');
  console.log('\n📋 Test User Credentials:');
  console.log('Admin: admin@edulite.co / admin123');
  console.log('Accountant: accountant@edulite.co / accountant123');
  console.log('Staff: staff@edulite.co / staff123');
  console.log('Student 1: student1@edulite.co / student123');
  console.log('Student 2: student2@edulite.co / student123');
  console.log('Student 3: student3@edulite.co / student123');
}

async function createSampleData() {
  console.log('\n🎯 Creating sample applications and fees...\n');

  try {
    // Get student users
    const { data: students } = await supabase
      .from('profiles')
      .select('id, email, full_name')
      .eq('role', 'student');

    // Get courses
    const { data: courses } = await supabase
      .from('courses')
      .select('id, name')
      .eq('is_active', true);

    if (!students || !courses) {
      console.log('⚠️ No students or courses found, skipping sample data creation');
      return;
    }

    // Create sample applications
    for (let i = 0; i < Math.min(students.length, 3); i++) {
      const student = students[i];
      const course = courses[i % courses.length];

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

    // Create sample leads
    const sampleLeads = [
      { name: 'Alice Brown', email: 'alice@example.com', phone: '+1-555-0201', course_interest: 'Psychology', status: 'new' },
      { name: 'Bob Wilson', email: 'bob@example.com', phone: '+1-555-0202', course_interest: 'Economics', status: 'contacted' },
      { name: 'Carol Davis', email: 'carol@example.com', phone: '+1-555-0203', course_interest: 'BBA', status: 'qualified' }
    ];

    for (const lead of sampleLeads) {
      const { error: leadError } = await supabase
        .from('leads')
        .insert({
          ...lead,
          source: 'Website',
          notes: 'Sample lead for testing'
        });

      if (leadError) {
        console.error(`❌ Failed to create lead ${lead.name}:`, leadError.message);
      } else {
        console.log(`✅ Lead created: ${lead.name}`);
      }
    }

  } catch (error) {
    console.error('❌ Error creating sample data:', error.message);
  }
}

async function main() {
  try {
    await createTestUsers();
    await createSampleData();
    console.log('\n🎉 All done! You can now test the application with the created users.');
  } catch (error) {
    console.error('❌ Script failed:', error.message);
    process.exit(1);
  }
}

main();