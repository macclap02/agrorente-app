import type { SimResult } from '../types/simulator';
import { TaxRegime, getTaxRegime } from '../data/taxRegimes';
import { DepreciationService, AssetDepreciation } from './depreciationService';
import { calculateCompatibility, detectClimate, SoilType, ClimateIndicators } from './cropSoilClimateMatcher';
import { getCurrencyForCountry, SupportedCurrency } from '../utils/currencyUtils';
import { customsExemptionService } from './customsExemptionService';
import {
  CountryRegulatoryRule,
  CountryStrategyPack,
  PriorityCropPolicy,
  PublicFinancingWindow,
  SovereignIdentifiersSpec,
  TerritorialPole,
  detectTerritorialPole,
  getCountryPackForCountry,
  getPrimaryFinancingWindow,
  getPriorityCropPolicy,
} from '../packs';

export interface ExecutiveSummary {
  investmentRequired: number;
  ownContribution: number;
  loanAmount: number;
  workingCapital: number;
  projectedROI: number; // % annualisé moyen sur 5 ans
  IRR: number; // % TRI réel incluant flux t=0 (-CAPEX - BFR)
  NPV: number; // VAN à taux d'actualisation 10 %
  DSCR: number; // Ratio de couverture de dette moyen
  paybackPeriod: number; // en mois (croisement cash-flow cumulé)
  breakEvenQuantity: number; // kg ou têtes
  breakEvenRevenue: number; // FCFA
  taxIncentives: string[];
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  viabilityStatus?: 'viable' | 'conditional' | 'unviable';
  viabilityScore?: number;
}

export interface MarketAnalysis {
  priceTrend: {
    months: string[];
    prices: number[];
    trend: 'UP' | 'DOWN' | 'STABLE';
    volatility: number;
  };
  competition: {
    regionalAveragePrice: number;
    projectPrice: number;
    competitiveness: number;
  };
  distributionChannels: Array<{
    channel: 'LOCAL' | 'REGIONAL' | 'EXPORT';
    margin: number;
    volume: number;
    recommendation: string;
  }>;
  swot: {
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
    threats: string[];
  };
}

export interface TechnicalPlan {
  calendar: Array<{
    month: string;
    activities: string[];
    labor: number;
    costs: number;
  }>;
  laborRequirements: {
    permanent: number;
    seasonal: number;
    totalCost: number;
  };
  infrastructure: {
    existing: string[];
    needed: string[];
    priority: 'HIGH' | 'MEDIUM' | 'LOW';
  };
  certifications: string[];
}

export interface DepreciationLine {
  asset: string;
  category: AssetDepreciation['category'];
  purchaseValue: number;
  durationYears: number;
  annualDotation: number;
  total5Years: number;
  netBookValueYear5: number;
}

export interface FinancialStatements {
  incomeStatement: {
    years: Array<{
      year: number;
      revenue: number;
      operatingCosts: number;
      ebitda: number;
      depreciation: number;
      ebit: number;
      interest: number;
      preTaxProfit: number;
      tax: number;
      netProfit: number;
    }>;
  };
  depreciationTable: DepreciationLine[];
  cashFlow: Array<{
    month: string;
    inflow: number;
    outflow: number;
    netCash: number;
    cumulative: number;
  }>;
  ratios: {
    grossMargin: number;
    ebitdaMargin: number;
    netMargin: number;
    roi: number;
    roe: number;
    debtRatio: number;
    currentRatio: number;
    dscr: number;
  };
  scenarios: {
    optimistic: { revenue: number; cost: number; profit: number };
    realistic: { revenue: number; cost: number; profit: number };
    pessimistic: { revenue: number; cost: number; profit: number };
  };
}

export interface RiskAssessment {
  sensitivityAnalysis: {
    priceVariation: Array<{ change: number; impact: number }>;
    yieldVariation: Array<{ change: number; impact: number }>;
    costVariation: Array<{ change: number; impact: number }>;
  };
  riskMatrix: Array<{
    risk: string;
    probability: 'LOW' | 'MEDIUM' | 'HIGH';
    impact: 'LOW' | 'MEDIUM' | 'HIGH';
    mitigation: string;
  }>;
  insuranceRecommendations: string[];
}

export interface CompatibilityAnalysis {
  overallScore: number;
  soilScore: number;
  climateScore: number;
  waterScore: number;
  verdict: 'optimal' | 'compatible' | 'tolerable' | 'incompatible';
  explanationText: string;
  recommendations: string[];
  soilType: string;
  climateZone: string;
  waterSource: string;
}

export interface PublicFinancingComparison {
  programShortBadge: string;
  institution: string;
  windowCode: string;
  windowName: string;
  isPriorityCrop: boolean;
  standardScenario: {
    interestRatePercent: number;
    ownContributionFcfa: number;
    loanAmountFcfa: number;
    annualDebtServiceFcfa: number;
    totalInterest5YearsFcfa: number;
    dscr: number;
  };
  subsidizedScenario: {
    interestRatePercent: number;
    ownContributionFcfa: number;
    grantSubsidyFcfa: number;
    loanAmountFcfa: number;
    guaranteeAmountFcfa: number;
    guaranteeCoveragePercent: number;
    customsTaxSavingsFcfa: number;
    annualDebtServiceFcfa: number;
    totalInterest5YearsFcfa: number;
    dscr: number;
  };
  interestSavings5YearsFcfa: number;
  cashflowReliefPerYearFcfa: number;
  dscrGain: number;
  partnerFinancialInstitutions: string[];
  eligibilityChecklist: string[];
  officialUrl?: string;
}

export interface CountryPolicyContext {
  packId: string;
  countryName: string;
  programName: string;
  programShortBadge: string;
  horizonYear: number;
  territorialPole?: TerritorialPole | null;
  priorityCropPolicy?: PriorityCropPolicy | null;
  applicableRules: CountryRegulatoryRule[];
  sovereignIdentifiers: SovereignIdentifiersSpec;
  defaultOfftakers: string[];
}

export interface BusinessPlan {
  executiveSummary: ExecutiveSummary;
  marketAnalysis: MarketAnalysis;
  technicalPlan: TechnicalPlan;
  financialStatements: FinancialStatements;
  riskAssessment: RiskAssessment;
  compatibilityAnalysis: CompatibilityAnalysis;
  publicFinancingComparison?: PublicFinancingComparison;
  countryPolicyContext?: CountryPolicyContext;
  countryRegime: TaxRegime;
  currency: SupportedCurrency;
  costBreakdown: Array<{ category: string; amount: number; description: string }>;
  isLivestock?: boolean;
  isPisciculture?: boolean;
  technicalMetadata: {
    cropId?: string;
    cropName: string;
    cropVariant?: string;
    areaHectares: number;
    expectedYieldKg: number;
    marketPricePerKg: number;
    harvestDate?: string;
    timeToHarvestMonths: number;
    employmentModel?: string;
    employmentRationale?: string;
    dataSourceLabel: string;
    assumptionsNotes: string[];
  };
}

