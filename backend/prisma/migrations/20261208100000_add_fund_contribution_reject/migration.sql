-- A pending fund contribution must be cancellable by staff.
--
-- Rejecting keeps the row for audit instead of deleting it, so there is a record
-- of who cancelled which request and when. The fund only sums APPROVED rows, so
-- a REJECTED row contributes nothing.
ALTER TABLE "fund_contributions"
  ADD COLUMN IF NOT EXISTS "rejectedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "rejectedById" TEXT;
