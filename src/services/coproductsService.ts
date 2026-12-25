// Service de valorisation des coproduits agricoles & distillation (eaux-de-vie mondiales)

export type CoproductCategory =
  | 'food'
  | 'distillation'
  | 'cosmetic'
  | 'energy'
  | 'feed'
  | 'industrial';

export interface CoproductOption {
  id: string;
  name: string;
  description: string;
  revenuePerKg: number;
  investmentRequired: 'low' | 'medium' | 'high';
  icon: string;
  category?: CoproductCategory;
  /** Ex. "Feni (Goa, Inde — IG)" */
  worldReference?: string;
  /** Pays / régions où cette valorisation est pratiquée à l'échelle commerciale ou artisanale */
  worldCountries?: string[];
  /** Rendement indicatif matière première -> alcool/eau-de-vie */
  alcoholYieldNote?: string;
  /** Note sanitaire & réglementaire (alambic, séparation têtes/queues, agrément) */
  regulatoryNote?: string;
}

export interface CropCoproducts {
  cropId: string;
  coproducts: CoproductOption[];
}

const STANDARD_DISTILLATION_REGULATORY_NOTE =
  'Double distillation en alambic certifié avec séparation stricte des têtes/queues (contrôle méthanol) et agrément sanitaire/fiscal local requis. Alternative non-alcoolisée : vinaigre de fruit ou alcool neutre pharmaceutique/cosmétique.';

/**
 * Alias d'IDs pour assurer une correspondance à 100 % avec crops.ts et continentalCrops.ts
 */
const CROP_ID_ALIASES: Record<string, string> = {
  anacarde_benin: 'anacarde',
  'mangue-contre-saison': 'mangue',
  'tomate-contre-saison': 'tomate',
  'oignon-contre-saison': 'oignon',
  'ail-contre-saison': 'ail',
  'patate-douce-orange': 'patate_douce',
  patate_feuille: 'patate_douce',
  palmier_huile: 'palme',
  papaye_solo: 'papaye',
  banane_plantain: 'banane',
  aubergine_africaine: 'aubergine',
  grande_morelle: 'aubergine',
  feuille_manioc: 'manioc',
  pommeDeTerre: 'pomme_de_terre',
};

