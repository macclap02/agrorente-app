/**
 * agroecologyService.ts
 * Moteur agroécologique complet pour AgroRente Africa :
 * 1. Optimisation des cultures intercalaires Arbres + Légumineuses (fixation N₂, enrichissement sols)
 * 2. Identification des plantes compagnes et des plantes concurrentes selon les cultures retenues
 * 3. Dynamique des "3 Sœurs" (Tuteur type maïs + Grimpante fixatrice d'azote + Couvre-sol type courge/pastèque)
 */

import { crops as allCrops } from '../data/crops';
import type { SoilType } from './cropSoilClimateMatcher';
import type { ParcelCompartment, WaterAccessType } from '../types/multiCrop';

export type BenefitType =
  | 'nitrogen'
  | 'pest_repellent'
  | 'shade_microclimate'
  | 'pollination'
  | 'root_complementarity'
  | 'weed_suppression'
  | 'physical_support';

export type ThreeSistersRole = 'tutor' | 'climber_nitrogen' | 'ground_cover';

export interface CompanionRelation {
  cropId: string;
  cropName: string;
  benefitType: BenefitType;
  reason: string;
  /** Pour les plantes compagnes complémentaires hors-catalogue principal (ex. Courge locale, Tagètes, Gliricidia) */
  isExternalReference?: boolean;
}

export interface CompetitorRelation {
  cropId: string;
  cropName: string;
  severity: 'high' | 'medium';
  reason: string;
  mitigation: string;
}

export interface LegumeIntercropOption {
  cropId: string;
  cropName: string;
  nitrogenFixationKgHa: [number, number];
  cycleMonths: string;
  soilFitScore: number; // 0..100
  isRecommendedForSoil: boolean;
  benefitSummary: string;
  soilWarning?: string;
}

export interface GreenManureOption {
  name: string;
  latinName: string;
  nitrogenFixationKgHa: string;
  role: string;
}

export interface TreeLegumeIntercropPlan {
  treeCropId: string;
  treeCropName: string;
  isTreeOrPerennial: boolean;
  spacingMeters: string;
  usableInterrowPercent: number;
  intercropWindowYears: string;
  trunkClearanceMeters: number;
  fertilizerSavingsPercent: number;
  legumeOptions: LegumeIntercropOption[];
  greenManureServices: GreenManureOption[];
  avoidUnderTree: Array<{ cropName: string; reason: string }>;
  technicalTip: string;
}

export interface ThreeSistersRoleInfo {
  cropId: string;
  cropName: string;
  role: ThreeSistersRole;
  roleLabel: string;
  roleIcon: string;
  stratum: string;
  mechanism: string;
  isPrimaryArchetype: boolean;
  /** Ex. pour l'igname : grimpant mais non fixateur d'azote -> prévoir une légumineuse en complément */
  note?: string;
}

export interface ThreeSistersAnalysis {
  isComplete: boolean;
  scoreOutOf3: number;
  presentRoles: ThreeSistersRole[];
  missingRoles: ThreeSistersRole[];
  matchedByRole: Record<ThreeSistersRole, ThreeSistersRoleInfo[]>;
  recommendedAdditions: Array<{
    role: ThreeSistersRole;
    roleLabel: string;
    roleIcon: string;
    suggestedCrops: Array<{ cropId: string; cropName: string; note: string }>;
    traditionalReference: string;
  }>;
  agronomicBenefits: string[];
  plantingScheduleNotes: string[];
}

export interface CropCompanionshipProfile {
  cropId: string;
  cropName: string;
  botanicalFamily: string;
  isLegume: boolean;
  isTreeOrPerennial: boolean;
  companions: CompanionRelation[];
  competitors: CompetitorRelation[];
  threeSistersRoles: ThreeSistersRoleInfo[];
}

export interface ActiveSynergy {
  cropAId: string;
  cropAName: string;
  cropBId: string;
  cropBName: string;
  benefitType: BenefitType;
  reason: string;
}

export interface ActiveConflict {
  cropAId: string;
  cropAName: string;
  cropBId: string;
  cropBName: string;
  severity: 'high' | 'medium';
  reason: string;
  mitigation: string;
}

export interface SelectedCropsAgroecologyReport {
  selectedCropIds: string[];
  activeSynergies: ActiveSynergy[];
  activeConflicts: ActiveConflict[];
  suggestedCompanionsToAdd: Array<{
    cropId: string;
    cropName: string;
    helpsCrops: string[];
    primaryReason: string;
    benefitType: BenefitType;
  }>;
  treeLegumePlans: TreeLegumeIntercropPlan[];
  threeSisters: ThreeSistersAnalysis;
  estimatedNitrogenKgHa: number;
  agroecologyScore: number; // 0..100
}

// ============================================================================
// 1. FAMILLES BOTANIQUES & CLASSIFICATION
// ============================================================================

export const BOTANICAL_FAMILIES: Record<string, string> = {
  'tomate-contre-saison': 'Solanaceae',
  piment: 'Solanaceae',
  pommeDeTerre: 'Solanaceae',
  aubergine_africaine: 'Solanaceae',
  grande_morelle: 'Solanaceae',
  oignon: 'Amaryllidaceae (Alliacées)',
  'oignon-contre-saison': 'Amaryllidaceae (Alliacées)',
  ail: 'Amaryllidaceae (Alliacées)',
  'ail-contre-saison': 'Amaryllidaceae (Alliacées)',
  melon_charentais: 'Cucurbitaceae',
  pasteque: 'Cucurbitaceae',
  mais: 'Poaceae (Graminées)',
  riz: 'Poaceae (Graminées)',
  sorgho: 'Poaceae (Graminées)',
  mil: 'Poaceae (Graminées)',
  fonio: 'Poaceae (Graminées)',
  canne_sucre: 'Poaceae (Graminées)',
  ble_tropical: 'Poaceae (Graminées)',
  soja: 'Fabaceae (Légumineuses)',
  niebe: 'Fabaceae (Légumineuses)',
  arachide: 'Fabaceae (Légumineuses)',
  pois_angole: 'Fabaceae (Légumineuses)',
  pois_chiche: 'Fabaceae (Légumineuses)',
  gombo: 'Malvaceae',
  coton: 'Malvaceae',
  oseille_guinee: 'Malvaceae',
  corete: 'Malvaceae',
  cacao: 'Malvaceae',
  manioc: 'Euphorbiaceae',
  feuille_manioc: 'Euphorbiaceae',
  ricin: 'Euphorbiaceae',
  jatropha: 'Euphorbiaceae',
  hevea: 'Euphorbiaceae',
  njansan: 'Euphorbiaceae',
  igname: 'Dioscoreaceae',
  taro: 'Araceae',
  'patate-douce-orange': 'Convolvulaceae',
  patate_feuille: 'Convolvulaceae',
  gingembre: 'Zingiberaceae',
  curcuma: 'Zingiberaceae',
  anacarde_benin: 'Anacardiaceae',
  'mangue-contre-saison': 'Anacardiaceae',
  palmier_huile: 'Arecaceae',
  avocat: 'Lauraceae',
  macadamia: 'Proteaceae',
  cafe: 'Rubiaceae',
  banane: 'Musaceae',
  banane_plantain: 'Musaceae',
  ananas: 'Bromeliaceae',
  papaye_solo: 'Caricaceae',
  passion_fruit: 'Passifloraceae',
  pitaya: 'Cactaceae',
  raisin: 'Vitaceae',
  fraise: 'Rosaceae',
  moringa: 'Moringaceae',
  poivre_noir: 'Piperaceae',
  amarante: 'Amaranthaceae',
  ndole: 'Asteraceae',
  sesame: 'Pedaliaceae',
  bobimbi: 'Meliaceae / Forestière',
};

export const LEGUME_CROP_IDS = new Set([
  'soja',
  'niebe',
  'arachide',
  'pois_angole',
  'pois_chiche',
]);

export const TREE_AND_PERENNIAL_SPECS: Record<
  string,
  {
    spacingMeters: string;
    usableInterrowPercent: number;
    intercropWindowYears: string;
    trunkClearanceMeters: number;
    fertilizerSavingsPercent: number;
    preferredLegumes: string[];
    greenManures: GreenManureOption[];
    avoidUnderTree: Array<{ cropName: string; reason: string }>;
    technicalTip: string;
  }
