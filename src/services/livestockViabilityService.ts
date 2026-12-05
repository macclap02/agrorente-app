/**
 * Service d'évaluation de viabilité et rentabilité pour l'élevage.
 * Corrige les crashes `Intl.NumberFormat('FCFA')` et le parsing de fourchettes de prix.
 */

import { livestockGuides } from '../data/livestockGuides';
import { formatCurrency as safeFormatCurrency } from '../utils/currencyUtils';

export interface LivestockViabilityInput {
  livestockId: string;
  hasShelter: boolean;
  shelterQuality: 'none' | 'basic' | 'good' | 'excellent';
  availableSpace: number; // m² disponibles
  waterAccess: 'none' | 'limited' | 'regular' | 'abundant';
  waterQuality: 'poor' | 'acceptable' | 'good';
  avgTemperature: number;
  hasShade: boolean;
  budget: number; // FCFA
  technicalSkill: 'beginner' | 'intermediate' | 'expert';
  hasVetAccess: boolean;
  marketProximity: 'far' | 'medium' | 'close';
}

export interface LivestockViabilityResult {
  overallScore: number; // 0-100
  status: 'highly_viable' | 'viable' | 'conditional' | 'not_viable';
  category: 'volaille' | 'ovin' | 'bovin';

  infrastructureScore: number; // 0-25
  spaceScore: number; // 0-20
  waterScore: number; // 0-20
  climateScore: number; // 0-15
  budgetScore: number; // 0-10
  skillScore: number; // 0-10

  strengths: string[];
  weaknesses: string[];
  recommendations: string[];

  maxAnimalsRecommended: number;
  investmentRequired: number;
  monthlyOperatingCost: number;
  breakEvenMonths: number;
  riskLevel: 'low' | 'medium' | 'high';

  // Champs financiers unifiés (évite les divergences Free vs Premium)
  estimatedSalePricePerAnimal: number;
  estimatedCycleMonths: number;
  cyclesPerYear: number;
  estimatedCycleRevenue: number;
  estimatedAnnualRevenue: number;
  estimatedAnnualCost: number;
  estimatedAnnualProfit: number;
}

const SPACE_REQUIREMENTS: Record<string, number> = {
  poulet_chair: 0.5,
  pintade: 1.0,
  canard: 2.0,
  dinde: 3.0,
  mouton: 5.0,
  chevre: 4.0,
  boeuf: 50.0,
  veau_laitier: 3.0,
};

const TEMPERATURE_RANGES: Record<string, { min: number; max: number; critical: number }> = {
  poulet_chair: { min: 20, max: 28, critical: 35 },
  pintade: { min: 18, max: 30, critical: 38 },
  canard: { min: 15, max: 32, critical: 40 },
  dinde: { min: 10, max: 25, critical: 35 },
  mouton: { min: 15, max: 35, critical: 42 },
  chevre: { min: 10, max: 38, critical: 45 },
  boeuf: { min: 15, max: 32, critical: 40 },
  veau_laitier: { min: 18, max: 24, critical: 30 },
};

// Prix de vente réalistes de référence par tête (FCFA) en Afrique de l'Ouest
const FALLBACK_UNIT_PRICE: Record<string, number> = {
  poulet_chair: 4_000,
  pintade: 7_500,
  canard: 8_500,
  dinde: 20_000,
  mouton: 150_000,
  chevre: 65_000,
  boeuf: 750_000,
  veau_laitier: 520_000,
};

// Coût unitaire d'acquisition (poussin/jeune) + équipement proportionnel
const UNIT_ACQUISITION_COST: Record<string, number> = {
  poulet_chair: 1_200,
  pintade: 2_200,
  canard: 2_500,
  dinde: 5_000,
  mouton: 55_000,
  chevre: 25_000,
  boeuf: 320_000,
  veau_laitier: 180_000,
};

const CYCLE_MONTHS_MAP: Record<string, { cycleMonths: number; cyclesPerYear: number }> = {
  poulet_chair: { cycleMonths: 2, cyclesPerYear: 4 },
  pintade: { cycleMonths: 4, cyclesPerYear: 2.5 },
  canard: { cycleMonths: 4, cyclesPerYear: 2.5 },
  dinde: { cycleMonths: 6, cyclesPerYear: 1.5 },
  mouton: { cycleMonths: 9, cyclesPerYear: 1.2 },
  chevre: { cycleMonths: 8, cyclesPerYear: 1.3 },
  boeuf: { cycleMonths: 10, cyclesPerYear: 1.0 },
  veau_laitier: { cycleMonths: 5, cyclesPerYear: 2.0 },
};

