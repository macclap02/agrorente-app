import { getHistoricalYields } from '../lib/faostat';
import { getPrice } from '../data/marketPrices';
import { crops } from '../data/crops';
import { agroServices } from './agroServices';
import { employmentModelService } from './employmentModelService';
import { getFinancialSpecs } from '../data/crops_financial_data';
import { calculateSecondaryRevenue } from '../data/secondary_products';
import { getCountryPackForCountry, getPriorityCropPolicy } from '../packs';
import {
  SimulationEngineV3,
  ClimateData,
  SoilProfile,
  CropModel,
  ParcelCosts,
  PersonaType,
  PersonaConfig,
} from '../lib/engine';
import type {
  SimResult,
  SimParams,
  PricingProfile,
  InvestmentTier,
  SimCostItem,
  SimProjectionYear,
  SimRecommendations,
} from '../types/simulator';

export type {
  SimResult,
  SimParams,
  PricingProfile,
  InvestmentTier,
  SimCostItem,
  SimProjectionYear,
  SimRecommendations,
};

type LegacyProjectionInput = {
  country?: string;
  pays?: string;
  countryName?: string;
  cropId?: string;
  crop?: string;
  cultureId?: string;
  culture?: string;
  areaHectares?: number | string;
  area?: number | string;
  areaHct?: number | string;
  surface_ha?: number | string;
  surface?: number | string;
};

const GLOBAL_DEFAULT_COST = 150_000;

function toKgPerHa(val: number, unitGuess?: string): number {
  if (!Number.isFinite(val)) return 0;
  const u = (unitGuess || '').toLowerCase();
  if (u.includes('tonne') || u.includes('t/ha')) return val * 1000;
  return val;
}

/**
 * Parse une chaîne de rendement ("800-1,200 kg/ha", "30-50 tonnes/ha", "25 kg/m²", "15-40 kg/ruche").
 */
export function parseYieldKgPerHa(y: unknown, cropId: string): number {
  if (!y) return 0;

  const parseStr = (str: string): number => {
    const clean = str.replace(/(\d)[,\s](\d{3})(?!\d)/g, '$1$2');
    const match = clean.match(/(\d+(?:\.\d+)?)(?:\s*[-–]\s*(\d+(?:\.\d+)?))?/);
    if (!match) return 0;
    const min = parseFloat(match[1]);
    const max = match[2] ? parseFloat(match[2]) : min;
    let val = (min + max) / 2;
    const low = str.toLowerCase();
    if (low.includes('tonne') || low.includes('t/ha')) val *= 1000;
    else if (low.includes('m²') || low.includes('m2')) val *= 100; // Base unité 100 m²
    else if (low.includes('ruche')) val *= 10; // Base rucher 10 ruches
    return val;
  };

  if (typeof y === 'string') {
    return parseStr(y);
  }

  if (typeof y === 'object' && y !== null) {
    const obj = y as Record<string, any>;
    if (typeof obj.min === 'number' && typeof obj.max === 'number') {
      let val = (obj.min + obj.max) / 2;
      const unitLow = String(obj.unit || '').toLowerCase();
      if (unitLow.includes('tonne') || unitLow.includes('t/ha')) val *= 1000;
      else if (unitLow.includes('m²') || unitLow.includes('m2')) val *= 100;
      else if (unitLow.includes('ruche')) val *= 10;
      if (cropId === 'spiruline') val *= 0.02; // Installation de 200 m² = 0,02 ha
      return val;
    }
    if (obj.saison || obj.contreSaison) {
      const s1 = obj.saison ? parseStr(String(obj.saison)) : 0;
      const s2 = obj.contreSaison ? parseStr(String(obj.contreSaison)) : 0;
      return Math.max(s1, s2);
    }
  }
  return 0;
}

/**
 * Parse un coût (nombre, objet {min, max}, ou chaîne "1,500,000 - 2,000,000 FCFA/ha").
 */
export function parseCostAmount(raw: unknown, fallback: number): number {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return raw;
  if (raw && typeof raw === 'object') {
    const obj = raw as { min?: number; max?: number; amount?: unknown };
    if (typeof obj.min === 'number' && typeof obj.max === 'number') return (obj.min + obj.max) / 2;
    if (typeof obj.min === 'number' && obj.min > 0) return obj.min;
    if (obj.amount !== undefined) return parseCostAmount(obj.amount, fallback);
    return fallback;
  }
  if (typeof raw === 'string') {
    const clean = raw.replace(/(\d)[,\s](\d{3})(?!\d)/g, '$1$2').replace(/(\d)[,\s](\d{3})(?!\d)/g, '$1$2');
    const matches = [...clean.matchAll(/(\d+(?:\.\d+)?)\s*([kKmM])?/g)];
    const nums = matches
      .map((m) => {
        const n = parseFloat(m[1]);
        const s = (m[2] || '').toLowerCase();
        return s === 'm' ? n * 1_000_000 : s === 'k' ? n * 1_000 : n;
      })
      .filter((v) => Number.isFinite(v) && v > 0);
    if (nums.length >= 2) return (nums[0] + nums[1]) / 2;
    if (nums.length === 1) return nums[0];
  }
  return fallback;
}

