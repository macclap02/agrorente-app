// project/src/types/simulator.ts

import type { EmploymentModel, ModelRecommendation } from '../services/employmentModelService';
import type { calculateSecondaryRevenue } from '../data/secondary_products';

export type InvestmentTier = 'low_cost' | 'standard' | 'institutional';

export interface SoilData {
    ph: number;
    texture: 'sableux' | 'argileux' | 'limoneux' | 'franco-sableux' | 'latéritique';
    organicMatter: 'faible' | 'moyen' | 'élevé';
    nitrogen: 'faible' | 'moyen' | 'bon';
    source:
        | 'ISRIC SoilGrids v2.0 (Satellite 250m)'
        | 'Estimation pédologique régionale (Hors-ligne)'
        | 'Vérifié par l’exploitant (Terrain)';
    isLiveSatellite?: boolean;
    fetchedAt?: string;
    clayPercent?: number;
    sandPercent?: number;
    siltPercent?: number;
    socGkg?: number;
    nitrogenGkg?: number;
    territorialPoleCode?: string;
    territorialPoleName?: string;
    territorialAgency?: string;
    confidence: 'high' | 'medium' | 'low';
    regionDetected: string;
    userVerified?: boolean;
    userCorrectedTexture?: SoilData['texture'];
    isPisciculture?: boolean;
    isLivestock?: boolean;
    waterSource?: string;
    irrigation?: string;
}

export interface UserContext {
    budget?: number;
    waterSource?: 'none' | 'rain' | 'well' | 'borehole' | 'river' | 'stream';
    hasColdStorage?: boolean;
    hasGreenhouse?: boolean;
}

export interface MarketData {
    pricePerKg: number;
    trend: 'hausse' | 'baisse' | 'stable';
    lastUpdated: string;
    marketName: string;
    source: string;
}

export interface SimParams {
    country: string;
    cropId: string;
    areaHectares: number;
    waterSource?: 'none' | 'rain' | 'well' | 'borehole' | 'river' | 'stream';
    gpsCoordinates?: string;
    budget?: number;
    hasColdStorage?: boolean;
    hasGreenhouse?: boolean;
    ownerPresence?: 'absent' | 'occasional' | 'resident';
    employmentModel?: EmploymentModel;
    includeSecondaryProducts?: boolean;
    investorProfile?: InvestmentTier;
    /** Mode Intensification : utilise les semences certifiées / vitroplants du Country Strategy Pack */
    useCertifiedSeeds?: boolean;
}

export interface PricingProfile {
    tier: 'free' | 'basic' | 'premium' | 'enterprise';
    price: number; // FCFA
    currencyLabel: string; // ex: "1 sac de maïs"
    features: string[];
}

export interface SimCostItem {
    category: string;
    amount: number;
    description: string;
}

export interface SimProjectionYear {
    year: number;
    revenue: number;
    cost: number;
    profit: number;
}

export interface SimRecommendations {
    recommended: string[];
    optimal: any[];
    highPotential: any[];
    discouraged: string[];
    advice: string;
    link?: string;
    riskWarning?: string;
}

export interface SimResult {
    source: 'FAOSTAT' | 'EXPERT' | 'DEFAULT';
    yieldPerHaKg: number;
    expectedYieldKg: number;
    marketPricePerKg: number;
    revenue: number;
    costPerHa: number;
    totalCost: number;
    netProfit: number;
    timeToHarvestMonths: number;
    costBreakdown: SimCostItem[];
    financialRisk: 'low' | 'medium' | 'high';
    viabilityScore?: number; // 0-100
    viabilityStatus?: 'viable' | 'conditional' | 'unviable';
    assumptions: { usedYear?: number; notes: string[] };
    projection: SimProjectionYear[];
    recommendations?: SimRecommendations;
    autoSelectedCrop?: { id: string; name: string; reason: string };
    areaHectares?: number;
    area?: number;
    secondaryRevenue?: ReturnType<typeof calculateSecondaryRevenue>;
    cropId?: string;
    country?: string;
    employmentModel?: EmploymentModel;
    employmentModelDetails?: ModelRecommendation;
    employmentFinancials?: any;
    cropVariant?: string;
    preparationPlan?: string[];
    harvestDate?: string;
    soilData?: SoilData | null;
    ownerPresence?: 'absent' | 'occasional' | 'resident';
    budget?: number;
    pricingProfile?: PricingProfile;
    v3EngineMetrics?: any;
    isLivestock?: boolean;
    isPisciculture?: boolean;
    cropName?: string;
    persona?: string;
    userProfile?: string;
}