> = {
  anacarde_benin: {
    spacingMeters: '10 m × 10 m (ou 12 m × 12 m)',
    usableInterrowPercent: 65,
    intercropWindowYears: 'Années 1 à 4 (avant fermeture de la canopée)',
    trunkClearanceMeters: 1.5,
    fertilizerSavingsPercent: 35,
    preferredLegumes: ['soja', 'niebe', 'arachide', 'pois_angole'],
    greenManures: [
      {
        name: 'Mucuna (Pois mascate)',
        latinName: 'Mucuna pruriens',
        nitrogenFixationKgHa: '100–150 kg N/ha',
        role: 'Étouffe le chiendent (Imperata cylindrica) et crée un paillis coupe-feu en saison sèche.',
      },
      {
        name: 'Crotalaire',
        latinName: 'Crotalaria juncea',
        nitrogenFixationKgHa: '80–120 kg N/ha',
        role: 'Nématicide naturel et biomasse rapide dans les interlignes.',
      },
    ],
    avoidUnderTree: [
      { cropName: 'Manioc adulte proche du tronc', reason: 'Forte concurrence en potassium et risque de blesser les racines lors du déterrage.' },
      { cropName: 'Coton', reason: 'Attire les punaises (Helopeltis) et ravageurs communs nuisibles aux jeunes pousses d’anacardier.' },
    ],
    technicalTip:
      'L’espacement large de l’anacardier laisse jusqu’à 65 % d’interligne libre : alterner Soja et Niébé paie 80 à 100 % du désherbage et crée un pare-feu vivant contre les feux de brousse.',
  },
  'mangue-contre-saison': {
    spacingMeters: '8 m × 8 m à 10 m × 10 m',
    usableInterrowPercent: 60,
    intercropWindowYears: 'Années 1 à 5',
    trunkClearanceMeters: 1.5,
    fertilizerSavingsPercent: 30,
    preferredLegumes: ['soja', 'niebe', 'arachide', 'pois_angole'],
    greenManures: [
      {
        name: 'Mucuna pruriens',
        latinName: 'Mucuna pruriens',
        nitrogenFixationKgHa: '100–150 kg N/ha',
        role: 'Couverture anti-érosive et apport massif de matière organique.',
      },
      {
        name: 'Stylosanthes',
        latinName: 'Stylosanthes guianensis',
        nitrogenFixationKgHa: '70–110 kg N/ha',
        role: 'Légumineuse fourragère pérenne idéale pour paillage ou pâturage ovin sous verger adulte.',
      },
    ],
    avoidUnderTree: [
      { cropName: 'Canne à sucre / Sorgho haut près des jeunes plants', reason: 'Ombrage excessif et compétition hydrique sévère sur les jeunes greffes.' },
    ],
    technicalTip:
      'Intercaler soja ou niébé en saison des pluies, puis enfouir les fanes en paillis autour de la couronne (hors contact direct du collet) avant la floraison de contre-saison.',
  },
  avocat: {
    spacingMeters: '7 m × 7 m à 8 m × 8 m',
    usableInterrowPercent: 55,
    intercropWindowYears: 'Années 1 à 4',
    trunkClearanceMeters: 1.5,
    fertilizerSavingsPercent: 30,
    preferredLegumes: ['soja', 'niebe', 'pois_angole', 'arachide'],
    greenManures: [
      {
        name: 'Arachide pérenne',
        latinName: 'Arachis pintoi',
        nitrogenFixationKgHa: '80–120 kg N/ha',
        role: 'Tapis vivant sans labour qui protège les racines très superficielles de l’avocatier contre Phytophthora.',
      },
      {
        name: 'Gliricidia',
        latinName: 'Gliricidia sepium',
        nitrogenFixationKgHa: '100–140 kg N/ha',
        role: 'Haie brise-vent et bois raméal fragmenté (BRF) très riche en azote.',
      },
    ],
    avoidUnderTree: [
      { cropName: 'Cultures nécessitant un labour profond (Igname, Manioc)', reason: 'Les racines de l’avocatier sont très superficielles : tout labour profond favorise le dépérissement (Phytophthora cinnamomi).' },
    ],
    technicalTip:
      'Privilégiez le semis direct de soja ou niébé sans labour profond dans les allées ; utilisez les résidus pour pailler généreusement sous l’avocatier.',
  },
  macadamia: {
    spacingMeters: '8 m × 8 m',
    usableInterrowPercent: 60,
    intercropWindowYears: 'Années 1 à 5',
    trunkClearanceMeters: 1.5,
    fertilizerSavingsPercent: 30,
    preferredLegumes: ['soja', 'niebe', 'pois_angole', 'pois_chiche'],
    greenManures: [
      {
        name: 'Arachide pérenne',
        latinName: 'Arachis pintoi',
        nitrogenFixationKgHa: '80–120 kg N/ha',
        role: 'Stabilise la structure du sol et limite l’érosion entre les rangées.',
      },
    ],
    avoidUnderTree: [
      { cropName: 'Cultures très gourmandes en eau sans irrigation', reason: 'Concurrence hydrique pendant la nouaison des noix.' },
    ],
    technicalTip:
      'Le macadamia met 4 à 5 ans à produire : intercaler du soja ou du pois d’Angole stabilise la trésorerie et protège les jeunes arbres du vent.',
  },
  palmier_huile: {
    spacingMeters: '9 m × 9 m (en triangle équilatéral)',
    usableInterrowPercent: 60,
    intercropWindowYears: 'Années 1 à 3 (avant fermeture des palmes)',
    trunkClearanceMeters: 1.5,
    fertilizerSavingsPercent: 40,
    preferredLegumes: ['soja', 'niebe', 'arachide', 'pois_angole'],
    greenManures: [
      {
        name: 'Pueraria (Kudzu tropical)',
        latinName: 'Pueraria phaseoloides',
        nitrogenFixationKgHa: '120–180 kg N/ha',
        role: 'Référence mondiale en palmeraie : fixe l’azote, conserve l’humidité et supprime le désherbage.',
      },
      {
        name: 'Mucuna bracteata',
        latinName: 'Mucuna bracteata',
        nitrogenFixationKgHa: '110–160 kg N/ha',
        role: 'Tolère mieux l’ombrage progressif des palmes adultes.',
      },
    ],
    avoidUnderTree: [
      { cropName: 'Manioc dense prolongé (> 12 mois)', reason: 'Retarde de 6 à 12 mois l’entrée en production des régimes si planté trop près des couronnes.' },
    ],
    technicalTip:
      'Associer soja/arachide/niébé les années 1–2 pour la trésorerie, puis installer Pueraria en couverture permanente dès l’année 3.',
  },
  cacao: {
    spacingMeters: '3 m × 3 m',
    usableInterrowPercent: 45,
    intercropWindowYears: 'Années 1 à 3 (phase d’ombrage juvénile)',
    trunkClearanceMeters: 0.8,
    fertilizerSavingsPercent: 35,
    preferredLegumes: ['pois_angole', 'niebe', 'soja', 'arachide'],
    greenManures: [
      {
        name: 'Gliricidia / Albizia',
        latinName: 'Gliricidia sepium',
        nitrogenFixationKgHa: '100–150 kg N/ha',
        role: 'Arbre d’ombrage fixateur d’azote qui protège les cacaoyers du stress thermique et des mirides.',
      },
    ],
    avoidUnderTree: [
      { cropName: 'Cultures de plein soleil concurrentes (Maïs dense non écarté)', reason: 'Compétition hydrique en saison sèche si planté à moins de 80 cm du jeune cacaoyer.' },
    ],
    technicalTip:
      'Combo gagnant en agroforesterie cacaoyère : Banane plantain (ombrage temporaire rentable dès 11 mois) + Pois d’Angole ou Niébé dans l’interligne + arbres forestiers/fruitiers d’ombrage permanent.',
  },
  cafe: {
    spacingMeters: '2,5 m × 2,5 m',
    usableInterrowPercent: 45,
    intercropWindowYears: 'Années 1 à 3',
    trunkClearanceMeters: 0.8,
    fertilizerSavingsPercent: 30,
    preferredLegumes: ['soja', 'niebe', 'pois_angole', 'arachide'],
    greenManures: [
      {
        name: 'Leucaena / Gliricidia',
        latinName: 'Leucaena leucocephala',
        nitrogenFixationKgHa: '120–180 kg N/ha',
        role: 'Ombrage léger (30 %) idéal pour la qualité aromatique du café et paillage azoté.',
      },
    ],
    avoidUnderTree: [
      { cropName: 'Sorgho / Graminées allélopathiques', reason: 'Concurrence racinaire superficielle et frein à la croissance des jeunes caféiers.' },
    ],
    technicalTip:
      'Le pois d’Angole et le soja enrichissent la couche arable pendant les 3 premières années ; passer ensuite au paillage de feuilles d’arbres d’ombrage.',
  },
  hevea: {
    spacingMeters: '7 m × 3 m (allées de 7 m)',
    usableInterrowPercent: 60,
    intercropWindowYears: 'Années 1 à 5 (avant mise en saignée)',
    trunkClearanceMeters: 1.2,
    fertilizerSavingsPercent: 35,
    preferredLegumes: ['soja', 'arachide', 'niebe', 'pois_angole'],
    greenManures: [
      {
        name: 'Pueraria phaseoloides',
        latinName: 'Pueraria phaseoloides',
        nitrogenFixationKgHa: '120–180 kg N/ha',
        role: 'Accélère la croissance de circonférence du tronc d’hévéa (saignée avancée de 6–12 mois).',
      },
    ],
    avoidUnderTree: [
      { cropName: 'Igname / Manioc trop proches de la ligne', reason: 'Risque de pourridié blanc (Fomes) si des résidus ligneux ou blessures racinaires s’accumulent.' },
    ],
    technicalTip:
      'Les larges allées de 7 m de l’hévéa sont parfaites pour 4 à 5 campagnes de soja, niébé ou arachide, accélérant même la croissance des troncs grâce au sarclage.',
  },
  njansan: {
    spacingMeters: '10 m × 10 m',
    usableInterrowPercent: 65,
    intercropWindowYears: 'Années 1 à 5',
    trunkClearanceMeters: 1.5,
    fertilizerSavingsPercent: 35,
    preferredLegumes: ['soja', 'niebe', 'arachide', 'pois_angole'],
    greenManures: [
      {
        name: 'Mucuna / Pueraria',
        latinName: 'Pueraria phaseoloides',
        nitrogenFixationKgHa: '110–160 kg N/ha',
        role: 'Protège le sol forestier et enrichit la litière sous jeune njansan.',
      },
    ],
    avoidUnderTree: [
      { cropName: 'Brûlis de nettoyage', reason: 'Détruit la microfaune forestière essentielle au njansan.' },
    ],
    technicalTip:
      'Le njansan est un arbre d’agroforesterie remarquable : associer soja/niébé les 4 premières années, puis cacao ou taro/gingembre sous son ombrage léger.',
  },
  bobimbi: {
    spacingMeters: '8 m × 8 m',
    usableInterrowPercent: 60,
    intercropWindowYears: 'Années 1 à 4',
    trunkClearanceMeters: 1.2,
    fertilizerSavingsPercent: 30,
    preferredLegumes: ['soja', 'niebe', 'pois_angole', 'arachide'],
    greenManures: [
      {
        name: 'Pueraria / Mucuna',
        latinName: 'Mucuna pruriens',
        nitrogenFixationKgHa: '100–150 kg N/ha',
        role: 'Enrichissement azoté naturel en système agroforestier.',
      },
    ],
    avoidUnderTree: [
      { cropName: 'Cultures exigeantes en plein soleil après An 4', reason: 'Baisse progressive de luminosité.' },
    ],
    technicalTip:
      'Associer légumineuses en début de plantation puis cultures tolérantes à la mi-ombre (gingembre, curcuma, taro).',
  },
  banane_plantain: {
    spacingMeters: '3 m × 2,5 m ou 3 m × 3 m',
    usableInterrowPercent: 45,
    intercropWindowYears: 'Mois 1 à 7 (avant fermeture du feuillage)',
    trunkClearanceMeters: 0.7,
    fertilizerSavingsPercent: 25,
    preferredLegumes: ['niebe', 'soja', 'arachide'],
    greenManures: [
      {
        name: 'Crotalaire',
        latinName: 'Crotalaria juncea',
        nitrogenFixationKgHa: '80–120 kg N/ha',
        role: 'Casse le cycle des nématodes (Radopholus similis) qui attaquent les bananiers.',
      },
    ],
    avoidUnderTree: [
      { cropName: 'Autres cultures sensibles aux nématodes (Tomate, Pomme de terre)', reason: 'Multiplication croisée des nématodes racinaires.' },
    ],
    technicalTip:
      'Semer niébé ou soja dès la plantation des rejets : récolte en 75–90 jours avant que les feuilles de bananier ne ferment l’interligne, tout en nourrissant le sol en azote.',
  },
  banane: {
    spacingMeters: '2,5 m × 2,5 m',
    usableInterrowPercent: 40,
    intercropWindowYears: 'Mois 1 à 6',
    trunkClearanceMeters: 0.7,
    fertilizerSavingsPercent: 25,
    preferredLegumes: ['niebe', 'soja', 'arachide'],
    greenManures: [
      {
        name: 'Crotalaire',
        latinName: 'Crotalaria juncea',
        nitrogenFixationKgHa: '80–120 kg N/ha',
        role: 'Assainissement anti-nématodes et fixation d’azote.',
      },
    ],
    avoidUnderTree: [
      { cropName: 'Solanacées sensibles aux nématodes', reason: 'Pression parasitaire partagée sur le système racinaire.' },
    ],
    technicalTip:
      'Un cycle rapide de niébé ou soja en démarrage couvre le sol nu et limite les adventices jusqu’au développement complet des bananiers.',
  },
  papaye_solo: {
    spacingMeters: '2,5 m × 2,5 m',
    usableInterrowPercent: 50,
    intercropWindowYears: 'Mois 1 à 8',
    trunkClearanceMeters: 0.8,
    fertilizerSavingsPercent: 25,
    preferredLegumes: ['arachide', 'niebe', 'soja'],
    greenManures: [
      {
        name: 'Arachide pérenne / Dolique',
        latinName: 'Lablab purpureus',
        nitrogenFixationKgHa: '70–110 kg N/ha',
        role: 'Paillage vivant gardant la fraîcheur sans engorger le collet du papayer.',
      },
    ],
    avoidUnderTree: [
      { cropName: 'Cucurbitacées (Pastèque, Melon) en proximité immédiate', reason: 'Partagent certains virus transmis par pucerons (PRSV / mosaïques) et pucerons vecteurs.' },
    ],
    technicalTip:
      'Intercaler arachide ou niébé nain durant les 6 premiers mois génère un cash-flow immédiat avant la première récolte de papayes au mois 9.',
  },
  moringa: {
    spacingMeters: '3 m × 3 m (arbres) ou 1 m × 1 m (haies)',
    usableInterrowPercent: 55,
    intercropWindowYears: 'Toute l’année (culture en couloirs / alley cropping)',
    trunkClearanceMeters: 0.6,
    fertilizerSavingsPercent: 30,
    preferredLegumes: ['niebe', 'soja', 'arachide', 'pois_angole'],
    greenManures: [
      {
        name: 'Litière de Moringa + Niébé',
        latinName: 'Moringa oleifera + Vigna unguiculata',
        nitrogenFixationKgHa: '60–100 kg N/ha',
        role: 'Double fertilisation : zéatine biostimulante du moringa + azote symbiotique du niébé.',
      },
    ],
    avoidUnderTree: [
      { cropName: 'Cultures exigeant des sols gorgés d’eau (Riz inondé)', reason: 'Le moringa pourrit immédiatement en sol asphyxiant.' },
    ],
    technicalTip:
      'En culture en couloirs (haies de Moringa tous les 4–6 m), les allées cultivées en soja, niébé ou maraîchage bénéficient d’un microclimat brise-vent et d’un feuillage très riche en minéraux.',
  },
  poivre_noir: {
    spacingMeters: '2,5 m × 2,5 m (sur tuteurs vivants)',
    usableInterrowPercent: 45,
    intercropWindowYears: 'Années 1 à 3 (et sous-étage permanent)',
    trunkClearanceMeters: 0.7,
    fertilizerSavingsPercent: 30,
    preferredLegumes: ['arachide', 'niebe', 'soja'],
    greenManures: [
      {
        name: 'Gliricidia sepium (tuteur vivant)',
        latinName: 'Gliricidia sepium',
        nitrogenFixationKgHa: '100–140 kg N/ha',
        role: 'Sert à la fois de tuteur vivant au poivrier, d’ombrage réglable et de fixateur d’azote !',
      },
    ],
    avoidUnderTree: [
      { cropName: 'Plantes hôtes de Phytophthora capsici (Piment, Tomate)', reason: 'Risque critique de pourriture du pied du poivrier.' },
    ],
    technicalTip:
      'Plantez le poivrier sur tuteurs vivants légumineux (Gliricidia, Erythrina) et couvrez les allées avec de l’arachide ou du soja les 2 premières années.',
  },
  pitaya: {
    spacingMeters: '3 m × 3 m (poteaux)',
    usableInterrowPercent: 50,
    intercropWindowYears: 'Années 1 à 2',
    trunkClearanceMeters: 0.8,
    fertilizerSavingsPercent: 25,
    preferredLegumes: ['arachide', 'niebe', 'pois_chiche'],
    greenManures: [
      {
        name: 'Dolique (Lablab)',
        latinName: 'Lablab purpureus',
        nitrogenFixationKgHa: '70–100 kg N/ha',
        role: 'Couverture légère tolérante à la chaleur entre les poteaux.',
      },
    ],
    avoidUnderTree: [
      { cropName: 'Cultures très arrosées à forte humidité stagnante', reason: 'Favorise la pourriture bactérienne (Erwinia) des raquettes de pitaya.' },
    ],
    technicalTip:
      'Privilégier des légumineuses sobres en eau (niébé, arachide, pois chiche) dans les allées ensoleillées entre les tuteurs.',
  },
  passion_fruit: {
    spacingMeters: '3 m × 3 m (treillis)',
    usableInterrowPercent: 50,
    intercropWindowYears: 'Mois 1 à 9',
    trunkClearanceMeters: 0.8,
    fertilizerSavingsPercent: 25,
    preferredLegumes: ['soja', 'niebe', 'arachide'],
    greenManures: [
      {
        name: 'Crotalaire',
        latinName: 'Crotalaria juncea',
        nitrogenFixationKgHa: '80–120 kg N/ha',
        role: 'Réduit les nématodes et limite la fusariose du collet.',
      },
    ],
    avoidUnderTree: [
      { cropName: 'Cucurbitacées & Papaye en contact direct', reason: 'Partage de pucerons vecteurs de viroses (woodiness virus).' },
    ],
    technicalTip:
      'Installer une bande de soja ou niébé entre les rangées de treillis et placer 2 ruches à proximité pour doper la pollinisation.',
  },
  jatropha: {
    spacingMeters: '3 m × 2 m (ou haie vive périphérique)',
    usableInterrowPercent: 55,
    intercropWindowYears: 'Années 1 à 3',
    trunkClearanceMeters: 1.0,
    fertilizerSavingsPercent: 25,
    preferredLegumes: ['niebe', 'arachide', 'soja', 'pois_angole'],
    greenManures: [
      {
        name: 'Stylosanthes / Mucuna',
        latinName: 'Stylosanthes guianensis',
        nitrogenFixationKgHa: '70–110 kg N/ha',
        role: 'Restaure les sols dégradés où le jatropha est implanté.',
      },
    ],
    avoidUnderTree: [
      { cropName: 'Légumes-feuilles consommés crus collés à la haie', reason: 'Les graines et la sève de jatropha sont toxiques : maintenir une zone tampon propre.' },
    ],
    technicalTip:
      'Idéal en haie vive anti-divagation autour des parcelles (les ruminants ne le broutent pas) tout en cultivant des légumineuses dans les allées.',
  },
  raisin: {
    spacingMeters: '3 m × 1,5 m (palissage)',
    usableInterrowPercent: 45,
    intercropWindowYears: 'Années 1 à 2',
    trunkClearanceMeters: 0.8,
    fertilizerSavingsPercent: 20,
    preferredLegumes: ['pois_chiche', 'niebe', 'soja'],
    greenManures: [
      {
        name: 'Trèfle / Vesce / Crotalaire',
        latinName: 'Crotalaria juncea',
        nitrogenFixationKgHa: '60–100 kg N/ha',
        role: 'Enherbement maîtrisé des inter-rangs sans excès d’humidité foliaire.',
      },
    ],
    avoidUnderTree: [
      { cropName: 'Cultures créant une forte humidité ambiante (Riz, Taro)', reason: 'Favorise l’oïdium et le mildiou de la vigne.' },
    ],
    technicalTip:
      'Semer du pois chiche ou du niébé sobre en eau dans les inter-rangs les deux premières années sans arroser le feuillage de la vigne.',
  },
  ananas: {
    spacingMeters: 'Double rangs espacés de 1,2 m',
    usableInterrowPercent: 30,
    intercropWindowYears: 'En rotation ou en bandes intercalaires sous jeunes arbres',
    trunkClearanceMeters: 0.6,
    fertilizerSavingsPercent: 20,
    preferredLegumes: ['niebe', 'pois_angole', 'soja'],
    greenManures: [
      {
        name: 'Crotalaire (Crotalaria juncea)',
        latinName: 'Crotalaria juncea',
        nitrogenFixationKgHa: '80–120 kg N/ha',
        role: 'Piège redoutable contre les nématodes de l’ananas en pré-plantation ou bande tampon.',
      },
    ],
    avoidUnderTree: [
      { cropName: 'Tomate / Banane juste avant sans coupure légumineuse', reason: 'Nématodes à galles partagés.' },
    ],
    technicalTip:
      'L’ananas fonctionne très bien en bande sous jeunes cocotiers/palmiers ou en rotation stricte avec Crotalaire / Pois d’Angole pour casser les nématodes.',
  },
};

