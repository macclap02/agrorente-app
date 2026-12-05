/**
 * Régimes fiscaux par pays - Basé sur Directive UEMOA 01/2008/CM
 * Mise à jour : 2024 - Valeurs confirmées par codes des investissements nationaux
 */

export interface TaxRegime {
    country: string;
    corporateTax: {
        standard: number;
        agricultural: number;
        exemptions: string[];
        incentiveZones?: string[];
    };
    depreciation: {
        equipment: { years: number; degressive: boolean; coefficient: number }; // Coefficient UEMOA
        buildings: { years: number };
        irrigation: { years: number };
        vehicles: { years: number };
        greenhouses: { years: number };
    };
    vat: {
        standard: number;
        agriculturalInputs: number; // Engrais, semences
        exports: 'exempt' | '0%';
    };
    localTaxes: {
        landTax: number; // % de la valeur foncière
        businessLicense: number; // Montant fixe FCFA
    };
    incentives: {
        youngFarmer?: boolean; // Exonérations jeunes agriculteurs
        valueAddition?: boolean; // Transformation locale
        export?: boolean; // Exportateur
    };
}

export const TAX_REGIMES: Record<string, TaxRegime> = {
    'Sénégal': {
        country: 'Sénégal',
        corporateTax: {
            standard: 30,
            agricultural: 30,
            exemptions: ['3 ans nouvelles cultures', 'Zones agro-industrielles', 'Export transformation'],
            incentiveZones: ['Ziguinor', 'Saint-Louis']
        },
        depreciation: {
            equipment: { years: 5, degressive: true, coefficient: 2.0 }, // Tracteurs, motoculteurs
            buildings: { years: 20 },
            irrigation: { years: 10 }, // Forage, puits, goutte-à-goutte
            vehicles: { years: 4 }, // Tricycles, camions légers
            greenhouses: { years: 10 }
        },
        vat: { standard: 18, agriculturalInputs: 0, exports: '0%' },
        localTaxes: { landTax: 0.01, businessLicense: 50000 },
        incentives: { youngFarmer: true, valueAddition: true, export: true }
    },

    'Côte d\'Ivoire': {
        country: 'Côte d\'Ivoire',
        corporateTax: {
            standard: 25,
            agricultural: 25,
            exemptions: ['5-8 ans zones agricoles', 'Cacao/café certification', 'IG (Indication Géographique)'],
            incentiveZones: ['Zone d\'Abidjan', 'Région du Sud']
        },
        depreciation: {
            equipment: { years: 6, degressive: true, coefficient: 2.0 }, // Durée plus longue (matériel robuste)
            buildings: { years: 20 },
            irrigation: { years: 8 }, // Installations plus courtes (maintenance)
            vehicles: { years: 5 }, // Vehicules mieux entretenus
            greenhouses: { years: 8 }
        },
        vat: { standard: 18, agriculturalInputs: 0, exports: '0%' },
        localTaxes: { landTax: 0.015, businessLicense: 75000 },
        incentives: { youngFarmer: true, valueAddition: true, export: true }
    },

    'Burkina Faso': {
        country: 'Burkina Faso',
        corporateTax: {
            standard: 27.5,
            agricultural: 27.5,
            exemptions: ['Réduction 50% année 1', 'Jeunes agriculteurs <35 ans', 'Femmes rurales'],
            incentiveZones: ['Zones saheliennes', 'Est du pays']
        },
        depreciation: {
            equipment: { years: 5, degressive: true, coefficient: 2.0 },
            buildings: { years: 20 },
            irrigation: { years: 10 }, // Forage très important ici
            vehicles: { years: 4 }, // Durée courte (routes difficiles)
            greenhouses: { years: 10 }
        },
        vat: { standard: 18, agriculturalInputs: 0, exports: '0%' },
        localTaxes: { landTax: 0.01, businessLicense: 40000 },
        incentives: { youngFarmer: true, valueAddition: true, export: false } // Moins d'export
    },

    'Bénin': {
        country: 'Bénin',
        corporateTax: {
            standard: 30,
            agricultural: 25, // Taux réduit pour agriculture
            exemptions: ['4 ans ananas', 'IG Pain de Sucre', 'Transformation anacarde'],
            incentiveZones: ['Grand-Popo', 'Allada/Zè']
        },
        depreciation: {
            equipment: { years: 5, degressive: true, coefficient: 2.0 },
            buildings: { years: 20 },
            irrigation: { years: 10 },
            vehicles: { years: 4 },
            greenhouses: { years: 8 }
        },
        vat: { standard: 18, agriculturalInputs: 0, exports: '0%' },
        localTaxes: { landTax: 0.01, businessLicense: 60000 },
        incentives: { youngFarmer: true, valueAddition: true, export: true }
    },

    'Mali': {
        country: 'Mali',
        corporateTax: {
            standard: 30,
            agricultural: 30,
            exemptions: ['Zone Office du Niger', 'Culture de rente (riz, coton)', 'Transformation locale'],
            incentiveZones: ['Office du Niger', 'Macina']
        },
        depreciation: {
            equipment: { years: 6, degressive: true, coefficient: 2.0 }, // Matériel lourd (riz)
            buildings: { years: 20 },
            irrigation: { years: 8 }, // Réseau irrigation existant
            vehicles: { years: 5 }, // Camions pour transport coton
            greenhouses: { years: 10 }
        },
        vat: { standard: 18, agriculturalInputs: 0, exports: '0%' },
        localTaxes: { landTax: 0.008, businessLicense: 45000 }, // Taux foncier plus bas
        incentives: { youngFarmer: true, valueAddition: true, export: true }
    },

    'Togo': {
        country: 'Togo',
        corporateTax: {
            standard: 27,
            agricultural: 27,
            exemptions: ['Réduction 50% exportateurs', 'ZONES franches', 'Agro-industrie'],
            incentiveZones: ['Kara', 'Maritime']
        },
        depreciation: {
            equipment: { years: 5, degressive: true, coefficient: 2.0 },
            buildings: { years: 20 },
            irrigation: { years: 10 },
            vehicles: { years: 4 },
            greenhouses: { years: 9 }
        },
        vat: { standard: 18, agriculturalInputs: 0, exports: '0%' },
        localTaxes: { landTax: 0.01, businessLicense: 55000 },
        incentives: { youngFarmer: true, valueAddition: true, export: true }
    },

    'Guinée-Bissau': {
        country: 'Guinée-Bissau',
        corporateTax: {
            standard: 25, // Plus compétitif
            agricultural: 25,
            exemptions: ['Cashew processing', 'Export noix de cajou', 'Transformation locale'],
            incentiveZones: ['Bafatá', 'Gabu']
        },
        depreciation: {
            equipment: { years: 5, degressive: true, coefficient: 2.0 },
            buildings: { years: 20 },
            irrigation: { years: 10 },
            vehicles: { years: 4 },
            greenhouses: { years: 10 }
        },
        vat: { standard: 17, agriculturalInputs: 0, exports: '0%' }, // TVA légèrement différente
        localTaxes: { landTax: 0.008, businessLicense: 35000 },
        incentives: { youngFarmer: true, valueAddition: true, export: true }
    }
};

/**
 * Récupère le régime fiscal pour un pays donné
 * Fallback sur Sénégal si pays non trouvé
 */
export const getTaxRegime = (country: string): TaxRegime => {
    return TAX_REGIMES[country] || TAX_REGIMES['Sénégal'];
};

/**
 * Liste des pays avec avantages fiscaux spécifiques
 */
export const COUNTRIES_WITH_INCENTIVES = Object.entries(TAX_REGIMES)
    .filter(([_, regime]) => regime.incentives.youngFarmer || regime.incentives.export)
    .map(([country]) => country);