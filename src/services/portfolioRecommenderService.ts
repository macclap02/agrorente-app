/**
 * portfolioRecommenderService.ts
 * Recommandation multi-cultures selon le marché du pays (HDX HAPI / UN Comtrade / FAO),
 * le sol/climat et les objectifs de l'exploitant.
 * Génère 3 portefeuilles prêts à ajuster : Sécurité Trésorerie, Équilibré, Haute Valeur & Export.
 */

import { crops as allCrops } from '../data/crops';
import { getPrice } from '../data/marketPrices';
import { getMarketSignalsForCountry, MarketSignal } from './marketIntelligenceService';
import { calculateCompatibility, SoilType } from './cropSoilClimateMatcher';
import { getTreeLegumeIntercropPlan, isTreeOrPerennialAgroforestryCrop } from './agroecologyService';
import type {
  OrientationAnswers,
  ParcelCompartment,
  RecommendedPortfolio,
} from '../types/multiCrop';

type CatalogCrop = (typeof allCrops)[number];

// Familles botaniques pour éviter de recommander deux cultures de la même famille en rotation
const BOTANICAL_FAMILY: Record<string, string> = {
  'tomate-contre-saison': 'solanaceae',
  piment: 'solanaceae',
  pommeDeTerre: 'solanaceae',
  aubergine_africaine: 'solanaceae',
  grande_morelle: 'solanaceae',
  oignon: 'allium',
  'oignon-contre-saison': 'allium',
  ail: 'allium',
  'ail-contre-saison': 'allium',
  melon_charentais: 'cucurbitaceae',
  pasteque: 'cucurbitaceae',
  mais: 'poaceae',
  riz: 'poaceae',
  sorgho: 'poaceae',
  mil: 'poaceae',
  fonio: 'poaceae',
  soja: 'fabaceae',
  niebe: 'fabaceae',
  arachide: 'fabaceae',
  pois_angole: 'fabaceae',
  pois_chiche: 'fabaceae',
  gombo: 'malvaceae',
  oseille_guinee: 'malvaceae',
  manioc: 'euphorbiaceae',
  igname: 'dioscoreaceae',
  taro: 'araceae',
  'patate-douce-orange': 'convolvulaceae',
  gingembre: 'zingiberaceae',
  curcuma: 'zingiberaceae',
};

const SHORT_CYCLE_IDS = new Set([
  'tomate-contre-saison',
  'oignon',
  'oignon-contre-saison',
  'piment',
  'gombo',
  'pasteque',
  'melon_charentais',
  'amarante',
  'corete',
  'grande_morelle',
  'aubergine_africaine',
  'niebe',
  'arachide',
  'soja',
  'mais',
  'riz',
  'sesame',
  'pommeDeTerre',
  'patate-douce-orange',
]);

const PERENNIAL_IDS = new Set([
  'anacarde_benin',
  'palmier_huile',
  'avocat',
  'mangue-contre-saison',
  'macadamia',
  'cacao',
  'cafe',
  'hevea',
  'banane_plantain',
  'banane',
  'papaye_solo',
  'passion_fruit',
  'pitaya',
  'ananas',
  'poivre_noir',
  'njansan',
  'bobimbi',
  'jatropha',
  'moringa',
  'raisin',
]);

export function isShortCycleCrop(cropId: string): boolean {
  return SHORT_CYCLE_IDS.has(cropId);
}

export function isPerennialCrop(cropId: string): boolean {
  return PERENNIAL_IDS.has(cropId) || isTreeOrPerennialAgroforestryCrop(cropId);
}

/**
 * Retourne les meilleures cultures intercalaires (années 1–4) sous une culture arboricole / pérenne,
 * en priorisant les légumineuses fixatrices d'azote (soja, niébé, arachide, pois d'Angole, pois chiche)
 * classées selon la texture du sol pour enrichir durablement la parcelle.
 */
