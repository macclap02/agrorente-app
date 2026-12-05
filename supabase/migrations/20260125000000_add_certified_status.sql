-- Add is_certified column to organizations table
ALTER TABLE public.organizations 
ADD COLUMN IF NOT EXISTS is_certified BOOLEAN DEFAULT false;

-- Update existing "verified" organizations to also be "certified" if they have premium?
-- Or just leave as false for now.
-- For the sake of demonstration, let's mark premium organizations as certified if they were already verified.
-- UPDATE public.organizations SET is_certified = true WHERE is_verified = true AND is_premium = true;
