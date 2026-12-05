export type PersonaType =
  | 'P1_ABSENTEE'
  | 'P2_RESIDENT'
  | 'P3_INSTITUTION'
  | 'P4_AUTONOMOUS'
  | 'P5_AGTECH';

export interface ClimateData {
  dailyRainfallMm: number[];
  dailyTempMinC: number[];
  dailyTempMaxC: number[];
  dailyEt0Mm: number[]; // Reference evapotranspiration
}

export interface SoilProfile {
  ph: number;
  nitrogenN: number; // kg/ha
  phosphorusP: number; // kg/ha
  potassiumK: number; // kg/ha
  waterHoldingCapacityMm: number; // RU (Réserve Utile) in mm
  fieldCapacityMm: number;
  wiltingPointMm: number;
}

export interface PhenologyStage {
  stage: 'SEMIS' | 'LEVEE' | 'CROISSANCE_VEGETATIVE' | 'FLORAISON' | 'MATURITE';
  bbchStart: number;
  bbchEnd: number;
  requiredGdd: number; // Growing Degree Days
  kc: number; // Crop coefficient
}

export interface CropModel {
  id: string;
  name: string;
  baseTempC: number;
  maxTempC: number;
  optimalTempMinC: number;
  optimalTempMaxC: number;
  stages: PhenologyStage[];
  yieldPotentialKgHa: number;
  waterStressSensitivities: number[]; // Ky for each stage
  caloriePerKg: number;
}

export interface ParcelCosts {
  seeds: number;
  fertilizers: number;
  pesticides: number;
  laborHours: number;
  laborRatePerHour: number;
  mechanization: number;
  irrigation: number;
  maintenance: number;
}

export interface LivestockModel {
  type: 'BOVINE' | 'PORCINE' | 'POULTRY';
  cycleDays: number;
  dailyFeedIntakeKg: number;
  foragePreference: string[];
}

export interface PersonaConfig {
  managementDiscountRate: number; // P1
  familyLaborAvailableHoursPerDay: number; // P2
  amortizationRate: number; // P3
  corporateTaxRate: number; // P3
  interestRate: number; // P3
  targetDSCR: number; // P3
  householdDailyCalorieNeed: number; // P4
  startupBurnRateMonth: number; // P5
  startupFunds: number; // P5
}

export interface SimulationResult {
  // Agronomic Output
  totalGdd: number;
  finalYieldKgHa: number;
  yieldReductionDueToWaterStressPercent: number;
  yieldReductionDueToThermalStressPercent: number;
  
  // Economic Output
  totalVariableCosts: number;
  expectedRevenue: number;
  netMargin: number;
  valueAtRisk95: number;
  
  // Livestock Output (if applicable)
  forageAutonomyIndex: number;
  
  // Persona Specific Output
  personaMetrics: Record<string, any>;
}
