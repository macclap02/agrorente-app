export interface Culture {
  id: string;
  name: string;
  category: 'conventional' | 'alternative';
  description: string;
  growing_conditions: string;
  yield_per_ha: number;
  market_price_per_kg: number;
  cost_per_ha: number;
  harvest_period: string;
  image_url?: string;
}

export interface LandProfile {
  id: string;
  user_id: string;
  name: string;
  size: number;
  country: string;
  region: string;
  features: string[];
  relief: 'flat' | 'slope' | 'hilly';
  latitude?: number;
  longitude?: number;
  created_at?: string;
}

export interface SimulationResult {
  id?: string;
  user_id?: string;
  country: string;
  crop_id: string;
  area_ha: number;
  expected_yield: number;
  market_price: number;
  revenue: number;
  total_cost: number;
  net_profit: number;
  source: string;
  created_at?: string;
}

export interface Opportunity {
  id: string;
  title: string;
  provider: string; // e.g., "Conseil Café-Cacao"
  type: 'GRANT' | 'LOAN' | 'TRAINING' | 'SUBSIDY';
  amount_range?: string; // e.g. "500k - 2M FCFA"
  description: string;
  criteria: {
    country?: string[];
    crop?: string[];
    min_size_ha?: number;
    user_status?: string[]; // e.g., ['cooperative', 'individual']
  };
  link?: string;
  deadline?: string;
  created_at?: string;
}

export interface Provider {
  id: string;
  name: string;
  category: 'input_supplier' | 'financial_institution' | 'cooperative' | 'offtaker' | 'mechanization' | 'training';
  country: string;
  region?: string;
  city?: string;
  coordinates?: { lat: number; lng: number };
  phone?: string;
  email?: string;
  website?: string;
  verified: boolean;
  source: 'user_registered' | 'official_import' | 'osm';
  details?: Record<string, any>;
}

export type VerificationStatus = 'pending' | 'verified' | 'rejected';

export interface UserVerification {
  id: string;
  user_id: string;
  organization_id?: string;
  position_title: string;
  id_document_url: string;
  selfie_url: string;
  business_doc_url: string;
  is_investor: boolean;
  status: VerificationStatus;
  rejection_reason?: string;
  created_at: string;
  updated_at: string;
}