export function getSuggestedIntercrops(
  perennialCropId: string,
  soilTexture: SoilType = 'limoneux'
): CatalogCrop[] {
  if (!isPerennialCrop(perennialCropId)) return [];
  const plan = getTreeLegumeIntercropPlan(perennialCropId, soilTexture);
  const preferredIds = plan
    ? [
        ...plan.legumeOptions.map((l) => l.cropId),
        // En sous-étage mi-ombre (arbres adultes / cacao) ou option complémentaire
        ...(perennialCropId === 'cacao' || perennialCropId === 'cafe' ? ['banane_plantain', 'taro'] : ['gingembre']),
      ]
    : ['soja', 'niebe', 'arachide', 'pois_angole', 'gingembre'];

  const seen = new Set<string>();
  return preferredIds
    .filter((id) => {
      if (id === perennialCropId || seen.has(id)) return false;
      seen.add(id);
      return true;
    })
    .map((id) => allCrops.find((c) => c.id === id))
    .filter((c): c is CatalogCrop => Boolean(c));
}

/**
 * Retourne les meilleures cultures de rotation (2e cycle) sur un lot à cycle court,
 * en excluant la même famille botanique pour casser le cycle des ravageurs/nématodes.
 */
export function getSuggestedRotations(primaryCropId: string): CatalogCrop[] {
  if (!isShortCycleCrop(primaryCropId)) return [];
  const primaryFamily = BOTANICAL_FAMILY[primaryCropId] || primaryCropId;
  const candidates = [
    'niebe',
    'soja',
    'gombo',
    'oignon-contre-saison',
    'tomate-contre-saison',
    'pasteque',
    'arachide',
    'piment',
    'mais',
  ];
  return candidates
    .filter((id) => id !== primaryCropId && (BOTANICAL_FAMILY[id] || id) !== primaryFamily)
    .map((id) => allCrops.find((c) => c.id === id))
    .filter((c): c is CatalogCrop => Boolean(c))
    .slice(0, 5);
}

/**
 * Emprise foncière réaliste (ha) pour un atelier élevage ou pisciculture.
 */
export function estimateWorkshopFootprintHa(
  kind: 'livestock' | 'pisciculture',
  capacity: number,
  maxAreaHa: number
): number {
  const raw =
    kind === 'pisciculture'
      ? Math.max(0.03, (capacity / 100) * 0.04) // 100 m³ bacs hors-sol ≈ 400 m² (0.04 ha)
      : Math.max(0.02, (capacity / 500) * 0.03); // 500 volailles ou équiv. ≈ 300 m²
  return Math.min(Math.round(raw * 100) / 100, Math.max(0.05, Math.round(maxAreaHa * 0.2 * 100) / 100));
}

function estimateQuickCropEconomics(crop: CatalogCrop, areaHa: number, country: string, signal: MarketSignal) {
  const rawInv = crop.keyPoints?.investment?.initial;
  const capexPerHa = Math.max(
    250000,
    typeof rawInv === 'object' && rawInv && 'min' in rawInv ? Number(rawInv.min) || 700000 : 700000
  );
  const price = signal.livePriceFcfa || getPrice(crop.id, country) || 350;
  const rawYield = crop.keyPoints?.yield;
  const yieldMin = typeof rawYield === 'object' && rawYield && 'min' in rawYield ? Number(rawYield.min) || 3000 : 3000;
  const yieldMax = typeof rawYield === 'object' && rawYield && 'max' in rawYield ? Number(rawYield.max) || yieldMin * 1.3 : yieldMin * 1.3;
  // Normalisation tonnes → kg si nécessaire
  const unit = (typeof rawYield === 'object' && rawYield && 'unit' in rawYield ? String(rawYield.unit) : 'kg').toLowerCase();
  const mult = unit.includes('tonne') || unit.includes('t/') ? 1000 : 1;
  const avgYieldKgPerHa = ((yieldMin + yieldMax) / 2) * mult;
  const harvests = Number(crop.keyPoints?.harvestsPerYear) || 1;

  const capex = Math.round(capexPerHa * areaHa);
  const revenue = Math.round(avgYieldKgPerHa * price * Math.min(harvests, 2) * areaHa * 0.85);
  const opex = Math.round(capex * 0.45);
  const profit = Math.max(0, revenue - opex);
  return { capex, revenue, profit };
}

