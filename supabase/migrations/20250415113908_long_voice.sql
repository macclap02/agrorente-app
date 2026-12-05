/*
  # Add Organizations and Relations

  1. Changes
    - Create organizations table if not exists
    - Add RLS policies for organizations
    - Add foreign key constraint if not exists using DO block
  
  2. Security
    - Enable RLS on organizations table
    - Add policies for public viewing and authenticated user management
*/

-- Create organizations table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  type_id uuid REFERENCES organization_types(id) ON DELETE SET NULL,
  owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS on organizations table
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;

-- Create policies for organizations table
DO $$
BEGIN
  -- Create policy for public viewing if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'organizations' 
    AND policyname = 'Anyone can read organizations'
  ) THEN
    CREATE POLICY "Anyone can read organizations"
      ON public.organizations
      FOR SELECT
      TO public
      USING (true);
  END IF;

  -- Create policy for authenticated users if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'organizations' 
    AND policyname = 'Owners can manage their organizations'
  ) THEN
    CREATE POLICY "Owners can manage their organizations"
      ON public.organizations
      FOR ALL
      TO authenticated
      USING (owner_id = auth.uid());
  END IF;
END
$$;