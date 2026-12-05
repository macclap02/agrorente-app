/**
 * Service de matching Culture-Sol-Climat
 * Calcule un score de compatibilité (0-100%) et génère des textes explicatifs
 */

export type SoilType = 'sableux' | 'argileux' | 'limoneux' | 'franco-sableux' | 'latéritique';
export type ClimateType = 'humide' | 'subhumide' | 'soudano-sahelien' | 'saharien' | 'equatorial';

interface CompatibilityMatrix {
  [cropId: string]: {
    optimalSoils: SoilType[];
    toleratedSoils: SoilType[];
    unsuitableSoils: SoilType[];
    optimalClimate: ClimateType[];
    waterNeeds: 'low' | 'medium' | 'high';
    phRange: { min: number; max: number };
  };
}

// Matrice de compatibilité basée sur les données agronomiques
const cropCompatibility: CompatibilityMatrix = {
  'melon_charentais': {
    optimalSoils: ['sableux', 'franco-sableux', 'limoneux'],
    toleratedSoils: ['latéritique'],
    unsuitableSoils: ['argileux'],
    optimalClimate: ['soudano-sahelien', 'subhumide'],
    waterNeeds: 'medium',
    phRange: { min: 6.0, max: 7.0 }
  },
  'piment': {
    optimalSoils: ['limoneux', 'franco-sableux'],
    toleratedSoils: ['sableux', 'argileux'],
    unsuitableSoils: ['latéritique'],
    optimalClimate: ['humide', 'subhumide', 'equatorial'],
    waterNeeds: 'medium',
    phRange: { min: 5.5, max: 7.0 }
  },
  'tomate': {
    optimalSoils: ['limoneux', 'franco-sableux', 'sableux'],
    toleratedSoils: ['argileux'],
    unsuitableSoils: ['latéritique'],
    optimalClimate: ['subhumide', 'soudano-sahelien'],
    waterNeeds: 'medium',
    phRange: { min: 6.0, max: 6.8 }
  },
  'oignon': {
    optimalSoils: ['limoneux', 'franco-sableux'],
    toleratedSoils: ['sableux'],
    unsuitableSoils: ['argileux', 'latéritique'],
    optimalClimate: ['soudano-sahelien', 'subhumide'],
    waterNeeds: 'low',
    phRange: { min: 6.0, max: 7.0 }
  },
  'riz': {
    optimalSoils: ['argileux', 'limoneux'],
    toleratedSoils: ['franco-sableux'],
    unsuitableSoils: ['sableux', 'latéritique'],
    optimalClimate: ['humide', 'equatorial', 'subhumide'],
    waterNeeds: 'high',
    phRange: { min: 5.0, max: 6.5 }
  },
  'mais': {
    optimalSoils: ['limoneux', 'sableux', 'franco-sableux'],
    toleratedSoils: ['argileux'],
    unsuitableSoils: ['latéritique'],
    optimalClimate: ['subhumide', 'soudano-sahelien', 'humide'],
    waterNeeds: 'medium',
    phRange: { min: 5.5, max: 7.0 }
  },
  'coton': {
    optimalSoils: ['sableux', 'franco-sableux', 'limoneux'],
    toleratedSoils: ['argileux'],
    unsuitableSoils: [],
    optimalClimate: ['soudano-sahelien', 'subhumide'],
    waterNeeds: 'medium',
    phRange: { min: 5.5, max: 7.5 }
  },
  'ananas': {
    optimalSoils: ['latéritique', 'franco-sableux', 'sableux'],
    toleratedSoils: ['limoneux'],
    unsuitableSoils: ['argileux'],
    optimalClimate: ['humide', 'equatorial', 'subhumide'],
    waterNeeds: 'medium',
    phRange: { min: 4.5, max: 6.5 }
  },
  'moringa': {
    optimalSoils: ['sableux', 'latéritique', 'limoneux'],
    toleratedSoils: ['franco-sableux', 'argileux'],
    unsuitableSoils: [],
    optimalClimate: ['soudano-sahelien', 'subhumide', 'saharien'],
    waterNeeds: 'low',
    phRange: { min: 4.5, max: 8.0 }
  },
  'manioc': {
    optimalSoils: ['latéritique', 'sableux', 'franco-sableux'],
    toleratedSoils: ['limoneux'],
    unsuitableSoils: ['argileux'],
    optimalClimate: ['humide', 'equatorial', 'subhumide'],
    waterNeeds: 'low',
    phRange: { min: 5.5, max: 7.0 }
  },
  'igname': {
    optimalSoils: ['limoneux', 'franco-sableux'],
    toleratedSoils: ['sableux', 'argileux'],
    unsuitableSoils: ['latéritique'],
    optimalClimate: ['humide', 'subhumide', 'equatorial'],
    waterNeeds: 'medium',
    phRange: { min: 5.5, max: 6.5 }
  },
  'banane': {
    optimalSoils: ['limoneux', 'franco-sableux'],
    toleratedSoils: ['sableux', 'argileux'],
    unsuitableSoils: ['latéritique'],
    optimalClimate: ['humide', 'equatorial', 'subhumide'],
    waterNeeds: 'high',
    phRange: { min: 5.5, max: 7.0 }
  },
  'cacao': {
    optimalSoils: ['limoneux', 'franco-sableux'],
    toleratedSoils: ['argileux'],
    unsuitableSoils: ['sableux', 'latéritique'],
    optimalClimate: ['humide', 'equatorial'],
    waterNeeds: 'high',
    phRange: { min: 6.0, max: 7.5 }
  },
  'cafe': {
    optimalSoils: ['limoneux', 'franco-sableux', 'latéritique'],
    toleratedSoils: ['sableux'],
    unsuitableSoils: ['argileux'],
    optimalClimate: ['humide', 'subhumide'],
    waterNeeds: 'medium',
    phRange: { min: 5.0, max: 6.5 }
  },
  'soja': {
    optimalSoils: ['limoneux', 'franco-sableux', 'sableux'],
    toleratedSoils: ['argileux'],
    unsuitableSoils: ['latéritique'],
    optimalClimate: ['soudano-sahelien', 'subhumide', 'humide'],
    waterNeeds: 'medium',
    phRange: { min: 6.0, max: 7.0 }
  },
  'arachide': {
    optimalSoils: ['sableux', 'franco-sableux', 'limoneux'],
    toleratedSoils: ['latéritique'],
    unsuitableSoils: ['argileux'],
    optimalClimate: ['soudano-sahelien', 'subhumide'],
    waterNeeds: 'low',
    phRange: { min: 5.5, max: 7.0 }
  },
  'sesame': {
    optimalSoils: ['sableux', 'latéritique'],
    toleratedSoils: ['franco-sableux'],
    unsuitableSoils: ['argileux', 'limoneux'],
    optimalClimate: ['soudano-sahelien', 'subhumide'],
    waterNeeds: 'low',
    phRange: { min: 5.5, max: 8.0 }
  }
};

