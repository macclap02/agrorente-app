import {
  ClimateData,
  SoilProfile,
  CropModel,
  ParcelCosts,
  PersonaType,
  PersonaConfig,
  SimulationResult,
} from './types';
import { ClimateEngine } from './climate';
import { SoilEngine } from './soil';
import { PhenologyEngine } from './phenology';
import { EconomicsEngine } from './economics';
import { PersonaEngine } from './personas';

export interface SimulationParams {
  climate: ClimateData;
  soil: SoilProfile;
  crop: CropModel;
  costs: ParcelCosts;
  persona: PersonaType;
  personaConfig: PersonaConfig;
  cropPricePerKg: number;
  areaHectares?: number;
  isIrrigated?: boolean;
  cyclesPerYear?: number;
  postHarvestLossFactor?: number;
}

export class SimulationEngineV3 {
  static run(params: SimulationParams): SimulationResult {
    const {
      climate,
      soil,
      crop,
      costs,
      persona,
      personaConfig,
      cropPricePerKg,
      areaHectares = 1,
      isIrrigated = false,
      cyclesPerYear = 1,
      postHarvestLossFactor = 0.12,
    } = params;

    const safeArea = Math.max(0.05, areaHectares);
    const daysToSimulate = Math.max(1, climate.dailyTempMaxC.length);

    let currentSoilWaterMm = soil.fieldCapacityMm;
    let accumulatedGdd = 0;

    let totalWaterStressPenalty = 0;
    let totalThermalStressPenalty = 0;

    for (let day = 0; day < daysToSimulate; day++) {
      const tMax = climate.dailyTempMaxC[day];
      const tMin = climate.dailyTempMinC[day];
      const rain = climate.dailyRainfallMm[day];
      const et0 = climate.dailyEt0Mm[day];

      const dailyGdd = PhenologyEngine.calculateDailyGdd(tMin, tMax, crop.baseTempC, crop.maxTempC);
      accumulatedGdd += dailyGdd;
      const currentStage = PhenologyEngine.getCurrentStage(accumulatedGdd, crop.stages);
      const kc = currentStage ? currentStage.kc : 1.0;

      // En parcelle irriguée (forage, rivière, puits), l'apport couvre au moins 95% de l'ETc
      const effectiveWaterInMm = isIrrigated ? Math.max(rain, et0 * kc * 0.98) : rain;

      const waterSim = ClimateEngine.calculateDailyWaterBalance(
        effectiveWaterInMm,
        et0,
        kc,
        currentSoilWaterMm,
        soil.waterHoldingCapacityMm
      );
      currentSoilWaterMm = waterSim.newSoilWaterMm;

      if (waterSim.waterStressIndex < 1.0) {
        totalWaterStressPenalty += 1.0 - waterSim.waterStressIndex;
      }

      const thermalStress = PhenologyEngine.calculateThermalStress(
        tMax,
        tMin,
        crop.optimalTempMinC,
        crop.optimalTempMaxC
      );
      if (thermalStress < 1.0) {
        totalThermalStressPenalty += 1.0 - thermalStress;
      }
    }

    // Conversion réaliste des jours de stress cumulés (proportionnelle à la durée du cycle, plafonnée à 55%)
    const waterStressRatio = totalWaterStressPenalty / daysToSimulate;
    const thermalStressRatio = totalThermalStressPenalty / daysToSimulate;

    const waterYieldReduction = isIrrigated
      ? Math.min(0.08, waterStressRatio * 0.3)
      : Math.min(0.45, waterStressRatio * 0.65);
    const thermalYieldReduction = Math.min(0.25, thermalStressRatio * 0.5);
    const combinedReduction = Math.min(0.6, waterYieldReduction + thermalYieldReduction);

    // Rendement biologique par hectare (kg/ha)
    let finalYieldKgPerHa = crop.yieldPotentialKgHa * (1 - combinedReduction);

    const fertilizerNeeds = SoilEngine.calculateFertilizerNeeds(soil, 100, 50, 80);
    if (costs.fertilizers === 0 && (fertilizerNeeds.deficitN > 0 || fertilizerNeeds.deficitP > 0)) {
      finalYieldKgPerHa *= 0.85;
    }

    // Production totale vendable sur la parcelle (kg/an) : surface × rendement/ha × cycles × (1 - pertes)
    const netSellableYieldKg =
      finalYieldKgPerHa * safeArea * Math.max(0.5, cyclesPerYear) * (1 - Math.min(0.5, Math.max(0, postHarvestLossFactor)));

    const variableCosts = EconomicsEngine.calculateVariableCosts(costs);
    const baseRevenue = netSellableYieldKg * cropPricePerKg;

    const personaSim = PersonaEngine.applyPersonaLogic(
      persona,
      personaConfig,
      baseRevenue,
      variableCosts,
      netSellableYieldKg,
      crop.caloriePerKg,
      costs.laborHours
    );

    const finalRevenue = personaSim.adjustedRevenue;
    const finalCosts = personaSim.adjustedCosts;
    const netMargin = finalRevenue - finalCosts;

    const valueAtRisk95 = EconomicsEngine.calculateValueAtRisk(
      netSellableYieldKg,
      cropPricePerKg,
      finalCosts
    );

    return {
      totalGdd: Math.round(accumulatedGdd),
      finalYieldKgHa: parseFloat(finalYieldKgPerHa.toFixed(2)),
      yieldReductionDueToWaterStressPercent: parseFloat((waterYieldReduction * 100).toFixed(2)),
      yieldReductionDueToThermalStressPercent: parseFloat((thermalYieldReduction * 100).toFixed(2)),
      totalVariableCosts: parseFloat(finalCosts.toFixed(2)),
      expectedRevenue: parseFloat(finalRevenue.toFixed(2)),
      netMargin: parseFloat(netMargin.toFixed(2)),
      valueAtRisk95: parseFloat(valueAtRisk95.toFixed(2)),
      forageAutonomyIndex: 0,
      personaMetrics: personaSim.metrics,
    };
  }
}
