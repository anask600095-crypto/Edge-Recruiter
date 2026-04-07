-- ==========================================
-- MASTER FIX FOR AI HIRER DATABASE
-- ==========================================

-- 1. Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Ensure public.users exists and matches auth.users
CREATE TABLE IF NOT EXISTS public.users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  first_name text,
  last_name text,
  role text DEFAULT 'candidate' CHECK (role IN ('admin', 'hr', 'candidate')),
  created_at timestamp with time zone DEFAULT now()
);

-- 3. TRIGGER: Automatically create a profile when a new user signs up via Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.users (id, email, first_name, last_name, role)
  VALUES (
    new.id, 
    new.email, 
    new.raw_user_meta_data->>'first_name', 
    new.raw_user_meta_data->>'last_name', 
    'candidate'
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop trigger if exists to avoid errors on rerun
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. FIX JOBS TABLE (Ensuring compatibility with frontend)
DO $$ 
BEGIN 
    -- Add columns
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='jobs' AND column_name='description') THEN
        ALTER TABLE public.jobs ADD COLUMN description TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='jobs' AND column_name='status') THEN
        ALTER TABLE public.jobs ADD COLUMN status TEXT DEFAULT 'active' CHECK (status IN ('active', 'closed'));
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='jobs' AND column_name='recruiter_id') THEN
        ALTER TABLE public.jobs ADD COLUMN recruiter_id UUID REFERENCES public.users(id);
    END IF;

    -- Fix requirements type
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='jobs' AND column_name='requirements' AND data_type = 'text') THEN
        ALTER TABLE public.jobs ALTER COLUMN requirements TYPE text[] USING array[requirements];
    END IF;

    -- Make department nullable
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='jobs' AND column_name='department' AND is_nullable = 'NO') THEN
        ALTER TABLE public.jobs ALTER COLUMN department DROP NOT NULL;
    END IF;
END $$;

-- 5. FIX APPLICATIONS TABLE
CREATE TABLE IF NOT EXISTS public.applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    job_id UUID REFERENCES public.jobs(id) ON DELETE CASCADE,
    candidate_id UUID REFERENCES public.users(id),
    resume_text TEXT,
    resume_url TEXT,
    ai_score INTEGER DEFAULT 0,
    status TEXT DEFAULT 'applied' CHECK (status IN ('applied', 'screened', 'interview_scheduled', 'offered', 'rejected')),
    feedback TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. ENABLE RLS & POLICIES (Basic Dev Access)
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Allow public read of jobs
DROP POLICY IF EXISTS "Allow Public Jobs View" ON public.jobs;
CREATE POLICY "Allow Public Jobs View" ON public.jobs FOR SELECT USING (true);

-- Allow anyone to post a job for now (Dev mode)
DROP POLICY IF EXISTS "Allow Recruiting" ON public.jobs;
CREATE POLICY "Allow Recruiting" ON public.jobs FOR INSERT WITH CHECK (true);

-- Allow users to see their own profile
DROP POLICY IF EXISTS "Users can see own profile" ON public.users;
CREATE POLICY "Users can see own profile" ON public.users FOR SELECT USING (auth.uid() = id);

-- Allow application submission
DROP POLICY IF EXISTS "Allow App Submission" ON public.applications;
CREATE POLICY "Allow App Submission" ON public.applications FOR INSERT WITH CHECK (true);

-- 7. REFRESH SCHEMA
NOTIFY pgrst, 'reload schema';