const COUNTRY_CLIMATE_MAP: Record<string, ClimateIndicators> = {
  'bénin': { avgAnnualRainfall: 1200, drySeasonMonths: 4, avgTemperature: 27 },
  'benin': { avgAnnualRainfall: 1200, drySeasonMonths: 4, avgTemperature: 27 },
  'togo': { avgAnnualRainfall: 1150, drySeasonMonths: 4, avgTemperature: 27 },
  'sénégal': { avgAnnualRainfall: 600, drySeasonMonths: 8, avgTemperature: 28 },
  'senegal': { avgAnnualRainfall: 600, drySeasonMonths: 8, avgTemperature: 28 },
  "côte d'ivoire": { avgAnnualRainfall: 1550, drySeasonMonths: 3, avgTemperature: 26 },
  'burkina faso': { avgAnnualRainfall: 750, drySeasonMonths: 7, avgTemperature: 29 },
  'mali': { avgAnnualRainfall: 650, drySeasonMonths: 8, avgTemperature: 30 },
  'niger': { avgAnnualRainfall: 450, drySeasonMonths: 9, avgTemperature: 31 },
  'cameroun': { avgAnnualRainfall: 1800, drySeasonMonths: 3, avgTemperature: 25 },
  'ghana': { avgAnnualRainfall: 1300, drySeasonMonths: 4, avgTemperature: 27 },
  'guinée': { avgAnnualRainfall: 2100, drySeasonMonths: 4, avgTemperature: 26 },
  'nigeria': { avgAnnualRainfall: 1250, drySeasonMonths: 5, avgTemperature: 27 },
};

const CAPITALIZABLE_KEYWORDS = [
  'équipement',
  'irrigation',
  'forage',
  'puits',
  'structure',
  'serre',
  'froid',
  'sécurité',
  'clôture',
  'logement',
  'cabanon',
  'infrastructure',
  'bac',
  'abri',
  'poulailler',
  'parc',
  'matériel',
];

export class BusinessPlanService {
  static async generateBusinessPlan(
    result: SimResult,
    _location?: string,
    countryName?: string
  ): Promise<BusinessPlan> {
    const { crops } = await import('../data/crops');
    const resolvedCountry = countryName || result.country || 'Bénin';
    const regime = getTaxRegime(resolvedCountry);
    const currency = getCurrencyForCountry(resolvedCountry);

    const financing = this.computeFinancingStructure(result, resolvedCountry);
    const financialStatements = this.generateFinancialStatements(result, regime, financing);
    const executiveSummary = this.generateExecutiveSummary(result, regime, financing, financialStatements);
    const marketAnalysis = await this.generateMarketAnalysis(result);
    const technicalPlan = this.generateTechnicalPlan(result);
    const riskAssessment = this.generateRiskAssessment(result);
    const compatibilityAnalysis = this.generateCompatibilityAnalysis(result, resolvedCountry);
    const { publicFinancingComparison, countryPolicyContext } = this.computeCountryPolicyAndFinancing(
      result,
      resolvedCountry,
      _location,
      financing,
      financialStatements
    );

    const cropName =
      result.cropName ||
      crops.find((c) => c.id === result.cropId)?.name ||
      result.autoSelectedCrop?.name ||
      'Spéculation Agro-Pastorale';

    const dataSourceLabel =
      result.source === 'FAOSTAT'
        ? 'FAOSTAT + Référentiel AgroRente'
        : result.source === 'EXPERT'
          ? 'Référentiel Agro-Économique AgroRente (estimations régionales)'
          : 'Estimations régionales indicatives';

    return {
      executiveSummary,
      marketAnalysis,
      technicalPlan,
      financialStatements,
      riskAssessment,
      compatibilityAnalysis,
      publicFinancingComparison,
      countryPolicyContext,
      countryRegime: regime,
      currency,
      costBreakdown: result.costBreakdown || [],
      isLivestock: result.isLivestock,
      isPisciculture: result.isPisciculture,
      technicalMetadata: {
        cropId: result.cropId,
        cropName,
        cropVariant: result.cropVariant || 'Standard',
        areaHectares: result.areaHectares || 0,
        expectedYieldKg: result.expectedYieldKg || 0,
        marketPricePerKg: result.marketPricePerKg || 0,
        harvestDate: result.harvestDate,
        timeToHarvestMonths: result.timeToHarvestMonths || 4,
        employmentModel: result.employmentModel,
        employmentRationale: result.employmentModelDetails?.rationale,
        dataSourceLabel,
        assumptionsNotes: result.assumptions?.notes || [],
      },
    };
  }

  private static computeFinancingStructure(result: SimResult, country: string) {
    const safeTotalCost = Math.max(0, result.totalCost || 0);
    const isPerennial = (result.timeToHarvestMonths || 0) > 12;

    let workingCapital = Math.round(safeTotalCost * 0.2);
    if (isPerennial) {
      const yearsToWait = Math.max(1, Math.floor((result.timeToHarvestMonths || 12) / 12) - 1);
      const recurringMaintenance = Math.round(safeTotalCost * 0.25);
      workingCapital += yearsToWait * recurringMaintenance;
    }

    const lowCountry = country.toLowerCase();
    let ownRatio = 0.3;
    if (lowCountry.includes('sénégal') || lowCountry.includes('senegal')) ownRatio = 0.25;
    else if (lowCountry.includes('bénin') || lowCountry.includes('benin')) ownRatio = 0.35;
    if (isPerennial) ownRatio = Math.min(0.6, ownRatio + 0.15);

    const totalNeed = safeTotalCost + workingCapital;
    const ownContribution = Math.round(totalNeed * ownRatio);
    const loanAmount = Math.round(totalNeed - ownContribution);

    return {
      safeTotalCost,
      workingCapital,
      totalNeed,
      ownRatio,
      debtRatio: Number((1 - ownRatio).toFixed(2)),
      ownContribution,
      loanAmount,
      annualInterestRate: 0.08,
      loanTermYears: 5,
    };
  }

