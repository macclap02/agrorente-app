/**
 * SECONDARY PRODUCTS VALORIZATION DATABASE
 * 
 * Données réelles de coproduits agricoles en Afrique de l'Ouest
 * Sources: FAO, CIRAD, IITA, AfricaRice, GIZ, Centre Songhaï
 */

export interface SecondaryProduct {
    name: string;
    ratio: number; // Pourcentage du produit principal
    wasteRatio?: number; // Taux de gaspillage actuel (0-1)
    valueAddition: number; // % augmentation valeur vs brut
    products: {
        name: string;
        yield: number; // % du coproduit
        price: number; // FCFA par unité
        unit: 'kg' | 'L' | 't' | 'm²';
        market: 'local' | 'regional' | 'export' | 'industrial';
        difficulty: 'low' | 'medium' | 'high';
    }[];
    requirements?: {
        equipment?: string[];
        training?: boolean;
        certification?: boolean;
    };
}

export interface CropSecondaryProducts {
    cropId: string;
    potentialIncrease: number; // % revenu additionnel total
    priority: 'critical' | 'high' | 'medium' | 'low';
    secondaryProducts: Record<string, SecondaryProduct>;
}

/**
 * BASE DE DONNÉES COPRODUITS - TOP 5 PRIORITAIRES
 */