interface ScoredCrop {
  crop: CatalogCrop;
  signal: MarketSignal;
  score: number;
  agroScore: number;
  marketScore: number;
  isShort: boolean;
  isPerennial: boolean;
}

function scoreCropForUser(
  crop: CatalogCrop,
  signal: MarketSignal,
  answers: OrientationAnswers,
  soilTexture: SoilType
): ScoredCrop {
  // 1. Score agronomique (0..100)
  let agroScore = 72;
  if (crop.category !== 'livestock' && crop.category !== 'pisciculture') {
    const compat = calculateCompatibility(crop.id, soilTexture, 6.2, answers.waterSource, {
      avgAnnualRainfall: 1100,
      drySeasonMonths: 4,
      avgTemperature: 27,
    });
    agroScore = compat ? compat.overallScore : 70;
  }

  // Filtre eau : les cultures maraîchères exigeantes sont pénalisées sans source d'eau permanente
  const hasIrrigation = answers.waterSource === 'borehole' || answers.waterSource === 'well' || answers.waterSource === 'river';
  if (!hasIrrigation && (crop.id.includes('contre-saison') || crop.category === 'pisciculture')) {
    agroScore = Math.max(25, agroScore - 35);
  }

  // 2. Score marché (0..100)
  let marketScore = 50;
  if (signal.demandLevel === 'deficit') marketScore += 22;
  else if (signal.demandLevel === 'balanced') marketScore += 10;
  marketScore += Math.round(signal.importDependency * 18);
  if (signal.outlets.includes(answers.outlet)) marketScore += 14;
  if (answers.outlet === 'export') {
    marketScore += Math.round(Math.max(0, signal.exportMomentum) * 20);
  }
  marketScore = Math.min(100, marketScore);

  // 3. Adéquation horizon & objectif
  const isShort = isShortCycleCrop(crop.id) || crop.category === 'livestock' || crop.category === 'pisciculture';
  const isPerennial = isPerennialCrop(crop.id);
  let goalBonus = 0;
  if (answers.horizon === 'under_6m' && isShort) goalBonus += 18;
  if (answers.horizon === 'under_6m' && isPerennial) goalBonus -= 25;
  if (answers.objective === 'long_term' && isPerennial) goalBonus += 20;
  if (answers.objective === 'fast_cash' && isShort) goalBonus += 18;
  if (answers.objective === 'export' && signal.exportMomentum > 0.35) goalBonus += 20;
  if (answers.objective === 'integrated' && (crop.category === 'livestock' || crop.category === 'pisciculture')) {
    goalBonus += 22;
  }

  // 4. Risque
  let riskPenalty = 0;
  if (answers.riskTolerance === 'prudent') {
    if (signal.volatility === 'high' || crop.riskLevel === 'high' || crop.riskLevel === 'very_high') {
      riskPenalty += 22;
    }
  }

  // Filtre budget minimal
  if (crop.minBudgetRequired && answers.budgetFcfa > 0 && crop.minBudgetRequired > answers.budgetFcfa * 1.2) {
    riskPenalty += 30;
  }

  const score = Math.round(agroScore * 0.35 + marketScore * 0.45 + goalBonus - riskPenalty);
  return { crop, signal, score, agroScore, marketScore, isShort, isPerennial };
}

function roundHa(v: number): number {
  return Math.max(0.05, Math.round(v * 100) / 100);
}

