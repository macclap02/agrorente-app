/**
 * farmArchitectureService.ts
 * Moteur global d'architecture parcellaire adaptative.
 * Identifie le profil de projet de l'utilisateur (6 archétypes d'exploitations africaines),
 * génère des schémas de découpage cohérents (lots productifs + emprise technique),
 * calcule les diagnostics transversaux (bilan hydrique, équilibre trésorerie, pics de main-d'œuvre),
 * et active CONTEXTUELLEMENT uniquement les leviers agronomiques pertinents
 * (rotations sanitaires, intercalaires verger, 3 Sœurs, économie circulaire, chaîne du froid export).
 */

import { crops as allCrops } from '../data/crops';
import type { SoilType } from './cropSoilClimateMatcher';
import {
  analyzeSelectedCropsInteractions,
  buildAgroforestryLegumePreset,
  buildThreeSistersPreset,
  getThreeSistersRolesForCrop,
  isTreeOrPerennialAgroforestryCrop,
  type SelectedCropsAgroecologyReport,
} from './agroecologyService';
import {
  estimateWorkshopFootprintHa,
  isPerennialCrop,
  isShortCycleCrop,
} from './portfolioRecommenderService';
import type {
  ParcelCompartment,
  PrimaryObjective,
  RevenueHorizon,
  WaterAccessType,
} from '../types/multiCrop';

export type FarmProjectArchetype =
  | 'market_gardening'
  | 'orchard_agroforestry'
  | 'staple_resilience'
  | 'integrated_circular'
  | 'export_processing'
  | 'custom';

export interface FarmArchetypeDefinition {
  id: FarmProjectArchetype;
  title: string;
  shortTitle: string;
  icon: string;
  badge: string;
  idealAreaLabel: string;
  idealWaterLabel: string;
  summary: string;
  keyLevers: string[];
  defaultObjective: PrimaryObjective;
  defaultHorizon: RevenueHorizon;
}

