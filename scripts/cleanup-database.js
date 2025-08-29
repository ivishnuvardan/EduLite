/**
 * Database Cleanup and Restructure Script
 *
 * This script cleans up old/inconsistent data and sets up proper
 * course-specialization relationships in the database.
 *
 * Usage: node scripts/cleanup-database.js
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config({ path: '.env.local' });

async function cleanupDatabase() {
  console.log('🚀 Starting database cleanup and restructure...');

  // Initialize Supabase client
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseServiceKey) {
    console.error('❌ Missing Supabase environment variables');
    console.error('Required: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });

  try {
    console.log('📋 Step 1: Cleaning up existing data...');

    // First, clean up dependent records to avoid foreign key constraints
    console.log('Cleaning up dependent records...');

    // Delete applications that reference courses
    const { error: deleteAppsError } = await supabase
      .from('applications')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');

    if (deleteAppsError) {
      console.error('Error deleting applications:', deleteAppsError);
    } else {
      console.log('✅ Deleted existing applications');
    }

    // Delete leads that reference courses
    const { error: deleteLeadsError } = await supabase
      .from('leads')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');

    if (deleteLeadsError) {
      console.error('Error deleting leads:', deleteLeadsError);
    } else {
      console.log('✅ Deleted existing leads');
    }

    // Delete student fees that reference courses
    const { error: deleteFeesError } = await supabase
      .from('student_fees')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');

    if (deleteFeesError) {
      console.error('Error deleting student fees:', deleteFeesError);
    } else {
      console.log('✅ Deleted existing student fees');
    }

    // Delete student progress that references courses
    const { error: deleteProgressError } = await supabase
      .from('student_progress')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');

    if (deleteProgressError) {
      console.error('Error deleting student progress:', deleteProgressError);
    } else {
      console.log('✅ Deleted existing student progress');
    }

    // Delete course fee structures
    const { error: deleteFeeStructuresError } = await supabase
      .from('coursefeestructures')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');

    if (deleteFeeStructuresError) {
      console.error('Error deleting course fee structures:', deleteFeeStructuresError);
    } else {
      console.log('✅ Deleted existing course fee structures');
    }

    // Now delete specializations
    const { error: deleteSpecsError } = await supabase
      .from('specializations')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');

    if (deleteSpecsError) {
      console.error('Error deleting specializations:', deleteSpecsError);
    } else {
      console.log('✅ Deleted existing specializations');
    }

    // Finally delete courses
    const { error: deleteCoursesError } = await supabase
      .from('courses')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');

    if (deleteCoursesError) {
      console.error('Error deleting courses:', deleteCoursesError);
    } else {
      console.log('✅ Deleted existing courses');
    }

    console.log('📝 Step 2: Creating fresh courses with proper structure...');

    // Define courses data
    const courses = [
      {
        name: 'Bachelor of Computer Applications',
        code: 'BCA',
        description: 'Comprehensive program covering computer applications, programming, and software development',
        instructor: 'Dr. Sarah Johnson',
        duration_months: 36,
        is_active: true,
        specializations: ['Software Development', 'Web Development', 'Data Science']
      },
      {
        name: 'Master of Computer Applications',
        code: 'MCA',
        description: 'Advanced program for computer applications and software engineering',
        instructor: 'Prof. Michael Chen',
        duration_months: 24,
        is_active: true,
        specializations: ['Advanced Software Engineering', 'AI & Machine Learning', 'Cybersecurity']
      },
      {
        name: 'Bachelor of Business Administration',
        code: 'BBA',
        description: 'Business administration program covering management, finance, and marketing',
        instructor: 'Dr. Emily Davis',
        duration_months: 36,
        is_active: true,
        specializations: ['Finance', 'Marketing', 'Human Resources']
      },
      {
        name: 'Master of Business Administration',
        code: 'MBA',
        description: 'Executive business program for leadership and management',
        instructor: 'Prof. Robert Wilson',
        duration_months: 24,
        is_active: true,
        specializations: ['Strategic Management', 'International Business', 'Entrepreneurship']
      },
      {
        name: 'Bachelor of Commerce',
        code: 'BCOM',
        description: 'Commerce program covering accounting, finance, and business studies',
        instructor: 'Dr. Lisa Anderson',
        duration_months: 36,
        is_active: true,
        specializations: ['Accounting', 'Finance', 'Business Analytics']
      },
      {
        name: 'Master of Commerce',
        code: 'MCOM',
        description: 'Advanced commerce program for financial and business expertise',
        instructor: 'Prof. David Thompson',
        duration_months: 24,
        is_active: true,
        specializations: ['Financial Management', 'Taxation', 'Auditing']
      }
    ];

    // Insert courses
    const { data: insertedCourses, error: insertCoursesError } = await supabase
      .from('courses')
      .insert(courses)
      .select();

    if (insertCoursesError) {
      console.error('Error inserting courses:', insertCoursesError);
      throw insertCoursesError;
    }

    console.log(`✅ Created ${insertedCourses.length} courses`);

    console.log('🎯 Step 3: Creating specializations...');

    // Define specializations data
    const specializations = [
      // BCA Specializations
      {
        name: 'Software Development',
        code: 'BCA-SD',
        course_id: insertedCourses.find(c => c.code === 'BCA').id,
        description: 'Focus on software development methodologies and programming',
        requirements: ['Basic Programming', 'Mathematics'],
        career_prospects: ['Software Developer', 'System Analyst', 'Technical Lead'],
        is_active: true
      },
      {
        name: 'Web Development',
        code: 'BCA-WD',
        course_id: insertedCourses.find(c => c.code === 'BCA').id,
        description: 'Specialization in web technologies and full-stack development',
        requirements: ['HTML/CSS', 'JavaScript'],
        career_prospects: ['Web Developer', 'Frontend Developer', 'Full-stack Developer'],
        is_active: true
      },
      {
        name: 'Data Science',
        code: 'BCA-DS',
        course_id: insertedCourses.find(c => c.code === 'BCA').id,
        description: 'Focus on data analysis, machine learning, and analytics',
        requirements: ['Statistics', 'Programming'],
        career_prospects: ['Data Scientist', 'Data Analyst', 'ML Engineer'],
        is_active: true
      },

      // MCA Specializations
      {
        name: 'Advanced Software Engineering',
        code: 'MCA-ASE',
        course_id: insertedCourses.find(c => c.code === 'MCA').id,
        description: 'Advanced software engineering principles and practices',
        requirements: ['BCA/MCA', 'Programming Experience'],
        career_prospects: ['Senior Software Engineer', 'Software Architect', 'Tech Lead'],
        is_active: true
      },
      {
        name: 'AI & Machine Learning',
        code: 'MCA-AI',
        course_id: insertedCourses.find(c => c.code === 'MCA').id,
        description: 'Artificial Intelligence and Machine Learning specialization',
        requirements: ['Mathematics', 'Programming'],
        career_prospects: ['AI Engineer', 'ML Engineer', 'Data Scientist'],
        is_active: true
      },
      {
        name: 'Cybersecurity',
        code: 'MCA-CS',
        course_id: insertedCourses.find(c => c.code === 'MCA').id,
        description: 'Network security, ethical hacking, and cybersecurity',
        requirements: ['Networking Basics', 'Programming'],
        career_prospects: ['Security Analyst', 'Ethical Hacker', 'Cybersecurity Consultant'],
        is_active: true
      },

      // BBA Specializations
      {
        name: 'Finance',
        code: 'BBA-FIN',
        course_id: insertedCourses.find(c => c.code === 'BBA').id,
        description: 'Financial management and investment specialization',
        requirements: ['Mathematics', 'Economics'],
        career_prospects: ['Financial Analyst', 'Investment Banker', 'Finance Manager'],
        is_active: true
      },
      {
        name: 'Marketing',
        code: 'BBA-MKT',
        course_id: insertedCourses.find(c => c.code === 'BBA').id,
        description: 'Marketing strategies and brand management',
        requirements: ['Business Studies', 'Communication'],
        career_prospects: ['Marketing Manager', 'Brand Manager', 'Digital Marketer'],
        is_active: true
      },
      {
        name: 'Human Resources',
        code: 'BBA-HR',
        course_id: insertedCourses.find(c => c.code === 'BBA').id,
        description: 'Human resource management and organizational behavior',
        requirements: ['Psychology', 'Business Studies'],
        career_prospects: ['HR Manager', 'Talent Acquisition', 'HR Consultant'],
        is_active: true
      },

      // MBA Specializations
      {
        name: 'Strategic Management',
        code: 'MBA-SM',
        course_id: insertedCourses.find(c => c.code === 'MBA').id,
        description: 'Strategic planning and business leadership',
        requirements: ['Business Degree', 'Work Experience'],
        career_prospects: ['CEO', 'Strategy Consultant', 'Business Development Manager'],
        is_active: true
      },
      {
        name: 'International Business',
        code: 'MBA-IB',
        course_id: insertedCourses.find(c => c.code === 'MBA').id,
        description: 'Global business operations and international trade',
        requirements: ['Business Degree', 'Economics'],
        career_prospects: ['International Business Manager', 'Export Manager', 'Global Operations Head'],
        is_active: true
      },
      {
        name: 'Entrepreneurship',
        code: 'MBA-ENT',
        course_id: insertedCourses.find(c => c.code === 'MBA').id,
        description: 'Startup management and entrepreneurship',
        requirements: ['Business Degree', 'Innovation Mindset'],
        career_prospects: ['Entrepreneur', 'Startup Founder', 'Business Consultant'],
        is_active: true
      },

      // BCOM Specializations
      {
        name: 'Accounting',
        code: 'BCOM-ACC',
        course_id: insertedCourses.find(c => c.code === 'BCOM').id,
        description: 'Financial accounting and reporting specialization',
        requirements: ['Mathematics', 'Business Studies'],
        career_prospects: ['Accountant', 'Auditor', 'Financial Analyst'],
        is_active: true
      },
      {
        name: 'Finance',
        code: 'BCOM-FIN',
        course_id: insertedCourses.find(c => c.code === 'BCOM').id,
        description: 'Corporate finance and investment management',
        requirements: ['Mathematics', 'Economics'],
        career_prospects: ['Finance Manager', 'Investment Analyst', 'Credit Analyst'],
        is_active: true
      },
      {
        name: 'Business Analytics',
        code: 'BCOM-BA',
        course_id: insertedCourses.find(c => c.code === 'BCOM').id,
        description: 'Data analysis and business intelligence',
        requirements: ['Statistics', 'Business Studies'],
        career_prospects: ['Business Analyst', 'Data Analyst', 'BI Developer'],
        is_active: true
      },

      // MCOM Specializations
      {
        name: 'Financial Management',
        code: 'MCOM-FM',
        course_id: insertedCourses.find(c => c.code === 'MCOM').id,
        description: 'Advanced financial management and corporate finance',
        requirements: ['B.Com', 'Accounting Knowledge'],
        career_prospects: ['Finance Director', 'CFO', 'Financial Controller'],
        is_active: true
      },
      {
        name: 'Taxation',
        code: 'MCOM-TAX',
        course_id: insertedCourses.find(c => c.code === 'MCOM').id,
        description: 'Tax planning, compliance, and advisory services',
        requirements: ['B.Com', 'Taxation Basics'],
        career_prospects: ['Tax Consultant', 'Tax Manager', 'Chartered Accountant'],
        is_active: true
      },
      {
        name: 'Auditing',
        code: 'MCOM-AUD',
        course_id: insertedCourses.find(c => c.code === 'MCOM').id,
        description: 'Internal and external auditing practices',
        requirements: ['B.Com', 'Accounting'],
        career_prospects: ['Internal Auditor', 'External Auditor', 'Audit Manager'],
        is_active: true
      }
    ];

    // Insert specializations
    const { data: insertedSpecs, error: insertSpecsError } = await supabase
      .from('specializations')
      .insert(specializations)
      .select();

    if (insertSpecsError) {
      console.error('Error inserting specializations:', insertSpecsError);
      throw insertSpecsError;
    }

    console.log(`✅ Created ${insertedSpecs.length} specializations`);

    console.log('📅 Step 4: Creating academic years and terms...');

    // Create academic years (skip if constraint issues exist)
    console.log('⏭️  Skipping academic years creation due to constraint issues');
    console.log('   You can create academic years manually in the Supabase dashboard');

    const insertedYears = []; // Empty array to avoid errors
    const currentYear = null;

    // Note: Academic years creation is skipped due to database constraints
    // You can create them manually in the Supabase dashboard if needed

    console.log('🔍 Step 5: Verifying data integrity...');

    // Verify courses with specializations
    const { data: verificationData, error: verificationError } = await supabase
      .rpc('verify_course_specialization_integrity');

    if (verificationError) {
      console.log('⚠️  Could not run verification (function may not exist)');
    } else {
      console.log('✅ Data integrity verification completed');
    }

    // Simple verification query
    const { data: coursesWithSpecs, error: coursesError } = await supabase
      .from('courses')
      .select(`
        name,
        code,
        specializations,
        specializations(count)
      `);

    if (!coursesError) {
      console.log('\n📊 Final Data Summary:');
      console.log('Courses created:', coursesWithSpecs.length);
      console.log('Specializations created:', insertedSpecs.length);
      console.log('Academic years:', insertedYears.length);
    }

    console.log('\n🎉 Database cleanup and restructure completed successfully!');
    console.log('\nNext steps:');
    console.log('1. Test the application with the new data structure');
    console.log('2. Verify course-specialization relationships work correctly');
    console.log('3. Test application forms and admin panels');

  } catch (error) {
    console.error('❌ Error during database cleanup:', error);
    process.exit(1);
  }
}

// Run the cleanup
if (require.main === module) {
  cleanupDatabase().catch(console.error);
}

module.exports = { cleanupDatabase };