  /**
   * Calcule la comparaison entre un crédit bancaire classique et le dispositif public du Country Pack
   * (ex. FNDA Bénin Guichets 1 & 3 : taux bonifié ~2 %, garantie 50 %, exonération douanière 28 %)
   * ainsi que le contexte territorial (ATDA/Pôle) et réglementaire applicable.
   */
  private static computeCountryPolicyAndFinancing(
    result: SimResult,
    countryName: string,
    location: string | undefined,
    financing: ReturnType<typeof BusinessPlanService.computeFinancingStructure>,
    statements: FinancialStatements
  ): {
    publicFinancingComparison?: PublicFinancingComparison;
    countryPolicyContext?: CountryPolicyContext;
  } {
    const pack: CountryStrategyPack | null = getCountryPackForCountry(countryName);
    if (!pack) return {};

    const cropId = result.cropId || result.autoSelectedCrop?.id || '';
    const priorityCropPolicy = getPriorityCropPolicy(pack, cropId);
    const primaryWindow: PublicFinancingWindow | null = getPrimaryFinancingWindow(pack);
    const grantWindow = pack.financingWindows.find((w) => w.mechanism === 'SUBSIDY');

    // Détection Pôle Territorial (depuis soilData GPS ou depuis location texte)
    let territorialPole: TerritorialPole | null = null;
    if (result.soilData?.territorialPoleCode) {
      territorialPole =
        pack.territorialPoles.find((p) => p.code === result.soilData?.territorialPoleCode) || null;
    }
    if (!territorialPole && location) {
      territorialPole = detectTerritorialPole(pack, undefined, undefined, location);
    }

    const applicableRules = pack.regulatoryRules.filter(
      (rule) =>
        rule.scopeCrops.includes('all') ||
        (cropId && rule.scopeCrops.some((sc) => sc.toLowerCase() === cropId.toLowerCase()))
    );

    const countryPolicyContext: CountryPolicyContext = {
      packId: pack.id,
      countryName: pack.countryName,
      programName: pack.programName,
      programShortBadge: pack.programShortBadge,
      horizonYear: pack.horizonYear,
      territorialPole,
      priorityCropPolicy,
      applicableRules,
      sovereignIdentifiers: pack.sovereignIdentifiers,
      defaultOfftakers: pack.defaultOfftakers,
    };

    if (!primaryWindow) {
      return { countryPolicyContext };
    }

    // Calcul amortissement / service de la dette comparatif sur 5 ans (annuité constante en capital)
    const years = Math.max(1, primaryWindow.loanTermYears || 5);
    const avgEbitda =
      statements.incomeStatement.years.reduce((s, y) => s + y.ebitda, 0) /
      Math.max(1, statements.incomeStatement.years.length);

    // 1. Scénario Bancaire Classique (taux marché ~12 %, apport 35 %, 0 subvention)
    const stdRate = primaryWindow.standardMarketRate;
    const stdOwn = Math.round(financing.totalNeed * Math.max(0.3, financing.ownRatio));
    const stdLoan = Math.max(0, financing.totalNeed - stdOwn);
    const stdPrincipalPerYear = stdLoan / years;
    let stdTotalInterest = 0;
    for (let i = 0; i < years; i++) {
      const rem = Math.max(0, stdLoan - stdPrincipalPerYear * i);
      stdTotalInterest += rem * stdRate;
    }
    const stdAnnualDebtService = Math.round(stdPrincipalPerYear + stdTotalInterest / years);
    const dscrStandard = stdAnnualDebtService > 0 ? Number((avgEbitda / stdAnnualDebtService).toFixed(2)) : 0;

    // 2. Scénario Programme National (ex. FNDA Guichet 3 + Exonération douanière équipements + Guichet 1 si éligible)
    const equipmentValue = statements.depreciationTable.reduce((s, d) => s + d.purchaseValue, 0);
    const customsEx = customsExemptionService.calculateExemption(equipmentValue, countryName);
    const customsTaxSavingsFcfa = customsEx.taxSavingsFcfa;

    // Subvention Guichet 1 estimée uniquement sur la part équipements/plants si filière prioritaire
    const grantRatio = priorityCropPolicy && grantWindow?.subsidyGrantRatio ? grantWindow.subsidyGrantRatio : 0;
    const grantSubsidyFcfa = Math.round(equipmentValue * grantRatio);

    const netNeedAfterGrant = Math.max(0, financing.totalNeed - grantSubsidyFcfa);
    const subOwn = Math.round(netNeedAfterGrant * primaryWindow.recommendedOwnContributionRatio);
    const subLoan = Math.max(0, netNeedAfterGrant - subOwn);
    const subRate = primaryWindow.subsidizedInterestRate;
    const subPrincipalPerYear = subLoan / years;
    let subTotalInterest = 0;
    for (let i = 0; i < years; i++) {
      const rem = Math.max(0, subLoan - subPrincipalPerYear * i);
      subTotalInterest += rem * subRate;
    }
    const subAnnualDebtService = Math.round(subPrincipalPerYear + subTotalInterest / years);
    const dscrSubsidized = subAnnualDebtService > 0 ? Number((avgEbitda / subAnnualDebtService).toFixed(2)) : 0;
    const guaranteeAmountFcfa = Math.round(subLoan * primaryWindow.guaranteeCoverageRatio);

    const publicFinancingComparison: PublicFinancingComparison = {
      programShortBadge: pack.programShortBadge,
      institution: primaryWindow.institution,
      windowCode: primaryWindow.windowCode,
      windowName: primaryWindow.name,
      isPriorityCrop: Boolean(priorityCropPolicy),
      standardScenario: {
        interestRatePercent: Number((stdRate * 100).toFixed(1)),
        ownContributionFcfa: stdOwn,
        loanAmountFcfa: stdLoan,
        annualDebtServiceFcfa: stdAnnualDebtService,
        totalInterest5YearsFcfa: Math.round(stdTotalInterest),
        dscr: dscrStandard,
      },
      subsidizedScenario: {
        interestRatePercent: Number((subRate * 100).toFixed(1)),
        ownContributionFcfa: subOwn,
        grantSubsidyFcfa,
        loanAmountFcfa: subLoan,
        guaranteeAmountFcfa,
        guaranteeCoveragePercent: Math.round(primaryWindow.guaranteeCoverageRatio * 100),
        customsTaxSavingsFcfa,
        annualDebtServiceFcfa: subAnnualDebtService,
        totalInterest5YearsFcfa: Math.round(subTotalInterest),
        dscr: dscrSubsidized,
      },
      interestSavings5YearsFcfa: Math.max(0, Math.round(stdTotalInterest - subTotalInterest)),
      cashflowReliefPerYearFcfa: Math.max(0, stdAnnualDebtService - subAnnualDebtService),
      dscrGain: Number((dscrSubsidized - dscrStandard).toFixed(2)),
      partnerFinancialInstitutions: primaryWindow.partnerFinancialInstitutions,
      eligibilityChecklist: primaryWindow.eligibilityChecklist,
      officialUrl: primaryWindow.officialUrl,
    };

    return { publicFinancingComparison, countryPolicyContext };
  }