const LEGUME_DETAILS: Record<
  string,
  {
    nitrogenFixationKgHa: [number, number];
    cycleMonths: string;
    soilScores: Record<SoilType, number>;
    benefitSummary: string;
    soilWarnings?: Partial<Record<SoilType, string>>;
  }
> = {
  soja: {
    nitrogenFixationKgHa: [60, 100],
    cycleMonths: '3–4 mois',
    soilScores: { limoneux: 95, 'franco-sableux': 90, sableux: 78, argileux: 75, latéritique: 62 },
    benefitSummary:
      'Fixation élevée d’azote (+60 à 100 kg N/ha), débouché industriel/provenderie très liquide et paillis de fanes riche en azote.',
    soilWarnings: {
      latéritique: 'Inoculer les graines au Rhizobium (Bradyrhizobium) et apporter un léger phosphore/compost sur sol latéritique acide.',
    },
  },
  niebe: {
    nitrogenFixationKgHa: [45, 80],
    cycleMonths: '2,5–3 mois',
    soilScores: { sableux: 95, 'franco-sableux': 94, limoneux: 88, latéritique: 84, argileux: 58 },
    benefitSummary:
      'Ultra-rustique et rapide (70–85 jours), couvre vite le sol contre les mauvaises herbes, résiste à la sécheresse et enrichit durablement la parcelle.',
    soilWarnings: {
      argileux: 'Prévoir un léger billonnage sur sol argileux pour éviter l’engorgement racinaire.',
    },
  },
  arachide: {
    nitrogenFixationKgHa: [40, 70],
    cycleMonths: '3–3,5 mois',
    soilScores: { sableux: 96, 'franco-sableux': 94, limoneux: 85, latéritique: 74, argileux: 32 },
    benefitSummary:
      'Excellent tapis couvre-sol, fanes très prisées comme fourrage premium et très bonne rentabilité en sols légers.',
    soilWarnings: {
      argileux: 'Déconseillée en sol argileux lourd (arrachage difficile et pertes de gousses) : privilégiez le Soja ou le Pois d’Angole.',
    },
  },
  pois_angole: {
    nitrogenFixationKgHa: [80, 150],
    cycleMonths: '5–8 mois (semi-pérenne 2–3 ans)',
    soilScores: { latéritique: 95, 'franco-sableux': 92, limoneux: 90, sableux: 86, argileux: 68 },
    benefitSummary:
      'Champion de la régénération des sols : racines pivotantes profondes décompactant la latérite, brise-vent, ombrage léger pour jeunes cacaoyers/caféiers et jusqu’à 150 kg N/ha.',
  },
  pois_chiche: {
    nitrogenFixationKgHa: [40, 65],
    cycleMonths: '3–4 mois',
    soilScores: { limoneux: 88, 'franco-sableux': 86, sableux: 80, latéritique: 68, argileux: 55 },
    benefitSummary:
      'Légumineuse de niche très sobre en eau, adaptée aux zones sahéliennes/fraîches ou en décrue sous jeunes vergers.',
  },
};

// ============================================================================
// 2. DYNAMIQUE DES "3 SŒURS" (TUTEUR + GRIMPANTE AZOTE + COUVRE-SOL COURGE)
// ============================================================================

export const THREE_SISTERS_ROLE_META: Record<
  ThreeSistersRole,
  { label: string; icon: string; stratum: string; traditionalReference: string; summary: string }
> = {
  tutor: {
    label: 'Sœur 1 — Tuteur (Strate haute)',
    icon: '🌽',
    stratum: 'Strate haute (1,8 – 3 m)',
    traditionalReference: 'Maïs (Zea mays) — ou Sorgho / Mil en zone sèche',
    summary: 'Fournit un tuteur vertical robuste à la plante grimpante, capte le plein soleil et joue le rôle de brise-vent.',
  },
  climber_nitrogen: {
    label: 'Sœur 2 — Grimpante & Azote (Strate médiane)',
    icon: '🫘',
    stratum: 'Strate intermédiaire (grimpante / volubile)',
    traditionalReference: 'Haricot grimpant / Niébé rampant-volubile (Vigna unguiculata) / Dolique (Lablab)',
    summary: 'Grimpe sur la tige du tuteur et fixe l’azote atmosphérique (Rhizobium) pour nourrir naturellement toute la guilde.',
  },
  ground_cover: {
    label: 'Sœur 3 — Couvre-sol type Courge (Strate basse)',
    icon: '🎃',
    stratum: 'Strate rampante (paillis vivant)',
    traditionalReference: 'Courge / Potiron / Pistache-courge Egusi / Pastèque / Patate douce',
    summary: 'Ses larges feuilles ombragent le sol, réduisent l’évaporation de 30–40 %, étouffent les mauvaises herbes et protègent les racines.',
  },
};

