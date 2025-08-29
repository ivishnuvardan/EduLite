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

async function applyBaseCourseCodeMigration() {
  console.log('🔄 Applying base_course_code migration...');

  try {
    // Step 1: Check if base_course_code column exists
    console.log('📋 Checking if base_course_code column exists...');

    const { data: courses, error: checkError } = await supabase
      .from('courses')
      .select('id, code, specializations, base_course_code')
      .limit(1);

    if (checkError) {
      console.error('Error checking courses table:', checkError);
      return false;
    }

    const hasBaseCourseCode = courses && courses.length > 0 && 'base_course_code' in courses[0];

    if (hasBaseCourseCode) {
      console.log('✅ base_course_code column already exists');
    } else {
      console.log('❌ base_course_code column is missing - this needs to be added manually via SQL');
      console.log('Please run the following SQL in your Supabase SQL editor:');
      console.log(`
ALTER TABLE courses ADD COLUMN IF NOT EXISTS base_course_code TEXT;
CREATE INDEX IF NOT EXISTS idx_courses_base_course_code ON courses(base_course_code);
COMMENT ON COLUMN courses.base_course_code IS 'Base course code for grouping courses with same base but different specializations';
      `);
      return false;
    }

    // Step 2: Update existing courses to set base_course_code
    console.log('📝 Updating existing courses with base_course_code...');

    const { data: allCourses, error: fetchError } = await supabase
      .from('courses')
      .select('id, code, specializations, base_course_code');

    if (fetchError) {
      console.error('Error fetching courses:', fetchError);
      return false;
    }

    console.log(`Found ${allCourses.length} courses to process`);

    for (const course of allCourses) {
      if (course.base_course_code) {
        console.log(`   ⏭️  Course ${course.code} already has base_course_code: ${course.base_course_code}`);
        continue;
      }

      // Calculate base_course_code
      let baseCourseCode;
      if (!course.specializations || course.specializations.length === 0) {
        baseCourseCode = course.code;
      } else {
        baseCourseCode = course.code.split('-')[0];
      }

      console.log(`   📝 Updating course ${course.code} with base_course_code: ${baseCourseCode}`);

      const { error: updateError } = await supabase
        .from('courses')
        .update({ base_course_code: baseCourseCode })
        .eq('id', course.id);

      if (updateError) {
        console.error(`Error updating course ${course.code}:`, updateError);
        return false;
      }
    }

    // Step 3: Fix data consistency between courses.specializations and specializations table
    console.log('🔧 Fixing data consistency...');

    // Update BCA course
    const { error: bcaError } = await supabase
      .from('courses')
      .update({ specializations: ['Software Development', 'Web Development'] })
      .eq('code', 'BCA');

    if (bcaError) {
      console.error('Error updating BCA course:', bcaError);
    } else {
      console.log('✅ Updated BCA course specializations');
    }

    // Update BCOM course
    const { error: bcomError } = await supabase
      .from('courses')
      .update({ specializations: ['General'] })
      .eq('code', 'BCOM');

    if (bcomError) {
      console.error('Error updating BCOM course:', bcomError);
    } else {
      console.log('✅ Updated BCOM course specializations');
    }

    console.log('🎉 Base course code migration completed successfully!');
    return true;

  } catch (error) {
    console.error('❌ Migration failed:', error);
    return false;
  }
}

// Run the migration
applyBaseCourseCodeMigration().then(success => {
  if (success) {
    console.log('\n✅ Migration completed successfully!');
    process.exit(0);
  } else {
    console.log('\n❌ Migration failed or requires manual SQL execution');
    process.exit(1);
  }
});