/**
 * Parse proprement une fourchette de prix issue de livestockGuides.ts :
 * - "3500-4500 FCFA/tête" -> 4000
 * - "150000-250000 FCFA/tête" -> 200000
 * - "2000-3000 FCFA/kg" (bovin) -> 2500 * 260 kg carcasse = 650000
 */
export function parseLivestockSalePrice(priceText: string | undefined, livestockId: string): number {
  if (!priceText) return FALLBACK_UNIT_PRICE[livestockId] || 50_000;

  // Normaliser espaces/virgules de milliers sans coller les bornes d'une fourchette
  const normalized = priceText.replace(/(\d)[,\s](\d{3})(?!\d)/g, '$1$2');
  const matches = [...normalized.matchAll(/(\d+(?:\.\d+)?)\s*([kKmM])?/g)];
  const values = matches
    .map((m) => {
      const n = parseFloat(m[1]);
      const suffix = (m[2] || '').toLowerCase();
      if (suffix === 'm') return n * 1_000_000;
      if (suffix === 'k') return n * 1_000;
      return n;
    })
    .filter((v) => Number.isFinite(v) && v > 0);

  if (values.length === 0) return FALLBACK_UNIT_PRICE[livestockId] || 50_000;

  let avg = values.length >= 2 ? (values[0] + values[1]) / 2 : values[0];

  // Si le tarif est exprimé au kg (ex: bœuf 2000-3000 FCFA/kg), convertir en prix par tête
  if (priceText.toLowerCase().includes('/kg')) {
    const avgCarcassKg =
      livestockId === 'boeuf' ? 260 : livestockId === 'veau_laitier' ? 140 : livestockId === 'mouton' ? 28 : 2;
    avg *= avgCarcassKg;
  }

  // Garde-fou anti-aberration
  const ref = FALLBACK_UNIT_PRICE[livestockId] || 50_000;
  if (avg < ref * 0.2 || avg > ref * 5) {
    return ref;
  }

  return Math.round(avg);
}