const THREE_SISTERS_CATALOG: Record<string, Array<{ role: ThreeSistersRole; mechanism: string; isPrimaryArchetype: boolean; note?: string }>> = {
  mais: [
    {
      role: 'tutor',
      isPrimaryArchetype: true,
      mechanism: 'Archétype n°1 des 3 Sœurs : tige rigide idéale comme tuteur vivant pour niébé volubile ou haricot grimpant.',
    },
  ],
  sorgho: [
    {
      role: 'tutor',
      isPrimaryArchetype: true,
      mechanism: 'Variante sahélienne / sèche de la Sœur 1 : tige haute et résistante au stress hydrique servant de tuteur au niébé.',
      note: 'Semer le niébé 2–3 semaines après le sorgho pour éviter toute concurrence initiale.',
    },
  ],
  mil: [
    {
      role: 'tutor',
      isPrimaryArchetype: false,
      mechanism: 'Tuteur léger pour zones très arides/sableuses en association classique Mil + Niébé + Pastèque/Courge.',
    },
  ],
  pois_angole: [
    {
      role: 'tutor',
      isPrimaryArchetype: false,
      mechanism: 'Tuteur ligneux semi-pérenne (2–3 m) capable de soutenir igname ou haricot grimpant tout en fixant l’azote.',
    },
    {
      role: 'climber_nitrogen',
      isPrimaryArchetype: false,
      mechanism: 'Légumineuse fixatrice d’azote (+80 à 150 kg N/ha) en variante arbustive des 3 Sœurs.',
    },
  ],
  canne_sucre: [
    {
      role: 'tutor',
      isPrimaryArchetype: false,
      mechanism: 'Tuteur et brise-vent en bordure de parcelle pour légumineuses volubiles en démarrage.',
    },
  ],
  niebe: [
    {
      role: 'climber_nitrogen',
      isPrimaryArchetype: true,
      mechanism: 'Archétype africain de la Sœur 2 : les variétés rampantes/volubiles grimpent sur le maïs/sorgho et fixent +45 à 80 kg N/ha.',
    },
  ],
  soja: [
    {
      role: 'climber_nitrogen',
      isPrimaryArchetype: true,
      mechanism: 'Variante productive de la Sœur 2 : forte fixation symbiotique d’azote (+60 à 100 kg N/ha) en inter-rang de maïs.',
      note: 'Port érigé à semi-volubile : semer en bandes alternées (2 rangs maïs / 2 rangs soja) pour garder la lumière.',
    },
  ],
  arachide: [
    {
      role: 'climber_nitrogen',
      isPrimaryArchetype: false,
      mechanism: 'Fixe l’azote (+40–70 kg N/ha) et assure une couverture basse entre les rangs de maïs ou sorgho.',
      note: 'Ne grimpe pas : joue un rôle hybride fixateur d’azote + couvre-sol léger.',
    },
  ],
  pois_chiche: [
    {
      role: 'climber_nitrogen',
      isPrimaryArchetype: false,
      mechanism: 'Légumineuse fixatrice d’azote sobre en eau pour variante sahélienne/fraîche.',
    },
  ],
  igname: [
    {
      role: 'climber_nitrogen',
      isPrimaryArchetype: false,
      mechanism: 'Liane grimpante valorisant naturellement les tiges sèches ou vivantes de maïs/sorgho comme tuteurs.',
      note: 'L’igname ne fixe pas d’azote : associer impérativement du niébé ou du pois d’Angole au pied des buttes.',
    },
  ],
  pasteque: [
    {
      role: 'ground_cover',
      isPrimaryArchetype: true,
      mechanism: 'Cucurbitacée couvre-sol phare du catalogue (famille des courges) : feuillage étalé limitant l’évaporation et les adventices sous le maïs.',
    },
  ],
  melon_charentais: [
    {
      role: 'ground_cover',
      isPrimaryArchetype: true,
      mechanism: 'Cucurbitacée rampante (famille des courges) formant un paillis vivant à haute valeur marchande.',
      note: 'Espacer les rangs de maïs (1,2 m) pour garantir l’aération du melon et éviter l’oïdium.',
    },
  ],
  'patate-douce-orange': [
    {
      role: 'ground_cover',
      isPrimaryArchetype: true,
      mechanism: 'Couvre-sol dense par excellence en Afrique tropicale : tapis foliaire rapide protégeant l’humidité du sol sous maïs et niébé.',
    },
  ],
  patate_feuille: [
    {
      role: 'ground_cover',
      isPrimaryArchetype: false,
      mechanism: 'Couvre-sol continu récolté en feuilles tout au long du cycle du maïs.',
    },
  ],
};

// ============================================================================
// 3. RELATIONS COMPAGNES & CONCURRENTES (COUVERTURE DU CATALOGUE VÉGÉTAL)
// ============================================================================

interface RawCompanionRule {
  companions: Array<{ cropId: string; cropName?: string; benefitType: BenefitType; reason: string; isExternalReference?: boolean }>;
  competitors: Array<{ cropId: string; cropName?: string; severity: 'high' | 'medium'; reason: string; mitigation: string }>;
}