interface ClimateIndicators {
  avgAnnualRainfall: number; // mm
  drySeasonMonths: number;
  avgTemperature: number; // °C
}

interface MatchingResult {
  overallScore: number; // 0-100
  soilScore: number; // 0-40
  climateScore: number; // 0-35
  waterScore: number; // 0-25
  verdict: 'optimal' | 'compatible' | 'tolerable' | 'incompatible';
  explanationText: string;
  recommendations: string[];
  breakdown: {
    soil: { points: number; max: number; reason: string };
    climate: { points: number; max: number; reason: string };
    water: { points: number; max: number; reason: string };
  };
}

// Détecter le climat à partir des indicateurs (corrige le Sénégal 600mm -> soudano-sahelien)
function detectClimate(indicators: ClimateIndicators): ClimateType {
  const { avgAnnualRainfall, drySeasonMonths, avgTemperature } = indicators;

  if (avgAnnualRainfall < 300) return 'saharien';
  if (avgAnnualRainfall >= 2000 && avgTemperature > 24) return 'equatorial';
  if (avgAnnualRainfall >= 1500 && drySeasonMonths <= 3) return 'humide';
  if (avgAnnualRainfall <= 950 || drySeasonMonths >= 6) return 'soudano-sahelien';
  return 'subhumide';
}