export function calculateLivestockViability(
  input: LivestockViabilityInput
): LivestockViabilityResult {
  const guide = livestockGuides.find((g) => g.id === input.livestockId);

  if (!guide) {
    return createDefaultResult();
  }

  const shelterBaseCost = guide.phases[0]?.budget || 1_000_000;

  // 1. SCORE INFRASTRUCTURE (0-25)
  let infrastructureScore = 0;
  const infrastructureStrengths: string[] = [];
  const infrastructureWeaknesses: string[] = [];

  if (input.hasShelter) {
    infrastructureScore += 10;
    infrastructureStrengths.push('Abri existant disponible');
  } else {
    infrastructureWeaknesses.push(
      `Construction d'abri nécessaire (~${safeFormatCurrency(shelterBaseCost, 'XOF')})`
    );
  }

  switch (input.shelterQuality) {
    case 'excellent':
      infrastructureScore += 15;
      infrastructureStrengths.push('Infrastructure de qualité excellente');
      break;
    case 'good':
      infrastructureScore += 10;
      infrastructureStrengths.push('Bonne infrastructure');
      break;
    case 'basic':
      infrastructureScore += 5;
      infrastructureWeaknesses.push('Infrastructure basique — améliorations recommandées');
      break;
    case 'none':
      if (!input.hasShelter) {
        infrastructureWeaknesses.push('Aucune infrastructure — prévoir CAPEX bâtiment');
      } else {
        infrastructureScore += 5;
      }
      break;
  }

  // 2. SCORE ESPACE (0-20)
  let spaceScore = 0;
  const spaceStrengths: string[] = [];
  const spaceWeaknesses: string[] = [];

  const spaceNeeded = SPACE_REQUIREMENTS[input.livestockId] || 1;
  const safeSpace = Math.max(10, Number(input.availableSpace) || 100);
  const maxAnimalsPossible = Math.max(1, Math.floor(safeSpace / spaceNeeded));
  const minEconomicallyViable =
    guide.category === 'bovin' ? 3 : guide.category === 'ovin' ? 5 : 50;

  if (maxAnimalsPossible >= minEconomicallyViable * 2) {
    spaceScore = 20;
    spaceStrengths.push(`Espace généreux : jusqu'à ${maxAnimalsPossible} animaux`);
  } else if (maxAnimalsPossible >= minEconomicallyViable) {
    spaceScore = 15;
    spaceStrengths.push(`Espace suffisant : ${maxAnimalsPossible} animaux`);
  } else if (maxAnimalsPossible >= minEconomicallyViable / 2) {
    spaceScore = 8;
    spaceWeaknesses.push(`Espace limité : ${maxAnimalsPossible} animaux (minimum conseillé : ${minEconomicallyViable})`);
  } else {
    spaceScore = 3;
    spaceWeaknesses.push(`Espace insuffisant : ${maxAnimalsPossible} animaux maximum`);
  }

  // 3. SCORE EAU (0-20)
  let waterScore = 0;
  const waterStrengths: string[] = [];
  const waterWeaknesses: string[] = [];

  switch (input.waterAccess) {
    case 'abundant':
      waterScore += 12;
      waterStrengths.push('Accès eau abondant');
      break;
    case 'regular':
      waterScore += 8;
      waterStrengths.push('Accès eau régulier');
      break;
    case 'limited':
      waterScore += 4;
      waterWeaknesses.push('Accès eau limité — réservoir tampon nécessaire');
      break;
    case 'none':
      waterWeaknesses.push("Pas d'accès eau — forage ou citerne indispensable");
      break;
  }

  switch (input.waterQuality) {
    case 'good':
      waterScore += 8;
      break;
    case 'acceptable':
      waterScore += 5;
      waterWeaknesses.push("Traitement/filtration de l'eau recommandé");
      break;
    case 'poor':
      waterScore += 2;
      waterWeaknesses.push('Eau de mauvaise qualité — risque sanitaire élevé');
      break;
  }

  // 4. SCORE CLIMAT (0-15)
  let climateScore = 0;
  const climateStrengths: string[] = [];
  const climateWeaknesses: string[] = [];

  const tempRange = TEMPERATURE_RANGES[input.livestockId];
  if (tempRange) {
    const tempDiff = Math.abs(input.avgTemperature - (tempRange.min + tempRange.max) / 2);
    if (input.avgTemperature >= tempRange.min && input.avgTemperature <= tempRange.max) {
      climateScore = 12;
      climateStrengths.push(`Température idéale (${input.avgTemperature}°C)`);
    } else if (tempDiff <= 5) {
      climateScore = 8;
      climateStrengths.push(`Température acceptable (${input.avgTemperature}°C)`);
    } else if (tempDiff <= 10) {
      climateScore = 4;
      climateWeaknesses.push(`Température sub-optimale (${input.avgTemperature}°C)`);
    } else {
      climateScore = 1;
      climateWeaknesses.push(
        `Température inadaptée (${input.avgTemperature}°C, idéal : ${tempRange.min}-${tempRange.max}°C)`
      );
    }
  }

  if (input.hasShade) {
    climateScore += 3;
    climateStrengths.push('Ombrage disponible');
  } else {
    climateWeaknesses.push('Ombrage nécessaire (arbres ou tôles isolées)');
  }

  // 5. SCORE BUDGET (0-10)
  let budgetScore = 0;
  const budgetStrengths: string[] = [];
  const budgetWeaknesses: string[] = [];

  const effectiveShelterCapex = input.hasShelter ? Math.round(shelterBaseCost * 0.25) : shelterBaseCost;
  const minInvestment = Math.max(500_000, effectiveShelterCapex);
  const totalNeeded = Math.round(minInvestment * 1.3);
  const safeBudget = Math.max(0, Number(input.budget) || 0);

  if (safeBudget >= totalNeeded * 1.5) {
    budgetScore = 10;
    budgetStrengths.push('Budget confortable');
  } else if (safeBudget >= totalNeeded) {
    budgetScore = 7;
    budgetStrengths.push('Budget suffisant');
  } else if (safeBudget >= minInvestment) {
    budgetScore = 4;
    budgetWeaknesses.push('Budget serré — prévoir 30 % de fonds de roulement');
  } else {
    budgetScore = 1;
    budgetWeaknesses.push(`Budget insuffisant (recommandé : ${safeFormatCurrency(totalNeeded, 'XOF')})`);
  }

  // 6. SCORE COMPÉTENCES & SUIVI VÉTÉRINAIRE (0-10)
  let skillScore = 0;
  const skillStrengths: string[] = [];
  const skillWeaknesses: string[] = [];
  const requiresExpert = guide.investmentLevel === 'high';

  if (requiresExpert) {
    if (input.technicalSkill === 'expert') {
      skillScore = 8;
      skillStrengths.push('Expertise adaptée à cette filière exigeante');
    } else if (input.technicalSkill === 'intermediate') {
      skillScore = 5;
      skillStrengths.push('Compétences intermédiaires — accompagnement recommandé');
    } else {
      skillScore = 2;
      skillWeaknesses.push('Formation technique obligatoire avant démarrage');
    }
  } else {
    skillScore = input.technicalSkill === 'beginner' ? 6 : 8;
    if (input.technicalSkill === 'beginner') {
      skillStrengths.push('Espèce accessible aux débutants');
    }
  }

  if (input.hasVetAccess) {
    skillScore = Math.min(10, skillScore + 2);
    skillStrengths.push('Accès vétérinaire sécurisé');
  } else {
    skillWeaknesses.push('Identifier un vétérinaire de proximité avant lancement');
  }

  const overallScore = Math.min(
    100,
    infrastructureScore + spaceScore + waterScore + climateScore + budgetScore + skillScore
  );

  let status: LivestockViabilityResult['status'];
  if (overallScore >= 80) status = 'highly_viable';
  else if (overallScore >= 60) status = 'viable';
  else if (overallScore >= 40) status = 'conditional';
  else status = 'not_viable';

  const recommendations: string[] = [];
  if (!input.hasShelter) {
    recommendations.push(
      `Construire ${guide.category === 'volaille' ? 'un poulailler ventilé' : 'un parc avec abri'} (budget estimé : ${safeFormatCurrency(shelterBaseCost, 'XOF')})`
    );
  }
  if (input.waterAccess === 'limited' || input.waterAccess === 'none') {
    recommendations.push("Installer un réservoir ou un forage — l'abreuvement continu est critique");
  }
  if (!input.hasShade) {
    recommendations.push("Prévoir de l'ombrage (arbres ou isolation toiture) contre le stress thermique");
  }
  if (input.technicalSkill === 'beginner' && guide.investmentLevel === 'high') {
    recommendations.push('Suivre une formation pratique avec un vétérinaire ou un éleveur expérimenté');
  }
  if (maxAnimalsPossible < minEconomicallyViable) {
    recommendations.push(
      `Démarrer avec ${maxAnimalsPossible} animaux puis réinvestir pour atteindre le seuil de ${minEconomicallyViable} têtes`
    );
  }

  // CALCULS FINANCIERS COHÉRENTS ET RÉALISTES
  const cycleSpec = CYCLE_MONTHS_MAP[input.livestockId] || { cycleMonths: 6, cyclesPerYear: 1.5 };
  const unitAcq = UNIT_ACQUISITION_COST[input.livestockId] || 15_000;
  const avgDailyFeedCost =
    guide.feeding.length > 0
      ? guide.feeding.reduce((sum, f) => sum + f.costPerDay, 0) / guide.feeding.length
      : 100;
  const feedCostPerAnimalPerCycle = avgDailyFeedCost * 30 * cycleSpec.cycleMonths;
  const vetCostPerAnimalPerCycle = Math.max(250, Math.round(unitAcq * 0.08));
  const totalUnitWorkingCost = unitAcq + feedCostPerAnimalPerCycle + vetCostPerAnimalPerCycle;

  const workingBudget = Math.max(totalUnitWorkingCost, safeBudget - effectiveShelterCapex * 0.6);
  const maxByBudget = Math.max(1, Math.floor(workingBudget / totalUnitWorkingCost));
  const maxAnimalsRecommended = Math.max(1, Math.min(maxAnimalsPossible, maxByBudget));

  const salePricePerAnimal = parseLivestockSalePrice(guide.marketing[0]?.price, input.livestockId);
  const mortalityRate = overallScore >= 75 ? 0.05 : overallScore >= 55 ? 0.09 : 0.14;
  const survivingAnimals = Math.max(1, Math.round(maxAnimalsRecommended * (1 - mortalityRate)));

  const monthlyOperatingCost = Math.round(
    (avgDailyFeedCost * 30 + vetCostPerAnimalPerCycle / cycleSpec.cycleMonths) * maxAnimalsRecommended
  );
  const cycleOperatingCost = Math.round(totalUnitWorkingCost * maxAnimalsRecommended);
  const investmentRequired = Math.round(effectiveShelterCapex + cycleOperatingCost);

  const estimatedCycleRevenue = Math.round(survivingAnimals * salePricePerAnimal);
  const estimatedAnnualRevenue = Math.round(estimatedCycleRevenue * cycleSpec.cyclesPerYear);
  const estimatedAnnualCost = Math.round(
    effectiveShelterCapex + cycleOperatingCost * cycleSpec.cyclesPerYear
  );
  const estimatedAnnualProfit = estimatedAnnualRevenue - estimatedAnnualCost;

  const cycleNetMargin = estimatedCycleRevenue - cycleOperatingCost;
  const breakEvenMonths =
    cycleNetMargin > 0
      ? Math.max(
          cycleSpec.cycleMonths,
          Math.min(60, Math.ceil((effectiveShelterCapex / cycleNetMargin) * cycleSpec.cycleMonths + cycleSpec.cycleMonths))
        )
      : 999;

  let riskLevel: LivestockViabilityResult['riskLevel'];
  const guideRiskLevel = guide.risks[0]?.probability || 'medium';
  if (guideRiskLevel === 'high' || overallScore < 50) riskLevel = 'high';
  else if (guideRiskLevel === 'medium' || overallScore < 70) riskLevel = 'medium';
  else riskLevel = 'low';

  return {
    overallScore,
    status,
    category: guide.category,
    infrastructureScore,
    spaceScore,
    waterScore,
    climateScore,
    budgetScore,
    skillScore,
    strengths: [
      ...infrastructureStrengths,
      ...spaceStrengths,
      ...waterStrengths,
      ...climateStrengths,
      ...budgetStrengths,
      ...skillStrengths,
    ],
    weaknesses: [
      ...infrastructureWeaknesses,
      ...spaceWeaknesses,
      ...waterWeaknesses,
      ...climateWeaknesses,
      ...budgetWeaknesses,
      ...skillWeaknesses,
    ],
    recommendations,
    maxAnimalsRecommended,
    investmentRequired,
    monthlyOperatingCost,
    breakEvenMonths,
    riskLevel,
    estimatedSalePricePerAnimal: salePricePerAnimal,
    estimatedCycleMonths: cycleSpec.cycleMonths,
    cyclesPerYear: cycleSpec.cyclesPerYear,
    estimatedCycleRevenue,
    estimatedAnnualRevenue,
    estimatedAnnualCost,
    estimatedAnnualProfit,
  };
}

