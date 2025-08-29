-- Migration to add base_course_code field to courses table
-- This helps group courses with the same base but different specializations

-- Add the base_course_code column if it doesn't exist
ALTER TABLE courses ADD COLUMN IF NOT EXISTS base_course_code TEXT;

-- Update existing courses to set base_course_code
-- For courses without specializations, base_course_code = code
-- For courses with specializations, extract the base code from the course code
UPDATE courses
SET base_course_code = CASE
  WHEN specializations IS NULL OR array_length(specializations, 1) IS NULL OR array_length(specializations, 1) = 0 THEN code
  ELSE split_part(code, '-', 1)
END
WHERE base_course_code IS NULL;

-- Create an index on base_course_code for better query performance
CREATE INDEX IF NOT EXISTS idx_courses_base_course_code ON courses(base_course_code);

-- Add a comment to the column
COMMENT ON COLUMN courses.base_course_code IS 'Base course code for grouping courses with same base but different specializations';

-- Migration: Fix data consistency between courses.specializations array and specializations table
-- This should be run with admin privileges

-- Step 1: Update BCA course to have correct specializations array to match separate table
UPDATE courses
SET specializations = ARRAY['Software Development', 'Web Development']
WHERE code = 'BCA';

-- Step 2: Update BCOM course to have the specialization from separate table
UPDATE courses
SET specializations = ARRAY['General']
WHERE code = 'BCOM';

-- Step 3: For MBA, the data is already consistent (Finance in both places)

-- Step 4: Verify all courses have consistent data
-- SELECT c.name, c.code, c.specializations,
--        array_agg(s.name) as separate_specializations
-- FROM courses c
-- LEFT JOIN specializations s ON c.id = s.course_id
-- GROUP BY c.id, c.name, c.code, c.specializations
-- ORDER BY c.name;

-- Future: After confirming data consistency, you can remove the specializations column from courses table
-- ALTER TABLE courses DROP COLUMN IF EXISTS specializations;
