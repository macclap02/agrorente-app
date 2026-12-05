/**
 * Service de Courtage Agro-Industriel & Machinisme Agricole (Agrorente Africa)
 * Gère le catalogue certifié (Hürlimann, Iseki, Galucho, Ardmac/Purever),
 * le simulateur de rentabilité par prestation de louage aux tiers (ROI & Cash-flow),
 * et la génération des bons de courtage / demandes de cotation proforma.
 */

import { customsExemptionService, ExemptionCalculationResult } from './customsExemptionService';

export type EquipmentCategory = 'tractor_heavy' | 'tractor_compact' | 'implement_soil' | 'cold_storage' | 'transport_trailer';

export interface EquipmentItem {
    id: string;
    category: EquipmentCategory;
    brand: string;
    model: string;
    title: string;
    tagline: string;
    powerCv?: number;
    priceFcfa: number;
    priceEuros: number;
    image: string;
    features: string[];
    technicalSpecs: {
        engine?: string;
        cylinders?: string;
        transmission?: string;
        hydraulics?: string;
        liftCapacityKg?: number;
        ptoRpm?: string;
        dimensions?: string;
        weightKg?: number;
        volumeM3?: number;
        tempRange?: string;
        energySource?: string;
        workingWidthM?: number;
        capacityTons?: number;
    };
    idealAreaHaMin: number;
    idealAreaHaMax: number;
    suitableCrops: string[];
    rentalMetrics: {
        workCapacityHaPerDay: number;
        standardRentalRatePerHaFcfa: number;
        fuelConsumptionLiterPerHa: number;
        fuelCostPerLiterFcfa: number;
        operatorCostPerHaFcfa: number;
        maintenanceReservePerHaFcfa: number;
    };
}

