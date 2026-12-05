import { ClimateData, PhenologyStage } from './types';

export class ClimateEngine {
  /**
   * Calculates the real evapotranspiration (ETR) and water stress coefficient (Ks)
   * Ks = (Soil Water Available) / ((1 - p) * Field Capacity) roughly, 
   * but broadly ETR = Ks * Kc * ET0
   */
  static calculateDailyWaterBalance(
    rainMm: number,
    et0Mm: number,
    kc: number,
    currentSoilWaterMm: number,
    waterHoldingCapacityMm: number,
    depletionFractionP: number = 0.5 // Commonly 0.5 for many crops
  ) {
    const etp = kc * et0Mm;
    const readilyAvailableWaterMm = waterHoldingCapacityMm * depletionFractionP;
    
    let ks = 1.0;
    if (currentSoilWaterMm < (waterHoldingCapacityMm - readilyAvailableWaterMm)) {
      ks = currentSoilWaterMm / (waterHoldingCapacityMm - readilyAvailableWaterMm);
      if (ks < 0) ks = 0;
    }

    const etr = ks * etp;
    
    // Water stress index (1 = no stress, 0 = fully stressed)
    const waterStressIndex = etp > 0 ? etr / etp : 1.0;
    
    // Update soil water based on rain and ETR
    let newSoilWaterMm = currentSoilWaterMm + rainMm - etr;
    
    // Cap at water holding capacity (excess is runoff/deep percolation)
    if (newSoilWaterMm > waterHoldingCapacityMm) {
      newSoilWaterMm = waterHoldingCapacityMm;
    }
    if (newSoilWaterMm < 0) {
      newSoilWaterMm = 0;
    }

    return {
      etr,
      etp,
      ks,
      waterStressIndex,
      newSoilWaterMm
    };
  }
}
