-- ============================================================
--  BITS Pilani Dubai — Hackathon Hub
--  Diagnostic & Fix Script
--
--  Run each section in Supabase → SQL Editor to verify and fix
--  the state of your database.
-- ============================================================


-- ── STEP 1: Confirm migrations ran ───────────────────────────
-- Expect to see both tables in the result
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('profiles', 'hackathons', 'teams', 'team_members', 'join_requests')
ORDER BY table_name;


-- ── STEP 2: Check if your profile row exists ─────────────────
-- Replace the email with your actual BITS email
SELECT *
FROM public.profiles
WHERE college_email = 'YOUR_EMAIL@dubai.bits-pilani.ac.in';


-- ── STEP 3: Get your auth.users UUID ─────────────────────────
-- (needed for Step 4 if profile row is missing)
SELECT id, email, created_at
FROM auth.users
WHERE email = 'YOUR_EMAIL@dubai.bits-pilani.ac.in';


-- ── STEP 4: Manually create profile row (if Step 2 returned 0 rows) ───
-- Replace 'YOUR-UUID-HERE' with the id from Step 3,
-- and replace the email with your actual email.
-- The app-level fix (profile upsert in actions.ts) handles this automatically,
-- but you can also do it manually here once:
INSERT INTO public.profiles (user_id, college_email)
VALUES (
  'YOUR-UUID-HERE',
  'YOUR_EMAIL@dubai.bits-pilani.ac.in'
)
ON CONFLICT (user_id) DO NOTHING;


-- ── STEP 5: Verify RLS policies exist ────────────────────────
SELECT schemaname, tablename, policyname, cmd, roles
FROM pg_policies
WHERE tablename IN ('profiles', 'hackathons')
ORDER BY tablename, policyname;


-- ── STEP 6: Confirm hackathons table is empty (not a query error) ─
SELECT COUNT(*) FROM public.hackathons;


-- ── STEP 7: Test a direct insert as service role ─────────────
-- (bypasses RLS — useful to confirm the schema is correct)
-- Run ONLY to test; delete after confirming.
-- INSERT INTO public.hackathons (title, organizer, mode, deadline, posted_by_user_id)
-- VALUES (
--   'Test Hackathon',
--   'Test Org',
--   'online',
--   now() + interval '30 days',
--   'YOUR-UUID-HERE'
-- );
