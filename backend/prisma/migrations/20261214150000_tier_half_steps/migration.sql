-- Tiers gain half steps: 1, 1.5, 2, 2.5 ... 6.5.
--
-- The value must be fractional for the balancing maths, so the column becomes a
-- float. Existing whole tiers keep their value (1 stays 1), so no data rewrite
-- is needed and every current roster remains valid.
ALTER TABLE "players"
  ALTER COLUMN "tier" SET DATA TYPE DOUBLE PRECISION
  USING "tier"::double precision;

ALTER TABLE "players"
  ALTER COLUMN "tier" SET DEFAULT 1;
