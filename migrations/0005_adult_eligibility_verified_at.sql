-- Set adult eligibility only after a trusted age-verification integration succeeds.
-- This field is server-owned and is never accepted from a browser request.
ALTER TABLE user ADD COLUMN adultEligibilityVerifiedAt TEXT;