export const BROKERAGE_EQUIPMENT_CATALOG: EquipmentItem[] = [
    {
        id: 'hurlimann_xe_100',
        category: 'tractor_heavy',
        brand: 'Hürlimann',
        model: 'Série XE 100',
        title: 'Tracteur Hürlimann XE 100 (102 CV)',
        tagline: 'Haute puissance & polyvalence lourde pour grandes parcelles et défrichage/labour intensif',
        powerCv: 102,
        priceFcfa: 24500000,
        priceEuros: 37350,
        image: '/images/equipment/hurlimann-xe100.webp',
        features: [
            'Moteur 3 cylindres FARMotion 35 (2 887 cm³) Turbo Intercooler Stage V',
            'Rampe commune Common Rail haute pression (2000 bar)',
            'Boîte 15x15 avec super-réducteur (40 km/h) & inverseur synchronisé',
            'Traction 4RM et blocage de différentiel électro-hydrauliques',
            'Capacité de relevage hydraulique jusqu\'à 3 500 kg',
            'Freinage intégral à disques en bain d\'huile'
        ],
        technicalSpecs: {
            engine: 'FARMotion 35 Stage V (TI / Common Rail 2000 bar)',
            cylinders: '3 cyl / 2 887 cm³ - Couple 417 Nm (réserve 35%)',
            transmission: '15x15 avec super-réducteur (40 km/h) + Inverseur',
            hydraulics: 'Pompe 48/56 l/min - 4 à 6 distributeurs auxiliaires',
            liftCapacityKg: 3500,
            ptoRpm: '540 / 540E / 1 000 tr/min',
            weightKg: 3050,
            dimensions: 'L 3.86m x l 1.84m x H 2.50m (Empattement 2.10m)'
        },
        idealAreaHaMin: 15,
        idealAreaHaMax: 150,
        suitableCrops: ['mais', 'riz', 'soja', 'manioc', 'coton', 'anacarde', 'palmier'],
        rentalMetrics: {
            workCapacityHaPerDay: 6.5,
            standardRentalRatePerHaFcfa: 48000,
            fuelConsumptionLiterPerHa: 15,
            fuelCostPerLiterFcfa: 1200,
            operatorCostPerHaFcfa: 5000,
            maintenanceReservePerHaFcfa: 4500
        }
    },
    {
        id: 'hurlimann_xe_80',
        category: 'tractor_heavy',
        brand: 'Hürlimann',
        model: 'Série XE 80',
        title: 'Tracteur Hürlimann XE 80 (76 CV)',
        tagline: 'L\'équilibre parfait entre force de traction, maniabilité et économie de carburant',
        powerCv: 76,
        priceFcfa: 19800000,
        priceEuros: 30180,
        image: '/images/equipment/hurlimann-xe80.webp',
        features: [
            'Moteur FARMotion 35 Stage V Turbo Intercooler 76 CV',
            'Transmission 15x15 avec super-réducteur 40 km/h',
            'Direction hydrostatique avec pompe indépendante',
            'Relevage arrière EASY LIFT avec capacité de 2 500 à 3 500 kg',
            'Prise de force mécanique 540 / 540E tr/min'
        ],
        technicalSpecs: {
            engine: 'FARMotion 35 Stage V Turbo Intercooler',
            cylinders: '3 cyl / 2 887 cm³ - Couple 341 Nm',
            transmission: '15x15 synchronisée avec super-réducteur',
            hydraulics: 'Débit 48 l/min - 4 distributeurs',
            liftCapacityKg: 3500,
            ptoRpm: '540 / 540E',
            weightKg: 2950,
            dimensions: 'L 3.86m x l 1.84m x H 2.50m'
        },
        idealAreaHaMin: 8,
        idealAreaHaMax: 80,
        suitableCrops: ['mais', 'soja', 'arachide', 'sorgho', 'igname', 'maraichage'],
        rentalMetrics: {
            workCapacityHaPerDay: 5.0,
            standardRentalRatePerHaFcfa: 45000,
            fuelConsumptionLiterPerHa: 13,
            fuelCostPerLiterFcfa: 1200,
            operatorCostPerHaFcfa: 4500,
            maintenanceReservePerHaFcfa: 4000
        }
    },
    {
        id: 'iseki_tle_4550',
        category: 'tractor_compact',
        brand: 'Iseki',
        model: 'TLE 4550',
        title: 'Tracteur Compact Iseki TLE 4550 (55 CV)',
        tagline: 'Performant, maniable & idéal pour les parcelles maraîchères, serres et polyculture',
        powerCv: 55,
        priceFcfa: 14200000,
        priceEuros: 21650,
        image: '/images/equipment/iseki-tle4550.webp',
        features: [
            'Moteur 4 cylindres Iseki E4FH (2 434 cm³) Stage V Turbo Common Rail',
            'Boîte 12FR + 12TR avec inverseur synchronisé',
            'Relevage 3 points Catégorie I avec capacité 1 200 kg',
            'Prise de force TDF indépendante à commande électro-hydraulique 540 tr/min',
            'Rayon de braquage court (3.0 m) pour manœuvres aisées en verger/maraîchage'
        ],
        technicalSpecs: {
            engine: 'Iseki E4FH 4 cylindres Turbo Common Rail Stage V',
            cylinders: '4 cyl / 2 434 cm³ (55 CV @ 2600 rpm)',
            transmission: 'Mécanique 12FR + 12TR avec inverseur',
            hydraulics: 'Pompe 32,2 l/min - 2 à 4 sorties externes',
            liftCapacityKg: 1200,
            ptoRpm: '540 tr/min électro-hydraulique',
            weightKg: 1885,
            dimensions: 'L 3.45m x l 1.59m x H 2.38m'
        },
        idealAreaHaMin: 2,
        idealAreaHaMax: 30,
        suitableCrops: ['tomate', 'piment', 'oignon', 'pasteque', 'ananas', 'banane', 'papaye'],
        rentalMetrics: {
            workCapacityHaPerDay: 3.5,
            standardRentalRatePerHaFcfa: 40000,
            fuelConsumptionLiterPerHa: 9.5,
            fuelCostPerLiterFcfa: 1200,
            operatorCostPerHaFcfa: 4000,
            maintenanceReservePerHaFcfa: 3000
        }
    },
    {
        id: 'iseki_tle_3410',
        category: 'tractor_compact',
        brand: 'Iseki',
        model: 'TLE 3410',
        title: 'Tracteur Compact Iseki TLE 3410 (40 CV)',
        tagline: 'Ultracompact, économique et robuste pour petites exploitations et vergers',
        powerCv: 40,
        priceFcfa: 11500000,
        priceEuros: 17530,
        image: '/images/equipment/iseki-tle3410.webp',
        features: [
            'Moteur 3 cylindres Iseki E3FH (1 825 cm³) Stage V (40 CV)',
            'Boîte 8FR + 8TR / Option Hydrostatique HST',
            'Direction hydrostatique & 4RM indépendant',
            'Capacité de relevage 1 000 kg',
            'Poids contenu 1 435 kg pour ne pas tasser les sols fragiles'
        ],
        technicalSpecs: {
            engine: 'Iseki E3FH 3 cylindres Stage V',
            cylinders: '3 cyl / 1 825 cm³ (40 CV @ 2600 rpm)',
            transmission: '8FR + 8TR synchronisée / HST',
            hydraulics: 'Pompe 28,3 l/min',
            liftCapacityKg: 1000,
            ptoRpm: '540 tr/min indépendant',
            weightKg: 1435,
            dimensions: 'L 3.07m x l 1.38m x H 2.39m'
        },
        idealAreaHaMin: 1,
        idealAreaHaMax: 15,
        suitableCrops: ['maraichage', 'fraise', 'champignons', 'poivron', 'aubergine'],
        rentalMetrics: {
            workCapacityHaPerDay: 2.5,
            standardRentalRatePerHaFcfa: 35000,
            fuelConsumptionLiterPerHa: 7.5,
            fuelCostPerLiterFcfa: 1200,
            operatorCostPerHaFcfa: 3500,
            maintenanceReservePerHaFcfa: 2500
        }
    },
    {
        id: 'galucho_charrue_ar',
        category: 'implement_soil',
        brand: 'Galucho',
        model: 'Série AR (3 à 4 Disques)',
        title: 'Charrue à Disques Portée Galucho Série AR',
        tagline: 'Pénétration maximale et labour profond pour sols durs et caillouteux tropicaux',
        priceFcfa: 3800000,
        priceEuros: 5790,
        image: '/images/equipment/galucho-charrue-ar.webp',
        features: [
            'Corps monobloc en acier haute résistance spécial Afrique',
            'Disques de 26 ou 28 pouces en acier au bore trempé',
            'Profondeur de travail réglable de 25 à 35 cm',
            'Sécurité par boulon de rupture et paliers étanches renforcés'
        ],
        technicalSpecs: {
            workingWidthM: 1.2,
            weightKg: 680,
            dimensions: 'Attelage 3 points Cat. II'
        },
        idealAreaHaMin: 5,
        idealAreaHaMax: 200,
        suitableCrops: ['mais', 'manioc', 'coton', 'arachide', 'soja'],
        rentalMetrics: {
            workCapacityHaPerDay: 5.0,
            standardRentalRatePerHaFcfa: 45000,
            fuelConsumptionLiterPerHa: 14,
            fuelCostPerLiterFcfa: 1200,
            operatorCostPerHaFcfa: 4500,
            maintenanceReservePerHaFcfa: 3500
        }
    },
    {
        id: 'galucho_pulveriseur_gl',
        category: 'implement_soil',
        brand: 'Galucho',
        model: 'Série GL Offset (20-24 Disques)',
        title: 'Pulvériseur / Herse à Disques Galucho GL',
        tagline: 'Émiettement fin du lit de semences et enfouissement rapide des résidus',
        priceFcfa: 4200000,
        priceEuros: 6400,
        image: '/images/equipment/galucho-pulveriseur-gl.webp',
        features: [
            'Châssis tubulaire lourd en V offset (pénétration garantie sans lest)',
            'Disques crantés à l\'avant et lisses à l\'arrière',
            'Arbres de disques en acier haute traction de 38 mm',
            'Largeur de travail de 2,00 m à 2,60 m'
        ],
        technicalSpecs: {
            workingWidthM: 2.2,
            weightKg: 850,
            dimensions: 'Attelage 3 points ou traîné'
        },
        idealAreaHaMin: 5,
        idealAreaHaMax: 200,
        suitableCrops: ['mais', 'riz', 'soja', 'maraichage'],
        rentalMetrics: {
            workCapacityHaPerDay: 8.0,
            standardRentalRatePerHaFcfa: 30000,
            fuelConsumptionLiterPerHa: 9,
            fuelCostPerLiterFcfa: 1200,
            operatorCostPerHaFcfa: 4000,
            maintenanceReservePerHaFcfa: 2500
        }
    },
    {
        id: 'galucho_remorque_rb',
        category: 'transport_trailer',
        brand: 'Galucho',
        model: 'Série RB (5 Tonnes)',
        title: 'Remorque Agricole Basculante Galucho RB',
        tagline: 'Évacuation des récoltes et transport d\'intrants sur pistes difficiles',
        priceFcfa: 4900000,
        priceEuros: 7470,
        image: '/images/equipment/galucho-remorque-rb.webp',
        features: [
            'Benne basculante trilatérale ou arrière hydraulique',
            'Ridelles démontables avec réhausses à céréales',
            'Essieu tandem renforcé avec freinage hydraulique'
        ],
        technicalSpecs: {
            capacityTons: 5,
            weightKg: 1450,
            dimensions: 'Plateau 3.80m x 2.00m'
        },
        idealAreaHaMin: 5,
        idealAreaHaMax: 300,
        suitableCrops: ['toutes_cultures'],
        rentalMetrics: {
            workCapacityHaPerDay: 4.0,
            standardRentalRatePerHaFcfa: 25000,
            fuelConsumptionLiterPerHa: 6,
            fuelCostPerLiterFcfa: 1200,
            operatorCostPerHaFcfa: 4000,
            maintenanceReservePerHaFcfa: 2000
        }
    },
    {
        id: 'purever_optima_20',
        category: 'cold_storage',
        brand: 'Ardmac / Purever',
        model: 'OPTIMA 20 Modulaire (20 m³)',
        title: 'Chambre Froide Modulaire Purever OPTIMA 20',
        tagline: 'Élimination des pertes post-récolte pour maraîchage, fruits et élevage',
        priceFcfa: 7100000,
        priceEuros: 10825,
        image: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=800&q=80',
        features: [
            'Panneaux isothermes PIR haute densité certifiés Purever (80 mm isolation)',
            'Système d\'emboîtement rapide cam-lock étanche haute performance',
            'Groupe frigorifique tropicalisé certifié ambiance +43°C',
            'Alimentation électrique Réseau 400V Triphasé ou Groupe Électrogène dédié',
            'Régulation thermostatique 0°C à +12°C et contrôle d\'hygrométrie'
        ],
        technicalSpecs: {
            volumeM3: 20,
            tempRange: '0°C à +12°C réglable',
            energySource: 'Réseau 400V Triphasé ou Groupe Électrogène 8-10 kVA',
            capacityTons: 6,
            dimensions: 'L 3.2m x l 2.6m x H 2.4m'
        },
        idealAreaHaMin: 1,
        idealAreaHaMax: 8,
        suitableCrops: ['tomate', 'piment', 'ananas', 'mangue', 'papaye', 'fraise', 'poisson', 'poulet_chair', 'porc'],
        rentalMetrics: {
            workCapacityHaPerDay: 1,
            standardRentalRatePerHaFcfa: 120000,
            fuelConsumptionLiterPerHa: 0,
            fuelCostPerLiterFcfa: 0,
            operatorCostPerHaFcfa: 10000,
            maintenanceReservePerHaFcfa: 8000
        }
    },
    {
        id: 'purever_matrix_40',
        category: 'cold_storage',
        brand: 'Ardmac / Purever',
        model: 'MATRIX 40 Industriel (45 m³)',
        title: 'Chambre Froide Industrielle Purever MATRIX 40',
        tagline: 'Gamme industrielle grande capacité avec passage palette pour coopératives et export',
        priceFcfa: 13500000,
        priceEuros: 20580,
        image: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=800&q=80',
        features: [
            'Structure industrielle modulaire autoportante Purever MATRIX (panneaux 100 mm)',
            'Porte coulissante isotherme renforcée grande ouverture (passage transpalette et palettes Euro)',
            'Groupe frigorifique split ou monobloc tropicalisé forte puissance',
            'Alimentation 400V Triphasée ou Groupe Électrogène industriel 15-20 kVA',
            'Idéal pour groupements maraîchers, mangues d\'exportation et ananas'
        ],
        technicalSpecs: {
            volumeM3: 45,
            tempRange: '0°C à +12°C réglable',
            energySource: 'Réseau 400V Triphasé ou Groupe Électrogène 15-20 kVA',
            capacityTons: 15,
            dimensions: 'L 5.2m x l 3.6m x H 2.8m'
        },
        idealAreaHaMin: 5,
        idealAreaHaMax: 50,
        suitableCrops: ['tomate', 'piment', 'ananas', 'mangue', 'papaye', 'fraise', 'poisson', 'poulet_chair', 'porc'],
        rentalMetrics: {
            workCapacityHaPerDay: 1,
            standardRentalRatePerHaFcfa: 180000,
            fuelConsumptionLiterPerHa: 0,
            fuelCostPerLiterFcfa: 0,
            operatorCostPerHaFcfa: 15000,
            maintenanceReservePerHaFcfa: 12000
        }
    }
];

