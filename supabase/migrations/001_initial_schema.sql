-- ============================================================
--  BITS Pilani Dubai – Hackathon Hub
--  Migration 001 — Initial Schema
--
--  Run this in: Supabase Dashboard → SQL Editor → New query
--
--  PRD §12 — Data Model (Final) + Required Constraints
--  PRD §7  — Domain enforcement (see CHECK constraint on profiles)
--  PRD §14 — Resolutions for known blind spots
-- ============================================================

-- ── 0. Extensions ───────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── 1. Custom ENUM types ─────────────────────────────────────
CREATE TYPE hackathon_mode   AS ENUM ('online', 'offline', 'hybrid');
CREATE TYPE team_status      AS ENUM ('OPEN', 'FULL');
CREATE TYPE member_role      AS ENUM ('LEADER', 'MEMBER');
CREATE TYPE request_status   AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED');

-- ── 2. profiles ──────────────────────────────────────────────
-- Mirrors auth.users (one-to-one via user_id = auth.uid())
-- PRD §11-A — Profile fields
-- PRD §7    — Domain allow-list (CHECK constraint: Triple Lock Layer 3)
CREATE TABLE public.profiles (
  user_id       UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  name          TEXT,
  college_email TEXT UNIQUE NOT NULL
    CONSTRAINT bits_domain_only
      CHECK (college_email ILIKE '%@dubai.bits-pilani.ac.in'),
  phone_number  TEXT,
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Auto-create profile row on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (user_id, college_email)
  VALUES (NEW.id, NEW.email)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- ── 3. hackathons ─────────────────────────────────────────────
-- PRD §11-B — Hackathon posting fields
-- PRD §9    — deadline stored as TIMESTAMPTZ (timezone-safe)
-- PRD §14   — ON DELETE SET NULL for posted_by_user_id (orphan fix)
CREATE TABLE public.hackathons (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title                 TEXT NOT NULL,
  organizer             TEXT NOT NULL,
  mode                  hackathon_mode NOT NULL DEFAULT 'online',
  deadline              TIMESTAMPTZ NOT NULL,
  links                 TEXT,
  description           TEXT,
  tags                  TEXT[] NOT NULL DEFAULT '{}',
  posted_by_user_id     UUID REFERENCES public.profiles (user_id) ON DELETE SET NULL,
  last_edited_by_user_id UUID REFERENCES public.profiles (user_id) ON DELETE SET NULL,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for common dashboard queries
CREATE INDEX idx_hackathons_deadline ON public.hackathons (deadline);

-- ── 4. teams ──────────────────────────────────────────────────
-- PRD §11-E — Team creation fields
-- PRD §14   — UNIQUE(hackathon_id, lower(team_name)) concurrency fix
CREATE TABLE public.teams (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hackathon_id   UUID NOT NULL REFERENCES public.hackathons (id) ON DELETE CASCADE,
  team_name      TEXT NOT NULL,
  leader_user_id UUID NOT NULL REFERENCES public.profiles (user_id) ON DELETE RESTRICT,
  max_members    INT NOT NULL DEFAULT 4
    CONSTRAINT max_members_bounds CHECK (max_members BETWEEN 2 AND 6),
  status         team_status NOT NULL DEFAULT 'OPEN',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── 5. team_members ───────────────────────────────────────────
-- PRD §12 — TeamMember fields
CREATE TABLE public.team_members (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id    UUID NOT NULL REFERENCES public.teams (id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES public.profiles (user_id) ON DELETE CASCADE,
  role       member_role NOT NULL DEFAULT 'MEMBER',
  joined_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT unique_user_per_team UNIQUE (team_id, user_id)
);

CREATE INDEX idx_team_members_user ON public.team_members (user_id);
CREATE INDEX idx_team_members_team ON public.team_members (team_id);

-- ── 6. join_requests ──────────────────────────────────────────
-- PRD §12 — JoinRequest fields
CREATE TABLE public.join_requests (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id    UUID NOT NULL REFERENCES public.teams (id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES public.profiles (user_id) ON DELETE CASCADE,
  message    TEXT,
  status     request_status NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- PRD §13 — max 1 pending request per hackathon per user
  -- enforced at server level; this index helps enforce uniqueness at DB level
  CONSTRAINT unique_pending_per_team
    UNIQUE (team_id, user_id)
);

CREATE INDEX idx_join_requests_user   ON public.join_requests (user_id);
CREATE INDEX idx_join_requests_team   ON public.join_requests (team_id);
CREATE INDEX idx_join_requests_status ON public.join_requests (status);

-- ── 7. updated_at trigger helper ─────────────────────────────
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

CREATE TRIGGER trg_hackathons_updated_at
  BEFORE UPDATE ON public.hackathons
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

-- PRD §14 — Case-insensitive unique team name per hackathon
CREATE UNIQUE INDEX idx_unique_team_name_ci 
ON public.teams (hackathon_id, lower(team_name));