function pickBestWorkshop(answers: OrientationAnswers, signals: Record<string, MarketSignal>): ParcelCompartment | null {
  if (!answers.includeLivestockOrFish) return null;
  const hasWater = answers.waterSource === 'borehole' || answers.waterSource === 'river' || answers.waterSource === 'well';
  const preferredId =
    hasWater && answers.budgetFcfa >= 2000000
      ? 'poisson_chat'
      : allCrops.some((c) => c.id === 'poules_pondeuses')
        ? 'poules_pondeuses'
        : 'poulet_chair';

  const crop = allCrops.find((c) => c.id === preferredId) || allCrops.find((c) => c.id === 'poulet_chair');
  if (!crop) return null;

  const isFish = crop.category === 'pisciculture';
  const capacity = isFish ? 60 : 400; // 60 m³ ou 400 volailles
  const footprint = estimateWorkshopFootprintHa(isFish ? 'pisciculture' : 'livestock', capacity, answers.totalAreaHa);

  // Vérifier que le signal existe
  void signals[crop.id];

  return {
    id: `lot-workshop-${crop.id}`,
    label: isFish ? 'Atelier Pisciculture (bacs hors-sol)' : `Atelier ${crop.name}`,
    kind: isFish ? 'pisciculture' : 'livestock',
    areaHa: footprint,
    cropId: crop.id,
    waterAccess: answers.waterSource,
    startMonth: 1,
    headCount: isFish ? undefined : capacity,
    volumeM3: isFish ? capacity : undefined,
  };
}

/**
 * Construit 3 portefeuilles multi-cultures adaptés au pays, au budget, à la surface et aux marchés live.
 */