const MATCHER_CROP_ALIASES: Record<string, string> = {
  'tomate-contre-saison': 'tomate',
  anacarde_benin: 'anacarde',
  'mangue-contre-saison': 'mangue',
  'oignon-contre-saison': 'oignon',
  'ail-contre-saison': 'ail',
  'patate-douce-orange': 'igname',
  pommeDeTerre: 'oignon',
  canne_sucre: 'banane',
  palmier_huile: 'banane',
  soja: 'mais',
  sorgho: 'mil',
  fonio: 'mil',
  sesame: 'mil',
  coton: 'mais',
  curcuma: 'gingembre',
  avocat: 'mangue',
  macadamia: 'anacarde',
  gombo: 'tomate',
  amarante: 'tomate',
  grande_morelle: 'tomate',
  ndole: 'tomate',
  corete: 'tomate',
  oseille_guinee: 'moringa',
  taro: 'riz',
  fraise: 'melon_charentais',
  pitaya: 'melon_charentais',
  passion_fruit: 'ananas',
  raisin: 'melon_charentais',
};

// Calculer le score de compatibilité
export function calculateCompatibility(
  cropId: string,
  soilType: SoilType,
  ph: number,
  waterSource: 'rain' | 'well' | 'borehole' | 'river' | 'stream' | 'none',
  climateIndicators: ClimateIndicators
): MatchingResult {
  const resolvedKey = cropCompatibility[cropId] ? cropId : MATCHER_CROP_ALIASES[cropId] || cropId;
  const compatibility = cropCompatibility[resolvedKey];
  
  if (!compatibility) {
    return {
      overallScore: 50,
      soilScore: 15,
      climateScore: 15,
      waterScore: 15,
      verdict: 'compatible',
      explanationText: `Données de compatibilité non disponibles pour cette culture. L'analyse se base sur des estimations génériques.`,
      recommendations: ['Consulter un agronome local pour validation.'],
      breakdown: {
        soil: { points: 15, max: 40, reason: 'Données non disponibles' },
        climate: { points: 15, max: 35, reason: 'Données non disponibles' },
        water: { points: 15, max: 25, reason: 'Données non disponibles' }
      }
    };
  }
  
  const climate = detectClimate(climateIndicators);
  
  // Score Sol (max 40 points)
  let soilPoints = 0;
  let soilReason = '';
  
  if (compatibility.optimalSoils.includes(soilType)) {
    soilPoints = 40;
    soilReason = `Sol ${soilType} optimal pour cette culture`;
  } else if (compatibility.toleratedSoils.includes(soilType)) {
    soilPoints = 25;
    soilReason = `Sol ${soilType} toléré, adaptation nécessaire`;
  } else if (compatibility.unsuitableSoils.includes(soilType)) {
    soilPoints = 5;
    soilReason = `Sol ${soilType} peu adapté, risque de rendement réduit`;
  } else {
    soilPoints = 20;
    soilReason = `Compatibilité sol moyenne`;
  }
  
  // Bonus/Malus pH (±5 points)
  if (ph >= compatibility.phRange.min && ph <= compatibility.phRange.max) {
    soilPoints += 5;
    soilReason += ', pH idéal';
  } else if (ph >= compatibility.phRange.min - 0.5 && ph <= compatibility.phRange.max + 0.5) {
    soilReason += ', pH acceptable';
  } else {
    soilPoints -= 5;
    soilReason += ', pH non optimal';
  }
  
  soilPoints = Math.max(0, Math.min(40, soilPoints));
  
  // Score Climat (max 35 points)
  let climatePoints = 0;
  let climateReason = '';
  
  if (compatibility.optimalClimate.includes(climate)) {
    climatePoints = 35;
    climateReason = `Climat ${climate} parfaitement adapté`;
  } else if (climateIndicators.avgAnnualRainfall >= 800 && climateIndicators.drySeasonMonths <= 6) {
    climatePoints = 20;
    climateReason = `Climat acceptable avec gestion de l'irrigation`;
  } else {
    climatePoints = 10;
    climateReason = `Conditions climatiques défavorables`;
  }
  
  // Score Eau (max 25 points)
  let waterPoints = 0;
  let waterReason = '';
  
  const hasSecureWater = waterSource === 'borehole' || waterSource === 'river';
  const hasLimitedWater = waterSource === 'well' || waterSource === 'stream';
  const rainOnly = waterSource === 'rain';
  
  if (compatibility.waterNeeds === 'low') {
    waterPoints = hasSecureWater ? 25 : hasLimitedWater ? 22 : rainOnly ? 18 : 15;
    waterReason = `Besoins en eau faibles, ${hasSecureWater ? 'sécurisation optimale' : rainOnly ? 'dépendance pluviale acceptable' : 'ressources adéquates'}`;
  } else if (compatibility.waterNeeds === 'medium') {
    waterPoints = hasSecureWater ? 25 : hasLimitedWater ? 18 : rainOnly ? 12 : 10;
    waterReason = hasSecureWater ? 'Irrigation sécurisée pour besoins modérés' : 
                  rainOnly ? 'Risque de stress hydrique en saison sèche' : 'Eau partiellement sécurisée';
  } else {
    waterPoints = hasSecureWater ? 25 : hasLimitedWater ? 12 : rainOnly ? 5 : 5;
    waterReason = hasSecureWater ? 'Irrigation indispensable mais disponible' : 
                  'Risque élevé de déficit hydrique';
  }
  
  const overallScore = soilPoints + climatePoints + waterPoints;
  
  // Déterminer le verdict
  let verdict: MatchingResult['verdict'];
  if (overallScore >= 85) verdict = 'optimal';
  else if (overallScore >= 65) verdict = 'compatible';
  else if (overallScore >= 40) verdict = 'tolerable';
  else verdict = 'incompatible';
  
  // Générer le texte explicatif
  const explanationText = generateExplanationText(
    cropId, soilType, climate, waterSource, 
    overallScore, soilPoints, climatePoints, waterPoints,
    compatibility
  );
  
  // Générer les recommandations
  const recommendations = generateRecommendations(
    cropId, soilType, climate, waterSource, 
    ph, compatibility, overallScore
  );
  
  return {
    overallScore,
    soilScore: soilPoints,
    climateScore: climatePoints,
    waterScore: waterPoints,
    verdict,
    explanationText,
    recommendations,
    breakdown: {
      soil: { points: soilPoints, max: 40, reason: soilReason },
      climate: { points: climatePoints, max: 35, reason: climateReason },
      water: { points: waterPoints, max: 25, reason: waterReason }
    }
  };
}

