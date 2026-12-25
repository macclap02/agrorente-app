import type { MarketOutlet, MarketSignal } from '../services/marketIntelligenceService';
import type { SimResult } from '../types/simulator';
import type { SelectedCropsAgroecologyReport } from '../services/agroecologyService';
import type { CoproductOption } from '../services/coproductsService';

export type ExploitationMode = 'mono' | 'multi_custom' | 'multi_recommended';

export type PrimaryObjective =
  | 'fast_cash'      // Trésorerie rapide (< 6 mois)
  | 'stable_income'  // Revenu stable toute l'année
  | 'long_term'      // Patrimoine / verger long terme
  | 'export'         // Export & haute valeur ajoutée
  | 'integrated';    // Ferme intégrée (végétal + élevage / pisciculture)

export type RevenueHorizon = 'under_6m' | '6_to_18m' | 'over_2y';
export type RiskTolerance = 'prudent' | 'balanced' | 'offensive';
export type LaborCapacity = 'family' | 'small_team' | 'permanent_team';
export type WaterAccessType = 'none' | 'rain' | 'well' | 'borehole' | 'river';

export interface OrientationAnswers {
  mode: ExploitationMode;
  country: string;
  totalAreaHa: number;
  budgetFcfa: number;
  waterSource: WaterAccessType;
  objective: PrimaryObjective;
  horizon: RevenueHorizon;
  outlet: MarketOutlet;
  riskTolerance: RiskTolerance;
  labor: LaborCapacity;
  includeLivestockOrFish: boolean;
  heterogeneousLand: boolean;
}

export interface ParcelCompartment {
  id: string;
  label: string;
  kind: 'crop' | 'livestock' | 'pisciculture';
  areaHa: number;            // Emprise foncière réelle (ha)
  cropId: string;
  waterAccess: WaterAccessType;
  startMonth: number;        // 1..12
  headCount?: number;        // Pour élevage (têtes / sujets)
  volumeM3?: number;         // Pour pisciculture (m³)
  successionCropId?: string; // 2e cycle annuel (rotation sur lots courts)
  intercropId?: string;      // Culture intercalaire années 1–3 sous pérenne
}

export interface RecommendedPortfolio {
  id: 'cash_safety' | 'balanced' | 'high_value_export';
  title: string;
  badge: string;
  tagline: string;
  compartments: ParcelCompartment[];
  estimatedCapexFcfa: number;
  estimatedAnnualRevenueFcfa: number;
  estimatedAnnualProfitFcfa: number;
  estimatedRoiPercent: number;
  firstRevenueMonths: number;
  marketReasons: string[];
  synergyHighlights: string[];
  signalsUsed: Record<string, MarketSignal>;
  isLiveMarketData: boolean;
  marketUpdatedAt: string;
}

export interface CompartmentAuditResult {
  compartment: ParcelCompartment;
  cropName: string;
  simResult: SimResult;
  signal: MarketSignal;
  rotationRevenueBonusFcfa: number;
  intercropRevenueBonusFcfa: number;
  effectiveAnnualRevenueFcfa: number;
  effectiveAnnualProfitFcfa: number;
  effectiveCapexFcfa: number;
  revenueSharePercent: number;
}

export interface GanttBar {
  compartmentId: string;
  label: string;
  cropName: string;
  kind: ParcelCompartment['kind'];
  startMonth: number;      // 1..12
  durationMonths: number;  // 1..12
  harvestMonths: number[]; // 1..12
  isRotation?: boolean;
  isIntercrop?: boolean;
}

export interface MonthlyCashflowPoint {
  month: number; // 1..12
  label: string;
  inflows: number;
  outflows: number;
  net: number;
  cumulative: number;
}

export interface ConsolidatedAuditResult {
  country: string;
  totalAreaHa: number;
  compartments: CompartmentAuditResult[];
  rawCapexFcfa: number;
  sharedInfrastructureSavingsFcfa: number;
  sharedInfrastructureItems: string[];
  consolidatedCapexFcfa: number;
  synergyOpexSavingsFcfa: number;
  synergyNotes: string[];
  consolidatedAnnualRevenueFcfa: number;
  consolidatedAnnualOpexFcfa: number;
  consolidatedAnnualProfitFcfa: number;
  consolidatedRoiPercent: number;
  maxSingleCropDependencyPercent: number;
  concentrationWarning?: string;
  gantt: GanttBar[];
  monthlyCashflow: MonthlyCashflowPoint[];
  isLiveMarketData: boolean;
  marketUpdatedAt: string;
  agroecologyReport?: SelectedCropsAgroecologyReport;
  distillationOpportunities?: Array<{
    cropId: string;
    cropName: string;
    option: CoproductOption;
  }>;
}