const SPECIFIC_RULES: Record<string, RawCompanionRule> = {
  mais: {
    companions: [
      { cropId: 'niebe', benefitType: 'nitrogen', reason: 'Fixe 45–80 kg N/ha et grimpe sur les tiges (dynamique 3 Sœurs).' },
      { cropId: 'soja', benefitType: 'nitrogen', reason: 'Enrichit le sol en azote (+60–100 kg N/ha) en bandes alternées 2:2.' },
      { cropId: 'pasteque', benefitType: 'weed_suppression', reason: 'Couvre-sol cucurbitacée qui bloque les adventices et garde l’humidité (3 Sœurs).' },
      { cropId: 'arachide', benefitType: 'nitrogen', reason: 'Fixation d’azote et couverture basse en interligne.' },
      { cropId: 'patate-douce-orange', benefitType: 'weed_suppression', reason: 'Tapis vivant dense conservant la fraîcheur du sol.' },
      { cropId: 'courge_locale', cropName: 'Courge / Potiron / Egusi', benefitType: 'weed_suppression', reason: 'Archétype Sœur 3 : larges feuilles coupe-évaporation et dissuasion des ravageurs.', isExternalReference: true },
    ],
    competitors: [
      { cropId: 'sorgho', severity: 'medium', reason: 'Forte concurrence azote/eau (même famille Poaceae) et ravageurs foreurs communs (Sesamia, Busseola).', mitigation: 'Ne pas mélanger sur le même lot ; séparer par une bande de niébé ou soja.' },
      { cropId: 'tomate-contre-saison', severity: 'medium', reason: 'Partage la noctuelle de la tomate / chenille de l’épi (Helicoverpa armigera).', mitigation: 'Éloigner les lots ou intercaler oignon/ail en barrière répulsive.' },
      { cropId: 'canne_sucre', severity: 'medium', reason: 'Double épuisement en azote et foreurs de tiges communs.', mitigation: 'Prévoir une rotation légumineuse entre les deux.' },
    ],
  },
  sorgho: {
    companions: [
      { cropId: 'niebe', benefitType: 'nitrogen', reason: 'Association sahélienne historique : réduit les attaques de Striga et fixe l’azote.' },
      { cropId: 'arachide', benefitType: 'nitrogen', reason: 'Complémentarité racinaire et réduction du ruissellement.' },
      { cropId: 'pasteque', benefitType: 'weed_suppression', reason: 'Couvre-sol adapté aux zones sèches (3 Sœurs sahéliennes).' },
      { cropId: 'oseille_guinee', benefitType: 'pollination', reason: 'Association traditionnelle en bordure, valorise la fin des pluies et attire les auxiliaires.' },
    ],
    competitors: [
      { cropId: 'mais', severity: 'medium', reason: 'Même famille Poaceae : foreurs de tiges partagés et forte compétition hydrique.', mitigation: 'Allouer des lots distincts.' },
      { cropId: 'tomate-contre-saison', severity: 'high', reason: 'Effet allélopathique (sorgoléone racinaire) freinant les jeunes plants sensibles.', mitigation: 'Respecter un délai ou une culture tampon de légumineuse après le sorgho.' },
      { cropId: 'oignon-contre-saison', severity: 'medium', reason: 'Les résidus racinaires de sorgho inhibent la levée des bulbes sensibles.', mitigation: 'Composter les résidus et cultiver sur un lot séparé.' },
    ],
  },
  mil: {
    companions: [
      { cropId: 'niebe', benefitType: 'nitrogen', reason: 'Association emblématique du Sahel : le niébé nourrit le mil et freine le Striga.' },
      { cropId: 'arachide', benefitType: 'nitrogen', reason: 'Stabilise les sols sableux et enrichit la fertilité azotée.' },
      { cropId: 'oseille_guinee', benefitType: 'pollination', reason: 'Brise-vent léger et revenu complémentaire sans forte concurrence.' },
      { cropId: 'pasteque', benefitType: 'weed_suppression', reason: 'Couvre-sol résistant à la chaleur sur sols sableux.' },
    ],
    competitors: [
      { cropId: 'riz', severity: 'high', reason: 'Exigences hydriques totalement opposées (sol filtrant sec vs bas-fond humide).', mitigation: 'Zoner le mil sur plateau sableux et le riz en bas-fond.' },
      { cropId: 'mais', severity: 'medium', reason: 'Compétition directe sur les nutriments (Poaceae).', mitigation: 'Alterner avec du niébé ou de l’arachide.' },
    ],
  },
  'tomate-contre-saison': {
    companions: [
      { cropId: 'oignon-contre-saison', benefitType: 'pest_repellent', reason: 'Les composés soufrés de l’oignon repoussent pucerons, mouches blanches et acariens.' },
      { cropId: 'ail-contre-saison', benefitType: 'pest_repellent', reason: 'Action antifongique et répulsive naturelle contre les ravageurs de la tomate.' },
      { cropId: 'amarante', benefitType: 'weed_suppression', reason: 'Couvre le sol entre les planches et offre un revenu dès 30 jours.' },
      { cropId: 'niebe', benefitType: 'nitrogen', reason: 'Excellent précédent cultural (rotation) cassant le cycle des nématodes et rechargeant en azote.' },
      { cropId: 'basilic_tagetes', cropName: 'Basilic & Œillet d’Inde (Tagètes)', benefitType: 'pest_repellent', reason: 'Les tagètes sécrètent des thiophènes nématicides et le basilic repousse les mouches blanches.', isExternalReference: true },
    ],
    competitors: [
      { cropId: 'pommeDeTerre', severity: 'high', reason: 'Même famille Solanaceae : transmission rapide du mildiou (Phytophthora), du flétrissement bactérien et des nématodes.', mitigation: 'Séparer les lots de > 30 m et ne jamais les faire se succéder.' },
      { cropId: 'piment', severity: 'high', reason: 'Même famille Solanaceae : partage virus (TYLCV), acariens, Tuta absoluta et flétrissement bactérien.', mitigation: 'Séparer par une bande d’oignon, maïs ou gombo.' },
      { cropId: 'aubergine_africaine', severity: 'high', reason: 'Même famille Solanaceae : nématodes à galles et flétrissement bactérien communs.', mitigation: 'Rotation obligatoire avec légumineuse (niébé/soja) ou alliacée.' },
      { cropId: 'grande_morelle', severity: 'high', reason: 'Solanacée partageant les mêmes virus et maladies du sol.', mitigation: 'Ne pas installer sur la même planche.' },
      { cropId: 'fraise', severity: 'medium', reason: 'Risque croisé de verticilliose (Verticillium dahliae).', mitigation: 'Isoler les planches de fraises sur un lot indépendant.' },
    ],
  },
  piment: {
    companions: [
      { cropId: 'oignon', benefitType: 'pest_repellent', reason: 'Répulsif soufré contre les pucerons et thrips vecteurs de viroses.' },
      { cropId: 'ail', benefitType: 'pest_repellent', reason: 'Limite les attaques fongiques (anthracnose) et acariens.' },
      { cropId: 'gombo', benefitType: 'shade_microclimate', reason: 'En bordure, crée un léger brise-vent qui stabilise l’humidité autour des fleurs de piment.' },
      { cropId: 'niebe', benefitType: 'nitrogen', reason: 'Fixe l’azote en rotation ou en bordure sans ombrager le piment.' },
    ],
    competitors: [
      { cropId: 'tomate-contre-saison', severity: 'high', reason: 'Solanacées concurrentes : virus, thrips et flétrissement bactérien partagés.', mitigation: 'Séparer physiquement les parcelles.' },
      { cropId: 'pommeDeTerre', severity: 'high', reason: 'Solanacées partageant mildiou et nématodes.', mitigation: 'Éviter toute proximité et succession directe.' },
      { cropId: 'poivre_noir', severity: 'high', reason: 'Sensibilité partagée à Phytophthora capsici (pourriture du pied).', mitigation: 'Ne jamais planter de piment en sous-étage de poivrier.' },
    ],
  },
  oignon: {
    companions: [
      { cropId: 'tomate-contre-saison', benefitType: 'pest_repellent', reason: 'Protège la tomate contre les pucerons et acariens tout en valorisant les bords de planches.' },
      { cropId: 'piment', benefitType: 'pest_repellent', reason: 'Réduit la pression des ravageurs piqueurs-suceurs.' },
      { cropId: 'fraise', benefitType: 'pest_repellent', reason: 'Aide à réduire la pourriture grise (Botrytis) et les acariens.' },
      { cropId: 'amarante', benefitType: 'root_complementarity', reason: 'Exploitation complémentaire des horizons du sol.' },
    ],
    competitors: [
      { cropId: 'niebe', severity: 'high', reason: 'Les exsudats soufrés des alliacées inhibent les bactéries Rhizobium fixatrices d’azote des légumineuses.', mitigation: 'Utiliser le niébé en rotation (2e cycle après récolte de l’oignon), jamais mélangé sur la même planche.' },
      { cropId: 'soja', severity: 'high', reason: 'Inhibition de la nodulation du soja par les composés soufrés de l’oignon.', mitigation: 'Cultiver sur des lots séparés.' },
      { cropId: 'arachide', severity: 'medium', reason: 'Inhibition partielle des nodules racinaires des légumineuses.', mitigation: 'Alterner dans le temps plutôt que dans le même sillon.' },
      { cropId: 'ail', severity: 'medium', reason: 'Même famille Alliacées : multiplication des thrips et de la pourriture blanche.', mitigation: 'Ne pas faire se succéder oignon et ail.' },
    ],
  },
  'oignon-contre-saison': {
    companions: [
      { cropId: 'tomate-contre-saison', benefitType: 'pest_repellent', reason: 'Synergie maraîchère de contre-saison : action répulsive mutuelle contre les ravageurs.' },
      { cropId: 'piment', benefitType: 'pest_repellent', reason: 'Barrière aromatique contre les ravageurs.' },
      { cropId: 'fraise', benefitType: 'pest_repellent', reason: 'Protection antifongique en bordure de planches.' },
    ],
    competitors: [
      { cropId: 'niebe', severity: 'high', reason: 'Inhibition des bactéries fixatrices d’azote (Rhizobium) si plantés côte à côte.', mitigation: 'Utiliser le niébé uniquement en 2e cycle (rotation après récolte).' },
      { cropId: 'soja', severity: 'high', reason: 'Exsudats soufrés freinant la nodulation du soja.', mitigation: 'Lots distincts.' },
      { cropId: 'ail-contre-saison', severity: 'medium', reason: 'Thrips et fusariose communs (même famille Alliacées).', mitigation: 'Espacer les planches et varier les rotations.' },
    ],
  },
  ail: {
    companions: [
      { cropId: 'tomate-contre-saison', benefitType: 'pest_repellent', reason: 'L’allicine freine les acariens, pucerons et certains champignons foliaires.' },
      { cropId: 'fraise', benefitType: 'pest_repellent', reason: 'Réduit fortement les attaques d’acariens et de Botrytis.' },
      { cropId: 'pommeDeTerre', benefitType: 'pest_repellent', reason: 'Limite les attaques de pucerons et doryphores.' },
    ],
    competitors: [
      { cropId: 'niebe', severity: 'high', reason: 'Freine la fixation symbiotique de l’azote des légumineuses.', mitigation: 'Planter sur des planches séparées.' },
      { cropId: 'soja', severity: 'high', reason: 'Inhibe les Rhizobium du soja.', mitigation: 'Séparer les lots.' },
      { cropId: 'oignon', severity: 'medium', reason: 'Mêmes ravageurs (thrips) et pourriture blanche du sol.', mitigation: 'Éviter la proximité et la succession directe.' },
    ],
  },
  'ail-contre-saison': {
    companions: [
      { cropId: 'tomate-contre-saison', benefitType: 'pest_repellent', reason: 'Barrière naturelle anti-acariens et antifongique.' },
      { cropId: 'fraise', benefitType: 'pest_repellent', reason: 'Protection sanitaire en bordure.' },
    ],
    competitors: [
      { cropId: 'niebe', severity: 'high', reason: 'Inhibition de la fixation d’azote par les composés soufrés.', mitigation: 'Réserver aux rotations différées.' },
      { cropId: 'soja', severity: 'high', reason: 'Inhibition des nodules de soja.', mitigation: 'Séparer les parcelles.' },
      { cropId: 'oignon-contre-saison', severity: 'medium', reason: 'Thrips et maladies de bulbes partagés.', mitigation: 'Alterner avec une autre famille botanique.' },
    ],
  },
  soja: {
    companions: [
      { cropId: 'anacarde_benin', benefitType: 'nitrogen', reason: 'Intercalaire roi sous jeunes vergers : fixe +60–100 kg N/ha et finance l’entretien.' },
      { cropId: 'mangue-contre-saison', benefitType: 'nitrogen', reason: 'Enrichit le verger en azote pendant les 4 premières années.' },
      { cropId: 'avocat', benefitType: 'nitrogen', reason: 'Fixe l’azote en semis direct entre les rangées.' },
      { cropId: 'mais', benefitType: 'nitrogen', reason: 'Association céréale-légumineuse équilibrée (bandes alternées).' },
      { cropId: 'manioc', benefitType: 'nitrogen', reason: 'Valorise les interlignes du manioc durant les 3 premiers mois.' },
    ],
    competitors: [
      { cropId: 'oignon', severity: 'high', reason: 'Les alliacées inhibent la symbiose Rhizobium du soja.', mitigation: 'Ne pas associer sur la même planche.' },
      { cropId: 'ail', severity: 'high', reason: 'Freine la formation des nodosités azotées.', mitigation: 'Séparer les lots.' },
      { cropId: 'niebe', severity: 'medium', reason: 'Deux légumineuses en mélange n’optimisent pas l’azote et partagent les punaises des gousses.', mitigation: 'Alterner ou associer chacune avec une céréale ou un arbre.' },
    ],
  },
  niebe: {
    companions: [
      { cropId: 'mais', benefitType: 'physical_support', reason: 'Sœur 2 par excellence : grimpe sur le maïs et fixe 45–80 kg N/ha.' },
      { cropId: 'sorgho', benefitType: 'nitrogen', reason: 'Réduit l’infestation du Striga et apporte l’azote au sorgho.' },
      { cropId: 'mil', benefitType: 'nitrogen', reason: 'Synergie sahélienne éprouvée sur sols pauvres.' },
      { cropId: 'pasteque', benefitType: 'weed_suppression', reason: 'Complète la guilde des 3 Sœurs (azote + couvre-sol).' },
      { cropId: 'anacarde_benin', benefitType: 'nitrogen', reason: 'Intercalaire rapide sous jeunes arbres fruitiers.' },
    ],
    competitors: [
      { cropId: 'oignon', severity: 'high', reason: 'Les alliacées freinent les bactéries fixatrices d’azote.', mitigation: 'Placer le niébé en rotation après récolte de l’oignon.' },
      { cropId: 'ail', severity: 'high', reason: 'Inhibition racinaire des nodosités.', mitigation: 'Lots distincts.' },
    ],
  },
  arachide: {
    companions: [
      { cropId: 'anacarde_benin', benefitType: 'nitrogen', reason: 'Couvre le sol sableux sous jeunes anacardiers et fixe +40–70 kg N/ha.' },
      { cropId: 'mais', benefitType: 'nitrogen', reason: 'Fournit de l’azote et valorise l’inter-rang en sols légers.' },
      { cropId: 'manioc', benefitType: 'nitrogen', reason: 'Récoltée à 90 jours avant que le manioc ne ferme la canopée.' },
      { cropId: 'palmier_huile', benefitType: 'nitrogen', reason: 'Revenu rapide années 1–2 dans les jeunes palmeraies.' },
    ],
    competitors: [
      { cropId: 'oignon', severity: 'medium', reason: 'Composés soufrés défavorables à la fixation symbiotique.', mitigation: 'Séparer les planches.' },
      { cropId: 'patate-douce-orange', severity: 'medium', reason: 'Compétition souterraine à la récolte (gousses vs tubercules).', mitigation: 'Cultiver sur des lots séparés.' },
    ],
  },
  pois_angole: {
    companions: [
      { cropId: 'cacao', benefitType: 'shade_microclimate', reason: 'Ombrage léger, brise-vent et fixation massive (+80–150 kg N/ha) pour jeunes cacaoyers.' },
      { cropId: 'cafe', benefitType: 'shade_microclimate', reason: 'Protège les jeunes caféiers et régénère la matière organique.' },
      { cropId: 'anacarde_benin', benefitType: 'nitrogen', reason: 'Décompacte les sols latéritiques grâce à sa racine pivotante profonde.' },
      { cropId: 'mais', benefitType: 'nitrogen', reason: 'Association maïs + pois d’Angole très résiliente en zone sèche.' },
    ],
    competitors: [
      { cropId: 'coton', severity: 'medium', reason: 'Peut héberger la chenille de la capsule (Helicoverpa armigera) si mal surveillé.', mitigation: 'Surveiller la floraison ou préférer le soja près du coton.' },
    ],
  },
  pasteque: {
    companions: [
      { cropId: 'mais', benefitType: 'weed_suppression', reason: 'Sœur 3 : couvre le sol au pied du maïs et réduit l’évaporation de 30–40 %.' },
      { cropId: 'niebe', benefitType: 'nitrogen', reason: 'Le niébé fournit l’azote dont la pastèque a besoin pour grossir ses fruits.' },
      { cropId: 'sorgho', benefitType: 'weed_suppression', reason: 'Guilde 3 Sœurs adaptée aux sols sableux et climats chauds.' },
      { cropId: 'apiculture', benefitType: 'pollination', reason: 'La pollinisation par abeilles augmente le rendement et la régularité des fruits de +25 à +40 %.' },
    ],
    competitors: [
      { cropId: 'melon_charentais', severity: 'high', reason: 'Même famille Cucurbitaceae : oïdium, mouches des fruits (Dacus) et concurrence foliaire.', mitigation: 'Ne pas mélanger sur la même parcelle.' },
      { cropId: 'pommeDeTerre', severity: 'medium', reason: 'Concurrence hydrique intense et maladies fongiques favorisées par le feuillage humide.', mitigation: 'Séparer les lots.' },
      { cropId: 'papaye_solo', severity: 'medium', reason: 'Risque de transmission croisée de virus mosaïques (PRSV) par les pucerons.', mitigation: 'Maintenir une bande brise-vent (maïs/sorgho) entre papayers et cucurbitacées.' },
    ],
  },
  melon_charentais: {
    companions: [
      { cropId: 'mais', benefitType: 'shade_microclimate', reason: 'En bande brise-vent périphérique (et dynamique 3 Sœurs espacée), le maïs protège les fleurs du vent sec.' },
      { cropId: 'niebe', benefitType: 'nitrogen', reason: 'Apport d’azote et couverture en rotation ou bordure.' },
      { cropId: 'apiculture', benefitType: 'pollination', reason: 'Pollinisation entomophile indispensable pour le calibre export du melon.' },
    ],
    competitors: [
      { cropId: 'pasteque', severity: 'high', reason: 'Cucurbitacées concurrentes partageant mouches des fruits et oïdium.', mitigation: 'Séparer les lots.' },
      { cropId: 'pommeDeTerre', severity: 'medium', reason: 'Compétition forte en potassium et humidité excessive.', mitigation: 'Cultiver séparément.' },
    ],
  },
  manioc: {
    companions: [
      { cropId: 'niebe', benefitType: 'nitrogen', reason: 'Récolté en 75–85 jours avant fermeture du manioc tout en fixant l’azote.' },
      { cropId: 'arachide', benefitType: 'nitrogen', reason: 'Couvre le sol pendant la lente installation du manioc (mois 1–3).' },
      { cropId: 'soja', benefitType: 'nitrogen', reason: 'Complémente le manioc pauvre en protéines et limite l’érosion.' },
      { cropId: 'mais', benefitType: 'root_complementarity', reason: 'Association vivrière classique Afrique de l’Ouest (maïs récolté à 3–4 mois, manioc à 9–12 mois).' },
    ],
    competitors: [
      { cropId: 'igname', severity: 'medium', reason: 'Forte concurrence en potassium et charançons/nématodes sur la même butte.', mitigation: 'Réserver des lots distincts.' },
      { cropId: 'avocat', severity: 'high', reason: 'L’arrachage profond du manioc blesse les racines superficielles de l’avocatier.', mitigation: 'Ne pas planter de manioc sous avocatier.' },
      { cropId: 'oignon', severity: 'medium', reason: 'Ombrage et épuisement rapide en potasse nuisibles aux bulbes.', mitigation: 'Séparer les parcelles.' },
    ],
  },
  igname: {
    companions: [
      { cropId: 'mais', benefitType: 'physical_support', reason: 'Les tiges de maïs servent de tuteurs vivants ou secs économiques pour la liane d’igname.' },
      { cropId: 'niebe', benefitType: 'nitrogen', reason: 'Semé en bas de butte, fixe l’azote et protège la butte contre l’érosion.' },
      { cropId: 'gombo', benefitType: 'root_complementarity', reason: 'Association traditionnelle sur les bords de buttes d’igname.' },
      { cropId: 'pois_angole', benefitType: 'physical_support', reason: 'Tuteur arbustif fixateur d’azote.' },
    ],
    competitors: [
      { cropId: 'manioc', severity: 'medium', reason: 'Double forte demande en potassium et concurrence souterraine.', mitigation: 'Faire suivre l’igname par le manioc en année 2 plutôt que de les mélanger.' },
      { cropId: 'patate-douce-orange', severity: 'medium', reason: 'Partage les charançons et nématodes de tubercules.', mitigation: 'Rotation avec une légumineuse.' },
    ],
  },
  'patate-douce-orange': {
    companions: [
      { cropId: 'mais', benefitType: 'weed_suppression', reason: 'Couvre-sol dense en variante africaine des 3 Sœurs.' },
      { cropId: 'niebe', benefitType: 'nitrogen', reason: 'Enrichissement azoté complémentaire.' },
      { cropId: 'gombo', benefitType: 'shade_microclimate', reason: 'Strates foliaires complémentaires.' },
    ],
    competitors: [
      { cropId: 'igname', severity: 'medium', reason: 'Ravageurs de tubercules (charançons Cylas / nématodes).', mitigation: 'Allouer des lots séparés.' },
      { cropId: 'arachide', severity: 'medium', reason: 'Enchevêtrement souterrain compliquant la récolte.', mitigation: 'Ne pas mélanger sur le même billon.' },
    ],
  },
  cacao: {
    companions: [
      { cropId: 'banane_plantain', benefitType: 'shade_microclimate', reason: 'Indispensable les années 1–3 : fournit 50 % d’ombrage et un revenu dès 11 mois.' },
      { cropId: 'pois_angole', benefitType: 'nitrogen', reason: 'Fixe l’azote (+80–150 kg N/ha) et protège les jeunes plants du vent.' },
      { cropId: 'taro', benefitType: 'shade_microclimate', reason: 'Valorise la mi-ombre humide sous cacaoyère.' },
      { cropId: 'njansan', benefitType: 'shade_microclimate', reason: 'Arbre d’ombrage permanent à forte valeur ajoutée (huile/graines).' },
      { cropId: 'avocat', benefitType: 'shade_microclimate', reason: 'Diversification fruitière en ombrage permanent (15–20 arbres/ha).' },
    ],
    competitors: [
      { cropId: 'palmier_huile', severity: 'medium', reason: 'Forte concurrence hydrique et racinaire en mélange dense.', mitigation: 'Séparer en deux zones distinctes.' },
      { cropId: 'riz', severity: 'medium', reason: 'Exigences de plein soleil vs sous-bois.', mitigation: 'Zoner le riz en bas-fond ouvert.' },
    ],
  },
  anacarde_benin: {
    companions: [
      { cropId: 'soja', benefitType: 'nitrogen', reason: 'Intercalaire optimal années 1–4 : +60–100 kg N/ha et couverture des charges d’entretien.' },
      { cropId: 'niebe', benefitType: 'nitrogen', reason: 'Idéal en sols sableux/latéritiques, coupe-feu vivant et cash rapide.' },
      { cropId: 'arachide', benefitType: 'nitrogen', reason: 'Valorise les interlignes en sols légers.' },
      { cropId: 'pois_angole', benefitType: 'nitrogen', reason: 'Décompacte les sols ferrugineux et fixe jusqu’à 150 kg N/ha.' },
      { cropId: 'apiculture', benefitType: 'pollination', reason: 'Les abeilles augmentent le rendement en noix d’anacarde de +25 à +40 % + miel de cajou !' },
    ],
    competitors: [
      { cropId: 'coton', severity: 'high', reason: 'Punaises (Helopeltis) communes et risque de dérive de pesticides sur les pollinisateurs du verger.', mitigation: 'Maintenir une zone tampon ou préférer les légumineuses.' },
      { cropId: 'manioc', severity: 'medium', reason: 'Concurrence en potassium si planté à moins de 1,5 m des jeunes arbres.', mitigation: 'Garder un rayon propre de 1,5 m autour des troncs et préférer soja/niébé.' },
    ],
  },
  'mangue-contre-saison': {
    companions: [
      { cropId: 'soja', benefitType: 'nitrogen', reason: 'Intercalaire azoté années 1–5.' },
      { cropId: 'niebe', benefitType: 'nitrogen', reason: 'Fixation d’azote et couverture anti-adventices.' },
      { cropId: 'arachide', benefitType: 'nitrogen', reason: 'Très adaptée en sols légers sous jeunes manguiers.' },
      { cropId: 'gingembre', benefitType: 'shade_microclimate', reason: 'Valorise la mi-ombre sous verger dès l’année 4.' },
      { cropId: 'apiculture', benefitType: 'pollination', reason: 'Pollinisation améliorant la nouaison des mangues.' },
    ],
    competitors: [
      { cropId: 'canne_sucre', severity: 'medium', reason: 'Concurrence hydrique et ombrage excessif sur jeunes greffes.', mitigation: 'Réserver la canne à un lot dédié.' },
    ],
  },
  avocat: {
    companions: [
      { cropId: 'soja', benefitType: 'nitrogen', reason: 'Enrichissement azoté en semis direct sans blesser les racines superficielles.' },
      { cropId: 'niebe', benefitType: 'nitrogen', reason: 'Paillage vivant et azote années 1–4.' },
      { cropId: 'gingembre', benefitType: 'shade_microclimate', reason: 'Très performant en mi-ombre sous avocatiers.' },
      { cropId: 'apiculture', benefitType: 'pollination', reason: 'Indispensable pour la pollinisation croisée des fleurs d’avocatier (types A & B).' },
    ],
    competitors: [
      { cropId: 'manioc', severity: 'high', reason: 'Le déterrage du manioc blesse les racines superficielles et déclenche Phytophthora.', mitigation: 'Interdire le manioc dans les interlignes d’avocatier.' },
      { cropId: 'igname', severity: 'high', reason: 'Le buttage profond endommage le système racinaire de l’avocatier.', mitigation: 'Zoner l’igname hors du verger.' },
    ],
  },
  gingembre: {
    companions: [
      { cropId: 'banane_plantain', benefitType: 'shade_microclimate', reason: 'Fournit 30–40 % d’ombrage filtré qui augmente le calibre des rhizomes.' },
      { cropId: 'avocat', benefitType: 'shade_microclimate', reason: 'Sous-étage rentable sous jeunes ou moyens avocatiers.' },
      { cropId: 'pois_angole', benefitType: 'nitrogen', reason: 'Ombrage léger et fixation d’azote.' },
      { cropId: 'soja', benefitType: 'nitrogen', reason: 'Excellent précédent cultural pour reconstituer la matière organique.' },
    ],
    competitors: [
      { cropId: 'curcuma', severity: 'high', reason: 'Même famille Zingiberaceae : pourriture molle bactérienne (Ralstonia) et Pythium communs.', mitigation: 'Séparer les planches et pratiquer une rotation de 3 ans.' },
      { cropId: 'tomate-contre-saison', severity: 'medium', reason: 'Partage le flétrissement bactérien (Ralstonia solanacearum).', mitigation: 'Ne pas planter après des solanacées.' },
    ],
  },
  curcuma: {
    companions: [
      { cropId: 'banane_plantain', benefitType: 'shade_microclimate', reason: 'Mi-ombre favorable au rendement des rhizomes.' },
      { cropId: 'mangue-contre-saison', benefitType: 'shade_microclimate', reason: 'Valorise les interlignes ombragés des vergers établis.' },
      { cropId: 'niebe', benefitType: 'nitrogen', reason: 'Enrichissement azoté en rotation.' },
    ],
    competitors: [
      { cropId: 'gingembre', severity: 'high', reason: 'Zingiberaceae partageant les pourritures de rhizomes.', mitigation: 'Isoler les lots.' },
    ],
  },
  pommeDeTerre: {
    companions: [
      { cropId: 'mais', benefitType: 'shade_microclimate', reason: 'Brise-vent léger et diversification sur sol limoneux.' },
      { cropId: 'niebe', benefitType: 'nitrogen', reason: 'Recharge azotée et rupture des ravageurs.' },
      { cropId: 'ail', benefitType: 'pest_repellent', reason: 'Réduit la pression des pucerons et doryphores.' },
    ],
    competitors: [
      { cropId: 'tomate-contre-saison', severity: 'high', reason: 'Même famille Solanaceae : propagation éclair du mildiou.', mitigation: 'Séparer largement et ne jamais faire se succéder.' },
      { cropId: 'piment', severity: 'high', reason: 'Solanacées partageant maladies du sol et virus.', mitigation: 'Lots indépendants.' },
      { cropId: 'pasteque', severity: 'medium', reason: 'Compétition hydrique et maladies foliaires.', mitigation: 'Séparer les parcelles.' },
    ],
  },
  ananas: {
    companions: [
      { cropId: 'niebe', benefitType: 'nitrogen', reason: 'En rotation ou bande tampon, coupe les nématodes et recharge l’azote.' },
      { cropId: 'pois_angole', benefitType: 'nitrogen', reason: 'Brise-vent et régénération des sols acides/latéritiques.' },
      { cropId: 'palmier_huile', benefitType: 'shade_microclimate', reason: 'Performant en bande intercalaire sous jeunes palmiers/cocotiers (années 1–2).' },
    ],
    competitors: [
      { cropId: 'banane', severity: 'medium', reason: 'Nématodes racinaires partagés si plantés successivement sans jachère légumineuse.', mitigation: 'Intercaler Crotalaire ou Niébé entre les cycles.' },
    ],
  },
  ricin: {
    companions: [
      { cropId: 'niebe', benefitType: 'nitrogen', reason: 'Améliore la fertilité autour des bordures de ricin.' },
      { cropId: 'sesame', benefitType: 'root_complementarity', reason: 'Cultures industrielles sobres en eau compatibles sur sols secs.' },
    ],
    competitors: [
      { cropId: 'amarante', severity: 'high', reason: 'Les graines de ricin contiennent de la ricine (toxique) : risque de contamination accidentelle près des légumes-feuilles.', mitigation: 'Isoler le ricin en parcelle dédiée loin du maraîchage et de l’élevage.' },
      { cropId: 'chevre', severity: 'high', reason: 'Toxicité mortelle des graines pour le bétail.', mitigation: 'Clôturer hermétiquement le lot de ricin loin de tout pâturage.' },
    ],
  },
  jatropha: {
    companions: [
      { cropId: 'niebe', benefitType: 'nitrogen', reason: 'Enrichit les sols pauvres entre les rangées de jatropha.' },
      { cropId: 'arachide', benefitType: 'nitrogen', reason: 'Valorise les interlignes en années 1–3.' },
    ],
    competitors: [
      { cropId: 'amarante', severity: 'high', reason: 'Graines et sève toxiques à tenir éloignées des légumes-feuilles.', mitigation: 'Utiliser en haie périmétrique séparée par une allée.' },
    ],
  },
};

