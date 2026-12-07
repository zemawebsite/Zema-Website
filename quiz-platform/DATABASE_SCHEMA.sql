-- Quiz Platform Database Schema
-- Run this in your Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- TABLES
-- =====================================================

-- Profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT CHECK (role IN ('student', 'teacher')) DEFAULT 'student',
  full_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Classes table (teacher-created groups)
CREATE TABLE IF NOT EXISTS public.classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Quizzes table (teacher-designed tests)
CREATE TABLE IF NOT EXISTS public.quizzes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  type TEXT CHECK (type IN ('procedural', 'custom')) DEFAULT 'procedural',
  topic TEXT,
  settings JSONB DEFAULT '{}',
  questions JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Assignments table (quizzes assigned to classes with codes)
CREATE TABLE IF NOT EXISTS public.assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID REFERENCES public.quizzes(id) ON DELETE CASCADE,
  class_id UUID REFERENCES public.classes(id) ON DELETE CASCADE,
  code TEXT UNIQUE NOT NULL,
  options JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Attempts table (student quiz submissions)
CREATE TABLE IF NOT EXISTS public.attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id UUID REFERENCES public.assignments(id) ON DELETE SET NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  student_name TEXT,
  score NUMERIC,
  answers JSONB DEFAULT '{}',
  completed_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- INDEXES
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_classes_teacher ON public.classes(teacher_id);
CREATE INDEX IF NOT EXISTS idx_quizzes_teacher ON public.quizzes(teacher_id);
CREATE INDEX IF NOT EXISTS idx_quizzes_topic ON public.quizzes(topic);
CREATE INDEX IF NOT EXISTS idx_assignments_code ON public.assignments(code);
CREATE INDEX IF NOT EXISTS idx_assignments_quiz ON public.assignments(quiz_id);
CREATE INDEX IF NOT EXISTS idx_attempts_assignment ON public.attempts(assignment_id);
CREATE INDEX IF NOT EXISTS idx_attempts_user ON public.attempts(user_id);

-- =====================================================
-- ROW LEVEL SECURITY (RLS)
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attempts ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Profiles viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Teachers can manage own classes" ON public.classes;
DROP POLICY IF EXISTS "Teachers can view own classes" ON public.classes;
DROP POLICY IF EXISTS "Teachers can manage own quizzes" ON public.quizzes;
DROP POLICY IF EXISTS "Teachers can view own quizzes" ON public.quizzes;
DROP POLICY IF EXISTS "Teachers can manage own assignments" ON public.assignments;
DROP POLICY IF EXISTS "Students can view assignments" ON public.assignments;
DROP POLICY IF EXISTS "Users can create attempts" ON public.attempts;
DROP POLICY IF EXISTS "Users can view own attempts" ON public.attempts;
DROP POLICY IF EXISTS "Teachers can view attempts for assignments" ON public.attempts;

-- Profiles policies
CREATE POLICY "Profiles viewable by everyone"
  ON public.profiles FOR SELECT
  USING (true);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Classes policies
CREATE POLICY "Teachers can view own classes"
  ON public.classes FOR SELECT
  USING (auth.uid() = teacher_id);

CREATE POLICY "Teachers can manage own classes"
  ON public.classes FOR ALL
  USING (auth.uid() = teacher_id);

-- Quizzes policies
CREATE POLICY "Teachers can view own quizzes"
  ON public.quizzes FOR SELECT
  USING (auth.uid() = teacher_id);

CREATE POLICY "Teachers can manage own quizzes"
  ON public.quizzes FOR ALL
  USING (auth.uid() = teacher_id);

-- Assignments policies
CREATE POLICY "Teachers can manage own assignments"
  ON public.assignments FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM quizzes 
      WHERE quizzes.id = assignments.quiz_id 
      AND quizzes.teacher_id = auth.uid()
    )
  );

CREATE POLICY "Students can view assignments"
  ON public.assignments FOR SELECT
  USING (true);

-- Attempts policies
CREATE POLICY "Users can create attempts"
  ON public.attempts FOR INSERT
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can view own attempts"
  ON public.attempts FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Teachers can view attempts for assignments"
  ON public.attempts FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM assignments a
      JOIN quizzes q ON q.id = a.quiz_id
      WHERE a.id = attempts.assignment_id 
      AND q.teacher_id = auth.uid()
    )
  );

-- =====================================================
-- FUNCTIONS & TRIGGERS
-- =====================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for profiles updated_at
DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- SAMPLE DATA (optional - for testing)
-- =====================================================

-- Note: You'll need to create users through signup first
-- Then you can insert sample data here if needed

COMMENT ON TABLE public.profiles IS 'User profiles extending auth.users with role information';
COMMENT ON TABLE public.classes IS 'Teacher-created groups of students';
COMMENT ON TABLE public.quizzes IS 'Teacher-designed quizzes and tests';
COMMENT ON TABLE public.assignments IS 'Quizzes assigned to classes with unique access codes';
COMMENT ON TABLE public.attempts IS 'Student quiz submission attempts';
