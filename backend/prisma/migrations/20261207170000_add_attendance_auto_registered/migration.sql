-- Track which attendance rows were created by automatic weekly registration.
--
-- A balance can turn negative after the automation sign a player up: a
-- settlement that runs between two polls deducts the previous week's cost. The
-- automation must then withdraw that spot again, but only when it was the one
-- that created it. Without this flag it cannot tell an automatic sign-up from a
-- deliberate one, so it would either leave an unpayable player registered or
-- kick out someone who registered themselves.
ALTER TABLE "tournament_player_attendances"
  ADD COLUMN IF NOT EXISTS "autoRegistered" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS "tournament_player_attendances_auto_registered_idx"
  ON "tournament_player_attendances" ("tournamentId", "playerId")
  WHERE "autoRegistered" = true;
