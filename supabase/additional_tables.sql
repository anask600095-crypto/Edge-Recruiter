-- ==========================================
-- ADDITIONAL TABLES FOR AI HIRER PROJECT
-- ==========================================

-- 1. Create Question Bank table
CREATE TABLE IF NOT EXISTS public.questions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    text TEXT NOT NULL,
    category TEXT, -- e.g., 'React', 'Behavioral', 'Node.js'
    difficulty TEXT CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Link Questions to Jobs
CREATE TABLE IF NOT EXISTS public.job_questions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    job_id UUID REFERENCES public.jobs(id) ON DELETE CASCADE,
    question_id UUID REFERENCES public.questions(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(job_id, question_id)
);

-- 3. Candidate Skills (Parsed from resume or AI assessment)
CREATE TABLE IF NOT EXISTS public.candidate_skills (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    skill_name TEXT NOT NULL,
    proficiency_level TEXT, -- e.g., 'Beginner', 'Intermediate', 'Expert'
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Notifications System
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    type TEXT, -- 'interview_schedule', 'application_status', 'general'
    link TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Application Activity Logs (Audit Trail)
CREATE TABLE IF NOT EXISTS public.application_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    application_id UUID NOT NULL, -- Links to applicants/applications
    action TEXT NOT NULL, -- 'Status Changed', 'Note Added', 'Interview Scheduled'
    details JSONB,
    performed_by UUID REFERENCES public.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- SCHEMA HARMONIZATION (Ensuring code compatibility)
-- ==========================================

-- Ensure Jobs table has all columns used in the code
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='jobs' AND column_name='description') THEN
        ALTER TABLE public.jobs ADD COLUMN description TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='jobs' AND column_name='status') THEN
        ALTER TABLE public.jobs ADD COLUMN status TEXT DEFAULT 'active' CHECK (status IN ('active', 'closed'));
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='jobs' AND column_name='recruiter_id') THEN
        ALTER TABLE public.jobs ADD COLUMN recruiter_id UUID REFERENCES public.users(id);
    END IF;
END $$;

-- Handle Applications Table (Aligning 'applicants' snippet with 'applications' code)
-- If you are using 'applicants', this ensures 'applications' exists as a view or table
CREATE TABLE IF NOT EXISTS public.applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    job_id UUID REFERENCES public.jobs(id) ON DELETE CASCADE,
    candidate_id UUID REFERENCES public.users(id),
    resume_text TEXT,
    resume_url TEXT,
    ai_score INTEGER DEFAULT 0,
    status TEXT DEFAULT 'applied',
    feedback TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- ENABLE REAL-TIME (Supabase feature)
-- ==========================================
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE applications;
