-- ==========================================
-- DEFINITIVE SETUP FOR RESUMES & STORAGE
-- ==========================================

-- 1. Ensure Extension exists
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Create resumes table FIRST
CREATE TABLE IF NOT EXISTS public.resumes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    file_url TEXT NOT NULL,
    file_name TEXT NOT NULL,
    rating INTEGER DEFAULT 0 CHECK (rating >= 0 AND rating <= 5),
    feedback TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Ensure the resumes bucket exists
INSERT INTO storage.buckets (id, name, public) 
VALUES ('resumes', 'resumes', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 4. RESET Storage Policies
DROP POLICY IF EXISTS "Public Access" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload resumes" ON storage.objects;
DROP POLICY IF EXISTS "Give users access to own folder" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated uploads" ON storage.objects;
DROP POLICY IF EXISTS "Allow select for resumes" ON storage.objects;

-- 5. CREATE Storage Policies
CREATE POLICY "Allow select for resumes"
ON storage.objects FOR SELECT
USING (bucket_id = 'resumes');

CREATE POLICY "Allow authenticated uploads"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'resumes');

-- 6. RESET Table Policies for public.resumes
ALTER TABLE public.resumes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Enable select for resumes" ON public.resumes;
DROP POLICY IF EXISTS "Enable insert for authenticated users" ON public.resumes;

-- 7. CREATE Table Policies
CREATE POLICY "Enable select for resumes"
ON public.resumes FOR SELECT
USING (
  auth.uid() = user_id OR 
  EXISTS (
    SELECT 1 FROM public.users 
    WHERE public.users.id = auth.uid() 
    AND public.users.role IN ('hr', 'admin')
  )
);

CREATE POLICY "Enable insert for authenticated users"
ON public.resumes FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Allow HR/Admin to update rating and feedback
CREATE POLICY "Enable update for HR and Admin"
ON public.resumes FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.users
    WHERE public.users.id = auth.uid()
    AND public.users.role IN ('hr', 'admin')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.users
    WHERE public.users.id = auth.uid()
    AND public.users.role IN ('hr', 'admin')
  )
);

-- 8. Ensure users table allows profile viewing
DROP POLICY IF EXISTS "Allow profile viewing" ON public.users;
CREATE POLICY "Allow profile viewing"
ON public.users FOR SELECT
USING (
  id = auth.uid() OR
  EXISTS (
    SELECT 1 FROM public.users
    WHERE public.users.id = auth.uid()
    AND public.users.role IN ('hr', 'admin')
  )
);
