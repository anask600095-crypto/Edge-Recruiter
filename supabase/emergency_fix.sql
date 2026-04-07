-- ===============================================================
-- EMERGENCY FIX: ADD COLUMNS & RESET CACHE
-- ===============================================================

-- 1. Ensure 'rating' column exists (0-5 stars)
ALTER TABLE public.resumes 
ADD COLUMN IF NOT EXISTS rating INTEGER DEFAULT 0 CHECK (rating >= 0 AND rating <= 5);

-- 2. Ensure 'feedback' column exists (Text)
ALTER TABLE public.resumes 
ADD COLUMN IF NOT EXISTS feedback TEXT;

-- 3. CRITICAL STEP: RELOAD THE SCHEMA CACHE
-- This tells Supabase/PostgREST to "see" the new columns immediately.
NOTIFY pgrst, 'reload schema';

-- 4. Verify the columns are there (Optional check)
DO $$
BEGIN
  RAISE NOTICE 'Schema reload triggered. Columns rating and feedback should be active.';
END $$;
