// Service de valorisation des coproduits agricoles

export interface CoproductOption {
  id: string;
  name: string;
  description: string;
  revenuePerKg: number;
  investmentRequired: 'low' | 'medium' | 'high';
  icon: string;
}

export interface CropCoproducts {
  cropId: string;
  coproducts: CoproductOption[];
}

// Base de données des coproduits par culture
export const coproductsDatabase: Record<string, CoproductOption[]> = {
  // Fruits
  'mangue': [
    { id: 'jus_mangue', name: 'Jus de mangue', description: 'Transformation en jus frais ou concentré', revenuePerKg: 800, investmentRequired: 'medium', icon: '🥤' },
    { id: 'seche_mangue', name: 'Mangue séchée', description: 'Déshydratation pour export', revenuePerKg: 1200, investmentRequired: 'medium', icon: '🥭' },
    { id: 'confiture_mangue', name: 'Confiture', description: 'Transformation en confiture artisanale', revenuePerKg: 1500, investmentRequired: 'low', icon: '🍯' },
    { id: 'compost_peau', name: 'Compost (peaux)', description: 'Valorisation des déchets en engrais', revenuePerKg: 100, investmentRequired: 'low', icon: '🌱' }
  ],
  'ananas': [
    { id: 'jus_ananas', name: 'Jus d\'ananas', description: 'Transformation en jus frais', revenuePerKg: 700, investmentRequired: 'medium', icon: '🥤' },
    { id: 'ananas_sec', name: 'Ananas séché', description: 'Tranches déshydratées', revenuePerKg: 1000, investmentRequired: 'medium', icon: '🍍' },
    { id: 'vinaigre_ananas', name: 'Vinaigre d\'ananas', description: 'Fermentation en vinaigre', revenuePerKg: 1200, investmentRequired: 'medium', icon: '🍶' }
  ],
  'orange': [
    { id: 'jus_orange', name: 'Jus d\'orange', description: 'Jus frais ou concentré', revenuePerKg: 600, investmentRequired: 'medium', icon: '🥤' },
    { id: 'huile_essentielle', name: 'Huile essentielle', description: 'Extraction des zestes', revenuePerKg: 5000, investmentRequired: 'high', icon: '💧' },
    { id: 'confit_zeste', name: 'Zestes confits', description: 'Confitures et pâtisserie', revenuePerKg: 2000, investmentRequired: 'low', icon: '🍊' }
  ],
  'citron': [
    { id: 'jus_citron', name: 'Jus de citron', description: 'Jus frais ou concentré', revenuePerKg: 900, investmentRequired: 'medium', icon: '🥤' },
    { id: 'citron_conf', name: 'Citron confit', description: 'Conserve en sel', revenuePerKg: 2500, investmentRequired: 'low', icon: '🍋' },
    { id: 'huile_citron', name: 'Huile essentielle', description: 'Extraction des zestes', revenuePerKg: 6000, investmentRequired: 'high', icon: '💧' }
  ],
  'papaye': [
    { id: 'jus_papaye', name: 'Jus de papaye', description: 'Jus frais ou smoothie', revenuePerKg: 750, investmentRequired: 'medium', icon: '🥤' },
    { id: 'papaye_sec', name: 'Papaye séchée', description: 'Fruits déshydratés', revenuePerKg: 1100, investmentRequired: 'medium', icon: '🥭' },
    { id: 'confiture_papaye', name: 'Confiture', description: 'Confiture artisanale', revenuePerKg: 1400, investmentRequired: 'low', icon: '🍯' }
  ],
  
  // Légumes
  'tomate': [
    { id: 'concentre_tomate', name: 'Concentré de tomate', description: 'Purée et concentré', revenuePerKg: 500, investmentRequired: 'medium', icon: '🥫' },
    { id: 'tomate_sec', name: 'Tomates séchées', description: 'Séchage au soleil', revenuePerKg: 1500, investmentRequired: 'low', icon: '🍅' },
    { id: 'sauce_tomate', name: 'Sauce tomate', description: 'Sauce bolognaise artisanale', revenuePerKg: 800, investmentRequired: 'low', icon: '🍝' },
    { id: 'graines_tomate', name: 'Graines (huile)', description: 'Extraction d\'huile de graines', revenuePerKg: 3000, investmentRequired: 'high', icon: '🛢️' }
  ],
  'gombo': [
    { id: 'gombo_sec', name: 'Gombo séché', description: 'Déshydratation pour conservation', revenuePerKg: 1200, investmentRequired: 'low', icon: '🌿' },
    { id: 'poudre_gombo', name: 'Poudre de gombo', description: 'Farine de gombo', revenuePerKg: 2000, investmentRequired: 'medium', icon: '🥣' },
    { id: 'graines_gombo', name: 'Graines torréfiées', description: 'Snack ou café de graines', revenuePerKg: 2500, investmentRequired: 'low', icon: '☕' }
  ],
  'aubergine': [
    { id: 'caviar_aubergine', name: 'Caviar d\'aubergine', description: 'Purée et conserve', revenuePerKg: 1800, investmentRequired: 'low', icon: '🍆' },
    { id: 'aubergine_sec', name: 'Aubergine séchée', description: 'Séchage traditionnel', revenuePerKg: 1500, investmentRequired: 'low', icon: '🌿' }
  ],
  'oignon': [
    { id: 'oignon_sec', name: 'Oignon séché', description: 'Flocons ou poudre', revenuePerKg: 2500, investmentRequired: 'medium', icon: '🧅' },
    { id: 'confit_oignon', name: 'Confit d\'oignon', description: 'Confit sucré-salé', revenuePerKg: 2000, investmentRequired: 'low', icon: '🧅' }
  ],
  'piment': [
    { id: 'piment_sec', name: 'Piment séché', description: 'Poudre ou flocons', revenuePerKg: 3000, investmentRequired: 'low', icon: '🌶️' },
    { id: 'sauce_piment', name: 'Sauce pimentée', description: 'Sauce artisanale', revenuePerKg: 2000, investmentRequired: 'low', icon: '🌶️' },
    { id: 'huile_piment', name: 'Huile pimentée', description: 'Infusion d\'huile', revenuePerKg: 4000, investmentRequired: 'medium', icon: '🛢️' }
  ],
  
  // Tubercules et racines
  'manioc': [
    { id: 'farine_manioc', name: 'Farine/Attiéké', description: 'Transformation traditionnelle', revenuePerKg: 400, investmentRequired: 'medium', icon: '🥣' },
    { id: 'amidon_manioc', name: 'Amidon', description: 'Fécule de manioc', revenuePerKg: 600, investmentRequired: 'medium', icon: '🌾' },
    { id: 'chips_manioc', name: 'Chips de manioc', description: 'Snack artisanal', revenuePerKg: 800, investmentRequired: 'low', icon: '🥔' },
    { id: 'gari', name: 'Gari premium', description: 'Gari fermenté de qualité', revenuePerKg: 700, investmentRequired: 'medium', icon: '🌾' }
  ],
  'patate_douce': [
    { id: 'farine_patate', name: 'Farine de patate', description: 'Farine sans gluten', revenuePerKg: 900, investmentRequired: 'medium', icon: '🌾' },
    { id: 'chips_patate', name: 'Chips de patate', description: 'Snack artisanal', revenuePerKg: 1200, investmentRequired: 'low', icon: '🍠' },
    { id: 'confiture_patate', name: 'Confiture', description: 'Confiture de patate', revenuePerKg: 1000, investmentRequired: 'low', icon: '🍯' }
  ],
  'carotte': [
    { id: 'jus_carotte', name: 'Jus de carotte', description: 'Jus vitaminé', revenuePerKg: 700, investmentRequired: 'medium', icon: '🥤' },
    { id: 'carotte_sec', name: 'Carotte séchée', description: 'Séchage pour conservation', revenuePerKg: 1000, investmentRequired: 'low', icon: '🥕' },
    { id: 'confit_carotte', name: 'Carotte confite', description: 'Carotte sucrée', revenuePerKg: 1500, investmentRequired: 'low', icon: '🥕' }
  ],
  
  // Céréales et légumineuses
  'mais': [
    { id: 'farine_mais', name: 'Farine de maïs', description: 'Semoule et farine', revenuePerKg: 300, investmentRequired: 'medium', icon: '🌽' },
    { id: 'popcorn', name: 'Popcorn artisanal', description: 'Maïs éclaté aromatisé', revenuePerKg: 1500, investmentRequired: 'low', icon: '🍿' },
    { id: 'huile_mais', name: 'Huile de maïs', description: 'Extraction d\'huile', revenuePerKg: 1500, investmentRequired: 'high', icon: '🛢️' },
    { id: 'sirop_mais', name: 'Sirop de maïs', description: 'Sirop glucose', revenuePerKg: 800, investmentRequired: 'high', icon: '🍯' }
  ],
  'arachide': [
    { id: 'huile_arachide', name: 'Huile d\'arachide', description: 'Huile alimentaire', revenuePerKg: 1200, investmentRequired: 'high', icon: '🛢️' },
    { id: 'beurre_arachide', name: 'Beurre d\'arachide', description: 'Pâte artisanale', revenuePerKg: 2000, investmentRequired: 'medium', icon: '🥜' },
    { id: 'torrefie_arachide', name: 'Arachides torréfiées', description: 'Snack salé', revenuePerKg: 1500, investmentRequired: 'low', icon: '🥜' },
    { id: 'farine_arachide', name: 'Farine d\'arachide', description: 'Farine protéinée', revenuePerKg: 1800, investmentRequired: 'medium', icon: '🌾' }
  ],
  'niebe': [
    { id: 'farine_niebe', name: 'Farine de niébé', description: 'Farine riche en protéines', revenuePerKg: 700, investmentRequired: 'medium', icon: '🌾' },
    { id: 'lait_niebe', name: 'Lait de niébé', description: 'Boisson végétale', revenuePerKg: 1000, investmentRequired: 'medium', icon: '🥛' },
    { id: 'akara', name: 'Akara/Beignets', description: 'Friture de pâte de niébé', revenuePerKg: 1200, investmentRequired: 'low', icon: '🍘' }
  ],
  'soja': [
    { id: 'lait_soja', name: 'Lait de soja', description: 'Boisson végétale', revenuePerKg: 800, investmentRequired: 'medium', icon: '🥛' },
    { id: 'tofu', name: 'Tofu/Fromage soja', description: 'Fromage végétal', revenuePerKg: 1200, investmentRequired: 'medium', icon: '🧀' },
    { id: 'huile_soja', name: 'Huile de soja', description: 'Huile alimentaire', revenuePerKg: 1000, investmentRequired: 'high', icon: '🛢️' },
    { id: 'farine_soja', name: 'Farine de soja', description: 'Farine protéinée', revenuePerKg: 900, investmentRequired: 'medium', icon: '🌾' }
  ],
  
  // Oléagineux
  'palme': [
    { id: 'huile_rouge', name: 'Huile de palme rouge', description: 'Huile alimentaire', revenuePerKg: 800, investmentRequired: 'high', icon: '🛢️' },
    { id: 'savon_palme', name: 'Savon artisanal', description: 'Savon noir', revenuePerKg: 2500, investmentRequired: 'low', icon: '🧼' },
    { id: 'noix_palme', name: 'Noix de palme séchées', description: 'Vente des noix', revenuePerKg: 400, investmentRequired: 'low', icon: '🥥' }
  ],
  'karite': [
    { id: 'beurre_karite', name: 'Beurre de karité', description: 'Cosmétique et alimentaire', revenuePerKg: 3000, investmentRequired: 'medium', icon: '🧴' },
    { id: 'huile_karite', name: 'Huile de karité', description: 'Huile cosmétique', revenuePerKg: 4500, investmentRequired: 'high', icon: '💧' },
    { id: 'savon_karite', name: 'Savon au karité', description: 'Savon dermatologique', revenuePerKg: 5000, investmentRequired: 'low', icon: '🧼' }
  ],
  'coco': [
    { id: 'huile_coco', name: 'Huile de coco', description: 'Huile alimentaire/cosmétique', revenuePerKg: 2500, investmentRequired: 'medium', icon: '🛢️' },
    { id: 'lait_coco', name: 'Lait de coco', description: 'Lait végétal', revenuePerKg: 1500, investmentRequired: 'medium', icon: '🥛' },
    { id: 'coprah', name: 'Coprah séché', description: 'Noix séchée pour extraction', revenuePerKg: 800, investmentRequired: 'low', icon: '🥥' }
  ],
  
  // Spéciales
  'riz': [
    { id: 'farine_riz', name: 'Farine de riz', description: 'Farine sans gluten', revenuePerKg: 600, investmentRequired: 'medium', icon: '🌾' },
    { id: 'vin_riz', name: 'Vin de riz', description: 'Boisson fermentée', revenuePerKg: 1500, investmentRequired: 'medium', icon: '🍶' },
    { id: 'riz_souffle', name: 'Riz soufflé', description: 'Snack', revenuePerKg: 1200, investmentRequired: 'low', icon: '🍿' },
    { id: 'son_riz', name: 'Son de riz', description: 'Farine pour boulangerie', revenuePerKg: 400, investmentRequired: 'medium', icon: '🌾' }
  ],
  'cafe': [
    { id: 'cafe_torr', name: 'Café torréfié', description: 'Café moulu premium', revenuePerKg: 4000, investmentRequired: 'medium', icon: '☕' },
    { id: 'cafe_solub', name: 'Café soluble', description: 'Café instantané', revenuePerKg: 8000, investmentRequired: 'high', icon: '☕' },
    { id: 'cafe_decaf', name: 'Café décaféiné', description: 'Café sans caféine', revenuePerKg: 6000, investmentRequired: 'high', icon: '☕' },
    { id: 'huile_cafe', name: 'Huile de café', description: 'Cosmétique', revenuePerKg: 10000, investmentRequired: 'high', icon: '💧' }
  ],
  'cacao': [
    { id: 'chocolat', name: 'Chocolat artisanal', description: 'Tablette de chocolat', revenuePerKg: 6000, investmentRequired: 'medium', icon: '🍫' },
    { id: 'beurre_cacao', name: 'Beurre de cacao', description: 'Cosmétique', revenuePerKg: 4500, investmentRequired: 'medium', icon: '🧴' },
    { id: 'poudre_cacao', name: 'Poudre de cacao', description: 'Boisson', revenuePerKg: 3000, investmentRequired: 'medium', icon: '🥤' },
    { id: 'cosmetique_cacao', name: 'Crème cacao', description: 'Produits cosmétiques', revenuePerKg: 8000, investmentRequired: 'medium', icon: '💄' }
  ],
  'banane': [
    { id: 'chips_banane', name: 'Chips de banane', description: 'Snack sucré/salé', revenuePerKg: 800, investmentRequired: 'low', icon: '🍌' },
    { id: 'banane_sec', name: 'Banane séchée', description: 'Fruit déshydraté', revenuePerKg: 1000, investmentRequired: 'medium', icon: '🍌' },
    { id: 'farine_banane', name: 'Farine de banane', description: 'Farine de plantain', revenuePerKg: 600, investmentRequired: 'medium', icon: '🌾' },
    { id: 'biere_banane', name: 'Bière de banane', description: 'Boisson fermentée', revenuePerKg: 1200, investmentRequired: 'medium', icon: '🍺' }
  ],
  'coco_yam': [
    { id: 'farine_coco_yam', name: 'Farine de cocoly', description: 'Farine traditionnelle', revenuePerKg: 500, investmentRequired: 'medium', icon: '🌾' },
    { id: 'cocoyam_sec', name: 'Cocoyam séché', description: 'Conservation', revenuePerKg: 700, investmentRequired: 'low', icon: '🍠' }
  ],
  'taro': [
    { id: 'farine_taro', name: 'Farine de taro', description: 'Farine sans gluten', revenuePerKg: 600, investmentRequired: 'medium', icon: '🌾' },
    { id: 'taro_sec', name: 'Taro séché', description: 'Conservation', revenuePerKg: 800, investmentRequired: 'low', icon: '🍠' }
  ],
  'piment_guinee': [
    { id: 'piment_guinee_sec', name: 'Piment séché', description: 'Poudre de piment', revenuePerKg: 3500, investmentRequired: 'low', icon: '🌶️' },
    { id: 'huile_piment_guinee', name: 'Huile pimentée', description: 'Infusion', revenuePerKg: 5000, investmentRequired: 'medium', icon: '🛢️' }
  ]
};