function getCropName(cropId: string): string {
  const found = allCrops.find((c) => c.id === cropId);
  return found ? found.name : cropId;
}

export function isTreeOrPerennialAgroforestryCrop(cropId: string): boolean {
  return Boolean(TREE_AND_PERENNIAL_SPECS[cropId]);
}

/**
 * Retourne un plan complet d'intercalaire Arbre + Légumineuses optimisé selon la texture du sol.
 */
export function getTreeLegumeIntercropPlan(
  cropId: string,
  soilTexture: SoilType = 'limoneux'
): TreeLegumeIntercropPlan | null {
  const spec = TREE_AND_PERENNIAL_SPECS[cropId];
  if (!spec) return null;

  const legumeOptions: LegumeIntercropOption[] = spec.preferredLegumes
    .filter((id) => Boolean(LEGUME_DETAILS[id]))
    .map((id) => {
      const detail = LEGUME_DETAILS[id];
      const fit = detail.soilScores[soilTexture] ?? 75;
      return {
        cropId: id,
        cropName: getCropName(id),
        nitrogenFixationKgHa: detail.nitrogenFixationKgHa,
        cycleMonths: detail.cycleMonths,
        soilFitScore: fit,
        isRecommendedForSoil: fit >= 70,
        benefitSummary: detail.benefitSummary,
        soilWarning: detail.soilWarnings?.[soilTexture],
      };
    })
    .sort((a, b) => b.soilFitScore - a.soilFitScore);

  return {
    treeCropId: cropId,
    treeCropName: getCropName(cropId),
    isTreeOrPerennial: true,
    spacingMeters: spec.spacingMeters,
    usableInterrowPercent: spec.usableInterrowPercent,
    intercropWindowYears: spec.intercropWindowYears,
    trunkClearanceMeters: spec.trunkClearanceMeters,
    fertilizerSavingsPercent: spec.fertilizerSavingsPercent,
    legumeOptions,
    greenManureServices: spec.greenManures,
    avoidUnderTree: spec.avoidUnderTree,
    technicalTip: spec.technicalTip,
  };
}

