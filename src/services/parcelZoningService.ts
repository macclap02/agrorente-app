/**
 * parcelZoningService.ts
 * Moteur de calcul pour le zonage multi-parcellaire (fermes multidisciplinaires & synergiques)
 * Agrorente Africa
 */

import { crops as allCrops, Crop } from '../data/crops';

export type ZoneType = 'vegetables' | 'orchard' | 'cash_crop' | 'livestock_pisciculture' | 'fallow_biomass';

export interface ZoneRecommendation {
  type: ZoneType;
  label: string;
  icon: string;
  areaHa: number;
  cropIds: string[];
  description: string;
  synergyBenefit: string;
  estimatedInvestmentFcfa: number;
  estimatedAnnualRevenueFcfa: number;
}

export interface ZoningResult {
  totalArea: number;
  profileName: string;
  recommendations: ZoneRecommendation[];
  consolidatedInvestmentFcfa: number;
  consolidatedAnnualRevenueFcfa: number;
  consolidatedProfitFcfa: number;
  globalSynergyBonus: string;
}

export function generateZoningRecommendations(
  totalAreaHa: number,
  userProfile: 'investor_absent' | 'farmer_self' | 'multidisciplinary_ferme',
  soilTexture: string,
  budgetFcfa: number
): ZoningResult {
  const recommendations: ZoneRecommendation[] = [];

  // Définition des répartitions de surface selon le profil
  let distribution: Record<ZoneType, number> = {
    vegetables: 0.10, // 10%
    orchard: 0.25,    // 25%
    cash_crop: 0.45,  // 45%
    livestock_pisciculture: 0.10, // 10%
    fallow_biomass: 0.10  // 10%
  };

  if (userProfile === 'farmer_self') {
    distribution = {
      vegetables: 0.20,
      orchard: 0.20,
      cash_crop: 0.35,
      livestock_pisciculture: 0.15,
      fallow_biomass: 0.10
    };
  } else if (userProfile === 'multidisciplinary_ferme') {
    distribution = {
      vegetables: 0.15,
      orchard: 0.20,
      cash_crop: 0.30,
      livestock_pisciculture: 0.25,
      fallow_biomass: 0.10
    };
  } else if (userProfile === 'investor_absent') {
    distribution = {
      vegetables: 0.05,
      orchard: 0.40,
      cash_crop: 0.45,
      livestock_pisciculture: 0.05,
      fallow_biomass: 0.05
    };
  }

  // Ajustement en fonction de la taille totale pour éviter des micro-zones absurdes
  if (totalAreaHa < 1) {
    // Si moins de 1 hectare, on ne fait pas de zonage complexe
    return {
      totalArea: totalAreaHa,
      profileName: "Micro-exploitation",
      recommendations: [],
      consolidatedInvestmentFcfa: 0,
      consolidatedAnnualRevenueFcfa: 0,
      consolidatedProfitFcfa: 0,
      globalSynergyBonus: "Le terrain est trop petit (< 1 ha) pour un zonage multi-parcellaire efficace."
    };
  }

  // 1. Zone Maraîchère (Liquide rapide)
  const vegArea = Math.round(totalAreaHa * distribution.vegetables * 100) / 100;
  if (vegArea > 0) {
    const crops = ['tomate', 'gombo', 'piment', 'amarante', 'corete'];
    recommendations.push({
      type: 'vegetables',
      label: 'Zone Maraîchère & Légumière',
      icon: '🌿',
      areaHa: vegArea,
      cropIds: crops,
      description: 'Cultures à cycles courts (40-90 jours) pour assurer une rentrée de trésorerie régulière et financer les charges courantes.',
      synergyBenefit: 'Utilise les résidus d\'azote de la zone jachère et l\'eau fertilisée de la zone pisciculture.',
      estimatedInvestmentFcfa: Math.round(vegArea * 1500000),
      estimatedAnnualRevenueFcfa: Math.round(vegArea * 3000000)
    });
  }

  // 2. Zone Verger / Pérenne (Patrimoine & long terme)
  const orchArea = Math.round(totalAreaHa * distribution.orchard * 100) / 100;
  if (orchArea > 0) {
    const crops = soilTexture === 'sableux' ? ['anacarde_benin', 'palmier_huile'] : ['avocat', 'mangue-contre-saison', 'macadamia'];
    recommendations.push({
      type: 'orchard',
      label: 'Zone Verger & Agroforesterie',
      icon: '🌴',
      areaHa: orchArea,
      cropIds: crops,
      description: 'Cultures pérennes constituant un patrimoine à long terme (production stable sur 20-30 ans après 3 ans).',
      synergyBenefit: 'Crée un microclimat ombragé et protecteur pour les élevages (chèvres, moutons) sous-arboricoles.',
      estimatedInvestmentFcfa: Math.round(orchArea * 2500000),
      estimatedAnnualRevenueFcfa: Math.round(orchArea * 4000000)
    });
  }

  // 3. Zone de Rente Principale
  const cashArea = Math.round(totalAreaHa * distribution.cash_crop * 100) / 100;
  if (cashArea > 0) {
    const crops = ['mais', 'riz', 'sorgho', 'soja', 'coton'];
    recommendations.push({
      type: 'cash_crop',
      label: 'Zone de Grande Culture / Rente',
      icon: '🌾',
      areaHa: cashArea,
      cropIds: crops,
      description: 'Production principale de céréales ou de rente pour les marchés de gros ou la fabrication d\'aliments pour l\'élevage.',
      synergyBenefit: 'Les sons de maïs/riz et tourteaux de soja servent directement à formuler l\'aliment des poissons et volailles.',
      estimatedInvestmentFcfa: Math.round(cashArea * 800000),
      estimatedAnnualRevenueFcfa: Math.round(cashArea * 1800000)
    });
  }

  // 4. Zone Élevage & Pisciculture (Optionnelle/Multidisciplinaire)
  const livestockArea = Math.round(totalAreaHa * distribution.livestock_pisciculture * 100) / 100;
  if (livestockArea > 0 && budgetFcfa >= 2000000) {
    const crops = ['poisson_chat', 'tilapia', 'poulet_chair', 'pintade', 'chevre'];
    recommendations.push({
      type: 'livestock_pisciculture',
      label: 'Espace Pisciculture & Élevage intégré',
      icon: '🐟',
      areaHa: livestockArea,
      cropIds: crops,
      description: 'Bacs piscicoles hors-sol ou étangs combinés avec des abris volailles. Forte valeur ajoutée.',
      synergyBenefit: 'Les fientes de volaille fertilisent l\'étang à tilapia (production plancton). L\'eau d\'étang irrigue la zone maraîchère.',
      estimatedInvestmentFcfa: Math.round(livestockArea * 4000000),
      estimatedAnnualRevenueFcfa: Math.round(livestockArea * 6000000)
    });
  }

  // 5. Zone Jachère / Valorisation foncière / Biomasse
  const fallowArea = Math.round(totalAreaHa * distribution.fallow_biomass * 100) / 100;
  if (fallowArea > 0) {
    recommendations.push({
      type: 'fallow_biomass',
      label: 'Zone Jachère, Biomasse & Réserve Foncère',
      icon: '🪵',
      areaHa: fallowArea,
      cropIds: ['moringa', 'jatropha'],
      description: 'Zone conservée pour la régénération du sol, la production de biomasse (engrais verts) ou la plus-value foncière dans le temps.',
      synergyBenefit: 'Produit du paillage organique pour la zone maraîchère et permet la rotation triennale pour assainir les parcelles.',
      estimatedInvestmentFcfa: Math.round(fallowArea * 300000),
      estimatedAnnualRevenueFcfa: Math.round(fallowArea * 600000) // Vente de bois de chauffe / moringa
    });
  }

  // Calculs consolidés
  let consolidatedInvestmentFcfa = 0;
  let consolidatedAnnualRevenueFcfa = 0;

  recommendations.forEach(r => {
    consolidatedInvestmentFcfa += r.estimatedInvestmentFcfa;
    consolidatedAnnualRevenueFcfa += r.estimatedAnnualRevenueFcfa;
  });

  const consolidatedProfitFcfa = consolidatedAnnualRevenueFcfa - (consolidatedInvestmentFcfa * 0.3); // charges annuelles estimées à 30% de l'investissement initial récurrent

  // Label profil en français
  const profileNames: Record<string, string> = {
    investor_absent: 'Investisseur Urbain (Absent)',
    farmer_self: 'Exploitant Agricole Résident',
    multidisciplinary_ferme: 'Ferme Multidisciplinaire Intégrée'
  };

  return {
    totalArea: totalAreaHa,
    profileName: profileNames[userProfile] || userProfile,
    recommendations,
    consolidatedInvestmentFcfa,
    consolidatedAnnualRevenueFcfa,
    consolidatedProfitFcfa,
    globalSynergyBonus: "L'intégration de la pisciculture avec le maraîchage et l'élevage permet d'économiser jusqu'à 30% sur les coûts d'intrants (fertilisants et aliments)."
  };
}
