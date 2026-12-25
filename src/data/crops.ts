import cropImages from "./cropImages";
import { continentalCrops } from "./continentalCrops";

export interface Crop {
  id: string;
  name: string;
  category: 'conventional' | 'alternative' | 'perennial' | 'livestock' | 'pisciculture';
  highlighted?: boolean;
  description: string;
  detailedDescription?: string;

  keyPoints: {
    yield: {
      min: number;
      max: number;
      unit: string;
      offSeason?: boolean;
    };
    cycle: string;
    timeToFirstHarvest?: string;
    harvestsPerYear?: number;

    investment: {
      initial: {
        min: number;
        max: number;
        unit: string;
        currency: string;
      };
      details: string[];
      recurring?: {
        amount: number;
        unit: string;
        frequency: 'monthly' | 'yearly' | 'perHarvest' | 'perCycle';
        currency: string;
      };
    };

    revenue?: string;
    profit?: string;
    roi?: string;
    marketPrice?: {
      min: number;
      max: number;
      unit: string;
      currency: string;
    };
  };

  requirements: {
    soil: string;
    climate: string;
    water: string;
    altitude?: string;
    sunlight?: string;
    cultivableRegions?: string[];
  };

  risks?: {
    climate?: string[];
    market?: string[];
    production?: string[];
  };

  ecoScore?: {
    pesticideFree?: boolean;
    compatibleAgroforestry?: boolean;
    carbonSequestration?: string;
  };

  pests: Array<{
    name: string;
    description?: string;
    solutions: string[];
  }>;

  secondaryProducts?: Array<{
    name: string;
    description: string;
    yield?: string;
    markets?: string[];
  }>;

  image: string;
  premium?: boolean;
  isHighValue?: boolean;

  // Risk assessment & filtering fields
  riskLevel?: 'low' | 'moderate' | 'high' | 'very_high';
  minBudgetRequired?: number; // FCFA
  minInvestmentHorizon?: number; // years
  requiresTechnicalSupport?: boolean;
  warningBadge?: string; // e.g., "⚠️ Culture à haut risque"
}

// Fonction de validation
type CropLikeForValidation = {
  name?: string;
  keyPoints?: {
    yield?: unknown;
    investment?: {
      initial?: unknown;
    };
    initialInvestment?: unknown; // Format élevage
  };
};

const validateCrop = (crop: CropLikeForValidation) => {
  const errors: string[] = [];

  if (!crop.keyPoints?.yield) {
    errors.push(`Rendement manquant pour ${crop.name}`);
  }

  // Accepte soit investment.initial (format cultures) soit initialInvestment (format élevage)
  const hasInvestment = crop.keyPoints?.investment?.initial || crop.keyPoints?.initialInvestment;
  if (!hasInvestment) {
    errors.push(`Investissement initial manquant pour ${crop.name}`);
  }

  if (errors.length > 0) {
    console.error('Erreurs de validation:', errors.join(', '));
    return false;
  }
  return true;
};

