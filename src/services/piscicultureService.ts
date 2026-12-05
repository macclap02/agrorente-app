/**
 * piscicultureService.ts
 * Moteur de calcul de viabilité aquacole — Agrorente Africa
 * 
 * Paramètres propres à la pisciculture : volume bacs (m³), espèce,
 * densité de charge, source d'eau, énergie, budget.
 * Ne fait AUCUN appel à soilData ou GPS.
 */

export type PiscicultureSpecies = 'tilapia' | 'poisson_chat' | 'carpe';
export type WaterSource = 'forage' | 'riviere' | 'puits' | 'pluie_retention' | 'reseau';
export type EnergyType = 'secteur' | 'solaire' | 'groupe_electrogene' | 'mixte' | 'aucune';
export type TechLevel = 'debutant' | 'intermediaire' | 'expert';
export type SystemType = 'bacs_hors_sol' | 'etangs_terre' | 'cages_flottantes' | 'aquaponie';

export interface PiscicultureInput {
  species: PiscicultureSpecies;
  systemType: SystemType;
  totalVolumeM3: number;         // Volume total des bacs / étangs en m³
  budget: number;                // FCFA disponible
  waterSource: WaterSource;
  energyType: EnergyType;
  techLevel: TechLevel;
  hasMarketAccess: boolean;
  nearUrbanCenter: boolean;       // Distance < 30 km d'un marché urbain
  country?: string;
}

export interface PiscicultureCycleResult {
  species: string;
  systemType: string;
  // Dimensionnement
  volumeM3: number;
  densiteKgM3: number;
  biomasseTotaleKg: number;
  nombrePoissons: number;
  // Cycle
  dureeCycleMois: number;
  cyclesParAn: number;
  // Investissement
  investissementInitialFcfa: number;
  coutCycleFcfa: number;
  coutAlimentFcfa: number;
  coutAlevinseFcfa: number;
  // Revenus
  prixMarche: { min: number; max: number; unit: string };
  chiffreAffairesCycle: number;
  chiffreAffairesAnnuel: number;
  beneficeCycle: number;
  beneficeAnnuel: number;
  roi: number; // %
  // Viabilité
  viabilityScore: number; // /100
  viabilityStatus: 'tres_viable' | 'viable' | 'conditionnel' | 'non_viable';
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  // Synergies possibles
  synergies: {
    type: string;
    description: string;
    beneficeEstime: string;
  }[];
  // Alerte budget
  budgetSuffisant: boolean;
  budgetMinimumFcfa: number;
}

// ─── Données de référence par espèce ─────────────────────────────────────────

const SPECIES_DATA = {
  tilapia: {
    name: 'Tilapia du Nil (Oreochromis niloticus)',
    icon: '🐟',
    densiteMin: 20,      // kg/m³ semi-intensif
    densiteMax: 40,      // kg/m³ intensif
    densiteDebutant: 15,
    dureeCycleMois: 5.5,
    poidsMarche: 0.45,   // kg/poisson
    prixMin: 1000,       // FCFA/kg vif
    prixMax: 2000,
    fcr: 1.8,            // Taux de conversion alimentaire
    prixAliment: 450,    // FCFA/kg aliment
    prixAlevin: 150,     // FCFA/alevin monosexe mâle
    mortalite: 0.10,     // 10% en conditions normales
    investInfraM3: 80000, // FCFA/m³ pour bacs (hors sol)
    investInfraEtang: 50000, // FCFA/m³ pour étangs terre
  },
  poisson_chat: {
    name: 'Poisson-chat africain (Clarias gariepinus)',
    icon: '🐠',
    densiteMin: 50,
    densiteMax: 100,
    densiteDebutant: 35,
    dureeCycleMois: 4.5,
    poidsMarche: 1.2,    // kg/poisson
    prixMin: 1500,
    prixMax: 3000,
    fcr: 1.5,
    prixAliment: 550,    // Aliment riche en protéines
    prixAlevin: 180,     // FCFA/alevin
    mortalite: 0.08,
    investInfraM3: 100000,
    investInfraEtang: 60000,
  },
  carpe: {
    name: 'Carpe commune (Cyprinus carpio)',
    icon: '🐡',
    densiteMin: 5,
    densiteMax: 20,
    densiteDebutant: 5,
    dureeCycleMois: 8,
    poidsMarche: 0.8,
    prixMin: 800,
    prixMax: 1500,
    fcr: 2.0,
    prixAliment: 350,
    prixAlevin: 100,
    mortalite: 0.12,
    investInfraM3: 40000,
    investInfraEtang: 30000,
  }
};