  private static computeAssetDepreciations(
    result: SimResult,
    country: string
  ): { yearlyTotals: number[]; lines: DepreciationLine[] } {
    const yearlyTotals = [0, 0, 0, 0, 0];
    const lines: DepreciationLine[] = [];
    const regime = getTaxRegime(country);

    const breakdown = result.costBreakdown || [];
    const capitalItems = breakdown.filter((item) => {
      const text = `${item.category} ${item.description}`.toLowerCase();
      return item.amount > 0 && CAPITALIZABLE_KEYWORDS.some((kw) => text.includes(kw));
    });

    // Si aucun poste capitalisable détecté, allouer 25 % du coût initial au matériel de base
    const assetsToDepreciate =
      capitalItems.length > 0
        ? capitalItems
        : result.totalCost > 0
          ? [
              {
                category: 'Équipement & Installations',
                amount: Math.round(result.totalCost * 0.25),
                description: 'Équipements de production amortissables',
              },
            ]
          : [];

    for (const item of assetsToDepreciate) {
      const category = DepreciationService.categorizeAsset(`${item.category} ${item.description}`);
      const schedule = DepreciationService.calculateDepreciationSchedule(
        { category, purchaseValue: item.amount, country },
        5
      );

      let prevCumul = 0;
      let total5 = 0;
      schedule.forEach((entry, idx) => {
        if (idx < 5) {
          const yearDotation = Math.max(0, entry.cumulative - prevCumul);
          yearlyTotals[idx] += yearDotation;
          total5 += yearDotation;
          prevCumul = entry.cumulative;
        }
      });

      const cfg = regime.depreciation[category];
      lines.push({
        asset: item.category,
        category,
        purchaseValue: Math.round(item.amount),
        durationYears: cfg?.years || 5,
        annualDotation: Math.round(total5 / 5),
        total5Years: Math.round(total5),
        netBookValueYear5: Math.max(0, Math.round(item.amount - total5)),
      });
    }

    return { yearlyTotals: yearlyTotals.map((v) => Math.round(v)), lines };
  }

  private static generateCompatibilityAnalysis(
    result: SimResult,
    countryName: string
  ): CompatibilityAnalysis {
    const soilTexture = result.soilData?.texture || 'limoneux';

    if (result.isPisciculture) {
      const score = result.viabilityScore ?? 75;
      const verdict: CompatibilityAnalysis['verdict'] =
        score >= 80 ? 'optimal' : score >= 60 ? 'compatible' : score >= 40 ? 'tolerable' : 'incompatible';
      return {
        overallScore: score,
        soilScore: 85,
        climateScore: Math.min(score + 5, 100),
        waterScore: Math.max(score, 70),
        verdict,
        explanationText: `Faisabilité aquacole globale : ${score}/100. La production hors-sol ou en bassins est indépendante de la fertilité chimique du sol. Les effluents riches en nutriments peuvent être recyclés en fertigation maraîchère.`,
        recommendations: result.recommendations?.recommended || [
          "Contrôler quotidiennement l'oxygène dissous, le pH et l'ammoniac",
          'Valoriser les vidanges en fertigation sur cultures maraîchères',
          "Sécuriser l'aération par une alimentation hybride ou solaire",
        ],
        soilType: `Hors-sol / Bassins (sol parcelle ${soilTexture})`,
        climateZone: 'Zone tropicale favorable',
        waterSource: 'Forage / Circuit aquacole',
      };
    }

    if (result.isLivestock) {
      const score = result.viabilityScore ?? 65;
      const verdict: CompatibilityAnalysis['verdict'] =
        score >= 80 ? 'optimal' : score >= 60 ? 'compatible' : score >= 40 ? 'tolerable' : 'incompatible';
      return {
        overallScore: score,
        soilScore: Math.min(score + 10, 100),
        climateScore: Math.min(score, 100),
        waterScore: Math.max(score - 5, 0),
        verdict,
        explanationText: `Faisabilité zoo-économique : ${score}/100. La réussite repose sur la qualité des abris, la biosécurité, l'accès permanent à une eau saine et la maîtrise des coûts alimentaires.`,
        recommendations: result.recommendations?.recommended || [
          'Appliquer strictement le calendrier prophylactique avec un vétérinaire agréé',
          'Composter le fumier pour valorisation organique ou vente locale',
          'Sécuriser un ombrage ventilé et une réserve d’eau tampon',
        ],
        soilType: `Infrastructures d'élevage (sol parcelle ${soilTexture})`,
        climateZone: 'Zone tropicale',
        waterSource: 'Abreuvement permanent / Forage',
      };
    }

    const cropId = result.cropId || result.autoSelectedCrop?.id || 'unknown';
    const ph = result.soilData?.ph || 6.5;
    const waterSource = (result.soilData?.waterSource || result.soilData?.irrigation || 'rain') as
      | 'rain'
      | 'well'
      | 'borehole'
      | 'river'
      | 'stream'
      | 'none';

    const countryLow = countryName.toLowerCase();
    const matchedKey = Object.keys(COUNTRY_CLIMATE_MAP).find((k) => countryLow.includes(k));
    const climateIndicators: ClimateIndicators = matchedKey
      ? COUNTRY_CLIMATE_MAP[matchedKey]
      : { avgAnnualRainfall: 1100, drySeasonMonths: 5, avgTemperature: 27 };

    const matching = calculateCompatibility(cropId, soilTexture as SoilType, ph, waterSource, climateIndicators);

    return {
      overallScore: matching.overallScore,
      soilScore: matching.soilScore,
      climateScore: matching.climateScore,
      waterScore: matching.waterScore,
      verdict: matching.verdict,
      explanationText: matching.explanationText,
      recommendations: matching.recommendations,
      soilType: soilTexture,
      climateZone: detectClimate(climateIndicators),
      waterSource,
    };
  }

