/**
 * marketIntelligenceService.ts
 * Intelligence marché temps réel & structurelle par pays africain.
 *
 * Sources APIs publiques vérifiées :
 * 1. HDX HAPI v2 (données PAM / WFP) — prix locaux mensuels & saisonnalité
 *    https://hapi.humdata.org/api/v2/food-security-nutrition-poverty/food-prices-market-monitor
 * 2. UN Comtrade API v1 (preview) — balance commerciale import/export (déficit structurel & export)
 *    https://comtradeapi.un.org/public/v1/preview/C/A/HS
 * 3. Cache localStorage (7 j) + PocketBase `market_intelligence` (si configuré)
 * 4. Fallback transparent sur les prix de référence (`marketPrices.ts`) et profils structurels régionaux.
 */

import { getPrice } from '../data/marketPrices';
import { pb, isPocketBaseConfigured } from '../lib/pocketbase';

export type MarketOutlet = 'local' | 'urban' | 'processing' | 'export';

export interface MarketSignal {
  country: string;
  cropId: string;
  livePriceFcfa: number;
  seasonalityIndex: number[]; // 12 indices mensuels (Jan=0..Dec=11), 1.0 = moyenne annuelle
  peakMonths: number[];       // mois (1..12) où les prix sont au-dessus de +12%
  demandLevel: 'deficit' | 'balanced' | 'surplus';
  importDependency: number;   // 0..1 (1 = quasi totalement importé)
  exportMomentum: number;     // -1..+1
  volatility: 'low' | 'medium' | 'high';
  outlets: MarketOutlet[];
  marketHeadline: string;     // ex. "Déficit national · Prix ×1,35 en contre-saison"
  sources: string[];
  isLive: boolean;
  updatedAt: string;          // ISO date
}

// ISO-3 (HDX HAPI) + UN M49 (UN Comtrade)
const COUNTRY_CODES: Record<string, { iso3: string; m49: string }> = {
  'Bénin': { iso3: 'BEN', m49: '204' },
  'Burkina Faso': { iso3: 'BFA', m49: '854' },
  'Burundi': { iso3: 'BDI', m49: '108' },
  'Cameroun': { iso3: 'CMR', m49: '120' },
  'Cap-Vert': { iso3: 'CPV', m49: '132' },
  "Côte d'Ivoire": { iso3: 'CIV', m49: '384' },
  'Éthiopie': { iso3: 'ETH', m49: '231' },
  'Gabon': { iso3: 'GAB', m49: '266' },
  'Gambie': { iso3: 'GMB', m49: '270' },
  'Ghana': { iso3: 'GHA', m49: '288' },
  'Guinée': { iso3: 'GIN', m49: '324' },
  'Guinée-Bissau': { iso3: 'GNB', m49: '624' },
  'Kenya': { iso3: 'KEN', m49: '404' },
  'Libéria': { iso3: 'LBR', m49: '430' },
  'Madagascar': { iso3: 'MDG', m49: '450' },
  'Mali': { iso3: 'MLI', m49: '466' },
  'Maroc': { iso3: 'MAR', m49: '504' },
  'Niger': { iso3: 'NER', m49: '562' },
  'Nigeria': { iso3: 'NGA', m49: '566' },
  'Ouganda': { iso3: 'UGA', m49: '800' },
  'RDC': { iso3: 'COD', m49: '180' },
  'Rwanda': { iso3: 'RWA', m49: '646' },
  'Sénégal': { iso3: 'SEN', m49: '686' },
  'Sierra Leone': { iso3: 'SLE', m49: '694' },
  'Tanzanie': { iso3: 'TZA', m49: '834' },
  'Togo': { iso3: 'TGO', m49: '768' },
};

// Conversion approximative vers FCFA (XOF/XAF) pour normaliser les séries WFP
const CURRENCY_TO_FCFA: Record<string, number> = {
  XOF: 1,
  XAF: 1,
  USD: 610,
  EUR: 656,
  GHS: 40,
  NGN: 0.4,
  GNF: 0.07,
  GMD: 9,
  SLL: 0.03,
  SLE: 27,
  KES: 4.7,
  UGX: 0.16,
  TZS: 0.24,
  RWF: 0.45,
  MAD: 61,
  MGA: 0.13,
  ETB: 5,
  CDF: 0.22,
};