export const FARM_ARCHETYPES: FarmArchetypeDefinition[] = [
  {
    id: 'market_gardening',
    title: 'Maraîchage Intensif & Cash-Flow',
    shortTitle: 'Maraîchage',
    icon: '🥬',
    badge: 'Trésorerie 3–4 mois',
    idealAreaLabel: '0,25 – 5 ha',
    idealWaterLabel: 'Forage / Rivière / Puits',
    summary:
      'Maximiser la marge par m² en contre-saison grâce aux rotations sanitaires inter-familles, à l’irrigation goutte-à-goutte et aux plantes compagnes.',
    keyLevers: [
      'Rotations anti-nématodes (Solanacées / Alliacées / Légumineuses)',
      'Échelonnement des semis pour capter les pics de prix urbains',
      'Plantes compagnes & haies brise-vent',
    ],
    defaultObjective: 'fast_cash',
    defaultHorizon: 'under_6m',
  },
  {
    id: 'orchard_agroforestry',
    title: 'Verger Patrimonial & Agroforesterie',
    shortTitle: 'Verger & Agroforesterie',
    icon: '🌳',
    badge: 'Patrimoine & Diaspora',
    idealAreaLabel: '2 – 50+ ha',
    idealWaterLabel: 'Pluvial ou Appoint',
    summary:
      'Construire un capital foncier sur 20–30 ans tout en finançant les 4 premières années via des légumineuses intercalaires fixatrices d’azote et un lot de trésorerie.',
    keyLevers: [
      'Intercalaires légumineuses (soja, niébé, arachide) sous jeunes arbres',
      'Réduction de 25–35 % des engrais azotés & couvert végétal',
      'Valorisations haute valeur (jus, séchage, beurre, distillation)',
    ],
    defaultObjective: 'long_term',
    defaultHorizon: 'over_2y',
  },
  {
    id: 'staple_resilience',
    title: 'Vivrier, Céréales & Résilience Pluviale',
    shortTitle: 'Vivrier & Résilience',
    icon: '🌾',
    badge: 'Sobre en intrants',
    idealAreaLabel: '1 – 20 ha',
    idealWaterLabel: 'Pluvial / Semi-aride',
    summary:
      'Sécuriser la production alimentaire et limiter les risques climatiques via des associations synergiques (type 3 Sœurs), rotations céréale-légumineuse et paillage.',
    keyLevers: [
      'Guilde 3 Sœurs (céréale tuteur + grimpante azote + couvre-sol)',
      'Économie d’eau de 25–30 % par ombrage du sol',
      'Stockage bord-champ et vente en période de soudure',
    ],
    defaultObjective: 'stable_income',
    defaultHorizon: '6_to_18m',
  },
  {
    id: 'integrated_circular',
    title: 'Ferme Intégrée & Économie Circulaire',
    shortTitle: 'Ferme Intégrée',
    icon: '🐟',
    badge: 'Multi-ateliers (−30 % intrants)',
    idealAreaLabel: '0,5 – 10 ha',
    idealWaterLabel: 'Forage / Bas-fond',
    summary:
      'Coupler pisciculture, élevage et végétal pour transformer chaque déchet en intrant : eau des bacs vers le maraîchage, fientes vers les étangs/compost, grains vers l’aliment.',
    keyLevers: [
      'Effluents piscicoles riches en nutriments → irrigation maraîchage',
      'Fumure organique élevage → fertilisation & plancton',
      'Autonomie partielle en provende (maïs + soja + moringa)',
    ],
    defaultObjective: 'integrated',
    defaultHorizon: '6_to_18m',
  },
  {
    id: 'export_processing',
    title: 'Pôle Export & Agro-Transformation',
    shortTitle: 'Export & Usine',
    icon: '🚢',
    badge: 'Forte valeur & Contrats',
    idealAreaLabel: '3 – 100 ha',
    idealWaterLabel: 'Forage ou Pluvial humide',
    summary:
      'Structurer des volumes homogènes orientés usines d’offtake ou export avec échelonnement des récoltes, chaîne du froid mutualisée et valorisation des coproduits.',
    keyLevers: [
      'Lots échelonnés pour lisser les livraisons et la trésorerie',
      'Mutualisation mécanisation, tri & chambre froide',
      'Valorisation des écarts de triage (jus, séché, eau-de-vie, huiles)',
    ],
    defaultObjective: 'export',
    defaultHorizon: '6_to_18m',
  },
  {
    id: 'custom',
    title: 'Conception Libre (Sur-Mesure)',
    shortTitle: 'Sur-Mesure',
    icon: '🧩',
    badge: 'Totalement modulable',
    idealAreaLabel: 'Toute surface',
    idealWaterLabel: 'Tout contexte',
    summary:
      'Composez librement vos lots végétaux et ateliers : le copilote identifie automatiquement votre profil dominant et active les bons leviers techniques.',
    keyLevers: [
      'Détection automatique du profil et des équilibres trésorerie/eau',
      'Alertes plantes concurrentes & recommandations contextuelles',
      'Ajustement libre des surfaces, dates et ateliers',
    ],
    defaultObjective: 'stable_income',
    defaultHorizon: '6_to_18m',
  },
];

const round2 = (n: number) => Math.max(0.05, Math.round(n * 100) / 100);

/**
 * Construit un schéma parcellaire initial réaliste et proportionné selon l'archétype choisi.
 */
