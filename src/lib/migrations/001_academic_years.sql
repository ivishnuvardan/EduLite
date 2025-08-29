-- Academic Years and Terms Migration
-- This migration adds academic year management to EduLite

-- Academic Years table
CREATE TABLE IF NOT EXISTS academic_years (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(50) NOT NULL UNIQUE, -- e.g., "2024-2025", "2025-2026"
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_current BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT academic_years_date_order CHECK (end_date > start_date),
  CONSTRAINT academic_years_name_format CHECK (name ~ '^[0-9]{4}-[0-9]{4}$'$')
);

-- Academic Terms/Semesters table
CREATE TABLE IF NOT EXISTS academic_terms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  academic_year_id UUID NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
  name VARCHAR(50) NOT NULL, -- e.g., "Fall 2024", "Spring 2025", "Semester 1"
  term_number INTEGER NOT NULL, -- 1, 2, 3, etc.
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_current BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT academic_terms_date_order CHECK (end_date > start_date),
  CONSTRAINT academic_terms_term_number_positive CHECK (term_number > 0),
  UNIQUE(academic_year_id, term_number),
  UNIQUE(academic_year_id, name)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_academic_years_current ON academic_years(is_current) WHERE is_current = true;
CREATE INDEX IF NOT EXISTS idx_academic_years_active ON academic_years(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_academic_terms_current ON academic_terms(is_current) WHERE is_current = true;
CREATE INDEX IF NOT EXISTS idx_academic_terms_year ON academic_terms(academic_year_id);
CREATE INDEX IF NOT EXISTS idx_academic_terms_active ON academic_terms(is_active) WHERE is_active = true;

-- Trigger to ensure only one current academic year
CREATE OR REPLACE FUNCTION ensure_single_current_academic_year()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.is_current = true THEN
    UPDATE academic_years SET is_current = false WHERE id != NEW.id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_ensure_single_current_academic_year
  BEFORE UPDATE OF is_current ON academic_years
  FOR EACH ROW
  EXECUTE FUNCTION ensure_single_current_academic_year();

-- Trigger to ensure only one current academic term per year
CREATE OR REPLACE FUNCTION ensure_single_current_academic_term()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.is_current = true THEN
    UPDATE academic_terms SET is_current = false 
    WHERE academic_year_id = NEW.academic_year_id AND id != NEW.id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_ensure_single_current_academic_term
  BEFORE UPDATE OF is_current ON academic_terms
  FOR EACH ROW
  EXECUTE FUNCTION ensure_single_current_academic_term();

-- Insert default academic year if none exists
INSERT INTO academic_years (name, start_date, end_date, is_current, is_active)
SELECT '2024-2025', '2024-07-01', '2025-06-30', true, true
WHERE NOT EXISTS (SELECT 1 FROM academic_years);

-- Insert default terms for the default academic year
INSERT INTO academic_terms (academic_year_id, name, term_number, start_date, end_date, is_current)
SELECT 
  ay.id,
  'Semester ' || generate_series,
  generate_series,
  ay.start_date + (generate_series - 1) * INTERVAL '6 months',
  ay.start_date + generate_series * INTERVAL '6 months' - INTERVAL '1 day',
  generate_series = 1
FROM academic_years ay, generate_series(1, 2)
WHERE ay.name = '2024-2025' 
  AND NOT EXISTS (SELECT 1 FROM academic_terms WHERE academic_year_id = ay.id);