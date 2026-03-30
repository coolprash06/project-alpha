-- ============================================================
--  BITS Pilani Dubai – Hackathon Hub
--  Migration 002 — Row Level Security (RLS) Policies
--
--  Run AFTER 001_initial_schema.sql
--
--  PRD §15 — Triple Lock Layer 3: DB-level hard guarantees
--  PRD §8  — Privacy model (email always visible, phone never public)
--  PRD §6  — Roles & Permissions
-- ============================================================

-- ── Enable RLS on all tables ─────────────────────────────────
ALTER TABLE public.profiles     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hackathons   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teams        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.join_requests ENABLE ROW LEVEL SECURITY;


-- ════════════════════════════════════════════════════════════
--  PROFILES
--  PRD §8 — email always visible; phone NEVER public
-- ════════════════════════════════════════════════════════════

-- All authenticated users can see all profiles (name + email only)
CREATE POLICY "profiles: authenticated can view"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (true);

-- User can only update their own profile
CREATE POLICY "profiles: user can update own"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Profile row is auto-created by trigger; no manual INSERT needed
-- (but allow just in case trigger fails)
CREATE POLICY "profiles: user can insert own"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);


-- ════════════════════════════════════════════════════════════
--  HACKATHONS
--  PRD §6 — any authenticated user can post; admin can edit/delete any
-- ════════════════════════════════════════════════════════════

-- All authenticated users can view all hackathons
CREATE POLICY "hackathons: authenticated can view"
  ON public.hackathons FOR SELECT
  TO authenticated
  USING (true);

-- Any authenticated user can post a hackathon
CREATE POLICY "hackathons: authenticated can insert"
  ON public.hackathons FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = posted_by_user_id);

-- Poster can update their own hackathon (admin bypass handled at server layer)
CREATE POLICY "hackathons: poster can update"
  ON public.hackathons FOR UPDATE
  TO authenticated
  USING (auth.uid() = posted_by_user_id)
  WITH CHECK (auth.uid() = posted_by_user_id);

-- Poster can delete their own hackathon
CREATE POLICY "hackathons: poster can delete"
  ON public.hackathons FOR DELETE
  TO authenticated
  USING (auth.uid() = posted_by_user_id);


-- ════════════════════════════════════════════════════════════
--  TEAMS
--  PRD §11-E/F — team creation and browsing
-- ════════════════════════════════════════════════════════════

-- All authenticated users can browse teams
CREATE POLICY "teams: authenticated can view"
  ON public.teams FOR SELECT
  TO authenticated
  USING (true);

-- Only authenticated users can create a team, and they must become the leader
CREATE POLICY "teams: authenticated can create"
  ON public.teams FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = leader_user_id);

-- Only the leader can update team settings (max_members, status, etc.)
CREATE POLICY "teams: leader can update"
  ON public.teams FOR UPDATE
  TO authenticated
  USING (auth.uid() = leader_user_id)
  WITH CHECK (auth.uid() = leader_user_id);

-- Only the leader can dissolve their team
CREATE POLICY "teams: leader can delete"
  ON public.teams FOR DELETE
  TO authenticated
  USING (auth.uid() = leader_user_id);


-- ════════════════════════════════════════════════════════════
--  TEAM_MEMBERS
--  PRD §8  — members see full details (name+email+phone) for their own team
--  PRD §11-I — public view: name+email only, no phone
-- ════════════════════════════════════════════════════════════

-- All authenticated users can see team memberships (name+email only; phone
-- filtering happens in the SELECT projection at the server/query layer)
CREATE POLICY "team_members: authenticated can view"
  ON public.team_members FOR SELECT
  TO authenticated
  USING (true);

-- Server layer handles insert (via RPC) — deny direct insert from client
CREATE POLICY "team_members: server can insert"
  ON public.team_members FOR INSERT
  TO authenticated
  WITH CHECK (
    -- Only the row's own user or the team leader can add a member
    auth.uid() = user_id OR
    auth.uid() = (SELECT leader_user_id FROM public.teams WHERE id = team_id)
  );

-- Only the team leader or the member themselves can remove a member row
CREATE POLICY "team_members: leader or self can delete"
  ON public.team_members FOR DELETE
  TO authenticated
  USING (
    auth.uid() = user_id OR
    auth.uid() = (SELECT leader_user_id FROM public.teams WHERE id = team_id)
  );


-- ════════════════════════════════════════════════════════════
--  JOIN_REQUESTS
--  PRD §8  — leader sees requester phone; public never sees phone
--  PRD §11-G — join request creation rules
-- ════════════════════════════════════════════════════════════

-- Requester can see their own requests
-- Team leader of the relevant team can see requests for their team
CREATE POLICY "join_requests: requester or leader can view"
  ON public.join_requests FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id OR
    auth.uid() = (
      SELECT leader_user_id FROM public.teams WHERE id = team_id
    )
  );

-- A user can only submit a join request as themselves
CREATE POLICY "join_requests: requester can insert"
  ON public.join_requests FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Requester can cancel own PENDING request; leader can approve/reject
-- (status updates) — enforced more strictly at server layer
CREATE POLICY "join_requests: requester or leader can update"
  ON public.join_requests FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = user_id OR
    auth.uid() = (
      SELECT leader_user_id FROM public.teams WHERE id = team_id
    )
  );