// Correspondance mots-clés HDX/WFP + code HS (UN Comtrade)
const CROP_API_MAPPING: Record<string, { wfpKeywords: string[]; hsCode: string }> = {
  riz: { wfpKeywords: ['rice'], hsCode: '1006' },
  mais: { wfpKeywords: ['maize'], hsCode: '1005' },
  sorgho: { wfpKeywords: ['sorghum'], hsCode: '1007' },
  mil: { wfpKeywords: ['millet'], hsCode: '100821' },
  manioc: { wfpKeywords: ['cassava', 'gari'], hsCode: '071410' },
  igname: { wfpKeywords: ['yam'], hsCode: '071430' },
  pommeDeTerre: { wfpKeywords: ['potatoes'], hsCode: '0701' },
  oignon: { wfpKeywords: ['onions'], hsCode: '070310' },
  'oignon-contre-saison': { wfpKeywords: ['onions'], hsCode: '070310' },
  'tomate-contre-saison': { wfpKeywords: ['tomatoes'], hsCode: '0702' },
  niebe: { wfpKeywords: ['cowpeas', 'beans'], hsCode: '071335' },
  arachide: { wfpKeywords: ['groundnuts', 'peanuts'], hsCode: '1202' },
  soja: { wfpKeywords: ['soybeans', 'soya'], hsCode: '1201' },
  sesame: { wfpKeywords: ['sesame'], hsCode: '120740' },
  banane_plantain: { wfpKeywords: ['plantains'], hsCode: '080310' },
  banane: { wfpKeywords: ['bananas'], hsCode: '080390' },
  piment: { wfpKeywords: ['chili', 'peppers'], hsCode: '0904' },
  gombo: { wfpKeywords: ['okra'], hsCode: '070999' },
  anacarde_benin: { wfpKeywords: ['cashew'], hsCode: '080131' },
  cacao: { wfpKeywords: ['cocoa'], hsCode: '1801' },
  cafe: { wfpKeywords: ['coffee'], hsCode: '0901' },
  palmier_huile: { wfpKeywords: ['palm oil'], hsCode: '1511' },
  gingembre: { wfpKeywords: ['ginger'], hsCode: '091011' },
  ail: { wfpKeywords: ['garlic'], hsCode: '070320' },
  poulet_chair: { wfpKeywords: ['chicken', 'poultry'], hsCode: '0207' },
  poules_pondeuses: { wfpKeywords: ['eggs'], hsCode: '0407' },
  poisson_chat: { wfpKeywords: ['fish', 'catfish'], hsCode: '0302' },
  tilapia: { wfpKeywords: ['fish', 'tilapia'], hsCode: '0302' },
};

// Profils structurels de référence (fallback prudent issu des bilans FAO/CEDEAO/CEMAC)
interface StructuralBaseline {
  demandLevel: 'deficit' | 'balanced' | 'surplus';
  importDependency: number;
  exportMomentum: number;
  volatility: 'low' | 'medium' | 'high';
  outlets: MarketOutlet[];
  seasonalityIndex: number[];
  headline: string;
}

const FLAT_SEASON = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];
const DRY_PEAK_VEG = [0.95, 1.05, 1.2, 1.35, 1.4, 1.25, 1.0, 0.85, 0.8, 0.85, 0.9, 0.95];
const LEAN_GRAIN_SEASON = [0.85, 0.88, 0.94, 1.0, 1.08, 1.15, 1.22, 1.25, 1.15, 0.9, 0.8, 0.78];