export interface RentalSimulationParams {
    equipmentId: string;
    ownFarmAreaHa: number;
    rentedAreaToNeighborsHa: number;
    rentalRatePerHaFcfa: number;
    seasonsPerYear: number;
    country?: string;
}

export interface RentalSimulationResult {
    equipment: EquipmentItem;
    ownWorkDaysPerYear: number;
    rentalDaysPerYear: number;
    totalActiveDays: number;
    neighborsServedCount: number;
    grossRentalRevenueAnnualFcfa: number;
    fuelCostAnnualFcfa: number;
    operatorCostAnnualFcfa: number;
    maintenanceCostAnnualFcfa: number;
    totalOperatingCostsAnnualFcfa: number;
    netRentalCashFlowAnnualFcfa: number;
    netMarginPercent: number;
    equipmentCostFcfa: number;
    paybackPeriodMonths: number;
    roiAnnualPercent: number;
    manDaysSavedForNeighbors: number;
    neighborYieldIncreasePercent: number;
    summaryPitch: string;
    customsExemption: ExemptionCalculationResult;
}

export const machineryBrokerageService = {
    getCatalog(): EquipmentItem[] {
        return BROKERAGE_EQUIPMENT_CATALOG;
    },

    getEquipmentById(id: string): EquipmentItem | undefined {
        return BROKERAGE_EQUIPMENT_CATALOG.find(e => e.id === id);
    },

    getRecommendedEquipment(areaHa: number, cropId?: string, isLivestock?: boolean, isPisciculture?: boolean): EquipmentItem[] {
        const area = Math.max(areaHa, 1);
        if (isPisciculture || (cropId && ['poisson', 'poisson_chat', 'tilapia', 'silure'].includes(cropId))) {
            return BROKERAGE_EQUIPMENT_CATALOG.filter(e => e.category === 'cold_storage');
        }
        if (area <= 5) {
            return BROKERAGE_EQUIPMENT_CATALOG.filter(e => 
                e.id === 'iseki_tle_4550' || 
                e.id === 'iseki_tle_3410' || 
                e.id === 'purever_optima_20'
            );
        } else if (area <= 15) {
            return BROKERAGE_EQUIPMENT_CATALOG.filter(e => 
                e.id === 'hurlimann_xe_80' || 
                e.id === 'iseki_tle_4550' || 
                e.id === 'galucho_charrue_ar' ||
                e.id === 'galucho_pulveriseur_gl'
            );
        } else {
            return BROKERAGE_EQUIPMENT_CATALOG.filter(e => 
                e.id === 'hurlimann_xe_100' || 
                e.id === 'hurlimann_xe_80' || 
                e.id === 'galucho_charrue_ar' || 
                e.id === 'galucho_pulveriseur_gl' ||
                e.id === 'galucho_remorque_rb'
            );
        }
    },

    calculateRentalROI(params: RentalSimulationParams): RentalSimulationResult {
        const eq = this.getEquipmentById(params.equipmentId) || BROKERAGE_EQUIPMENT_CATALOG[0];
        const m = eq.rentalMetrics;
        const seasons = params.seasonsPerYear || 2;
        
        const ownWorkDaysPerYear = Math.max(1, Math.ceil((params.ownFarmAreaHa / m.workCapacityHaPerDay) * seasons));
        const totalRentedAreaAnnual = params.rentedAreaToNeighborsHa * seasons;
        const rentalDaysPerYear = Math.ceil(totalRentedAreaAnnual / m.workCapacityHaPerDay);
        const totalActiveDays = ownWorkDaysPerYear + rentalDaysPerYear;
        const neighborsServedCount = Math.max(1, Math.round(params.rentedAreaToNeighborsHa / 2.5));
        
        const ratePerHa = params.rentalRatePerHaFcfa || m.standardRentalRatePerHaFcfa;
        const grossRentalRevenueAnnualFcfa = totalRentedAreaAnnual * ratePerHa;
        
        const fuelCostAnnualFcfa = totalRentedAreaAnnual * m.fuelConsumptionLiterPerHa * m.fuelCostPerLiterFcfa;
        const operatorCostAnnualFcfa = totalRentedAreaAnnual * m.operatorCostPerHaFcfa;
        const maintenanceCostAnnualFcfa = totalRentedAreaAnnual * m.maintenanceReservePerHaFcfa;
        const totalOperatingCostsAnnualFcfa = fuelCostAnnualFcfa + operatorCostAnnualFcfa + maintenanceCostAnnualFcfa;
        
        const netRentalCashFlowAnnualFcfa = Math.max(0, grossRentalRevenueAnnualFcfa - totalOperatingCostsAnnualFcfa);
        const netMarginPercent = grossRentalRevenueAnnualFcfa > 0 
            ? Math.round((netRentalCashFlowAnnualFcfa / grossRentalRevenueAnnualFcfa) * 100) 
            : 0;
            
        const equipmentCostFcfa = eq.priceFcfa;
        const paybackPeriodMonths = netRentalCashFlowAnnualFcfa > 0 
            ? Math.round((equipmentCostFcfa / (netRentalCashFlowAnnualFcfa / 12)) * 10) / 10 
            : 99;
        const roiAnnualPercent = equipmentCostFcfa > 0 
            ? Math.round((netRentalCashFlowAnnualFcfa / equipmentCostFcfa) * 100) 
            : 0;
            
        const manDaysSavedForNeighbors = Math.round(totalRentedAreaAnnual * 16);
        const neighborYieldIncreasePercent = 25;
        
        const customsExemption = customsExemptionService.calculateExemption(equipmentCostFcfa, params.country);

        const summaryPitch = 'Sur votre parcelle de ' + params.ownFarmAreaHa + ' ha, l\'équipement n\'est utilisé que ' + ownWorkDaysPerYear + ' jours/an. En le louant sur ' + params.rentedAreaToNeighborsHa + ' ha aux agriculteurs voisins (' + rentalDaysPerYear + ' jours de travail), vous générez ' + netRentalCashFlowAnnualFcfa.toLocaleString('fr-FR') + ' FCFA de cash-flow net par an. L\'amortissement complet se fait en ' + paybackPeriodMonths + ' mois (' + Math.round(paybackPeriodMonths / 12 * 10) / 10 + ' ans). Grâce à une motorisation diesel endurante, l\'équipement bénéficie d\'une longévité supérieure à 7 ans. ' +
        (customsExemption.taxSavingsFcfa > 0 ? 'En profitant de l\'exonération douanière & TVA agricole au ' + customsExemption.countryName + ' (' + customsExemption.legalReference + '), vous économisez immédiatement ' + customsExemption.taxSavingsFcfa.toLocaleString('fr-FR') + ' FCFA sur l\'investissement d\'acquisition !' : '');

        return {
            equipment: eq,
            ownWorkDaysPerYear,
            rentalDaysPerYear,
            totalActiveDays,
            neighborsServedCount,
            grossRentalRevenueAnnualFcfa,
            fuelCostAnnualFcfa,
            operatorCostAnnualFcfa,
            maintenanceCostAnnualFcfa,
            totalOperatingCostsAnnualFcfa,
            netRentalCashFlowAnnualFcfa,
            netMarginPercent,
            equipmentCostFcfa,
            paybackPeriodMonths,
            roiAnnualPercent,
            manDaysSavedForNeighbors,
            neighborYieldIncreasePercent,
            summaryPitch,
            customsExemption
        };
    },

    generateBrokerageReference(): string {
        const rand = Math.floor(1000 + Math.random() * 9000);
        return 'AGRO-BRK-' + new Date().getFullYear() + '-' + rand;
    }
};
