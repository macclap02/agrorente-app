// project/src/data/crops_financial_data.ts

export interface CropFinancialSpecs {
    id: string;
    maxYieldPerHa: number; // in tonnes
    cyclesPerYear: number;
    harvestLossFactor: number; // 0.1 to 0.3 typically
    conservativePrice: number; // FCFA/kg
    investmentPerHa: number; // FCFA
}

export const cropsFinancialData: Record<string, CropFinancialSpecs> = {
    'piment': {
        id: 'piment',
        maxYieldPerHa: 15,
        cyclesPerYear: 2,
        harvestLossFactor: 0.25, // Perissable
        conservativePrice: 600, // Price can drop to 400 or go to 1500
        investmentPerHa: 2000000
    },
    'ananas': {
        id: 'ananas',
        maxYieldPerHa: 40,
        cyclesPerYear: 0.6, // Grows in 18 months
        harvestLossFactor: 0.15,
        conservativePrice: 250,
        investmentPerHa: 3000000
    },
    'moringa': {
        id: 'moringa',
        maxYieldPerHa: 12,
        cyclesPerYear: 4,
        harvestLossFactor: 0.1,
        conservativePrice: 2000, // Dried powder potential
        investmentPerHa: 1500000
    },
    'riz': {
        id: 'riz',
        maxYieldPerHa: 6,
        cyclesPerYear: 2,
        harvestLossFactor: 0.1,
        conservativePrice: 350,
        investmentPerHa: 1500000
    },
    'mais': {
        id: 'mais',
        maxYieldPerHa: 5,
        cyclesPerYear: 2,
        harvestLossFactor: 0.1,
        conservativePrice: 200,
        investmentPerHa: 600000
    },
    'fraise': {
        id: 'fraise',
        maxYieldPerHa: 20, // Tonnes per ha
        cyclesPerYear: 1,
        harvestLossFactor: 0.3, // Very perishable
        conservativePrice: 3500, // Premium market
        investmentPerHa: 15000000 // Very high (Greenhouse + Cold storage)
    },
    'mushrooms': {
        id: 'mushrooms',
        maxYieldPerHa: 25,
        cyclesPerYear: 6, // Quick rotation
        harvestLossFactor: 0.2,
        conservativePrice: 5000, // High demand niche
        investmentPerHa: 8000000
    }
};

export const getFinancialSpecs = (cropId: string): CropFinancialSpecs | null => {
    return cropsFinancialData[cropId] || null;
};
