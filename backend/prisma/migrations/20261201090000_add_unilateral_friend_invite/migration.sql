-- "Don phuong ru ban" (one-sided friend invite): the requester forces a friend
-- pair without the target's consent, pays a fixed 20.000 fee at settlement, and
-- the target is never charged and must never learn about the invite.
--
-- A unilateral invite is created already ACCEPTED so the team split always puts
-- the pair on the same team.
ALTER TABLE "tournament_friend_invites"
  ADD COLUMN IF NOT EXISTS "isUnilateral" BOOLEAN NOT NULL DEFAULT false;

-- Settlement and the visibility filter both look rows up by this flag.
CREATE INDEX IF NOT EXISTS "tournament_friend_invites_unilateral_idx"
  ON "tournament_friend_invites" ("tournamentId", "isUnilateral", "status")
  WHERE "isUnilateral" = true;