  private static generateFinancialStatements(
    result: SimResult,
    regime: TaxRegime,
    financing: ReturnType<typeof BusinessPlanService.computeFinancingStructure>
  ): FinancialStatements {
    const country = regime.country || result.country || 'Bénin';
    const { yearlyTotals: depByYear, lines: depreciationTable } = this.computeAssetDepreciations(result, country);

    // Intérêts bancaires dégressifs sur 5 ans (annuité constante en capital)
    const annualPrincipal = financing.loanAmount / financing.loanTermYears;
    const projection =
      Array.isArray(result.projection) && result.projection.length > 0
        ? result.projection
        : [
            {
              year: new Date().getFullYear(),
              revenue: result.revenue || 0,
              cost: result.totalCost || 0,
              profit: result.netProfit || 0,
            },
          ];

    // Détermination de la part OPEX sur Année 1 (en excluant les immobilisations qui passent en amortissements)
    const totalCapitalized = depreciationTable.reduce((s, d) => s + d.purchaseValue, 0);

    const incomeStatementYears = projection.map((yr, index) => {
      const revenue = Math.round(yr.revenue || 0);
      // Année 1 : yr.cost inclut CAPEX + OPEX ; en compte de résultat comptable, seul l'OPEX passe en charges d'exploitation et le CAPEX en amortissements
      const operatingCosts =
        index === 0 ? Math.max(0, Math.round((yr.cost || 0) - totalCapitalized)) : Math.round(yr.cost || 0);
      const ebitda = revenue - operatingCosts;
      const depreciation = depByYear[index] || 0;
      const ebit = ebitda - depreciation;

      const remainingPrincipal = Math.max(0, financing.loanAmount - annualPrincipal * index);
      const interest = Math.round(remainingPrincipal * financing.annualInterestRate);
      const preTaxProfit = ebit - interest;

      // Exonération IS agricole si applicable les premières années (ex: 3 ans), et JAMAIS d'impôt négatif sur perte !
      const hasExemptions = regime.corporateTax.exemptions.some((e) => e.toLowerCase().includes('exonération'));
      const effectiveTaxRate = hasExemptions && index < 2 ? 0 : regime.corporateTax.agricultural;
      const tax = preTaxProfit > 0 ? Math.round(preTaxProfit * (effectiveTaxRate / 100)) : 0;
      const netProfit = preTaxProfit - tax;

      return {
        year: yr.year,
        revenue,
        operatingCosts,
        ebitda,
        depreciation,
        ebit,
        interest,
        preTaxProfit,
        tax,
        netProfit,
      };
    });

    // Ratios agrégés sur la 1re année de pleine activité (ou cumul 5 ans) pour éviter les faux 0 % / NaN % sur pérennes
    const totalRev5y = incomeStatementYears.reduce((s, y) => s + y.revenue, 0);
    const totalOpex5y = incomeStatementYears.reduce((s, y) => s + y.operatingCosts, 0);
    const totalEbitda5y = incomeStatementYears.reduce((s, y) => s + y.ebitda, 0);
    const totalNet5y = incomeStatementYears.reduce((s, y) => s + y.netProfit, 0);

    const annualDebtService = annualPrincipal + financing.loanAmount * financing.annualInterestRate * 0.6;
    const avgEbitda = totalEbitda5y / Math.max(1, incomeStatementYears.length);
    const dscr = annualDebtService > 0 ? Number((avgEbitda / annualDebtService).toFixed(2)) : 0;

    const grossMargin = totalRev5y > 0 ? Number((((totalRev5y - totalOpex5y) / totalRev5y) * 100).toFixed(1)) : 0;
    const ebitdaMargin = totalRev5y > 0 ? Number(((totalEbitda5y / totalRev5y) * 100).toFixed(1)) : 0;
    const netMargin = totalRev5y > 0 ? Number(((totalNet5y / totalRev5y) * 100).toFixed(1)) : 0;
    const roi =
      financing.safeTotalCost > 0
        ? Number((((totalNet5y / Math.max(1, incomeStatementYears.length)) / financing.safeTotalCost) * 100).toFixed(1))
        : 0;
    const roe =
      financing.ownContribution > 0
        ? Number((((totalNet5y / Math.max(1, incomeStatementYears.length)) / financing.ownContribution) * 100).toFixed(1))
        : 0;

    const ratios = {
      grossMargin,
      ebitdaMargin,
      netMargin,
      roi,
      roe,
      debtRatio: financing.debtRatio,
      currentRatio: financing.safeTotalCost > 0 ? Number(((financing.workingCapital + Math.max(0, incomeStatementYears[0]?.revenue || 0) * 0.25) / Math.max(1, financing.safeTotalCost * 0.2)).toFixed(2)) : 1.5,
      dscr,
    };

    // Plan de trésorerie mensuel (Année 1) : 100 % du CA distribué selon la date de récolte, CAPEX en Mois 1, OPEX lissé sur 12 mois
    const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];
    const y1Revenue = incomeStatementYears[0]?.revenue || 0;
    const y1Opex = incomeStatementYears[0]?.operatingCosts || 0;
    const harvestMonthIdx = Math.min(11, Math.max(3, (result.timeToHarvestMonths || 5) - 1));

    // Répartition des encaissements (100 % du CA An 1, jamais de perte de 20 %)
    const inflowShares = Array(12).fill(0);
    if (y1Revenue > 0) {
      if ((result.timeToHarvestMonths || 4) <= 4) {
        // Multi-cycles : 2 campagnes dans l'année
        inflowShares[harvestMonthIdx] = 0.45;
        inflowShares[Math.min(11, harvestMonthIdx + 5)] = 0.55;
      } else {
        // Récolte étalée sur 2 mois
        const m1 = Math.min(10, harvestMonthIdx);
        inflowShares[m1] = 0.6;
        inflowShares[m1 + 1] = 0.4;
      }
    }

    let cumul = financing.ownContribution + financing.loanAmount; // Trésorerie initiale mobilisée
    const cashFlow = months.map((month, i) => {
      const inflow = Math.round(y1Revenue * inflowShares[i]);
      const capexOut = i === 0 ? totalCapitalized : 0;
      const opexOut = Math.round(y1Opex / 12);
      const outflow = capexOut + opexOut;
      const netCash = inflow - outflow;
      cumul += netCash;
      return {
        month,
        inflow,
        outflow,
        netCash,
        cumulative: Math.round(cumul),
      };
    });

    // Scénarios de sensibilité mathématiquement cohérents MÊME en cas de perte :
    // Optimiste = CA +15 %, Charges -5 % ; Prudent = CA -20 %, Charges +10 %
    const refYear = incomeStatementYears.find((y) => y.revenue > 0) || incomeStatementYears[0];
    const baseRev = refYear?.revenue || 0;
    const baseCharges = (refYear?.operatingCosts || 0) + (refYear?.depreciation || 0) + (refYear?.interest || 0);

    const optRev = Math.round(baseRev * 1.15);
    const optCost = Math.round(baseCharges * 0.95);
    const realRev = Math.round(baseRev);
    const realCost = Math.round(baseCharges);
    const pessRev = Math.round(baseRev * 0.8);
    const pessCost = Math.round(baseCharges * 1.1);

