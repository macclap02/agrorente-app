/**
 * multiCropAuditService.ts
 * Exécute le moteur financier (`simulateProfitability`) lot par lot,
 * mutualise les infrastructures partagées, chiffre les synergies élevage/végétal,
 * et construit le calendrier Gantt + la trésorerie mensuelle sur 12 mois.
 */

import { crops as allCrops } from '../data/crops';
import { simulateProfitability } from './calculationService';
import { getMarketSignalsForCountry } from './marketIntelligenceService';
import { isPerennialCrop } from './portfolioRecommenderService';
import { analyzeSelectedCropsInteractions, LEGUME_CROP_IDS } from './agroecologyService';
import { coproductsService } from './coproductsService';
import type { SoilType } from './cropSoilClimateMatcher';
import type {
  CompartmentAuditResult,
  ConsolidatedAuditResult,
  GanttBar,
  MonthlyCashflowPoint,
  ParcelCompartment,
} from '../types/multiCrop';

const MONTH_LABELS = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];

function estimateCycleDurationMonths(cropId: string, kind: ParcelCompartment['kind']): number {
  if (kind === 'pisciculture') return 6;
  if (kind === 'livestock') return cropId === 'poulet_chair' ? 2 : 12;
  if (isPerennialCrop(cropId)) return 12;
  const crop = allCrops.find((c) => c.id === cropId);
  const raw = (crop?.keyPoints?.cycle || '').toLowerCase();
  const daysMatch = raw.match(/(\d+)\s*(?:à|-)\s*(\d+)\s*j/) || raw.match(/(\d+)\s*j/);
  if (daysMatch) {
    const days = parseInt(daysMatch[daysMatch.length - 1], 10);
    return Math.max(2, Math.min(11, Math.round(days / 30)));
  }
  const monthsMatch = raw.match(/(\d+)\s*(?:à|-)\s*(\d+)\s*mois/) || raw.match(/(\d+)\s*mois/);
  if (monthsMatch) {
    return Math.max(2, Math.min(12, parseInt(monthsMatch[monthsMatch.length - 1], 10)));
  }
  return 4;
}

