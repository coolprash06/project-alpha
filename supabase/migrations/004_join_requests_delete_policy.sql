-- ============================================================
--  BITS Pilani Dubai – Hackathon Hub
--  Migration 004 — join_requests DELETE policy
--
--  Run in: Supabase Dashboard → SQL Editor → New query
--  Run AFTER 002_rls_policies.sql
--
--  Why: Migration 002 added SELECT / INSERT / UPDATE policies
--  for join_requests but omitted DELETE. Leaders need to DELETE
--  a row when they approve or reject a request; requesters need
--  DELETE to cancel their own pending request.
-- ============================================================

-- Requester can cancel their own request.
-- Leader of the team can delete requests (approve / reject flow).
CREATE POLICY "join_requests: requester or leader can delete"
  ON public.join_requests FOR DELETE
  TO authenticated
  USING (
    auth.uid() = user_id
    OR
    auth.uid() = (
      SELECT leader_user_id FROM public.teams WHERE id = team_id
    )
  );
