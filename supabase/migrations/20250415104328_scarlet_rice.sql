-- Drop existing tables in the correct order to avoid dependency issues
DROP TABLE IF EXISTS reviews;
DROP TABLE IF EXISTS organization_specializations;
DROP TABLE IF EXISTS organizations;
DROP TABLE IF EXISTS specializations;
DROP TABLE IF EXISTS organization_types;

-- Create organization_types table
CREATE TABLE organization_types (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    description text,
    created_at timestamptz DEFAULT now()
);

ALTER TABLE organization_types ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Organization types are viewable by everyone"
    ON organization_types FOR SELECT
    TO public
    USING (true);

-- Create specializations table
CREATE TABLE specializations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL UNIQUE,
    category text,
    created_at timestamptz DEFAULT now()
);

ALTER TABLE specializations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Specializations are viewable by everyone"
    ON specializations FOR SELECT
    TO public
    USING (true);

-- Create organizations table
CREATE TABLE organizations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    type_id uuid REFERENCES organization_types(id),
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

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Organizations are viewable by everyone"
    ON organizations FOR SELECT
    TO public
    USING (true);

CREATE POLICY "Organizations can be created by authenticated users"
    ON organizations FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Organizations can be updated by owners"
    ON organizations FOR UPDATE
    TO authenticated
    USING (auth.uid() = owner_id)
    WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Organizations can be deleted by owners"
    ON organizations FOR DELETE
    TO authenticated
    USING (auth.uid() = owner_id);

-- Create organization_specializations junction table
CREATE TABLE organization_specializations (
    organization_id uuid REFERENCES organizations(id) ON DELETE CASCADE,
    specialization_id uuid REFERENCES specializations(id) ON DELETE CASCADE,
    PRIMARY KEY (organization_id, specialization_id)
);

ALTER TABLE organization_specializations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Organization specializations are viewable by everyone"
    ON organization_specializations FOR SELECT
    TO public
    USING (true);

CREATE POLICY "Organization specializations can be managed by organization owners"
    ON organization_specializations FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM organizations
            WHERE organizations.id = organization_specializations.organization_id
            AND organizations.owner_id = auth.uid()
        )
    );

-- Create reviews table
CREATE TABLE reviews (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid REFERENCES organizations(id) ON DELETE CASCADE,
    user_id uuid REFERENCES auth.users(id),
    rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment text,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now(),
    UNIQUE(organization_id, user_id)
);

ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Reviews are viewable by everyone"
    ON reviews FOR SELECT
    TO public
    USING (true);

CREATE POLICY "Reviews can be created by authenticated users"
    ON reviews FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Reviews can be updated by their authors"
    ON reviews FOR UPDATE
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Reviews can be deleted by their authors"
    ON reviews FOR DELETE
    TO authenticated
    USING (auth.uid() = user_id);

-- Create trigger function to update organization rating
CREATE OR REPLACE FUNCTION update_organization_rating()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE organizations
        SET rating = (
            SELECT ROUND(AVG(rating)::numeric, 1)
            FROM reviews
            WHERE organization_id = NEW.organization_id
        ),
        reviews_count = reviews_count + 1
        WHERE id = NEW.organization_id;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE organizations
        SET rating = (
            SELECT ROUND(AVG(rating)::numeric, 1)
            FROM reviews
            WHERE organization_id = OLD.organization_id
        ),
        reviews_count = reviews_count - 1
        WHERE id = OLD.organization_id;
    ELSIF TG_OP = 'UPDATE' THEN
        UPDATE organizations
        SET rating = (
            SELECT ROUND(AVG(rating)::numeric, 1)
            FROM reviews
            WHERE organization_id = NEW.organization_id
        )
        WHERE id = NEW.organization_id;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_organization_rating
    AFTER INSERT OR UPDATE OR DELETE ON reviews
    FOR EACH ROW
    EXECUTE FUNCTION update_organization_rating();

-- Insert initial data
INSERT INTO organization_types (name, description) VALUES
    ('Coopérative', 'Groupement d''agriculteurs'),
    ('Fournisseur', 'Fournisseur d''intrants agricoles'),
    ('Acheteur', 'Acheteur et exportateur de produits agricoles'),
    ('Institution', 'Institution gouvernementale ou ONG'),
    ('Consultant', 'Expert agricole indépendant');

INSERT INTO specializations (name, category) VALUES
    ('Cacao', 'Culture'),
    ('Café', 'Culture'),
    ('Anacarde', 'Culture'),
    ('Semences', 'Intrants'),
    ('Engrais bio', 'Intrants'),
    ('Matériel agricole', 'Équipement'),
    ('Certification bio', 'Service'),
    ('Formation', 'Service'),
    ('Export', 'Service');