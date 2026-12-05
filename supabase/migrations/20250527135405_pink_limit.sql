/*
  # Add FAOSTAT Data Table

  1. New Tables
    - `faostat_data`
      - `id` (uuid, primary key)
      - `country` (text)
      - `crop` (text)
      - `year` (integer)
      - `value` (numeric)
      - `unit` (text)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS
    - Add policy for public read access
    - Add policy for authenticated users to insert data
*/

CREATE TABLE IF NOT EXISTS public.faostat_data (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    country text NOT NULL,
    crop text NOT NULL,
    year integer NOT NULL,
    value numeric NOT NULL,
    unit text NOT NULL,
    created_at timestamptz DEFAULT now(),
    UNIQUE(country, crop, year)
);

-- Enable RLS
ALTER TABLE public.faostat_data ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "FAOSTAT data is readable by everyone"
    ON public.faostat_data
    FOR SELECT
    TO public
    USING (true);

CREATE POLICY "Authenticated users can insert FAOSTAT data"
    ON public.faostat_data
    FOR INSERT
    TO authenticated
    WITH CHECK (true);

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS faostat_data_lookup_idx 
    ON public.faostat_data (country, crop, year);

-- Create function to handle data updates
CREATE OR REPLACE FUNCTION upsert_faostat_data(
    p_country text,
    p_crop text,
    p_year integer,
    p_value numeric,
    p_unit text
) RETURNS uuid AS $$
DECLARE
    v_id uuid;
BEGIN
    INSERT INTO public.faostat_data (country, crop, year, value, unit)
    VALUES (p_country, p_crop, p_year, p_value, p_unit)
    ON CONFLICT (country, crop, year)
    DO UPDATE SET
        value = EXCLUDED.value,
        unit = EXCLUDED.unit
    RETURNING id INTO v_id;
    
    RETURN v_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create cache table for faster querying or temporary storage
CREATE TABLE IF NOT EXISTS public.faostat_cache (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    country text,
    crop text,
    year integer,
    value numeric,
    unit text,
    created_at timestamptz DEFAULT now(),
    UNIQUE (country, crop, year)
);
-- (…ton code existant…)

-- Create function to handle data updates
CREATE OR REPLACE FUNCTION upsert_faostat_data(
    p_country text,
    p_crop text,
    p_year integer,
    p_value numeric,
    p_unit text
) RETURNS uuid AS $$
DECLARE
    v_id uuid;
BEGIN
    INSERT INTO public.faostat_data (country, crop, year, value, unit)
    VALUES (p_country, p_crop, p_year, p_value, p_unit)
    ON CONFLICT (country, crop, year)
    DO UPDATE SET
        value = EXCLUDED.value,
        unit = EXCLUDED.unit
    RETURNING id INTO v_id;

    RETURN v_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create cache table for faster querying or temporary storage
CREATE TABLE IF NOT EXISTS public.faostat_cache (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    country text,
    crop text,
    year integer,
    value numeric,
    unit text,
    created_at timestamptz DEFAULT now(),
    UNIQUE (country, crop, year)
);