function generateExplanationText(
  cropId: string,
  soilType: SoilType,
  climate: ClimateType,
  waterSource: string,
  overallScore: number,
  soilScore: number,
  climateScore: number,
  waterScore: number,
  compatibility: CompatibilityMatrix[string]
): string {
  const cropName = cropId.replace('_', ' ');
  const isOptimal = overallScore >= 85;
  const isCompatible = overallScore >= 65;
  const isTolerable = overallScore >= 40;
  
  const soilQuality = soilScore >= 35 ? 'excellente' : soilScore >= 25 ? 'bonne' : soilScore >= 15 ? 'moyenne' : 'limitée';
  const climateQuality = climateScore >= 30 ? 'idéales' : climateScore >= 20 ? 'favorables' : climateScore >= 10 ? 'acceptables' : 'contraignantes';
  const waterQuality = waterScore >= 22 ? 'sécurisée' : waterScore >= 15 ? 'adéquate' : waterScore >= 10 ? 'à risque' : 'insuffisante';
  
  let text = '';
  
  if (isOptimal) {
    text = `**COMBINAISON OPTIMALE (Score: ${overallScore}%)**\n\n`;
    text += `Le ${cropName} trouve ici des conditions ${soilQuality} avec un sol ${soilType} qui correspond parfaitement à ses exigences. `;
    text += `Le climat offre des conditions ${climateQuality} pour son développement. `;
    text += `L'accès à l'eau est ${waterQuality}, garantissant une production stable.\n\n`;
    text += `**Formule de réussite:** Sol(${soilScore}%) + Climat(${climateScore}%) + Eau(${waterScore}%) = ${overallScore}% de chances de réussite. `;
    text += `Ce projet agricole présente tous les atouts pour réussir avec un rendement optimal.`;
  } else if (isCompatible) {
    text = `**COMPATIBILITÉ CONFIRMÉE (Score: ${overallScore}%)**\n\n`;
    text += `Le ${cropName} peut être cultivé avec succès sur ce sol ${soilType}. `;
    text += `Les conditions ${climateQuality} du climat local soutiennent la croissance. `;
    text += `La ressource en eau est ${waterQuality}.\n\n`;
    text += `**Analyse:** Sol(${soilScore}%) + Climat(${climateScore}%) + Eau(${waterScore}%) = ${overallScore}% de compatibilité. `;
    text += `Le projet est viable en suivant les recommandations fournies.`;
  } else if (isTolerable) {
    text = `**COMPATIBILITÉ CONDITIONNELLE (Score: ${overallScore}%)**\n\n`;
    text += `La culture du ${cropName} est possible mais présente des défis. `;
    text += `Le sol ${soilType} offre une qualité ${soilQuality}, le climat est ${climateQuality}, `;
    text += `et l'accès à l'eau est ${waterQuality}.\n\n`;
    text += `**Attention:** Sol(${soilScore}%) + Climat(${climateScore}%) + Eau(${waterScore}%) = ${overallScore}%. `;
    text += `Des aménagements sont nécessaires pour sécuriser la production. Consultez les recommandations.`;
  } else {
    text = `**COMPATIBILITÉ LIMITÉE (Score: ${overallScore}%)**\n\n`;
    text += `Le ${cropName} rencontre des obstacles importants ici. `;
    text += `Le sol ${soilType} présente une qualité ${soilQuality}, les conditions climatiques sont ${climateQuality}, `;
    text += `et la ressource en eau est ${waterQuality}.\n\n`;
    text += `**Avertissement:** Sol(${soilScore}%) + Climat(${climateScore}%) + Eau(${waterScore}%) = ${overallScore}%. `;
    text += `Envisagez une culture alternative mieux adaptée ou des investissements importants en aménagement.`;
  }
  
  return text;
}