/**
 * Retourne le(s) rôle(s) d'une culture dans la dynamique des 3 Sœurs.
 */
export function getThreeSistersRolesForCrop(cropId: string): ThreeSistersRoleInfo[] {
  const entries = THREE_SISTERS_CATALOG[cropId];
  if (!entries) return [];
  const cropName = getCropName(cropId);
  return entries.map((e) => {
    const meta = THREE_SISTERS_ROLE_META[e.role];
    return {
      cropId,
      cropName,
      role: e.role,
      roleLabel: meta.label,
      roleIcon: meta.icon,
      stratum: meta.stratum,
      mechanism: e.mechanism,
      isPrimaryArchetype: e.isPrimaryArchetype,
      note: e.note,
    };
  });
}

/**
 * Analyse la dynamique des 3 Sœurs sur un ensemble de cultures retenues.
 */
export function analyzeThreeSisters(cropIds: string[]): ThreeSistersAnalysis {
  const uniqueIds = Array.from(new Set(cropIds));
  const matchedByRole: Record<ThreeSistersRole, ThreeSistersRoleInfo[]> = {
    tutor: [],
    climber_nitrogen: [],
    ground_cover: [],
  };

  for (const id of uniqueIds) {
    const roles = getThreeSistersRolesForCrop(id);
    for (const r of roles) {
      matchedByRole[r.role].push(r);
    }
  }

  const allRoles: ThreeSistersRole[] = ['tutor', 'climber_nitrogen', 'ground_cover'];
  const presentRoles = allRoles.filter((role) => matchedByRole[role].length > 0);
  const missingRoles = allRoles.filter((role) => matchedByRole[role].length === 0);

  const suggestionsByRole: Record<ThreeSistersRole, Array<{ cropId: string; cropName: string; note: string }>> = {
    tutor: [
      { cropId: 'mais', cropName: getCropName('mais'), note: 'Tuteur n°1 des 3 Sœurs (zones humides et subhumides)' },
      { cropId: 'sorgho', cropName: getCropName('sorgho'), note: 'Tuteur robuste pour zones sèches / soudano-sahéliennes' },
      { cropId: 'mil', cropName: getCropName('mil'), note: 'Variante sols sableux très secs' },
    ],
    climber_nitrogen: [
      { cropId: 'niebe', cropName: getCropName('niebe'), note: 'Variété rampante/volubile : grimpe sur le maïs et fixe +45–80 kg N/ha' },
      { cropId: 'soja', cropName: getCropName('soja'), note: 'Forte fixation d’azote (+60–100 kg N/ha) en bandes alternées' },
      { cropId: 'pois_angole', cropName: getCropName('pois_angole'), note: 'Légumineuse arbustive très riche en azote (+80–150 kg N/ha)' },
    ],
    ground_cover: [
      { cropId: 'pasteque', cropName: getCropName('pasteque'), note: 'Cucurbitacée couvre-sol phare (famille des courges)' },
      { cropId: 'melon_charentais', cropName: getCropName('melon_charentais'), note: 'Cucurbitacée couvre-sol à haute valeur' },
      { cropId: 'patate-douce-orange', cropName: getCropName('patate-douce-orange'), note: 'Couvre-sol tropical dense retenant l’humidité' },
    ],
  };

  const recommendedAdditions = missingRoles.map((role) => ({
    role,
    roleLabel: THREE_SISTERS_ROLE_META[role].label,
    roleIcon: THREE_SISTERS_ROLE_META[role].icon,
    suggestedCrops: suggestionsByRole[role],
    traditionalReference: THREE_SISTERS_ROLE_META[role].traditionalReference,
  }));

  return {
    isComplete: missingRoles.length === 0,
    scoreOutOf3: presentRoles.length,
    presentRoles,
    missingRoles,
    matchedByRole,
    recommendedAdditions,
    agronomicBenefits: [
      'Autonomie azotée : la légumineuse grimpante (niébé/haricot/soja) fixe 45 à 100 kg N/ha pour la céréale tuteur.',
      'Économie d’eau (-30 % d’évaporation) : les larges feuilles des courges/pastèques ombragent et rafraîchissent le sol.',
      'Désherbage naturel : le couvert rampant bloque la lumière aux mauvaises herbes et réduit la main-d’œuvre de sarclage.',
      'Rendement cumulé (LER 1,25 à 1,50) : produire 3 cultures sur le même espace génère 25 à 50 % de biomasse utile en plus qu’en monoculture.',
    ],
    plantingScheduleNotes: [
      'Semaine 0 : Semer le Maïs (ou Sorgho) en poquets espacés de 80 cm × 80 cm (ou 1 m × 1 m) pour qu’il prenne 15–20 cm d’avance.',
      'Semaine 2–3 : Semer la grimpante fixatrice d’azote (Niébé volubile ou haricot grimpant) à 15 cm autour des pieds de maïs.',
      'Semaine 3–4 : Semer la couvre-sol (Courge, Egusi ou Pastèque) dans les interlignes larges (1 poquet tous les 1,5–2 m).',
    ],
  };
}

/**
 * Retourne le profil complet compagnes / concurrentes / 3 sœurs d'une culture donnée.
 */
export function getCropCompanionship(cropId: string): CropCompanionshipProfile {
  const crop = allCrops.find((c) => c.id === cropId);
  const cropName = crop?.name || cropId;
  const family = BOTANICAL_FAMILIES[cropId] || (crop?.category === 'livestock' ? 'Élevage' : crop?.category === 'pisciculture' ? 'Pisciculture' : 'Autre');
  const isLegume = LEGUME_CROP_IDS.has(cropId);
  const isTree = isTreeOrPerennialAgroforestryCrop(cropId);
  const threeSistersRoles = getThreeSistersRolesForCrop(cropId);

  const specific = SPECIFIC_RULES[cropId];
  const companions: CompanionRelation[] = [];
  const competitors: CompetitorRelation[] = [];

  if (specific) {
    specific.companions.forEach((c) => {
      companions.push({
        cropId: c.cropId,
        cropName: c.cropName || getCropName(c.cropId),
        benefitType: c.benefitType,
        reason: c.reason,
        isExternalReference: c.isExternalReference,
      });
    });
    specific.competitors.forEach((c) => {
      competitors.push({
        cropId: c.cropId,
        cropName: c.cropName || getCropName(c.cropId),
        severity: c.severity,
        reason: c.reason,
        mitigation: c.mitigation,
      });
    });
  } else if (crop && crop.category !== 'livestock' && crop.category !== 'pisciculture') {
    // Règles agronomiques générées par famille/type pour assurer 100 % de couverture du catalogue végétal
    if (isTree) {
      const plan = getTreeLegumeIntercropPlan(cropId);
      plan?.legumeOptions.slice(0, 3).forEach((leg) => {
        companions.push({
          cropId: leg.cropId,
          cropName: leg.cropName,
          benefitType: 'nitrogen',
          reason: `Culture intercalaire azotée (+${leg.nitrogenFixationKgHa[0]}–${leg.nitrogenFixationKgHa[1]} kg N/ha) durant ${plan.intercropWindowYears.toLowerCase()}.`,
        });
      });
      companions.push({
        cropId: 'apiculture',
        cropName: getCropName('apiculture'),
        benefitType: 'pollination',
        reason: 'Améliore la pollinisation des fleurs du verger et génère un revenu miel complémentaire.',
      });
    } else if (family === 'Solanaceae') {
      companions.push(
        { cropId: 'oignon', cropName: getCropName('oignon'), benefitType: 'pest_repellent', reason: 'Composés soufrés répulsifs contre pucerons et acariens.' },
        { cropId: 'niebe', cropName: getCropName('niebe'), benefitType: 'nitrogen', reason: 'Recharge azotée et rupture des nématodes en rotation.' }
      );
      ['tomate-contre-saison', 'piment', 'pommeDeTerre', 'aubergine_africaine']
        .filter((id) => id !== cropId)
        .slice(0, 3)
        .forEach((id) => {
          competitors.push({
            cropId: id,
            cropName: getCropName(id),
            severity: 'high',
            reason: 'Même famille Solanaceae : partage mildiou, flétrissement bactérien et nématodes.',
            mitigation: 'Séparer les planches et alterner avec une légumineuse.',
          });
        });
    } else if (family.startsWith('Poaceae')) {
      companions.push(
        { cropId: 'niebe', cropName: getCropName('niebe'), benefitType: 'nitrogen', reason: 'Fixe l’azote atmosphérique au bénéfice de la céréale.' },
        { cropId: 'soja', cropName: getCropName('soja'), benefitType: 'nitrogen', reason: 'Équilibre le bilan azoté de la parcelle.' }
      );
      competitors.push({
        cropId: cropId === 'riz' ? 'mil' : 'mais',
        cropName: getCropName(cropId === 'riz' ? 'mil' : 'mais'),
        severity: 'medium',
        reason: 'Concurrence entre graminées sur l’azote (ou besoins hydriques opposés pour le riz).',
        mitigation: 'Séparer les lots et insérer une légumineuse en rotation.',
      });
    } else if (family === 'Malvaceae') {
      companions.push(
        { cropId: 'niebe', cropName: getCropName('niebe'), benefitType: 'nitrogen', reason: 'Fixation d’azote et couverture du sol.' },
        { cropId: 'oignon', cropName: getCropName('oignon'), benefitType: 'pest_repellent', reason: 'Barrière aromatique contre les ravageurs piqueurs.' }
      );
      if (cropId !== 'coton') {
        competitors.push({
          cropId: 'coton',
          cropName: getCropName('coton'),
          severity: 'medium',
          reason: 'Même famille Malvaceae : chenilles et altises partagées.',
          mitigation: 'Éviter la contiguïté immédiate avec des parcelles de coton.',
        });
      }
    } else {
      companions.push(
        { cropId: 'niebe', cropName: getCropName('niebe'), benefitType: 'nitrogen', reason: 'Enrichit le sol en azote en bordure ou en rotation.' },
        { cropId: 'soja', cropName: getCropName('soja'), benefitType: 'nitrogen', reason: 'Apport d’azote organique et rupture des ravageurs.' }
      );
    }
  }

  // Enrichissement symétrique : si une autre culture déclare cropId comme compagne ou concurrente
  Object.entries(SPECIFIC_RULES).forEach(([otherId, rule]) => {
    if (otherId === cropId) return;
    const compMatch = rule.companions.find((c) => c.cropId === cropId);
    if (compMatch && !companions.some((c) => c.cropId === otherId)) {
      companions.push({
        cropId: otherId,
        cropName: getCropName(otherId),
        benefitType: compMatch.benefitType,
        reason: compMatch.reason,
      });
    }
    const confMatch = rule.competitors.find((c) => c.cropId === cropId);
    if (confMatch && !competitors.some((c) => c.cropId === otherId)) {
      competitors.push({
        cropId: otherId,
        cropName: getCropName(otherId),
        severity: confMatch.severity,
        reason: confMatch.reason,
        mitigation: confMatch.mitigation,
      });
    }
  });

  return {
    cropId,
    cropName,
    botanicalFamily: family,
    isLegume,
    isTreeOrPerennial: isTree,
    companions: companions.slice(0, 6),
    competitors: competitors.slice(0, 5),
    threeSistersRoles,
  };
}

