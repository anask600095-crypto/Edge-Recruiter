-- ==========================================
-- CANDIDATE ACCESS FIX & FEATURES
-- ==========================================

-- 1. Ensure JOBS are readable by everyone (Logged in or not)
-- We use a very broad policy for SELECT to avoid any conflicts
DROP POLICY IF EXISTS "Allow Public Jobs View" ON public.jobs;
DROP POLICY IF EXISTS "Jobs are viewable by everyone" ON public.jobs;
DROP POLICY IF EXISTS "Enable read access for all users" ON public.jobs;

CREATE POLICY "Enable read access for all users" 
ON public.jobs FOR SELECT 
USING (true);

-- 2. Ensure APPLICATIONS are readable by the candidate who applied
DROP POLICY IF EXISTS "Users can see own applications" ON public.applications;
CREATE POLICY "Users can see own applications" 
ON public.applications FOR SELECT 
TO authenticated 
USING (auth.uid() = candidate_id);

-- 3. Ensure APPLICATIONS can be inserted by candidates
DROP POLICY IF EXISTS "Allow App Submission" ON public.applications;
CREATE POLICY "Allow App Submission" 
ON public.applications FOR INSERT 
TO authenticated 
WITH CHECK (auth.uid() = candidate_id);

-- 4. Ensure USERS can read their own profile (Required for Dashboard)
DROP POLICY IF EXISTS "Users can see own profile" ON public.users;
CREATE POLICY "Users can see own profile" 
ON public.users FOR SELECT 
TO authenticated 
USING (auth.uid() = id);

-- 5. Refresh schema
NOTIFY pgrst, 'reload schema';
