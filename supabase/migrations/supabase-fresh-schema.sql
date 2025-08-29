-- Fresh Supabase Schema for EduLite
-- Run this after resetting the database

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create profiles table with proper structure
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('admin', 'accountant', 'student', 'staff')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create courses table
CREATE TABLE IF NOT EXISTS courses (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL,
  description TEXT,
  instructor TEXT NOT NULL,
  duration_months INTEGER DEFAULT 12,
  semesters JSONB DEFAULT '[]',
  base_course_code TEXT, -- For grouping courses with same base but different specializations
  start_date DATE,
  end_date DATE,
  is_active BOOLEAN DEFAULT true,
  fee_structure JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create specializations table (separate from courses for better normalization)
CREATE TABLE IF NOT EXISTS specializations (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  description TEXT,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  requirements TEXT[] DEFAULT '{}',
  career_prospects TEXT[] DEFAULT '{}',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Constraints
  UNIQUE(course_id, code), -- Each course can have unique specialization codes
  UNIQUE(course_id, name)  -- Each course can have unique specialization names
);

-- Create applications table
CREATE TABLE IF NOT EXISTS applications (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  mobile_number TEXT NOT NULL,
  date_of_birth DATE NOT NULL,
  father_name TEXT NOT NULL,
  mother_name TEXT NOT NULL,
  address TEXT NOT NULL,
  desired_course UUID REFERENCES courses(id),
  education_details JSONB DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Accepted', 'Rejected')),
  application_date DATE DEFAULT CURRENT_DATE,
  academic_year_id UUID REFERENCES academic_years(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create leads table
CREATE TABLE IF NOT EXISTS leads (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  mobile_number TEXT,
  source TEXT NOT NULL DEFAULT 'Website',
  desired_course UUID REFERENCES courses(id),
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Contacted', 'Qualified', 'Lost')),
  inquiry_date DATE DEFAULT CURRENT_DATE,
  academic_year_id UUID REFERENCES academic_years(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create student_fees table
CREATE TABLE IF NOT EXISTS student_fees (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  student_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id UUID REFERENCES courses(id),
  fee_description TEXT NOT NULL,
  amount_due DECIMAL(10,2) NOT NULL DEFAULT 0,
  amount_paid DECIMAL(10,2) NOT NULL DEFAULT 0,
  due_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Paid', 'Partially Paid', 'Overdue')),
  payment_date DATE,
  last_payment_date DATE,
  academic_year_id UUID REFERENCES academic_years(id),
  academic_term_id UUID REFERENCES academic_terms(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create payment_transactions table
CREATE TABLE IF NOT EXISTS payment_transactions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  fee_id UUID REFERENCES student_fees(id) ON DELETE CASCADE,
  student_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  amount DECIMAL(10,2) NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'Cash',
  transaction_id TEXT,
  payment_date DATE DEFAULT CURRENT_DATE,
  recorded_by TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'error')),
  read BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create student_progress table
CREATE TABLE IF NOT EXISTS student_progress (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  student_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id UUID REFERENCES courses(id),
  completed_units TEXT[] DEFAULT '{}',
  progress_percentage INTEGER DEFAULT 0,
  last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(student_id, course_id)
);

-- Create academic_years table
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
  CONSTRAINT academic_years_name_format CHECK (name ~ '^[0-9]{4}-[0-9]{4}$')
);

-- Create academic_terms table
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

-- Row Level Security (RLS) Policies
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_fees ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE academic_years ENABLE ROW LEVEL SECURITY;
ALTER TABLE academic_terms ENABLE ROW LEVEL SECURITY;
ALTER TABLE specializations ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Admins can view all profiles" ON profiles FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'accountant'))
);
CREATE POLICY "Admins can update all profiles" ON profiles FOR UPDATE USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'accountant'))
);
CREATE POLICY "Service role can manage profiles" ON profiles FOR ALL USING (auth.role() = 'service_role');

-- Applications policies
CREATE POLICY "Users can view own applications" ON applications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own applications" ON applications FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can view all applications" ON applications FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'accountant'))
);
CREATE POLICY "Admins can manage all applications" ON applications FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'accountant'))
);

-- Student fees policies
CREATE POLICY "Students can view own fees" ON student_fees FOR SELECT USING (auth.uid() = student_id);
CREATE POLICY "Admins can manage all fees" ON student_fees FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'accountant'))
);

-- Payment transactions policies
CREATE POLICY "Students can view own transactions" ON payment_transactions FOR SELECT USING (auth.uid() = student_id);
CREATE POLICY "Admins can manage all transactions" ON payment_transactions FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'accountant'))
);

-- Notifications policies
CREATE POLICY "Users can view own notifications" ON notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own notifications" ON notifications FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage all notifications" ON notifications FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'accountant'))
);

-- Student progress policies
CREATE POLICY "Students can view own progress" ON student_progress FOR SELECT USING (auth.uid() = student_id);
CREATE POLICY "Students can update own progress" ON student_progress FOR UPDATE USING (auth.uid() = student_id);
CREATE POLICY "Admins can view all progress" ON student_progress FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'accountant'))
);

-- Academic years policies
CREATE POLICY "Authenticated users can view active academic years" ON academic_years FOR SELECT USING (
  is_active = true
);
CREATE POLICY "Admins can manage academic years" ON academic_years FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Academic terms policies
CREATE POLICY "Authenticated users can view active academic terms" ON academic_terms FOR SELECT USING (
  EXISTS (SELECT 1 FROM academic_years WHERE id = academic_terms.academic_year_id AND is_active = true)
);
CREATE POLICY "Admins can manage academic terms" ON academic_terms FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Specializations policies
CREATE POLICY "Authenticated users can view active specializations" ON specializations FOR SELECT USING (
  is_active = true
);
CREATE POLICY "Admins can manage specializations" ON specializations FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Public tables (no RLS needed)
-- courses, leads can be accessed by authenticated users

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_academic_years_current ON academic_years(is_current) WHERE is_current = true;
CREATE INDEX IF NOT EXISTS idx_academic_years_active ON academic_years(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_academic_terms_current ON academic_terms(is_current) WHERE is_current = true;
CREATE INDEX IF NOT EXISTS idx_academic_terms_year ON academic_terms(academic_year_id);
CREATE INDEX IF NOT EXISTS idx_academic_terms_active ON academic_terms(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_applications_academic_year ON applications(academic_year_id);
CREATE INDEX IF NOT EXISTS idx_student_fees_academic_year ON student_fees(academic_year_id);
CREATE INDEX IF NOT EXISTS idx_student_fees_academic_term ON student_fees(academic_term_id);
CREATE INDEX IF NOT EXISTS idx_leads_academic_year ON leads(academic_year_id);
CREATE INDEX IF NOT EXISTS idx_specializations_course ON specializations(course_id);
CREATE INDEX IF NOT EXISTS idx_specializations_active ON specializations(is_active) WHERE is_active = true;

-- Functions to automatically create profiles
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    CASE
      WHEN NEW.email = 'admin@edulite.co' THEN 'admin'
      WHEN NEW.email = 'accountant@edulite.co' THEN 'accountant'
      WHEN NEW.email = 'staff@edulite.co' THEN 'staff'
      ELSE 'student'
    END
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to automatically create profile when user signs up
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Update function for profiles
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add updated_at triggers
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_courses_updated_at BEFORE UPDATE ON courses FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_applications_updated_at BEFORE UPDATE ON applications FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_student_fees_updated_at BEFORE UPDATE ON student_fees FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_academic_years_updated_at BEFORE UPDATE ON academic_years FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_academic_terms_updated_at BEFORE UPDATE ON academic_terms FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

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