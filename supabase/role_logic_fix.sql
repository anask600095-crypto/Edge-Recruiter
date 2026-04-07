-- ==========================================
-- EMAIL-BASED ROLE ASSIGNMENT FIX
-- ==========================================

-- 1. Update the trigger function with email logic
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  -- Assign role based on email
  IF (new.email = 'admin@gmail.com') THEN
    INSERT INTO public.users (id, email, first_name, last_name, role)
    VALUES (new.id, new.email, new.raw_user_meta_data->>'first_name', new.raw_user_meta_data->>'last_name', 'admin');
  ELSIF (new.email = 'hr@gmail.com') THEN
    INSERT INTO public.users (id, email, first_name, last_name, role)
    VALUES (new.id, new.email, new.raw_user_meta_data->>'first_name', new.raw_user_meta_data->>'last_name', 'hr');
  ELSE
    INSERT INTO public.users (id, email, first_name, last_name, role)
    VALUES (new.id, new.email, new.raw_user_meta_data->>'first_name', new.raw_user_meta_data->>'last_name', 'candidate');
  END IF;
  
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Update existing users to match the new rules
UPDATE public.users SET role = 'admin' WHERE email = 'admin@gmail.com';
UPDATE public.users SET role = 'hr' WHERE email = 'hr@gmail.com';
-- Ensure all others are candidates (if desired, usually safer to only target the specific ones)
-- UPDATE public.users SET role = 'candidate' WHERE email NOT IN ('admin@gmail.com', 'hr@gmail.com');

-- 3. Notify schema change
NOTIFY pgrst, 'reload schema';
