-- ==========================================
-- FINAL FIX FOR JOBS TABLE MISMATCH
-- ==========================================

-- 1. Add missing columns with checks
DO $$ 
BEGIN 
    -- Add description
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name='jobs' AND column_name='description') THEN
        ALTER TABLE public.jobs ADD COLUMN description TEXT;
    END IF;

    -- Add recruiter_id (if using this instead of created_by)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name='jobs' AND column_name='recruiter_id') THEN
        ALTER TABLE public.jobs ADD COLUMN recruiter_id UUID REFERENCES auth.users(id);
    END IF;

    -- Make department nullable (since form doesn't have it yet)
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name='jobs' AND column_name='department' AND is_nullable = 'NO') THEN
        ALTER TABLE public.jobs ALTER COLUMN department DROP NOT NULL;
    END IF;
END $$;

-- 2. Convert requirements to array if it's currently text
-- (This is safer than a direct alter if there is data)
DO $$ 
BEGIN 
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name='jobs' AND column_name='requirements' AND data_type = 'text') THEN
        ALTER TABLE public.jobs ALTER COLUMN requirements TYPE text[] USING array[requirements];
    END IF;
END $$;

-- 3. Update RLS policies to be more permissive for development if needed
-- (Optional, but ensures standard Next.js flow works)
DROP POLICY IF EXISTS "Recruiters can insert jobs" ON public.jobs;
CREATE POLICY "Recruiters can insert jobs" 
ON public.jobs FOR INSERT 
WITH CHECK (true); -- Simplified for dev, or use (auth.uid() IS NOT NULL)

-- 4. Reload schema cache (Supabase specific hint)
-- Usually happens automatically, but running this helps in some versions
NOTIFY pgrst, 'reload schema';