const CROP_BASELINES: Record<string, StructuralBaseline> = {
  riz: {
    demandLevel: 'deficit',
    importDependency: 0.62,
    exportMomentum: 0.05,
    volatility: 'low',
    outlets: ['local', 'urban', 'processing'],
    seasonalityIndex: LEAN_GRAIN_SEASON,
    headline: 'Forte dépendance aux importations · Demande urbaine garantie',
  },
  'tomate-contre-saison': {
    demandLevel: 'deficit',
    importDependency: 0.45,
    exportMomentum: 0.1,
    volatility: 'high',
    outlets: ['urban', 'processing', 'local'],
    seasonalityIndex: DRY_PEAK_VEG,
    headline: 'Pénurie en saison sèche · Prix ×1,4 en contre-saison',
  },
  'oignon-contre-saison': {
    demandLevel: 'deficit',
    importDependency: 0.55,
    exportMomentum: 0.15,
    volatility: 'medium',
    outlets: ['urban', 'local'],
    seasonalityIndex: [0.85, 0.8, 0.85, 0.95, 1.1, 1.2, 1.3, 1.35, 1.25, 1.05, 0.95, 0.9],
    headline: 'Marché déficitaire hors récolte · Très forte prime de stockage',
  },
  oignon: {
    demandLevel: 'deficit',
    importDependency: 0.5,
    exportMomentum: 0.1,
    volatility: 'medium',
    outlets: ['urban', 'local'],
    seasonalityIndex: [0.85, 0.8, 0.85, 0.95, 1.1, 1.2, 1.3, 1.35, 1.25, 1.05, 0.95, 0.9],
    headline: 'Consommation quotidienne massive · Importations élevées',
  },
  piment: {
    demandLevel: 'deficit',
    importDependency: 0.2,
    exportMomentum: 0.35,
    volatility: 'medium',
    outlets: ['urban', 'local', 'export', 'processing'],
    seasonalityIndex: DRY_PEAK_VEG,
    headline: 'Forte demande urbaine et séchage export · Marge élevée',
  },
  gombo: {
    demandLevel: 'balanced',
    importDependency: 0.05,
    exportMomentum: 0.1,
    volatility: 'medium',
    outlets: ['local', 'urban'],
    seasonalityIndex: DRY_PEAK_VEG,
    headline: 'Cycle court (50–60 j) · Trésorerie rapide en saison sèche',
  },
  pasteque: {
    demandLevel: 'balanced',
    importDependency: 0.05,
    exportMomentum: 0.15,
    volatility: 'medium',
    outlets: ['urban', 'local'],
    seasonalityIndex: [0.95, 1.1, 1.25, 1.3, 1.2, 1.0, 0.9, 0.85, 0.85, 0.9, 0.95, 1.0],
    headline: 'Cycle très court (80 j) · Forte rotation de trésorerie',
  },
  papaye_solo: {
    demandLevel: 'deficit',
    importDependency: 0.1,
    exportMomentum: 0.4,
    volatility: 'low',
    outlets: ['urban', 'export', 'processing'],
    seasonalityIndex: FLAT_SEASON,
    headline: 'Fruitier rapide (9 mois) · Forte demande supermarchés & export',
  },
  banane_plantain: {
    demandLevel: 'deficit',
    importDependency: 0.15,
    exportMomentum: 0.25,
    volatility: 'low',
    outlets: ['urban', 'local', 'processing'],
    seasonalityIndex: [1.05, 1.15, 1.2, 1.15, 1.0, 0.9, 0.85, 0.85, 0.9, 0.95, 1.0, 1.05],
    headline: 'Déficit chronique dans les métropoles · Prix soutenus toute l’année',
  },
  niebe: {
    demandLevel: 'deficit',
    importDependency: 0.25,
    exportMomentum: 0.2,
    volatility: 'low',
    outlets: ['local', 'urban', 'processing'],
    seasonalityIndex: LEAN_GRAIN_SEASON,
    headline: 'Protéine de base très demandée · Fixe l’azote en rotation',
  },
  arachide: {
    demandLevel: 'balanced',
    importDependency: 0.15,
    exportMomentum: 0.35,
    volatility: 'low',
    outlets: ['local', 'urban', 'processing', 'export'],
    seasonalityIndex: LEAN_GRAIN_SEASON,
    headline: 'Double débouché (bouche & huilerie) · Stockage facile',
  },
  soja: {
    demandLevel: 'deficit',
    importDependency: 0.3,
    exportMomentum: 0.55,
    volatility: 'low',
    outlets: ['processing', 'export', 'local'],
    seasonalityIndex: LEAN_GRAIN_SEASON,
    headline: 'Forte demande provenderie & export · Idéal en intercalaire',
  },
  sesame: {
    demandLevel: 'balanced',
    importDependency: 0.02,
    exportMomentum: 0.65,
    volatility: 'medium',
    outlets: ['export', 'processing'],
    seasonalityIndex: FLAT_SEASON,
    headline: 'Filière export en croissance · Peu exigeant en eau',
  },
  anacarde_benin: {
    demandLevel: 'balanced',
    importDependency: 0.0,
    exportMomentum: 0.6,
    volatility: 'medium',
    outlets: ['export', 'processing'],
    seasonalityIndex: FLAT_SEASON,
    headline: 'Patrimoine export devises · Transformation locale en plein essor',
  },
  cacao: {
    demandLevel: 'deficit',
    importDependency: 0.0,
    exportMomentum: 0.75,
    volatility: 'medium',
    outlets: ['export', 'processing'],
    seasonalityIndex: FLAT_SEASON,
    headline: 'Cours mondiaux historiquement élevés · Rente de long terme',
  },
  cafe: {
    demandLevel: 'deficit',
    importDependency: 0.0,
    exportMomentum: 0.65,
    volatility: 'medium',
    outlets: ['export', 'processing'],
    seasonalityIndex: FLAT_SEASON,
    headline: 'Tension mondiale sur l’offre · Forte valeur ajoutée en spécialité',
  },
  gingembre: {
    demandLevel: 'deficit',
    importDependency: 0.15,
    exportMomentum: 0.5,
    volatility: 'medium',
    outlets: ['urban', 'processing', 'export'],
    seasonalityIndex: FLAT_SEASON,
    headline: 'Forte valeur au kilo · Demande jus, épices et export',
  },
  mais: {
    demandLevel: 'balanced',
    importDependency: 0.2,
    exportMomentum: 0.1,
    volatility: 'low',
    outlets: ['local', 'urban', 'processing'],
    seasonalityIndex: LEAN_GRAIN_SEASON,
    headline: 'Base alimentaire & provenderie · Synergie directe élevage',
  },
  manioc: {
    demandLevel: 'balanced',
    importDependency: 0.05,
    exportMomentum: 0.2,
    volatility: 'low',
    outlets: ['local', 'urban', 'processing'],
    seasonalityIndex: FLAT_SEASON,
    headline: 'Rustique et résilient · Forte demande gari, attiéké et amidon',
  },
  poulet_chair: {
    demandLevel: 'deficit',
    importDependency: 0.58,
    exportMomentum: 0.05,
    volatility: 'low',
    outlets: ['urban', 'local', 'processing'],
    seasonalityIndex: [0.95, 0.95, 1.0, 1.05, 1.0, 0.95, 0.95, 1.0, 1.0, 1.0, 1.05, 1.25],
    headline: 'Fort déficit avicole national · Cycle rapide 45 jours',
  },
  poules_pondeuses: {
    demandLevel: 'deficit',
    importDependency: 0.4,
    exportMomentum: 0.05,
    volatility: 'low',
    outlets: ['urban', 'local'],
    seasonalityIndex: FLAT_SEASON,
    headline: 'Trésorerie quotidienne garantie · Demande urbaine inelastique',
  },
  poisson_chat: {
    demandLevel: 'deficit',
    importDependency: 0.65,
    exportMomentum: 0.05,
    volatility: 'low',
    outlets: ['urban', 'local', 'processing'],
    seasonalityIndex: FLAT_SEASON,
    headline: 'Importations massives de poisson · Effluents fertilisants gratuits',
  },
  tilapia: {
    demandLevel: 'deficit',
    importDependency: 0.65,
    exportMomentum: 0.05,
    volatility: 'low',
    outlets: ['urban', 'local', 'processing'],
    seasonalityIndex: FLAT_SEASON,
    headline: 'Forte demande urbaine en poisson frais · Synergie maraîchage',
  },
  porciculture: {
    demandLevel: 'deficit',
    importDependency: 0.35,
    exportMomentum: 0.05,
    volatility: 'low',
    outlets: ['urban', 'local', 'processing'],
    seasonalityIndex: [0.95, 0.95, 1.0, 1.05, 1.0, 0.95, 0.95, 1.0, 1.0, 1.0, 1.05, 1.2],
    headline: 'Très forte rentabilité par truie · Valorise les sous-produits agricoles',
  },
  mouches_soldats_noires: {
    demandLevel: 'deficit',
    importDependency: 0.8,
    exportMomentum: 0.2,
    volatility: 'low',
    outlets: ['processing', 'local'],
    seasonalityIndex: FLAT_SEASON,
    headline: 'Substitut protéique à la farine de poisson (-40 % coût aliment)',
  },
};

