-- ===============================================================
-- FIX: Infinite Recursion in RLS & Admin User Setup
-- ===============================================================

-- 1. Create a SECURITY DEFINER function to check admin/hr status safely.
--    This bypasses RLS recursion by running with privileges of the function creator.
CREATE OR REPLACE FUNCTION public.is_admin_or_hr()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.users
    WHERE id = auth.uid()
    AND role IN ('admin', 'hr')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Drop the problematic recursive policies on public.users
DROP POLICY IF EXISTS "Allow profile viewing" ON public.users;
DROP POLICY IF EXISTS "Public profiles" ON public.users;
DROP POLICY IF EXISTS "Users can view their own profile" ON public.users;
DROP POLICY IF EXISTS "Admins and HR can view all profiles" ON public.users;

-- 3. Re-create clean, non-recursive policies
-- Policy A: Users can ALWAYS see their own profile
CREATE POLICY "Users can view own profile"
ON public.users FOR SELECT
USING ( auth.uid() = id );

-- Policy B: Admins/HR can see ALL profiles (uses the secure function)
CREATE POLICY "Admins and HR can view all profiles"
ON public.users FOR SELECT
USING ( public.is_admin_or_hr() );

-- 4. Ensure Admin User Exists & Has Correct Role
--    This attempts to find the auth user 'admin@gmail.com' and ensure they are in public.users
DO $$
DECLARE
  v_user_id UUID;
BEGIN
  -- Get ID from auth.users
  SELECT id INTO v_user_id FROM auth.users WHERE email = 'admin@gmail.com';
  
  IF v_user_id IS NOT NULL THEN
    -- Insert or Update public.users
    INSERT INTO public.users (id, email, first_name, last_name, role)
    VALUES (v_user_id, 'admin@gmail.com', 'Admin', 'User', 'admin')
    ON CONFLICT (id) DO UPDATE
    SET role = 'admin'; -- Enforce admin role
    
    RAISE NOTICE 'Admin user (admin@gmail.com) synced to public.users with role: admin';
  ELSE
    RAISE NOTICE 'User admin@gmail.com not found in auth.users. Please sign up first.';
  END IF;
END
$$;

-- 5. (Optional) Fix other users based on email if needed
UPDATE public.users SET role = 'hr' WHERE email = 'hr@gmail.com';
UPDATE public.users SET role = 'candidate' WHERE role IS NULL;