function createDefaultResult(): LivestockViabilityResult {
  return {
    overallScore: 50,
    status: 'conditional',
    category: 'volaille',
    infrastructureScore: 10,
    spaceScore: 10,
    waterScore: 10,
    climateScore: 10,
    budgetScore: 5,
    skillScore: 5,
    strengths: [],
    weaknesses: ['Données de viabilité non disponibles pour cet élevage'],
    recommendations: ['Consulter un vétérinaire pour une évaluation personnalisée'],
    maxAnimalsRecommended: 10,
    investmentRequired: 1_000_000,
    monthlyOperatingCost: 200_000,
    breakEvenMonths: 12,
    riskLevel: 'medium',
    estimatedSalePricePerAnimal: 50_000,
    estimatedCycleMonths: 6,
    cyclesPerYear: 1.5,
    estimatedCycleRevenue: 500_000,
    estimatedAnnualRevenue: 750_000,
    estimatedAnnualCost: 1_000_000,
    estimatedAnnualProfit: -250_000,
  };
}

export function compareLivestockOptions(
  inputs: LivestockViabilityInput[]
): { id: string; name: string; score: number; status: string; investment: number }[] {
  return inputs
    .map((input) => {
      const result = calculateLivestockViability(input);
      const guide = livestockGuides.find((g) => g.id === input.livestockId);
      return {
        id: input.livestockId,
        name: guide?.name || input.livestockId,
        score: result.overallScore,
        status: result.status,
        investment: result.investmentRequired,
      };
    })
    .sort((a, b) => b.score - a.score);
}

export function getBestLivestockForConditions(
  availableSpace: number,
  budget: number,
  technicalSkill: 'beginner' | 'intermediate' | 'expert',
  hasWater: boolean,
  climate: 'hot' | 'moderate' | 'cold'
): { id: string; name: string; score: number; why: string } | null {
  const candidates = livestockGuides.map((guide) => {
    const result = calculateLivestockViability({
      livestockId: guide.id,
      hasShelter: false,
      shelterQuality: 'none',
      availableSpace,
      waterAccess: hasWater ? 'regular' : 'limited',
      waterQuality: 'acceptable',
      avgTemperature: climate === 'hot' ? 32 : climate === 'moderate' ? 25 : 18,
      hasShade: climate === 'hot',
      budget,
      technicalSkill,
      hasVetAccess: false,
      marketProximity: 'medium',
    });
    return {
      id: guide.id,
      name: guide.name,
      score: result.overallScore,
      why: result.strengths[0] || 'Option viable',
    };
  });

  return candidates.sort((a, b) => b.score - a.score)[0] || null;
}

export default {
  calculateLivestockViability,
  parseLivestockSalePrice,
  compareLivestockOptions,
  getBestLivestockForConditions,
};