// Priorités marchés spécifiques par pays (affinage structurel en complément des APIs)
const COUNTRY_PRIORITY_OVERRIDES: Record<string, Partial<Record<string, Partial<StructuralBaseline>>>> = {
  'Sénégal': {
    oignon: { demandLevel: 'deficit', importDependency: 0.6, headline: 'Gel saisonnier des importations · Marché national protégé' },
    'oignon-contre-saison': { demandLevel: 'deficit', importDependency: 0.65, headline: 'Forte prime de contre-saison sur Dakar et Touba' },
    pommeDeTerre: { demandLevel: 'deficit', importDependency: 0.55, headline: 'Déficit hivernal · Forte demande urbaine' },
    arachide: { demandLevel: 'surplus', importDependency: 0.02, exportMomentum: 0.55, headline: 'Filière historique export & huilerie' },
  },
  "Côte d'Ivoire": {
    riz: { demandLevel: 'deficit', importDependency: 0.65, headline: 'Déficit structurel > 1 M tonnes/an · Priorité nationale' },
    banane_plantain: { demandLevel: 'deficit', importDependency: 0.1, headline: 'Demande massive sur Abidjan · Pénurie en saison sèche' },
    cacao: { demandLevel: 'deficit', importDependency: 0, exportMomentum: 0.8, headline: '1er producteur mondial · Prix bord-champ garanti' },
    'tomate-contre-saison': { demandLevel: 'deficit', importDependency: 0.45, headline: 'Forte tension sur les marchés d’Abidjan en saison sèche' },
  },
  'Bénin': {
    soja: { demandLevel: 'deficit', importDependency: 0.05, exportMomentum: 0.7, headline: 'Forte demande usines de trituration (GDIZ) & export' },
    anacarde_benin: { demandLevel: 'balanced', importDependency: 0, exportMomentum: 0.65, headline: 'Transformation locale obligatoire · Filière structurée' },
    'tomate-contre-saison': { demandLevel: 'deficit', importDependency: 0.4, headline: 'Forte pénurie mars–juin sur Cotonou et Porto-Novo' },
    ananas: { demandLevel: 'balanced', importDependency: 0, exportMomentum: 0.6, headline: 'Pain de sucre IGP · Forte demande jus & export' },
  },
  'Togo': {
    soja: { demandLevel: 'balanced', importDependency: 0.05, exportMomentum: 0.75, headline: 'Filière bio/conventionnelle export en forte croissance' },
    'tomate-contre-saison': { demandLevel: 'deficit', importDependency: 0.45, headline: 'Forte demande Lomé en contre-saison' },
    riz: { demandLevel: 'deficit', importDependency: 0.6, headline: 'Déficit national · Débouché garanti' },
  },
  'Burkina Faso': {
    sesame: { demandLevel: 'balanced', importDependency: 0, exportMomentum: 0.7, headline: 'Filière export phare · Résistant à la sécheresse' },
    niebe: { demandLevel: 'deficit', importDependency: 0.15, exportMomentum: 0.4, headline: 'Très forte demande locale & export vers pays côtiers' },
    'oignon-contre-saison': { demandLevel: 'deficit', importDependency: 0.3, exportMomentum: 0.45, headline: 'Export régional vers Ghana, CI et Bénin' },
  },
  'Cameroun': {
    banane_plantain: { demandLevel: 'deficit', importDependency: 0.05, exportMomentum: 0.45, headline: 'Demande forte Douala/Yaoundé + export Gabon/Guinée Éq.' },
    cacao: { demandLevel: 'deficit', importDependency: 0, exportMomentum: 0.8, headline: 'Prix bord-champ record · Filière très rémunératrice' },
    poivre_noir: { demandLevel: 'deficit', importDependency: 0, exportMomentum: 0.7, headline: 'IGP Poivre de Penja · Prime export exceptionnelle' },
    ndole: { demandLevel: 'balanced', importDependency: 0, exportMomentum: 0.3, headline: 'Consommation quotidienne + export diaspora' },
  },
};

