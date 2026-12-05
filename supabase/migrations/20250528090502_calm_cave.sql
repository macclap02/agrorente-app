/*
  # Create FAOSTAT cache table

  1. New Tables
    - `faostat_cache`
      - `id` (uuid, primary key)
      - `country` (text)
      - `crop` (text)
      - `year` (integer)
      - `value` (numeric)
      - `unit` (text)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on `faostat_cache` table
    - Add policy for public read access
    - Add policy for authenticated users to insert data
*/

CREATE TABLE IF NOT EXISTS faostat_cache (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  country text NOT NULL,
  crop text NOT NULL,
  year integer NOT NULL,
  value numeric NOT NULL,
  unit text NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(country, crop, year)
);

ALTER TABLE faostat_cache ENABLE ROW LEVEL SECURITY;

CREATE POLICY "FAOSTAT cache is readable by everyone"
  ON faostat_cache
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Authenticated users can insert FAOSTAT cache"
  ON faostat_cache
  FOR INSERT
  TO authenticated
  WITH CHECK (true);