export const secondaryProductsDatabase: Record<string, CropSecondaryProducts> = {

    // 🔥🔥🔥 PRIORITÉ CRITIQUE
    anacarde: {
        cropId: 'anacarde',
        potentialIncrease: 200, // +200% si valorisation complète
        priority: 'critical',
        secondaryProducts: {
            cashewApple: {
                name: 'Pomme de Cajou',
                ratio: 0.9, // 90% du poids total
                wasteRatio: 0.9, // 90% actuellement gaspillé !
                valueAddition: 300,
                products: [
                    {
                        name: 'Jus frais',
                        yield: 0.7, // 70% rendement jus
                        price: 500,
                        unit: 'L',
                        market: 'local',
                        difficulty: 'low'
                    },
                    {
                        name: 'Vin de cajou',
                        yield: 0.6,
                        price: 1500,
                        unit: 'L',
                        market: 'regional',
                        difficulty: 'medium'
                    },
                    {
                        name: 'Eau-de-vie de pomme de cajou (type Feni — Inde)',
                        yield: 0.09, // ~11 kg pommes -> 1 L eau-de-vie à 42% vol.
                        price: 16000,
                        unit: 'L',
                        market: 'export',
                        difficulty: 'medium'
                    },
                    {
                        name: 'Confiture',
                        yield: 0.5,
                        price: 2000,
                        unit: 'kg',
                        market: 'export',
                        difficulty: 'medium'
                    }
                ],
                requirements: {
                    equipment: ['Presse manuelle', 'Pasteurisateur'],
                    training: true,
                    certification: false
                }
            },
            cnslShell: {
                name: 'Coque (Liquide CNSL)',
                ratio: 0.65, // Coque = 65% du poids noix
                wasteRatio: 0.8,
                valueAddition: 150,
                products: [
                    {
                        name: 'Liquide CNSL industriel',
                        yield: 0.25, // 25% de la coque
                        price: 800,
                        unit: 'kg',
                        market: 'industrial',
                        difficulty: 'high'
                    }
                ],
                requirements: {
                    equipment: ['Extracteur thermique'],
                    training: true,
                    certification: true
                }
            }
        }
    },

    // 🔥🔥 PRIORITÉ HAUTE
    palmier_huile: {
        cropId: 'palmier_huile',
        potentialIncrease: 35,
        priority: 'high',
        secondaryProducts: {
            palmisteKernels: {
                name: 'Amandes Palmistes',
                ratio: 0.05, // 5% du régime
                wasteRatio: 0.3,
                valueAddition: 80,
                products: [
                    {
                        name: 'Huile de palmiste',
                        yield: 0.5, // 50% des amandes
                        price: 1500,
                        unit: 'L',
                        market: 'export',
                        difficulty: 'medium'
                    },
                    {
                        name: 'Tourteau palmiste',
                        yield: 0.45,
                        price: 250,
                        unit: 'kg',
                        market: 'local',
                        difficulty: 'low'
                    }
                ]
            },
            emptyBunches: {
                name: 'Rafles vides',
                ratio: 0.23, // 23% du régime
                wasteRatio: 0.5,
                valueAddition: 20,
                products: [
                    {
                        name: 'Compost organique',
                        yield: 0.8,
                        price: 20,
                        unit: 'kg',
                        market: 'local',
                        difficulty: 'low'
                    }
                ]
            },
            shells: {
                name: 'Coques',
                ratio: 0.18,
                wasteRatio: 0.6,
                valueAddition: 50,
                products: [
                    {
                        name: 'Charbon actif',
                        yield: 0.3,
                        price: 500,
                        unit: 'kg',
                        market: 'industrial',
                        difficulty: 'high'
                    }
                ]
            }
        }
    },

    // 🔥🔥 PRIORITÉ HAUTE
    manioc: {
        cropId: 'manioc',
        potentialIncrease: 80,
        priority: 'high',
        secondaryProducts: {
            leaves: {
                name: 'Feuilles de manioc',
                ratio: 0.3, // 30% de la plante
                wasteRatio: 0.9, // 90% gaspillées actuellement
                valueAddition: 100,
                products: [
                    {
                        name: 'Saka-saka (légume frais)',
                        yield: 0.7, // 70% des feuilles utilisables
                        price: 200,
                        unit: 'kg',
                        market: 'local',
                        difficulty: 'low'
                    },
                    {
                        name: 'Feuilles séchées',
                        yield: 0.2,
                        price: 500,
                        unit: 'kg',
                        market: 'regional',
                        difficulty: 'low'
                    }
                ],
                requirements: {
                    equipment: [],
                    training: false,
                    certification: false
                }
            },
            transformedTubers: {
                name: 'Tubercules transformés',
                ratio: 1.0, // 100% des tubercules
                wasteRatio: 0,
                valueAddition: 120,
                products: [
                    {
                        name: 'Gari',
                        yield: 0.25, // 25% du poids frais
                        price: 400,
                        unit: 'kg',
                        market: 'local',
                        difficulty: 'low'
                    },
                    {
                        name: 'Attiéké',
                        yield: 0.3,
                        price: 600,
                        unit: 'kg',
                        market: 'regional',
                        difficulty: 'medium'
                    },
                    {
                        name: 'Farine (tapioca)',
                        yield: 0.35,
                        price: 500,
                        unit: 'kg',
                        market: 'export',
                        difficulty: 'medium'
                    },
                    {
                        name: 'Eau-de-vie de manioc (type Tiquira — Brésil) / Alcool neutre',
                        yield: 0.16, // ~6 kg manioc -> 1 L eau-de-vie
                        price: 9000,
                        unit: 'L',
                        market: 'regional',
                        difficulty: 'medium'
                    }
                ],
                requirements: {
                    equipment: ['Râpe', 'Presse', 'Tamis'],
                    training: true,
                    certification: false
                }
            }
        }
    },

    // 🔥 PRIORITÉ MOYENNE-HAUTE
    coton: {
        cropId: 'coton',
        potentialIncrease: 75,
        priority: 'high',
        secondaryProducts: {
            seeds: {
                name: 'Graines de coton',
                ratio: 0.4, // 40% du poids récolté
                wasteRatio: 0.7, // 70% sous-valorisées
                valueAddition: 150,
                products: [
                    {
                        name: 'Huile alimentaire',
                        yield: 0.2, // 20% des graines
                        price: 2000,
                        unit: 'L',
                        market: 'local',
                        difficulty: 'medium'
                    },
                    {
                        name: 'Farine protéinée',
                        yield: 0.3,
                        price: 1000,
                        unit: 'kg',
                        market: 'local',
                        difficulty: 'medium'
                    },
                    {
                        name: 'Tourteau',
                        yield: 0.5,
                        price: 300,
                        unit: 'kg',
                        market: 'local',
                        difficulty: 'low'
                    }
                ],
                requirements: {
                    equipment: ['Presse hydraulique', 'Raffinerie légère'],
                    training: true,
                    certification: true
                }
            },
            stems: {
                name: 'Tiges',
                ratio: 0.1,
                wasteRatio: 0.8,
                valueAddition: 10,
                products: [
                    {
                        name: 'Combustible biomasse',
                        yield: 1.0,
                        price: 50,
                        unit: 'kg',
                        market: 'local',
                        difficulty: 'low'
                    }
                ]
            }
        }
    },

    // 🔥 PRIORITÉ MOYENNE
    riz: {
        cropId: 'riz',
        potentialIncrease: 25,
        priority: 'medium',
        secondaryProducts: {
            husk: {
                name: 'Balle de riz',
                ratio: 0.2, // 20% du paddy
                wasteRatio: 0.9, // 90% brûlées (pollution)
                valueAddition: 30,
                products: [
                    {
                        name: 'Compost enrichi',
                        yield: 0.6,
                        price: 30,
                        unit: 'kg',
                        market: 'local',
                        difficulty: 'low'
                    },
                    {
                        name: 'Combustible',
                        yield: 1.0,
                        price: 50,
                        unit: 'kg',
                        market: 'local',
                        difficulty: 'low'
                    }
                ]
            },
            bran: {
                name: 'Son de riz',
                ratio: 0.08, // 8% du paddy
                wasteRatio: 0.4,
                valueAddition: 60,
                products: [
                    {
                        name: 'Aliment volaille',
                        yield: 1.0,
                        price: 200,
                        unit: 'kg',
                        market: 'local',
                        difficulty: 'low'
                    }
                ]
            },
            straw: {
                name: 'Paille de riz',
                ratio: 0.15,
                wasteRatio: 0.6,
                valueAddition: 15,
                products: [
                    {
                        name: 'Fourrage',
                        yield: 0.8,
                        price: 40,
                        unit: 'kg',
                        market: 'local',
                        difficulty: 'low'
                    }
                ]
            }
        }
    },

    // 🌽 MAÏS
    mais: {
        cropId: 'mais',
        potentialIncrease: 30,
        priority: 'medium',
        secondaryProducts: {
            stover: {
                name: 'Tiges et Feuilles (Stover)',
                ratio: 1.2, // 1.2 tonnes de biomasse par tonne de grain
                wasteRatio: 0.7,
                valueAddition: 40,
                products: [
                    {
                        name: 'Ensilage (Aliment bétail)',
                        yield: 0.8,
                        price: 60,
                        unit: 'kg',
                        market: 'local',
                        difficulty: 'medium'
                    },
                    {
                        name: 'Paillis (Mulching)',
                        yield: 1.0,
                        price: 20,
                        unit: 'kg',
                        market: 'local',
                        difficulty: 'low'
                    }
                ]
            },
            cobs: {
                name: 'Rafles de maïs',
                ratio: 0.15,
                wasteRatio: 0.9,
                valueAddition: 50,
                products: [
                    {
                        name: 'Biochar / Combustible',
                        yield: 0.5,
                        price: 100,
                        unit: 'kg',
                        market: 'local',
                        difficulty: 'low'
                    }
                ]
            }
        }
    },

    // 🥜 ARACHIDE
    arachide: {
        cropId: 'arachide',
        potentialIncrease: 40,
        priority: 'high',
        secondaryProducts: {
            vines: {
                name: 'Fanes d\'arachide',
                ratio: 1.0, // 1kg de fanes pour 1kg de gousses
                wasteRatio: 0.3, // Très utilisé déjà
                valueAddition: 60,
                products: [
                    {
                        name: 'Fourrage premium (Séché)',
                        yield: 1.0,
                        price: 150,
                        unit: 'kg',
                        market: 'local',
                        difficulty: 'low'
                    }
                ]
            },
            shells: {
                name: 'Coques d\'arachide',
                ratio: 0.3,
                wasteRatio: 0.8,
                valueAddition: 80,
                products: [
                    {
                        name: 'Briquettes combustibles',
                        yield: 0.9,
                        price: 80,
                        unit: 'kg',
                        market: 'local',
                        difficulty: 'medium'
                    }
                ]
            }
        }
    },

    // 🌱 SOJA
    soja: {
        cropId: 'soja',
        potentialIncrease: 50,
        priority: 'high',
        secondaryProducts: {
            cake: {
                name: 'Tourteau de soja',
                ratio: 0.8, // 80% du poids après extraction
                wasteRatio: 0.1,
                valueAddition: 150,
                products: [
                    {
                        name: 'Concentré protéiné volaille',
                        yield: 1.0,
                        price: 450,
                        unit: 'kg',
                        market: 'regional',
                        difficulty: 'high'
                    }
                ],
                requirements: {
                    equipment: ['Presse à huile industrielle', 'Broyeur à tourteaux'],
                    training: true,
                    certification: true
                }
            }
        }
    },

    // 🍍 ANANAS
    ananas: {
        cropId: 'ananas',
        potentialIncrease: 60,
        priority: 'medium',
        secondaryProducts: {
            leaves: {
                name: 'Feuilles d\'ananas',
                ratio: 2.0, // 2 tonnes de feuilles par ha (ratio simplifié sur prod fruit)
                wasteRatio: 0.95,
                valueAddition: 400,
                products: [
                    {
                        name: 'Fibre textile PALF',
                        yield: 0.03, // 3% de rendement fibre
                        price: 5000,
                        unit: 'kg',
                        market: 'export',
                        difficulty: 'high'
                    }
                ],
                requirements: {
                    equipment: ['Décortiqueuse de fibres'],
                    training: true,
                    certification: true
                }
            },
            peels: {
                name: 'Épluchures et trognons',
                ratio: 0.1,
                wasteRatio: 0.6,
                valueAddition: 30,
                products: [
                    {
                        name: 'Silage pour bétail',
                        yield: 0.9,
                        price: 40,
                        unit: 'kg',
                        market: 'local',
                        difficulty: 'medium'
                    }
                ]
            }
        }
    },

    // 🥭 MANGUE
    mangue: {
        cropId: 'mangue',
        potentialIncrease: 45,
        priority: 'high',
        secondaryProducts: {
            kernels: {
                name: 'Noyaux de mangue',
                ratio: 0.15,
                wasteRatio: 0.99,
                valueAddition: 500,
                products: [
                    {
                        name: 'Beurre de noyau (Cosmétique)',
                        yield: 0.1,
                        price: 8000,
                        unit: 'kg',
                        market: 'export',
                        difficulty: 'high'
                    }
                ],
                requirements: {
                    equipment: ['Concasseur', 'Extracteur de graisse'],
                    training: true,
                    certification: true
                }
            },
            wastePulp: {
                name: 'Mangues déclassées',
                ratio: 0.4, // 40% de pertes post-récolte
                wasteRatio: 0.8,
                valueAddition: 120,
                products: [
                    {
                        name: 'Mangue séchée',
                        yield: 0.2,
                        price: 3500,
                        unit: 'kg',
                        market: 'regional',
                        difficulty: 'medium'
                    },
                    {
                        name: 'Eau-de-vie / Brandy de mangue (Inde / Antilles)',
                        yield: 0.075, // ~13 kg mangue -> 1 L
                        price: 15000,
                        unit: 'L',
                        market: 'regional',
                        difficulty: 'medium'
                    }
                ]
            }
        }
    },

    // 🍌 BANANE & PLANTAIN
    banane: {
        cropId: 'banane',
        potentialIncrease: 55,
        priority: 'high',
        secondaryProducts: {
            overripeFruit: {
                name: 'Bananes mûres / écarts de triage',
                ratio: 0.25,
                wasteRatio: 0.75,
                valueAddition: 180,
                products: [
                    {
                        name: 'Eau-de-vie de banane (type Waragi — Ouganda / Kasiksi)',
                        yield: 0.085,
                        price: 12000,
                        unit: 'L',
                        market: 'regional',
                        difficulty: 'medium'
                    },
                    {
                        name: 'Banane séchée / Farine de plantain',
                        yield: 0.25,
                        price: 1500,
                        unit: 'kg',
                        market: 'local',
                        difficulty: 'low'
                    }
                ]
            }
        }
    },

    // 🌾 SORGHO
    sorgho: {
        cropId: 'sorgho',
        potentialIncrease: 70,
        priority: 'high',
        secondaryProducts: {
            fermentedGrain: {
                name: 'Grains valorisés en brasserie / distillerie',
                ratio: 0.3,
                wasteRatio: 0.2,
                valueAddition: 250,
                products: [
                    {
                        name: 'Eau-de-vie de sorgho (type Baijiu — Chine / Kaoliang — Taïwan)',
                        yield: 0.35, // ~2.8 kg grain -> 1 L
                        price: 11000,
                        unit: 'L',
                        market: 'export',
                        difficulty: 'medium'
                    },
                    {
                        name: 'Malt de sorgho sans gluten',
                        yield: 0.8,
                        price: 700,
                        unit: 'kg',
                        market: 'regional',
                        difficulty: 'medium'
                    }
                ]
            }
        }
    },

    // 🍠 PATATE DOUCE
    patate_douce: {
        cropId: 'patate_douce',
        potentialIncrease: 65,
        priority: 'high',
        secondaryProducts: {
            tubersValorization: {
                name: 'Tubercules déclassés & surplus',
                ratio: 0.35,
                wasteRatio: 0.6,
                valueAddition: 220,
                products: [
                    {
                        name: 'Eau-de-vie de patate douce (type Imo-Shochu — Japon)',
                        yield: 0.22, // ~4.5 kg -> 1 L
                        price: 12000,
                        unit: 'L',
                        market: 'export',
                        difficulty: 'medium'
                    },
                    {
                        name: 'Farine de patate douce sans gluten',
                        yield: 0.28,
                        price: 1200,
                        unit: 'kg',
                        market: 'regional',
                        difficulty: 'medium'
                    }
                ]
            }
        }
    },

    // 🍫 CACAO (MUCILAGE)
    cacao: {
        cropId: 'cacao',
        potentialIncrease: 30,
        priority: 'high',
        secondaryProducts: {
            cocoaPulp: {
                name: 'Jus de mucilage (pulpe fraîche à l’écabossage)',
                ratio: 0.15,
                wasteRatio: 0.95,
                valueAddition: 300,
                products: [
                    {
                        name: 'Eau-de-vie de pulpe de cacao (Brésil / Équateur / Côte d’Ivoire)',
                        yield: 0.12,
                        price: 22000,
                        unit: 'L',
                        market: 'export',
                        difficulty: 'medium'
                    }
                ]
            }
        }
    },

    // 🎋 CANNE À SUCRE
    canne_sucre: {
        cropId: 'canne_sucre',
        potentialIncrease: 180,
        priority: 'critical',
        secondaryProducts: {
            caneJuice: {
                name: 'Pur jus de canne (Vesou) & Mélasse',
                ratio: 0.65,
                wasteRatio: 0.2,
                valueAddition: 320,
                products: [
                    {
                        name: 'Rhum agricole / Cachaça (Antilles / Brésil / Haïti)',
                        yield: 0.14,
                        price: 14000,
                        unit: 'L',
                        market: 'export',
                        difficulty: 'high'
                    }
                ]
            }
        }
    }
};

