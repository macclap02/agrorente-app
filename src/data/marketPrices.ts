/**
 * Prix moyens bord-champ / gros en FCFA (XOF) par kg (ou unité de vente) en Afrique de l'Ouest & Centre.
 * Sources indicatives : moyennes régionales observées (marchés UEMOA/CEDEAO, FAO/FEWS NET).
 * Ces prix servent de valeurs de référence prudentes pour le simulateur.
 */

// Base de référence régionale (FCFA/kg) couvrant toutes les cultures végétales du catalogue
export const defaultPrices: Record<string, number> = {
  // Céréales & Légumineuses
  mais: 200,
  riz: 350,
  sorgho: 220,
  mil: 240,
  fonio: 900,
  ble_tropical: 320,
  soja: 350,
  niebe: 580,
  arachide: 520,
  pois_angole: 620,
  pois_chiche: 820,
  sesame: 950,
  coton: 300,

  // Tubercules & Racines
  manioc: 110,
  igname: 320,
  taro: 280,
  'patate-douce-orange': 260,
  pommeDeTerre: 400,

  // Fruits & Pérennes
  ananas: 250,
  banane: 250,
  banane_plantain: 340,
  papaye_solo: 480,
  cacao: 1900,
  cafe: 1850,
  hevea: 580,
  'mangue-contre-saison': 480,
  avocat: 550,
  fraise: 2800,
  raisin: 2200,
  pitaya: 2500,
  passion_fruit: 850,
  anacarde_benin: 450,
  palmier_huile: 95, // Régime de noix de palme frais bord-champ (FCFA/kg)
  canne_sucre: 35, // Canne fraîche bord-champ (~35 000 FCFA/tonne)
  macadamia: 2200,

  // Légumes, Feuilles & Maraîchage
  'tomate-contre-saison': 550,
  oignon: 350,
  'oignon-contre-saison': 650,
  ail: 1400,
  'ail-contre-saison': 1900,
  gombo: 450,
  piment: 900,
  melon_charentais: 1200,
  pasteque: 210,
  aubergine_africaine: 420,
  amarante: 250,
  grande_morelle: 300,
  corete: 280,
  ndole: 350,
  oseille_guinee: 300,
  feuille_manioc: 220,
  patate_feuille: 200,

  // Épices, Plantes médicinales & Alternatives
  gingembre: 850,
  curcuma: 1100,
  poivre_noir: 5200,
  mouches_soldats_noires: 850,
  poules_pondeuses: 2500,
  porciculture: 1950,
  cuniculture: 2900,
  heliciculture: 3000,
  moringa: 1200,
  njansan: 2400,
  bobimbi: 1200,
  ricin: 450,
  jatropha: 180,
  mushrooms: 3500,
  champignon_paris: 4000,
  spiruline: 18000, // Poudre sèche
  apiculture: 3500, // Miel pur (FCFA/kg)
};

// Multiplicateurs régionaux réalistes par pays (base 1.00 = moyenne côtière UEMOA)
const COUNTRY_PRICE_MULTIPLIER: Record<string, number> = {
  'Bénin': 0.98,
  'Togo': 0.98,
  "Côte d'Ivoire": 1.0,
  'Burkina Faso': 1.05,
  'Mali': 1.06,
  'Sénégal': 1.12,
  'Niger': 1.15,
  'Ghana': 1.02,
  'Nigeria': 0.95,
  'Cameroun': 0.96,
  'Guinée': 1.03,
  'Guinée-Bissau': 1.05,
  'Gambie': 1.08,
  'Libéria': 1.06,
  'Sierra Leone': 1.05,
  'Cap-Vert': 1.25,
};

// Ajustements spécifiques documentés par pays
export const countryPrices: Record<string, Record<string, number>> = {
  'Bénin': {
    ananas: 250,
    fraise: 2600,
    gingembre: 850,
    avocat: 550,
    moringa: 1100,
    njansan: 2400,
    bobimbi: 1200,
    ricin: 450,
    'tomate-contre-saison': 620,
    anacarde_benin: 425,
    coton: 300,
    mais: 190,
    riz: 340,
  },
  "Côte d'Ivoire": {
    ananas: 220,
    fraise: 2500,
    gingembre: 750,
    avocat: 480,
    'tomate-contre-saison': 480,
    anacarde_benin: 400,
    palmier_huile: 95,
  },
  'Sénégal': {
    ananas: 340,
    fraise: 3000,
    gingembre: 950,
    avocat: 650,
    oignon: 380,
    'oignon-contre-saison': 720,
    'tomate-contre-saison': 560,
  },
  'Togo': {
    ananas: 260,
    fraise: 2600,
    gingembre: 830,
    avocat: 530,
    'tomate-contre-saison': 520,
    soja: 360,
  },
  'Burkina Faso': {
    ananas: 320,
    gingembre: 900,
    oignon: 360,
    'tomate-contre-saison': 500,
    sesame: 980,
  },
  'Cameroun': {
    ananas: 230,
    avocat: 450,
    gingembre: 750,
    ndole: 320,
    njansan: 2200,
    bobimbi: 1100,
  },
};

function normalizeCountryKey(country: string): string {
  const clean = country.trim().toLowerCase();
  const match = Object.keys(COUNTRY_PRICE_MULTIPLIER).find((k) => k.toLowerCase() === clean);
  if (match) return match;
  if (clean === 'benin') return 'Bénin';
  if (clean === 'senegal') return 'Sénégal';
  if (clean === "cote d'ivoire" || clean === 'ivory coast') return "Côte d'Ivoire";
  if (clean === 'cameroon') return 'Cameroun';
  if (clean === 'guinea') return 'Guinée';
  return country;
}

/**
 * Retourne le prix de référence en FCFA/kg pour une culture et un pays.
 * Retourne `0` si la culture n'est pas référencée afin de laisser `calculationService`
 * exploiter les prix propres définis dans `crops.ts` ou `crops_financial_data.ts` (jamais de fallback 1000 FCFA/kg aveugle).
 */
export const getPrice = (cropId: string, country: string): number => {
  if (!cropId) return 0;
  const normalizedCountry = country ? normalizeCountryKey(country) : '';

  const exactCountryPrice = normalizedCountry ? countryPrices[normalizedCountry]?.[cropId] : undefined;
  if (exactCountryPrice && exactCountryPrice > 0) {
    return exactCountryPrice;
  }

  const base = defaultPrices[cropId];
  if (!base || base <= 0) return 0;

  const mult = normalizedCountry ? COUNTRY_PRICE_MULTIPLIER[normalizedCountry] || 1 : 1;
  return Math.round(base * mult);
};
