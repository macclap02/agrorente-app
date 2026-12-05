export type EmploymentModel = 'metayage' | 'resident_subsistence' | 'hired_workers' | 'self_managed';
export type UserProfile = 'investor_absent' | 'farmer_self';

export interface ModelParameters {
  sharePercentageProprietaire?: number;
  sharePercentagePaysan?: number;
  laborCostPerDay?: number;
  subsistenceAreaHa?: number;
  cabinCost: number;
  cabinMaintenance: number;
  guardianFeeAnnuel: number;
  cooperativeFeePercent: number;
}

export interface ModelRecommendation {
  model: EmploymentModel;
  score: number;
  rationale: string;
  parameters: ModelParameters;
  profitability: 'low' | 'medium' | 'high';
  risk: 'low' | 'medium' | 'high';
}

export interface EmploymentFinancials {
  initialInvestment: number;      // Surcoût CAPEX spécifique au modèle (ex: cabanon résident)
  extraLaborCost: number;         // Surcoût annuel d'encadrement/salariat additionnel
  annualRecurringCosts: number;   // Coût total projet incluant charges d'exploitation
  coopFees: number;
  ownerRevenue: number;
  workerRevenue: number;
  netProfitAn1: number;
  ownerShareRatio: number;        // Ratio conservé par le propriétaire (0.5 à 1.0)
}

export const employmentModelService = {
  recommendModel(
    _cropId: string,
    _areaHectares: number,
    budget: number,
    ownerPresence: 'absent' | 'occasional' | 'resident' = 'absent',
    isIntensive: boolean = false,
    profile: UserProfile = 'investor_absent'
  ): ModelRecommendation {
    const defaultParams: ModelParameters = {
      cabinCost: 1_200_000,
      cabinMaintenance: 80_000,
      guardianFeeAnnuel: 0,
      cooperativeFeePercent: 0.05,
      sharePercentageProprietaire: 0.5,
      sharePercentagePaysan: 0.5,
      laborCostPerDay: 5_000,
      subsistenceAreaHa: 0.25,
    };

    // 1. PROPRIÉTAIRE FERMIER (Gestion directe)
    if (profile === 'farmer_self' || ownerPresence === 'resident') {
      return {
        model: 'self_managed',
        score: 95,
        rationale:
          "En tant que propriétaire exploitant, vous conservez 100 % des revenus nets sans frais de délégation. C'est le modèle le plus rentable dès lors que vous assurez le suivi technique.",
        parameters: {
          ...defaultParams,
          cabinCost: 0,
          cabinMaintenance: 0,
          cooperativeFeePercent: 0,
          sharePercentageProprietaire: 1,
          sharePercentagePaysan: 0,
        },
        profitability: 'high',
        risk: 'medium',
      };
    }

    // 2. INVESTISSEUR ABSENT (Gestion déléguée)
    if (isIntensive && budget >= 5_000_000) {
      return {
        model: 'hired_workers',
        score: 90,
        rationale:
          "Une culture intensive exige un suivi technique rigoureux. Le salariat encadré permet de conserver 100 % de la récolte tout en recrutant un chef de ferme qualifié.",
        parameters: {
          ...defaultParams,
          cabinCost: 0,
          cabinMaintenance: 0,
          sharePercentageProprietaire: 1,
          sharePercentagePaysan: 0,
        },
        profitability: 'high',
        risk: 'high',
      };
    }

    if (ownerPresence === 'absent' || budget < 2_000_000) {
      return {
        model: 'metayage',
        score: 85,
        rationale:
          "Le métayage réduit les charges salariales fixes et sécurise le site par la présence permanente de l'exploitant partenaire (partage 50/50 des récoltes).",
        parameters: { ...defaultParams },
        profitability: 'medium',
        risk: 'low',
      };
    }

    return {
      model: 'resident_subsistence',
      score: 80,
      rationale:
        "Modèle de stabilité recommandé en zone rurale : le paysan résident dispose d'une parcelle vivrière et perçoit 30 % de la récolte commerciale (70 % propriétaire).",
      parameters: { ...defaultParams, sharePercentageProprietaire: 0.7, sharePercentagePaysan: 0.3 },
      profitability: 'medium',
      risk: 'low',
    };
  },

  /**
   * Calcule l'impact financier du modèle d'exploitation choisi.
   * Garantit une prise en charge exacte des 4 modèles (`self_managed`, `hired_workers`, `metayage`, `resident_subsistence`).
   */
  calculateFinancials(
    model: EmploymentModel,
    grossRevenue: number,
    baseProjectCosts: number,
    params: ModelParameters,
    areaHectares: number = 1
  ): EmploymentFinancials {
    const safeArea = Math.max(0.25, areaHectares);
    let initialInvestment = 0;
    let extraLaborCost = 0;
    let annualRecurringCosts = baseProjectCosts;

    if (model === 'metayage' || model === 'resident_subsistence') {
      initialInvestment += params.cabinCost || 0;
      annualRecurringCosts += params.cabinMaintenance || 0;
    }

    // Frais de coopérative / commercialisation (0% en gestion directe)
    const effectiveCoopRate = model === 'self_managed' ? 0 : params.cooperativeFeePercent || 0;
    const coopFees = Math.round(grossRevenue * effectiveCoopRate);
    const revenueAfterCoop = Math.max(0, grossRevenue - coopFees);

    let ownerRevenue = 0;
    let workerRevenue = 0;
    let ownerShareRatio = 1;

    if (model === 'self_managed') {
      ownerShareRatio = 1;
      ownerRevenue = revenueAfterCoop;
      workerRevenue = 0;
    } else if (model === 'metayage') {
      ownerShareRatio = params.sharePercentageProprietaire || 0.5;
      ownerRevenue = revenueAfterCoop * ownerShareRatio;
      workerRevenue = revenueAfterCoop * (1 - ownerShareRatio);
    } else if (model === 'hired_workers') {
      ownerShareRatio = 1;
      ownerRevenue = revenueAfterCoop;
      // Surcoût d'encadrement / chef d'exploitation proportionnel à la racine de la surface (évite le forfait fixe absurde sur 0.5 ha ou 100 ha)
      extraLaborCost = Math.round(480_000 * Math.sqrt(safeArea));
      annualRecurringCosts += extraLaborCost;
    } else if (model === 'resident_subsistence') {
      ownerShareRatio = 0.7;
      ownerRevenue = revenueAfterCoop * 0.7;
      workerRevenue = revenueAfterCoop * 0.3;
    }

    const netProfitAn1 = ownerRevenue - initialInvestment - annualRecurringCosts;

    return {
      initialInvestment: Math.round(initialInvestment),
      extraLaborCost: Math.round(extraLaborCost),
      annualRecurringCosts: Math.round(annualRecurringCosts),
      coopFees: Math.round(coopFees),
      ownerRevenue: Math.round(ownerRevenue),
      workerRevenue: Math.round(workerRevenue),
      netProfitAn1: Math.round(netProfitAn1),
      ownerShareRatio,
    };
  },
};
