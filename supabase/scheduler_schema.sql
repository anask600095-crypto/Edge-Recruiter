-- ===============================================================
-- REPLACE FEEDBACK WITH INTERVIEW DATE
-- ===============================================================

-- 1. Drop the feedback column (as requested)
ALTER TABLE public.resumes 
DROP COLUMN IF EXISTS feedback;

-- 2. Add interview_date column
ALTER TABLE public.resumes 
ADD COLUMN IF NOT EXISTS interview_date TIMESTAMPTZ;

-- 3. Reload Schema Cache
NOTIFY pgrst, 'reload schema';
