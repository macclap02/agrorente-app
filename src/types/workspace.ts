export type ParcelMaturityStatus = 'thinking' | 'validated' | 'preparing' | 'active';

export type LegalStatusType =
  | 'titre_foncier'
  | 'permis_habiter'
  | 'convention_vente'
  | 'bail'
  | 'coutumier'
  | 'autre';

export interface ParcelChecklist {
  titleVerified: boolean;
  waterSecured: boolean;
  soilAnalyzed: boolean;
  budgetReady: boolean;
  operatorIdentified: boolean;
}

export interface PatrimonialParcelDetails {
  legalStatus: LegalStatusType;
  legalReference: string;      // N° Titre foncier / convention
  acquisitionDate: string;     // YYYY-MM-DD
  acquisitionCostFcfa: number; // Prix d'achat ou loyer annuel
  isRental: boolean;
  caretakerName: string;       // Gérant / métayer / gardien
  caretakerPhone: string;
  notaryName: string;          // Étude notariale dépositaire
  notaryCity: string;
  notaryPhone: string;
  notaryFileRef: string;
  originalsLocation: string;   // Où sont conservés les originaux papier
  confidentialNotes: string;
}

export interface LandParcel {
  id: string;
  userId: string;
  name: string;
  country: string;
  region: string;
  areaHa: number;
  soilType: string;
  soilPh?: number;
  topography: 'plateau' | 'bas_fond' | 'pente' | 'mixte';
  waterAccess: 'none' | 'rain' | 'well' | 'borehole' | 'river';
  gpsCoordinates: string;
  features: string[]; // 'water', 'fenced', 'road', 'electricity', 'storage'
  ownerPresence: 'resident' | 'occasional' | 'absent';
  photoDataUrl?: string;
  notes: string;
  status: ParcelMaturityStatus;
  checklist: ParcelChecklist;
  patrimonial?: PatrimonialParcelDetails;
  createdAt: string;
  updatedAt: string;
}

export interface SavedProjection {
  id: string;
  userId: string;
  parcelId?: string;
  title: string;
  mode: 'mono' | 'multi';
  country: string;
  areaHa: number;
  summaryCrops: string[];
  investmentFcfa: number;
  annualRevenueFcfa: number;
  annualProfitFcfa: number;
  roiPercent: number;
  firstRevenueMonths: number;
  diversificationScore: number; // 0..100
  isPinned: boolean;
  createdAt: string;
  notes?: string;
}

export interface TransmissionAccessLog {
  id: string;
  accessedAt: string;
  notaryOffice: string;
  requesterName: string;
  status: 'granted' | 'denied';
}

export interface PatrimonialVaultConfig {
  userId: string;
  ownerEmail: string;
  ownerName: string;
  pinHash?: string;
  pinSalt?: string;
  recoveryCodeHash?: string;
  recoveryCodeSalt?: string;
  recoveryGeneratedAt?: string;
  accessLogs: TransmissionAccessLog[];
  updatedAt: string;
}