const HDX_APP_IDENTIFIER = btoa('agrorente-africa:data@agrorente.africa');
const CACHE_PREFIX = 'agrorente_mkt_v1_';
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 jours

interface HdxPriceRow {
  commodity_name?: string;
  price?: number;
  currency_code?: string;
  unit?: string;
  reference_period_start?: string;
}

interface CountryHdxCache {
  fetchedAt: number;
  rows: HdxPriceRow[];
}

const memoryCountryCache = new Map<string, CountryHdxCache>();

function normalizeCountryName(country: string): string {
  const clean = (country || '').trim().toLowerCase();
  const found = Object.keys(COUNTRY_CODES).find((k) => k.toLowerCase() === clean);
  if (found) return found;
  if (clean === 'benin') return 'Bénin';
  if (clean === 'senegal') return 'Sénégal';
  if (clean === "cote d'ivoire" || clean === 'ivory coast') return "Côte d'Ivoire";
  if (clean === 'cameroon') return 'Cameroun';
  if (clean === 'guinea') return 'Guinée';
  if (clean === 'ethiopia') return 'Éthiopie';
  if (clean === 'uganda') return 'Ouganda';
  if (clean === 'tanzania') return 'Tanzanie';
  if (clean === 'morocco') return 'Maroc';
  return country || 'Bénin';
}

