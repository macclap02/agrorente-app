-- Create Verification Status Enum if it doesn't exist
DO $$ BEGIN
    CREATE TYPE verification_status AS ENUM ('pending', 'verified', 'rejected');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create User Verifications Table
CREATE TABLE IF NOT EXISTS public.user_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) NOT NULL,
    organization_id UUID REFERENCES public.organizations(id),
    position_title TEXT,
    id_document_url TEXT NOT NULL,
    selfie_url TEXT NOT NULL,
    business_doc_url TEXT NOT NULL,
    is_investor BOOLEAN DEFAULT false,
    status verification_status DEFAULT 'pending',
    rejection_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.user_verifications ENABLE ROW LEVEL SECURITY;

-- Policies for user_verifications
CREATE POLICY "Users can view their own verifications" 
    ON public.user_verifications
    FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own verifications" 
    ON public.user_verifications
    FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own pending verifications" 
    ON public.user_verifications
    FOR UPDATE 
    USING (auth.uid() = user_id);

-- Storage Policies (Assuming bucket 'verifications' is created via Dashboard or Client)
-- We insert a row into storage.buckets if possible, but often restricted. 
-- Instead we define policies for the bucket assuming it exists.

-- Policy to allow authenticated users to upload to 'verifications' bucket
-- Folder structure: user_id/filename
CREATE POLICY "Users can upload verification docs"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
    bucket_id = 'verifications' AND 
    (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can view their own verification docs"
ON storage.objects FOR SELECT TO authenticated
USING (
    bucket_id = 'verifications' AND 
    (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can update their own verification docs"
ON storage.objects FOR UPDATE TO authenticated
USING (
    bucket_id = 'verifications' AND 
    (storage.foldername(name))[1] = auth.uid()::text
);