export async function runConsolidatedMultiCropAudit(params: {
  country: string;
  totalAreaHa: number;
  compartments: ParcelCompartment[];
  gps?: string;
  soilTexture?: SoilType;
  investorProfile?: 'low_cost' | 'standard' | 'institutional';
}): Promise<ConsolidatedAuditResult> {
  const { country, totalAreaHa, compartments, gps, soilTexture = 'limoneux', investorProfile = 'standard' } = params;
  const allCropIds = Array.from(
    new Set(
      compartments.flatMap((c) => [c.cropId, c.successionCropId, c.intercropId].filter(Boolean) as string[])
    )
  );
  const signals = await getMarketSignalsForCountry(country, allCropIds);

  const lotResults: CompartmentAuditResult[] = [];
  const gantt: GanttBar[] = [];
  const monthlyInflows = Array(12).fill(0);
  const monthlyOutflows = Array(12).fill(0);

  for (const lot of compartments) {
    const crop = allCrops.find((c) => c.id === lot.cropId);
    const signal = signals[lot.cropId];
    const simResult = await simulateProfitability({
      cropId: lot.cropId,
      areaHectares: lot.kind === 'crop' ? lot.areaHa : Math.max(0.25, lot.areaHa * 4),
      country,
      waterSource: lot.waterAccess,
      gpsCoordinates: gps,
      investorProfile,
    });

    const baseCapex = simResult.totalCost || 0;
    const baseRevenue = simResult.revenue || 0;
    const baseOpex = Math.max(0, baseRevenue - (simResult.netProfit || 0));

    // Bonus rotation (2e cycle sur le même lot — coût marginal réduit de 30 %, revenu estimé à 72 % d'un cycle plein)
    let rotationRevenueBonusFcfa = 0;
    let rotationOpex = 0;
    if (lot.successionCropId && lot.kind === 'crop') {
      const rotSim = await simulateProfitability({
        cropId: lot.successionCropId,
        areaHectares: lot.areaHa,
        country,
        waterSource: lot.waterAccess,
        gpsCoordinates: gps,
        investorProfile,
      });
      rotationRevenueBonusFcfa = Math.round((rotSim.revenue || 0) * 0.72);
      rotationOpex = Math.round((rotSim.totalCost || 0) * 0.65);
    }

    // Bonus intercalaire (années 1–3 sous jeune pérenne : occupe ~55 % des interlignes)
    let intercropRevenueBonusFcfa = 0;
    let intercropOpex = 0;
    if (lot.intercropId && lot.kind === 'crop') {
      const interSim = await simulateProfitability({
        cropId: lot.intercropId,
        areaHectares: Math.max(0.05, lot.areaHa * 0.55),
        country,
        waterSource: lot.waterAccess,
        gpsCoordinates: gps,
        investorProfile,
      });
      intercropRevenueBonusFcfa = Math.round((interSim.revenue || 0) * 0.85);
      intercropOpex = Math.round((interSim.totalCost || 0) * 0.75);
    }

    const effectiveAnnualRevenueFcfa = Math.round(baseRevenue + rotationRevenueBonusFcfa + intercropRevenueBonusFcfa);
    const totalLotOpex = Math.round(baseOpex + rotationOpex + intercropOpex);
    const effectiveAnnualProfitFcfa = effectiveAnnualRevenueFcfa - totalLotOpex;

    lotResults.push({
      compartment: lot,
      cropName: crop?.name || lot.cropId,
      simResult,
      signal,
      rotationRevenueBonusFcfa,
      intercropRevenueBonusFcfa,
      effectiveAnnualRevenueFcfa,
      effectiveAnnualProfitFcfa,
      effectiveCapexFcfa: Math.round(baseCapex),
      revenueSharePercent: 0, // rempli après consolidation
    });

    // Gantt + Trésorerie mensuelle
    const duration = estimateCycleDurationMonths(lot.cropId, lot.kind);
    const startIdx = Math.max(0, Math.min(11, (lot.startMonth || 1) - 1));
    const harvestMonth = ((startIdx + duration - 1) % 12) + 1;
    const harvestMonths =
      lot.kind === 'livestock' && lot.cropId === 'poules_pondeuses'
        ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
        : [harvestMonth, ((harvestMonth) % 12) + 1];

    gantt.push({
      compartmentId: lot.id,
      label: lot.label,
      cropName: crop?.name || lot.cropId,
      kind: lot.kind,
      startMonth: lot.startMonth || 1,
      durationMonths: duration,
      harvestMonths,
    });

    // Décaissements : démarrage (50 % de l'OpEx au mois de semis, le reste étalé sur le cycle)
    monthlyOutflows[startIdx] += Math.round(baseOpex * 0.45);
    const spreadOut = Math.round((baseOpex * 0.55) / Math.max(1, duration));
    for (let k = 0; k < duration; k++) {
      monthlyOutflows[(startIdx + k) % 12] += spreadOut;
    }

    // Encaissements : répartis sur les mois de récolte et pondérés par la saisonnalité marché
    const perHarvestRev = baseRevenue / harvestMonths.length;
    harvestMonths.forEach((m) => {
      const seasonMult = signal?.seasonalityIndex?.[m - 1] || 1;
      monthlyInflows[m - 1] += Math.round(perHarvestRev * Math.min(1.3, Math.max(0.85, seasonMult)));
    });

    if (lot.successionCropId) {
      const rotCrop = allCrops.find((c) => c.id === lot.successionCropId);
      const rotStart = ((startIdx + duration) % 12) + 1;
      const rotDur = estimateCycleDurationMonths(lot.successionCropId, 'crop');
      const rotHarvest = ((rotStart - 1 + rotDur - 1) % 12) + 1;
      gantt.push({
        compartmentId: `${lot.id}-rot`,
        label: `${lot.label} (2e cycle)`,
        cropName: rotCrop?.name || lot.successionCropId,
        kind: 'crop',
        startMonth: rotStart,
        durationMonths: rotDur,
        harvestMonths: [rotHarvest],
        isRotation: true,
      });
      monthlyOutflows[rotStart - 1] += rotationOpex;
      monthlyInflows[rotHarvest - 1] += rotationRevenueBonusFcfa;
    }

    if (lot.intercropId) {
      const interCrop = allCrops.find((c) => c.id === lot.intercropId);
      const interDur = estimateCycleDurationMonths(lot.intercropId, 'crop');
      const interHarvest = ((startIdx + interDur - 1) % 12) + 1;
      gantt.push({
        compartmentId: `${lot.id}-inter`,
        label: `${lot.label} (intercalaire)`,
        cropName: interCrop?.name || lot.intercropId,
        kind: 'crop',
        startMonth: lot.startMonth || 1,
        durationMonths: interDur,
        harvestMonths: [interHarvest],
        isIntercrop: true,
      });
      monthlyOutflows[startIdx] += intercropOpex;
      monthlyInflows[interHarvest - 1] += intercropRevenueBonusFcfa;
    }
  }

  // Mutualisation des infrastructures partagées (forage, clôture, magasin : comptés une seule fois)
  const rawCapexFcfa = lotResults.reduce((s, r) => s + r.effectiveCapexFcfa, 0);
  const sharedInfrastructureItems: string[] = [];
  let sharedInfrastructureSavingsFcfa = 0;

  if (lotResults.length >= 2) {
    const duplicateFactor = Math.min(0.22, (lotResults.length - 1) * 0.08);
    sharedInfrastructureSavingsFcfa = Math.round(rawCapexFcfa * duplicateFactor);
    sharedInfrastructureItems.push('Forage / pompage mutualisé entre tous les lots');
    sharedInfrastructureItems.push('Clôture périmétrique unique de la parcelle');
    if (lotResults.length >= 3) {
      sharedInfrastructureItems.push('Magasin de stockage & outillage mutualisés');
    }
  }
  const consolidatedCapexFcfa = Math.max(0, rawCapexFcfa - sharedInfrastructureSavingsFcfa);

  // Synergies élevage / pisciculture / légumineuses / agroforesterie / 3 sœurs
  const hasFish = compartments.some((c) => c.kind === 'pisciculture');
  const hasLivestock = compartments.some((c) => c.kind === 'livestock');
  const hasVeg = compartments.some((c) => c.kind === 'crop' && !isPerennialCrop(c.cropId));
  const hasLegumeOrGrain = compartments.some((c) =>
    ['mais', 'soja', 'niebe', 'arachide', 'pois_angole', 'pois_chiche', 'riz'].includes(c.cropId)
  );
  const hasLegumeIntercrop = compartments.some((c) => Boolean(c.intercropId && LEGUME_CROP_IDS.has(c.intercropId)));

  const agroecologyReport = analyzeSelectedCropsInteractions(allCropIds, soilTexture);

  const synergyNotes: string[] = [];
  let synergyRate = 0;
  if (hasFish && hasVeg) {
    synergyRate += 0.1;
    synergyNotes.push('Effluents piscicoles → ferti-irrigation gratuite sur les lots maraîchers (-18 % engrais)');
  }
  if (hasLivestock && hasVeg) {
    synergyRate += 0.07;
    synergyNotes.push('Fumure organique d’élevage → réduction des achats d’amendements (-12 % intrants)');
  }
  if ((hasFish || hasLivestock) && hasLegumeOrGrain) {
    synergyRate += 0.08;
    synergyNotes.push('Sons & tourteaux (maïs/soja/niébé) → formulation locale d’aliment (-15 % poste aliment)');
  }
  if (hasLegumeIntercrop) {
    synergyRate += 0.08;
    synergyNotes.push(
      `Agroforesterie Arbres + Légumineuse → fixe ~${Math.max(50, agroecologyReport.estimatedNitrogenKgHa)} kg N/ha, enrichit le sol (-25 à -35 % engrais azotés) et couvre les charges dès l’année 1`
    );
  } else if (compartments.some((c) => Boolean(c.intercropId))) {
    synergyNotes.push('Culture intercalaire sous pérenne → couvre les charges dès l’année 1 (privilégiez une légumineuse pour fixer l’azote)');
  }
  if (agroecologyReport.threeSisters.isComplete) {
    synergyRate += 0.07;
    synergyNotes.push(
      'Dynamique des 3 Sœurs complète (Tuteur + Grimpante azote + Couvre-sol) → -30 % évaporation, désherbage naturel et autonomie azotée'
    );
  }
  if (agroecologyReport.activeSynergies.length > 0) {
    const topSyn = agroecologyReport.activeSynergies[0];
    synergyNotes.push(`Association compagne active (${topSyn.cropAName} + ${topSyn.cropBName}) → ${topSyn.reason}`);
  }

  // Valorisations distillation / eau-de-vie (benchmark mondial) pour les cultures retenues
  const distillationOpportunities = allCropIds
    .flatMap((cid) => {
      const cropName = allCrops.find((c) => c.id === cid)?.name || cid;
      return coproductsService.getDistillationOptionsForCrop(cid).map((option) => ({
        cropId: cid,
        cropName,
        option,
      }));
    });

  const consolidatedAnnualRevenueFcfa = lotResults.reduce((s, r) => s + r.effectiveAnnualRevenueFcfa, 0);
  const rawAnnualOpex = lotResults.reduce(
    (s, r) => s + (r.effectiveAnnualRevenueFcfa - r.effectiveAnnualProfitFcfa),
    0
  );
  const synergyOpexSavingsFcfa = Math.round(rawAnnualOpex * Math.min(0.28, synergyRate));
  const consolidatedAnnualOpexFcfa = Math.max(0, rawAnnualOpex - synergyOpexSavingsFcfa);
  const consolidatedAnnualProfitFcfa = consolidatedAnnualRevenueFcfa - consolidatedAnnualOpexFcfa;
  const consolidatedRoiPercent =
    consolidatedCapexFcfa > 0 ? Math.round((consolidatedAnnualProfitFcfa / consolidatedCapexFcfa) * 100) : 0;

  // Parts de chiffre d'affaires & indice de concentration
  let maxDep = 0;
  lotResults.forEach((r) => {
    r.revenueSharePercent =
      consolidatedAnnualRevenueFcfa > 0
        ? Math.round((r.effectiveAnnualRevenueFcfa / consolidatedAnnualRevenueFcfa) * 100)
        : 0;
    if (r.revenueSharePercent > maxDep) maxDep = r.revenueSharePercent;
  });

  const concentrationWarning =
    lotResults.length >= 2 && maxDep > 65
      ? `Attention : un seul lot représente ${maxDep} % de votre chiffre d'affaires. Envisagez de rééquilibrer les surfaces pour lisser le risque de marché.`
      : undefined;

  let cumulative = -Math.round(consolidatedCapexFcfa * 0.35); // tranche initiale d'installation
  const monthlyCashflow: MonthlyCashflowPoint[] = MONTH_LABELS.map((label, idx) => {
    const net = monthlyInflows[idx] - monthlyOutflows[idx];
    cumulative += net;
    return {
      month: idx + 1,
      label,
      inflows: monthlyInflows[idx],
      outflows: monthlyOutflows[idx],
      net,
      cumulative,
    };
  });

  const isLiveMarketData = Object.values(signals).some((s) => s?.isLive);
  const marketUpdatedAt = Object.values(signals)[0]?.updatedAt || new Date().toISOString().slice(0, 10);

  return {
    country,
    totalAreaHa,
    compartments: lotResults,
    rawCapexFcfa,
    sharedInfrastructureSavingsFcfa,
    sharedInfrastructureItems,
    consolidatedCapexFcfa,
    synergyOpexSavingsFcfa,
    synergyNotes,
    consolidatedAnnualRevenueFcfa,
    consolidatedAnnualOpexFcfa,
    consolidatedAnnualProfitFcfa,
    consolidatedRoiPercent,
    maxSingleCropDependencyPercent: maxDep,
    concentrationWarning,
    gantt,
    monthlyCashflow,
    isLiveMarketData,
    marketUpdatedAt,
    agroecologyReport,
    distillationOpportunities,
  };
}
