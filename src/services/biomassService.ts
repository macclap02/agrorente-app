// Service de calcul de valorisation de biomasse (Jacinthe d'eau + déchets de marchés)

export interface BiomassSource {
    type: 'jacinthe' | 'marche' | 'mixte';
    name: string;
    latitude: number;
    longitude: number;
    products?: string[]; // Produits récupérables (ex: épluchures de manioc, rafles de maïs)
    availabilityMonths: number[]; // Mois de disponibilité (1-12)
    estimatedVolumeTons: number; // Volume disponible estimé en tonnes
}

export interface TransportCost {
    distanceKm: number;
    tricycleRentalPerDay: number; // F/CFA
    fuelCostPerKm: number; // F/CFA
    rotationsNeeded: number;
    daysNeeded: number;
    totalCost: number;
}

export interface BiomassRecommendation {
    viable: boolean;
    source: BiomassSource | null;
    transportCost: TransportCost | null;
    savings: number; // Économie vs engrais chimique
    costPerTon: number;
    chemicalFertilizerEquivalent: number; // Prix équivalent NPK
    recommendations: string[];
    warnings: string[];
    alternativeSources?: {
        source: BiomassSource;
        distance: number;
    }[];
}

// Base de données des sources de biomasse au Bénin (extensible à d'autres pays)
const BENIN_BIOMASS_SOURCES: BiomassSource[] = [
    {
        type: 'jacinthe',
        name: 'Lac Okpara (Parakou)',
        latitude: 9.35,
        longitude: 2.62,
        availabilityMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
        estimatedVolumeTons: 5000
    },
    {
        type: 'jacinthe',
        name: 'Lac Nokoué (Cotonou)',
        latitude: 6.4,
        longitude: 2.43,
        availabilityMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
        estimatedVolumeTons: 15000
    },
    {
        type: 'jacinthe',
        name: 'Fleuve Ouémé (Porto-Novo)',
        latitude: 6.497,
        longitude: 2.629,
        availabilityMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
        estimatedVolumeTons: 8000
    },
    {
        type: 'marche',
        name: 'Marché Dantokpa (Cotonou)',
        latitude: 6.3654,
        longitude: 2.4385,
        products: ['Épluchures de tubercules', 'Déchets de légumes', 'Fruits gâtés'],
        availabilityMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
        estimatedVolumeTons: 200
    },
    {
        type: 'marche',
        name: 'Marché Central Parakou',
        latitude: 9.3372,
        longitude: 2.6103,
        products: ['Rafles de maïs', 'Fanes de légumineuses', 'Épluchures d\'igname'],
        availabilityMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
        estimatedVolumeTons: 80
    },
    {
        type: 'marche',
        name: 'Marché de Bohicon',
        latitude: 7.1783,
        longitude: 2.0667,
        products: ['Résidus de transformation (Gari)', 'Épluchures de manioc'],
        availabilityMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
        estimatedVolumeTons: 150
    },
    {
        type: 'marche',
        name: 'Marché d\'Azovè',
        latitude: 6.9400,
        longitude: 1.6300,
        products: ['Déchets de maïs', 'Fanes de arachide'],
        availabilityMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
        estimatedVolumeTons: 120
    },
    {
        type: 'marche',
        name: 'Marché de Natitingou',
        latitude: 10.3000,
        longitude: 1.3700,
        products: ['Écorces de karité', 'Rafles de mil/sorgho'],
        availabilityMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
        estimatedVolumeTons: 60
    },
    {
        type: 'marche',
        name: 'Grand Marché de Malanville',
        latitude: 11.8500,
        longitude: 3.3833,
        products: ['Paille de riz', 'Déchets d\'oignons'],
        availabilityMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
        estimatedVolumeTons: 300
    }
];