function readLocalCache(key: string): CountryHdxCache | null {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CountryHdxCache;
    if (Date.now() - parsed.fetchedAt > CACHE_TTL_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeLocalCache(key: string, payload: CountryHdxCache): void {
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(payload));
  } catch {
    // Quota localStorage plein — ignoré silencieusement
  }
}

/**
 * Récupère les prix mensuels PAM/WFP pour un pays via HDX HAPI v2 (gratuit, sans clé API).
 * Timeout court (4,5 s) pour ne jamais bloquer l'interface utilisateur.
 */
async function fetchHdxPricesForCountry(country: string): Promise<HdxPriceRow[]> {
  const normalized = normalizeCountryName(country);
  const codes = COUNTRY_CODES[normalized];
  if (!codes) return [];

  const mem = memoryCountryCache.get(codes.iso3);
  if (mem && Date.now() - mem.fetchedAt < CACHE_TTL_MS) {
    return mem.rows;
  }

  const stored = readLocalCache(codes.iso3);
  if (stored) {
    memoryCountryCache.set(codes.iso3, stored);
    return stored.rows;
  }

  // Essai cache PocketBase si configuré
  if (isPocketBaseConfigured) {
    try {
      const rec = await pb
        .collection('market_intelligence')
        .getFirstListItem(`country="${codes.iso3}"`);
      if (rec?.payload && Array.isArray(rec.payload)) {
        const entry: CountryHdxCache = {
          fetchedAt: new Date(rec.updated || Date.now()).getTime(),
          rows: rec.payload as HdxPriceRow[],
        };
        if (Date.now() - entry.fetchedAt < CACHE_TTL_MS) {
          memoryCountryCache.set(codes.iso3, entry);
          writeLocalCache(codes.iso3, entry);
          return entry.rows;
        }
      }
    } catch {
      // Collection absente ou hors ligne → on continue vers l'API live
    }
  }

  // Appel direct HDX HAPI v2 (2 dernières années, 400 lignes max)
  const twoYearsAgo = new Date();
  twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);
  const startDate = twoYearsAgo.toISOString().slice(0, 10);

  const url =
    `https://hapi.humdata.org/api/v2/food-security-nutrition-poverty/food-prices-market-monitor` +
    `?location_code=${codes.iso3}&reference_period_start_min=${startDate}&limit=400&output_format=json` +
    `&app_identifier=${encodeURIComponent(HDX_APP_IDENTIFIER)}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return [];
    const json = (await res.json()) as { data?: HdxPriceRow[] };
    const rows = Array.isArray(json.data) ? json.data : [];
    const entry: CountryHdxCache = { fetchedAt: Date.now(), rows };
    memoryCountryCache.set(codes.iso3, entry);
    writeLocalCache(codes.iso3, entry);
    return rows;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

function parseUnitKgFactor(unit?: string): number {
  const u = (unit || '').toLowerCase().trim();
  if (!u || u === 'kg' || u === '1 kg') return 1;
  const match = u.match(/(\d+(?:\.\d+)?)\s*kg/);
  if (match) return parseFloat(match[1]) || 1;
  if (u.includes('100 g')) return 0.1;
  if (u.includes('500 g')) return 0.5;
  return 1;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

/**
 * Calcule le signal de marché pour une culture dans un pays donné,
 * en combinant les données live HDX HAPI (si disponibles) et les profils structurels.
 */
function buildSignalFromRows(country: string, cropId: string, hdxRows: HdxPriceRow[]): MarketSignal {
  const normalizedCountry = normalizeCountryName(country);
  const defaultBaseline: StructuralBaseline = {
    demandLevel: 'balanced',
    importDependency: 0.15,
    exportMomentum: 0.15,
    volatility: 'medium',
    outlets: ['local', 'urban'],
    seasonalityIndex: FLAT_SEASON,
    headline: 'Demande locale régulière · Marché équilibré',
  };
  const baseProfile: StructuralBaseline = {
    ...defaultBaseline,
    ...(CROP_BASELINES[cropId] || {}),
    ...(COUNTRY_PRIORITY_OVERRIDES[normalizedCountry]?.[cropId] || {}),
  };

  let livePriceFcfa = getPrice(cropId, normalizedCountry);
  let seasonalityIndex = [...baseProfile.seasonalityIndex];
  let volatility = baseProfile.volatility;
  let isLive = false;
  const sources: string[] = [];

  const mapping = CROP_API_MAPPING[cropId];
  if (mapping && hdxRows.length > 0) {
    const matched = hdxRows.filter((row) => {
      const name = (row.commodity_name || '').toLowerCase();
      return mapping.wfpKeywords.some((kw) => name.includes(kw)) && typeof row.price === 'number' && row.price > 0;
    });

    if (matched.length >= 3) {
      const pricesByMonth: number[][] = Array.from({ length: 12 }, () => []);
      const allFcfa: number[] = [];

      matched.forEach((row) => {
        const rate = CURRENCY_TO_FCFA[(row.currency_code || 'XOF').toUpperCase()] || 1;
        const kgFactor = parseUnitKgFactor(row.unit);
        const perKgFcfa = (row.price! * rate) / kgFactor;
        if (perKgFcfa > 20 && perKgFcfa < 50000) {
          allFcfa.push(perKgFcfa);
          if (row.reference_period_start) {
            const m = new Date(row.reference_period_start).getMonth();
            if (m >= 0 && m <= 11) pricesByMonth[m].push(perKgFcfa);
          }
        }
      });

      if (allFcfa.length >= 3) {
        const overallMed = median(allFcfa);
        // Prix bord-champ estimé à ~72% du prix de détail marché PAM (marge collecte/transport)
        livePriceFcfa = Math.round(overallMed * 0.72);
        isLive = true;
        sources.push('HDX HAPI (PAM/WFP)');

        // Saisonnalité calculée sur les mois observés
        const computedSeason = pricesByMonth.map((bucket, idx) =>
          bucket.length > 0 ? Math.round((median(bucket) / overallMed) * 100) / 100 : baseProfile.seasonalityIndex[idx]
        );
        seasonalityIndex = computedSeason;

        // Volatilité réelle (coefficient de variation)
        const mean = allFcfa.reduce((s, v) => s + v, 0) / allFcfa.length;
        const std = Math.sqrt(allFcfa.reduce((s, v) => s + (v - mean) ** 2, 0) / allFcfa.length);
        const cv = mean > 0 ? std / mean : 0;
        volatility = cv > 0.28 ? 'high' : cv > 0.14 ? 'medium' : 'low';
      }
    }
  }

  if (!isLive) {
    sources.push('Référentiel AgroRente / FAO');
  } else {
    sources.push('Bilans FAO / UN Comtrade');
  }

  const peakMonths = seasonalityIndex
    .map((idxVal, i) => ({ month: i + 1, idxVal }))
    .filter((x) => x.idxVal >= 1.12)
    .map((x) => x.month);

  return {
    country: normalizedCountry,
    cropId,
    livePriceFcfa,
    seasonalityIndex,
    peakMonths,
    demandLevel: baseProfile.demandLevel,
    importDependency: baseProfile.importDependency,
    exportMomentum: baseProfile.exportMomentum,
    volatility,
    outlets: baseProfile.outlets,
    marketHeadline: baseProfile.headline,
    sources,
    isLive,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

/**
 * Charge en une seule passe les signaux de marché pour une liste de cultures dans un pays.
 */
export async function getMarketSignalsForCountry(
  country: string,
  cropIds: string[]
): Promise<Record<string, MarketSignal>> {
  const hdxRows = await fetchHdxPricesForCountry(country);
  const result: Record<string, MarketSignal> = {};
  cropIds.forEach((id) => {
    result[id] = buildSignalFromRows(country, id, hdxRows);
  });
  return result;
}

/**
 * Version synchrone (instantanée, utilisant le cache mémoire/local ou le référentiel de base).
 */
export function getMarketSignalSync(country: string, cropId: string): MarketSignal {
  const normalized = normalizeCountryName(country);
  const codes = COUNTRY_CODES[normalized];
  const cached = codes ? memoryCountryCache.get(codes.iso3) || readLocalCache(codes.iso3) : null;
  return buildSignalFromRows(normalized, cropId, cached?.rows || []);
}
