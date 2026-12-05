export interface Organization {
  id: string;
  name: string;
  type_id: string;
  type?: OrganizationType;
  description?: string;
  location: string;
  country: string;
  region?: string;
  contact_email?: string;
  contact_phone?: string;
  whatsapp_number?: string;
  website?: string;
  logo_url?: string;
  local_landmarks?: string;
  registration_number?: string;
  official_accreditation?: string;
  verification_status: 'pending' | 'verified' | 'rejected' | 'none';
  verification_date?: string;
  is_premium: boolean;
  is_verified: boolean;
  is_certified: boolean;
  rating: number;
  reviews_count: number;
  owner_id: string;
  latitude?: number;
  longitude?: number;
  image_url?: string;
  created_at: string;
  updated_at: string;
  specializations?: OrganizationSpecialization[];
  reviews?: Review[];
  distance?: number; // Calculée côté client
}

export interface OrganizationType {
  id: string;
  name: string;
  description?: string;
  created_at: string;
}

export interface Specialization {
  id: string;
  name: string;
  category?: string;
  created_at: string;
}

export interface OrganizationSpecialization {
  organization_id: string;
  specialization_id: string;
  specialization?: Specialization;
}

export interface Review {
  id: string;
  organization_id: string;
  user_id: string;
  rating: number;
  comment?: string;
  created_at: string;
  updated_at: string;
}