/**
 * Parse correctement la durée jusqu'à la 1re récolte en MOIS (gère jours/days, semaines/weeks, mois/months, ans/years).
 */
export function parseTimeToHarvestMonths(crop: any): number {
  const timeStr = String(crop?.keyPoints?.timeToFirstHarvest || crop?.keyPoints?.cycle || '').toLowerCase();
  if (!timeStr) return 4;
  if (timeStr.includes('continu')) return 2;

  const nums = timeStr.match(/(\d+(?:\.\d+)?)/g)?.map(Number) || [];
  const val = nums.length >= 2 ? (nums[0] + nums[1]) / 2 : nums[0] || 4;

  let months = 4;
  if (timeStr.includes('an') || timeStr.includes('year')) {
    months = Math.round(val * 12);
  } else if (timeStr.includes('semaine') || timeStr.includes('week')) {
    months = Math.max(1, Math.ceil(val / 4));
  } else if (timeStr.includes('jour') || timeStr.includes('day')) {
    months = Math.max(1, Math.ceil(val / 30));
  } else if (timeStr.includes('mois') || timeStr.includes('month')) {
    months = Math.max(1, Math.round(val));
  } else {
    months = Math.max(1, Math.round(val));
  }

  if (crop?.category === 'perennial' && months < 12) {
    months = 12;
  }
  return Math.min(84, months);
}

/**
 * Génère un profil climatique journalier DÉTERMINISTE (sans Math.random()) basé sur le pays et l'irrigation.
 */
function buildDeterministicClimate(country: string, isIrrigated: boolean, days = 120): ClimateData {
  const low = (country || '').toLowerCase();
  // Pluviométrie moyenne quotidienne en saison de culture (mm/jour) et température selon zone agro-écologique
  let baseRain = 6.2;
  let baseTMin = 22;
  let baseTMax = 31;
  let baseEt0 = 4.6;

  if (low.includes('sénégal') || low.includes('senegal') || low.includes('mali') || low.includes('niger') || low.includes('burkina')) {
    baseRain = 3.8;
    baseTMin = 23;
    baseTMax = 35;
    baseEt0 = 5.4;
  } else if (low.includes("côte d'ivoire") || low.includes('cameroun') || low.includes('guinée')) {
    baseRain = 7.5;
    baseTMin = 22;
    baseTMax = 30;
    baseEt0 = 4.2;
  }

  const dailyRainfallMm: number[] = [];
  const dailyTempMinC: number[] = [];
  const dailyTempMaxC: number[] = [];
  const dailyEt0Mm: number[] = [];

  for (let d = 0; d < days; d++) {
    const wave = Math.sin((d / days) * Math.PI * 3);
    // En pluvial : épisodes pluvieux réguliers en saison humide avec légères poches sèches
    const rainEvent = (d % 3 === 0 || d % 5 === 0) ? baseRain * (1.45 + 0.35 * wave) : baseRain * 0.25;
    dailyRainfallMm.push(isIrrigated ? Math.max(5.5, rainEvent) : Math.max(0, rainEvent));
    dailyTempMinC.push(baseTMin + 1.5 * Math.cos((d / days) * Math.PI * 2));
    dailyTempMaxC.push(baseTMax + 2.0 * Math.sin((d / days) * Math.PI * 2));
    dailyEt0Mm.push(baseEt0 + 0.5 * Math.sin((d / days) * Math.PI * 2));
  }

  return { dailyRainfallMm, dailyTempMinC, dailyTempMaxC, dailyEt0Mm };
}

export const determinePricingProfile = (params: SimParams): PricingProfile => {
  const area = params.areaHectares;
  const budget = params.budget || 0;
  const isInstitution = params.investorProfile === 'institutional';

  if (area > 10 || isInstitution) {
    return {
      tier: 'enterprise',
      price: 49_000,
      currencyLabel: 'Pack Investisseur',
      features: ['Audit Expert Complet', 'Business Plan 5 ans', 'Export PDF & Excel Bancable', 'Stress-tests'],
    };
  }
  if (area >= 2 || budget > 2_000_000) {
    return {
      tier: 'premium',
      price: 9_900,
      currencyLabel: 'Pack Exploitant',
      features: ['Audit Expert Complet', 'Business Plan 5 ans', 'Export PDF Bancable'],
    };
  }
  if (area >= 0.5 || budget >= 500_000) {
    return {
      tier: 'basic',
      price: 2_000,
      currencyLabel: 'Pass Campagne',
      features: ['Diagnostic complet', '10 audits sur 3 mois', 'Guides techniques'],
    };
  }
  return {
    tier: 'free',
    price: 0,
    currencyLabel: 'Gratuit',
    features: ['Diagnostic rapide', 'Compatibilité sol-climat'],
  };
};

