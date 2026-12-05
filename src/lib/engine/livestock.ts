import { LivestockModel } from './types';

export class LivestockEngine {
  /**
   * Determine the forage autonomy.
   * Calculates the ratio of feed produced on the farm versus the feed required.
   */
  static calculateForageAutonomy(
    producedForageKg: number,
    herdSize: number,
    animalModel: LivestockModel
  ): number {
    const totalRequiredFeedKg = animalModel.dailyFeedIntakeKg * animalModel.cycleDays * herdSize;
    if (totalRequiredFeedKg === 0) return 1.0;

    const autonomyRatio = producedForageKg / totalRequiredFeedKg;
    // Cap at 1.0 (100% autonomy)
    return Math.min(1.0, autonomyRatio);
  }
}
