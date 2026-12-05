/**
 * Service de gestion et de simulation de la Chaîne du Froid (Ardmac / Purever)
 * Permet de calculer le surcroît de rentabilité lié aux chambres froides modulaires "Plug & Play".
 */

export interface ColdChainConfig {
  costFcfa: number; // Coût clé en main (~7 100 000 FCFA)
  costEuros: number; // ~10 800 €
  partnerName: string;
}

export const ARDMAC_PUREVER_CONFIG: ColdChainConfig = {
  costFcfa: 7100000,
  costEuros: 10825,
  partnerName: 'Ardmac / Purever (Chambre Froide Modulaire Plug & Play)'
};

// Liste des productions éligibles à la conservation/découpe sous-froid
export const COLD_CHAIN_ELIGIBLE_SPECIES = [
  'poulet_chair',
  'poulet',
  'pintade',
  'dinde',
  'canard',
  'porc',
  'boeuf',
  'mouton',
  'chevre',
  'poisson'
];

export const COLD_CHAIN_ELIGIBLE_CROPS = [
  'ananas',
  'mangue',
  'papaye',
  'avocat',
  'agrumes',
  'tomate',
  'piment',
  'fraise',
  'mushrooms'
];

export interface PoultryCutYield {
  filetsPercent: number;    // ~30%
  cuissesPercent: number;   // ~35%
  ailesPercent: number;     // ~15%
  paruresPercent: number;  // ~20%
}

export const DEFAULT_POULTRY_YIELD: PoultryCutYield = {
  filetsPercent: 30,
  cuissesPercent: 35,
  ailesPercent: 15,
  paruresPercent: 20
};

export interface ColdChainImpactResult {
  isEligible: boolean;
  hasColdChain: boolean;
  requiresCredit: boolean;
  creditAmountNeeded: number;
  
  // Rendement financier
  standardUnitRevenueFcfa: number; // 2400 FCFA par poulet (standard)
  nobleCutsUnitRevenueFcfa: number; // >3000 FCFA par poulet (morceaux nobles)
  revenueGainPercent: number;      // Gain en % sur les ventes
  
  // Pertes réduites (pour cultures)
  lossReductionPercent?: number;
  
  // Message explicatif
  explanationNote: string;
}

/**
 * Verifie si une culture ou un elevage est eligible a l'option Froid
 */
export function isEligibleForColdChain(id: string): boolean {
  const cleanId = id.toLowerCase();
  return (
    COLD_CHAIN_ELIGIBLE_SPECIES.some(s => cleanId.includes(s)) ||
    COLD_CHAIN_ELIGIBLE_CROPS.some(c => cleanId.includes(c))
  );
}

/**
 * Calcule l'impact financier de l'intégration de la chambre froide Ardmac/Purever
 */
export function calculateColdChainImpact(
  itemId: string,
  userBudgetFcfa: number,
  useColdChain: boolean
): ColdChainImpactResult {
  const eligible = isEligibleForColdChain(itemId);
  const coldChainCost = ARDMAC_PUREVER_CONFIG.costFcfa;
  
  const requiresCredit = useColdChain && userBudgetFcfa < coldChainCost;
  const creditAmountNeeded = requiresCredit ? coldChainCost - userBudgetFcfa : 0;
  
  // Valeurs par défaut pour le poulet / volaille
  const standardUnitRevenue = 2400; // FCFA / unité entière
  const nobleCutsUnitRevenue = 3100; // FCFA / unité découpée en morceaux nobles (30% filet, 35% cuisse...)
  const revenueGainPercent = useColdChain ? Math.round(((nobleCutsUnitRevenue - standardUnitRevenue) / standardUnitRevenue) * 100) : 0;
  
  let explanationNote = '';
  if (!useColdChain) {
    explanationNote = 'Vente en carcasse entière ou vrac. Risque d\'urgence à la braderie si non vendu immédiatement.';
  } else if (requiresCredit) {
    explanationNote = `Option Chambre Froide activée (Financement recommandé : Crédit de ${creditAmountNeeded.toLocaleString('fr-FR')} FCFA). Permet la vente de morceaux nobles (Filets, Cuisses) à forte valeur ajoutée.`;
  } else {
    explanationNote = 'Option Chambre Froide financée sur fonds propres. Valorisation optimale des morceaux nobles et zéro braderie.';
  }

  return {
    isEligible: eligible,
    hasColdChain: useColdChain,
    requiresCredit,
    creditAmountNeeded,
    standardUnitRevenueFcfa: standardUnitRevenue,
    nobleCutsUnitRevenueFcfa: useColdChain ? nobleCutsUnitRevenue : standardUnitRevenue,
    revenueGainPercent,
    lossReductionPercent: 15, // réduction des pertes post-récolte pour les fruits/légumes
    explanationNote
  };
}