// Valeur par défaut si la culture n'est pas dans la base
const defaultCoproducts: CoproductOption[] = [
  { id: 'compost', name: 'Compost', description: 'Recyclage des déchets en engrais organique', revenuePerKg: 200, investmentRequired: 'low', icon: '🌱' },
  { id: 'biogaz', name: 'Biogaz', description: 'Production de gaz à partir des résidus', revenuePerKg: 150, investmentRequired: 'high', icon: '⛽' },
  { id: 'farine_fourrage', name: 'Farine de fourrage', description: 'Alimentation animale', revenuePerKg: 300, investmentRequired: 'low', icon: '🌾' }
];

export const coproductsService = {
  // Récupérer les coproduits pour une culture
  getCoproductsForCrop(cropId: string): CoproductOption[] {
    return coproductsDatabase[cropId] || defaultCoproducts;
  },

  // Calculer le revenu potentiel des coproduits
  calculateCoproductRevenue(cropId: string, yieldKg: number, selectedCoproductIds: string[]): { 
    totalRevenue: number; 
    details: { option: CoproductOption; revenue: number; wasteUsed: number }[];
    totalWasteValorized: number;
  } {
    const coproducts = this.getCoproductsForCrop(cropId);
    const selectedCoproducts = coproducts.filter(c => selectedCoproductIds.includes(c.id));
    
    // Estimation: 30% du rendement est des déchets valorisables
    const wasteAvailable = yieldKg * 0.3;
    
    let totalRevenue = 0;
    const remainingWaste = wasteAvailable;
    const details: { option: CoproductOption; revenue: number; wasteUsed: number }[] = [];
    
    // Répartir les déchets entre les options sélectionnées
    const wastePerOption = remainingWaste / selectedCoproducts.length;
    
    for (const option of selectedCoproducts) {
      // Limitation par les taux de transformation
      const actualWasteUsed = Math.min(wastePerOption, yieldKg * 0.3);
      const revenue = actualWasteUsed * option.revenuePerKg;
      
      totalRevenue += revenue;
      details.push({
        option,
        revenue,
        wasteUsed: actualWasteUsed
      });
    }
    
    return {
      totalRevenue,
      details,
      totalWasteValorized: wasteAvailable
    };
  },

  // Obtenir les statistiques globales
  getCoproductStats(cropId: string): {
    totalOptions: number;
    lowInvestment: number;
    mediumInvestment: number;
    highInvestment: number;
    maxPotentialRevenue: number;
  } {
    const coproducts = this.getCoproductsForCrop(cropId);
    
    return {
      totalOptions: coproducts.length,
      lowInvestment: coproducts.filter(c => c.investmentRequired === 'low').length,
      mediumInvestment: coproducts.filter(c => c.investmentRequired === 'medium').length,
      highInvestment: coproducts.filter(c => c.investmentRequired === 'high').length,
      maxPotentialRevenue: Math.max(...coproducts.map(c => c.revenuePerKg), 0)
    };
  }
};

export default coproductsService;
