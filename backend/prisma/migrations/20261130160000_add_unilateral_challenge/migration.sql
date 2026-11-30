-- "Ne cau thu" (dodge a player): a challenge that skips the target's consent.
--
-- A unilateral challenge is created already ACCEPTED, so the team split always
-- separates the pair. The requester pays a fixed 10.000 fee at settlement; the
-- target has no money change and must never be told about the challenge.
ALTER TABLE "tournament_challenges"
  ADD COLUMN IF NOT EXISTS "isUnilateral" BOOLEAN NOT NULL DEFAULT false;

-- Lookups for the unilateral fee at settlement and for hiding the challenge
-- from its target.
CREATE INDEX IF NOT EXISTS "tournament_challenges_unilateral_idx"
  ON "tournament_challenges" ("tournamentId", "isUnilateral", "status")
  WHERE "isUnilateral" = true;