export const biomassService = {
    calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
        const R = 6371;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    },

    /**
     * Retourne les sources classées par distance
     */
    getSourcesSortedByDistance(farmLat: number, farmLon: number, country: string = 'Bénin'): { source: BiomassSource; distance: number }[] {
        const sources = country === 'Bénin' ? BENIN_BIOMASS_SOURCES : [];
        return sources
            .map(s => ({ source: s, distance: this.calculateDistance(farmLat, farmLon, s.latitude, s.longitude) }))
            .sort((a, b) => a.distance - b.distance);
    },

    calculateTransportCost(
        distanceKm: number,
        tonsNeeded: number = 25,
        preDried: boolean = false
    ): TransportCost {
        const TRICYCLE_CAPACITY_TONS = preDried ? 1.5 : 1.2;
        const RENTAL_PER_DAY = 8500;
        const FUEL_COST_PER_KM = 150;
        const TRIPS_PER_DAY = 3;

        const effectiveTons = preDried ? tonsNeeded : tonsNeeded * 5;

        const rotationsNeeded = Math.ceil(effectiveTons / TRICYCLE_CAPACITY_TONS);
        const daysNeeded = Math.ceil(rotationsNeeded / TRIPS_PER_DAY);
        const roundTripKm = distanceKm * 2;

        const rentalCost = RENTAL_PER_DAY * daysNeeded;
        const fuelCost = roundTripKm * rotationsNeeded * FUEL_COST_PER_KM;
        const totalCost = rentalCost + fuelCost;

        return {
            distanceKm,
            tricycleRentalPerDay: RENTAL_PER_DAY,
            fuelCostPerKm: FUEL_COST_PER_KM,
            rotationsNeeded,
            daysNeeded,
            totalCost
        };
    },

    analyzeBiomassOpportunity(
        farmLat: number,
        farmLon: number,
        areaHectares: number,
        country: string = 'Bénin'
    ): BiomassRecommendation {
        const sortedSources = this.getSourcesSortedByDistance(farmLat, farmLon, country);

        if (sortedSources.length === 0) {
            return {
                viable: false,
                source: null,
                transportCost: null,
                savings: 0,
                costPerTon: 0,
                chemicalFertilizerEquivalent: 0,
                recommendations: [],
                warnings: ['Aucune source de biomasse identifiée dans votre région.']
            };
        }

        // Stratégie : Prioriser la jacinthe si < 40km, sinon chercher le marché le plus proche
        let bestSourceObj = sortedSources[0];
        const nearestJacinthe = sortedSources.find(s => s.source.type === 'jacinthe');
        const nearestMarche = sortedSources.find(s => s.source.type === 'marche');

        let isSwitchAdvice = false;

        // Si la jacinthe la plus proche est Trop Loin (> 60km) et qu'on a un marché plus proche
        if (nearestJacinthe && nearestJacinthe.distance > 60 && nearestMarche && nearestMarche.distance < nearestJacinthe.distance) {
            bestSourceObj = nearestMarche;
            isSwitchAdvice = true;
        }

        const source = bestSourceObj.source;
        const distance = bestSourceObj.distance;
        const tonsNeeded = 25 * areaHectares;

        // Calculer le transport
        const shouldPreDry = source.type === 'jacinthe' && distance > 40;
        const transport = this.calculateTransportCost(distance, tonsNeeded, shouldPreDry);

        // Coût de récolte/collecte
        const HARVEST_COST_PER_TON = source.type === 'jacinthe' ? 3000 : 1500; // Collecte de marché moins chère car déjà regroupée
        const harvestCost = tonsNeeded * HARVEST_COST_PER_TON;

        const totalBiomassCost = transport.totalCost + harvestCost;
        const costPerTon = totalBiomassCost / tonsNeeded;

        const NPK_COST_PER_TON = 21500;
        const chemicalFertilizerCost = tonsNeeded * NPK_COST_PER_TON;
        const savings = chemicalFertilizerCost - totalBiomassCost;

        const viable = savings > 0 && distance <= 80;

        const recommendations: string[] = [];
        const warnings: string[] = [];

        if (viable) {
            recommendations.push(
                `✅ Solution recommandée : ${source.name} (${distance.toFixed(1)} km)`,
                `💰 Économie totale : ${savings.toLocaleString()} F/CFA vs engrais chimique`
            );

            if (source.type === 'marche') {
                recommendations.push(
                    `🛒 Type : Valorisation des déchets de marché.`,
                    `📦 Produits ciblés : ${source.products?.join(', ')}.`,
                    `💡 Conseil : Mise en place d'un compostage rapide sur site (méthode Berkeley 18 jours).`
                );
            }

            if (isSwitchAdvice) {
                recommendations.push(
                    `🔄 NOTE D\'EXPERT : La jacinthe d'eau est trop éloignée (${nearestJacinthe?.distance.toFixed(1)} km). Nous avons basculé l'analyse sur le marché le plus proche pour maximiser votre rentabilité.`
                );
            }
        } else {
            if (distance > 80) {
                warnings.push(
                    `❌ LOGISTIQUE CRITIQUE : Toutes les sources (dont ${source.name} à ${distance.toFixed(1)} km) sont trop éloignées.`,
                    `💡 Recommandation : Produisez votre propre biomasse (Mucuna, Cajanus cajan) directement sur l'exploitation.`
                );
            } else {
                warnings.push(`⚠️ Coût logistique élevé. Rentabilité limitée par rapport au NPK conventionnel.`);
            }
        }

        // On liste alternativement d'autres marchés au cas où le premier est en rupture
        const alternatives = sortedSources
            .filter(s => s.source.name !== source.name)
            .slice(0, 3);

        return {
            viable,
            source,
            transportCost: transport,
            savings,
            costPerTon,
            chemicalFertilizerEquivalent: NPK_COST_PER_TON,
            recommendations,
            warnings,
            alternativeSources: alternatives
        };
    }
};
