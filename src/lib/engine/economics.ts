import { ParcelCosts } from './types';

export class EconomicsEngine {
  /**
   * Calculate total variable costs based on exact parcel inputs
   */
  static calculateVariableCosts(costs: ParcelCosts): number {
    return (
      costs.seeds +
      costs.fertilizers +
      costs.pesticides +
      costs.laborHours * costs.laborRatePerHour +
      costs.mechanization +
      costs.irrigation +
      costs.maintenance
    );
  }

  /**
   * Monte Carlo Simulation to estimate Value at Risk (VaR)
   * Runs N scenarios randomizing yield (affected by weather) and price.
   */
  static calculateValueAtRisk(
    baseYieldKgHa: number,     // Expected yield after biological stresses
    basePricePerKg: number,    // Expected market price
    totalCosts: number,        // Total operational costs
    yieldVolatilityPercent: number = 0.20, // 20% historic yield variation
    priceVolatilityPercent: number = 0.15, // 15% historic price variation
    iterations: number = 1000, // Monte Carlo Scenarios
    confidenceLevel: number = 0.95 // 95% VaR
  ): number {
    const margins: number[] = [];

    for (let i = 0; i < iterations; i++) {
        // Simple normal distribution approximation using Box-Muller transform
        const u1 = Math.random();
        const u2 = Math.random();
        const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
        const z1 = Math.sqrt(-2.0 * Math.log(u1)) * Math.sin(2.0 * Math.PI * u2);

        // Randomize yield and price
        const simulatedYield = baseYieldKgHa * (1 + z0 * yieldVolatilityPercent);
        const simulatedPrice = basePricePerKg * (1 + z1 * priceVolatilityPercent);

        // Cap lower bounds to 0
        const finalYield = Math.max(0, simulatedYield);
        const finalPrice = Math.max(0, simulatedPrice);

        const revenue = finalYield * finalPrice;
        const margin = revenue - totalCosts;

        margins.push(margin);
    }

    // Sort margins ascending
    margins.sort((a, b) => a - b);

    // Find the margin at the confidence interval
    // E.g., for 95% VaR, we look at the 5th percentile worst margin
    const percentileIndex = Math.floor(iterations * (1 - confidenceLevel));
    const worstCaseMargin = margins[percentileIndex];

    // VaR is strictly the loss compared to expected. But practically, 
    // we return the absolute Worst Case Margin or loss at that confidence level.
    // If worstCaseMargin is negative, VaR = Math.abs(worstCaseMargin)
    // If worstCaseMargin is positive, VaR = 0 (no loss at 95% confidence)
    return worstCaseMargin < 0 ? Math.abs(worstCaseMargin) : 0;
  }
}
