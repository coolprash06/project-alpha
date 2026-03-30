1) Project Title
BITS Pilani Dubai Campus – Hackathon Discovery & Team Formation Hub
2) Project Summary (What it is)
A campus-only web platform for BITS Pilani Dubai Campus students where:

Students and admins post hackathons they discover on Instagram/LinkedIn/websites/newsletters.
All hackathon info becomes centralized, searchable, and filterable.
Students can create teams under a hackathon.
Students can request to join teams.
Only team leaders approve/reject join requests.
College email is always visible for trust.
Phone numbers are shared privately only when:
a join request is made (leader sees requester’s phone), or
the request is approved (team members can see each other’s phone).
Admins can moderate: edit/delete hackathons and dissolve teams.
This is not global, not public, and not meant for outsiders.
3) Problem Statement (Why it exists)
Hackathons relevant to BITS Dubai students are promoted through scattered channels:

Instagram pages
LinkedIn posts
WhatsApp / Discord groups
Emails/newsletters
random websites
Many students do not follow the same handles or receive the same updates, so they:

never discover many hackathons
discover them too late
struggle to find teammates quickly
lack trust/contact mechanisms when collaborating with unfamiliar peers
4) Goals (What it solves)
Discovery: Make hackathon announcements easy to find in one hub.
Timing: Help students discover hackathons earlier via crowd-sourcing.
Team formation: Structured workflow for team creation and joining.
Trust & privacy: Verified campus identity + controlled phone sharing.
Moderation: Admins can keep the platform clean and reliable.
5) Scope (What’s in / out)
In scope
BITS Dubai only access
hackathon posting + browsing
team creation + joining + leaving
leader approval workflow
admin moderation
privacy rules for phone numbers
archival of past hackathons
Out of scope (MVP)
chat/messaging
payments
AI matching
global multi-university support
push notifications
6) Roles & Permissions (Final)
Student (default)
Can:

post hackathons
browse hackathons
create a team (if eligible)
request to join a team (if eligible)
cancel own pending request
leave a team (if not leader)
Cannot:

approve/reject others’ join requests
see phone numbers publicly
join multiple teams in the same hackathon
Team Leader
All student powers + can:

approve/reject join requests for their team
remove (kick) members from their team
dissolve their team
edit certain team settings (e.g., max_members) with constraints
Cannot:

“leave” the team; leader can only dissolve (MVP decision)
Admin
Can do everything a student can + can:

post hackathons
edit/delete any hackathon
dissolve any team
remove/kick any member for moderation
if admin removes a leader → team is dissolved (rule below)
7) Authentication & Identity (BITS-only)
BITS domain allow-list (non-negotiable)
Only emails ending exactly with the BITS Dubai domain can log in and obtain a valid session.
Rule:

✅ Accept only ...@dubai.bits-pilani.ac.in (example)

❌ Reject Gmail/other domains at auth gate (not “after login”).
Defense in depth: enforced at:

auth callback / server guard (reject session)
database/RLS (non-domain accounts cannot create data)
Always-visible email policy
Because campus-only:

college email is visible everywhere, always.
8) Privacy Model (Email vs Phone)
College email
Always visible:

on hackathon posts (“posted by”)
on team cards (leader email)
on join requests (requester email)
on team member list
Phone number
Never public. Visible only:

Join request made → leader sees requester phone
Join request approved → team members see each other’s phones on team-only page
Leaving/removal → phone visibility revoked immediately
9) Hackathon Lifecycle (Timezone-safe + archive)
Timezone correctness (Dubai GST)
Store deadlines as TIMESTAMPTZ
Compare and display using Asia/Dubai timezone.
Hackathon states (derived)
ACTIVE: now(GST) ≤ deadline
PAST: now(GST) > deadline
Read-only freeze for past hackathons (Zombie prevention)
Once a hackathon becomes PAST:

❌ no team creation
❌ no join request creation
❌ no approve/reject
❌ no leaving/kicking
❌ no leader dissolve
✅ admin moderation actions may still be allowed (optional; recommended yes for abuse cleanup)
This creates a stable historical archive.
10) Participation & Leadership Constraints (Final)
One team per hackathon (critical invariant)
A user:

may join multiple hackathons
but may belong to only one team per hackathon (as leader or member)
Multiple leadership allowed across hackathons
A user can be leader of multiple teams, only if each team belongs to a different hackathon.
11) Feature Set & User Flows (Start-to-end)
A) Profile setup
User must have:

name
college email (from auth)
phone number (required or optional; recommended required for usefulness)
is_active flag (admin controlled)
Consent text:

phone shared only with leaders on request & teammates after approval.
B) Hackathon Posting (Student/Admin)
Fields
title
organizer
mode (online/offline/hybrid)
deadline (TIMESTAMPTZ)
links (website/registration)
short description
tags
posted_by_user_id (nullable for resilience)
created_at, updated_at, last_edited_by
Behavior
appears in ACTIVE list if deadline not passed
admin can edit/delete any post
(optional) student can edit/delete their own post
C) Hackathon Dashboard
list ACTIVE hackathons (default)
search, filters (mode, tags, deadline soon)
Past Hackathons tab
D) Hackathon Details Page
Tabs:

Overview
Hackathon Teams
E) Team Creation (within an ACTIVE hackathon)
Steps:

user clicks Create Team
server checks:
hackathon is ACTIVE
user is not in any team for that hackathon
auto-cancel any pending requests the user has for that hackathon (limbo fix)
create team + insert leader as TeamMember(role=LEADER)
team status OPEN
Team fields:

team_name (unique per hackathon, case-insensitive)
max_members (bounds e.g. 2–6)
leader_user_id
F) Team Browsing (Hackathon Teams tab)
Team card shows:

team name
leader name + email
member count (x / max)
status OPEN/FULL
action states:
Request to Join
Pending
Full
Ineligible (already in a team for this hackathon)
No phone numbers.
G) Join Request (ACTIVE hackathon, OPEN team)
Rules:

user not already in a team for this hackathon
team has capacity
user has at most 1 pending request per hackathon
rate limits apply
JoinRequest includes optional message.
Leader view shows requester:

name + email
phone number
message
H) Approval/Rejection (Concurrency-safe)
Approval must be atomic via DB transaction/RPC:

verify hackathon ACTIVE
verify request is still PENDING
verify requester not in a team for that hackathon
verify team has capacity at execution time
insert TeamMember
set request APPROVED
update team status FULL if capacity reached
Rejection:

set request REJECTED (also only when ACTIVE)
Pending backlog behavior (state reversal fix)
If team becomes FULL:

pending requests stay PENDING
leader cannot approve while FULL
once someone leaves and team becomes OPEN, leader can approve pending backlog immediately
I) Team Page (Members-only)
Two views:

Public Team View (not a member)
team info, leader email, members (name+email only)
request-to-join button if eligible
Member Team View (approved members + admin)
members list shows name + email + phone
member button: Leave Team
leader panel:
pending requests with phone numbers
approve/reject
remove member
dissolve team (only when hackathon ACTIVE)
J) Leaving a Team (Member only)
Allowed only if:

hackathon ACTIVE
user is not leader
Effects:

remove TeamMember row
revoke phone access instantly
team status becomes OPEN if it was FULL
K) Leader Removes Member (Kick)
Allowed only if:

hackathon ACTIVE
caller is leader (or admin)
Effects:

remove TeamMember row
revoke phone access instantly
team status becomes OPEN if it was FULL
Leader cannot kick themselves.
L) Dissolving a Team
Allowed only if:

hackathon ACTIVE
caller is leader of that team OR admin
Effects:

delete team members
delete join requests
delete team

(atomic/transactional)
M) Admin Removes Leader (Leaderless team fix)
Locked rule:

✅ If an admin removes a leader, the system dissolves the team immediately.

No promotion flow in MVP.
N) Past Hackathons (Frozen history)
Once PAST:

teams become read-only historical records
no membership changes or request actions
admin can still remove abusive content if you allow moderation in past (recommended yes)
O) Account Deactivation / Graduation
Use:

Profile.is_active = false
Behavior:

deactivated users cannot log in / act
if deactivated user is a MEMBER: leader/admin can remove (when ACTIVE)
if deactivated user is a LEADER: admin dissolves team (when ACTIVE)
hackathon posts remain (poster can become null/inactive)
12) Data Model (Final) + Required Constraints
Profile
user_id (PK)
name
college_email (must match allowed domain)
phone_number
is_active (bool)
Hackathon
id (PK)
title, organizer, mode, deadline (TIMESTAMPTZ), links, description, tags
posted_by_user_id (nullable)
created_at, updated_at
last_edited_by_user_id
Orphaned hackathon trap fix
Foreign key for posted_by_user_id:

✅ ON DELETE SET NULL (or RESTRICT)

So hackathon/teams survive even if poster disappears.
Team
id (PK)
hackathon_id (FK)
team_name
leader_user_id (FK)
max_members
status (OPEN/FULL)
created_at
Concurrency team-name fix
Composite unique index:

✅ UNIQUE(hackathon_id, lower(team_name))
TeamMember
id (PK)
team_id (FK)
user_id (FK)
role (LEADER/MEMBER)
joined_at
One-team-per-hackathon enforcement
Enforced by logic/RPC checks (and optionally a DB-level unique strategy if you later denormalize hackathon_id into TeamMember).

JoinRequest
id (PK)
team_id (FK)
user_id (requester FK)
message
status (PENDING/APPROVED/REJECTED/CANCELLED)
created_at
13) Rate Limiting (Spam protection)
Enforced server-side:

Max 5 hackathon posts per user per day
Max 10 join requests per user per hour
Max 1 pending request per hackathon per user
14) All Known Blind Spots / Glitches & Final Resolutions
✅ Admin kicks leader dilemma
Resolution: admin removing leader triggers team dissolve
✅ Timezone desync (Dubai)
Resolution: deadlines stored as TIMESTAMPTZ, displayed/compared using Asia/Dubai
✅ Same name team creation concurrency
Resolution: DB unique index UNIQUE(hackathon_id, lower(team_name))
✅ Last-slot approval race
Resolution: approvals via transaction/RPC; lock team row; re-count members at execution
✅ Pending request reversal (full then open)
Resolution: pending requests remain PENDING; approvals disabled when FULL; backlog preserved
✅ Spam / friendly abuse
Resolution: rate limiting + one pending request per hackathon
✅ Pending request limbo (request Team A then create Team B)
Resolution: creating a team auto-CANCELS pending requests in same hackathon
✅ Graduation/account deletion
Resolution: soft deactivation (is_active=false); admin resolves leader cases via dissolve
✅ Orphaned hackathon cascade trap
Resolution: posted_by_user_id uses ON DELETE SET NULL (or RESTRICT) — hackathons/teams survive
✅ Zombie teams after deadline
Resolution: once past deadline, hackathon freezes to read-only; no join/approve/leave/kick/dissolve by leader
✅ Retroactive capacity reduction
Resolution: max_members editable only if new_max >= current_member_count
✅ Domain tenant loophole
Resolution: domain allow-list enforced at auth callback + DB/RLS backstop
✅ UI bypass / manual API calls
Resolution: rules enforced at UI + server + DB/RLS (never trust frontend)
15) Enforcement Strategy (Triple Lock)
To prevent glitches, every critical rule is enforced in:

UI (button states + messages)
Server actions/API (authoritative validation)
DB constraints/RLS/RPC (hard guarantees)
16) Recommended Tech Stack
Next.js (frontend)
Supabase (Auth + Postgres + RLS + RPC)
Vercel (deployment)
17) Resume-ready Description (Final)
Built a campus-only hackathon discovery and team formation platform for BITS Pilani Dubai Campus, enabling students and admins to crowd-source hackathon listings, form teams via leader-approved join requests, manage team membership (leave/kick/dissolve), and securely share phone numbers only after approval. Implemented timezone-safe deadlines (Asia/Dubai), database-enforced uniqueness, transaction-safe approvals, domain-restricted authentication, and safeguards against cascading deletes and spam.