    return {
      incomeStatement: { years: incomeStatementYears },
      depreciationTable,
      cashFlow,
      ratios,
      scenarios: {
        optimistic: { revenue: optRev, cost: optCost, profit: optRev - optCost },
        realistic: { revenue: realRev, cost: realCost, profit: realRev - realCost },
        pessimistic: { revenue: pessRev, cost: pessCost, profit: pessRev - pessCost },
      },
    };
  }

  private static generateExecutiveSummary(
    result: SimResult,
    regime: TaxRegime,
    financing: ReturnType<typeof BusinessPlanService.computeFinancingStructure>,
    statements: FinancialStatements
  ): ExecutiveSummary {
    const years = statements.incomeStatement.years;
    const safeMarketPrice = Math.max(1, result.marketPricePerKg || 1);

    // Flux de trésorerie projet (t=0 : -Investissement total, t=1..5 : CAF = Résultat net + Amortissements)
    const initialOutlay = -(financing.safeTotalCost + financing.workingCapital);
    const operatingCashFlows = years.map((y) => y.netProfit + y.depreciation);
    const fullCashFlows = [initialOutlay, ...operatingCashFlows];

    const irr = this.calculateIRR(fullCashFlows);
    const npv = this.calculateNPV(fullCashFlows, 0.1);

    // Payback exact par croisement du cash-flow cumulé (en mois, sans double-comptage)
    let paybackPeriod = 999;
    let cumulativeCf = initialOutlay;
    for (let i = 0; i < operatingCashFlows.length; i++) {
      const cf = operatingCashFlows[i];
      if (cumulativeCf + cf >= 0 && cf > 0) {
        const fractionOfYear = Math.abs(cumulativeCf) / cf;
        paybackPeriod = Math.max(1, Math.round((i + fractionOfYear) * 12));
        break;
      }
      cumulativeCf += cf;
    }

    // Seuil de rentabilité annuel (charges fixes / taux de marge sur coûts variables)
    const refYear = years.find((y) => y.revenue > 0) || years[0];
    const fixedCosts = (refYear?.depreciation || 0) + (refYear?.interest || 0) + (refYear?.operatingCosts || 0) * 0.35;
    const variableRatio = refYear && refYear.revenue > 0 ? Math.min(0.85, (refYear.operatingCosts * 0.65) / refYear.revenue) : 0.45;
    const contributionRatio = Math.max(0.15, 1 - variableRatio);
    const breakEvenRevenue = Math.round(fixedCosts / contributionRatio);
    const breakEvenQuantity = Math.round(breakEvenRevenue / safeMarketPrice);

    const avgAnnualNetProfit = years.reduce((s, y) => s + y.netProfit, 0) / Math.max(1, years.length);
    const projectedROI =
      financing.safeTotalCost > 0
        ? Number(Math.max(-100, Math.min(500, (avgAnnualNetProfit / financing.safeTotalCost) * 100)).toFixed(1))
        : 0;

    return {
      investmentRequired: financing.safeTotalCost,
      ownContribution: financing.ownContribution,
      loanAmount: financing.loanAmount,
      workingCapital: financing.workingCapital,
      projectedROI,
      IRR: irr,
      NPV: npv,
      DSCR: statements.ratios.dscr,
      paybackPeriod,
      breakEvenQuantity,
      breakEvenRevenue,
      taxIncentives: regime.corporateTax.exemptions,
      riskLevel: result.financialRisk === 'high' ? 'HIGH' : result.financialRisk === 'medium' ? 'MEDIUM' : 'LOW',
      viabilityStatus: result.viabilityStatus,
      viabilityScore: result.viabilityScore,
    };
  }

  private static async generateMarketAnalysis(result: SimResult): Promise<MarketAnalysis> {
    const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];
    const basePrice = Math.max(50, result.marketPricePerKg || 300);

    // Saisonnalité déterministe (plus de Math.random() instable entre deux rendus)
    const seasonalProfile = [1.08, 1.12, 1.14, 1.06, 0.96, 0.90, 0.88, 0.92, 0.96, 1.02, 1.08, 1.15];
    const prices = seasonalProfile.map((factor) => Math.round(basePrice * factor));
    const trend = prices[11] > prices[0] ? 'UP' : prices[11] < prices[0] ? 'DOWN' : 'STABLE';

    return {
      priceTrend: {
        months,
        prices,
        trend,
        volatility: this.calculateVolatility(prices),
      },
      competition: {
        regionalAveragePrice: Math.round(basePrice * 0.96),
        projectPrice: basePrice,
        competitiveness: 4,
      },
      distributionChannels: [
        {
          channel: 'LOCAL',
          margin: 0.28,
          volume: Math.round((result.expectedYieldKg || 0) * 0.6),
          recommendation: 'Marchés urbains & grossistes de proximité — paiement comptant rapide',
        },
        {
          channel: 'REGIONAL',
          margin: 0.24,
          volume: Math.round((result.expectedYieldKg || 0) * 0.3),
          recommendation: 'Contrats d’approvisionnement (hôtels, supermarchés, transformateurs)',
        },
        {
          channel: 'EXPORT',
          margin: 0.38,
          volume: Math.round((result.expectedYieldKg || 0) * 0.1),
          recommendation: 'Débouché sous-régional ou export après calibrage et traçabilité',
        },
      ],
      swot: this.generateSWOT(result),
    };
  }

  private static generateTechnicalPlan(result: SimResult): TechnicalPlan {
    const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];
    const areaRef = Math.max(1, Math.round(result.areaHectares || 1));

    const calendar = months.map((month, i) => ({
      month,
      activities: this.getMonthlyActivities(i, result.timeToHarvestMonths || 5, result.isLivestock, result.isPisciculture),
      labor: Math.max(1, areaRef * 2),
      costs: Math.round(((result.totalCost || 0) / 12) * (1 + Math.sin((i * Math.PI) / 6) * 0.25)),
    }));

    const capitalItems = (result.costBreakdown || [])
      .filter((c) => c.amount >= 500_000)
      .map((c) => c.category);

    return {
      calendar,
      laborRequirements: {
        permanent: Math.max(1, Math.round(areaRef * 0.5)),
        seasonal: Math.max(2, areaRef * 3),
        totalCost: (result.costBreakdown || []).find((c) => c.category.toLowerCase().includes('main'))?.amount || 0,
      },
      infrastructure: {
        existing: [
          result.soilData?.texture ? `Parcelle localisée (sol ${result.soilData.texture})` : 'Terrain identifié',
          result.isPisciculture ? "Accès source d'eau aquacole" : result.isLivestock ? 'Site dédié élevage' : 'Accès piste agricole',
        ],
        needed: capitalItems.length > 0 ? capitalItems : ['Stockage & petit outillage'],
        priority: 'HIGH',
      },
      certifications: this.getCertifications(result.cropId),
    };
  }

  private static generateRiskAssessment(result: SimResult): RiskAssessment {
    const baseRev = result.revenue || result.projection?.[1]?.revenue || 0;
    const baseCost = result.totalCost || 0;
    const baseQty = result.expectedYieldKg || 0;
    const basePrice = result.marketPricePerKg || 0;

    const sensitivityAnalysis = {
      priceVariation: [-20, -10, 0, 10, 20].map((change) => ({
        change,
        impact: Math.round((change / 100) * baseRev),
      })),
      yieldVariation: [-30, -15, 0, 15, 30].map((change) => ({
        change,
        impact: Math.round((change / 100) * baseQty * basePrice),
      })),
      costVariation: [10, 20, 30].map((change) => ({
        change,
        impact: Math.round((change / 100) * baseCost),
      })),
    };

    if (result.isPisciculture) {
      return {
        sensitivityAnalysis,
        riskMatrix: [
          {
            risk: "Chute d'oxygène dissous / Panne énergétique",
            probability: 'HIGH',
            impact: 'HIGH',
            mitigation: 'Secours solaire ou groupe électrogène dédié + suivi quotidien O₂',
          },
          {
            risk: "Qualité de l'eau (ammoniac / nitrites)",
            probability: 'MEDIUM',
            impact: 'HIGH',
            mitigation: 'Renouvellement contrôlé 10-30 %/jour et kits de test pH/NH₃',
          },
          {
            risk: "Hausse du coût de l'aliment extrudé",
            probability: 'HIGH',
            impact: 'HIGH',
            mitigation: 'Achats groupés en début de cycle et suivi strict du FCR',
          },
          {
            risk: 'Cannibalisme & hétérogénéité de taille',
            probability: 'MEDIUM',
            impact: 'MEDIUM',
            mitigation: 'Calibrage / tri par taille toutes les 2 à 3 semaines',
          },
          {
            risk: 'Volatilité des prix face au poisson congelé importé',
            probability: 'MEDIUM',
            impact: 'MEDIUM',
            mitigation: 'Contrats directs restaurants/maquis + transformation fumée',
          },
        ],
        insuranceRecommendations: [
          'Assurance équipements (bacs, pompes, installation solaire) : 1 à 2 %/an',
          'Fonds de précaution énergie & mortalité : 15 % du coût de cycle',
          'Responsabilité civile exploitation : 50 000 FCFA/an',
        ],
      };
    }

    if (result.isLivestock) {
      return {
        sensitivityAnalysis,
        riskMatrix: [
          {
            risk: 'Risque sanitaire / Épizootie',
            probability: result.financialRisk === 'high' ? 'HIGH' : 'MEDIUM',
            impact: 'HIGH',
            mitigation: 'Plan de vaccination homologué, quarantaine des entrées et suivi vétérinaire',
          },
          {
            risk: 'Mortalité anormale du cheptel',
            probability: 'MEDIUM',
            impact: 'HIGH',
            mitigation: 'Biosécurité, conduite en bandes séparées et ventilation des abris',
          },
          {
            risk: 'Volatilité des prix du bétail',
            probability: 'MEDIUM',
            impact: 'MEDIUM',
            mitigation: 'Ciblage des pics de demande (fêtes) et contrats directs abattoirs/bouchers',
          },
          {
            risk: 'Hausse des coûts alimentaires',
            probability: 'HIGH',
            impact: 'HIGH',
            mitigation: 'Stockage d’aliments à la récolte et production fourragère sur parcelle',
          },
          {
            risk: 'Stress thermique',
            probability: 'MEDIUM',
            impact: 'MEDIUM',
            mitigation: 'Ombrage, toiture isolée et eau fraîche en continu',
          },
        ],
        insuranceRecommendations: [
          'Assurance mortalité cheptel (selon offre locale) : 3 à 5 % de la valeur assurée',
          'Assurance bâtiments et équipements : 1 %/an',
          "Responsabilité civile de l'exploitant : 50 000 FCFA/an",
        ],
      };
    }

    return {
      sensitivityAnalysis,
      riskMatrix: [
        {
          risk: 'Risque climatique (poches de sécheresse)',
          probability: result.recommendations?.advice?.toLowerCase().includes('pluvial') ? 'HIGH' : 'MEDIUM',
          impact: 'HIGH',
          mitigation: 'Irrigation sécurisée (forage / goutte-à-goutte) et paillage organique',
        },
        {
          risk: 'Volatilité des prix bord-champ à la récolte',
          probability: 'MEDIUM',
          impact: 'MEDIUM',
          mitigation: 'Décalage de calendrier (contre-saison), stockage ou contrats acheteurs',
        },
        {
          risk: 'Inflation des intrants (semences, engrais)',
          probability: 'MEDIUM',
          impact: 'HIGH',
          mitigation: 'Achats groupés en coopérative et compostage / amendement organique',
        },
        {
          risk: 'Gouvernance à distance & pertes sur parcelle',
          probability: result.employmentModel === 'hired_workers' ? 'HIGH' : 'LOW',
          impact: 'MEDIUM',
          mitigation:
            result.employmentModel === 'hired_workers'
              ? 'Suivi hebdomadaire avec relevés photo/pesée et intéressement aux résultats'
              : 'Alignement d’intérêts par présence permanente sur site',
        },
        {
          risk: 'Pression phytosanitaire & pertes post-récolte',
          probability: result.recommendations?.riskWarning ? 'HIGH' : 'MEDIUM',
          impact: 'HIGH',
          mitigation: result.recommendations?.riskWarning || 'Protection intégrée (IPM) et tri rapide post-récolte',
        },
      ],
      insuranceRecommendations: [
        'Assurance récolte indicielle météo (ex. CNAAS / assureurs locaux) : 2 à 3 % du CA',
        'Assurance matériel agricole et pompage : 1 % de la valeur',
        'Responsabilité civile exploitation : 50 000 FCFA/an',
      ],
    };
  }

  /**
   * Calcul robuste du TRI (IRR) incluant le flux initial négatif t=0.
   * Utilise une dichotomie bornée [-95 %, +500 %] (toujours convergente, sans divergence de Newton).
   */
  public static calculateIRR(cashFlows: number[]): number {
    if (!cashFlows || cashFlows.length < 2) return 0;
    const hasNegative = cashFlows.some((v) => v < 0);
    const hasPositive = cashFlows.some((v) => v > 0);
    if (!hasNegative || !hasPositive) return hasPositive ? 100 : -100;

    const sumCF = cashFlows.reduce((a, b) => a + b, 0);
    if (sumCF <= 0) {
      // Projet ne récupère pas son capital sur l'horizon : estimer un TRI négatif borné
      const totalOut = Math.abs(cashFlows.filter((v) => v < 0).reduce((a, b) => a + b, 0));
      const totalIn = cashFlows.filter((v) => v > 0).reduce((a, b) => a + b, 0);
      if (totalOut === 0) return 0;
      const ratio = totalIn / totalOut;
      return Number(Math.max(-95, (Math.pow(Math.max(0.01, ratio), 1 / (cashFlows.length - 1)) - 1) * 100).toFixed(1));
    }

    const npvAt = (rate: number) =>
      cashFlows.reduce((acc, cf, t) => acc + cf / Math.pow(1 + rate, t), 0);

    let low = -0.95;
    let high = 5.0; // 500 %
    if (npvAt(high) > 0) return 500;

    for (let i = 0; i < 80; i++) {
      const mid = (low + high) / 2;
      const val = npvAt(mid);
      if (Math.abs(val) < 1e-4) return Number((mid * 100).toFixed(1));
      if (val > 0) low = mid;
      else high = mid;
    }

    return Number((((low + high) / 2) * 100).toFixed(1));
  }

  public static calculateNPV(cashFlows: number[], discountRate = 0.1): number {
    if (!cashFlows || cashFlows.length === 0) return 0;
    const npv = cashFlows.reduce((acc, cf, t) => acc + cf / Math.pow(1 + discountRate, t), 0);
    return Math.round(npv);
  }

  private static calculateVolatility(prices: number[]): number {
    if (!prices.length) return 0;
    const mean = prices.reduce((a, b) => a + b, 0) / prices.length;
    if (mean === 0) return 0;
    const variance = prices.reduce((sum, price) => sum + Math.pow(price - mean, 2), 0) / prices.length;
    return Math.round((Math.sqrt(variance) / mean) * 100);
  }

  private static generateSWOT(result: SimResult): MarketAnalysis['swot'] {
    if (result.isPisciculture) {
      return {
        strengths: [
          `${result.cropName || 'Pisciculture'} — forte demande urbaine en protéines fraîches`,
          'Cycles courts (4 à 6 mois) permettant 2 récoltes/an',
          `Score de faisabilité aquacole : ${result.viabilityScore ?? 75}/100`,
        ],
        weaknesses: [
          "Sensibilité élevée aux coupures d'aération et qualité d'eau",
          "Part importante de l'aliment extrudé dans le coût de revient",
          'Besoin de technicité sur le tri et le suivi du FCR',
        ],
        opportunities: [
          'Forte substitution aux importations de poissons congelés',
          'Valorisation à haute marge en poisson fumé / transformé',
          'Intégration aquaponique ou fertigation maraîchère',
        ],
        threats: [
          'Fluctuation des prix des aliments importés',
          'Pannes électriques prolongées sans secours solaire',
          'Qualité variable des alevins sur le marché local',
        ],
      };
    }

    if (result.isLivestock) {
      return {
        strengths: [
          `${result.cropName || 'Élevage'} — demande locale soutenue toute l'année`,
          'Valorisation multi-produits (viande, fumier organique, sous-produits)',
          `Score de viabilité zoo-économique : ${result.viabilityScore ?? 65}/100`,
        ],
        weaknesses: [
          result.recommendations?.riskWarning || 'Exigence stricte de biosécurité et suivi vétérinaire',
          'Sensibilité aux coûts des matières premières alimentaires',
          'CAPEX initial en bâtiments et équipements',
        ],
        opportunities: [
          'Croissance démographique et urbanisation en Afrique de l’Ouest',
          'Pics tarifaires prévisibles lors des fêtes religieuses et familiales',
          'Synergie directe avec les cultures (fourrage + compost)',
        ],
        threats: [
          'Épizooties régionales et stress thermique',
          'Hausse du prix du maïs et des tourteaux',
          'Concurrence des découpes congelées importées',
        ],
      };
    }

    const adviceFirst = result.recommendations?.advice?.split('.')?.[0] || `Filière ${result.cropName || result.cropId || 'agricole'}`;
    return {
      strengths: [
        `Adéquation terrain : ${adviceFirst}`,
        `Rendement cible modélisé : ${(result.yieldPerHaKg ?? 0).toLocaleString('fr-FR')} kg/ha`,
        `Prix de référence : ${(result.marketPricePerKg ?? 0).toLocaleString('fr-FR')} FCFA/kg`,
      ],
      weaknesses: [
        result.recommendations?.riskWarning || 'Dépendance à la maîtrise technique de la conduite culturale',
        (result.timeToHarvestMonths ?? 4) > 12 ? 'Délai de retour long avant pleine production' : 'Exposition aux aléas météo et pertes post-récolte',
        "Organisation de la main-d'œuvre lors des pics de travaux",
      ],
      opportunities: [
        'Débouchés urbains, agro-transformateurs et marchés sous-régionaux',
        'Valorisation des co-produits et différenciation qualité/contre-saison',
        'Exonérations fiscales et douanières agricoles disponibles selon pays',
      ],
      threats: [
        'Volatilité saisonnière des prix bord-champ',
        'Variabilité pluviométrique et pression parasitaire',
        'Hausse du coût des intrants et du transport',
      ],
    };
  }

  private static getMonthlyActivities(
    monthIndex: number,
    harvestMonths: number,
    isLivestock?: boolean,
    isPisciculture?: boolean
  ): string[] {
    if (isPisciculture) {
      const cyclePos = monthIndex % 6;
      if (cyclePos === 0) return ['Préparation & désinfection des bacs', 'Empoissonnement alevins calibrés'];
      if (cyclePos === 1) return ['Alimentation démarrage', 'Suivi quotidien pH / O₂'];
      if (cyclePos === 2) return ['Tri par calibre (anti-cannibalisme)', 'Ajustement rations croissance'];
      if (cyclePos === 3) return ['Croissance intensive', 'Contrôle FCR et renouvellement eau'];
      if (cyclePos === 4) return ['Finition & pré-commercialisation', 'Prospection acheteurs'];
      return ['Pêche de récolte & vente', 'Nettoyage et vide sanitaire'];
    }

    if (isLivestock) {
      if (monthIndex === 0) return ['Désinfection bâtiment & vide sanitaire', 'Mise en place du lot'];
      if (monthIndex === 1) return ['Ration démarrage', 'Prophylaxie / vaccinations programmées'];
      if (monthIndex === 5 || monthIndex === 11) return ['Finition du lot', 'Commercialisation & bilan sanitaire'];
      return ['Suivi alimentaire & pesées', 'Contrôle sanitaire et entretien litière'];
    }

    if (monthIndex === 0) return ['Défrichement & préparation du sol', 'Commande des semences et amendements'];
    if (monthIndex === 1) return ['Labour, billonnage et fumure de fond', "Installation / test de l'irrigation"];
    if (monthIndex === 2) return ['Semis / Repiquage', 'Suivi de levée et regarnissage'];
    if (monthIndex === Math.min(11, harvestMonths - 1) || monthIndex === Math.min(11, harvestMonths)) {
      return ['Récolte et tri qualité', 'Conditionnement et mise en marché'];
    }
    if (monthIndex === 11) return ['Bilan de campagne & entretien matériel', 'Préparation de la rotation suivante'];
    return ['Désherbage, sarclage et fertilisation fractionnée', 'Surveillance phytosanitaire (IPM) et irrigation'];
  }

  private static getCertifications(cropId?: string): string[] {
    const base = ['Bonnes Pratiques Agricoles (BPA / GlobalG.A.P.)'];
    if (cropId === 'anacarde_benin' || cropId === 'mangue-contre-saison' || cropId === 'ananas' || cropId === 'avocat') {
      base.push('Certification Agriculture Biologique (ECOCERT)', 'Commerce Équitable (Fairtrade)');
    } else if (cropId === 'moringa' || cropId === 'spiruline' || cropId === 'gingembre') {
      base.push('Traçabilité sanitaire HACCP / ISO 22000', 'Certification Bio Export');
    } else {
      base.push('Traçabilité sanitaire locale / Qualité coopérative');
    }
    return base;
  }
}
