-- Migration: Clean up old data and restructure course-specialization relationships
-- This migration should be run to clean up inconsistent data and set up proper relationships

-- Step 1: Clean up existing data
-- Delete all existing specializations (they contain old/inconsistent data)
DELETE FROM specializations;

-- Delete all existing courses (they contain old structure)
DELETE FROM courses;

-- Step 2: Insert fresh courses with proper structure
INSERT INTO courses (name, code, description, instructor, duration_months, is_active, specializations) VALUES
('Bachelor of Computer Applications', 'BCA', 'Comprehensive program covering computer applications, programming, and software development', 'Dr. Sarah Johnson', 36, true, ARRAY['Software Development', 'Web Development', 'Data Science']),
('Master of Computer Applications', 'MCA', 'Advanced program for computer applications and software engineering', 'Prof. Michael Chen', 24, true, ARRAY['Advanced Software Engineering', 'AI & Machine Learning', 'Cybersecurity']),
('Bachelor of Business Administration', 'BBA', 'Business administration program covering management, finance, and marketing', 'Dr. Emily Davis', 36, true, ARRAY['Finance', 'Marketing', 'Human Resources']),
('Master of Business Administration', 'MBA', 'Executive business program for leadership and management', 'Prof. Robert Wilson', 24, true, ARRAY['Strategic Management', 'International Business', 'Entrepreneurship']),
('Bachelor of Commerce', 'BCOM', 'Commerce program covering accounting, finance, and business studies', 'Dr. Lisa Anderson', 36, true, ARRAY['Accounting', 'Finance', 'Business Analytics']),
('Master of Commerce', 'MCOM', 'Advanced commerce program for financial and business expertise', 'Prof. David Thompson', 24, true, ARRAY['Financial Management', 'Taxation', 'Auditing']);

-- Step 3: Create specializations in the separate table to match the course specializations
-- BCA Specializations
INSERT INTO specializations (name, code, course_id, description, requirements, career_prospects, is_active) VALUES
('Software Development', 'BCA-SD', (SELECT id FROM courses WHERE code = 'BCA'), 'Focus on software development methodologies and programming', ARRAY['Basic Programming', 'Mathematics'], ARRAY['Software Developer', 'System Analyst', 'Technical Lead'], true),
('Web Development', 'BCA-WD', (SELECT id FROM courses WHERE code = 'BCA'), 'Specialization in web technologies and full-stack development', ARRAY['HTML/CSS', 'JavaScript'], ARRAY['Web Developer', 'Frontend Developer', 'Full-stack Developer'], true),
('Data Science', 'BCA-DS', (SELECT id FROM courses WHERE code = 'BCA'), 'Focus on data analysis, machine learning, and analytics', ARRAY['Statistics', 'Programming'], ARRAY['Data Scientist', 'Data Analyst', 'ML Engineer'], true);

-- MCA Specializations
INSERT INTO specializations (name, code, course_id, description, requirements, career_prospects, is_active) VALUES
('Advanced Software Engineering', 'MCA-ASE', (SELECT id FROM courses WHERE code = 'MCA'), 'Advanced software engineering principles and practices', ARRAY['BCA/MCA', 'Programming Experience'], ARRAY['Senior Software Engineer', 'Software Architect', 'Tech Lead'], true),
('AI & Machine Learning', 'MCA-AI', (SELECT id FROM courses WHERE code = 'MCA'), 'Artificial Intelligence and Machine Learning specialization', ARRAY['Mathematics', 'Programming'], ARRAY['AI Engineer', 'ML Engineer', 'Data Scientist'], true),
('Cybersecurity', 'MCA-CS', (SELECT id FROM courses WHERE code = 'MCA'), 'Network security, ethical hacking, and cybersecurity', ARRAY['Networking Basics', 'Programming'], ARRAY['Security Analyst', 'Ethical Hacker', 'Cybersecurity Consultant'], true);

-- BBA Specializations
INSERT INTO specializations (name, code, course_id, description, requirements, career_prospects, is_active) VALUES
('Finance', 'BBA-FIN', (SELECT id FROM courses WHERE code = 'BBA'), 'Financial management and investment specialization', ARRAY['Mathematics', 'Economics'], ARRAY['Financial Analyst', 'Investment Banker', 'Finance Manager'], true),
('Marketing', 'BBA-MKT', (SELECT id FROM courses WHERE code = 'BBA'), 'Marketing strategies and brand management', ARRAY['Business Studies', 'Communication'], ARRAY['Marketing Manager', 'Brand Manager', 'Digital Marketer'], true),
('Human Resources', 'BBA-HR', (SELECT id FROM courses WHERE code = 'BBA'), 'Human resource management and organizational behavior', ARRAY['Psychology', 'Business Studies'], ARRAY['HR Manager', 'Talent Acquisition', 'HR Consultant'], true);

