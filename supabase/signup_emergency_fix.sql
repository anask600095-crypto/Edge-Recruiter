-- ==========================================
-- EMERGENCY FIX: SIGNUP 500 ERROR
-- ==========================================

-- 1. Ensure public.users has the correct columns
-- This is critical! If these columns are missing, the trigger fails.
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND column_name='first_name') THEN
        ALTER TABLE public.users ADD COLUMN first_name TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND column_name='last_name') THEN
        ALTER TABLE public.users ADD COLUMN last_name TEXT;
    END IF;

    -- Ensure id is PRIMARY KEY and references auth.users
    -- (This should already be true, but let's double check RLS)
    ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
END $$;

-- 2. Create a safer Trigger Function
-- We use COALESCE to handle cases where metadata might be empty
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.users (id, email, first_name, last_name, role)
  VALUES (
    new.id, 
    new.email, 
    COALESCE(new.raw_user_meta_data->>'first_name', ''), 
    COALESCE(new.raw_user_meta_data->>'last_name', ''), 
    'candidate'
  )
  ON CONFLICT (id) DO NOTHING; -- Prevents crash if user already exists
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Re-create the Trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. Reload Schema Cache
NOTIFY pgrst, 'reload schema';
