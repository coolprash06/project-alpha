-- ============================================================
--  BITS Pilani Dubai — Hackathon Hub
--  Migration 003 — Add max_team_size to hackathons table
--                  Relax max_members constraint on teams table
--
--  Run in Supabase SQL Editor AFTER 001 and 002 migrations.
-- ============================================================

-- Add max_team_size to hackathons (poster controls the cap)
ALTER TABLE public.hackathons
  ADD COLUMN IF NOT EXISTS max_team_size INT NOT NULL DEFAULT 7;

-- Must be between 1 and 20
ALTER TABLE public.hackathons
  ADD CONSTRAINT hackathons_max_team_size_check
  CHECK (max_team_size BETWEEN 1 AND 20);

-- Drop the old strict 2-6 constraint on teams.max_members
ALTER TABLE public.teams
  DROP CONSTRAINT IF EXISTS teams_max_members_check;

-- Add a broader constraint (2–20) — real upper limit is enforced
-- at the server layer against hackathon.max_team_size
ALTER TABLE public.teams
  ADD CONSTRAINT teams_max_members_check
  CHECK (max_members BETWEEN 2 AND 20);