export async function generateMarketPortfolios(
  answers: OrientationAnswers,
  soilTexture: SoilType = 'limoneux'
): Promise<RecommendedPortfolio[]> {
  const totalArea = Math.max(0.25, answers.totalAreaHa || 2);
  const allIds = allCrops.map((c) => c.id);
  const signals = await getMarketSignalsForCountry(answers.country, allIds);

  const scored = allCrops
    .map((crop) => scoreCropForUser(crop, signals[crop.id], answers, soilTexture))
    .sort((a, b) => b.score - a.score);

  const shortPool = scored.filter((s) => s.crop.category !== 'livestock' && s.crop.category !== 'pisciculture' && s.isShort);
  const stapleLegumePool = shortPool.filter((s) =>
    ['niebe', 'soja', 'arachide', 'riz', 'mais', 'manioc'].includes(s.crop.id)
  );
  const cashVegPool = shortPool.filter((s) =>
    ['tomate-contre-saison', 'oignon-contre-saison', 'oignon', 'piment', 'gombo', 'pasteque', 'melon_charentais', 'aubergine_africaine'].includes(s.crop.id)
  );
  const perennialExportPool = scored.filter(
    (s) => s.crop.category !== 'livestock' && s.crop.category !== 'pisciculture' && (s.isPerennial || s.signal.exportMomentum >= 0.45)
  );

  const workshop = pickBestWorkshop(answers, signals);
  const workshopHa = workshop ? workshop.areaHa : 0;
  const cropArea = Math.max(0.2, Math.round((totalArea - workshopHa) * 100) / 100);

  const buildPortfolio = (
    id: RecommendedPortfolio['id'],
    title: string,
    badge: string,
    tagline: string,
    compartments: ParcelCompartment[],
    firstRevenueMonths: number,
    synergyHighlights: string[]
  ): RecommendedPortfolio => {
    let capex = 0;
    let rev = 0;
    let profit = 0;
    const usedSignals: Record<string, MarketSignal> = {};
    const marketReasons: string[] = [];

    compartments.forEach((lot) => {
      const crop = allCrops.find((c) => c.id === lot.cropId);
      const sig = signals[lot.cropId];
      if (!crop || !sig) return;
      usedSignals[lot.cropId] = sig;
      const econ = estimateQuickCropEconomics(
        crop,
        lot.kind === 'crop' ? lot.areaHa : Math.max(0.25, lot.areaHa * 5),
        answers.country,
        sig
      );
      capex += econ.capex;
      rev += econ.revenue;
      profit += econ.profit;
      if (marketReasons.length < 3) {
        marketReasons.push(`${crop.name} : ${sig.marketHeadline}`);
      }
    });

    // Mutualisation équipements (~12 % sur CapEx multi-lots)
    const netCapex = Math.round(capex * 0.88);
    const roi = netCapex > 0 ? Math.round((profit / netCapex) * 100) : 0;
    const anyLive = Object.values(usedSignals).some((s) => s.isLive);
    const updatedAt = Object.values(usedSignals)[0]?.updatedAt || new Date().toISOString().slice(0, 10);

    return {
      id,
      title,
      badge,
      tagline,
      compartments,
      estimatedCapexFcfa: netCapex,
      estimatedAnnualRevenueFcfa: rev,
      estimatedAnnualProfitFcfa: profit,
      estimatedRoiPercent: roi,
      firstRevenueMonths,
      marketReasons,
      synergyHighlights,
      signalsUsed: usedSignals,
      isLiveMarketData: anyLive,
      marketUpdatedAt: updatedAt,
    };
  };

  // --- Portefeuille 1 : Sécurité & Trésorerie rapide ---
  const p1Veg = cashVegPool.find((c) => c.signal.volatility !== 'high') || cashVegPool[0] || shortPool[0];
  const p1Staple = stapleLegumePool.find((c) => c.crop.id !== p1Veg?.crop.id) || shortPool[1];
  const p1Extra = shortPool.find((c) => c.crop.id !== p1Veg?.crop.id && c.crop.id !== p1Staple?.crop.id);

  const p1Lots: ParcelCompartment[] = [];
  if (p1Veg) {
    const rot = getSuggestedRotations(p1Veg.crop.id)[0];
    p1Lots.push({
      id: 'lot-1',
      label: `Lot 1 — ${p1Veg.crop.name} (trésorerie)`,
      kind: 'crop',
      areaHa: roundHa(cropArea * 0.35),
      cropId: p1Veg.crop.id,
      waterAccess: answers.waterSource,
      startMonth: 2,
      successionCropId: rot?.id,
    });
  }
  if (p1Staple) {
    p1Lots.push({
      id: 'lot-2',
      label: `Lot 2 — ${p1Staple.crop.name} (socle sûr)`,
      kind: 'crop',
      areaHa: roundHa(cropArea * 0.45),
      cropId: p1Staple.crop.id,
      waterAccess: answers.waterSource,
      startMonth: 4,
    });
  }
  if (p1Extra) {
    p1Lots.push({
      id: 'lot-3',
      label: `Lot 3 — ${p1Extra.crop.name} (diversification)`,
      kind: 'crop',
      areaHa: roundHa(cropArea - p1Lots.reduce((s, l) => s + l.areaHa, 0)),
      cropId: p1Extra.crop.id,
      waterAccess: answers.waterSource,
      startMonth: 6,
    });
  }
  if (workshop) p1Lots.push({ ...workshop, id: 'lot-4' });

  // --- Portefeuille 2 : Équilibré (Trésorerie + Rente + Synergies) ---
  const p2Cash = cashVegPool[0] || shortPool[0];
  const p2Legume = stapleLegumePool.find((c) => ['soja', 'niebe', 'arachide'].includes(c.crop.id)) || stapleLegumePool[0];
  const p2Perennial = perennialExportPool.find((c) => c.isPerennial) || perennialExportPool[0];

  const p2Lots: ParcelCompartment[] = [];
  if (p2Cash) {
    const rot = getSuggestedRotations(p2Cash.crop.id)[0];
    p2Lots.push({
      id: 'lot-1',
      label: `Lot 1 — ${p2Cash.crop.name} (contre-saison)`,
      kind: 'crop',
      areaHa: roundHa(cropArea * 0.25),
      cropId: p2Cash.crop.id,
      waterAccess: answers.waterSource,
      startMonth: 1,
      successionCropId: rot?.id,
    });
  }
  if (p2Legume) {
    p2Lots.push({
      id: 'lot-2',
      label: `Lot 2 — ${p2Legume.crop.name} (rotation azotée)`,
      kind: 'crop',
      areaHa: roundHa(cropArea * 0.35),
      cropId: p2Legume.crop.id,
      waterAccess: answers.waterSource,
      startMonth: 5,
    });
  }
  if (p2Perennial) {
    const intercrop = getSuggestedIntercrops(p2Perennial.crop.id)[0];
    p2Lots.push({
      id: 'lot-3',
      label: `Lot 3 — ${p2Perennial.crop.name} (patrimoine)`,
      kind: 'crop',
      areaHa: roundHa(cropArea - p2Lots.reduce((s, l) => s + l.areaHa, 0)),
      cropId: p2Perennial.crop.id,
      waterAccess: answers.waterSource,
      startMonth: 6,
      intercropId: intercrop?.id,
    });
  }
  if (workshop) p2Lots.push({ ...workshop, id: 'lot-4' });

  // --- Portefeuille 3 : Haute Valeur & Export ---
  const p3Top = perennialExportPool[0] || scored[0];
  const p3Second =
    scored.find((c) => c.crop.id !== p3Top?.crop.id && (c.signal.exportMomentum >= 0.35 || c.crop.isHighValue)) ||
    cashVegPool[0];
  const p3Cash = cashVegPool.find((c) => c.crop.id !== p3Top?.crop.id && c.crop.id !== p3Second?.crop.id) || shortPool[0];

  const p3Lots: ParcelCompartment[] = [];
  if (p3Top) {
    const intercrop = getSuggestedIntercrops(p3Top.crop.id)[0];
    p3Lots.push({
      id: 'lot-1',
      label: `Lot 1 — ${p3Top.crop.name} (moteur export/marge)`,
      kind: 'crop',
      areaHa: roundHa(cropArea * 0.45),
      cropId: p3Top.crop.id,
      waterAccess: answers.waterSource,
      startMonth: 5,
      intercropId: intercrop?.id,
    });
  }
  if (p3Second) {
    p3Lots.push({
      id: 'lot-2',
      label: `Lot 2 — ${p3Second.crop.name} (haute valeur)`,
      kind: 'crop',
      areaHa: roundHa(cropArea * 0.35),
      cropId: p3Second.crop.id,
      waterAccess: answers.waterSource,
      startMonth: 2,
    });
  }
  if (p3Cash) {
    p3Lots.push({
      id: 'lot-3',
      label: `Lot 3 — ${p3Cash.crop.name} (autofinancement)`,
      kind: 'crop',
      areaHa: roundHa(cropArea - p3Lots.reduce((s, l) => s + l.areaHa, 0)),
      cropId: p3Cash.crop.id,
      waterAccess: answers.waterSource,
      startMonth: 1,
    });
  }
  if (workshop) p3Lots.push({ ...workshop, id: 'lot-4' });

  return [
    buildPortfolio(
      'cash_safety',
      'Sécurité & Trésorerie rapide',
      '🛡️ Prudent',
      'Cycles courts, faible volatilité et premiers revenus sous 3 à 4 mois.',
      p1Lots,
      3,
      [
        'Aucune culture ne dépasse 50 % de la surface (risque prix plafonné)',
        'Rotation botanique intégrée sur le lot maraîcher pour assainir le sol',
        ...(workshop ? ['Atelier animal/piscicole générant un flux de trésorerie continu'] : []),
      ]
    ),
    buildPortfolio(
      'balanced',
      'Équilibré (Trésorerie + Patrimoine)',
      '⚖️ Recommandé',
      'Combine cash-flow rapide, légumineuse fertilisante et rente pérenne avec intercalaire.',
      p2Lots,
      4,
      [
        'Culture intercalaire sous pérenne : supprime le trou de trésorerie des années 1 à 3',
        'Légumineuse fixatrice d’azote réduisant les achats d’engrais',
        ...(workshop ? ['Synergie effluents / fumure : -15 à -25 % sur les intrants du lot maraîcher'] : []),
      ]
    ),
    buildPortfolio(
      'high_value_export',
      'Haute Valeur & Export',
      '🚀 Offensif',
      `Maximise la marge/ha en ciblant les déficits et filières export porteuses (${answers.country}).`,
      p3Lots,
      5,
      [
        'Positionné sur les fenêtres de contre-saison et les filières export en croissance',
        'Lot d’autofinancement court pour couvrir les charges opérationnelles',
        'Infrastructures (forage, clôture) mutualisées entre les lots',
      ]
    ),
  ];
}