export function buildArchetypeBlueprint(
  archetype: FarmProjectArchetype,
  options: {
    totalAreaHa: number;
    waterSource: WaterAccessType;
    soilTexture: SoilType;
    primaryCropId?: string;
  }
): ParcelCompartment[] {
  const { totalAreaHa, waterSource, soilTexture, primaryCropId } = options;
  const usable = Math.max(0.25, Math.round(totalAreaHa * 0.92 * 100) / 100); // 8 % réservé aux infrastructures techniques
  const irrigatedWater: WaterAccessType = waterSource === 'rain' ? 'borehole' : waterSource;

  switch (archetype) {
    case 'market_gardening': {
      const l1 = round2(usable * 0.4);
      const l2 = round2(usable * 0.35);
      const l3 = round2(Math.max(0.1, usable - l1 - l2));
      return [
        {
          id: 'lot-mg-1',
          label: 'Lot 1 — Tomate contre-saison (Cash-flow)',
          kind: 'crop',
          areaHa: l1,
          cropId: 'tomate-contre-saison',
          waterAccess: irrigatedWater,
          startMonth: 10,
          successionCropId: 'niebe',
        },
        {
          id: 'lot-mg-2',
          label: 'Lot 2 — Oignon contre-saison (Stockable)',
          kind: 'crop',
          areaHa: l2,
          cropId: 'oignon-contre-saison',
          waterAccess: irrigatedWater,
          startMonth: 11,
          successionCropId: 'gombo',
        },
        {
          id: 'lot-mg-3',
          label: 'Lot 3 — Piment / Diversification maraîchère',
          kind: 'crop',
          areaHa: l3,
          cropId: 'piment',
          waterAccess: irrigatedWater,
          startMonth: 2,
          successionCropId: 'pasteque',
        },
      ];
    }

    case 'orchard_agroforestry':
      return buildAgroforestryLegumePreset(usable, waterSource, soilTexture, primaryCropId);

    case 'staple_resilience':
      return buildThreeSistersPreset(
        usable,
        waterSource,
        waterSource === 'rain' && (soilTexture === 'sableux' || soilTexture === 'latéritique')
      );

    case 'integrated_circular': {
      const fishFootprint = estimateWorkshopFootprintHa('pisciculture', 80, usable);
      const poultryFootprint = estimateWorkshopFootprintHa('livestock', 500, usable);
      const cropPool = Math.max(0.25, usable - fishFootprint - poultryFootprint);
      const vegArea = round2(cropPool * 0.4);
      const feedArea = round2(Math.max(0.15, cropPool - vegArea));
      return [
        {
          id: 'lot-circ-fish',
          label: 'Atelier 1 — Pisciculture Clarias (Effluents fertilisants)',
          kind: 'pisciculture',
          areaHa: fishFootprint,
          cropId: 'poisson_chat',
          waterAccess: irrigatedWater,
          startMonth: 1,
          volumeM3: 80,
        },
        {
          id: 'lot-circ-poultry',
          label: 'Atelier 2 — Poulet de Chair (Fumure organique)',
          kind: 'livestock',
          areaHa: poultryFootprint,
          cropId: 'poulet_chair',
          waterAccess: irrigatedWater,
          startMonth: 2,
          headCount: 500,
        },
        {
          id: 'lot-circ-veg',
          label: 'Lot 3 — Maraîchage irrigué par effluents',
          kind: 'crop',
          areaHa: vegArea,
          cropId: 'tomate-contre-saison',
          waterAccess: irrigatedWater,
          startMonth: 3,
          successionCropId: 'oignon-contre-saison',
        },
        {
          id: 'lot-circ-feed',
          label: 'Lot 4 — Maïs + Rotation Soja (Autonomie aliment)',
          kind: 'crop',
          areaHa: feedArea,
          cropId: 'mais',
          waterAccess: waterSource,
          startMonth: 4,
          successionCropId: 'soja',
        },
      ];
    }

    case 'export_processing': {
      const primary = primaryCropId && allCrops.some((c) => c.id === primaryCropId)
        ? primaryCropId
        : waterSource === 'rain'
          ? 'anacarde_benin'
          : 'ananas';
      const primaryName = allCrops.find((c) => c.id === primary)?.name || primary;
      const l1 = round2(usable * 0.45);
      const l2 = round2(usable * 0.35);
      const l3 = round2(Math.max(0.15, usable - l1 - l2));
      const isTree = isTreeOrPerennialAgroforestryCrop(primary);
      return [
        {
          id: 'lot-exp-1',
          label: `Lot 1 — ${primaryName} Vague 1 (Offtake / Export)`,
          kind: 'crop',
          areaHa: l1,
          cropId: primary,
          waterAccess: waterSource,
          startMonth: 3,
          intercropId: isTree ? 'soja' : undefined,
        },
        {
          id: 'lot-exp-2',
          label: `Lot 2 — ${primaryName} Vague 2 (Lissage récolte)`,
          kind: 'crop',
          areaHa: l2,
          cropId: primary,
          waterAccess: waterSource,
          startMonth: 8,
          intercropId: isTree ? 'niebe' : undefined,
        },
        {
          id: 'lot-exp-3',
          label: 'Lot 3 — Gingembre / Niche haute marge',
          kind: 'crop',
          areaHa: l3,
          cropId: 'gingembre',
          waterAccess: irrigatedWater,
          startMonth: 4,
        },
      ];
    }

    default: {
      const l1 = round2(usable * 0.5);
      const l2 = round2(Math.max(0.15, usable - l1));
      return [
        {
          id: 'lot-custom-1',
          label: 'Lot 1 — Culture principale',
          kind: 'crop',
          areaHa: l1,
          cropId: primaryCropId || 'ananas',
          waterAccess: waterSource,
          startMonth: 3,
        },
        {
          id: 'lot-custom-2',
          label: 'Lot 2 — Culture complémentaire',
          kind: 'crop',
          areaHa: l2,
          cropId: 'tomate-contre-saison',
          waterAccess: irrigatedWater,
          startMonth: 10,
          successionCropId: 'niebe',
        },
      ];
    }
  }
}