// Base de données des coproduits et valorisations eau-de-vie (alcool) par culture
export const coproductsDatabase: Record<string, CoproductOption[]> = {
  // === NOIX & VERGERS ===
  anacarde: [
    {
      id: 'eau_de_vie_cajou_feni',
      name: 'Eau-de-vie de pomme de cajou (type Feni)',
      description:
        'Fermentation puis double distillation du jus de pomme de cajou (90 % du poids du fruit aujourd’hui gaspillé en Afrique de l’Ouest). Spiritueux artisanal ou alcool neutre haute valeur.',
      revenuePerKg: 2200,
      investmentRequired: 'medium',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Cashew Feni (Goa, Inde — Indication Géographique) & Aguardente de Caju (Brésil)',
      worldCountries: ['Inde (Goa)', 'Brésil (Nordeste)', 'Bénin / Sénégal (émergent)'],
      alcoholYieldNote: '10 à 12 kg de pommes fraîches → ~1 L d’eau-de-vie à 42 % vol. (ou Urrak 1re passe à 15 %)',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'jus_cajou', name: 'Jus clarifié / Cajuína', description: 'Jus pasteurisé clarifié sans alcool (très prisé au Brésil)', revenuePerKg: 650, investmentRequired: 'medium', icon: '🥤', category: 'food' },
    { id: 'confiture_cajou', name: 'Confiture & fruits confits de cajou', description: 'Valorisation de la pulpe sucrée', revenuePerKg: 1400, investmentRequired: 'low', icon: '🍯', category: 'food' },
    { id: 'cnsl_coque', name: 'Liquide de coque (CNSL)', description: 'Résine industrielle extraite des coques d’anacarde', revenuePerKg: 800, investmentRequired: 'high', icon: '🛢️', category: 'industrial' },
  ],
  mangue: [
    {
      id: 'eau_de_vie_mangue',
      name: 'Eau-de-vie / Brandy de mangue',
      description: 'Fermentation et distillation des mangues trop mûres ou hors-calibre export (30–40 % des récoltes).',
      revenuePerKg: 2000,
      investmentRequired: 'medium',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Mango Brandy (Konkan, Inde) & Eau-de-vie de mangue (Antilles, Burkina Faso)',
      worldCountries: ['Inde', 'Antilles', 'Brésil', 'Afrique de l’Ouest'],
      alcoholYieldNote: '12 à 15 kg de pulpe de mangue mûre → ~1 L d’eau-de-vie à 40–42 % vol.',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'jus_mangue', name: 'Jus de mangue', description: 'Transformation en jus frais ou concentré', revenuePerKg: 800, investmentRequired: 'medium', icon: '🥤', category: 'food' },
    { id: 'seche_mangue', name: 'Mangue séchée', description: 'Déshydratation pour export', revenuePerKg: 1200, investmentRequired: 'medium', icon: '🥭', category: 'food' },
    { id: 'confiture_mangue', name: 'Confiture', description: 'Transformation en confiture artisanale', revenuePerKg: 1500, investmentRequired: 'low', icon: '🍯', category: 'food' },
    { id: 'beurre_noyau_mangue', name: 'Beurre de noyau (cosmétique)', description: 'Extraction lipidique des amandes de noyaux', revenuePerKg: 3500, investmentRequired: 'high', icon: '🧴', category: 'cosmetic' },
  ],
  ananas: [
    {
      id: 'eau_de_vie_ananas',
      name: 'Eau-de-vie / Brandy d’ananas',
      description: 'Distillation du jus fermenté d’écarts de triage, fruits sur-mûrs et cœurs sucrés.',
      revenuePerKg: 1900,
      investmentRequired: 'medium',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Pineapple Brandy (Costa Rica, Hawaï, La Réunion) & Tepache distillé (Mexique)',
      worldCountries: ['Costa Rica', 'Hawaï (USA)', 'La Réunion', 'Mexique', 'Brésil'],
      alcoholYieldNote: '14 à 18 kg d’ananas mûrs → ~1 L d’eau-de-vie aromatique à 40 % vol.',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'jus_ananas', name: 'Jus d’ananas', description: 'Transformation en jus frais pasteurisé', revenuePerKg: 700, investmentRequired: 'medium', icon: '🥤', category: 'food' },
    { id: 'ananas_sec', name: 'Ananas séché', description: 'Tranches déshydratées export', revenuePerKg: 1000, investmentRequired: 'medium', icon: '🍍', category: 'food' },
    { id: 'vinaigre_ananas', name: 'Vinaigre d’ananas', description: 'Fermentation acétique à partir des épluchures et cœurs', revenuePerKg: 1200, investmentRequired: 'low', icon: '🍶', category: 'food' },
  ],
  banane: [
    {
      id: 'eau_de_vie_banane_waragi',
      name: 'Eau-de-vie de banane (type Waragi / Kasiksi)',
      description: 'Distillation de la bière/vin de banane issus des régimes mûrs déclassés (20–30 % des volumes).',
      revenuePerKg: 1850,
      investmentRequired: 'medium',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Banana Waragi (Ouganda), Kasiksi (RDC), Urwagwa distillé (Rwanda) & Liqueur de banane (Antilles/Canaries)',
      worldCountries: ['Ouganda', 'Rwanda', 'Tanzanie', 'Antilles', 'Îles Canaries'],
      alcoholYieldNote: '10 à 14 kg de bananes très mûres → ~1 L d’eau-de-vie à 40 % vol.',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'chips_banane', name: 'Chips de banane', description: 'Snack sucré/salé', revenuePerKg: 800, investmentRequired: 'low', icon: '🍌', category: 'food' },
    { id: 'banane_sec', name: 'Banane séchée', description: 'Fruit déshydraté', revenuePerKg: 1000, investmentRequired: 'medium', icon: '🍌', category: 'food' },
    { id: 'farine_banane', name: 'Farine de banane plantain', description: 'Farine sans gluten', revenuePerKg: 600, investmentRequired: 'medium', icon: '🌾', category: 'food' },
    { id: 'biere_banane', name: 'Vin / Bière de banane', description: 'Boisson fermentée artisanale', revenuePerKg: 1200, investmentRequired: 'medium', icon: '🍺', category: 'food' },
  ],
  canne_sucre: [
    {
      id: 'rhum_agricole_cachaca',
      name: 'Rhum agricole / Eau-de-vie de canne (Cachaça)',
      description: 'Fermentation puis distillation du pur jus de canne frais (vesou) ou de la mélasse.',
      revenuePerKg: 2600,
      investmentRequired: 'high',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Rhum Agricole (Martinique AOC, Guadeloupe, Réunion), Cachaça (Brésil), Clairin (Haïti)',
      worldCountries: ['Antilles françaises', 'Brésil', 'Haïti', 'Île Maurice', 'La Réunion'],
      alcoholYieldNote: '10 à 12 kg de canne fraîche → ~1 L de rhum agricole à 50 % vol.',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'sirop_canne', name: 'Sirop de batterie / Sucre complet', description: 'Concentration artisanale du jus de canne', revenuePerKg: 900, investmentRequired: 'medium', icon: '🍯', category: 'food' },
    { id: 'bagasse_energie', name: 'Bagasse (biomasse & compost)', description: 'Combustible chaudière ou litière', revenuePerKg: 150, investmentRequired: 'low', icon: '🔥', category: 'energy' },
  ],
  palme: [
    {
      id: 'eau_de_vie_palme_sodabi',
      name: 'Eau-de-vie de sève de palmier (Sodabi / Arrack)',
      description: 'Distillation contrôlée de la sève fermentée (vin de palme) — idéal lors du renouvellement des palmeraies en fin de cycle (20–25 ans).',
      revenuePerKg: 2100,
      investmentRequired: 'medium',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Sodabi (Bénin/Togo), Arrack de palme (Sri Lanka/Inde), Lambanog (Philippines), Akpeteshie (Ghana)',
      worldCountries: ['Bénin', 'Togo', 'Sri Lanka', 'Inde (Kerala)', 'Philippines', 'Ghana'],
      alcoholYieldNote: '6 à 8 L de vin de palme fermenté → ~1 L d’eau-de-vie à 42–45 % vol.',
      regulatoryNote: 'Exploiter en priorité les palmiers en phase d’abattage/renouvellement pour préserver la production d’huile. ' + STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'huile_rouge', name: 'Huile de palme rouge', description: 'Huile alimentaire', revenuePerKg: 800, investmentRequired: 'high', icon: '🛢️', category: 'food' },
    { id: 'huile_palmiste', name: 'Huile de palmiste', description: 'Extraction cosmétique et alimentaire des amandes', revenuePerKg: 1500, investmentRequired: 'medium', icon: '💧', category: 'cosmetic' },
    { id: 'savon_palme', name: 'Savon artisanal noir', description: 'Saponification locale', revenuePerKg: 2500, investmentRequired: 'low', icon: '🧼', category: 'cosmetic' },
  ],
  cacao: [
    {
      id: 'eau_de_vie_mucilage_cacao',
      name: 'Eau-de-vie de pulpe (mucilage) de cacao',
      description: 'Récupération et distillation du jus sucré (jus de fèves) qui s’écoule à l’écabossage avant fermentation, sans réduire la qualité du cacao marchand !',
      revenuePerKg: 3400,
      investmentRequired: 'medium',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Eau-de-vie de mucilage de cacao (Bahia/Brésil, Équateur, Pérou, Côte d’Ivoire)',
      worldCountries: ['Brésil', 'Équateur', 'Pérou', 'Côte d’Ivoire'],
      alcoholYieldNote: '100 kg de cabosses fraîches libèrent 6–10 L de jus sucré → ~1 L d’eau-de-vie aromatique à 40 % vol.',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'chocolat', name: 'Chocolat artisanal', description: 'Tablette de chocolat bean-to-bar', revenuePerKg: 6000, investmentRequired: 'medium', icon: '🍫', category: 'food' },
    { id: 'beurre_cacao', name: 'Beurre de cacao', description: 'Cosmétique & chocolaterie', revenuePerKg: 4500, investmentRequired: 'medium', icon: '🧴', category: 'cosmetic' },
    { id: 'poudre_cacao', name: 'Poudre de cacao', description: 'Boisson & pâtisserie', revenuePerKg: 3000, investmentRequired: 'medium', icon: '🥤', category: 'food' },
  ],
  cafe: [
    {
      id: 'eau_de_vie_cascara_cafe',
      name: 'Eau-de-vie de cerise de café (Cascara) & Liqueur',
      description: 'Fermentation et distillation de la pulpe sucrée (cascara) issue du dépulpage humide, ou liqueur de grains torréfiés.',
      revenuePerKg: 3200,
      investmentRequired: 'medium',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Cascara Spirit (Colombie, Costa Rica, Suisse) & Liqueur de café (Mexique — Kahlúa, Jamaïque)',
      worldCountries: ['Colombie', 'Costa Rica', 'Mexique', 'Éthiopie', 'Jamaïque'],
      alcoholYieldNote: 'Pulpe fraîche de cerises (40 % du poids récolté) : ~12–15 kg de pulpe → 1 L d’eau-de-vie de cascara',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'cafe_torr', name: 'Café torréfié', description: 'Café moulu / grains de spécialité', revenuePerKg: 4000, investmentRequired: 'medium', icon: '☕', category: 'food' },
    { id: 'infusion_cascara', name: 'Thé de Cascara séchée', description: 'Infusion antioxydante haute valeur export', revenuePerKg: 3500, investmentRequired: 'low', icon: '🍵', category: 'food' },
    { id: 'huile_cafe', name: 'Huile de café', description: 'Cosmétique anti-âge', revenuePerKg: 10000, investmentRequired: 'high', icon: '💧', category: 'cosmetic' },
  ],
  raisin: [
    {
      id: 'eau_de_vie_raisin_brandy',
      name: 'Eau-de-vie de vin / Brandy & Marc (Grappa / Pisco)',
      description: 'Distillation du vin de raisins hors-calibre ou du marc/peaux après pressurage.',
      revenuePerKg: 3000,
      investmentRequired: 'high',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Cognac / Armagnac (France), Pisco (Pérou/Chili), Grappa (Italie), Brandy (Afrique du Sud)',
      worldCountries: ['France', 'Italie', 'Pérou', 'Chili', 'Afrique du Sud', 'Espagne'],
      alcoholYieldNote: '8 à 10 kg de raisins mûrs → ~1 L d’eau-de-vie de vin à 40–45 % vol.',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'raisin_sec', name: 'Raisins secs', description: 'Séchage solaire ou déshydrateur', revenuePerKg: 2500, investmentRequired: 'low', icon: '🍇', category: 'food' },
    { id: 'jus_raisin', name: 'Jus de raisin pasteurisé', description: 'Pur jus sans sucre ajouté', revenuePerKg: 1200, investmentRequired: 'medium', icon: '🥤', category: 'food' },
  ],
  papaye: [
    {
      id: 'eau_de_vie_papaye',
      name: 'Eau-de-vie / Brandy de papaye',
      description: 'Valorisation par fermentation et distillation des papayes trop mûres invendables en frais.',
      revenuePerKg: 1800,
      investmentRequired: 'medium',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Papaya Brandy & Liqueur (Hawaï, Caraïbes, Brésil, Mexique)',
      worldCountries: ['Hawaï (USA)', 'Caraïbes', 'Brésil', 'Mexique'],
      alcoholYieldNote: '15 à 18 kg de papayes très mûres → ~1 L d’eau-de-vie à 40 % vol.',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'jus_papaye', name: 'Jus de papaye', description: 'Jus frais ou smoothie', revenuePerKg: 750, investmentRequired: 'medium', icon: '🥤', category: 'food' },
    { id: 'papaye_sec', name: 'Papaye séchée', description: 'Fruits déshydratés', revenuePerKg: 1100, investmentRequired: 'medium', icon: '🥭', category: 'food' },
    { id: 'papaine', name: 'Papaïne (latex vert)', description: 'Enzyme agroalimentaire & pharmaceutique', revenuePerKg: 4500, investmentRequired: 'high', icon: '🧪', category: 'industrial' },
  ],
  passion_fruit: [
    {
      id: 'eau_de_vie_maracuja',
      name: 'Eau-de-vie & Liqueur de Maracuja (Fruit de la Passion)',
      description: 'Macération ou fermentation + distillation : profil aromatique intense très recherché en spiritueux craft.',
      revenuePerKg: 2800,
      investmentRequired: 'medium',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Liqueur de Maracuja & Poncha (Madère/Portugal, Brésil, Colombie, La Réunion)',
      worldCountries: ['Portugal (Madère)', 'Brésil', 'Colombie', 'La Réunion'],
      alcoholYieldNote: '12 à 15 kg de fruits mûrs → ~1 L d’eau-de-vie ou 3–4 L de liqueur aromatisée',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'concentre_passion', name: 'Concentré / Pulpe surgelée', description: 'Jus concentré pour industrie et hôtellerie', revenuePerKg: 1600, investmentRequired: 'medium', icon: '🥤', category: 'food' },
    { id: 'huile_graines_passion', name: 'Huile de pépins de maracuja', description: 'Huile cosmétique sèche haute valeur', revenuePerKg: 6000, investmentRequired: 'high', icon: '💧', category: 'cosmetic' },
  ],
  fraise: [
    {
      id: 'eau_de_vie_fraise',
      name: 'Eau-de-vie & Crème de fraise (Geist)',
      description: 'Sauve les fraises sur-mûres invendables après 24h en les macérant et distillant (méthode Geist).',
      revenuePerKg: 3500,
      investmentRequired: 'medium',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Eau-de-vie de fraise (Alsace, France) & Erdbeergeist (Allemagne, Suisse)',
      worldCountries: ['France (Alsace)', 'Allemagne', 'Suisse', 'Autriche'],
      alcoholYieldNote: '15 à 20 kg de fraises mûres (ou macération alcool neutre) → ~1 L d’eau-de-vie fine',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'confiture_fraise', name: 'Confiture artisanale de fraise', description: 'Transformation rapide des fruits fragiles', revenuePerKg: 2400, investmentRequired: 'low', icon: '🍯', category: 'food' },
    { id: 'coulis_fraise', name: 'Coulis / Sirop de fraise', description: 'Pour pâtisserie et restauration', revenuePerKg: 2000, investmentRequired: 'low', icon: '🍓', category: 'food' },
  ],
  pitaya: [
    {
      id: 'eau_de_vie_pitaya',
      name: 'Vin & Eau-de-vie de Pitaya (Fruit du Dragon)',
      description: 'Fermentation puis distillation des fruits éclatés ou hors-calibre.',
      revenuePerKg: 2400,
      investmentRequired: 'medium',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Dragon Fruit Wine & Distillate (Vietnam, Taïwan, Mexique)',
      worldCountries: ['Vietnam', 'Taïwan', 'Mexique'],
      alcoholYieldNote: '14 à 18 kg de pitayas mûrs → ~1 L d’eau-de-vie douce',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'pitaya_sec', name: 'Pitaya séché (chips)', description: 'Tranches déshydratées sans sucre', revenuePerKg: 2800, investmentRequired: 'medium', icon: '🐉', category: 'food' },
  ],
  pasteque: [
    {
      id: 'eau_de_vie_pasteque',
      name: 'Eau-de-vie / Brandy de pastèque',
      description: 'Fermentation et distillation du jus des fruits fendus ou surplus en pic de récolte.',
      revenuePerKg: 1300,
      investmentRequired: 'medium',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Watermelon Brandy (Europe de l’Est, USA, Israël)',
      worldCountries: ['États-Unis', 'Europe de l’Est', 'Israël'],
      alcoholYieldNote: '18 à 22 kg de pulpe de pastèque sucrée → ~1 L d’eau-de-vie à 40 % vol.',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'jus_pasteque', name: 'Jus frais / Concentré', description: 'Boisson rafraîchissante pasteurisée', revenuePerKg: 550, investmentRequired: 'medium', icon: '🥤', category: 'food' },
    { id: 'graines_pasteque_huile', name: 'Graines grillées & huile (Kalahari)', description: 'Huile cosmétique et snack protéiné', revenuePerKg: 2200, investmentRequired: 'medium', icon: '💧', category: 'cosmetic' },
  ],
  melon_charentais: [
    {
      id: 'eau_de_vie_melon',
      name: 'Eau-de-vie & Liqueur de melon',
      description: 'Valorisation des melons fendus ou hors-calibre export par distillation ou macération.',
      revenuePerKg: 2100,
      investmentRequired: 'medium',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Liqueur de melon (France — Charentes/Provence, Japon — Midori, Espagne)',
      worldCountries: ['France', 'Japon', 'Espagne'],
      alcoholYieldNote: '15 à 18 kg de melons mûrs → ~1 L d’eau-de-vie aromatique',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'confiture_melon', name: 'Confiture de melon', description: 'Confiture artisanale parfumée', revenuePerKg: 1600, investmentRequired: 'low', icon: '🍯', category: 'food' },
  ],
  orange: [
    {
      id: 'eau_de_vie_orange',
      name: 'Eau-de-vie / Triple Sec d’agrumes',
      description: 'Distillation d’écorces macérées et de jus d’écarts de triage.',
      revenuePerKg: 2200,
      investmentRequired: 'medium',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Triple Sec / Cointreau / Curaçao (France, Caraïbes, Espagne)',
      worldCountries: ['France', 'Caraïbes (Curaçao)', 'Espagne', 'Italie'],
      alcoholYieldNote: 'Macération de zestes + distillation → spiritueux d’agrumes haute marge',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'jus_orange', name: 'Jus d’orange', description: 'Jus frais ou concentré', revenuePerKg: 600, investmentRequired: 'medium', icon: '🥤', category: 'food' },
    { id: 'huile_essentielle', name: 'Huile essentielle', description: 'Extraction des zestes', revenuePerKg: 5000, investmentRequired: 'high', icon: '💧', category: 'cosmetic' },
    { id: 'confit_zeste', name: 'Zestes confits', description: 'Confitures et pâtisserie', revenuePerKg: 2000, investmentRequired: 'low', icon: '🍊', category: 'food' },
  ],
  citron: [
    {
      id: 'limoncello_citron',
      name: 'Eau-de-vie / Limoncello de citron',
      description: 'Macération des zestes ou distillation d’agrumes artisanale.',
      revenuePerKg: 2600,
      investmentRequired: 'low',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Limoncello (Italie) & Eau-de-vie de citron (Corse, Espagne)',
      worldCountries: ['Italie', 'France (Corse)', 'Espagne'],
      alcoholYieldNote: 'Zestes de 8–10 kg de citrons non traités → 3 à 4 L de liqueur premium',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'jus_citron', name: 'Jus de citron', description: 'Jus frais ou concentré', revenuePerKg: 900, investmentRequired: 'medium', icon: '🥤', category: 'food' },
    { id: 'citron_conf', name: 'Citron confit', description: 'Conserve en sel', revenuePerKg: 2500, investmentRequired: 'low', icon: '🍋', category: 'food' },
    { id: 'huile_citron', name: 'Huile essentielle', description: 'Extraction des zestes', revenuePerKg: 6000, investmentRequired: 'high', icon: '💧', category: 'cosmetic' },
  ],

  // === TUBERCULES & RACINES ===
  manioc: [
    {
      id: 'eau_de_vie_manioc_tiquira',
      name: 'Eau-de-vie de manioc (type Tiquira) & Alcool neutre',
      description: 'Saccharification de l’amidon puis distillation en eau-de-vie artisanale (Tiquira) ou alcool éthylique alimentaire/pharmaceutique.',
      revenuePerKg: 1450,
      investmentRequired: 'medium',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Tiquira (Maranhão, Brésil) & Vodka / Alcool neutre de manioc (Thaïlande, Ghana, Côte d’Ivoire)',
      worldCountries: ['Brésil (Maranhão)', 'Thaïlande', 'Ghana', 'Côte d’Ivoire'],
      alcoholYieldNote: '5 à 6 kg de racines fraîches de manioc → ~1 L d’eau-de-vie à 40–45 % vol.',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'farine_manioc', name: 'Farine / Attiéké', description: 'Transformation traditionnelle', revenuePerKg: 400, investmentRequired: 'medium', icon: '🥣', category: 'food' },
    { id: 'amidon_manioc', name: 'Amidon / Tapioca', description: 'Fécule industrielle et alimentaire', revenuePerKg: 600, investmentRequired: 'medium', icon: '🌾', category: 'industrial' },
    { id: 'chips_manioc', name: 'Chips de manioc', description: 'Snack artisanal', revenuePerKg: 800, investmentRequired: 'low', icon: '🥔', category: 'food' },
    { id: 'gari', name: 'Gari premium', description: 'Gari fermenté de qualité', revenuePerKg: 700, investmentRequired: 'medium', icon: '🌾', category: 'food' },
  ],
  patate_douce: [
    {
      id: 'eau_de_vie_patate_shochu',
      name: 'Eau-de-vie de patate douce (type Imo-Shochu)',
      description: 'Fermentation de l’amidon (koji ou enzymes) et distillation douce : un marché mondial de plusieurs milliards au Japon !',
      revenuePerKg: 1950,
      investmentRequired: 'medium',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Imo-Shochu (Kyushu / Kagoshima, Japon) & Sweet Potato Vodka (USA, Royaume-Uni)',
      worldCountries: ['Japon (Kyushu)', 'États-Unis', 'Royaume-Uni', 'Corée du Sud'],
      alcoholYieldNote: '4 à 5 kg de patate douce → ~1 L de Shochu à 25–38 % vol.',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'farine_patate', name: 'Farine de patate douce', description: 'Farine sans gluten riche en bêta-carotène', revenuePerKg: 900, investmentRequired: 'medium', icon: '🌾', category: 'food' },
    { id: 'chips_patate', name: 'Chips de patate', description: 'Snack artisanal', revenuePerKg: 1200, investmentRequired: 'low', icon: '🍠', category: 'food' },
    { id: 'confiture_patate', name: 'Purée / Confiture', description: 'Confiture et alimentation infantile', revenuePerKg: 1000, investmentRequired: 'low', icon: '🍯', category: 'food' },
  ],
  pomme_de_terre: [
    {
      id: 'vodka_pomme_de_terre',
      name: 'Vodka & Aquavit de pomme de terre',
      description: 'Distillation des tubercules hors-calibre ou blessés après saccharification de la fécule.',
      revenuePerKg: 1900,
      investmentRequired: 'high',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Potato Vodka (Pologne — Chopin/Luksusowa, Russie) & Aquavit (Norvège, Danemark)',
      worldCountries: ['Pologne', 'Norvège', 'Danemark', 'Suède', 'Russie'],
      alcoholYieldNote: '7 à 9 kg de pommes de terre → ~1 L de vodka / eau-de-vie à 40 % vol.',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'chips_pdt', name: 'Chips artisanales', description: 'Valorisation locale rapide', revenuePerKg: 1400, investmentRequired: 'low', icon: '🥔', category: 'food' },
    { id: 'fecule_pdt', name: 'Fécule de pomme de terre', description: 'Amidon alimentaire et industriel', revenuePerKg: 900, investmentRequired: 'medium', icon: '🌾', category: 'industrial' },
  ],
  igname: [
    {
      id: 'eau_de_vie_igname',
      name: 'Eau-de-vie d’igname (type Yamaimo Shochu)',
      description: 'Valorisation des tubercules blessés à la récolte (qui ne se conservent pas) via saccharification et distillation.',
      revenuePerKg: 1700,
      investmentRequired: 'medium',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Yamaimo Shochu (Japon) & Distillats d’igname (Asie de l’Est)',
      worldCountries: ['Japon', 'Chine'],
      alcoholYieldNote: '5 à 6 kg d’igname fraîche → ~1 L de distillat à 35–40 % vol.',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'farine_igname', name: 'Farine d’igname / Cossettes', description: 'Séchage et mouture (fufu instantané)', revenuePerKg: 850, investmentRequired: 'medium', icon: '🥣', category: 'food' },
  ],
  taro: [
    {
      id: 'eau_de_vie_taro',
      name: 'Eau-de-vie de taro (type Satoimo Shochu)',
      description: 'Fermentation de l’amidon de taro et distillation douce.',
      revenuePerKg: 1650,
      investmentRequired: 'medium',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Satoimo Shochu (Japon — préfecture de Miyazaki/Ehime)',
      worldCountries: ['Japon', 'Pacifique'],
      alcoholYieldNote: '6 à 7 kg de tubercules de taro → ~1 L de shochu à 25–35 % vol.',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'farine_taro', name: 'Farine de taro', description: 'Farine sans gluten très digeste', revenuePerKg: 600, investmentRequired: 'medium', icon: '🌾', category: 'food' },
    { id: 'taro_sec', name: 'Chips / Taro séché', description: 'Conservation longue durée', revenuePerKg: 800, investmentRequired: 'low', icon: '🍠', category: 'food' },
  ],

  // === CÉRÉALES & GRAINS ===
  sorgho: [
    {
      id: 'eau_de_vie_sorgho_baijiu',
      name: 'Eau-de-vie de sorgho (type Baijiu / Kaoliang)',
      description: 'Fermentation solide ou liquide des grains de sorgho puis distillation : le sorgho est la céréale n°1 des spiritueux mondiaux en valeur !',
      revenuePerKg: 2300,
      investmentRequired: 'medium',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Baijiu (Chine — Moutai, Wuliangye), Kaoliang (Taïwan) & Dolo distillé (Afrique de l’Ouest)',
      worldCountries: ['Chine', 'Taïwan', 'Burkina Faso / Mali (bière dolo)'],
      alcoholYieldNote: '2,5 à 3 kg de sorgho sec → ~1 L d’eau-de-vie à 42–50 % vol.',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'malt_sorgho', name: 'Malt de sorgho (brasserie sans gluten)', description: 'Débouché brasseries locales et boissons maltées', revenuePerKg: 650, investmentRequired: 'medium', icon: '🌾', category: 'food' },
    { id: 'fourrage_sorgho', name: 'Tiges fourragères', description: 'Alimentation bétail', revenuePerKg: 150, investmentRequired: 'low', icon: '🐄', category: 'feed' },
  ],
  mais: [
    {
      id: 'eau_de_vie_mais_whiskey',
      name: 'Eau-de-vie / Whiskey de maïs & Alcool neutre',
      description: 'Fermentation et distillation des grains de maïs (base du Bourbon et des alcools alimentaires neutres).',
      revenuePerKg: 1900,
      investmentRequired: 'high',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Bourbon & Corn Whiskey (États-Unis), Chicha distillée (Pérou), Alcool neutre',
      worldCountries: ['États-Unis', 'Pérou', 'Brésil', 'Mexique'],
      alcoholYieldNote: '2,5 à 3 kg de maïs grain sec → ~1 L de distillat à 42 % vol.',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'farine_mais', name: 'Farine & Semoule de maïs', description: 'Transformation vivrière', revenuePerKg: 350, investmentRequired: 'medium', icon: '🌽', category: 'food' },
    { id: 'popcorn', name: 'Popcorn artisanal', description: 'Maïs éclaté aromatisé', revenuePerKg: 1500, investmentRequired: 'low', icon: '🍿', category: 'food' },
    { id: 'huile_mais', name: 'Huile de germe de maïs', description: 'Extraction d’huile', revenuePerKg: 1500, investmentRequired: 'high', icon: '🛢️', category: 'food' },
  ],
  riz: [
    {
      id: 'eau_de_vie_riz_shochu',
      name: 'Eau-de-vie de brisures de riz (Shochu / Awamori / Soju)',
      description: 'Valorisation à très forte marge des brisures de riz issues du décorticage par fermentation et distillation.',
      revenuePerKg: 2100,
      investmentRequired: 'medium',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Kome-Shochu & Awamori (Japon), Soju traditionnel (Corée), Rượu gạo (Vietnam), Baijiu de riz (Chine)',
      worldCountries: ['Japon', 'Corée du Sud', 'Vietnam', 'Chine', 'Thaïlande'],
      alcoholYieldNote: '2,2 à 2,8 kg de brisures de riz → ~1 L d’eau-de-vie à 35–42 % vol.',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'farine_riz', name: 'Farine de riz', description: 'Farine sans gluten', revenuePerKg: 600, investmentRequired: 'medium', icon: '🌾', category: 'food' },
    { id: 'vin_riz', name: 'Vin de riz (type Saké)', description: 'Boisson fermentée douce', revenuePerKg: 1500, investmentRequired: 'medium', icon: '🍶', category: 'food' },
    { id: 'son_riz', name: 'Son de riz (provenderie)', description: 'Aliment volaille/pisciculture ou huile de son', revenuePerKg: 400, investmentRequired: 'low', icon: '🌾', category: 'feed' },
  ],
  mil: [
    {
      id: 'eau_de_vie_mil_raksi',
      name: 'Eau-de-vie de mil (type Raksi / Baijiu de millet)',
      description: 'Distillation artisanale du mil fermenté — tradition millénaire au Népal, au Tibet et en Chine du Nord.',
      revenuePerKg: 1800,
      investmentRequired: 'medium',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Raksi (Népal, Tibet), Baijiu de millet (Chine) & Tchapalo distillé (Sahel)',
      worldCountries: ['Népal', 'Tibet / Chine', 'Afrique de l’Ouest'],
      alcoholYieldNote: '2,8 à 3,5 kg de mil grain → ~1 L d’eau-de-vie à 40 % vol.',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'farine_mil', name: 'Farine / Couscous de mil (Thiéré)', description: 'Transformation alimentaire haute demande urbaine', revenuePerKg: 750, investmentRequired: 'low', icon: '🌾', category: 'food' },
  ],
  fonio: [
    {
      id: 'spiritueux_fonio',
      name: 'Bière artisanale & Distillat / Whisky de fonio',
      description: 'Valorisation gastronomique sans gluten en micro-brasserie ou micro-distillerie de terroir.',
      revenuePerKg: 2900,
      investmentRequired: 'medium',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Bières & Spiritueux craft au Fonio (Guinée, Sénégal, USA — Brooklyn Brewery / micro-distilleries)',
      worldCountries: ['Sénégal', 'Guinée', 'États-Unis', 'Europe'],
      alcoholYieldNote: '3 kg de fonio blanchi → ~1 L de distillat premium de grain ancien',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'fonio_precuit', name: 'Fonio précuit export', description: 'Conditionnement prêt-à-cuire (5 min) pour diaspora et supermarchés', revenuePerKg: 1800, investmentRequired: 'medium', icon: '🌾', category: 'food' },
  ],
  ble_tropical: [
    {
      id: 'vodka_whisky_ble',
      name: 'Vodka de blé & Whisky de grain (Korn)',
      description: 'Distillation de grain pour vodka premium ou alcool neutre alimentaire.',
      revenuePerKg: 2000,
      investmentRequired: 'high',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Vodka de blé (France, Russie, Pologne) & Korn (Allemagne)',
      worldCountries: ['France', 'Allemagne', 'Pologne', 'Russie'],
      alcoholYieldNote: '2,5 à 3 kg de blé → ~1 L d’eau-de-vie de grain à 40 % vol.',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'son_ble', name: 'Son de blé', description: 'Alimentation animale et boulangerie', revenuePerKg: 350, investmentRequired: 'low', icon: '🌾', category: 'feed' },
  ],

  // === ÉPICES, FLEURS & MIEL (DISTILLATION BOTANIQUE & HYDROMEL) ===
  gingembre: [
    {
      id: 'eau_de_vie_gingembre',
      name: 'Eau-de-vie (Geist) & Liqueur de gingembre',
      description: 'Macération de rhizomes frais suivie d’une distillation botanique : très forte valeur en mixologie et digestifs.',
      revenuePerKg: 3200,
      investmentRequired: 'medium',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Ginger Brandy / Liqueur (Jamaïque, France, Inde, Chine)',
      worldCountries: ['Jamaïque', 'France', 'Inde', 'Chine'],
      alcoholYieldNote: 'Macération de 2–3 kg de gingembre frais pour 10 L d’alcool de base → distillation aromatique',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'jus_gingembre_gnamankoudji', name: 'Jus de gingembre (Gnamankoudji)', description: 'Boisson fraîche locale très demandée', revenuePerKg: 1200, investmentRequired: 'low', icon: '🥤', category: 'food' },
    { id: 'gingembre_poudre', name: 'Poudre & huile essentielle de gingembre', description: 'Export épices et cosmétique', revenuePerKg: 3500, investmentRequired: 'medium', icon: '🫚', category: 'food' },
  ],
  oseille_guinee: [
    {
      id: 'liqueur_eau_de_vie_bissap',
      name: 'Liqueur & Spiritueux au Bissap (Hibiscus / Sorrel)',
      description: 'Infusion / fermentation de calices d’hibiscus et distillation ou liqueur rubis haut de gamme.',
      revenuePerKg: 2600,
      investmentRequired: 'low',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Sorrel Liqueur / Rum (Jamaïque, Trinité-et-Tobago), Licor de Jamaica (Mexique), Bissap arrangé (Sénégal)',
      worldCountries: ['Jamaïque', 'Trinité-et-Tobago', 'Mexique', 'Sénégal', 'Bénin'],
      alcoholYieldNote: '1 kg de calices secs parfume 8 à 12 L de liqueur ou de spiritueux botanique',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'sirop_bissap', name: 'Sirop & Concentré de Bissap', description: 'Boisson sans alcool à forte rotation', revenuePerKg: 1500, investmentRequired: 'low', icon: '🌺', category: 'food' },
    { id: 'huile_graines_hibiscus', name: 'Huile de graines d’hibiscus', description: 'Cosmétique riche en acide linoléique', revenuePerKg: 4500, investmentRequired: 'high', icon: '💧', category: 'cosmetic' },
  ],
  apiculture: [
    {
      id: 'eau_de_vie_miel_hydromel',
      name: 'Eau-de-vie de miel (Distillat d’hydromel / Midus)',
      description: 'Fermentation du miel de 2e récolte et des eaux de lavage d’opercules en hydromel puis distillation en eau-de-vie de miel.',
      revenuePerKg: 4500,
      investmentRequired: 'medium',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Midus (Lituanie), Eau-de-vie de Chouchen (Bretagne/France), Katikala de Tej (Éthiopie), Krupnik (Pologne)',
      worldCountries: ['Éthiopie', 'Lituanie', 'France', 'Pologne'],
      alcoholYieldNote: '2,5 à 3 kg de miel fermenté en hydromel → ~1 L d’eau-de-vie de miel à 42 % vol.',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'cire_abeille', name: 'Cire d’abeille purifiée', description: 'Cosmétique, bougies et gaufrage de cadres', revenuePerKg: 4000, investmentRequired: 'low', icon: '🕯️', category: 'cosmetic' },
    { id: 'propolis_pollen', name: 'Propolis & Pollen', description: 'Compléments alimentaires et apithérapie', revenuePerKg: 12000, investmentRequired: 'medium', icon: '🍯', category: 'cosmetic' },
  ],
  curcuma: [
    {
      id: 'spiritueux_botanique_curcuma',
      name: 'Liqueur & Spiritueux botanique au curcuma',
      description: 'Macération et distillation botanique pour gins craft et liqueurs digestives épicées.',
      revenuePerKg: 3000,
      investmentRequired: 'medium',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Turmeric Craft Gin & Digestifs botaniques (Inde, Europe, Sri Lanka)',
      worldCountries: ['Inde', 'Sri Lanka', 'Europe'],
      alcoholYieldNote: '1 kg de curcuma parfume 10 à 15 L de distillat botanique',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'poudre_curcuma', name: 'Curcuma en poudre bio', description: 'Épice et nutraceutique', revenuePerKg: 2800, investmentRequired: 'low', icon: '🌿', category: 'food' },
  ],
  poivre_noir: [
    {
      id: 'gin_botanique_poivre',
      name: 'Gin / Eau-de-vie botanique au poivre de terroir',
      description: 'Ingrédient botanique signature pour micro-distilleries (type poivre de Penja ou de Kampot).',
      revenuePerKg: 6000,
      investmentRequired: 'medium',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Craft Gins & Eau-de-vie au Poivre (Cambodge — Kampot, Cameroun — Penja, France)',
      worldCountries: ['Cameroun', 'Cambodge', 'France', 'Royaume-Uni'],
      alcoholYieldNote: 'Épice botanique haute valeur : 200–400 g aromatisent 10 L de distillat craft',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'poivre_blanc', name: 'Poivre blanc premium', description: 'Répulpage des baies mûres (marge +40 %)', revenuePerKg: 8500, investmentRequired: 'low', icon: '🌶️', category: 'food' },
  ],
  moringa: [
    {
      id: 'gin_botanique_moringa',
      name: 'Liqueur / Gin botanique au Moringa',
      description: 'Macération botanique de feuilles et graines pour spiritueux artisanaux africains d’export.',
      revenuePerKg: 3500,
      investmentRequired: 'medium',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Moringa Botanical Gin & Liqueurs (Afrique du Sud, Europe)',
      worldCountries: ['Afrique du Sud', 'Europe'],
      alcoholYieldNote: 'Ingrédient botanique : 500 g de feuilles sèches aromatisent 10 L de spiritueux',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'poudre_moringa', name: 'Poudre de feuilles séchées', description: 'Super-aliment export et nutrition', revenuePerKg: 4500, investmentRequired: 'low', icon: '🌿', category: 'food' },
    { id: 'huile_moringa', name: 'Huile de Ben (graines de moringa)', description: 'Huile cosmétique haut de gamme', revenuePerKg: 12000, investmentRequired: 'high', icon: '💧', category: 'cosmetic' },
  ],

  // === LÉGUMES ===
  tomate: [
    { id: 'concentre_tomate', name: 'Concentré de tomate', description: 'Purée et concentré pasteurisé', revenuePerKg: 500, investmentRequired: 'medium', icon: '🥫', category: 'food' },
    { id: 'tomate_sec', name: 'Tomates séchées', description: 'Séchage solaire pour conservation', revenuePerKg: 1500, investmentRequired: 'low', icon: '🍅', category: 'food' },
    { id: 'sauce_tomate', name: 'Sauce tomate', description: 'Sauce artisanale en bocal', revenuePerKg: 800, investmentRequired: 'low', icon: '🍝', category: 'food' },
    { id: 'graines_tomate', name: 'Graines (huile)', description: 'Extraction d’huile de graines', revenuePerKg: 3000, investmentRequired: 'high', icon: '🛢️', category: 'cosmetic' },
  ],
  gombo: [
    { id: 'gombo_sec', name: 'Gombo séché', description: 'Déshydratation pour conservation', revenuePerKg: 1200, investmentRequired: 'low', icon: '🌿', category: 'food' },
    { id: 'poudre_gombo', name: 'Poudre de gombo', description: 'Farine de gombo prête à l’emploi', revenuePerKg: 2000, investmentRequired: 'medium', icon: '🥣', category: 'food' },
    { id: 'graines_gombo', name: 'Graines torréfiées', description: 'Succédané de café sans caféine', revenuePerKg: 2500, investmentRequired: 'low', icon: '☕', category: 'food' },
  ],
  aubergine: [
    { id: 'caviar_aubergine', name: 'Caviar d’aubergine', description: 'Purée et conserve', revenuePerKg: 1800, investmentRequired: 'low', icon: '🍆', category: 'food' },
    { id: 'aubergine_sec', name: 'Aubergine séchée', description: 'Séchage traditionnel', revenuePerKg: 1500, investmentRequired: 'low', icon: '🌿', category: 'food' },
  ],
  oignon: [
    { id: 'oignon_sec', name: 'Oignon séché / frit', description: 'Flocons, poudre ou oignons frits', revenuePerKg: 2500, investmentRequired: 'medium', icon: '🧅', category: 'food' },
    { id: 'confit_oignon', name: 'Confit d’oignon', description: 'Confit sucré-salé en bocal', revenuePerKg: 2000, investmentRequired: 'low', icon: '🧅', category: 'food' },
  ],
  ail: [
    { id: 'ail_poudre', name: 'Poudre & semoule d’ail', description: 'Déshydratation et broyage', revenuePerKg: 3500, investmentRequired: 'medium', icon: '🧄', category: 'food' },
    { id: 'ail_noir', name: 'Ail noir fermenté', description: 'Gastronomie haute valeur', revenuePerKg: 8000, investmentRequired: 'medium', icon: '🖤', category: 'food' },
  ],
  piment: [
    { id: 'piment_sec', name: 'Piment séché / poudre', description: 'Poudre ou flocons', revenuePerKg: 3000, investmentRequired: 'low', icon: '🌶️', category: 'food' },
    { id: 'sauce_piment', name: 'Sauce pimentée (Shito / Purée)', description: 'Sauce artisanale en bocal', revenuePerKg: 2000, investmentRequired: 'low', icon: '🌶️', category: 'food' },
    { id: 'huile_piment', name: 'Huile pimentée', description: 'Infusion d’huile', revenuePerKg: 4000, investmentRequired: 'medium', icon: '🛢️', category: 'food' },
  ],
  carotte: [
    { id: 'jus_carotte', name: 'Jus de carotte', description: 'Jus vitaminé', revenuePerKg: 700, investmentRequired: 'medium', icon: '🥤', category: 'food' },
    { id: 'carotte_sec', name: 'Carotte séchée', description: 'Séchage pour conservation', revenuePerKg: 1000, investmentRequired: 'low', icon: '🥕', category: 'food' },
  ],

  // === LÉGUMINEUSES & OLÉAGINEUX ===
  arachide: [
    { id: 'huile_arachide', name: 'Huile d’arachide', description: 'Huile alimentaire', revenuePerKg: 1200, investmentRequired: 'high', icon: '🛢️', category: 'food' },
    { id: 'beurre_arachide', name: 'Pâte / Beurre d’arachide', description: 'Pâte artisanale (Dakéré / Mafé)', revenuePerKg: 2000, investmentRequired: 'medium', icon: '🥜', category: 'food' },
    { id: 'torrefie_arachide', name: 'Arachides torréfiées', description: 'Snack salé / caramélisé', revenuePerKg: 1500, investmentRequired: 'low', icon: '🥜', category: 'food' },
    { id: 'tourteau_arachide', name: 'Tourteau & Kuli-kuli', description: 'Snack protéiné et provenderie', revenuePerKg: 1400, investmentRequired: 'low', icon: '🌾', category: 'feed' },
  ],
  niebe: [
    { id: 'farine_niebe', name: 'Farine de niébé', description: 'Farine riche en protéines (prête pour Ata/Akara)', revenuePerKg: 700, investmentRequired: 'medium', icon: '🌾', category: 'food' },
    { id: 'fanes_niebe', name: 'Fanes séchées (fourrage premium)', description: 'Foin protéiné très recherché pour ruminants', revenuePerKg: 350, investmentRequired: 'low', icon: '🐄', category: 'feed' },
    { id: 'akara', name: 'Akara / Beignets prêts à frire', description: 'Pâte conditionnée', revenuePerKg: 1200, investmentRequired: 'low', icon: '🍘', category: 'food' },
  ],
  soja: [
    { id: 'lait_soja', name: 'Lait de soja', description: 'Boisson végétale', revenuePerKg: 800, investmentRequired: 'medium', icon: '🥛', category: 'food' },
    { id: 'tofu', name: 'Tofu / Fromage de soja (Amon soja)', description: 'Protéine végétale très populaire au Bénin/Togo', revenuePerKg: 1200, investmentRequired: 'medium', icon: '🧀', category: 'food' },
    { id: 'huile_soja', name: 'Huile & tourteau de soja', description: 'Huile + tourteau protéiné pour volailles/poissons', revenuePerKg: 1100, investmentRequired: 'high', icon: '🛢️', category: 'feed' },
    { id: 'farine_soja', name: 'Farine de soja torréfiée', description: 'Nutrition infantile enrichie', revenuePerKg: 950, investmentRequired: 'medium', icon: '🌾', category: 'food' },
  ],
  karite: [
    { id: 'beurre_karite', name: 'Beurre de karité', description: 'Cosmétique et alimentaire', revenuePerKg: 3000, investmentRequired: 'medium', icon: '🧴', category: 'cosmetic' },
    { id: 'huile_karite', name: 'Huile de karité', description: 'Huile cosmétique', revenuePerKg: 4500, investmentRequired: 'high', icon: '💧', category: 'cosmetic' },
    { id: 'savon_karite', name: 'Savon au karité', description: 'Savon dermatologique', revenuePerKg: 5000, investmentRequired: 'low', icon: '🧼', category: 'cosmetic' },
  ],
  coco: [
    {
      id: 'arrack_lambanog_coco',
      name: 'Eau-de-vie de fleur de cocotier (Arrack / Lambanog)',
      description: 'Distillation de la sève fermentée des inflorescences de cocotier.',
      revenuePerKg: 2400,
      investmentRequired: 'medium',
      icon: '🥃',
      category: 'distillation',
      worldReference: 'Ceylon Arrack (Sri Lanka), Lambanog (Philippines), Coconut Feni (Goa, Inde)',
      worldCountries: ['Sri Lanka', 'Philippines', 'Inde (Goa)'],
      alcoholYieldNote: '6 à 7 L de sève (toddy) → ~1 L d’Arrack / Lambanog à 40 % vol.',
      regulatoryNote: STANDARD_DISTILLATION_REGULATORY_NOTE,
    },
    { id: 'huile_coco', name: 'Huile de coco vierge', description: 'Huile alimentaire/cosmétique', revenuePerKg: 2500, investmentRequired: 'medium', icon: '🛢️', category: 'cosmetic' },
    { id: 'lait_coco', name: 'Lait de coco', description: 'Lait végétal', revenuePerKg: 1500, investmentRequired: 'medium', icon: '🥛', category: 'food' },
    { id: 'coprah', name: 'Coprah séché', description: 'Noix séchée pour extraction', revenuePerKg: 800, investmentRequired: 'low', icon: '🥥', category: 'industrial' },
  ],
  avocat: [
    { id: 'huile_avocat', name: 'Huile d’avocat vierge (écarts de triage)', description: 'Extraction à froid cosmétique et culinaire', revenuePerKg: 5500, investmentRequired: 'high', icon: '🥑', category: 'cosmetic' },
    { id: 'guacamole_pulpe', name: 'Pulpe d’avocat surgelée', description: 'Restauration et export', revenuePerKg: 2200, investmentRequired: 'medium', icon: '🥣', category: 'food' },
  ],
  macadamia: [
    { id: 'huile_macadamia', name: 'Huile de macadamia', description: 'Cosmétique & gastronomie sur brisures de noix', revenuePerKg: 7500, investmentRequired: 'high', icon: '💧', category: 'cosmetic' },
    { id: 'coques_macadamia', name: 'Charbon / paillis de coques', description: 'Biomasse à très fort pouvoir calorifique', revenuePerKg: 350, investmentRequired: 'low', icon: '🔥', category: 'energy' },
  ],
  sesame: [
    { id: 'huile_sesame', name: 'Huile de sésame', description: 'Huile alimentaire et cosmétique', revenuePerKg: 3000, investmentRequired: 'medium', icon: '🛢️', category: 'food' },
    { id: 'tahini_sesame', name: 'Pâte de sésame (Tahini)', description: 'Transformation gourmande export', revenuePerKg: 3500, investmentRequired: 'medium', icon: '🥣', category: 'food' },
  ],
  coton: [
    { id: 'huile_graine_coton', name: 'Huile raffinée de graines de coton', description: 'Extraction industrielle', revenuePerKg: 1200, investmentRequired: 'high', icon: '🛢️', category: 'food' },
    { id: 'tourteau_coton', name: 'Tourteau de coton', description: 'Alimentation bétail ruminants', revenuePerKg: 350, investmentRequired: 'medium', icon: '🐄', category: 'feed' },
  ],
  coco_yam: [
    { id: 'farine_coco_yam', name: 'Farine de cocoyam', description: 'Farine traditionnelle', revenuePerKg: 500, investmentRequired: 'medium', icon: '🌾', category: 'food' },
    { id: 'cocoyam_sec', name: 'Cocoyam séché', description: 'Conservation', revenuePerKg: 700, investmentRequired: 'low', icon: '🍠', category: 'food' },
  ],
  piment_guinee: [
    { id: 'piment_guinee_sec', name: 'Piment séché', description: 'Poudre de piment', revenuePerKg: 3500, investmentRequired: 'low', icon: '🌶️', category: 'food' },
    { id: 'huile_piment_guinee', name: 'Huile pimentée', description: 'Infusion', revenuePerKg: 5000, investmentRequired: 'medium', icon: '🛢️', category: 'food' },
  ],
};