-- MBA Specializations
INSERT INTO specializations (name, code, course_id, description, requirements, career_prospects, is_active) VALUES
('Strategic Management', 'MBA-SM', (SELECT id FROM courses WHERE code = 'MBA'), 'Strategic planning and business leadership', ARRAY['Business Degree', 'Work Experience'], ARRAY['CEO', 'Strategy Consultant', 'Business Development Manager'], true),
('International Business', 'MBA-IB', (SELECT id FROM courses WHERE code = 'MBA'), 'Global business operations and international trade', ARRAY['Business Degree', 'Economics'], ARRAY['International Business Manager', 'Export Manager', 'Global Operations Head'], true),
('Entrepreneurship', 'MBA-ENT', (SELECT id FROM courses WHERE code = 'MBA'), 'Startup management and entrepreneurship', ARRAY['Business Degree', 'Innovation Mindset'], ARRAY['Entrepreneur', 'Startup Founder', 'Business Consultant'], true);

-- BCOM Specializations
INSERT INTO specializations (name, code, course_id, description, requirements, career_prospects, is_active) VALUES
('Accounting', 'BCOM-ACC', (SELECT id FROM courses WHERE code = 'BCOM'), 'Financial accounting and reporting specialization', ARRAY['Mathematics', 'Business Studies'], ARRAY['Accountant', 'Auditor', 'Financial Analyst'], true),
('Finance', 'BCOM-FIN', (SELECT id FROM courses WHERE code = 'BCOM'), 'Corporate finance and investment management', ARRAY['Mathematics', 'Economics'], ARRAY['Finance Manager', 'Investment Analyst', 'Credit Analyst'], true),
('Business Analytics', 'BCOM-BA', (SELECT id FROM courses WHERE code = 'BCOM'), 'Data analysis and business intelligence', ARRAY['Statistics', 'Business Studies'], ARRAY['Business Analyst', 'Data Analyst', 'BI Developer'], true);

-- MCOM Specializations
INSERT INTO specializations (name, code, course_id, description, requirements, career_prospects, is_active) VALUES
('Financial Management', 'MCOM-FM', (SELECT id FROM courses WHERE code = 'MCOM'), 'Advanced financial management and corporate finance', ARRAY['B.Com', 'Accounting Knowledge'], ARRAY['Finance Director', 'CFO', 'Financial Controller'], true),
('Taxation', 'MCOM-TAX', (SELECT id FROM courses WHERE code = 'MCOM'), 'Tax planning, compliance, and advisory services', ARRAY['B.Com', 'Taxation Basics'], ARRAY['Tax Consultant', 'Tax Manager', 'Chartered Accountant'], true),
('Auditing', 'MCOM-AUD', (SELECT id FROM courses WHERE code = 'MCOM'), 'Internal and external auditing practices', ARRAY['B.Com', 'Accounting'], ARRAY['Internal Auditor', 'External Auditor', 'Audit Manager'], true);

-- Step 4: Create some sample academic years
INSERT INTO academic_years (name, start_date, end_date, is_current, is_active) VALUES
('2024-2025', '2024-06-01', '2025-05-31', true, true),
('2025-2026', '2025-06-01', '2026-05-31', false, true);

-- Step 5: Create academic terms for current year
INSERT INTO academic_terms (academic_year_id, name, term_number, start_date, end_date, is_current, is_active) VALUES
((SELECT id FROM academic_years WHERE name = '2024-2025'), 'Semester 1', 1, '2024-06-01', '2024-11-30', false, true),
((SELECT id FROM academic_years WHERE name = '2024-2025'), 'Semester 2', 2, '2024-12-01', '2025-05-31', true, true);

-- Step 6: Verification queries
-- Uncomment these to verify the data after migration

/*
-- Check courses with their specializations
SELECT
  c.name as course_name,
  c.code as course_code,
  c.specializations as course_specializations,
  COUNT(s.id) as specialization_count
FROM courses c
LEFT JOIN specializations s ON c.id = s.course_id
GROUP BY c.id, c.name, c.code, c.specializations
ORDER BY c.name;

-- Check all specializations with course info
SELECT
  s.name as specialization_name,
  s.code as specialization_code,
  c.name as course_name,
  c.code as course_code,
  s.description,
  s.requirements,
  s.career_prospects
FROM specializations s
JOIN courses c ON s.course_id = c.id
ORDER BY c.name, s.name;
*/

-- Migration completed successfully
-- The database now has clean, consistent course-specialization relationships