export interface ContextualModuleFlags {
  showCompanionRadar: boolean;
  showTreeLegumeModule: boolean;
  showThreeSistersModule: boolean;
  showCircularEconomyModule: boolean;
  showRotationSanitaryModule: boolean;
  showExportColdChainModule: boolean;
}

export interface FarmArchitectureDiagnosis {
  detectedArchetype: FarmProjectArchetype;
  archetypeMeta: FarmArchetypeDefinition;
  modules: ContextualModuleFlags;
  agroecology: SelectedCropsAgroecologyReport;
  infrastructureReserveHa: number;
  infrastructureItems: string[];
  waterBalance: {
    peakDailyM3: number;
    status: 'comfortable' | 'tight' | 'critical';
    message: string;
  };
  cashflowBalance: {
    shortTermPercent: number;
    mediumTermPercent: number;
    longTermPercent: number;
    hasCashflowGapRisk: boolean;
    message: string;
  };
  laborPeaks: {
    peakMonths: string[];
    hasCongestion: boolean;
    message: string;
  };
  circularLoops: string[];
  exportTips: string[];
}

const MONTH_NAMES = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];
const HIGH_VALUE_EXPORT_IDS = new Set([
  'ananas',
  'anacarde_benin',
  'cacao',
  'cafe',
  'mangue-contre-saison',
  'avocat',
  'gingembre',
  'sesame',
  'poivre_noir',
  'soja',
  'macadamia',
]);

/**
 * Analyse globale et contextuelle d'un parcellage : détecte le profil dominant,
 * calcule les équilibres d'ingénierie (eau, trésorerie, main-d'œuvre, emprise technique)
 * et active uniquement les modules agronomiques pertinents.
 */