export interface PureverColdRoomModule {
  series: 'OPTIMA' | 'MATRIX';
  modelCode: string;
  name: string;
  volumeM3: number;
  capacityTonnes: string;
  recommendedAreaHa: string;
  dimensions: string;
  doorType: string;
  powerSupply: string;
  priceEstimateFcfa: number;
  description: string;
}

export const PUREVER_MODULES_CATALOG: PureverColdRoomModule[] = [
  {
    series: 'OPTIMA',
    modelCode: 'OPTIMA-10',
    name: 'Purever OPTIMA 10 (Modulaire Standard)',
    volumeM3: 9.5,
    capacityTonnes: '1.5 à 2.5 tonnes',
    recommendedAreaHa: '0.5 à 2 ha maraîchage',
    dimensions: '2.00m x 2.00m x 2.40m',
    doorType: 'Porte pivotante isotherme 800x1900 mm',
    powerSupply: '230V Monophasé ou Groupe Électrogène 5 kVA',
    priceEstimateFcfa: 5200000,
    description: 'Chambre froide modulaire compacte à emboîtement cam-lock. Idéale pour conservation tampon de tomates, poivrons, légumes feuilles.'
  },
  {
    series: 'OPTIMA',
    modelCode: 'OPTIMA-20',
    name: 'Purever OPTIMA 20 (Modulaire Polyvalent)',
    volumeM3: 20,
    capacityTonnes: '4 à 6 tonnes',
    recommendedAreaHa: '2 à 4 ha maraîchage / fruits',
    dimensions: '3.20m x 2.60m x 2.40m',
    doorType: 'Porte pivotante isotherme renforcée',
    powerSupply: '400V Triphasé ou Groupe Électrogène 8-10 kVA',
    priceEstimateFcfa: 7100000,
    description: 'Volume optimisé pour exploitations maraîchères structurées. Isolation PIR 80mm haute densité et groupe froid tropicalisé +43°C.'
  },
  {
    series: 'OPTIMA',
    modelCode: 'OPTIMA-30',
    name: 'Purever OPTIMA 30 (Grande Capacité Commerciale)',
    volumeM3: 31,
    capacityTonnes: '7 à 10 tonnes',
    recommendedAreaHa: '4 à 7 ha maraîchage / verger',
    dimensions: '4.40m x 2.90m x 2.45m',
    doorType: 'Porte semi-coulissante isotherme',
    powerSupply: '400V Triphasé ou Groupe Électrogène 12 kVA',
    priceEstimateFcfa: 9400000,
    description: 'Solution haute capacité pour maraîchers intensifs et producteurs d’ananas/mangues. Conçue pour résister aux fortes chaleurs sahéliennes.'
  },
  {
    series: 'MATRIX',
    modelCode: 'MATRIX-40',
    name: 'Purever MATRIX 40 (Industriel Palette)',
    volumeM3: 45,
    capacityTonnes: '12 à 16 tonnes',
    recommendedAreaHa: '6 à 12 ha ou coopératives',
    dimensions: '5.20m x 3.60m x 2.80m (Hauteur passage palette)',
    doorType: 'Porte coulissante industrielle grande largeur (passage transpalette)',
    powerSupply: '400V Triphasé industriel ou Groupe 15-20 kVA',
    priceEstimateFcfa: 13500000,
    description: 'Gamme industrielle à portées renforcées. Permet le stockage direct sur palettes Europe ou bacs gerbables pour coopératives.'
  },
  {
    series: 'MATRIX',
    modelCode: 'MATRIX-80',
    name: 'Purever MATRIX 80+ (Hub Frigorifique Export)',
    volumeM3: 85,
    capacityTonnes: '20 à 30 tonnes',
    recommendedAreaHa: '12 ha et plus / Pôle de collecte',
    dimensions: '8.00m x 4.20m x 3.00m',
    doorType: 'Double porte coulissante motorisée / quai de chargement',
    powerSupply: '400V Triphasé industriel ou Groupe 25+ kVA',
    priceEstimateFcfa: 21000000,
    description: 'Entrepôt frigorifique modulaire pour groupements d\'exportateurs et grands domaines de mangues/ananas. Froid positif continu certifié.'
  }
];