export async function simulateProfitability(params: SimParams): Promise<SimResult> {
  const notes: string[] = [];
  let { country, cropId, areaHectares, waterSource, gpsCoordinates } = params;
  const cropData = crops.find((c) => c.id === cropId);

  if ((!country && !gpsCoordinates) || (!cropId && !gpsCoordinates) || !Number.isFinite(areaHectares) || areaHectares <= 0) {
    return {
      source: 'DEFAULT',
      yieldPerHaKg: 0,
      expectedYieldKg: 0,
      marketPricePerKg: 0,
      revenue: 0,
      costPerHa: GLOBAL_DEFAULT_COST,
      totalCost: 0,
      netProfit: 0,
      timeToHarvestMonths: 0,
      costBreakdown: [],
      financialRisk: 'low',
      assumptions: { notes: ['Veuillez localiser le terrain et saisir une surface valide.'] },
      projection: [],
    };
  }

  // --- ANALYSE SOL ZONALE ---
  let soilData = null;
  if (gpsCoordinates) {
    try {
      const [lat, lon] = gpsCoordinates.split(',').map((s) => parseFloat(s.trim()));
      if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
        const fetchedSoil = await agroServices.getSoilData(lat, lon);
        soilData = { ...fetchedSoil, waterSource: waterSource || 'rain' };
        notes.push(
          `Profil pédologique zonal estimé (${lat.toFixed(3)}, ${lon.toFixed(3)} — texture ${fetchedSoil.texture}, pH ${fetchedSoil.ph}). À confirmer par analyse labo avant gros CAPEX.`
        );
      }
    } catch {
      // Ignore invalid GPS string
    }
  }

  // --- AUTO-SÉLECTION DE CULTURE SI NON PRÉCISÉE ---
  let autoSelectedCropName = '';
  if (!cropId && gpsCoordinates && soilData) {
    const recs = agroServices.getRecommendations(soilData, '');
    for (const recString of recs.recommended) {
      const match = crops.find((c) => recString.toLowerCase().includes(c.name.toLowerCase()));
      if (match) {
        cropId = match.id;
        autoSelectedCropName = match.name;
        break;
      }
    }
    if (cropId) {
      notes.push(`Culture suggérée selon le sol zonal : ${autoSelectedCropName}.`);
    }
  }

  const finalCropData = crops.find((c) => c.id === cropId) || cropData;

  let yieldKgPerHa = 0;
  let usedYear: number | undefined;
  let source: SimResult['source'] = 'DEFAULT';

  // 1. Tentative FAOSTAT (si pays + culture référencés)
  try {
    if (country && cropId) {
      const hist = await getHistoricalYields(country, cropId, 5);
      if (hist?.length) {
        const latest = [...hist].sort((a, b) => b.year - a.year)[0];
        usedYear = latest.year;
        yieldKgPerHa = toKgPerHa(latest.yield, 'kg/ha');
        source = 'FAOSTAT';
      }
    }
  } catch {
    // Fallback silencieux
  }

  // 2. Référentiel Expert AgroRente
  if (yieldKgPerHa <= 0 || finalCropData?.category === 'alternative') {
    const expertYield = parseYieldKgPerHa(finalCropData?.keyPoints?.yield, cropId);
    if (expertYield > 0) {
      source = 'EXPERT';
      yieldKgPerHa = expertYield;
      notes.push(`Référentiel agronomique AgroRente appliqué (${finalCropData?.name || cropId}).`);
    }
  }

  if (yieldKgPerHa <= 0) {
    yieldKgPerHa = 2_000;
    notes.push('Rendement moyen estimé par défaut (2 000 kg/ha).');
  }

  // --- IMPACT IRRIGATION & SOL ---
  const effectiveWaterSource = waterSource || 'rain';
  const isIrrigated =
    effectiveWaterSource === 'borehole' ||
    effectiveWaterSource === 'river' ||
    effectiveWaterSource === 'well' ||
    effectiveWaterSource === 'stream';

  if (effectiveWaterSource === 'rain') {
    notes.push('Culture pluviale : exposition accrue aux poches de sécheresse saisonnières.');
  } else if (isIrrigated) {
    yieldKgPerHa *= 1.1;
    notes.push("Rendement sécurisé (+10 %) grâce à l'irrigation maîtrisée.");
  }

  if (soilData && finalCropData?.requirements?.soil) {
    const req = finalCropData.requirements.soil.toLowerCase();
    const soil = soilData.texture.toLowerCase();
    if (req.includes('sabl') && soil.includes('argil')) {
      yieldKgPerHa *= 0.85;
      notes.push(`Sol ${soil} plus lourd que l'optimum pour ${finalCropData.name} (-15 % rendement).`);
    } else if (req.includes('argil') && soil.includes('sabl')) {
      yieldKgPerHa *= 0.8;
      notes.push(`Sol ${soil} très drainant pour ${finalCropData.name} (-20 % rendement).`);
    } else {
      notes.push(`Sol ${soil} globalement compatible avec ${finalCropData.name}.`);
    }
  }

  // --- PRIX DE MARCHÉ (jamais de fallback 1000 FCFA/kg aveugle) ---
  let pricePerKg = cropId ? getPrice(cropId, country || '') : 0;
  const marketPrice = (finalCropData?.keyPoints as any)?.marketPrice || (finalCropData as any)?.marketPrice;
  if (pricePerKg <= 0 && marketPrice) {
    let mpVal = parseCostAmount(marketPrice, 0);
    if (String(marketPrice.unit || '').toLowerCase().includes('tonne')) {
      mpVal = mpVal / 1000;
    }
    if (mpVal > 0) {
      pricePerKg = mpVal;
      notes.push('Prix issu de la fiche filière AgroRente.');
    }
  }
  const specs = getFinancialSpecs(cropId);
  if (pricePerKg <= 0 && specs?.conservativePrice) {
    pricePerKg = specs.conservativePrice;
  }
  if (pricePerKg <= 0) {
    pricePerKg = 300;
    notes.push('Prix bord-champ estimé par défaut (300 FCFA/kg).');
  }

  // --- COÛTS DÉTAILLÉS & FACTEUR PAYS ---
  const countryMultipliers: Record<string, number> = {
    'Sénégal': 1.1,
    "Côte d'Ivoire": 1.12,
    'Mali': 0.92,
    'Guinée': 0.96,
    'Burkina Faso': 0.92,
    'Cameroun': 1.04,
    'Togo': 0.98,
    'Bénin': 0.98,
  };
  const countryFactor = countryMultipliers[country] || 1.0;

  const rawInvVal = parseCostAmount(finalCropData?.keyPoints?.investment?.initial, 650_000);
  let baseCostPerHa = rawInvVal * 0.55; // Intrants & semences
  let equipmentCostPerHa = rawInvVal * 0.25; // Matériel & préparation
  let laborCostPerHa = rawInvVal * 0.2; // Main-d'œuvre directe

  // --- PROFIL INVESTISSEUR ---
  const profile = params.investorProfile || 'standard';
  if (profile === 'low_cost') {
    equipmentCostPerHa *= 0.7;
    baseCostPerHa *= 0.85;
    laborCostPerHa *= 1.15;
    yieldKgPerHa *= 0.88;
    notes.push('Profil Traditionnel : CAPEX allégé, outillage manuel.');
  } else if (profile === 'institutional') {
    equipmentCostPerHa *= 1.8;
    baseCostPerHa *= 1.25;
    laborCostPerHa *= 1.35;
    yieldKgPerHa *= 1.2;
    notes.push('Profil Institutionnel : intrants certifiés, mécanisation et suivi technique.');
  }

  baseCostPerHa *= countryFactor;
  equipmentCostPerHa *= countryFactor;
  laborCostPerHa *= countryFactor;

  // --- INTENSIFICATION SEMENCES CERTIFIÉES / VITROPLANTS (COUNTRY PACK) ---
  const activeCountryPack = getCountryPackForCountry(country);
  const priorityPolicy = getPriorityCropPolicy(activeCountryPack, cropId);
  if (params.useCertifiedSeeds) {
    const seedYieldMult = priorityPolicy?.certifiedSeedYieldMultiplier ?? 1.32;
    const seedCostBonus = priorityPolicy?.certifiedSeedCostBonusRatio ?? 0.14;
    yieldKgPerHa *= seedYieldMult;
    baseCostPerHa *= 1 + seedCostBonus;
    notes.push(
      `Mode Intensification activé (${priorityPolicy?.certifiedSeedLabel || 'Semences certifiées haut rendement'}) : rendement +${Math.round((seedYieldMult - 1) * 100)} %, surcoût intrants +${Math.round(seedCostBonus * 100)} %.`
    );
  }
  if (priorityPolicy) {
    notes.push(
      `Filière prioritaire ${activeCountryPack?.programShortBadge} : ${priorityPolicy.subsidyHighlight}.`
    );
    if (priorityPolicy.requiresLocalProcessing) {
      notes.push(`Règle marché : ${priorityPolicy.marketRuleNote}`);
    }
  }

  // Infrastructures
  let infraCosts = 0;
  const infraDetails: SimCostItem[] = [];

  if (profile === 'institutional') {
    const securityCost = Math.round(600_000 + 120_000 * areaHectares);
    infraCosts += securityCost;
    infraDetails.push({
      category: 'Sécurité & Clôture',
      amount: securityCost,
      description: 'Sécurisation périmétrique et gardiennage de la parcelle',
    });
  }

  if (effectiveWaterSource === 'borehole') {
    const cost = 2_500_000;
    infraCosts += cost;
    infraDetails.push({
      category: 'Irrigation',
      amount: cost,
      description: 'Forage équipé avec pompage solaire et réseau goutte-à-goutte',
    });
  } else if (effectiveWaterSource === 'well') {
    const cost = 600_000;
    infraCosts += cost;
    infraDetails.push({
      category: 'Irrigation',
      amount: cost,
      description: 'Aménagement de puits busé et motopompe',
    });
  }

  if (params.hasGreenhouse) {
    const cost = Math.round(1_500_000 * areaHectares);
    infraCosts += cost;
    infraDetails.push({
      category: 'Structure',
      amount: cost,
      description: 'Installation de serres ou ombrières agricoles',
    });
  }

  if (params.hasColdStorage) {
    const cost = 3_500_000;
    infraCosts += cost;
    infraDetails.push({
      category: 'Chaîne du Froid',
      amount: cost,
      description: 'Chambre froide / stockage frigorifique post-récolte',
    });
  }

  const totalInputsCost = Math.round(baseCostPerHa * areaHectares);
  const totalLaborCost = Math.round(laborCostPerHa * areaHectares);
  const totalEquipmentCost = Math.round(equipmentCostPerHa * areaHectares);
  const totalOperatingAn1 = totalInputsCost + totalLaborCost;
  const totalCapexAn1 = totalEquipmentCost + infraCosts;
  const baseTotalSimCost = totalOperatingAn1 + totalCapexAn1;

  const costBreakdown: SimCostItem[] = [
    {
      category: 'Intrants & Semences',
      amount: totalInputsCost,
      description: 'Semences certifiées, fertilisation et protection phytosanitaire',
    },
    {
      category: "Main d'œuvre",
      amount: totalLaborCost,
      description: `Travaux culturaux et récolte (~${Math.max(2, Math.round(areaHectares * 3))} saisonniers)`,
    },
    {
      category: 'Équipement technique',
      amount: totalEquipmentCost,
      description: 'Préparation du sol, petit outillage et équipement aratoire',
    },
    ...infraDetails,
  ];

  // --- CYCLES, PERTES & GARDE-FOUS BIOLOGIQUES ---
  const timeToHarvestMonths = parseTimeToHarvestMonths(finalCropData);
  let cyclesPerYear = Number(finalCropData?.keyPoints?.harvestsPerYear) || 1;
  if (timeToHarvestMonths > 12) cyclesPerYear = 1;
  else cyclesPerYear = Math.min(cyclesPerYear, 3);

  let lossFactor = params.hasColdStorage ? 0.05 : 0.14;

  if (specs) {
    const bioMaxKgHa = params.useCertifiedSeeds
      ? specs.maxYieldPerHa * 1000 * 1.15
      : specs.maxYieldPerHa * 1000;
    if (yieldKgPerHa > bioMaxKgHa) {
      yieldKgPerHa = bioMaxKgHa;
      notes.push(
        `Rendement plafonné à la limite biologique observée (${(bioMaxKgHa / 1000).toFixed(1)} t/ha${params.useCertifiedSeeds ? ' avec semences certifiées/vitroplants' : ''}).`
      );
    }
    cyclesPerYear = specs.cyclesPerYear;
    lossFactor = params.hasColdStorage ? Math.max(0.04, specs.harvestLossFactor * 0.35) : specs.harvestLossFactor;

    if (pricePerKg > specs.conservativePrice * 1.5) {
      pricePerKg = Math.round(specs.conservativePrice * 1.2);
      notes.push('Prix plafonné selon la borne prudente régionale.');
    }
  }

  // --- COEFFICIENT SOCIAL (présence exploitant) ---
  let socialCoefficient = 1.0;
  if (params.employmentModel === 'hired_workers') {
    socialCoefficient = 0.96;
  } else if (params.employmentModel === 'metayage') {
    socialCoefficient = 1.03;
  } else if (params.ownerPresence === 'resident' || params.employmentModel === 'self_managed') {
    socialCoefficient = 1.05;
  }

  // --- MOTEUR AGRONOMIQUE V3 (DÉTERMINISTE, UNITÉS COHÉRENTES) ---
  const climateData = buildDeterministicClimate(country || 'Bénin', isIrrigated, 120);
  const soilSim: SoilProfile = {
    ph: soilData?.ph || 6.5,
    nitrogenN: 50,
    phosphorusP: 20,
    potassiumK: 60,
    waterHoldingCapacityMm: 150,
    fieldCapacityMm: 120,
    wiltingPointMm: 40,
  };

  const cropSim: CropModel = {
    id: cropId || 'generic',
    name: finalCropData?.name || 'Culture',
    baseTempC: 10,
    maxTempC: 35,
    optimalTempMinC: 20,
    optimalTempMaxC: 32,
    stages: [
      { stage: 'SEMIS', bbchStart: 0, bbchEnd: 9, requiredGdd: 100, kc: 0.45 },
      { stage: 'CROISSANCE_VEGETATIVE', bbchStart: 10, bbchEnd: 49, requiredGdd: 400, kc: 0.85 },
      { stage: 'FLORAISON', bbchStart: 50, bbchEnd: 69, requiredGdd: 300, kc: 1.1 },
      { stage: 'MATURITE', bbchStart: 70, bbchEnd: 89, requiredGdd: 200, kc: 0.7 },
    ],
    yieldPotentialKgHa: yieldKgPerHa * socialCoefficient,
    waterStressSensitivities: [0.2, 0.4, 0.8, 0.3],
    caloriePerKg: 1200,
  };

  const parcelCosts: ParcelCosts = {
    seeds: totalInputsCost * 0.4,
    fertilizers: totalInputsCost * 0.6,
    pesticides: totalEquipmentCost * 0.15,
    laborHours: Math.max(100, Math.round(areaHectares * 150)),
    laborRatePerHour: Math.round(totalLaborCost / Math.max(100, areaHectares * 150)),
    mechanization: totalEquipmentCost * 0.85,
    irrigation: infraCosts,
    maintenance: 0,
  };

  // Sélection persona cohérente (jamais de métayer mappé sur P5_AGTECH)
  let personaSimType: PersonaType = 'P2_RESIDENT';
  if (profile === 'institutional') personaSimType = 'P3_INSTITUTION';
  else if (profile === 'low_cost') personaSimType = 'P4_AUTONOMOUS';
  else if (params.ownerPresence === 'absent' || params.employmentModel === 'metayage') personaSimType = 'P1_ABSENTEE';

  const personaConfig: PersonaConfig = {
    managementDiscountRate: params.ownerPresence === 'absent' ? 0.1 : 0.0,
    familyLaborAvailableHoursPerDay: 8,
    amortizationRate: 0.1,
    corporateTaxRate: 0.25,
    interestRate: 0.08,
    targetDSCR: 1.25,
    householdDailyCalorieNeed: 10_000,
    startupBurnRateMonth: 500_000,
    startupFunds: params.budget || 5_000_000,
  };

  const v3EngineMetrics = SimulationEngineV3.run({
    climate: climateData,
    soil: soilSim,
    crop: cropSim,
    costs: parcelCosts,
    persona: personaSimType,
    personaConfig,
    cropPricePerKg: pricePerKg,
    areaHectares,
    isIrrigated,
    cyclesPerYear,
    postHarvestLossFactor: lossFactor,
  });

  // Rendements & CA consolidés (même unité sur toute la chaîne)
  const effectiveYieldPerHaKg = Math.round(v3EngineMetrics.finalYieldKgHa);
  const netSellableYieldKg = Math.round(
    effectiveYieldPerHaKg * areaHectares * Math.max(0.5, cyclesPerYear) * (1 - lossFactor)
  );
  const baseAnnualGrossRevenue = Math.round(netSellableYieldKg * pricePerKg);

  // --- CO-PRODUITS ---
  const secondaryRevenue = calculateSecondaryRevenue(
    cropId || '',
    areaHectares,
    (effectiveYieldPerHaKg * Math.max(0.5, cyclesPerYear)) / 1000,
    Boolean(params.includeSecondaryProducts)
  );
  const secondaryBonus = params.includeSecondaryProducts ? secondaryRevenue.totalBonus : 0;

  // --- MODÈLE D'EXPLOITATION / GÉRANCE ---
  const isIntensive = Boolean(params.hasGreenhouse || finalCropData?.isHighValue);
  const userProfileForModel = params.employmentModel === 'self_managed' || params.ownerPresence === 'resident'
    ? 'farmer_self'
    : 'investor_absent';

  const modelRec = employmentModelService.recommendModel(
    cropId || '',
    areaHectares,
    params.budget || 0,
    params.ownerPresence || 'absent',
    isIntensive,
    userProfileForModel
  );

  const selectedModel = params.employmentModel || modelRec.model;
  const modelDetails =
    selectedModel === modelRec.model
      ? modelRec
      : {
          ...modelRec,
          model: selectedModel,
          rationale: "Modèle d'exploitation sélectionné par l'utilisateur.",
        };

  const year1GrossRevenue = timeToHarvestMonths > 12 ? 0 : baseAnnualGrossRevenue + secondaryBonus;
  const modelFinancials = employmentModelService.calculateFinancials(
    selectedModel,
    year1GrossRevenue,
    baseTotalSimCost,
    modelRec.parameters,
    areaHectares
  );

  if (modelFinancials.initialInvestment > 0) {
    costBreakdown.push({
      category: 'Logement / Cabanon',
      amount: modelFinancials.initialInvestment,
      description: 'Aménagement du logement résident pour sécurisation du site',
    });
  }
  if (modelFinancials.extraLaborCost > 0) {
    costBreakdown.push({
      category: 'Encadrement & Gérance',
      amount: modelFinancials.extraLaborCost,
      description: "Chef d'exploitation et supervision technique annuelle",
    });
  }

  const finalTotalCostAn1 = Math.round(
    baseTotalSimCost + modelFinancials.initialInvestment + modelFinancials.extraLaborCost
  );

  // Coût d'exploitation récurrent (Années 2 à 5, hors CAPEX initial)
  const parsedRecurringPerHa = parseCostAmount(finalCropData?.keyPoints?.investment?.recurring, 0);
  const baseRecurringCost =
    parsedRecurringPerHa > 0
      ? Math.round(parsedRecurringPerHa * areaHectares * countryFactor)
      : Math.round(totalOperatingAn1 * 0.72);
  const recurringWithModel =
    baseRecurringCost +
    modelFinancials.extraLaborCost +
    (selectedModel === 'metayage' || selectedModel === 'resident_subsistence'
      ? modelRec.parameters.cabinMaintenance
      : 0);

  // --- PROJECTION 5 ANS SYNCHRONISÉE AVEC LE MODÈLE D'EXPLOITATION ---
  const currentYear = new Date().getFullYear();
  const ownerEffectiveRatio =
    (1 - (selectedModel === 'self_managed' ? 0 : modelRec.parameters.cooperativeFeePercent || 0)) *
    modelFinancials.ownerShareRatio;

  const projection: SimProjectionYear[] = Array.from({ length: 5 }, (_, i) => {
    const year = currentYear + i;
    const monthsAtYearEnd = (i + 1) * 12;

    let maturityFactor = 1.0;
    if (monthsAtYearEnd < timeToHarvestMonths) {
      maturityFactor = 0;
    } else if (timeToHarvestMonths > 12) {
      // Montée en charge progressive des pérennes après la 1re récolte
      const yearsSinceHarvest = Math.floor((monthsAtYearEnd - timeToHarvestMonths) / 12);
      maturityFactor = yearsSinceHarvest === 0 ? 0.55 : yearsSinceHarvest === 1 ? 0.8 : 1.0;
    } else {
      // Léger gain de maîtrise technique (+3%/an, plafonné à +12%)
      maturityFactor = Math.min(1.12, Math.pow(1.03, i));
    }

    // Inflation modérée sur prix (+2%/an) et charges (+2.5%/an)
    const grossYearRev =
      maturityFactor > 0
        ? Math.round((baseAnnualGrossRevenue + secondaryBonus) * maturityFactor * Math.pow(1.02, i))
        : 0;
    const ownerYearRev = Math.round(grossYearRev * ownerEffectiveRatio);
    const yearCost = i === 0 ? finalTotalCostAn1 : Math.round(recurringWithModel * Math.pow(1.025, i));

    return {
      year,
      revenue: ownerYearRev,
      cost: yearCost,
      profit: ownerYearRev - yearCost,
    };
  });

  const year1Revenue = projection[0].revenue;
  const year1NetProfit = projection[0].profit;
  const cumulative5yProfit = projection.reduce((s, p) => s + p.profit, 0);

  // Évaluation risque financier & viabilité (sur 5 ans pour ne pas pénaliser injustement les pérennes !)
  let financialRisk: 'low' | 'medium' | 'high' = 'low';
  if (params.budget && params.budget > 0 && params.budget < finalTotalCostAn1) {
    financialRisk = 'high';
    notes.push(
      `Budget saisi inférieur à l'investissement An 1 estimé (${finalTotalCostAn1.toLocaleString('fr-FR')} FCFA).`
    );
  } else if (params.budget && params.budget > 0 && params.budget < finalTotalCostAn1 * 1.2) {
    financialRisk = 'medium';
    notes.push('Budget serré : prévoir 20 % de trésorerie de sécurité.');
  }

  let viabilityScore = 75;
  if (cumulative5yProfit <= 0) viabilityScore -= 45;
  else if (year1NetProfit < 0 && timeToHarvestMonths <= 12) viabilityScore -= 20;
  if (financialRisk === 'high') viabilityScore -= 20;
  if (effectiveWaterSource === 'rain') viabilityScore -= 10;
  viabilityScore = Math.max(10, Math.min(98, viabilityScore));

  let viabilityStatus: 'viable' | 'conditional' | 'unviable' = 'viable';
  if (cumulative5yProfit <= 0 || viabilityScore < 40) {
    viabilityStatus = 'unviable';
  } else if (viabilityScore < 65) {
    viabilityStatus = 'conditional';
  }

  // Recommandations agronomiques
  const userContext = {
    budget: params.budget,
    waterSource: effectiveWaterSource,
    hasColdStorage: params.hasColdStorage,
    hasGreenhouse: params.hasGreenhouse,
  };
  const recommendations = soilData
    ? agroServices.getRecommendations(soilData, cropId, userContext)
    : {
        recommended: ['Manioc (Rustique)', 'Maïs (Standard)'],
        optimal: ['Manioc', 'Maïs'],
        highPotential: ['Moringa'],
        discouraged: ['Cultures exigeantes sans diagnostic terrain'],
        advice: 'Localisez la parcelle sur la carte pour affiner les recommandations.',
      };

  const harvestDate = new Date();
  harvestDate.setMonth(harvestDate.getMonth() + timeToHarvestMonths);

  return {
    source,
    yieldPerHaKg: effectiveYieldPerHaKg,
    expectedYieldKg: netSellableYieldKg,
    marketPricePerKg: Math.round(pricePerKg),
    revenue: year1Revenue,
    costPerHa: Math.round(finalTotalCostAn1 / areaHectares),
    totalCost: finalTotalCostAn1,
    netProfit: year1NetProfit,
    timeToHarvestMonths,
    costBreakdown,
    financialRisk,
    viabilityScore,
    viabilityStatus,
    assumptions: { usedYear, notes },
    secondaryRevenue,
    projection,
    recommendations: {
      ...recommendations,
      optimal: recommendations.optimal || [],
      highPotential: recommendations.highPotential || [],
    },
    autoSelectedCrop: autoSelectedCropName
      ? {
          id: cropId || '',
          name: autoSelectedCropName,
          reason: `Culture compatible avec le sol ${soilData?.texture || 'zonal'}`,
        }
      : undefined,
    areaHectares,
    cropId,
    cropName: finalCropData?.name || cropId,
    country,
    soilData,
    ownerPresence: params.ownerPresence,
    budget: params.budget,
    pricingProfile: determinePricingProfile(params),
    v3EngineMetrics: {
      ...v3EngineMetrics,
      expectedRevenue: year1Revenue,
      totalVariableCosts: finalTotalCostAn1,
      netMargin: year1NetProfit,
    },
    employmentModel: selectedModel,
    employmentModelDetails: modelDetails,
    employmentFinancials: {
      ...modelFinancials,
      netProfitAn1: year1NetProfit,
    },
    cropVariant: (finalCropData as any)?.variant || 'Standard',
    preparationPlan: (finalCropData as any)?.preparationSteps || [
      'Défrichement et labour de fond',
      'Amendement organique (compost / fumier mûr)',
      'Piquetage, billonnage ou préparation des planches',
      "Installation et test du réseau d'irrigation",
    ],
    harvestDate: harvestDate.toLocaleDateString('fr-FR', { year: 'numeric', month: 'long' }),
  };
}

