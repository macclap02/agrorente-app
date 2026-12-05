import { PhenologyStage } from './types';

export class PhenologyEngine {
  /**
   * Calculate Growing Degree Days (GDD) for a given day
   */
  static calculateDailyGdd(
    tMin: number,
    tMax: number,
    baseTemp: number,
    maxTemp: number
  ): number {
    const effectiveTMax = Math.min(tMax, maxTemp);
    const effectiveTMin = Math.max(tMin, baseTemp);

    const meanTemp = (effectiveTMax + effectiveTMin) / 2;
    const gdd = meanTemp - baseTemp;

    return Math.max(0, gdd);
  }

  /**
   * Determine current phenological stage based on accumulated GDD
   */
  static getCurrentStage(
    accumulatedGdd: number,
    stages: PhenologyStage[]
  ): PhenologyStage | null {
    let gddSum = 0;
    for (const stage of stages) {
      gddSum += stage.requiredGdd;
      if (accumulatedGdd <= gddSum) {
        return stage;
      }
    }
    return stages[stages.length - 1] || null;
  }

  /**
   * Calculate Thermal Stress Index using the crop's actual optimalMin/optimalMax thresholds.
   * Returns value between 0 (complete stress) and 1 (no stress).
   */
  static calculateThermalStress(
    tMax: number,
    tMin: number,
    optimalMin: number,
    optimalMax: number
  ): number {
    let stress = 1.0;
    const heatThreshold = Math.max(optimalMax + 4, 34);
    const coldThreshold = Math.min(optimalMin - 6, 12);

    if (tMax > heatThreshold) {
      stress -= (tMax - heatThreshold) * 0.08;
    }
    if (tMin < coldThreshold) {
      stress -= (coldThreshold - tMin) * 0.08;
    }

    return Math.max(0, Math.min(1, stress));
  }
}