const SYSTEM_BONUS: Record<SystemType, { densiteMultiplier: number; investMultiplier: number; label: string }> = {
  bacs_hors_sol:    { densiteMultiplier: 1.0,  investMultiplier: 1.0,  label: 'Bacs hors-sol (PEHD/béton)' },
  etangs_terre:     { densiteMultiplier: 0.5,  investMultiplier: 0.6,  label: 'Étangs en terre' },
  cages_flottantes: { densiteMultiplier: 0.7,  investMultiplier: 0.5,  label: 'Cages flottantes (plans d\'eau)' },
  aquaponie:        { densiteMultiplier: 0.9,  investMultiplier: 1.8,  label: 'Système aquaponique (poisson + légumes)' },
};

// ─── Calcul de score de viabilité ────────────────────────────────────────────

function scoreWaterSource(ws: WaterSource): number {
  const scores: Record<WaterSource, number> = {
    forage: 25, riviere: 20, puits: 15, pluie_retention: 8, reseau: 18
  };
  return scores[ws] ?? 10;
}

function scoreEnergyType(et: EnergyType): number {
  const scores: Record<EnergyType, number> = {
    secteur: 20, solaire: 20, mixte: 18, groupe_electrogene: 10, aucune: 0
  };
  return scores[et] ?? 5;
}

function scoreTechLevel(tl: TechLevel): number {
  const scores: Record<TechLevel, number> = {
    expert: 25, intermediaire: 18, debutant: 10
  };
  return scores[tl] ?? 10;
}

// ─── Moteur de calcul principal ───────────────────────────────────────────────

