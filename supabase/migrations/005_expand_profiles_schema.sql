-- ============================================================
--  BITS Pilani Dubai — Hackathon Hub
--  Migration 005 — Expand profiles schema
--
--  Run in Supabase SQL Editor AFTER migrations 001–004.
-- ============================================================

-- Add consent column (phone_number and name already exist from 001)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS consent BOOLEAN NOT NULL DEFAULT FALSE;

-- Ensure updated_at is refreshed on every row update
-- (trigger may already exist from 001; this is idempotent)
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_updated_at ON public.profiles;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

-- RLS: allow the owner to update their own profile
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename  = 'profiles'
      AND policyname = 'profiles: owner can update'
  ) THEN
    CREATE POLICY "profiles: owner can update"
      ON public.profiles FOR UPDATE
      TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;
