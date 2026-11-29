-- A player name used to be unique across the whole table, so a sponsored friend
-- was rejected with HTTP 400 whenever the typed name matched any existing player
-- (a common case for common Vietnamese names, and for the user's own second
-- friend). Names now only need to be unique inside the main roster (players
-- without an owner) and inside a single owner's friend list.
DROP INDEX IF EXISTS "players_name_key";

CREATE UNIQUE INDEX "players_name_roster_key"
  ON "players" ("name")
  WHERE "friendOwnerId" IS NULL;

CREATE UNIQUE INDEX "players_friend_owner_name_key"
  ON "players" ("friendOwnerId", "name")
  WHERE "friendOwnerId" IS NOT NULL;