export function calculatePiscicultureViability(input: PiscicultureInput): PiscicultureCycleResult {
  const sp = SPECIES_DATA[input.species];
  const sys = SYSTEM_BONUS[input.systemType];

  // Densité adaptée au niveau technique
  const baseDensite = input.techLevel === 'debutant' ? sp.densiteDebutant
    : input.techLevel === 'intermediaire' ? sp.densiteMin + (sp.densiteMax - sp.densiteMin) * 0.4
    : sp.densiteMax * 0.85;

  const densiteAppliquee = Math.round(baseDensite * sys.densiteMultiplier);
  const biomasseTotaleKg = Math.round(input.totalVolumeM3 * densiteAppliquee * (1 - sp.mortalite));
  const nombrePoissons = Math.round(biomasseTotaleKg / sp.poidsMarche);

  // Cycles par an
  const cyclesParAn = parseFloat((12 / sp.dureeCycleMois).toFixed(1));

  // ── Coûts ──
  const infraCostM3 = input.systemType === 'etangs_terre' ? sp.investInfraEtang : sp.investInfraM3;
  const investInfra = Math.round(input.totalVolumeM3 * infraCostM3 * sys.investMultiplier);

  // Aeration / pompage selon énergie
  const coutEnergieCycle = input.energyType === 'aucune' ? 0
    : input.energyType === 'groupe_electrogene' ? Math.round(input.totalVolumeM3 * 15000)
    : input.energyType === 'secteur' ? Math.round(input.totalVolumeM3 * 8000)
    : Math.round(input.totalVolumeM3 * 5000); // solaire/mixte

  const alevinsTotal = Math.round(nombrePoissons / (1 - sp.mortalite));
  const coutAlevins = Math.round(alevinsTotal * sp.prixAlevin);
  const coutAliment = Math.round(biomasseTotaleKg * sp.fcr * sp.prixAliment);
  const coutMainOeuvre = Math.round(input.totalVolumeM3 * 3000); // ~3 000 FCFA/m³/cycle
  const coutDivers = Math.round((coutAliment + coutAlevins) * 0.10); // 10% divers

  const coutCycleFcfa = coutAlevins + coutAliment + coutEnergieCycle + coutMainOeuvre + coutDivers;

  // Investissement total (infra + 1er cycle)
  const investissementInitialFcfa = investInfra + coutCycleFcfa;
  const budgetMinimumFcfa = Math.round(investissementInitialFcfa * 1.1); // +10% sécurité

  // ── Revenus ──
  const prixMoyen = input.nearUrbanCenter
    ? sp.prixMax * 0.85
    : (sp.prixMin + sp.prixMax) / 2;

  const chiffreAffairesCycle = Math.round(biomasseTotaleKg * prixMoyen);
  const beneficeCycle = chiffreAffairesCycle - coutCycleFcfa;
  const chiffreAffairesAnnuel = Math.round(chiffreAffairesCycle * cyclesParAn);
  const beneficeAnnuel = Math.round(beneficeCycle * cyclesParAn);
  const roi = investissementInitialFcfa > 0 ? Math.round((beneficeAnnuel / investissementInitialFcfa) * 100) : 0;

  // ── Score de viabilité ──
  let score = 0;
  score += scoreWaterSource(input.waterSource);     // /25
  score += scoreEnergyType(input.energyType);       // /20
  score += scoreTechLevel(input.techLevel);          // /25
  if (input.hasMarketAccess) score += 15;           // /15
  if (input.nearUrbanCenter) score += 10;           // /10
  if (input.budget >= budgetMinimumFcfa) score += 5; // /5

  const viabilityStatus: PiscicultureCycleResult['viabilityStatus'] =
    score >= 80 ? 'tres_viable'
    : score >= 60 ? 'viable'
    : score >= 40 ? 'conditionnel'
    : 'non_viable';

  // ── Forces & Faiblesses ──
  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const recommendations: string[] = [];

  if (scoreWaterSource(input.waterSource) >= 20) strengths.push('Source d\'eau fiable (forage/rivière)');
  else weaknesses.push('Source d\'eau insuffisante ou saisonnière — risque de sécheresse des bacs');

  if (scoreEnergyType(input.energyType) >= 18) strengths.push('Énergie stable pour l\'aération/pompage');
  else {
    weaknesses.push('Pas d\'énergie ou groupe trop coûteux — risque de mortalité par hypoxie');
    recommendations.push('Envisagez un système solaire pour l\'aération (panneaux + batterie + pompe 12V)');
  }

  if (input.techLevel === 'debutant') {
    weaknesses.push('Niveau technique débutant — commencez par 10-20 m³ max');
    recommendations.push('Rejoindre une coopérative aquacole locale ou suivre une formation (FAO/APEFA)');
  }

  if (input.nearUrbanCenter) strengths.push('Marché urbain proche : prix de vente optimaux');
  else recommendations.push('Organisez un système de collecte hebdomadaire vers le marché le plus proche');

  if (input.budget < budgetMinimumFcfa) {
    weaknesses.push(`Budget insuffisant (${input.budget.toLocaleString('fr-FR')} FCFA < minimum requis : ${budgetMinimumFcfa.toLocaleString('fr-FR')} FCFA)`);
    recommendations.push(`Réduisez le volume des bacs à ${Math.floor(input.budget / (infraCostM3 + coutCycleFcfa / input.totalVolumeM3))} m³ pour rester dans budget, ou cherchez un financement partiel.`);
  } else {
    strengths.push('Budget adapté au dimensionnement prévu');
  }

  if (input.systemType === 'aquaponie') {
    strengths.push('Système aquaponique : double production (poisson + légumes), rentabilité accrue');
    recommendations.push('Ciblez des légumes à forte valeur : laitue, basilic, cresson — marché premium urbain');
  }

  recommendations.push(`Tri des poissons par taille toutes les 3 semaines pour éviter le cannibalisme (${input.species === 'poisson_chat' ? 'critique pour le Clarias' : 'conseillé pour le Tilapia'})`);
  recommendations.push('Tenir un registre d\'élevage : poids hebdomadaire, consommation aliment, mortalités');

  // ── Synergies possibles ──
  const synergies = [
    {
      type: '🌿 Aquaponie / Maraîchage irrigué',
      description: 'L\'eau de vidange des bacs (riche en azote et phosphore) irrigue et fertilise naturellement un jardin maraîcher adjacent.',
      beneficeEstime: '150 000 - 400 000 FCFA/mois supplémentaires selon surface maraîchère'
    },
    {
      type: '🐄 Intégration poulet-poisson',
      description: 'Les fientes de volaille fermentent en phytoplancton dans l\'étang, réduisant les besoins en aliment concentré de 30-40%.',
      beneficeEstime: `Économie aliment : ~${Math.round(coutAliment * 0.35).toLocaleString('fr-FR')} FCFA/cycle`
    },
    {
      type: '🌾 Valorisation des coproduits',
      description: 'La vente de poisson fumé/séché multiplie la valeur par 2-3. Les viscères et carcasses sont transformés en farine pour volaille.',
      beneficeEstime: 'Valeur ajoutée : +50-150% sur le prix kg brut'
    }
  ];

  return {
    species: sp.name,
    systemType: SYSTEM_BONUS[input.systemType].label,
    volumeM3: input.totalVolumeM3,
    densiteKgM3: densiteAppliquee,
    biomasseTotaleKg,
    nombrePoissons,
    dureeCycleMois: sp.dureeCycleMois,
    cyclesParAn,
    investissementInitialFcfa,
    coutCycleFcfa,
    coutAlimentFcfa: coutAliment,
    coutAlevinseFcfa: coutAlevins,
    prixMarche: { min: sp.prixMin, max: sp.prixMax, unit: 'FCFA/kg (poisson vif)' },
    chiffreAffairesCycle,
    chiffreAffairesAnnuel,
    beneficeCycle,
    beneficeAnnuel,
    roi,
    viabilityScore: Math.min(100, score),
    viabilityStatus,
    strengths,
    weaknesses,
    recommendations,
    synergies,
    budgetSuffisant: input.budget >= budgetMinimumFcfa,
    budgetMinimumFcfa
  };
}
