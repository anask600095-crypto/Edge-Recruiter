-- ==========================================
-- ENSURE RESUMES SCHEMA & RELOAD CACHE
-- ==========================================

DO $$ 
BEGIN 
    -- 1. Ensure 'rating' column exists
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='resumes' AND column_name='rating') THEN
        ALTER TABLE public.resumes ADD COLUMN rating INTEGER DEFAULT 0 CHECK (rating >= 0 AND rating <= 5);
    END IF;

    -- 2. Ensure 'feedback' column exists
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='resumes' AND column_name='feedback') THEN
        ALTER TABLE public.resumes ADD COLUMN feedback TEXT;
    END IF;
END $$;

-- 3. Force Schema Cache Reload (Critical for 'schema cache' errors)
NOTIFY pgrst, 'reload schema';