function generateRecommendations(
  cropId: string,
  soilType: SoilType,
  climate: ClimateType,
  waterSource: string,
  ph: number,
  compatibility: CompatibilityMatrix[string],
  overallScore: number
): string[] {
  const recs: string[] = [];
  
  // Recommandations selon le sol
  if (!compatibility.optimalSoils.includes(soilType)) {
    if (soilType === 'argileux' && compatibility.unsuitableSoils.includes('argileux')) {
      recs.push('Améliorer le drainage (ridges, draines) pour éviter l\'asphyxie racinaire');
    }
    if (soilType === 'sableux' && compatibility.unsuitableSoils.includes('sableux')) {
      recs.push('Augmenter la matière organique (compost, fumier) pour améliorer la rétention');
    }
    if (soilType === 'latéritique') {
      recs.push('Corriger l\'acidité avec chaux agricole et enrichir en phosphore');
    }
  }
  
  // Recommandations pH
  if (ph < compatibility.phRange.min) {
    recs.push(`Augmenter le pH (actuel ${ph}) vers ${compatibility.phRange.min} par apport de chaux`);
  } else if (ph > compatibility.phRange.max) {
    recs.push(`Diminuer le pH (actuel ${ph}) vers ${compatibility.phRange.max} par apport de compost ou soufre`);
  }
  
  // Recommandations eau
  if (compatibility.waterNeeds === 'high' && waterSource === 'rain') {
    recs.push('IMPÉRATIF: Installer un système d\'irrigation (forage ou retenue collinaire)');
  }
  if (compatibility.waterNeeds === 'medium' && waterSource === 'rain') {
    recs.push('Recommandé: Sécuriser l\'accès à l\'eau (puits ou forage) pour la saison sèche');
  }
  
  // Recommandations générales selon score
  if (overallScore < 50) {
    recs.push('Envisager une culture alternative mieux adaptée au potentiel du site');
  }
  if (overallScore >= 70 && overallScore < 85) {
    recs.push('Installation conseillée avec suivi technique pour optimiser les rendements');
  }
  
  return recs;
}

export { cropCompatibility, detectClimate };
export type { ClimateIndicators, MatchingResult };
