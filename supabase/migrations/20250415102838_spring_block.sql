/*
  # Create organizations table and policies

  1. New Tables
    - `organizations` table with all necessary fields and constraints
  
  2. Security
    - Enable RLS on organizations table
    - Add policies for public viewing and authenticated user management
    - Add foreign key constraint to organization_types

  Note: This migration handles the creation of the organizations table and its policies,
  ensuring idempotent operations that won't fail if certain objects already exist.
*/

-- First, create the organizations table if it doesn't exist
CREATE TABLE IF NOT EXISTS organizations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    type_id uuid,
    description text,
    location text NOT NULL,
    country text NOT NULL,
    region text,
    contact_email text,
    contact_phone text,
    website text,
    logo_url text,
    is_premium boolean DEFAULT false,
    is_verified boolean DEFAULT false,
    rating numeric(2,1) DEFAULT 0,
    reviews_count integer DEFAULT 0,
    owner_id uuid REFERENCES auth.users(id),
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Enable RLS for organizations
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;

-- Create policies if they don't exist
DO $$
BEGIN
    -- Check and create "Organizations are viewable by everyone" policy
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'organizations' 
        AND policyname = 'Organizations are viewable by everyone'
    ) THEN
        CREATE POLICY "Organizations are viewable by everyone"
            ON organizations FOR SELECT
            TO public
            USING (true);
    END IF;

    -- Check and create "Organizations can be created by authenticated users" policy
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'organizations' 
        AND policyname = 'Organizations can be created by authenticated users'
    ) THEN
        CREATE POLICY "Organizations can be created by authenticated users"
            ON organizations FOR INSERT
            TO authenticated
            WITH CHECK (auth.uid() = owner_id);
    END IF;

    -- Check and create "Organizations can be updated by owners" policy
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'organizations' 
        AND policyname = 'Organizations can be updated by owners'
    ) THEN
        CREATE POLICY "Organizations can be updated by owners"
            ON organizations FOR UPDATE
            TO authenticated
            USING (auth.uid() = owner_id)
            WITH CHECK (auth.uid() = owner_id);
    END IF;

    -- Check and create "Organizations can be deleted by owners" policy
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'organizations' 
        AND policyname = 'Organizations can be deleted by owners'
    ) THEN
        CREATE POLICY "Organizations can be deleted by owners"
            ON organizations FOR DELETE
            TO authenticated
            USING (auth.uid() = owner_id);
    END IF;
END$$;

-- Add foreign key constraint if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'organizations_type_id_fkey'
    ) THEN
        ALTER TABLE organizations 
            ADD CONSTRAINT organizations_type_id_fkey 
            FOREIGN KEY (type_id) 
            REFERENCES organization_types(id);
    END IF;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END$$;