export function analyzeFarmArchitecture(
  compartments: ParcelCompartment[],
  options: {
    totalAreaHa: number;
    waterSource: WaterAccessType;
    soilTexture: SoilType;
    selectedArchetype: FarmProjectArchetype;
  }
): FarmArchitectureDiagnosis {
  const { totalAreaHa, waterSource, soilTexture, selectedArchetype } = options;

  const cropLots = compartments.filter((c) => c.kind === 'crop');
  const animalLots = compartments.filter((c) => c.kind === 'livestock' || c.kind === 'pisciculture');
  const treeLots = cropLots.filter((c) => isTreeOrPerennialAgroforestryCrop(c.cropId));
  const shortLots = cropLots.filter((c) => isShortCycleCrop(c.cropId));
  const exportLots = cropLots.filter((c) => HIGH_VALUE_EXPORT_IDS.has(c.cropId));
  const threeSistersLots = cropLots.filter((c) => getThreeSistersRolesForCrop(c.cropId).length > 0);

  const totalLotArea = Math.max(
    0.05,
    compartments.reduce((s, c) => s + (Number(c.areaHa) || 0), 0)
  );

  // 1. Détection automatique du profil dominant en mode libre
  let detectedArchetype: FarmProjectArchetype = selectedArchetype;
  if (selectedArchetype === 'custom') {
    if (animalLots.length > 0 && cropLots.length > 0) {
      detectedArchetype = 'integrated_circular';
    } else if (treeLots.length > 0 && treeLots.reduce((s, l) => s + l.areaHa, 0) / totalLotArea >= 0.35) {
      detectedArchetype = 'orchard_agroforestry';
    } else if (exportLots.length > 0 && exportLots.reduce((s, l) => s + l.areaHa, 0) / totalLotArea >= 0.5) {
      detectedArchetype = 'export_processing';
    } else if (
      threeSistersLots.length >= 2 ||
      (waterSource === 'rain' && shortLots.some((l) => ['mais', 'sorgho', 'mil', 'niebe', 'arachide'].includes(l.cropId)))
    ) {
      detectedArchetype = 'staple_resilience';
    } else if (shortLots.length > 0) {
      detectedArchetype = 'market_gardening';
    }
  }

  const archetypeMeta =
    FARM_ARCHETYPES.find((a) => a.id === detectedArchetype) || FARM_ARCHETYPES[FARM_ARCHETYPES.length - 1];

  // 2. Rapport agroécologique complet (compagnes / concurrentes / 3 Sœurs / azote)
  const allCropIds = compartments.flatMap((c) =>
    [c.cropId, c.intercropId].filter(Boolean) as string[]
  );
  const agroecology = analyzeSelectedCropsInteractions(allCropIds, soilTexture);

  // 3. Activation contextuelle des modules (ZÉRO pollution de l'écran par des modules hors-sujet)
  const modules: ContextualModuleFlags = {
    showCompanionRadar: cropLots.length >= 2 || agroecology.activeConflicts.length > 0,
    showTreeLegumeModule:
      detectedArchetype === 'orchard_agroforestry' || treeLots.length > 0,
    showThreeSistersModule:
      detectedArchetype === 'staple_resilience' ||
      (threeSistersLots.length >= 2 && animalLots.length === 0 && treeLots.length === 0),
    showCircularEconomyModule:
      detectedArchetype === 'integrated_circular' || animalLots.length > 0,
    showRotationSanitaryModule:
      detectedArchetype === 'market_gardening' || shortLots.length > 0,
    showExportColdChainModule:
      detectedArchetype === 'export_processing' ||
      exportLots.reduce((s, l) => s + l.areaHa, 0) / totalLotArea >= 0.4,
  };

  // 4. Emprise technique & infrastructures partagées (5 à 10 % selon taille)
  const reserveRatio = totalAreaHa >= 5 ? 0.08 : totalAreaHa >= 1 ? 0.07 : 0.05;
  const infrastructureReserveHa = Math.round(totalAreaHa * reserveRatio * 100) / 100;
  const infrastructureItems: string[] = [
    'Allées d’exploitation & accès engins/brouettes',
    'Haie brise-vent & clôture vivante (Moringa, Vétiver ou Gliricidia)',
  ];
  if (waterSource === 'borehole' || waterSource === 'well' || cropLots.some((l) => l.waterAccess !== 'rain')) {
    infrastructureItems.push('Point d’eau central, château/bassin tampon & tête de réseau irrigation');
  }
  if (animalLots.length > 0 || totalAreaHa >= 1) {
    infrastructureItems.push('Aire de compostage / séchage et magasin intrants-récoltes');
  }
  if (modules.showExportColdChainModule || shortLots.some((l) => l.cropId.includes('tomate'))) {
    infrastructureItems.push('Zone de tri/conditionnement ombragée (pré-refroidissement ou chambre froide)');
  }

  // 5. Bilan hydrique consolidé en pointe (m³/jour)
  let peakDailyM3 = 0;
  for (const lot of compartments) {
    if (lot.kind === 'pisciculture') {
      peakDailyM3 += Math.round((lot.volumeM3 || 60) * 0.15); // ~15 % renouvellement/jour
    } else if (lot.kind === 'livestock') {
      peakDailyM3 += Math.max(1, Math.round((lot.headCount || 300) * 0.002));
    } else if (lot.waterAccess !== 'rain' && lot.waterAccess !== 'none') {
      const m3PerHaDay = isShortCycleCrop(lot.cropId) ? 45 : isPerennialCrop(lot.cropId) ? 20 : 30;
      peakDailyM3 += lot.areaHa * m3PerHaDay;
    }
  }
  peakDailyM3 = Math.round(peakDailyM3 * 10) / 10;

  let waterStatus: 'comfortable' | 'tight' | 'critical' = 'comfortable';
  let waterMessage =
    peakDailyM3 === 0
      ? 'Exploitation 100 % pluviale : sécurisez le paillage organique et le calendrier de semis.'
      : `Besoin de pointe estimé à ~${peakDailyM3} m³/jour, cohérent avec votre source d’eau.`;

  const hasIrrigatedDemand = peakDailyM3 > 0;
  if (hasIrrigatedDemand && (waterSource === 'rain' || waterSource === 'none')) {
    waterStatus = 'critical';
    waterMessage = `Attention : vos lots exigent ~${peakDailyM3} m³/jour en irrigation alors que la source principale est pluviale. Prévoyez un forage ou basculez en cultures pluviales.`;
  } else if (waterSource === 'well' && peakDailyM3 > 25) {
    waterStatus = 'tight';
    waterMessage = `Débit tendu (~${peakDailyM3} m³/jour) pour un simple puits : ajoutez un bassin tampon ou passez au goutte-à-goutte (−45 % d’eau).`;
  } else if (waterSource === 'borehole' && peakDailyM3 > 120) {
    waterStatus = 'tight';
    waterMessage = `Forte demande de pointe (~${peakDailyM3} m³/jour) : irriguez vos lots par tours d’eau sectorisés (électrovannes) ou prévoyez un second forage.`;
  }

  // 6. Équilibre Trésorerie (Court / Moyen / Long terme)
  let shortHa = 0;
  let longHa = 0;
  for (const lot of compartments) {
    const weight = lot.areaHa;
    if (lot.kind === 'livestock' || lot.kind === 'pisciculture' || isShortCycleCrop(lot.cropId)) {
      shortHa += weight;
    } else if (isTreeOrPerennialAgroforestryCrop(lot.cropId)) {
      // Si un intercalaire est activé, la moitié de la surface génère du cash court terme !
      if (lot.intercropId) {
        shortHa += weight * 0.45;
        longHa += weight * 0.55;
      } else {
        longHa += weight;
      }
    }
  }
  const shortTermPercent = Math.round((shortHa / totalLotArea) * 100);
  const longTermPercent = Math.round((longHa / totalLotArea) * 100);
  const mediumTermPercent = Math.max(0, 100 - shortTermPercent - longTermPercent);
  const hasCashflowGapRisk = longTermPercent >= 70 && shortTermPercent < 15;
  const cashflowMessage = hasCashflowGapRisk
    ? `Risque de trou de trésorerie (An 1–3) : ${longTermPercent} % en cycle long sans relais court terme. Activez un intercalaire légumineuse ou ajoutez un lot maraîcher/élevage.`
    : shortTermPercent >= 35
      ? `Trésorerie sécurisée : ${shortTermPercent} % en flux rapide pour autofinancer l’entretien de toute l’exploitation.`
      : `Équilibre correct (${shortTermPercent} % court, ${mediumTermPercent} % moyen, ${longTermPercent} % long terme).`;

  // 7. Pics de Main-d'œuvre (chevauchement des mois de démarrage)
  const monthLoad = Array(12).fill(0);
  for (const lot of compartments) {
    const mIdx = Math.max(0, Math.min(11, (lot.startMonth || 1) - 1));
    monthLoad[mIdx] += 1;
  }
  const peakIndices = monthLoad
    .map((count, idx) => ({ count, idx }))
    .filter((x) => x.count >= 3)
    .map((x) => MONTH_NAMES[x.idx]);

  const hasCongestion = peakIndices.length > 0;
  const laborMessage = hasCongestion
    ? `Pic de main-d’œuvre en ${peakIndices.join(', ')} (≥ 3 lots lancés simultanément). Décalez 1 lot de 3–4 semaines pour lisser vos charges.`
    : 'Calendrier de démarrage bien étalé : aucun engorgement majeur de main-d’œuvre détecté.';

  // 8. Synergies circulaires & conseils export
  const circularLoops: string[] = [];
  if (modules.showCircularEconomyModule) {
    const hasFish = compartments.some((c) => c.kind === 'pisciculture');
    const hasLivestock = compartments.some((c) => c.kind === 'livestock');
    const hasFeedCrops = cropLots.some((c) => ['mais', 'soja', 'sorgho', 'moringa'].includes(c.cropId));
    if (hasFish && cropLots.length > 0) {
      circularLoops.push('Eau de vidange des bacs piscicoles (riche en nitrates) → ferti-irrigation directe des lots végétaux (−20 à −30 % d’engrais).');
    }
    if (hasLivestock && cropLots.length > 0) {
      circularLoops.push('Fumure / fientes compostées → amendement organique des parcelles maraîchères et arboricoles.');
    }
    if (hasFish && hasLivestock) {
      circularLoops.push('Couplage volaille-pisciculture : fertilisation naturelle des étangs & mutualisation du gardiennage/forage.');
    }
    if (hasFeedCrops && animalLots.length > 0) {
      circularLoops.push('Autonomie alimentaire partielle : vos lots céréales/légumineuses réduisent la facture provende de 15 à 25 %.');
    }
    if (circularLoops.length === 0) {
      circularLoops.push('Ajoutez un lot végétal (tomate, maïs ou soja) à côté de votre atelier animal pour activer les boucles d’économie circulaire.');
    }
  }

  const exportTips: string[] = [];
  if (modules.showExportColdChainModule) {
    exportTips.push('Échelonnez vos vagues de plantation (3–5 mois d’écart) pour sécuriser des contrats de livraison continus.');
    exportTips.push('Prévoyez une unité de pré-refroidissement ou de transformation primaire (séchage, jus, décorticage, distillation) pour valoriser les 15–20 % d’écarts de calibre.');
  }

  return {
    detectedArchetype,
    archetypeMeta,
    modules,
    agroecology,
    infrastructureReserveHa,
    infrastructureItems,
    waterBalance: {
      peakDailyM3,
      status: waterStatus,
      message: waterMessage,
    },
    cashflowBalance: {
      shortTermPercent,
      mediumTermPercent,
      longTermPercent,
      hasCashflowGapRisk,
      message: cashflowMessage,
    },
    laborPeaks: {
      peakMonths: peakIndices,
      hasCongestion,
      message: laborMessage,
    },
    circularLoops,
    exportTips,
  };
}