// Valeur par défaut si la culture n'est pas dans la base
const defaultCoproducts: CoproductOption[] = [
  { id: 'compost', name: 'Compost', description: 'Recyclage des déchets en engrais organique', revenuePerKg: 200, investmentRequired: 'low', icon: '🌱', category: 'energy' },
  { id: 'biogaz', name: 'Biogaz', description: 'Production de gaz à partir des résidus', revenuePerKg: 150, investmentRequired: 'high', icon: '⛽', category: 'energy' },
  { id: 'farine_fourrage', name: 'Farine de fourrage', description: 'Alimentation animale', revenuePerKg: 300, investmentRequired: 'low', icon: '🌾', category: 'feed' },
];

export function resolveCoproductCropKey(cropId: string): string {
  if (coproductsDatabase[cropId]) return cropId;
  return CROP_ID_ALIASES[cropId] || cropId;
}

export const coproductsService = {
  // Récupérer les coproduits pour une culture (avec résolution automatique d'alias crops.ts)
  getCoproductsForCrop(cropId: string): CoproductOption[] {
    const key = resolveCoproductCropKey(cropId);
    return coproductsDatabase[key] || defaultCoproducts;
  },

  // Récupérer spécifiquement les options de distillation / eau-de-vie pour une culture
  getDistillationOptionsForCrop(cropId: string): CoproductOption[] {
    return this.getCoproductsForCrop(cropId).filter((opt) => opt.category === 'distillation');
  },

  // Liste complète des valorisations mondiales en eau-de-vie recensées dans l'app
  getAllWorldDistillationBenchmarks(): Array<{ dbKey: string; option: CoproductOption }> {
    const list: Array<{ dbKey: string; option: CoproductOption }> = [];
    Object.entries(coproductsDatabase).forEach(([dbKey, opts]) => {
      opts
        .filter((o) => o.category === 'distillation')
        .forEach((option) => list.push({ dbKey, option }));
    });
    return list;
  },

  // Calculer le revenu potentiel des coproduits
  calculateCoproductRevenue(cropId: string, yieldKg: number, selectedCoproductIds: string[]): {
    totalRevenue: number;
    details: { option: CoproductOption; revenue: number; wasteUsed: number }[];
    totalWasteValorized: number;
  } {
    const coproducts = this.getCoproductsForCrop(cropId);
    const selectedCoproducts = coproducts.filter((c) => selectedCoproductIds.includes(c.id));

    if (selectedCoproducts.length === 0 || yieldKg <= 0) {
      return { totalRevenue: 0, details: [], totalWasteValorized: 0 };
    }

    // Estimation: 30% du rendement est des déchets / coproduits valorisables (ou jusqu'à 90% de pomme pour anacarde)
    const key = resolveCoproductCropKey(cropId);
    const wasteRatio = key === 'anacarde' ? 0.65 : 0.3;
    const wasteAvailable = yieldKg * wasteRatio;

    let totalRevenue = 0;
    const details: { option: CoproductOption; revenue: number; wasteUsed: number }[] = [];

    const wastePerOption = wasteAvailable / selectedCoproducts.length;

    for (const option of selectedCoproducts) {
      const actualWasteUsed = Math.min(wastePerOption, wasteAvailable);
      // Pour la distillation, le revenuePerKg représente la valeur nette ramenée au kg de matière première valorisée
      // (ex. 10 kg pommes de cajou -> 1 L Feni vendu 15 000–22 000 FCFA => ~1 500–2 200 FCFA/kg de pomme brute)
      const netFactor = option.category === 'distillation' ? 0.55 : 1;
      const revenue = actualWasteUsed * option.revenuePerKg * netFactor;

      totalRevenue += revenue;
      details.push({
        option,
        revenue,
        wasteUsed: actualWasteUsed,
      });
    }

    return {
      totalRevenue,
      details,
      totalWasteValorized: wasteAvailable,
    };
  },

  // Obtenir les statistiques globales
  getCoproductStats(cropId: string): {
    totalOptions: number;
    lowInvestment: number;
    mediumInvestment: number;
    highInvestment: number;
    maxPotentialRevenue: number;
    hasDistillationOption: boolean;
  } {
    const coproducts = this.getCoproductsForCrop(cropId);

    return {
      totalOptions: coproducts.length,
      lowInvestment: coproducts.filter((c) => c.investmentRequired === 'low').length,
      mediumInvestment: coproducts.filter((c) => c.investmentRequired === 'medium').length,
      highInvestment: coproducts.filter((c) => c.investmentRequired === 'high').length,
      maxPotentialRevenue: Math.max(...coproducts.map((c) => c.revenuePerKg), 0),
      hasDistillationOption: coproducts.some((c) => c.category === 'distillation'),
    };
  },
};

export default coproductsService;