export async function calculateProjection(input: LegacyProjectionInput) {
  const country = input?.country ?? input?.pays ?? input?.countryName ?? '';
  const cropId = input?.cropId ?? input?.crop ?? input?.cultureId ?? input?.culture ?? '';
  const areaHectaresRaw =
    input?.areaHectares ?? input?.area ?? input?.areaHct ?? input?.surface_ha ?? input?.surface;
  const areaHectares = Number(areaHectaresRaw);
  return simulateProfitability({ country, cropId, areaHectares });
}

export default simulateProfitability;

export interface InvestorProfile {
  budget: number;
  riskTolerance: 'low' | 'medium' | 'high';
  horizonYears: number;
}

export const filterCropsByProfile = (
  allCrops: typeof crops,
  profile: InvestorProfile
): typeof crops => {
  return allCrops.filter((crop) => {
    if (crop.minBudgetRequired && profile.budget < crop.minBudgetRequired) return false;
    if (profile.riskTolerance === 'low' && (crop.riskLevel === 'high' || crop.riskLevel === 'very_high')) {
      return false;
    }
    if (profile.riskTolerance === 'medium' && crop.riskLevel === 'very_high') return false;
    if (crop.minInvestmentHorizon && profile.horizonYears < crop.minInvestmentHorizon) return false;
    if (profile.horizonYears < 5 && crop.category === 'perennial') return false;
    return true;
  });
};

export const getRecommendedCrops = (profile: InvestorProfile): typeof crops => {
  const filtered = filterCropsByProfile(crops, profile);
  type RiskLevel = 'low' | 'moderate' | 'high' | 'very_high';
  const riskPriority: Record<RiskLevel, number> = { low: 0, moderate: 1, high: 2, very_high: 3 };
  return filtered
    .sort((a, b) => riskPriority[(a.riskLevel || 'moderate') as RiskLevel] - riskPriority[(b.riskLevel || 'moderate') as RiskLevel])
    .slice(0, 3);
};