export interface ColdRoomSizingResult {
  totalYieldTonnes: number;
  harvestWeeks: number;
  dailyInflowKg: number;
  moduleRec: {
    series: 'OPTIMA' | 'MATRIX';
    modelCode: string;
    name: string;
    volumeM3: number;
    capacity: string;
    desc: string;
    powerSupply: string;
    priceFcfa: number;
  };
}

/**
 * Calcule automatiquement la taille de chambre froide adaptée selon le rendement et flux de récolte.
 * Préconise la gamme Purever OPTIMA (modulaire commercial) ou Purever MATRIX (industriel).
 */
export function calculateColdRoomSizing(
  areaHa: number, 
  cropId: string, 
  cropYieldConfig?: { min?: number; max?: number; unit: string },
  cropName?: string
): ColdRoomSizingResult | null {
  if (!areaHa || !cropId) return null;

  let yieldPerHa = 0;
  if (cropYieldConfig?.min && cropYieldConfig?.max) {
    yieldPerHa = (cropYieldConfig.min + cropYieldConfig.max) / 2;
    if (cropYieldConfig.unit.includes('tonne')) {
      yieldPerHa *= 1000; // Convertir en kg
    }
  } else {
    yieldPerHa = 15000; // Fallback moyen: 15 t/ha
  }

  const totalYieldKg = yieldPerHa * areaHa;
  const totalYieldTonnes = totalYieldKg / 1000;
  
  // Étalement de la récolte
  const nameToLower = cropName ? cropName.toLowerCase() : cropId.toLowerCase();
  const harvestWeeks = (nameToLower.includes('tomate') || nameToLower.includes('mara')) ? 4 : 2;
  const dailyInflowKg = totalYieldKg / (harvestWeeks * 7);

  // Sélection du module Purever OPTIMA ou MATRIX adéquat
  let selectedModule: PureverColdRoomModule;

  if (dailyInflowKg > 3000) {
    selectedModule = PUREVER_MODULES_CATALOG[4]; // MATRIX-80
  } else if (dailyInflowKg > 1500) {
    selectedModule = PUREVER_MODULES_CATALOG[3]; // MATRIX-40
  } else if (dailyInflowKg > 700) {
    selectedModule = PUREVER_MODULES_CATALOG[2]; // OPTIMA-30
  } else if (dailyInflowKg > 250) {
    selectedModule = PUREVER_MODULES_CATALOG[1]; // OPTIMA-20
  } else {
    selectedModule = PUREVER_MODULES_CATALOG[0]; // OPTIMA-10
  }

  return {
    totalYieldTonnes,
    harvestWeeks,
    dailyInflowKg,
    moduleRec: {
      series: selectedModule.series,
      modelCode: selectedModule.modelCode,
      name: selectedModule.name,
      volumeM3: selectedModule.volumeM3,
      capacity: selectedModule.capacityTonnes,
      desc: selectedModule.description,
      powerSupply: selectedModule.powerSupply,
      priceFcfa: selectedModule.priceEstimateFcfa
    }
  };
}
