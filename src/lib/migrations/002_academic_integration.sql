-- Phase 2: Academic Year Integration Migration
-- This migration adds academic year references to existing tables

-- Add academic year reference to applications table (nullable for backward compatibility)
ALTER TABLE applications 
ADD COLUMN IF NOT EXISTS academic_year_id UUID REFERENCES academic_years(id);

-- Add academic year and term references to student_fees table
ALTER TABLE student_fees 
ADD COLUMN IF NOT EXISTS academic_year_id UUID REFERENCES academic_years(id),
ADD COLUMN IF NOT EXISTS academic_term_id UUID REFERENCES academic_terms(id);

-- Add academic year reference to leads table
ALTER TABLE leads 
ADD COLUMN IF NOT EXISTS academic_year_id UUID REFERENCES academic_years(id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_applications_academic_year ON applications(academic_year_id);
CREATE INDEX IF NOT EXISTS idx_student_fees_academic_year ON student_fees(academic_year_id);
CREATE INDEX IF NOT EXISTS idx_student_fees_academic_term ON student_fees(academic_term_id);
CREATE INDEX IF NOT EXISTS idx_leads_academic_year ON leads(academic_year_id);

-- Function to associate existing data with current academic year
CREATE OR REPLACE FUNCTION associate_existing_data_with_current_year()
RETURNS void AS $$
DECLARE
  current_year_id UUID;
BEGIN
  -- Get the current academic year
  SELECT id INTO current_year_id 
  FROM academic_years 
  WHERE is_current = true 
  LIMIT 1;
  
  IF current_year_id IS NOT NULL THEN
    -- Associate existing applications with current academic year
    UPDATE applications 
    SET academic_year_id = current_year_id 
    WHERE academic_year_id IS NULL;
    
    -- Associate existing student fees with current academic year
    UPDATE student_fees 
    SET academic_year_id = current_year_id 
    WHERE academic_year_id IS NULL;
    
    -- Associate existing leads with current academic year
    UPDATE leads 
    SET academic_year_id = current_year_id 
    WHERE academic_year_id IS NULL;
    
    RAISE NOTICE 'Successfully associated existing data with current academic year: %', current_year_id;
  ELSE
    RAISE NOTICE 'No current academic year found. Please set one first.';
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Run the association function
SELECT associate_existing_data_with_current_year();

-- Drop the function after use
DROP FUNCTION associate_existing_data_with_current_year();