export const crops = [
  {
    id: "coton",
    name: "Coton",
    category: "conventional",
    highlighted: true, // Audit offert
    description: "L'or blanc d'Afrique de l'Ouest. Culture de rente stratégique avec filière structurée et prix garanti.",
    keyPoints: {
      yield: "1.5 - 2.5 tonnes/ha",
      cycle: "5-6 mois",
      harvestsPerYear: 1,
      investment: {
        initial: "200,000 - 350,000 FCFA/ha",
        details: [
          "Semences & Intrants (subventionnés): 100,000 FCFA",
          "Main d'œuvre (récolte): 150,000 FCFA",
          "Traitement phytosanitaire: 50,000 FCFA"
        ],
        currency: "FCFA"
      },
      marketPrice: {
        min: 285,
        max: 310,
        unit: "kg",
        currency: "FCFA"
      }
    },
    requirements: {
      soil: "Sols profonds, bien drainés, limono-sableux",
      climate: "Saison des pluies bien marquée (700-1100mm)",
      water: "Besoins modérés mais critiques à la floraison"
    },
    risks: {
      climate: ["Sécheresse en phase de capsulaison", "Excès d'eau à la récolte"],
      market: ["Prix fixé par l'État (problème si retard paiement)"]
    },
    pests: [
      {
        name: "Jassides & Chenilles de la capsule",
        solutions: ["Programme de traitement encadré par la Sodecoton/CMDT", "Variétés résistantes"]
      }
    ],
    image: cropImages.coton,
    premium: false,
    isHighValue: true,
    riskLevel: 'low',
    minBudgetRequired: 200000,
    minInvestmentHorizon: 1
  },
  {
    id: "ananas",
    name: "Ananas",
    category: "conventional",
    highlighted: false,
    description: "Culture fruitière tropicale prisée pour l'exportation et la transformation agroalimentaire.",
    keyPoints: {
      yield: "30-50 tonnes/ha",
      cycle: "18-24 mois",
      timeToFirstHarvest: "18 mois",
      harvestsPerYear: 1,
      investment: {
        initial: "2,500,000 - 3,000,000 FCFA/ha",
        details: [
          "Plants: 1,200,000 FCFA/ha",
          "Préparation terrain: 400,000 FCFA/ha",
          "Irrigation: 500,000 FCFA/ha",
          "Fertilisation et traitements: 600,000 FCFA/ha",
          "Main-d'œuvre: 300,000 FCFA/ha"
        ],
        recurring: {
          amount: "600,000 - 800,000 FCFA/ha",
          frequency: "yearly"
        }
      }
    },
    requirements: {
      soil: "Sol bien drainé, sablo-limoneux, pH 4.5-6.5",
      climate: "Chaud et humide, 24-30°C",
      water: "1,200-1,800mm/an"
    },
    pests: [
      {
        name: "Charançons de l'ananas",
        solutions: [
          "Utilisation de plants sains",
          "Traitements biologiques",
          "Rotation et paillage"
        ]
      }
    ],
    secondaryProducts: [
      {
        name: "Jus d'ananas",
        description: "Produit transformé destiné à la consommation locale ou à l'export",
        yield: "50-60% du poids frais"
      },
      {
        name: "Ananas séché",
        description: "Snack naturel et concentré en sucre",
        yield: "12-15% du poids frais"
      }
    ],
    image: cropImages.ananas,
    premium: false,
  },
  {
    id: "palmier_huile",
    name: "Palmier à huile",
    category: "conventional",
    description: "Culture pérenne très rentable pour la production d'huile végétale, largement utilisée dans l'alimentaire, les cosmétiques et les biocarburants.",
    keyPoints: {
      yield: "10-20 tonnes de régimes/ha/an",
      cycle: "25-30 ans",
      timeToFirstHarvest: "3-4 ans",
      harvestsPerYear: "10-12 (en régime continu)",
      investment: {
        initial: "2,500,000 - 3,000,000 FCFA/ha",
        details: [
          "Plants sélectionnés: 600,000 FCFA/ha",
          "Préparation du sol: 400,000 FCFA/ha",
          "Plantation & espacement: 300,000 FCFA/ha",
          "Irrigation & fertilisation: 700,000 FCFA/ha",
          "Main-d'œuvre: 1,000,000 FCFA/ha"
        ],
        recurring: {
          amount: "600,000 - 800,000 FCFA/ha",
          frequency: "yearly"
        }
      }
    },
    requirements: {
      soil: "Sol profond, bien drainé, riche en humus, pH 4.5 - 6.5",
      climate: "Tropical humide, 25-28°C, forte humidité",
      water: "1,800 - 2,500 mm/an bien répartis"
    },
    pests: [
      {
        name: "Charançon du palmier (Rhynchophorus phoenicis)",
        solutions: [
          "Piégeage avec phéromones",
          "Élimination des palmiers malades",
          "Surveillance régulière"
        ]
      },
      {
        name: "Chenilles défoliatrices",
        solutions: [
          "Traitement bio ou sélectif",
          "Prédateurs naturels (oiseaux, fourmis)"
        ]
      }
    ],
    secondaryProducts: [
      {
        name: "Huile de palme rouge",
        description: "Produit principal extrait de la pulpe, utilisée en cuisine et agro-industrie",
        yield: "3-5 tonnes/ha/an"
      },
      {
        name: "Huile de palmiste",
        description: "Huile extraite de l'amande du fruit, utilisée en cosmétique et savon",
        yield: "0.5-1 tonne/ha/an"
      },
      {
        name: "Tourteaux",
        description: "Sous-produit utilisé en alimentation animale"
      }
    ],
    image: cropImages.palmier_huile,
    premium: false,
  },
  {
    id: "sorgho",
    name: "Sorgho",
    category: "conventional",
    image: cropImages.sorgho,
    riskLevel: 'low',
    minBudgetRequired: 500000,
    minInvestmentHorizon: 1,
    description: "Céréale extrêmement résistante à la sécheresse, idéale pour les zones semi-arides.",
    detailedDescription: "Le sorgho est une plante robuste capable d'entrer en dormance lors de périodes de sécheresse sévère et de reprendre sa croissance dès le retour de la pluie. C'est une alternative de choix au maïs dans les zones à faible pluviométrie.",
    premium: false,
    keyPoints: {
      yield: { min: 2000, max: 4500, unit: "kg/ha", offSeason: false },
      cycle: "100-130 jours",
      harvestsPerYear: 2,
      investment: {
        initial: { min: 500000, max: 750000, unit: "ha", currency: "FCFA" },
        details: ["Semences : 50k", "Engrais : 250k", "Préparation sol : 200k"],
      },
      marketPrice: { min: 200, max: 450, unit: "kg", currency: "FCFA" },
      roi: "Excellent en zone sahélienne"
    },
    requirements: {
      soil: "Adaptable, préfère les sols limoneux-argileux",
      climate: "Chaud et sec, résiste aux fortes températures",
      water: "450-650mm"
    },
    pests: [
      { name: "Cécidomyie du sorgho", solutions: ["Variétés résistantes", "Rotation"] },
      { name: "Foreurs de tiges", solutions: ["Culture associée avec légumineuses"] }
    ],
    secondaryProducts: [
      {
        name: "Fourrage",
        description: "Utilisation des tiges et feuilles pour le bétail",
        yield: "3-5 tonnes/ha"
      }
    ]
  },
  {
    id: "riz",
    name: "Riz (Oryza sativa/glaberrima)",
    category: "conventional",
    image: cropImages.riz,
    riskLevel: 'low',
    minBudgetRequired: 1200000,
    minInvestmentHorizon: 1,
    description: "La deuxième céréale la plus consommée, avec un fort potentiel de substitution des importations.",
    detailedDescription: "Le riz peut être cultivé en mode pluvial ou irrigué (bas-fonds). La maîtrise de l'eau est le facteur clé pour obtenir des rendements élevés dépassant les 5 tonnes à l'hectare.",
    premium: false,
    keyPoints: {
      yield: { min: 4000, max: 7000, unit: "kg/ha", offSeason: true },
      cycle: "120-150 jours",
      harvestsPerYear: 2,
      investment: {
        initial: { min: 1200000, max: 2000000, unit: "ha", currency: "FCFA" },
        details: ["Aménagement : 500k", "Semences certifiées : 150k", "Irrigation/Pompage : 600k", "Intrants : 400k"],
      },
      marketPrice: { min: 350, max: 550, unit: "kg", currency: "FCFA" },
      roi: "Très élevé avec double récolte annuelle"
    },
    requirements: {
      soil: "Argileux ou de bas-fond, bonne rétention d'eau",
      climate: "Chaud et humide",
      water: "1200-2000mm ou irrigation totale"
    },
    pests: [
      { name: "Pyriculariose", solutions: ["Variétés résistantes", "Gestion de l'azote"] },
      { name: "Foreurs de tiges", solutions: ["Submersion contrôlée", "Lutte bio"] }
    ],
    secondaryProducts: [
      {
        name: "Son de riz",
        description: "Utilisé pour la formulation d'aliments pour bétail et volaille",
        yield: "10-15% du poids frais"
      },
      {
        name: "Balle de riz",
        description: "Combustible ou litière",
        yield: "20% du poids frais"
      }
    ]
  },
  {
    id: "oignon",
    name: "Oignon",
    category: "conventional",
    description: "Légume à forte demande avec des prix très variables selon la saison.",
    keyPoints: {
      yield: {
        saison: "25-30 tonnes/ha",
        contreSaison: "35-40 tonnes/ha"
      },
      cycle: "90-120 jours",
      timeToFirstHarvest: "90 jours",
      harvestsPerYear: 2,
      investment: {
        initial: "2,000,000 - 2,500,000 FCFA/ha",
        details: [
          "Semences: 400,000 FCFA/ha",
          "Préparation terrain: 300,000 FCFA/ha",
          "Irrigation: 800,000 FCFA/ha",
          "Fertilisation: 500,000 FCFA/ha",
          "Main-d'œuvre: 500,000 FCFA/ha"
        ],
        recurring: {
          amount: "500,000 - 600,000 FCFA/ha",
          frequency: "perHarvest"
        }
      }
    },
    requirements: {
      soil: "Sol meuble et riche, pH 6.0-7.0",
      climate: "Tempéré à tropical, 15-25°C",
      water: "350-550mm/cycle"
    },
    pests: [
      {
        name: "Thrips",
        solutions: [
          "Rotation des cultures",
          "Insecticides naturels",
          "Pièges colorés"
        ]
      }
    ],
    secondaryProducts: [
      {
        name: "Oignon séché",
        description: "Conservation longue durée",
        yield: "15-20% du poids frais"
      }
    ],
    image: cropImages.oignon
  },
  {
    id: "ail",
    name: "Ail",
    category: "conventional",
    description: "Culture à haute valeur ajoutée avec des propriétés médicinales.",
    keyPoints: {
      yield: "8-12 tonnes/ha",
      cycle: "150-180 jours",
      timeToFirstHarvest: "150 jours",
      harvestsPerYear: 1,
      investment: {
        initial: "2,500,000 - 3,000,000 FCFA/ha",
        details: [
          "Semences: 800,000 FCFA/ha",
          "Préparation terrain: 400,000 FCFA/ha",
          "Irrigation: 800,000 FCFA/ha",
          "Fertilisation: 500,000 FCFA/ha",
          "Main-d'œuvre: 500,000 FCFA/ha"
        ],
        recurring: {
          amount: "600,000 - 800,000 FCFA/ha",
          frequency: "yearly"
        }
      }
    },
    requirements: {
      soil: "Sol riche et bien drainé, pH 6.0-7.0",
      climate: "Tempéré à subtropical, 13-24°C",
      water: "600-700mm/cycle"
    },
    pests: [
      {
        name: "Pourriture blanche",
        solutions: [
          "Rotation longue",
          "Traitement fongicide",
          "Drainage optimal"
        ]
      }
    ],
    secondaryProducts: [
      {
        name: "Poudre d'ail",
        description: "Produit transformé à valeur ajoutée",
        yield: "25-30% du poids frais"
      }
    ],
    image: cropImages.ail,
    premium: false,
    riskLevel: 'low',
    minBudgetRequired: 2500000,
    minInvestmentHorizon: 1
  },
  {
    id: "gingembre",
    name: "Gingembre",
    category: "conventional",
    description: "Épice à forte valeur marchande avec des usages multiples.",
    keyPoints: {
      yield: "15-25 tonnes/ha",
      cycle: "8-10 mois",
      timeToFirstHarvest: "8 mois",
      harvestsPerYear: 1,
      investment: {
        initial: "2,000,000 - 2,500,000 FCFA/ha",
        details: [
          "Semences: 800,000 FCFA/ha",
          "Préparation terrain: 300,000 FCFA/ha",
          "Irrigation: 500,000 FCFA/ha",
          "Fertilisation: 400,000 FCFA/ha",
          "Main-d'œuvre: 500,000 FCFA/ha"
        ],
        recurring: {
          amount: "500,000 - 600,000 FCFA/ha",
          frequency: "yearly"
        }
      }
    },
    requirements: {
      soil: "Sol riche en matière organique, pH 5.5-6.5",
      climate: "Tropical humide, 25-30°C",
      water: "1,500-2,500mm/an"
    },
    pests: [
      {
        name: "Pourriture molle",
        solutions: [
          "Rotation des cultures",
          "Drainage adéquat",
          "Plants sains"
        ]
      }
    ],
    secondaryProducts: [
      {
        name: "Gingembre séché",
        description: "Produit transformé pour l'export",
        yield: "20-25% du poids frais"
      }
    ],
    image: cropImages.gingembre,
    premium: false,
    riskLevel: 'moderate',
    minBudgetRequired: 2000000,
    minInvestmentHorizon: 1
  },
  {
    id: "gombo",
    name: "Gombo",
    category: "conventional",
    description: "Légume traditionnel à cycle court et forte demande locale.",
    keyPoints: {
      yield: "8-12 tonnes/ha",
      cycle: "60-75 jours",
      timeToFirstHarvest: "45 jours",
      harvestsPerYear: 3,
      investment: {
        initial: "800,000 - 1,000,000 FCFA/ha",
        details: [
          "Semences: 150,000 FCFA/ha",
          "Préparation terrain: 200,000 FCFA/ha",
          "Irrigation: 300,000 FCFA/ha",
          "Fertilisation: 150,000 FCFA/ha",
          "Main-d'œuvre: 200,000 FCFA/ha"
        ],
        recurring: {
          amount: "200,000 - 300,000 FCFA/ha",
          frequency: "perHarvest"
        }
      }
    },
    requirements: {
      soil: "Sol riche et bien drainé, pH 6.0-7.0",
      climate: "Tropical chaud, 22-35°C",
      water: "600-800mm/cycle"
    },
    pests: [
      {
        name: "Fusariose",
        solutions: [
          "Rotation des cultures",
          "Variétés résistantes",
          "Traitement fongicide"
        ]
      }
    ],
    secondaryProducts: [
      {
        name: "Gombo séché",
        description: "Conservation longue durée",
        yield: "10-15% du poids frais"
      }
    ],
    image: cropImages.gombo,
    riskLevel: 'low',
    minBudgetRequired: 800000,
    minInvestmentHorizon: 1
  },

  {
    id: "moringa",
    name: "Moringa",
    category: "alternative",
    description: "Plante aux propriétés nutritionnelles et médicinales exceptionnelles, prisée dans les industries pharmaceutique et agroalimentaire.",
    keyPoints: {
      yield: "10-15 tonnes de feuilles fraîches/ha",
      cycle: "6-8 mois (feuilles), 12-18 mois (graines)",
      timeToFirstHarvest: "3-4 mois (feuilles)",
      harvestsPerYear: 3,
      investment: {
        initial: "1,200,000 - 1,500,000 FCFA/ha",
        details: [
          "Semences/plants: 300,000 FCFA/ha",
          "Préparation du terrain: 200,000 FCFA/ha",
          "Irrigation: 300,000 FCFA/ha",
          "Entretien & fertilisation: 400,000 FCFA/ha",
          "Main-d'œuvre: 300,000 FCFA/ha"
        ],
        recurring: {
          amount: "400,000 - 500,000 FCFA/ha",
          frequency: "yearly"
        }
      }
    },
    requirements: {
      soil: "Sol sablo-limoneux bien drainé, pH 6-7.5",
      climate: "Chaud et sec, 25-35°C",
      water: "250-1,000mm/an (tolère la sécheresse)"
    },
    pests: [
      {
        name: "Pucerons et chenilles",
        solutions: [
          "Traitements bio à base de neem",
          "Surveillance régulière",
          "Association avec plantes répulsives"
        ]
      }
    ],
    secondaryProducts: [
      {
        name: "Poudre de feuilles de moringa",
        description: "Complément alimentaire riche en protéines, fer, calcium et antioxydants",
        yield: "1.5 à 2 tonnes/ha/an"
      },
      {
        name: "Huile de graines de moringa",
        description: "Huile cosmétique et alimentaire à haute valeur ajoutée",
        yield: "250-300 litres/ha"
      }
    ],
    image: cropImages.moringa,
    premium: false,
  },
  {
    id: "mangue-contre-saison",
    name: "Mangue (Contre-Saison)",
    category: "alternative",
    description: "Fruit tropical prisé avec forte valeur en contre-saison.",
    keyPoints: {
      yield: {
        saison: "10-15 tonnes/ha",
        contreSaison: "8-12 tonnes/ha"
      },
      cycle: "15-20 ans",
      timeToFirstHarvest: "4 ans",
      harvestsPerYear: 1,
      investment: {
        initial: "2,500,000 - 3,500,000 FCFA/ha",
        details: [
          "Plants greffés: 1,000,000 FCFA/ha",
          "Préparation terrain: 500,000 FCFA/ha",
          "Irrigation: 1,000,000 FCFA/ha",
          "Main-d'œuvre: 500,000 FCFA/ha"
        ],
        recurring: {
          amount: "600,000 - 800,000 FCFA/ha",
          frequency: "yearly"
        }
      }
    },
    requirements: {
      soil: "Sol profond et bien drainé, pH 5.5-7.5",
      climate: "Tropical à subtropical, 24-30°C",
      water: "700-1,000mm/an"
    },
    pests: [
      {
        name: "Mouches des fruits",
        solutions: [
          "Pièges à phéromones",
          "Traitement biologique",
          "Récolte précoce"
        ]
      }
    ],
    secondaryProducts: [
      {
        name: "Pulpe de mangue",
        description: "Transformation en jus et confitures",
        yield: "60-70% du poids des fruits"
      }
    ],
    image: cropImages.mangue,
    premium: false,
  },
  {
    id: "piment",
    name: "Piment",
    category: "conventional",
    description: "Culture maraîchère à forte valeur ajoutée.",
    keyPoints: {
      yield: "15-20 tonnes/ha",
      cycle: "90-120 jours",
      timeToFirstHarvest: "75 jours",
      harvestsPerYear: 2,
      investment: {
        initial: "1,500,000 - 2,000,000 FCFA/ha",
        details: [
          "Semences: 300,000 FCFA/ha",
          "Préparation terrain: 300,000 FCFA/ha",
          "Irrigation: 600,000 FCFA/ha",
          "Fertilisation: 400,000 FCFA/ha",
          "Main-d'œuvre: 400,000 FCFA/ha"
        ],
        recurring: {
          amount: "400,000 - 500,000 FCFA/ha",
          frequency: "perHarvest"
        }
      }
    },
    requirements: {
      soil: "Sol riche et bien drainé, pH 6.0-7.0",
      climate: "Tropical chaud, 20-30°C",
      water: "600-900mm/cycle"
    },
    pests: [
      {
        name: "Anthracnose",
        solutions: [
          "Rotation des cultures",
          "Traitement fongicide",
          "Variétés résistantes"
        ]
      }
    ],
    secondaryProducts: [
      {
        name: "Piment séché",
        description: "Produit transformé à forte valeur",
        yield: "15-20% du poids frais"
      }
    ],
    image: cropImages.piment
  },
  {
    id: "fraise",
    name: "Fraise",
    category: "alternative",
    description: "Fruit rouge à haute valeur sur les marchés locaux et touristiques, très apprécié pour sa fraîcheur.",
    keyPoints: {
      yield: "10-15 tonnes/ha",
      cycle: "3-5 mois",
      timeToFirstHarvest: "3 mois",
      harvestsPerYear: 2,
      investment: {
        initial: "4,000,000 - 5,500,000 FCFA/ha",
        details: [
          "Plants: 1,500,000 FCFA/ha",
          "Irrigation goutte à goutte: 1,000,000 FCFA/ha",
          "Paillage et engrais organiques: 1,000,000 FCFA/ha",
          "Main-d'œuvre: 1,000,000 FCFA/ha"
        ],
        recurring: {
          amount: "1,000,000 - 1,500,000 FCFA/ha",
          frequency: "par cycle"
        }
      }
    },
    requirements: {
      soil: "Sol léger, bien drainé, riche en matière organique, pH 5.5-6.5",
      climate: "Tempéré à subtropical, 15-25°C",
      water: "800-1,200mm/an, irrigation essentielle"
    },
    pests: [
      {
        name: "Acariens",
        solutions: [
          "Utilisation de prédateurs naturels",
          "Huiles végétales",
          "Rotation des cultures"
        ]
      },
      {
        name: "Botrytis (moisissure grise)",
        solutions: [
          "Aération et espacement adéquats",
          "Fongicides biologiques",
          "Récolte précoce des fruits mûrs"
        ]
      }
    ],
    secondaryProducts: [
      {
        name: "Confiture de fraise",
        description: "Valorisation locale du surplus de production",
        yield: "70% du poids frais"
      }
    ],
    image: cropImages.fraise,
    premium: false,
    isHighValue: true,
  },
  {
    id: "ricin",
    name: "Ricin",
    category: "alternative",
    description: "Plante oléagineuse utilisée dans la fabrication d'huiles industrielles et pharmaceutiques.",
    keyPoints: {
      yield: "1.5-2.5 tonnes/ha",
      cycle: "6-7 mois",
      timeToFirstHarvest: "5-6 mois",
      harvestsPerYear: 1,
      investment: {
        initial: "1,800,000 - 2,500,000 FCFA/ha",
        details: [
          "Semences: 300,000 FCFA/ha",
          "Préparation sol: 500,000 FCFA/ha",
          "Intrants bio: 700,000 FCFA/ha",
          "Main-d'œuvre: 500,000 FCFA/ha"
        ],
        recurring: {
          amount: "300,000 - 500,000 FCFA/ha",
          frequency: "annuelle"
        }
      }
    },
    requirements: {
      soil: "Sol profond, bien drainé, pH 6.0-7.5",
      climate: "Tropical sec, 20-30°C",
      water: "600-800mm/an"
    },
    pests: [
      {
        name: "Charançon du ricin",
        solutions: [
          "Pièges à phéromones",
          "Traitements bio à base de neem",
          "Rotation culturale"
        ]
      }
    ],
    secondaryProducts: [
      {
        name: "Huile de ricin",
        description: "Utilisée en cosmétique et pharmacopée",
        yield: "35-50% des graines"
      }
    ],
    image: cropImages.ricin
  },
  {
    id: "njansan",
    name: "Njansan",
    category: "alternative",
    description: "Aussi appelé akpi, le njansan est une graine oléagineuse prisée en cuisine africaine et pour ses propriétés cosmétiques.",
    keyPoints: {
      yield: "1-2 tonnes/ha",
      cycle: "3 à 5 ans (arbre pérenne)",
      timeToFirstHarvest: "3-4 ans",
      harvestsPerYear: 1,
      investment: {
        initial: "2,000,000 - 3,000,000 FCFA/ha",
        details: [
          "Jeunes plants: 800,000 FCFA/ha",
          "Préparation sol: 400,000 FCFA/ha",
          "Plantation et entretien: 800,000 FCFA/ha"
        ],
        recurring: {
          amount: "300,000 - 500,000 FCFA/ha",
          frequency: "annuelle (entretien)"
        }
      }
    },
    requirements: {
      soil: "Sol profond, bien drainé, riche en humus",
      climate: "Humide, 20-30°C",
      water: "1,500-2,000mm/an"
    },
    pests: [
      {
        name: "Chenilles défoliatrices",
        solutions: [
          "Pulvérisations à base de neem",
          "Surveillance des jeunes plants",
          "Entretien régulier du sol"
        ]
      }
    ],
    secondaryProducts: [
      {
        name: "Huile de njansan",
        description: "Utilisée pour les soins capillaires et corporels",
        yield: "40% du poids sec des graines"
      }
    ],
    image: cropImages.njansan
  },
  {
    id: "igname",
    name: "Igname",
    category: "conventional",
    description: "Tubercule très apprécié en Afrique de l'Ouest, avec une forte demande locale et une bonne conservation.",
    keyPoints: {
      yield: "10-20 tonnes/ha",
      cycle: "6 à 9 mois",
      timeToFirstHarvest: "6 mois",
      harvestsPerYear: 1,
      investment: {
        initial: "2,000,000 - 3,000,000 FCFA/ha",
        details: [
          "Semences (tubercules): 1,000,000 FCFA/ha",
          "Préparation terrain: 500,000 FCFA/ha",
          "Main-d'œuvre et tuteurage: 800,000 FCFA/ha"
        ],
        recurring: {
          amount: "400,000 - 600,000 FCFA/ha",
          frequency: "par cycle"
        }
      }
    },
    requirements: {
      soil: "Sol meuble, riche en matière organique, pH 5.5-7",
      climate: "Tropical humide, 25-30°C",
      water: "1,200-1,800mm/an"
    },
    pests: [
      {
        name: "Charançons de l'igname",
        solutions: [
          "Rotation des cultures",
          "Stockage soigné",
          "Traitement préventif bio"
        ]
      }
    ],
    secondaryProducts: [
      {
        name: "Farine d'igname",
        description: "Transformée en pâte ou en couscous",
        yield: "30% du poids frais"
      }
    ],
    image: cropImages.igname,
    riskLevel: 'low',
    minBudgetRequired: 2000000,
    minInvestmentHorizon: 1
  },
  {
    id: "banane",
    name: "Banane",
    category: "conventional",
    description: "Fruit tropical à haute demande, cultivé pour la consommation locale et l'exportation.",
    keyPoints: {
      yield: "20-40 tonnes/ha",
      cycle: "9-12 mois",
      timeToFirstHarvest: "9 mois",
      harvestsPerYear: 1,
      investment: {
        initial: "3,000,000 - 4,000,000 FCFA/ha",
        details: [
          "Plants: 1,200,000 FCFA/ha",
          "Fertilisation: 800,000 FCFA/ha",
          "Irrigation et entretien: 1,000,000 FCFA/ha"
        ],
        recurring: {
          amount: "500,000 - 700,000 FCFA/ha",
          frequency: "annuelle"
        }
      }
    },
    requirements: {
      soil: "Sol profond, bien drainé, pH 5.5-7",
      climate: "Humide, 25-32°C",
      water: "2,000-2,500mm/an"
    },
    pests: [
      {
        name: "Charançon noir",
        solutions: [
          "Piégeage naturel",
          "Rotation culturale",
          "Apport de compost riche"
        ]
      }
    ],
    secondaryProducts: [
      {
        name: "Banane séchée",
        description: "Conserve la saveur sucrée, excellente en collation",
        yield: "15-20% du poids frais"
      }
    ],
    image: cropImages.banane,
    riskLevel: 'low',
    minBudgetRequired: 3000000,
    minInvestmentHorizon: 1
  },
  {
    id: "manioc",
    name: "Manioc",
    category: "conventional",
    description: "Culture vivrière stratégique, très résiliente, utilisée en alimentation humaine et animale.",
    keyPoints: {
      yield: "15-25 tonnes/ha",
      cycle: "10-12 mois",
      timeToFirstHarvest: "10 mois",
      harvestsPerYear: 1,
      investment: {
        initial: "1,500,000 - 2,000,000 FCFA/ha",
        details: [
          "Boutures: 500,000 FCFA/ha",
          "Préparation sol: 400,000 FCFA/ha",
          "Main-d'œuvre: 600,000 FCFA/ha"
        ],
        recurring: {
          amount: "300,000 - 500,000 FCFA/ha",
          frequency: "annuelle"
        }
      }
    },
    requirements: {
      soil: "Sol léger, bien drainé, pH 5-6.5",
      climate: "Tropical à savane, 20-35°C",
      water: "1,000-1,200mm/an"
    },
    pests: [
      {
        name: "Cochenille du manioc",
        solutions: [
          "Variétés résistantes",
          "Lutte biologique",
          "Surveillance régulière"
        ]
      }
    ],
    secondaryProducts: [
      {
        name: "Gari",
        description: "Produit fermenté séché à base de manioc",
        yield: "25-30% du poids frais"
      }
    ],
    image: cropImages.manioc,
    premium: false,
    riskLevel: 'low',
    minBudgetRequired: 1500000,
    minInvestmentHorizon: 1
  },
  {
    id: "soja",
    name: "Soja",
    category: "conventional",
    description: "Légumineuse stratégique pour la production d'huile, d'aliments riches en protéines et d'engrais verts.",
    keyPoints: {
      yield: "1.5 - 3 tonnes/ha",
      cycle: "3-4 mois",
      timeToFirstHarvest: "3 mois",
      harvestsPerYear: 2,
      investment: {
        initial: "1,200,000 - 1,800,000 FCFA/ha",
        details: [
          "Semences: 400,000 FCFA/ha",
          "Travaux champêtres: 500,000 FCFA/ha",
          "Fertilisation bio: 600,000 FCFA/ha"
        ],
        recurring: {
          amount: "300,000 FCFA/ha",
          frequency: "par cycle"
        }
      }
    },
    requirements: {
      soil: "Sol limoneux-sableux, pH 6-7",
      climate: "Sec à modérément humide, 24-30°C",
      water: "400-700mm/cycle"
    },
    pests: [
      {
        name: "Mouche du soja",
        solutions: [
          "Traitements bio à l'ail ou neem",
          "Rotation culturale",
          "Semis précoce"
        ]
      }
    ],
    secondaryProducts: [
      {
        name: "Tofu ou lait de soja",
        description: "Transformation riche en protéines pour alimentation végétale",
        yield: "20% du poids sec"
      }
    ],
    image: cropImages.soja,
    riskLevel: 'low',
    minBudgetRequired: 1200000,
    minInvestmentHorizon: 1
  },
  {
    id: "bobimbi",
    name: "Bobimbi",
    category: "alternative",
    description: "Plante médicinale rare d'Afrique centrale, réputée pour ses propriétés aphrodisiaques et digestives.",
    keyPoints: {
      yield: "300-500 kg/ha (écorce sèche)",
      cycle: "3-5 ans (culture pérenne)",
      timeToFirstHarvest: "2-3 ans",
      harvestsPerYear: 1,
      investment: {
        initial: "1,500,000 - 2,000,000 FCFA/ha",
        details: [
          "Plants: 600,000 FCFA/ha",
          "Préparation du terrain: 400,000 FCFA/ha",
          "Entretien annuel: 500,000 FCFA/ha"
        ],
        recurring: {
          amount: "300,000 - 500,000 FCFA/ha",
          frequency: "annuelle"
        }
      }
    },
    requirements: {
      soil: "Sol forestier, bien drainé, acide à neutre",
      climate: "Humide, tropical, 22-30°C",
      water: "1,800-2,200mm/an"
    },
    pests: [
      {
        name: "Insectes foreurs",
        solutions: [
          "Surveillance régulière",
          "Traitement préventif à base de cendres",
          "Utilisation de filets d'ombrage"
        ]
      }
    ],
    secondaryProducts: [
      {
        name: "Tisanes médicinales",
        description: "Transformées pour le bien-être digestif et sexuel",
        yield: "40-50% du poids sec des écorces"
      }
    ],
    image: cropImages.bobimbi
  },
  {
    id: "curcuma",
    name: "Curcuma",
    category: "alternative",
    description: "Rhizome aux vertus médicinales et culinaires, très demandé dans les marchés bio et export.",
    keyPoints: {
      yield: "20-30 tonnes/ha",
      cycle: "8-10 mois",
      timeToFirstHarvest: "8 mois",
      harvestsPerYear: 1,
      investment: {
        initial: "2,500,000 - 3,000,000 FCFA/ha",
        details: [
          "Rhizomes semence: 1,200,000 FCFA/ha",
          "Préparation sol: 500,000 FCFA/ha",
          "Engrais bio et main-d'œuvre: 1,000,000 FCFA/ha"
        ],
        recurring: {
          amount: "400,000 - 600,000 FCFA/ha",
          frequency: "annuelle"
        }
      }
    },
    requirements: {
      soil: "Sol meuble, riche en humus, pH 5.5-6.5",
      climate: "Humide, tropical, 25-30°C",
      water: "1,200-2,000mm/an"
    },
    pests: [
      {
        name: "Pourriture des rhizomes",
        solutions: [
          "Rotation culturale",
          "Irrigation maîtrisée",
          "Traitements bio fongiques"
        ]
      }
    ],
    secondaryProducts: [
      {
        name: "Curcuma en poudre",
        description: "Produit transformé pour cuisine et médecine",
        yield: "25% du poids frais"
      }
    ],
    image: cropImages.curcuma
  },
  {
    id: "oignon-contre-saison",
    name: "Oignon de contre-saison",
    category: "alternative",
    description: "Culture stratégique en dehors des périodes classiques, permettant de vendre à des prix multipliés par deux ou trois sur les marchés.",
    keyPoints: {
      yield: "20-30 tonnes/ha",
      cycle: "90 à 110 jours",
      timeToFirstHarvest: "3 mois",
      harvestsPerYear: 1,
      investment: {
        initial: "2,500,000 - 3,500,000 FCFA/ha",
        details: [
          "Semences certifiées : 500,000 FCFA/ha",
          "Préparation et irrigation : 1,200,000 FCFA/ha",
          "Fertilisation et traitements : 800,000 FCFA/ha",
          "Main-d'œuvre : 700,000 FCFA/ha"
        ],
        recurring: {
          amount: "500,000 - 700,000 FCFA/ha",
          frequency: "par cycle"
        }
      }
    },
    requirements: {
      soil: "Sol sablo-limoneux, bien drainé, pH 6-7",
      climate: "Tempéré à chaud, 20-30°C",
      water: "300-400mm/cycle avec arrosage régulier"
    },
    pests: [
      {
        name: "Thrips",
        solutions: [
          "Pulvérisations à base de neem",
          "Alternance des cultures",
          "Utilisation de filets anti-insectes"
        ]
      },
      {
        name: "Fusariose",
        solutions: [
          "Rotation culturale",
          "Fongicides bio",
          "Drainage efficace"
        ]
      }
    ],
    secondaryProducts: [
      {
        name: "Oignon séché ou frit",
        description: "Conditionné en sachet, à forte valeur ajoutée",
        yield: "20-25% du poids brut"
      }
    ],
    image: cropImages.oignon
  },
  {
    id: "ail-contre-saison",
    name: "Ail de contre-saison",
    category: "alternative",
    description: "Culture peu pratiquée en Afrique de l'Ouest, mais très rentable hors saison avec une forte demande locale et importations coûteuses.",
    keyPoints: {
      yield: "8-12 tonnes/ha",
      cycle: "4 à 5 mois",
      timeToFirstHarvest: "4 mois",
      harvestsPerYear: 1,
      investment: {
        initial: "3,000,000 - 4,000,000 FCFA/ha",
        details: [
          "Semences (caïeux) : 1,200,000 FCFA/ha",
          "Préparation sol et irrigation : 1,200,000 FCFA/ha",
          "Main-d'œuvre : 600,000 FCFA/ha"
        ],
        recurring: {
          amount: "600,000 - 800,000 FCFA/ha",
          frequency: "par cycle"
        }
      }
    },
    requirements: {
      soil: "Sol meuble, bien drainé, pH 6-7.5",
      climate: "Frais en début de cycle, puis chaud et sec en fin",
      water: "350-450mm/cycle"
    },
    pests: [
      {
        name: "Nématodes",
        solutions: [
          "Solarisation du sol",
          "Utilisation d'extraits de neem",
          "Rotation culturale"
        ]
      },
      {
        name: "Rouille de l'ail",
        solutions: [
          "Aération et espacement optimal",
          "Fongicides bio",
          "Éviter l'excès d'azote"
        ]
      }
    ],
    secondaryProducts: [
      {
        name: "Poudre d'ail",
        description: "Très demandée pour l'usage domestique et industriel",
        yield: "20% du poids sec"
      }
    ],
    image: cropImages.ail
  },
  {
    id: "taro",
    name: "Taro",
    category: "alternative",
    description: "Tubercule riche en amidon, prisé pour sa valeur nutritionnelle et sa capacité à pousser en zones humides.",
    keyPoints: {
      yield: "10-15 tonnes/ha",
      cycle: "7 à 9 mois",
      timeToFirstHarvest: "7 mois",
      harvestsPerYear: 1,
      investment: {
        initial: "2,000,000 - 2,800,000 FCFA/ha",
        details: [
          "Semences (cormes): 1,000,000 FCFA/ha",
          "Préparation sol et irrigation: 800,000 FCFA/ha",
          "Main-d'œuvre: 600,000 FCFA/ha"
        ],
        recurring: {
          amount: "300,000 - 500,000 FCFA/ha",
          frequency: "par cycle"
        }
      }
    },
    requirements: {
      soil: "Sol argilo-limoneux, riche en humus, bien humide, pH 5.5-6.5",
      climate: "Tropical humide, 24-30°C",
      water: "2,000-2,500mm/an ou zones inondables"
    },
    pests: [
      {
        name: "Charançon du taro",
        solutions: [
          "Rotation culturale",
          "Semis sur buttes bien drainées",
          "Application de bio-insecticides"
        ]
      }
    ],
    secondaryProducts: [
      {
        name: "Farine de taro",
        description: "Utilisée pour des bouillies sans gluten, très digeste",
        yield: "30-40% du poids frais"
      }
    ],
    image: cropImages.taro
  },
  {
    id: "patate-douce-orange",
    name: "Patate douce à chair orange",
    category: "alternative",
    description: "Racine riche en bêta-carotène, au potentiel nutritionnel et commercial élevé, surtout en zone rurale.",
    keyPoints: {
      yield: "15-25 tonnes/ha",
      cycle: "4 à 6 mois",
      timeToFirstHarvest: "4 mois",
      harvestsPerYear: 2,
      investment: {
        initial: "1,800,000 - 2,500,000 FCFA/ha",
        details: [
          "Boutures: 500,000 FCFA/ha",
          "Préparation sol: 600,000 FCFA/ha",
          "Entretien et récolte: 800,000 FCFA/ha"
        ],
        recurring: {
          amount: "300,000 - 500,000 FCFA/ha",
          frequency: "par cycle"
        }
      }
    },
    requirements: {
      soil: "Sol sablonneux bien drainé, pH 5.5-6.5",
      climate: "Subtropical à tropical, 21-29°C",
      water: "750-1,200mm/cycle"
    },
    pests: [
      {
        name: "Cylas (charançon de la patate douce)",
        solutions: [
          "Utilisation de boutures saines",
          "Récolte précoce",
          "Traitements bio à base de neem"
        ]
      }
    ],
    secondaryProducts: [
      {
        name: "Purée vitaminée",
        description: "Riche en vitamine A, utilisée en complément alimentaire",
        yield: "40-50% du poids frais"
      }
    ],
    image: cropImages["patate-douce-orange"]
  },
  {
    id: "tomate-contre-saison",
    name: "Tomate de contre-saison",
    category: "alternative",
    description: "Culture maraîchère stratégique hors saison, offrant des prix élevés sur les marchés.",
    keyPoints: {
      yield: "20-35 tonnes/ha",
      cycle: "3-4 mois",
      timeToFirstHarvest: "75 jours",
      harvestsPerYear: 2,
      investment: {
        initial: "1,800,000 - 2,200,000 FCFA/ha",
        details: [
          "Semences hybrides: 400,000 FCFA/ha",
          "Préparation sol et fertilisation: 600,000 FCFA/ha",
          "Irrigation et paillage: 500,000 FCFA/ha",
          "Protection phytosanitaire: 300,000 FCFA/ha",
          "Main-d'œuvre: 400,000 FCFA/ha"
        ],
        recurring: {
          amount: "300,000 - 500,000 FCFA/ha",
          frequency: "par cycle"
        }
      }
    },
    requirements: {
      soil: "Sol riche et léger, pH 6-6.8",
      climate: "Climat chaud et sec, idéalement 20-28°C",
      water: "700-1000mm répartis régulièrement"
    },
    pests: [
      {
        name: "Tuta absoluta",
        solutions: [
          "Pièges à phéromones",
          "Traitements bio à base de neem",
          "Filets anti-insectes"
        ]
      }
    ],
    secondaryProducts: [
      {
        name: "Purée de tomate",
        description: "Produit transformé pour conservation longue",
        yield: "70-80% du poids frais"
      }
    ],
    image: cropImages.tomate
  },
  {
    id: "pommeDeTerre",
    name: "Pomme de Terre",
    category: "alternative",
    description: "Culture vivrière essentielle, adaptée aux climats tempérés et tropicaux d'altitude. Riche en amidon et très demandée sur les marchés locaux et urbains.",
    keyPoints: {
      yield: "15-30 tonnes/ha",
      cycle: "90-120 jours",
      timeToFirstHarvest: "3 mois",
      harvestsPerYear: 2,
      investment: {
        initial: "1,200,000 - 1,800,000 FCFA/ha",
        details: [
          "Semences certifiées : 700,000 FCFA/ha",
          "Préparation du terrain : 200,000 FCFA/ha",
          "Fertilisation : 400,000 FCFA/ha",
          "Traitements phytosanitaires : 250,000 FCFA/ha",
          "Main-d'œuvre : 250,000 FCFA/ha"
        ],
        recurring: {
          amount: "500,000 - 600,000 FCFA/ha",
          frequency: "par cycle"
        }
      }
    },
    requirements: {
      soil: "Sol léger, bien drainé, riche en humus, pH 5.5 à 7.0",
      climate: "Frais à tempéré, idéal entre 15 et 22°C",
      water: "400-600 mm/cycle"
    },
    pests: [
      {
        name: "Doryphores",
        solutions: [
          "Ramassage manuel ou pièges à phéromones",
          "Traitement à base de neem ou Bacillus thuringiensis",
          "Rotation des cultures"
        ]
      },
      {
        name: "Mildiou",
        solutions: [
          "Traitements préventifs à la bouillie bordelaise",
          "Aération et espacement des plants",
          "Destruction des résidus après récolte"
        ]
      }
    ],
    secondaryProducts: [
      {
        name: "Chips de pomme de terre",
        description: "Produit de transformation très apprécié sur les marchés urbains.",
        yield: "20-25% du poids frais"
      },
      {
        name: "Fécule de pomme de terre",
        description: "Utilisée dans l'industrie agroalimentaire et pharmaceutique.",
        yield: "10-15% du poids frais"
      }
    ],
    image: cropImages.pomme_de_terre
  },
  {
    id: "sesame",
    name: "Sésame",
    category: "alternative",
    description: "Culture oléagineuse résistante à la sécheresse, prisée pour son huile et ses graines exportées vers les marchés asiatiques et européens.",
    keyPoints: {
      yield: "800-1,200 kg/ha",
      cycle: "90-110 jours",
      timeToFirstHarvest: "3-4 mois",
      harvestsPerYear: 1,
      investment: {
        initial: "350,000 - 600,000 FCFA/ha",
        details: [
          "Semences : 50,000 FCFA/ha",
          "Préparation du terrain : 100,000 FCFA/ha",
          "Désherbage manuel : 80,000 FCFA/ha",
          "Fertilisation organique : 70,000 FCFA/ha",
          "Main-d'œuvre : 150,000 FCFA/ha"
        ],
        recurring: {
          amount: "200,000 - 300,000 FCFA/ha",
          frequency: "par cycle"
        }
      }
    },
    requirements: {
      soil: "Sol sablonneux ou sablo-limoneux bien drainé, pH 5.5 à 7.5",
      climate: "Chaud et sec, températures entre 25 et 35°C",
      water: "300-600 mm/cycle, tolère bien les zones peu irriguées"
    },
    pests: [
      {
        name: "Altises",
        solutions: [
          "Traitements insecticides naturels",
          "Rotation des cultures",
          "Utilisation de filets de protection au stade jeune"
        ]
      },
      {
        name: "Charançon du sésame",
        solutions: [
          "Sélection de semences saines",
          "Stockage en silo hermétique",
          "Sécher complètement les graines avant stockage"
        ]
      }
    ],
    secondaryProducts: [
      {
        name: "Huile de sésame",
        description: "Produit à haute valeur ajoutée, utilisé dans l'alimentation et la cosmétique.",
        yield: "40-50% du poids sec"
      },
      {
        name: "Tourteau de sésame",
        description: "Résidu de pressage utilisé comme aliment pour bétail riche en protéines.",
        yield: "50-60% du poids sec"
      }
    ],
    image: cropImages.sesame,
    premium: false
  },
  {
    id: "raisin",
    name: "Raisin de table",
    category: "alternative",
    description: "Culture délicate mais prometteuse dans les zones sahéliennes ou sahélo-soudaniennes bien irriguées. Marché local et export.",
    keyPoints: {
      yield: "8-15 tonnes/ha",
      cycle: "Plante pérenne (10-15 ans), récolte annuelle",
      timeToFirstHarvest: "2-3 ans",
      harvestsPerYear: 1,
      investment: {
        initial: "3,000,000 - 4,000,000 FCFA/ha",
        details: [
          "Plants greffés: 1,000,000 FCFA/ha",
          "Tuteurage et palissage: 800,000 FCFA/ha",
          "Système d'irrigation: 600,000 FCFA/ha",
          "Amendements organiques: 300,000 FCFA/ha",
          "Main-d'œuvre: 800,000 FCFA/ha"
        ],
        recurring: {
          amount: "600,000 FCFA/ha",
          frequency: "yearly"
        }
      }
    },
    requirements: {
      soil: "Sol bien drainé, légèrement calcaire, pH 6.0-7.5",
      climate: "Climat sec et chaud avec irrigation contrôlée (20-35°C)",
      water: "500-800 mm/an (via goutte-à-goutte idéalement)"
    },
    pests: [
      {
        name: "Oïdium de la vigne",
        solutions: [
          "Soufre mouillable",
          "Bonne aération de la vigne"
        ]
      },
      {
        name: "Moisi gris (Botrytis)",
        solutions: [
          "Récolte rapide en cas d'humidité",
          "Traitements fongiques bio"
        ]
      }
    ],
    secondaryProducts: [
      {
        name: "Raisin sec",
        description: "Transformation simple pour la conservation",
        yield: "20-25% du poids frais"
      },
      {
        name: "Jus de raisin",
        description: "Produit valorisable localement"
      }
    ],
    image: cropImages.raisin
  },
  {
    id: "melon_charentais",
    name: "Melon Charentais",
    category: "alternative",
    description: "Culture maraîchère de haute qualité, très sucrée et parfumée. Demande une maîtrise technique pointue de l'irrigation et de la protection phytosanitaire.",
    detailedDescription: "Le melon Charentais est un produit de niche à forte valeur ajoutée. Sa réussite dépend de la concentration des sucres (Brix) via un stress hydrique en fin de cycle et d'une lutte rigoureuse contre les mouches des fruits (Dacus).",
    keyPoints: {
      yield: "15-25 tonnes/ha",
      cycle: "75-90 jours",
      timeToFirstHarvest: "75 jours",
      harvestsPerYear: 2,
      investment: {
        initial: "1,500,000 - 2,200,000 FCFA/ha",
        details: [
          "Semences hybrides F1: 600,000 FCFA/ha",
          "Irrigation goutte-à-goutte: 800,000 FCFA/ha",
          "Gestion des mouches (pièges/filets): 300,000 FCFA/ha",
          "Main-d'œuvre qualifiée: 300,000 FCFA/ha"
        ],
        recurring: {
          amount: "500,000 FCFA/ha",
          frequency: "perCycle"
        }
      },
      marketPrice: {
        min: 400,
        max: 800,
        unit: "kg",
        currency: "FCFA"
      }
    },
    requirements: {
      soil: "Sol léger, sablo-limoneux ou limoneux, parfaitement drainé, pH 6.0-7.5",
      climate: "Chaud et sec, luminosité intense (25-35°C)",
      water: "Besoin régulier puis arrêt total avant récolte (Stress hydrique)"
    },
    pests: [
      {
        name: "Mouches des fruits (Dacus frontalis)",
        solutions: [
          "Piégeage à phéromones (obligatoire)",
          "Saccharose + insecticide localisé",
          "Élimination stricte des fruits piqués"
        ]
      },
      {
        name: "Oïdium",
        solutions: [
          "Soufre mouillable",
          "Éviter l'arrosage par aspersion"
        ]
      }
    ],
    secondaryProducts: [],
    image: cropImages.melon_charentais,
    premium: true
  },
  {
    id: "passion_fruit",
    name: "Fruit de la Passion (Grenadille)",
    category: "alternative",
    description: "Liane grimpante produisant des fruits très aromatiques, très demandés pour les jus premium et l'exportation.",
    detailedDescription: "Le fruit de la passion est une culture pérenne à haute valeur ajoutée. Elle nécessite un support solide (treillage) et une pollinisation manuelle peut être nécessaire pour optimiser les rendements en zone tropicale.",
    keyPoints: {
      yield: "15-25 tonnes/ha",
      cycle: "5-7 ans",
      timeToFirstHarvest: "9-12 mois",
      harvestsPerYear: 2,
      investment: {
        initial: "4,000,000 - 5,500,000 FCFA/ha",
        details: [
          "Tuteurs et treillage lourd: 2,000,000 FCFA/ha",
          "Plants sélectionnés: 1,000,000 FCFA/ha",
          "Irrigation goutte-à-goutte: 1,000,000 FCFA/ha",
          "Main-d'oeuvre & préparation: 1,000,000 FCFA/ha"
        ],
        recurring: {
          amount: "800,000 FCFA/ha",
          frequency: "yearly"
        }
      },
      marketPrice: {
        min: 800,
        max: 1500,
        unit: "kg",
        currency: "FCFA"
      }
    },
    requirements: {
      soil: "Sol profond, fertile, très bien drainé, pH 6.0-7.0",
      climate: "Tropical d'altitude ou côtier ventilé (20-30°C)",
      water: "Besoin régulier (800-1500mm/an), supporte mal l'excès d'eau racinaire"
    },
    pests: [
      {
        name: "Fusariose (Flétrissement)",
        solutions: [
          "Greffage sur porte-greffe résistant",
          "Drainage parfait du sol",
          "Rotation stricte"
        ]
      },
      {
        name: "Punaises des fruits",
        solutions: [
          "Lutte bio (Neem)",
          "Nettoyage des abords"
        ]
      }
    ],
    secondaryProducts: [
      {
        name: "Concentré de jus",
        description: "Transformation pour l'industrie des boissons"
      }
    ],
    image: cropImages.passion_fruit,
    premium: true
  },
  {
    id: "pitaya",
    name: "Pitaya (Fruit du Dragon)",
    category: "alternative",
    description: "Cactus épiphyte produisant des fruits spectaculaires et nutritifs. Très résistant à la sécheresse une fois établi.",
    detailedDescription: "Le Pitaya est l'avenir de l'agriculture en zone aride à semi-aride. C'est une culture de niche de luxe avec une marge bénéficiaire exceptionnelle, demandant peu d'eau mais un support en béton solide.",
    keyPoints: {
      yield: "10-20 tonnes/ha",
      cycle: "15-20 ans",
      timeToFirstHarvest: "12-18 mois",
      harvestsPerYear: 4,
      investment: {
        initial: "6,000,000 - 8,000,000 FCFA/ha",
        details: [
          "Poteaux en béton armé (1000/ha): 4,000,000 FCFA/ha",
          "Boutures de variétés auto-fertiles: 1,500,000 FCFA/ha",
          "Installation irrigation: 1,000,000 FCFA/ha",
          "Amendement organique massif: 500,000 FCFA/ha"
        ],
        recurring: {
          amount: "500,000 FCFA/ha",
          frequency: "yearly"
        }
      },
      marketPrice: {
        min: 2500,
        max: 4500,
        unit: "kg",
        currency: "FCFA"
      }
    },
    requirements: {
      soil: "Tout type de sol bien drainé, riche en sable et humus, pH 5.5-7.0",
      climate: "Chaud et sec, supporte jusqu'à 40°C",
      water: "Faible besoin (400-800mm/an), irrigation goutte-à-goutte ciblée"
    },
    pests: [
      {
        name: "Fourmis et Cochenilles",
        solutions: [
          "Barrières mécaniques sur les poteaux",
          "Savon noir et huiles bio"
        ]
      },
      {
        name: "Pourriture du tronc (Erwinia)",
        solutions: [
          "Éviter les blessures mécaniques",
          "Contrôler strictement l'humidité au collet"
        ]
      }
    ],
    secondaryProducts: [
      {
        name: "Fruits séchés",
        description: "Snack de luxe à forte teneur en fibres"
      }
    ],
    image: cropImages.pitaya,
    premium: true
  },
  {
    id: "mushrooms",
    name: "Champignons (Pleurote & Reishi)",
    category: "alternative",
    description: "Culture hors-sol ultra-intensive réalisable sur déchets agricoles valorisés (paille, sciure).",
    detailedDescription: "La fungiculture est l'une des activités les plus rentables par mètre carré. Le Reishi est particulièrement valorisé pour ses vertus médicinales (alicament), tandis que la pleurote est un substitut de protéine prisé.",
    keyPoints: {
      yield: "20-30 kg/m² par cycle",
      cycle: "4-6 semaines",
      timeToFirstHarvest: "3 semaines",
      harvestsPerYear: 6,
      investment: {
        initial: "2,500,000 - 4,000,000 FCFA",
        details: [
          "Construction unité ventilée (100m²): 2,000,000 FCFA",
          "Équipements brumisation/hygiène: 500,000 FCFA",
          "Substrat et Mycélium: 500,000 FCFA",
          "Formation technique: 500,000 FCFA"
        ],
        recurring: {
          amount: "200,000 FCFA",
          frequency: "perCycle"
        }
      },
      marketPrice: {
        min: 3000,
        max: 12000,
        unit: "kg",
        currency: "FCFA"
      }
    },
    requirements: {
      soil: "Aucun (Bâtiment de culture requis)",
      climate: "Ombragé, frais (20-25°C) et 80-90% d'humidité",
      water: "Faible volume mais haute fréquence (brumisation fine)"
    },
    pests: [
      {
        name: "Moisissures vertes (Trichoderma)",
        solutions: [
          "Hygiène drastique de l'unité",
          "Pasteurisation efficace du substrat"
        ]
      },
      {
        name: "Diptères (Mouches des champignons)",
        solutions: [
          "Moustiquaires fines",
          "Pièges collants jaunes"
        ]
      }
    ],
    secondaryProducts: [
      {
        name: "Compost de champignonnière",
        description: "Substrat usé, engrais biologique exceptionnel pour le maraîchage",
        yield: "80% du volume initial"
      }
    ],
    image: cropImages.mushrooms,
    premium: true
  },
  /* -------------------------------
     ANACARDE / CAJOU (NOUVEAUTÉ) - Focus BENIN/CI
  ------------------------------- */
  {
    id: "anacarde_benin",
    name: "Anacarde (Cajou - Bénin/CI)",
    category: "perennial",
    image: cropImages.anacarde,
    description: "L'or gris de l'Afrique de l'Ouest. Culture de rente majeure au Bénin (2ème exportateur) et en Côte d'Ivoire. Arbre rustique produisant la noix de cajou et la pomme de cajou.",
    premium: true,
    keyPoints: {
      yield: {
        min: 400,
        max: 800,
        unit: "kg",
        offSeason: false
      },
      cycle: "Pérenne (> 25 ans)",
      timeToFirstHarvest: "3 ans",
      harvestsPerYear: 1,
      investment: {
        initial: {
          min: 350000,
          max: 600000,
          unit: "ha",
          currency: "FCFA"
        },
        details: [
          "Plants greffés certifiés (essentiel) : 80k",
          "Préparation sol (défrichage) : 150k",
          "Main d'oeuvre plantation : 100k",
          "Suivi 1ère année : 50k"
        ],
        recurring: {
          amount: 75000,
          unit: "ha",
          frequency: "yearly",
          currency: "FCFA"
        }
      },
      marketPrice: {
        min: 300,
        max: 850,
        unit: "kg",
        currency: "FCFA"
      },
      roi: "15-25% (dès an 5)"
    },
    requirements: {
      soil: "Sableux à Latéritique, profond, bien drainé. Tolère les sols pauvres mais pas l'hydromorphie (eau stagnante).",
      climate: "Tropical sec à humide. 800-1500mm/an. Saison sèche marquée nécessaire pour la floraison.",
      water: "Pluvial strict (résistant sécheresse une fois établi).",
      cultivableRegions: ["Bénin (Zou, Collines, Borgou)", "Côte d'Ivoire (Centre, Nord)", "Togo", "Burkina Faso", "Sénégal (Casamance, Fatick)"]
    },
    risks: {
      climate: ["Excès de pluie pendant la floraison", "Feux de brousse"],
      production: ["Anthracnose", "Foreurs de tiges", "Vol de noix"]
    },
    ecoScore: {
      pesticideFree: false,
      compatibleAgroforestry: true,
      carbonSequestration: "High"
    },
    pests: [
      {
        name: "Anthracnose",
        solutions: ["Fongicides (traitements à la floraison)", "Élagage pour aérer la canopée"]
      },
      {
        name: "Foreur des tiges (Apate)",
        solutions: ["Fil de fer dans les galeries", "Destruction des branches mortes"]
      }
    ],
    secondaryProducts: [
      {
        name: "Pomme de Cajou (Jus & Eau-de-vie type Feni)",
        description: "Faux-fruit sucré (90% du poids du fruit, souvent gaspillé). Valorisé en Inde (Goa) en eau-de-vie Feni (IG) et au Brésil en Cajuína/Aguardente.",
        markets: ["Distilleries artisanales (eau-de-vie)", "Jus frais / Cajuína", "Confitures & séchage"]
      },
      {
        name: "Coque (CNSL)",
        description: "Liquide de coque caustique, usage industriel (vernis, freins).",
        markets: ["Industrie chimique"]
      }
    ]
  },
  /* -------------------------------
     LÉGUMES FEUILLES (NOUVEAUTÉ) - PILIERS NUTRITIONNELS
  ------------------------------- */
  {
    id: "amarante",
    name: "Amarante (Fotètè / Callaloo)",
    category: "conventional",
    image: cropImages.amarante,
    description: "Le légume le plus rapide. Cycle de 25-30 jours. Très riche en fer et calcium. Indispensable pour la trésorerie rapide des maraîchers.",
    premium: false,
    keyPoints: {
      yield: { min: 20000, max: 40000, unit: "kg", offSeason: true },
      cycle: "25-35 jours",
      timeToFirstHarvest: "25 jours",
      harvestsPerYear: 8,
      investment: {
        initial: { min: 200000, max: 400000, unit: "ha", currency: "FCFA" },
        details: ["Semences locales : 20k", "Fumure organique (Fiente) : 150k", "Irrigation légère : 100k"],
        recurring: { amount: 100000, unit: "cycle", frequency: "perCycle", currency: "FCFA" }
      },
      marketPrice: { min: 200, max: 500, unit: "kg", currency: "FCFA" },
      roi: "Très élevé (Retour sur 30 jours)"
    },
    requirements: {
      soil: "Riche en matière organique, drainé.",
      climate: "Chaud (C4 plant), supporte la chaleur.",
      water: "Arrosage fréquent mais court."
    },
    pests: [
      { name: "Chenilles défoliatrices", solutions: ["Filet anti-insectes", "Bio-pesticides (Neem)"] }
    ]
  },
  {
    id: "grande_morelle",
    name: "Grande Morelle (Gboma / Ngog)",
    category: "conventional",
    image: cropImages.grande_morelle,
    description: "Légume feuille noble à forte valeur marchande. Goût légèrement amer apprécié. Se récolte par coupes successives.",
    premium: false,
    keyPoints: {
      yield: { min: 30000, max: 50000, unit: "kg", offSeason: true },
      cycle: "3-4 mois",
      timeToFirstHarvest: "6 semaines",
      harvestsPerYear: 3,
      investment: {
        initial: { min: 300000, max: 500000, unit: "ha", currency: "FCFA" },
        details: ["Pépinière : 50k", "Labour et planches : 150k", "Irrigation : 150k"],
        recurring: { amount: 50000, unit: "mois", frequency: "monthly", currency: "FCFA" }
      },
      marketPrice: { min: 300, max: 800, unit: "kg", currency: "FCFA" },
      roi: "Élevé"
    },
    requirements: {
      soil: "Fertile, meuble.",
      climate: "25-35°C",
      water: "Besoins réguliers"
    },
    pests: [
      { name: "Acariens", solutions: ["Soufre mouillable (Bio)", "Arrosage par aspersion (limite)"] }
    ]
  },
  {
    id: "corete",
    name: "Corète Potagère (Adémè / Krain Krain)",
    category: "conventional",
    image: cropImages.corete,
    description: "Légume à texture mucilagineuse (gluante) adorée en Afrique de l'Ouest. Cycle court, plante rustique.",
    premium: false,
    keyPoints: {
      yield: { min: 10000, max: 20000, unit: "kg", offSeason: true },
      cycle: "40-60 jours",
      timeToFirstHarvest: "40 jours",
      harvestsPerYear: 4,
      investment: {
        initial: { min: 150000, max: 300000, unit: "ha", currency: "FCFA" },
        details: ["Semences (dormance à lever) : 30k", "Préparation sol fine : 100k"],
        recurring: { amount: 50000, unit: "cycle", frequency: "perCycle", currency: "FCFA" }
      },
      marketPrice: { min: 400, max: 1000, unit: "kg", currency: "FCFA" },
      roi: "Bon"
    },
    requirements: {
      soil: "Argilo-limoneux préférable (garde l'eau).",
      climate: "Chaud et humide.",
      water: "Exigeant en début de croissance."
    },
    pests: [
      { name: "Sauteriaux", solutions: ["Filets", "Ramassage matinal"] }
    ]
  },
  {
    id: "feuille_manioc",
    name: "Feuilles de Manioc (Saka-Saka / Rau)",
    category: "conventional",
    image: cropImages.manioc,
    description: "Le légume le plus consommé en Afrique Centrale. Riche en protéines. Valorisation double (Tubercule + Feuille).",
    premium: false,
    keyPoints: {
      yield: { min: 8000, max: 15000, unit: "kg", offSeason: false },
      cycle: "Bimensuel (sur plants en place)",
      timeToFirstHarvest: "4 mois",
      harvestsPerYear: 6,
      investment: {
        initial: { min: 0, max: 50000, unit: "ha", currency: "FCFA" },
        details: ["Coût marginal (si culture manioc existante)", "Main d'oeuvre récolte"],
      },
      marketPrice: { min: 100, max: 300, unit: "kg", currency: "FCFA" },
      roi: "Bonus pur (revenu complémentaire)"
    },
    requirements: {
      soil: "Peu exigeant.",
      climate: "Tropical.",
      water: "Pluvial."
    },
    pests: [
      { name: "Mosaïque du manioc", solutions: ["Variétés résistantes (impératif)"] }
    ]
  },
  {
    id: "patate_feuille",
    name: "Patate Douce (Feuilles / Matémbelé)",
    category: "conventional",
    image: cropImages.patate_feuille,
    description: "Couvre-sol excellent. Les feuilles sont un super-aliment (Vit A, Fer). Récolte continue.",
    premium: false,
    keyPoints: {
      yield: { min: 15000, max: 30000, unit: "kg", offSeason: true },
      cycle: "Continu",
      timeToFirstHarvest: "2 mois",
      harvestsPerYear: 6,
      investment: {
        initial: { min: 100000, max: 200000, unit: "ha", currency: "FCFA" },
        details: ["Boutures saines : 50k", "Plantation : 50k"],
        recurring: { amount: 20000, unit: "mois", frequency: "monthly", currency: "FCFA" }
      },
      marketPrice: { min: 150, max: 400, unit: "kg", currency: "FCFA" },
      roi: "Stable"
    },
    requirements: {
      soil: "Tout type, couvre le sol.",
      climate: "Chaud.",
      water: "Modéré."
    },
    pests: [{ name: "Charançon", solutions: ["Rotation", "Éloignement des anciennes cultures"] }]
  },
  {
    id: "oseille_guinee",
    name: "Oseille (Bisap / Dah)",
    category: "conventional",
    image: cropImages.oseille_guinee,
    description: "Feuilles acides pour sauces ou calices pour jus (Bissap). Plante très rustique adaptée au Sahel.",
    premium: false,
    keyPoints: {
      yield: { min: 5000, max: 10000, unit: "kg", offSeason: false },
      cycle: "3-5 mois",
      timeToFirstHarvest: "2 mois (feuilles)",
      harvestsPerYear: 2,
      investment: {
        initial: { min: 50000, max: 100000, unit: "ha", currency: "FCFA" },
        details: ["Semences : 10k", "Semis direct : 40k"],
      },
      marketPrice: { min: 200, max: 1500, unit: "kg", currency: "FCFA" },
      roi: "Moyen (mais investissement très faible)"
    },
    requirements: {
      soil: "Pauvre à sableux.",
      climate: "Sec à sub-humide.",
      water: "Faible (Pluvial)."
    },
    pests: [{ name: "Altises", solutions: ["Cendres", "Neem"] }]
  },
  {
    id: "ndole",
    name: "Ndolé (Vernonia / Bitter Leaf)",
    category: "perennial",
    image: cropImages.ndole,
    description: "Arbuste pérenne. Feuilles amères très prisées (Cameroun/Nigeria). Plante médicinale. Se récolte toute l'année.",
    premium: true,
    keyPoints: {
      yield: { min: 20000, max: 60000, unit: "kg", offSeason: true },
      cycle: "Pérenne",
      timeToFirstHarvest: "6 mois",
      harvestsPerYear: 12,
      investment: {
        initial: { min: 200000, max: 300000, unit: "ha", currency: "FCFA" },
        details: ["Boutures ligneuses : 100k", "Implantation : 100k"],
        recurring: { amount: 50000, unit: "an", frequency: "yearly", currency: "FCFA" }
      },
      marketPrice: { min: 500, max: 1500, unit: "kg", currency: "FCFA" },
      roi: "Excellent sur le long terme"
    },
    requirements: {
      soil: "Riche et humide.",
      climate: "Tropical humide.",
      water: "Important."
    },
    pests: [{ name: "Pucerons", solutions: ["Savon noir"] }]
  },

  {
    id: "mais",
    name: "Maïs",
    category: "conventional",
    image: cropImages.mais,
    description: "Céréale majeure en Afrique de l'Ouest, pilier de la sécurité alimentaire et base de nombreux produits transformés.",
    detailedDescription: "Le maïs est la culture céréalière la plus répandue. Il nécessite un bon apport en azote et une pluviométrie régulière ou une irrigation d'appoint pour exprimer son plein potentiel de rendement.",
    premium: false,
    keyPoints: {
      yield: { min: 3000, max: 7000, unit: "kg/ha", offSeason: false },
      cycle: "90-120 jours",
      harvestsPerYear: 2,
      investment: {
        initial: { min: 600000, max: 950000, unit: "ha", currency: "FCFA" },
        details: ["Semences hybrides : 150k", "Engrais NPK/Urée : 400k", "Préparation : 200k"],
      },
      marketPrice: { min: 180, max: 350, unit: "kg", currency: "FCFA" },
      roi: "Excellent si les rendements dépassent 4t/ha"
    },
    requirements: {
      soil: "Profond, riche en matière organique, pH 5.5-7.0",
      climate: "Chaud, ensoleillé",
      water: "500-800mm bien répartis"
    },
    pests: [
      { name: "Chenille légionnaire d'automne", solutions: ["Lutte intégrée", "Biotraitement Neem"] },
      { name: "Striga", solutions: ["Rotation", "Désherbage manuel"] }
    ]
  },
  {
    id: "fonio",
    name: "Fonio (Digitaria exilis)",
    category: "conventional",
    image: cropImages.fonio,
    description: "Céréale ancestrale résiliente, sans gluten, à haute valeur nutritionnelle et marchande.",
    detailedDescription: "Le fonio est capable de pousser sur des sols pauvres où d'autres céréales échouent. C'est une culture stratégique pour la résilience climatique et une niche d'exportation croissante.",
    premium: false,
    keyPoints: {
      yield: { min: 600, max: 1500, unit: "kg/ha", offSeason: false },
      cycle: "90-110 jours",
      harvestsPerYear: 1,
      investment: {
        initial: { min: 350000, max: 550000, unit: "ha", currency: "FCFA" },
        details: ["Semences : 80k", "Préparation légère : 150k", "Récolte manuelle : 150k"],
      },
      marketPrice: { min: 800, max: 1500, unit: "kg", currency: "FCFA" },
      roi: "Très élevé grâce au prix de vente premium"
    },
    requirements: {
      soil: "Sableux, pauvre accepté, évite les sols engorgés",
      climate: "Tropical sec à humide",
      water: "400-600mm"
    },
    pests: [
      { name: "Oiseaux prédateurs", solutions: ["Gardiennage", "Filets"] }
    ]
  },
  {
    id: "mil",
    name: "Mil (Pennisetum glaucum)",
    category: "conventional",
    image: cropImages.mil,
    description: "Céréale la plus résistante à la chaleur et à la sécheresse, base de l'alimentation sahélienne.",
    detailedDescription: "Le mil perlé est essentiel dans les zones arides. Il fournit à la fois du grain pour l'homme et du fourrage de qualité pour le bétail.",
    premium: false,
    keyPoints: {
      yield: { min: 800, max: 2500, unit: "kg/ha", offSeason: false },
      cycle: "75-100 jours",
      harvestsPerYear: 1,
      investment: {
        initial: { min: 250000, max: 450000, unit: "ha", currency: "FCFA" },
        details: ["Semences : 40k", "Engrais de fond : 150k", "Main d'œuvre : 100k"],
      },
      marketPrice: { min: 250, max: 600, unit: "kg", currency: "FCFA" },
      roi: "Stable, sécurise l'autoconsommation"
    },
    requirements: {
      soil: "Sableux, bien drainé",
      climate: "Aride à semi-aride, fortes températures",
      water: "350-500mm"
    },
    pests: [
      { name: "Mouche des pousses", solutions: ["Semis précoce", "Variétés résistantes"] },
      { name: "Mildiou du mil", solutions: ["Traitement des semences"] }
    ]
  },
  {
    id: "champignon_paris",
    name: "Champignon de Paris",
    category: "alternative",
    isHighValue: true,
    description: "Production intensive en chambre climatisée, très demandée par la restauration et les supermarchés.",
    keyPoints: {
      yield: { min: 25, max: 35, unit: "kg/m²", offSeason: true },
      cycle: "4-5 semaines",
      timeToFirstHarvest: "3 semaines",
      harvestsPerYear: 9,
      investment: {
        initial: { min: 4000000, max: 6000000, unit: "installation", currency: "FCFA" },
        details: ["Structure isolée : 3M", "Climatisation/Humidification : 1.5M", "Substrat composté : 1M"],
      },
      marketPrice: { min: 3000, max: 5000, unit: "kg", currency: "FCFA" },
      roi: "Fulgurant si maîtrise technique"
    },
    requirements: {
      soil: "Compost pasteurisé spécifique",
      climate: "14-18°C constant, 90% humidité",
      water: "Eau potable impérative"
    },
    pests: [
      { name: "Mole (Dactylium)", solutions: ["Hygiène", "Contrôle T°"] },
      { name: "Nématodes", solutions: ["Pasteurisation du substrat"] }
    ],
    image: cropImages.champignon_paris,
    premium: true
  },
  {
    id: "macadamia",
    name: "Macadamia",
    category: "alternative",
    isHighValue: true,
    description: "La reine des noix, marché de niche export et luxe local, rentabilité extrême sur le long terme.",
    keyPoints: {
      yield: { min: 3, max: 5, unit: "tonnes/ha", offSeason: false },
      cycle: "Pérenne (>50 ans)",
      timeToFirstHarvest: "4-5 ans",
      harvestsPerYear: 1,
      investment: {
        initial: { min: 4000000, max: 5500000, unit: "ha", currency: "FCFA" },
        details: ["Plants greffés : 2M", "Préparation : 1M", "Irrigation : 1.5M", "Entretien (4 ans) : 4M"],
      },
      marketPrice: { min: 2000, max: 4000, unit: "kg (coque)", currency: "FCFA" },
      roi: "Investissement retraite (très élevé après 7 ans)"
    },
    requirements: {
      soil: "Profond, riche, bien drainé, pH 5-6",
      climate: "Subtropical, 16-25°C, sans gel",
      water: "Régulière (1200mm+)"
    },
    pests: [
      { name: "Punaise du macadamia", solutions: ["Surveillance", "Lutte bio"] },
      { name: "Foreur des noix", solutions: ["assainissement du verger"] }
    ],
    image: cropImages.anacarde,
    premium: true
  },

  {
    id: "avocat",
    name: "Avocat (Hass/Pollock)",
    category: "alternative",
    isHighValue: true,
    description: "L'or vert africain, culture à forte demande internationale et locale avec une rentabilité exceptionnelle après 3-4 ans.",
    keyPoints: {
      yield: { min: 8, max: 15, unit: "tonnes/ha", offSeason: false },
      cycle: "Plusieurs années",
      timeToFirstHarvest: "3-4 ans",
      harvestsPerYear: 1,
      investment: {
        initial: { min: 3000000, max: 4500000, unit: "ha", currency: "FCFA" },
        details: ["Plants greffés : 1.5M", "Préparation sol : 500k", "Irrigation : 1M", "Entretien : 1M"],
      },
      marketPrice: { min: 400, max: 800, unit: "kg", currency: "FCFA" },
      roi: "Élevé à moyen terme"
    },
    requirements: {
      soil: "Sol profond, riche, parfaitement drainé, pH 5.5-6.5",
      climate: "Subtropical à tropical, craint les excès de chaleur",
      water: "Besoins réguliers (1000-1200mm/an)"
    },
    pests: [
      { name: "Phytophthora (pourriture racinaire)", solutions: ["Drainage parfait", "Plants sains"] },
      { name: "Thrips", solutions: ["Lutte biologique", "Savon noir"] }
    ],
    image: cropImages.avocat,
    premium: true
  },

  /* -------------------------------
     NOUVELLES CULTURES STRATÉGIQUES
  ------------------------------- */
  {
    id: "canne_sucre",
    name: "Canne à Sucre",
    category: "perennial",
    description: "Culture pérenne sucrière majeure, transformable en sucre, rhum ou bioéthanol. Demande beaucoup d'eau mais très rentable sur le long terme.",
    keyPoints: {
      yield: { min: 60, max: 120, unit: "tonnes/ha", offSeason: false },
      cycle: "12-18 mois (1ère coupe), puis 12 mois",
      timeToFirstHarvest: "12-18 mois",
      harvestsPerYear: 1,
      investment: {
        initial: { min: 3000000, max: 4500000, unit: "ha", currency: "FCFA" },
        details: ["Boutures : 1M", "Préparation sol profonde : 800k", "Irrigation : 1.2M", "Main-d'œuvre : 1M"],
        recurring: { amount: 800000, unit: "ha", frequency: "yearly", currency: "FCFA" }
      },
      marketPrice: { min: 25000, max: 40000, unit: "tonne", currency: "FCFA" }
    },
    requirements: {
      soil: "Profond, fertile, bien drainé, pH 6-7",
      climate: "Tropical humide, 20-30°C",
      water: "1500-2500mm/an - Irrigation essentielle en saison sèche"
    },
    pests: [
      { name: "Foreurs de tige", solutions: ["Variétés résistantes", "Lutte biologique"] },
      { name: "Rouille", solutions: ["Fongicides", "Aération"] }
    ],
    secondaryProducts: [
      { name: "Bagasse", description: "Résidu fibreux utilisé comme combustible ou litière", yield: "30% du poids" }
    ],
    image: cropImages.mais,
    premium: false,
    riskLevel: 'moderate',
    minBudgetRequired: 3000000,
    minInvestmentHorizon: 5
  },
  {
    id: "jatropha",
    name: "Jatropha (Biocarburant)",
    category: "alternative",
    description: "Arbuste oléagineux promu pour le biodiesel. ATTENTION : Marché très spéculatif avec historique d'échecs massifs (2000-2015).",
    keyPoints: {
      yield: { min: 1, max: 3, unit: "tonnes graines/ha", offSeason: false },
      cycle: "Pérenne (15-20 ans)",
      timeToFirstHarvest: "2-3 ans",
      harvestsPerYear: 2,
      investment: {
        initial: { min: 1500000, max: 2500000, unit: "ha", currency: "FCFA" },
        details: ["Plants : 600k", "Plantation : 500k", "Entretien 3 ans : 900k"],
        recurring: { amount: 300000, unit: "ha", frequency: "yearly", currency: "FCFA" }
      },
      marketPrice: { min: 100, max: 300, unit: "kg", currency: "FCFA" }
    },
    requirements: {
      soil: "Sols pauvres tolérés, bien drainé",
      climate: "Semi-aride à tropical, résiste sécheresse",
      water: "500-1200mm/an"
    },
    pests: [
      { name: "Punaises", solutions: ["Lutte intégrée"] }
    ],
    secondaryProducts: [
      { name: "Tourteaux toxiques", description: "Engrais organique (non comestible)", yield: "60%" }
    ],
    image: cropImages.ricin,
    premium: false,
    riskLevel: 'high',
    minBudgetRequired: 1500000,
    minInvestmentHorizon: 5,
    requiresTechnicalSupport: true,
    warningBadge: "⚠️ Marché biocarburant volatil - Sécuriser débouchés AVANT plantation"
  },
  {
    id: "spiruline",
    name: "Spiruline (Microalgue)",
    category: "alternative",
    isHighValue: true,
    description: "Super-aliment protéiné cultivé en bassins. Très technique mais rentabilité exceptionnelle si maîtrisé.",
    keyPoints: {
      yield: { min: 3000, max: 8000, unit: "kg/ha", offSeason: true },
      cycle: "Continu (récolte quotidienne)",
      timeToFirstHarvest: "2 mois",
      harvestsPerYear: 12,
      investment: {
        initial: { min: 5000000, max: 10000000, unit: "installation", currency: "FCFA" },
        details: ["Bassins (200m²) : 3M", "Séchoir solaire : 2M", "Laboratoire : 1.5M", "Formation : 500k"],
        recurring: { amount: 500000, unit: "mois", frequency: "monthly", currency: "FCFA" }
      },
      marketPrice: { min: 15000, max: 30000, unit: "kg", currency: "FCFA" }
    },
    requirements: {
      soil: "Aucun (bassins hors-sol)",
      climate: "Ensoleillé, 30-38°C idéal",
      water: "Eau de qualité, pH 10-11 contrôlé"
    },
    pests: [
      { name: "Contaminations (amibes, bactéries)", solutions: ["Hygiène stricte", "Contrôle pH/T°"] }
    ],
    image: cropImages.spiruline,
    premium: true,
    riskLevel: 'high',
    minBudgetRequired: 5000000,
    minInvestmentHorizon: 2,
    requiresTechnicalSupport: true,
    warningBadge: "⚠️ Expertise technique indispensable - Formation obligatoire"
  },
  {
    id: "apiculture",
    name: "Apiculture (Miel)",
    category: "alternative",
    description: "Élevage d'abeilles pour production de miel. Activité complémentaire idéale, faible surface, revenus stables.",
    keyPoints: {
      yield: { min: 15, max: 40, unit: "kg/ruche", offSeason: false },
      cycle: "Annuel (floraison dépendante)",
      timeToFirstHarvest: "6 mois",
      harvestsPerYear: 2,
      investment: {
        initial: { min: 500000, max: 1200000, unit: "10 ruches", currency: "FCFA" },
        details: ["10 ruches modernes : 600k", "Équipement (enfumoir, combinaison) : 200k", "Formation : 200k"],
        recurring: { amount: 100000, unit: "an", frequency: "yearly", currency: "FCFA" }
      },
      marketPrice: { min: 2500, max: 5000, unit: "kg", currency: "FCFA" }
    },
    requirements: {
      soil: "Aucun (ruches installées)",
      climate: "Zones de floraison abondante",
      water: "Point d'eau à proximité"
    },
    pests: [
      { name: "Varroa (acarien)", solutions: ["Traitements bio", "Renouvellement reines"] },
      { name: "Fausse teigne", solutions: ["Hygiène ruches"] }
    ],
    secondaryProducts: [
      { name: "Cire d'abeille", description: "Cosmétique, bougies", yield: "2 kg/ruche" },
      { name: "Propolis", description: "Médicinal naturel", yield: "100g/ruche" }
    ],
    image: cropImages.moringa,
    premium: false,
    riskLevel: 'low',
    minBudgetRequired: 500000,
    minInvestmentHorizon: 1
  },
  {
    id: "ble_tropical",
    name: "Blé Tropical (Expérimental)",
    category: "alternative",
    description: "Variétés de blé adaptées aux tropiques. EXPÉRIMENTAL : Données limitées, rendements incertains en Afrique de l'Ouest.",
    keyPoints: {
      yield: { min: 1, max: 3, unit: "tonnes/ha", offSeason: false },
      cycle: "90-120 jours",
      timeToFirstHarvest: "3-4 mois",
      harvestsPerYear: 2,
      investment: {
        initial: { min: 1000000, max: 1800000, unit: "ha", currency: "FCFA" },
        details: ["Semences importées certifiées : 400k", "Fertilisation intensive : 600k", "Irrigation : 400k"],
        recurring: { amount: 500000, unit: "cycle", frequency: "perCycle", currency: "FCFA" }
      },
      marketPrice: { min: 200, max: 400, unit: "kg", currency: "FCFA" }
    },
    requirements: {
      soil: "Fertile, bien drainé, pH 6-7.5",
      climate: "Frais de nuit (14-18°C) - DIFFICILE en zones tropicales basses",
      water: "400-600mm/cycle, irrigation maîtrisée"
    },
    pests: [
      { name: "Rouille du blé", solutions: ["Variétés résistantes", "Rotation"] },
      { name: "Oiseaux granivores", solutions: ["Effarouchement", "Filets"] }
    ],
    image: cropImages.mais,
    premium: true,
    riskLevel: 'very_high',
    minBudgetRequired: 1000000,
    minInvestmentHorizon: 1,
    requiresTechnicalSupport: true,
    warningBadge: "⚠️ Culture EXPÉRIMENTALE - Climat inadapté à la plupart des zones"
  },

  // ═══════════════════════════════════════════════════════════════════════════════
  // CATÉGORIE ÉLEVAGE
  // ═══════════════════════════════════════════════════════════════════════════════

  // ─── VOLAILLES ───
  {
    id: 'poulet_chair',
    name: 'Poulet de chair',
    category: 'livestock',
    highlighted: true,
    description: 'Élevage intensif de poulets de chair pour la production de viande. Cycle court et rentable.',
    detailedDescription: 'Le poulet de chair est l\'un des élevages les plus populaires en Afrique de l\'Ouest. Avec un cycle de production de 6-8 semaines, il offre un retour sur investissement rapide. L\'alimentation représente 70% des coûts, mais les marges restent intéressantes grâce à la forte demande locale.',
    keyPoints: {
      yield: { min: 2000, max: 3000, unit: 'têtes/cycle', offSeason: false },
      timeline: { min: 6, max: 8, unit: 'semaines' },
      initialInvestment: { min: 1500000, max: 3000000, unit: 'FCFA' },
      profitability: { min: 25, max: 40, unit: '%' }
    },
    investment: {
      initial: { min: 1500000, max: 3000000, unit: "unit", currency: "FCFA" },
      details: ["Construction poulailler : 800k", "Équipements (mangeoires, abreuvoirs) : 400k", "Stock initial de poussins : 300k", "Alimentation démarrage : 500k"],
      recurring: { amount: 1200000, unit: "cycle", frequency: "perCycle", currency: "FCFA" }
    },
    marketPrice: { min: 3500, max: 5000, unit: "tête", currency: "FCFA" }
    ,
    requirements: {
      soil: "Non applicable - Nécessite un poulailler ventilé et sécurisé",
      climate: "Tempéré à chaud (20-30°C) - Éviter surchauffe",
      water: "Abreuvement constant, environ 0,25-0,35 L/jour/poulet (selon âge et température)"
    },
    pests: [
      { name: "Maladie de Newcastle", solutions: ["Vaccination obligatoire", "Quarantaine", "Hygiène stricte"] },
      { name: "Coccidiose", solutions: ["Anticoccidiens", "Litière sèche", "Rotation des bâtiments"] },
      { name: "Grippe aviaire", solutions: ["Biosécurité", "Contrôle vétérinaire", "Déclaration obligatoire"] }
    ],
    image: cropImages.poulet_chair,
    riskLevel: 'medium',
    minBudgetRequired: 1500000,
    minInvestmentHorizon: 0.5,
    requiresTechnicalSupport: true,
    coproducts: [
      { name: "Fumier de poulet", description: "Engrais organique très concentré en azote", revenuePerKg: 150 },
      { name: "Plumes", description: "Vente pour rembourrage ou artisanat", revenuePerKg: 500 },
      { name: "Viscères", description: "Alimentation animale (chiens, poissons)", revenuePerKg: 300 }
    ]
  },

  {
    id: 'pintade',
    name: 'Pintade',
    category: 'livestock',
    description: 'Élevage de pintades pour viande de qualité supérieure. Chair savoureuse et demande croissante.',
    detailedDescription: 'La pintade est très appréciée en Afrique de l\'Ouest pour sa chair savoureuse et sa texture ferme. Son élevage est plus rustique que celui du poulet, avec des cycles plus longs mais des prix de vente plus élevés. Excellente adaptation au climat tropical.',
    keyPoints: {
      yield: { min: 800, max: 1500, unit: 'têtes/cycle', offSeason: false },
      timeline: { min: 14, max: 18, unit: 'semaines' },
      initialInvestment: { min: 2000000, max: 4000000, unit: 'FCFA' },
      profitability: { min: 30, max: 45, unit: '%' }
    },
    investment: {
      initial: { min: 2000000, max: 4000000, unit: "unit", currency: "FCFA" },
      details: ["Poulailler renforcé : 1M", "Cloisons et perchoirs : 600k", "Poussins pintades : 500k", "Alimentation : 900k"],
      recurring: { amount: 1400000, unit: "cycle", frequency: "perCycle", currency: "FCFA" }
    },
    marketPrice: { min: 6000, max: 10000, unit: "tête", currency: "FCFA" }
    ,
    requirements: {
      soil: "Enclos sécurisé avec grillage anti-prédateurs",
      climate: "Adaptée au climat tropical chaud",
      water: "Abreuvement propre, 0,2-0,3 L/jour/pintade"
    },
    pests: [
      { name: "Maladie de Newcastle", solutions: ["Vaccination", "Isolement"] },
      { name: "Prédateurs (renards, rats)", solutions: ["Grillage fin", "Fermeture nocturne", "Chiens de garde"] }
    ],
    image: cropImages.pintade,
    riskLevel: 'medium',
    minBudgetRequired: 2000000,
    minInvestmentHorizon: 1,
    requiresTechnicalSupport: true
  },

  {
    id: 'canard',
    name: 'Canard de barbarie',
    category: 'livestock',
    description: 'Élevage de canards rustiques pour viande et œufs. Excellente adaptation aux zones humides.',
    detailedDescription: 'Le canard de barbarie est particulièrement adapté aux zones humides d\'Afrique de l\'Ouest. Rustique et résistant aux maladies, il peut être élevé en semi-liberté près des plans d\'eau. La viande est prisée et les œufs ont une valeur marchande.',
    keyPoints: {
      yield: { min: 300, max: 500, unit: 'têtes/cycle', offSeason: false },
      timeline: { min: 16, max: 20, unit: 'semaines' },
      initialInvestment: { min: 800000, max: 1500000, unit: 'FCFA' },
      profitability: { min: 25, max: 35, unit: '%' }
    },
    investment: {
      initial: { min: 800000, max: 1500000, unit: "unit", currency: "FCFA" },
      details: ["Enclos avec bassin : 500k", "Canetons : 300k", "Nourriture : 400k", "Abreuvoirs spéciaux : 100k"],
      recurring: { amount: 600000, unit: "cycle", frequency: "perCycle", currency: "FCFA" }
    },
    marketPrice: { min: 7000, max: 12000, unit: "tête", currency: "FCFA" }
    ,
    requirements: {
      soil: "Accès à un point d'eau (bassin, mare)",
      climate: "Très adapté au climat tropical humide",
      water: "Besoin d'eau pour nager, environ 5L/jour"
    },
    pests: [
      { name: "Botulisme", solutions: ["Eau propre", "Ramassage des cadavres", "Vaccination"] },
      { name: "Prédateurs aquatiques", solutions: ["Enclos sécurisé", "Filet de protection"] }
    ],
    image: cropImages.canard,
    riskLevel: 'low',
    minBudgetRequired: 800000,
    minInvestmentHorizon: 1,
    requiresTechnicalSupport: false
  },

  {
    id: 'dinde',
    name: 'Dinde locale',
    category: 'livestock',
    description: 'Élevage de dindes pour les fêtes et occasions spéciales. Marché de niche très rentable.',
    detailedDescription: 'La dinde locale est recherchée pour les fêtes de fin d\'année, mariages et baptêmes. Son élevage demande plus d\'espace et de temps, mais les prix de vente sont très élevés. Excellent pour les marchés de niche.',
    keyPoints: {
      yield: { min: 100, max: 300, unit: 'têtes/cycle', offSeason: false },
      timeline: { min: 20, max: 28, unit: 'semaines' },
      initialInvestment: { min: 1000000, max: 2500000, unit: 'FCFA' },
      profitability: { min: 40, max: 60, unit: '%' }
    },
    investment: {
      initial: { min: 1000000, max: 2500000, unit: "unit", currency: "FCFA" },
      details: ["Grand enclos : 800k", "Dindonneaux : 400k", "Aliment spécifique : 600k", "Abri de nuit : 200k"],
      recurring: { amount: 1000000, unit: "cycle", frequency: "perCycle", currency: "FCFA" }
    },
    marketPrice: { min: 15000, max: 30000, unit: "tête", currency: "FCFA" }
    ,
    requirements: {
      soil: "Grand espace (parcours herbeux)",
      climate: "Éviter la chaleur extrême, ombrage nécessaire",
      water: "Abreuvement propre, 0,35-0,5 L/jour/dinde"
    },
    pests: [
      { name: "Blackhead", solutions: ["Hygiène", "Antiparasitaires", "Rotation des parcours"] },
      { name: "Prédateurs", solutions: ["Enclos haut et sécurisé", "Clôture électrique"] }
    ],
    image: cropImages.dinde,
    riskLevel: 'medium',
    minBudgetRequired: 1000000,
    minInvestmentHorizon: 1.5,
    requiresTechnicalSupport: true
  },

  // ─── OVINS & CAPRINS ───
  {
    id: 'mouton',
    name: 'Mouton (Djallé)',
    category: 'livestock',
    highlighted: true,
    description: 'Élevage ovin pour viande de mouton. Forte demande pour Tabaski et fêtes religieuses.',
    detailedDescription: 'Le mouton Djallé est l\'élevage par excellence pour la Tabaski (Aïd el-Kebir) et autres fêtes musulmanes. La demande explose pendant ces périodes avec des prix multipliés par 2 ou 3. Nécessite des pâturages et un parcours.',
    keyPoints: {
      yield: { min: 50, max: 200, unit: 'têtes/cheptel', offSeason: false },
      timeline: { min: 8, max: 12, unit: 'mois' },
      initialInvestment: { min: 2500000, max: 5000000, unit: 'FCFA' },
      profitability: { min: 35, max: 50, unit: '%' }
    },
    investment: {
      initial: { min: 2500000, max: 5000000, unit: "unit", currency: "FCFA" },
      details: ["Cheptel initial : 1.5M", "Clôture et enclos : 800k", "Abri : 400k", "Alimentation complémentaire : 300k"],
      recurring: { amount: 500000, unit: "an", frequency: "perYear", currency: "FCFA" }
    },
    marketPrice: { min: 80000, max: 250000, unit: "tête", currency: "FCFA" }
    ,
    requirements: {
      soil: "Pâturage disponible ou fourrage accessible",
      climate: "Très adapté au climat sahélien",
      water: "Point d'eau quotidien, abreuvement 2-3 fois/jour"
    },
    pests: [
      { name: "Peste des petits ruminants (PPR)", solutions: ["Vaccination obligatoire", "Quarantaine"] },
      { name: "Parasites internes", solutions: ["Vermifugation régulière", "Rotation des pâturages"] },
      { name: "Maladies bactériennes", solutions: ["Antibiotiques", "Isolement des malades"] }
    ],
    image: cropImages.mouton,
    riskLevel: 'medium',
    minBudgetRequired: 2500000,
    minInvestmentHorizon: 2,
    requiresTechnicalSupport: true
  },

  {
    id: 'chevre',
    name: 'Chèvre locale',
    category: 'livestock',
    description: 'Élevage caprin rustique pour viande et lait. Excellent pour les petits exploitants.',
    detailedDescription: 'La chèvre est l\'animal de ferme le plus rustique et accessible. Elle peut survivre dans des conditions difficiles, consomme une grande variété de végétation, et produit du lait quotidiennement. Idéal pour les petits éleveurs débutants.',
    keyPoints: {
      yield: { min: 30, max: 100, unit: 'têtes/cheptel', offSeason: false },
      timeline: { min: 6, max: 10, unit: 'mois' },
      initialInvestment: { min: 1000000, max: 2500000, unit: 'FCFA' },
      profitability: { min: 30, max: 45, unit: '%' }
    },
    investment: {
      initial: { min: 1000000, max: 2500000, unit: "unit", currency: "FCFA" },
      details: ["Cheptel de départ : 800k", "Clôture simple : 300k", "Abri de nuit : 200k", "Mangeoires : 100k"],
      recurring: { amount: 300000, unit: "an", frequency: "perYear", currency: "FCFA" }
    },
    marketPrice: { min: 40000, max: 120000, unit: "tête", currency: "FCFA" }
    ,
    requirements: {
      soil: "Pâturage ou broussaillage disponible",
      climate: "Très rustique, supporte chaleur et sécheresse",
      water: "Point d'eau quotidien, moins exigeante que les moutons"
    },
    pests: [
      { name: "PPR", solutions: ["Vaccination", "Isolement"] },
      { name: "Parasites", solutions: ["Vermifugation", "Hygiène des abris"] }
    ],
    image: cropImages.mouton,
    riskLevel: 'low',
    minBudgetRequired: 1000000,
    minInvestmentHorizon: 1,
    requiresTechnicalSupport: false
  },

  // ─── BOVINS ───
  {
    id: 'boeuf',
    name: 'Bœuf de boucherie',
    category: 'livestock',
    highlighted: true,
    description: 'Engraissement de bœufs pour la production de viande. Investissement élevé mais très rentable.',
    detailedDescription: 'L\'engraissement de bœufs est l\'élevage le plus capitalisant en Afrique de l\'Ouest. Avec une stratégie d\'achat de jeunes bovins et d\'engraissement intensif sur 6-12 mois, les marges peuvent atteindre 40-60%. La demande pour la viande de bœuf est constante et croissante.',
    keyPoints: {
      yield: { min: 10, max: 50, unit: 'têtes/cheptel', offSeason: false },
      timeline: { min: 6, max: 18, unit: 'mois' },
      initialInvestment: { min: 10000000, max: 50000000, unit: 'FCFA' },
      profitability: { min: 40, max: 60, unit: '%' }
    },
    investment: {
      initial: { min: 10000000, max: 50000000, unit: "unit", currency: "FCFA" },
      details: ["Achat bovins : 7M", "Construction parc et abris : 1.5M", "Foin et concentrés : 1M", "Matériel : 500k"],
      recurring: { amount: 2000000, unit: "an", frequency: "perYear", currency: "FCFA" }
    },
    marketPrice: { min: 600000, max: 1500000, unit: "tête", currency: "FCFA" }
    ,
    requirements: {
      soil: "Grand parcours (1-2ha minimum)",
      climate: "Nécessite ombrage et abreuvement régulier",
      water: "40-80L/jour par animal, point d'eau permanent"
    },
    pests: [
      { name: "Péripneumonie contagieuse bovine (PPCB)", solutions: ["Vaccination annuelle obligatoire (OMSA)", "Quarantaine et contrôle vétérinaire"] },
      { name: "Fièvre aphteuse & Dermatose nodulaire", solutions: ["Prophylaxie vaccinale adaptée", "Contrôle des mouvements de troupeaux"] },
      { name: "Trypanosomiase", solutions: ["Traitement curatif homologué", "Prévention par pièges à glossines"] },
      { name: "Tuberculose bovine", solutions: ["Test de dépistage régulier", "Réforme sanitaire des animaux positifs"] }
    ],
    image: cropImages.boeuf,
    riskLevel: 'high',
    minBudgetRequired: 10000000,
    minInvestmentHorizon: 3,
    requiresTechnicalSupport: true
  },

  {
    id: 'veau_laitier',
    name: 'Veau de lait',
    category: 'livestock',
    description: 'Production de veaux pour boucherie à partir de lait entier. Technique spécialisée très lucrative.',
    detailedDescription: 'L\'élevage de veaux de lait consiste à nourrir des veaux avec du lait entier jusqu\'à l\'abattage à 4-6 mois. La viande est très tendre et se vend à prix d\'or dans les restaurants haut de gamme et hôtels. Technique exigeante mais rentabilité exceptionnelle.',
    keyPoints: {
      yield: { min: 20, max: 100, unit: 'têtes/an', offSeason: false },
      timeline: { min: 4, max: 6, unit: 'mois' },
      initialInvestment: { min: 5000000, max: 15000000, unit: 'FCFA' },
      profitability: { min: 50, max: 70, unit: '%' }
    },
    investment: {
      initial: { min: 5000000, max: 15000000, unit: "unit", currency: "FCFA" },
      details: ["Achat veaux nouveau-nés : 3M", "Biberons et matériel : 500k", "Lait en poudre/concentré : 4M", "Box individuels : 1.5M"],
      recurring: { amount: 3000000, unit: "cycle", frequency: "perCycle", currency: "FCFA" }
    },
    marketPrice: { min: 400000, max: 800000, unit: "tête", currency: "FCFA" }
    ,
    requirements: {
      soil: "Stabulation en box propres",
      climate: "Bâtiment ventilé et ombragé",
      water: "Abreuvement automatique, eau de qualité"
    },
    pests: [
      { name: "Diarrhée néonatale", solutions: ["Hygiène stricte", "Colostrum immédiat", "Antibiotiques"] },
      { name: "Coccidiose", solutions: ["Anticoccidiens", "Litière sèche"] }
    ],
    image: cropImages.boeuf,
    premium: true,
    riskLevel: 'high',
    minBudgetRequired: 5000000,
    minInvestmentHorizon: 2,
    requiresTechnicalSupport: true
  },
  // ===== PISCICULTURE / AQUACULTURE =====
  {
    id: "poisson_chat",
    name: "Poisson-chat africain (Silure / Clarias gariepinus)",
    category: "pisciculture",
    description: "Poisson très résistant, capable de respirer l'air atmosphérique. Leader de l'aquaculture intensive en Afrique. Croissance rapide, forte demande urbaine.",
    detailedDescription: "Le Clarias gariepinus, appelé localement 'silure', 'poisson-chat' ou 'catfish', est le poisson le plus cultivé en aquaculture intensive en Afrique de l'Ouest et Centrale. Sa résistance aux faibles taux d'oxygène dissous, sa capacité à supporter des densités de charge élevées (50-100 kg/m³) et sa voracité en font une espèce idéale pour la production en bacs hors-sol. Le marché est en forte croissance dans toutes les grandes villes africaines.",
    highlighted: true,
    image: cropImages.poisson_chat,
    premium: false,
    isHighValue: true,
    riskLevel: 'moderate',
    minBudgetRequired: 3000000,
    minInvestmentHorizon: 1,
    requiresTechnicalSupport: true,
    keyPoints: {
      yield: { min: 5000, max: 15000, unit: "kg/cycle (bacs intensifs, 50-100 kg/m³)", offSeason: false },
      cycle: "4-5 mois (alevins → 1-1,5 kg marchands)",
      harvestsPerYear: 2,
      investment: {
        initial: { min: 3000000, max: 8000000, unit: "unité de production", currency: "FCFA" },
        details: [
          "Bacs en PEHD ou béton (2-4 bacs de 10m³) : 2 000 000 - 5 000 000 FCFA",
          "Pompe & oxygénation (aération) : 300 000 - 800 000 FCFA",
          "Alevins (2 000 - 5 000 pièces à 100-200 FCFA/unité) : 200 000 - 1 000 000 FCFA",
          "Aliment composé extrudé (FCR : 1,2 à 1,6 kg d'aliment/kg de poisson produit) : 400 000 - 1 500 000 FCFA/cycle",
          "Génératrice / énergie (eau 24h/24) : 500 000 FCFA"
        ],
        recurring: { amount: 1000000, unit: "cycle (4-5 mois)", frequency: "perCycle", currency: "FCFA" }
      },
      marketPrice: { min: 1500, max: 3000, unit: "kg (poisson vif ou transformé)", currency: "FCFA" },
      revenue: "7 500 000 - 45 000 000 FCFA/cycle selon densité et taille de l'installation",
      profit: "3 000 000 - 20 000 000 FCFA/cycle",
      roi: "40-60% par cycle en production intensive bien maîtrisée"
    },
    requirements: {
      soil: "Pas de contrainte sol pour bacs hors-sol. Accès à l'eau douce non saline indispensable.",
      climate: "Tropical chaud, T° eau optimale : 25-32°C. Résiste jusqu'à 40°C et aux eaux hypoxiques.",
      water: "Qualité eau : NH3 < 0,02 mg/L, O2 ≥ 3 mg/L, pH 6,5-8, renouvellement 10-30%/jour",
      cultivableRegions: ["Zones de bas-fond", "Périphéries urbaines", "Toute zone avec source d'eau pérenne"]
    },
    risks: {
      climate: ["Pics de chaleur (>38°C) : mortalités", "Pluies diluviennes : débordement bacs"],
      market: ["Prix volatile selon saisons de pêche artisanale", "Concurrence du poisson importé congelé"],
      production: ["Mortalités massives si panne d'oxygénation", "Cannibalisme si tri non régulier", "Mauvaise qualité des alevins"]
    },
    ecoScore: {
      pesticideFree: true,
      compatibleAgroforestry: false,
      carbonSequestration: "Neutre. Les déjections enrichissent l'eau (biofertilisant pour maraîchage)."
    },
    pests: [
      {
        name: "Aeromonas & Columnaris (maladies bactériennes)",
        solutions: ["Eau de qualité", "Antibiotiques vétérinaires homologués", "Sel (NaCl) en bains thérapeutiques"]
      },
      {
        name: "Saprolegnia (champignon aquatique)",
        solutions: ["Éviter les blessures lors des tris", "Bains de sel (NaCl 3-5 g/L)", "Amélioration de la qualité d'eau et avis vétérinaire (ne jamais utiliser de vert de malachite, interdit)"]
      },
      {
        name: "Cannibalisme entre alevins",
        solutions: ["Tri par taille toutes les 2-3 semaines", "Alimentation ad libitum en phases critiques"]
      }
    ],
    secondaryProducts: [
      {
        name: "Eau d'élevage (riche en azote)",
        description: "Biofertilisant liquide pour maraîchage (intégration aquaponie possible)",
        yield: "100% du volume renouvelé/jour"
      },
      {
        name: "Poisson fumé / séché",
        description: "Transformation à haute valeur ajoutée pour marchés locaux et exportation",
        yield: "25-30% du poids vif en produit sec",
        markets: ["Marchés urbains", "Restaurants", "Export sous-régional"]
      },
      {
        name: "Viscères & carcasses",
        description: "Farines animales pour alimentation volaille ou poisson",
        yield: "15-20% du poids vif"
      }
    ]
  },
  {
    id: "tilapia",
    name: "Tilapia du Nil (Oreochromis niloticus)",
    category: "pisciculture",
    description: "Poisson le plus produit en aquaculture mondiale. Filière accessible, croissance rapide, excellente tolérance aux mauvaises conditions d'élevage et forte valorisation locale.",
    detailedDescription: "L'Oreochromis niloticus (tilapia du Nil) est le poisson d'aquaculture le plus consommé en Afrique. Sa rusticité, son régime omnivore (peut valoriser les végétaux, déchets organiques, sons de céréales) et son excellent FCR (Taux de conversion alimentaire) en font la culture piscicole la plus accessible pour un primo-investisseur. Il peut être produit en étangs en terre (extensif) ou en bacs hors-sol / cages flottantes (semi-intensif et intensif).",
    highlighted: true,
    image: cropImages.tilapia,
    premium: false,
    isHighValue: false,
    riskLevel: 'low',
    minBudgetRequired: 1500000,
    minInvestmentHorizon: 1,
    requiresTechnicalSupport: false,
    keyPoints: {
      yield: { min: 4000, max: 10000, unit: "kg/cycle (bacs semi-intensifs, 20-40 kg/m³)", offSeason: false },
      cycle: "5-6 mois (alevins monosexes mâles → 400-600g marchands)",
      harvestsPerYear: 2,
      investment: {
        initial: { min: 1500000, max: 5000000, unit: "unité de production", currency: "FCFA" },
        details: [
          "Étangs en terre (1 000 - 2 000 m²) ou bacs : 800 000 - 3 000 000 FCFA",
          "Alevins monosexes mâles (1 000 - 3 000 pièces à 100-300 FCFA/unité) : 100 000 - 900 000 FCFA",
          "Aliment (son de riz + concentré, FCR : 1,5-2) : 250 000 - 800 000 FCFA/cycle",
          "Pompe à eau / groupe électrogène : 200 000 - 500 000 FCFA",
          "Chaux vive (désinfection) : 50 000 FCFA/cycle"
        ],
        recurring: { amount: 500000, unit: "cycle (5-6 mois)", frequency: "perCycle", currency: "FCFA" }
      },
      marketPrice: { min: 1000, max: 2000, unit: "kg (vif) / 2 500 - 4 000 FCFA (transformé)", currency: "FCFA" },
      revenue: "4 000 000 - 20 000 000 FCFA/cycle selon taille installation",
      profit: "1 500 000 - 10 000 000 FCFA/cycle",
      roi: "30-50% par cycle. Meilleur ROI pour les petits producteurs débutants."
    },
    requirements: {
      soil: "Sols argileux imperméables pour étangs en terre. Bacs hors-sol : pas de contrainte.",
      climate: "Tropical, T° optimale : 25-30°C. Sensible aux températures < 15°C (ralentissement).",
      water: "Tolérant : survie à 1 mg/L O2 et pH 5-10, mais croissance optimale à pH 7-8, O2 ≥ 4 mg/L",
      cultivableRegions: ["Étangs de bas-fond", "Barrages agropastoraux", "Systèmes en bacs périurbains", "Cages en plans d'eau naturels"]
    },
    risks: {
      climate: ["Températures < 15°C : arrêt de croissance", "Eutrophisation des étangs (algues)"],
      market: ["Prix instable en période de pêche continentale", "Demande forte mais dépendante du pouvoir d'achat local"],
      production: ["Reproduction non contrôlée (si alevins mixtes) : surpopulation et nanisme", "Prédation par oiseaux piscivores (Martin-pêcheur, héron)", "Parasites: Trichodina, Ichtyophthirius"]
    },
    ecoScore: {
      pesticideFree: true,
      compatibleAgroforestry: true,
      carbonSequestration: "Compatible avec la rizipisciculture (intégration riz-poisson). Séquestre via biomasse végétale aquatique."
    },
    pests: [
      {
        name: "Ichtyophthirius (Ich / Point blanc)",
        solutions: ["Augmenter T° eau progressivement à 30°C", "Bains de sel (NaCl 3-5 g/L)", "Renouvellement d'eau et isolement (ne jamais utiliser de vert de malachite, interdit)"]
      },
      {
        name: "Trichodina (parasites ciliés)",
        solutions: ["Bains de sel", "Amélioration aération", "Réduction densité"]
      },
      {
        name: "Prédateurs (hérons, martins-pêcheurs, loutres)",
        solutions: ["Filets de protection", "Épouvantails", "Surveillance matinale"]
      }
    ],
    secondaryProducts: [
      {
        name: "Tilapia séché / fumé",
        description: "Fort débouché sur les marchés urbains africains",
        yield: "30% du poids vif en produit sec",
        markets: ["Marchés hebdomadaires", "Restaurants", "Cantines scolaires"]
      },
      {
        name: "Biofertilisant (eau d'étang)",
        description: "Eau riche en azote et phosphore valorisée en maraîchage ou rizipisciculture"
      },
      {
        name: "Intégration poulet-poisson",
        description: "Les fientes de volaille servent de fertilisant pour la production phytoplanctonique des étangs (économie d'aliment 30-40%)"
      }
    ]
  },
  ...continentalCrops
].filter(crop => {
  if (!validateCrop(crop)) {
    console.warn(`Culture ${crop.name} ignorée car incomplète`);
    return false;
  }
  return true;
});