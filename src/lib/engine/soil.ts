import { SoilProfile } from './types';

export class SoilEngine {
  /**
   * Assess NPK availability based on soil pH
   * pH affects the availability of nutrients.
   */
  static getNutrientAvailabilityMultiplier(ph: number): { n: number; p: number; k: number } {
    let n = 1.0, p = 1.0, k = 1.0;
    
    // Simplified availability curve based on pH
    if (ph < 5.5) {
      n = 0.7; p = 0.5; k = 0.7; // Acidic
    } else if (ph > 7.5) {
      n = 0.8; p = 0.6; k = 0.8; // Alkaline
    } else {
      n = 1.0; p = 1.0; k = 1.0; // Optimal (6.0 - 7.5)
    }

    return { n, p, k };
  }

  /**
   * Calculates the fertilizer deficit to reach the crop's needs.
   */
  static calculateFertilizerNeeds(
    soil: SoilProfile,
    cropNeedsN: number,
    cropNeedsP: number,
    cropNeedsK: number
  ) {
    const availability = this.getNutrientAvailabilityMultiplier(soil.ph);
    
    const availableN = soil.nitrogenN * availability.n;
    const availableP = soil.phosphorusP * availability.p;
    const availableK = soil.potassiumK * availability.k;

    return {
      deficitN: Math.max(0, cropNeedsN - availableN),
      deficitP: Math.max(0, cropNeedsP - availableP),
      deficitK: Math.max(0, cropNeedsK - availableK)
    };
  }
}