/**
 * Résolution d'alias d'ID entre crops.ts et secondaryProductsDatabase
 */
const SECONDARY_CROP_ALIASES: Record<string, string> = {
    anacarde_benin: 'anacarde',
    'mangue-contre-saison': 'mangue',
    'tomate-contre-saison': 'tomate',
    'oignon-contre-saison': 'oignon',
    'patate-douce-orange': 'patate_douce',
    banane_plantain: 'banane',
};

/**
 * Calcule le revenu potentiel des coproduits de manière réaliste :
 * - yieldPerHaTonnes : rendement principal en tonnes/ha
 * - Convertit les tonnes en kg/litres pour les produits tarifés au kg/L (corrige l'erreur x1000)
 * - Applique une allocation réaliste (max 100% du volume disponible par matière secondaire, pas de double-comptage)
 * - Déduit un coût moyen de transformation (35%) pour ne pas surestimer la marge nette
 */
export const calculateSecondaryRevenue = (
    cropId: string,
    areaHa: number,
    yieldPerHaTonnes: number,
    enableTransformation: boolean = false
): {
    enabled: boolean;
    totalBonus: number;
    products: Array<{
        category: string;
        name: string;
        volume: number;
        revenue: number;
        unit: string;
    }>;
    wasteReduction: number; // Tonnes de déchets valorisées
} => {
    const resolvedId = SECONDARY_CROP_ALIASES[cropId] || cropId;

    if (!enableTransformation || !secondaryProductsDatabase[resolvedId] || areaHa <= 0 || yieldPerHaTonnes <= 0) {
        return {
            enabled: false,
            totalBonus: 0,
            products: [],
            wasteReduction: 0
        };
    }

    const cropData = secondaryProductsDatabase[resolvedId];
    const totalProductionTonnes = areaHa * yieldPerHaTonnes;

    let totalRevenue = 0;
    let wasteReduction = 0;
    const products: Array<{
        category: string;
        name: string;
        volume: number;
        revenue: number;
        unit: string;
    }> = [];

    // Facteur de valorisation nette réaliste (après pertes atelier & coûts de transformation ~35%)
    const NET_VALORIZATION_FACTOR = 0.65;

    Object.entries(cropData.secondaryProducts).forEach(([, secondary]) => {
        const secondaryVolumeTonnes = totalProductionTonnes * secondary.ratio;
        const recoveredWaste = secondaryVolumeTonnes * (secondary.wasteRatio || 0);
        wasteReduction += recoveredWaste;

        // Répartir le volume disponible entre les débouchés pour éviter tout double-comptage > 100%
        const validProducts = secondary.products || [];
        if (validProducts.length === 0) return;

        // On sélectionne en priorité la filière la plus accessible (ou répartition égale sans dépasser 100%)
        const allocationShare = 1 / validProducts.length;

        validProducts.forEach(product => {
            const allocatedTonnes = secondaryVolumeTonnes * allocationShare;
            // Conversion d'unité : si le produit est vendu au kg ou au litre, 1 tonne ≈ 1000 kg/L
            const baseQtyInUnit =
                product.unit === 't'
                    ? allocatedTonnes
                    : allocatedTonnes * 1000;

            const productVolume = Math.round(baseQtyInUnit * product.yield);
            const productRevenue = Math.round(productVolume * product.price * NET_VALORIZATION_FACTOR);

            totalRevenue += productRevenue;
            products.push({
                category: secondary.name,
                name: product.name,
                volume: productVolume,
                revenue: productRevenue,
                unit: product.unit
            });
        });
    });

    return {
        enabled: true,
        totalBonus: Math.round(totalRevenue),
        products,
        wasteReduction: Number(wasteReduction.toFixed(2))
    };
};

/**
 * Obtient les partenaires de transformation locaux suggérés
 */
export const getTransformationPartners = (cropId: string, region?: string) => {
    // À enrichir avec vraie base de données partenaires
    const partners: Record<string, any> = {
        coton: [
            { name: 'SOTOCO', location: 'Parakou', distance: '45 km', type: 'Transformateur industriel' },
            { name: 'Coopérative Alibori', location: 'Kandi', distance: '12 km', type: 'Coopérative' }
        ],
        anacarde: [
            { name: 'GIZ Bénin', location: 'Cotonou', type: 'Programme de soutien' },
            { name: 'Fludor', location: 'Parakou', type: 'Acheteur/Transformateur' }
        ],
        palmier_huile: [
            { name: 'Centre Songhaï', location: 'Porto-Novo', type: 'Formation + transformation' }
        ]
    };

    return partners[cropId] || [];
};
