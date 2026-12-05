import { PersonaType, PersonaConfig } from './types';

export class PersonaEngine {
  /**
   * Run specific persona logic adjusting raw financial metrics
   */
  static applyPersonaLogic(
    persona: PersonaType,
    config: PersonaConfig,
    baseRevenue: number,
    baseCosts: number,
    baseYieldKgHa: number,
    cropCaloriePerKg: number,
    totalRequiredLaborHours: number
  ) {
    let finalRevenue = baseRevenue;
    let finalCosts = baseCosts;
    const metrics: Record<string, any> = {};

    switch (persona) {
      case 'P1_ABSENTEE':
        // Discount revenue due to mis-management risk
        finalRevenue = baseRevenue * (1 - config.managementDiscountRate);
        metrics['Management Risk Discount'] = `-${(config.managementDiscountRate * 100).toFixed(1)}%`;
        metrics['Recommendation'] = 'Prioritize low-maintenance crops to mitigate absentee risk.';
        break;

      case 'P2_RESIDENT':
        // Family labor is "free", reducing costs based on available hours
        // Estimate labor value to subtract
        // This is simplified: Assume totalRequiredLaborHours has a cost.
        // We calculate max family hours over the cycle.
        const familyTotalAvailableHours = config.familyLaborAvailableHoursPerDay * 120; // Assume 120 days cycle
        const subsidizedLaborHours = Math.min(totalRequiredLaborHours, familyTotalAvailableHours);
        
        // This implicitly assumes the base costs *included* full labor cost.
        // For simplicity we just return a metric of how much labor is self-supplied.
        metrics['Self-Supplied Labor Hours'] = subsidizedLaborHours;
        metrics['Feasibility'] = totalRequiredLaborHours > familyTotalAvailableHours 
            ? 'Warning: External labor required' 
            : 'Fully manageable by family';
        break;

      case 'P3_INSTITUTION':
        // Heavy structure: add amortization and corporate taxes
        // Rough estimate if we have fixed assets
        const amortization = finalRevenue * config.amortizationRate; // simplified
        const ebitda = finalRevenue - finalCosts;
        const ebit = ebitda - amortization;
        
        const interest = finalRevenue * 0.1 * config.interestRate; // Assumes loan is 10% of rev
        const ebt = ebit - interest;
        
        const taxes = ebt > 0 ? ebt * config.corporateTaxRate : 0;
        const netIncome = ebt - taxes;
        
        // DSCR (Debt Service Coverage Ratio) = NOI / Debt Service
        const debtService = interest + (amortization * 0.5); // simplistic
        const dscr = debtService > 0 ? ebitda / debtService : 0;

        finalCosts += amortization + interest + taxes; // Incorporate into total explicit costs for reporting
        metrics['EBITDA'] = ebitda;
        metrics['Taxes (IS)'] = taxes;
        metrics['DSCR'] = parseFloat(dscr.toFixed(2));
        metrics['Conformity'] = dscr >= config.targetDSCR ? 'Passed' : 'At Risk';
        break;

      case 'P4_AUTONOMOUS':
        // Focus on food security
        const producedCalories = baseYieldKgHa * cropCaloriePerKg;
        const requiredCaloriesCycle = config.householdDailyCalorieNeed * 120; // 120 days cycle
        const caloricRatio = producedCalories / requiredCaloriesCycle;
        
        metrics['Caloric Production'] = producedCalories;
        metrics['Caloric Ratio vs Needs'] = parseFloat(caloricRatio.toFixed(2));
        metrics['Food Security Status'] = caloricRatio >= 1.0 ? 'Secured' : 'Deficit';
        break;

      case 'P5_AGTECH':
        // Start-up metrics
        const monthlyBurnRate = config.startupBurnRateMonth;
        const runwayMonths = monthlyBurnRate > 0 ? config.startupFunds / monthlyBurnRate : 0;
        
        // ROI on knowledge / experimentation
        metrics['Burn Rate (Monthly)'] = monthlyBurnRate;
        metrics['Runway (Months)'] = parseFloat(runwayMonths.toFixed(1));
        metrics['Learning ROI'] = 'High - Novel tech application';
        break;
    }

    return {
      adjustedRevenue: finalRevenue,
      adjustedCosts: finalCosts,
      metrics
    };
  }
}
