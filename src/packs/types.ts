/**
 * Contrat déclaratif "Country Strategy Pack" — AgroRente Core
 * Permet d'adapter l'application à chaque initiative gouvernementale nationale
 * (ex. AgriConnect Bénin, ZAAP/MIFA Togo, PNIA Côte d'Ivoire, PSE/DER Sénégal)
 * sans JAMAIS dupliquer le cœur applicatif.
 */

import type { Opportunity } from '../types/database';
import type { Organization } from '../types/directory';

export type CountryPackId =
  | 'benin_agriconnect'
  | 'togo_zaap_mifa'
  | 'ci_pnia'
  | 'senegal_pse_der';

export interface PriorityCropPolicy {
  cropId: string;
  rank: number; // 1 = priorité maximale
  badgeLabel: string; // ex. "Prioritaire AgriConnect 2033"
  nationalTarget?: string; // ex. "4,5 M tonnes d'ici 2033"
  subsidyHighlight: string;
  marketRuleNote: string;
  requiresLocalProcessing?: boolean; // ex. interdiction export brut cajou/soja Bénin
  igpLabel?: string; // ex. "IGP Ananas Pain de Sucre du Plateau d'Allada"
  certifiedSeedLabel: string; // ex. "Semences certifiées INRAB / Vitroplants GDIZ"
  certifiedSeedYieldMultiplier: number; // ex. 1.45 (+45% de rendement vs semences tout-venant)
  certifiedSeedCostBonusRatio: number; // ex. 0.14 (+14% sur le coût initial)
  keyPoleCodes: string[]; // ex. ['PDA-4', 'PDA-5']
}

export interface TerritorialPole {
  code: string; // ex. 'PDA-7'
  agencyName: string; // ex. 'ATDA Pôle 7'
  name: string;
  hqCity: string;
  departments: string[];
  priorityCropIds: string[];
  bbox: {
    minLat: number;
    maxLat: number;
    minLon: number;
    maxLon: number;
  };
  supportFocus: string;
}

export interface PublicFinancingWindow {
  id: string;
  institution: string; // ex. 'FNDA'
  windowCode: string; // ex. 'Guichet 3'
  name: string;
  mechanism: 'SUBSIDY' | 'NON_FINANCIAL' | 'BONIFIED_LOAN_GUARANTEE' | 'REFINANCING';
  subsidizedInterestRate: number; // ex. 0.02 (2 % / an)
  standardMarketRate: number; // ex. 0.12 (12 % / an)
  guaranteeCoverageRatio: number; // ex. 0.50 (50 % du prêt garanti)
  subsidyGrantRatio?: number; // ex. 0.30 à 0.50 sur équipements/plants éligibles
  recommendedOwnContributionRatio: number; // ex. 0.15 à 0.20
  loanTermYears: number;
  partnerFinancialInstitutions: string[];
  eligibilityChecklist: string[];
  officialUrl?: string;
}

export interface CountryRegulatoryRule {
  id: string;
  title: string;
  scopeCrops: string[]; // ['all'] ou IDs de cultures
  severity: 'mandatory' | 'incentive' | 'warning';
  summary: string;
  actionableAdvice: string;
}

export interface LocalPaymentRail {
  providerId: 'fedapay' | 'kkiapay' | 'cinetpay' | 'flutterwave';
  providerName: string;
  recommended: boolean;
  mobileNetworks: string[]; // ex. ['MTN MoMo', 'Moov Money', 'Celtiis Cash']
  supportsSplitEscrow: boolean;
}

export interface SovereignIdentifiersSpec {
  citizenIdCode: string; // ex. 'NPI'
  citizenIdLabel: string; // ex. 'Numéro Personnel d’Identification (ANIP)'
  taxIdCode: string; // ex. 'IFU'
  taxIdLabel: string; // ex. 'Identifiant Fiscal Unique (obligatoire FNDA)'
  landRegistryCode: string; // ex. 'CEC / e-Foncier'
  landRegistryLabel: string; // ex. 'Cadastre National ANDF / e-Foncier Bénin'
  interopPlatform: string; // ex. 'X-Road Bénin / AgriDigit'
}

export interface CountryStrategyPack {
  id: CountryPackId;
  countryCode: string; // ISO-2 ex. 'BJ'
  countryName: string; // ex. 'Bénin'
  flagEmoji: string;
  programName: string; // ex. 'Pacte Global AgriConnect Bénin'
  programShortBadge: string; // ex. 'AgriConnect Bénin 2033'
  programTagline: string;
  horizonYear: number;
  visionReference: string;
  accentColor: 'emerald' | 'amber' | 'blue' | 'teal';
  keyInstitutionalPartners: string[];
  defaultOfftakers: string[];
  priorityCrops: PriorityCropPolicy[];
  territorialPoles: TerritorialPole[];
  financingWindows: PublicFinancingWindow[];
  primaryLoanWindowId: string; // Guichet utilisé par défaut pour la comparaison financière
  regulatoryRules: CountryRegulatoryRule[];
  paymentRails: LocalPaymentRail[];
  sovereignIdentifiers: SovereignIdentifiersSpec;
  localLanguages: string[];
  institutionalDirectory: Partial<Organization>[];
  opportunities: Opportunity[];
}