/**
 * Analyse toutes les interactions agroécologiques d'une sélection de cultures retenues
 * (compartiments + intercalaires dans le Parcellage / Multi-cultures).
 */
export function analyzeSelectedCropsInteractions(
  cropIds: string[],
  soilTexture: SoilType = 'limoneux'
): SelectedCropsAgroecologyReport {
  const uniqueIds = Array.from(new Set(cropIds.filter(Boolean)));
  const activeSynergies: ActiveSynergy[] = [];
  const activeConflicts: ActiveConflict[] = [];
  const seenSynergyPairs = new Set<string>();
  const seenConflictPairs = new Set<string>();

  const profiles = uniqueIds.map((id) => getCropCompanionship(id));

  for (let i = 0; i < profiles.length; i++) {
    const pA = profiles[i];
    for (let j = i + 1; j < profiles.length; j++) {
      const pB = profiles[j];
      const pairKey = [pA.cropId, pB.cropId].sort().join('::');

      // Vérifier conflits d'abord
      const conflictAB = pA.competitors.find((c) => c.cropId === pB.cropId);
      const conflictBA = pB.competitors.find((c) => c.cropId === pA.cropId);
      const conflict = conflictAB || conflictBA;
      if (conflict && !seenConflictPairs.has(pairKey)) {
        seenConflictPairs.add(pairKey);
        activeConflicts.push({
          cropAId: pA.cropId,
          cropAName: pA.cropName,
          cropBId: pB.cropId,
          cropBName: pB.cropName,
          severity: conflict.severity,
          reason: conflict.reason,
          mitigation: conflict.mitigation,
        });
        continue;
      }

      // Vérifier synergies
      const synAB = pA.companions.find((c) => c.cropId === pB.cropId);
      const synBA = pB.companions.find((c) => c.cropId === pA.cropId);
      const syn = synAB || synBA;
      if (syn && !seenSynergyPairs.has(pairKey)) {
        seenSynergyPairs.add(pairKey);
        activeSynergies.push({
          cropAId: pA.cropId,
          cropAName: pA.cropName,
          cropBId: pB.cropId,
          cropBName: pB.cropName,
          benefitType: syn.benefitType,
          reason: syn.reason,
        });
      }
    }
  }

  // Suggestions de plantes compagnes manquantes (qui aident les cultures retenues sans créer de conflit)
  const candidateMap = new Map<
    string,
    { cropId: string; cropName: string; helpsCrops: string[]; primaryReason: string; benefitType: BenefitType }
  >();

  profiles.forEach((p) => {
    p.companions.forEach((comp) => {
      if (comp.isExternalReference) return;
      if (uniqueIds.includes(comp.cropId)) return;
      if (!allCrops.some((c) => c.id === comp.cropId)) return;

      // Écarter si en conflit grave avec une autre culture déjà retenue
      const candidateProfile = getCropCompanionship(comp.cropId);
      const createsHighConflict = uniqueIds.some((selId) =>
        candidateProfile.competitors.some((conf) => conf.cropId === selId && conf.severity === 'high')
      );
      if (createsHighConflict) return;

      const existing = candidateMap.get(comp.cropId);
      if (existing) {
        if (!existing.helpsCrops.includes(p.cropName)) {
          existing.helpsCrops.push(p.cropName);
        }
      } else {
        candidateMap.set(comp.cropId, {
          cropId: comp.cropId,
          cropName: comp.cropName,
          helpsCrops: [p.cropName],
          primaryReason: comp.reason,
          benefitType: comp.benefitType,
        });
      }
    });
  });

  const suggestedCompanionsToAdd = Array.from(candidateMap.values())
    .sort((a, b) => b.helpsCrops.length - a.helpsCrops.length)
    .slice(0, 5);

  const treeLegumePlans = uniqueIds
    .map((id) => getTreeLegumeIntercropPlan(id, soilTexture))
    .filter((p): p is TreeLegumeIntercropPlan => Boolean(p));

  const threeSisters = analyzeThreeSisters(uniqueIds);

  // Estimation de l'azote fixé (kg N/ha équivalent)
  const legumeIdsPresent = uniqueIds.filter((id) => LEGUME_CROP_IDS.has(id));
  const estimatedNitrogenKgHa = legumeIdsPresent.reduce((sum, id) => {
    const det = LEGUME_DETAILS[id];
    if (!det) return sum;
    return sum + Math.round((det.nitrogenFixationKgHa[0] + det.nitrogenFixationKgHa[1]) / 2);
  }, 0);

  // Score agroécologique global (0..100)
  let score = 55;
  score += Math.min(25, activeSynergies.length * 10);
  if (legumeIdsPresent.length > 0) score += 10;
  if (threeSisters.isComplete) score += 15;
  else if (threeSisters.scoreOutOf3 === 2) score += 6;
  activeConflicts.forEach((c) => {
    score -= c.severity === 'high' ? 16 : 8;
  });
  const agroecologyScore = Math.max(15, Math.min(100, score));

  return {
    selectedCropIds: uniqueIds,
    activeSynergies,
    activeConflicts,
    suggestedCompanionsToAdd,
    treeLegumePlans,
    threeSisters,
    estimatedNitrogenKgHa,
    agroecologyScore,
  };
}

/**
 * Modèle prêt à l'emploi : Parcellage "3 Sœurs Africaines" (Maïs/Sorgho + Niébé grimpant + Pastèque/Courge)
 */
export function buildThreeSistersPreset(
  totalAreaHa: number,
  waterSource: WaterAccessType,
  isDryZone: boolean = false
): ParcelCompartment[] {
  const area = Math.max(0.5, totalAreaHa || 2);
  const tutorId = isDryZone ? 'sorgho' : 'mais';
  const tutorLabel = isDryZone ? 'Sorgho (Sœur 1 · Tuteur sec)' : 'Maïs (Sœur 1 · Tuteur)';
  const round2 = (v: number) => Math.max(0.1, Math.round(v * 100) / 100);
  const lot1Area = round2(area * 0.45);
  const lot2Area = round2(area * 0.30);
  const lot3Area = round2(Math.max(0.1, area - lot1Area - lot2Area));

  return [
    {
      id: 'lot-3s-tutor',
      label: `Lot 1 — ${tutorLabel}`,
      kind: 'crop',
      areaHa: lot1Area,
      cropId: tutorId,
      waterAccess: waterSource,
      startMonth: 4,
      successionCropId: 'niebe',
    },
    {
      id: 'lot-3s-climber',
      label: 'Lot 2 — Niébé grimpant (Sœur 2 · Fixateur N₂)',
      kind: 'crop',
      areaHa: lot2Area,
      cropId: 'niebe',
      waterAccess: waterSource,
      startMonth: 4,
    },
    {
      id: 'lot-3s-cover',
      label: 'Lot 3 — Pastèque / Courge (Sœur 3 · Couvre-sol)',
      kind: 'crop',
      areaHa: lot3Area,
      cropId: 'pasteque',
      waterAccess: waterSource,
      startMonth: 5,
    },
  ];
}

/**
 * Modèle prêt à l'emploi : Agroforesterie Arbres + Légumineuses fertilisantes + Compagne maraîchère
 */
export function buildAgroforestryLegumePreset(
  totalAreaHa: number,
  waterSource: WaterAccessType,
  soilTexture: SoilType = 'limoneux',
  preferredTreeId?: string
): ParcelCompartment[] {
  const area = Math.max(1, totalAreaHa || 3);
  const round2 = (v: number) => Math.max(0.1, Math.round(v * 100) / 100);

  const treeId =
    preferredTreeId && TREE_AND_PERENNIAL_SPECS[preferredTreeId]
      ? preferredTreeId
      : soilTexture === 'latéritique' || soilTexture === 'sableux'
        ? 'anacarde_benin'
        : 'avocat';

  const plan = getTreeLegumeIntercropPlan(treeId, soilTexture);
  const bestLegume = plan?.legumeOptions[0]?.cropId || 'soja';
  const secondLegume = plan?.legumeOptions[1]?.cropId || 'niebe';

  const orchardHa = round2(area * 0.55);
  const cashHa = round2(area * 0.25);
  const legHa = round2(Math.max(0.1, area - orchardHa - cashHa));

  return [
    {
      id: 'lot-af-tree',
      label: `Lot 1 — Verger ${getCropName(treeId)} + ${getCropName(bestLegume)} intercalaire`,
      kind: 'crop',
      areaHa: orchardHa,
      cropId: treeId,
      waterAccess: waterSource,
      startMonth: 5,
      intercropId: bestLegume,
    },
    {
      id: 'lot-af-legume',
      label: `Lot 2 — ${getCropName(secondLegume)} (Régénération azotée)`,
      kind: 'crop',
      areaHa: legHa,
      cropId: secondLegume,
      waterAccess: waterSource,
      startMonth: 4,
    },
    {
      id: 'lot-af-cash',
      label: 'Lot 3 — Tomate + Oignon compagne (Trésorerie)',
      kind: 'crop',
      areaHa: cashHa,
      cropId: 'tomate-contre-saison',
      waterAccess: waterSource,
      startMonth: 1,
      successionCropId: 'oignon-contre-saison',
    },
  ];
}
