import type { Organization } from '../types/directory';
import { getAllPackDirectoryContacts } from '../packs';
import { makeSpecializations } from '../utils/directoryUtils';

const NOW_ISO = '2026-01-15T00:00:00.000Z';

const baseStaticContacts: Partial<Organization>[] = [
  // ─── BÉNIN ─────────────────────────────────────────────────────────────
  {
    id: 'static-anacarde-benin',
    name: "Bénin Noix d'Anacarde (BNA)",
    description:
      'Transformation industrielle et exportation de noix de cajou certifiées Bio & Équitable. Contrats d’achat direct avec les coopératives du Borgou et des Collines.',
    country: 'Bénin',
    location: 'Parakou',
    latitude: 9.3372,
    longitude: 2.6303,
    type: { id: 'org-proc', name: 'Usine de transformation', created_at: NOW_ISO },
    contact_email: 'contact@bna-benin.com',
    is_verified: true,
    is_certified: true,
    is_premium: true,
    specializations: makeSpecializations('static-anacarde-benin', [
      'Anacarde',
      'Transformation',
      'Certification Bio',
      'Export',
    ]),
  },
  {
    id: 'static-bj-inrab',
    name: 'INRAB — Institut National des Recherches Agricoles du Bénin',
    description:
      'Laboratoire national d’analyses des sols, semences de pré-base (Maïs, Soja, Riz, Anacarde, Niébé) et itinéraires techniques homologués pour les 7 PDA.',
    country: 'Bénin',
    location: 'Cotonou / Niaouli (Allada)',
    latitude: 6.7364,
    longitude: 2.1389,
    type: { id: 'org-res', name: 'Recherche & Développement', created_at: NOW_ISO },
    website: 'https://inrab.org/',
    is_verified: true,
    is_certified: true,
    is_premium: false,
    specializations: makeSpecializations('static-bj-inrab', [
      'Semences certifiées',
      'Analyse de sol',
      'Maïs',
      'Soja',
      'Ananas',
    ]),
  },
  {
    id: 'static-bj-pepiniere-allada',
    name: 'Pépinière & Vitroplants du Plateau d’Allada',
    description:
      'Fourniture de rejets certifiés d’Ananas Pain de Sucre & Cayenne Lisse, plants greffés d’anacardier, manguier et agrumes pour les exploitations du Sud et Centre Bénin.',
    country: 'Bénin',
    location: 'Allada (Atlantique)',
    latitude: 6.6655,
    longitude: 2.1514,
    type: { id: 'org-pep', name: 'Pépinière', created_at: NOW_ISO },
    is_verified: true,
    is_certified: true,
    is_premium: true,
    specializations: makeSpecializations('static-bj-pepiniere-allada', [
      'Ananas',
      'Anacarde',
      'Semences certifiées',
      'Arboriculture',
    ]),
  },
  {
    id: 'static-bj-irrigation-solaire',
    name: 'AgriFlow Bénin — Irrigation Goutte-à-Goutte & Pompage Solaire',
    description:
      'Étude hydraulique, kits goutte-à-goutte haute pression pour maraîchage contre-saison (tomate, piment, oignon), forages solaires et chambres froides modulaires.',
    country: 'Bénin',
    location: 'Abomey-Calavi / Bohicon',
    latitude: 6.4485,
    longitude: 2.3557,
    type: { id: 'org-equip', name: 'Matériel Agricole', created_at: NOW_ISO },
    is_verified: true,
    is_certified: true,
    is_premium: true,
    specializations: makeSpecializations('static-bj-irrigation-solaire', [
      'Irrigation',
      'Pompage solaire',
      'Tomate',
      'Chaîne du froid',
    ]),
  },
  {
    id: 'static-bj-pisciculture-oueme',
    name: 'Pôle Aquacole & Écloserie de l’Ouémé (Clarias & Tilapia)',
    description:
      'Production d’alevins calibrés de Poisson-Chat (Clarias gariepinus) et Tilapia monosexe, fourniture d’aliment flottant extrudé et montage de bacs hors-sol PEHD.',
    country: 'Bénin',
    location: 'Porto-Novo / Adjohoun',
    latitude: 6.4969,
    longitude: 2.6289,
    type: { id: 'org-farm', name: 'Ferme Modèle', created_at: NOW_ISO },
    is_verified: true,
    is_certified: true,
    is_premium: false,
    specializations: makeSpecializations('static-bj-pisciculture-oueme', [
      'Pisciculture',
      'Poisson-Chat',
      'Tilapia',
      'Bacs hors-sol',
    ]),
  },

  // ─── CÔTE D'IVOIRE ─────────────────────────────────────────────────────
  {
    id: 'static-firca-ci',
    name: 'FIRCA (Fonds Interprofessionnel pour la Recherche et le Conseil Agricoles)',
    description:
      "Financement de la recherche agronomique, de la formation aux métiers agricoles et du conseil agricole en Côte d'Ivoire (Cacao, Hévéa, Anacarde, Vivrier).",
    country: "Côte d'Ivoire",
    location: 'Abidjan',
    latitude: 5.3599,
    longitude: -4.0083,
    type: { id: 'org-pub', name: 'Institution Publique', created_at: NOW_ISO },
    contact_phone: '+225 27 22 52 81 81',
    website: 'https://firca.ci/',
    is_verified: true,
    is_certified: true,
    is_premium: false,
    specializations: makeSpecializations('static-firca-ci', [
      'Financement',
      'Conseil agronomique',
      'Cacao',
      'Anacarde',
    ]),
  },
  {
    id: 'static-cnra-ci',
    name: 'CNRA (Centre National de Recherche Agronomique)',
    description:
      "Leader de la recherche agronomique en Côte d'Ivoire. Amélioration des plantes, semences certifiées, protection des cultures et systèmes agroforestiers.",
    country: "Côte d'Ivoire",
    location: 'Abidjan / Bouaké',
    latitude: 5.3245,
    longitude: -4.1195,
    type: { id: 'org-res', name: 'Recherche & Développement', created_at: NOW_ISO },
    website: 'http://www.cnra.ci/',
    is_verified: true,
    is_certified: true,
    is_premium: false,
    specializations: makeSpecializations('static-cnra-ci', [
      'Semences certifiées',
      'Cacao',
      'Hévéa',
      'Ananas',
      'Analyse de sol',
    ]),
  },
  {
    id: 'static-ci-cajou-korhogo',
    name: 'Pôle Transformation Cajou & Mangue du Nord (Korhogo)',
    description:
      'Décorticage industriel d’anacarde, séchage de mangues export et contractualisation avec les coopératives du Poro et du Tchologo.',
    country: "Côte d'Ivoire",
    location: 'Korhogo',
    latitude: 9.458,
    longitude: -5.6296,
    type: { id: 'org-proc', name: 'Usine de transformation', created_at: NOW_ISO },
    is_verified: true,
    is_certified: true,
    is_premium: true,
    specializations: makeSpecializations('static-ci-cajou-korhogo', [
      'Anacarde',
      'Mangue',
      'Transformation',
      'Export',
    ]),
  },

  // ─── SÉNÉGAL ───────────────────────────────────────────────────────────
  {
    id: 'static-ancar-sn',
    name: 'ANCAR (Agence Nationale de Conseil Agricole et Rural)',
    description:
      'Conseil agricole de proximité, vulgarisation des innovations techniques et appui aux organisations de producteurs au Sénégal.',
    country: 'Sénégal',
    location: 'Dakar',
    latitude: 14.7167,
    longitude: -17.4677,
    type: { id: 'org-pub', name: 'Institution Publique', created_at: NOW_ISO },
    contact_phone: '+221 33 821 00 00',
    website: 'http://www.ancar.sn/',
    is_verified: true,
    is_certified: true,
    is_premium: false,
    specializations: makeSpecializations('static-ancar-sn', [
      'Conseil agronomique',
      'Riz',
      'Arachide',
      'Maraîchage',
    ]),
  },
  {
    id: 'static-isra-sn',
    name: 'ISRA (Institut Sénégalais de Recherches Agricoles)',
    description:
      'Recherche agronomique, production de semences certifiées (Sahel 108/134, mil, arachide) et modèles de culture adaptés au climat sahélien.',
    country: 'Sénégal',
    location: 'Dakar / Bambey',
    latitude: 14.6937,
    longitude: -17.4441,
    type: { id: 'org-res', name: 'Recherche & Développement', created_at: NOW_ISO },
    website: 'https://www.isra.sn/',
    is_verified: true,
    is_certified: true,
    is_premium: false,
    specializations: makeSpecializations('static-isra-sn', [
      'Semences certifiées',
      'Riz',
      'Arachide',
      'Analyse de sol',
    ]),
  },
  {
    id: 'static-agropharm-sn',
    name: 'Agropharm Sénégal',
    description:
      "Fournisseur majeur d'intrants agricoles, matériel d'irrigation goutte-à-goutte, serres agricoles et solutions phytosanitaires.",
    country: 'Sénégal',
    location: 'Dakar',
    latitude: 14.7024,
    longitude: -17.436,
    type: { id: 'org-priv', name: "Fournisseur d'intrants", created_at: NOW_ISO },
    contact_phone: '+221 33 832 15 15',
    is_verified: true,
    is_certified: false,
    is_premium: true,
    specializations: makeSpecializations('static-agropharm-sn', [
      'Irrigation',
      'Intrants',
      'Tomate',
      'Oignon',
    ]),
  },
  {
    id: 'static-pepiniere-sedhiou',
    name: 'Pépinière Semences Sédhiou',
    description:
      'Spécialiste des plants fruitiers greffés (Mangues, Anacardes, Agrumes) et semences maraîchères certifiées pour la Casamance.',
    country: 'Sénégal',
    location: 'Sédhiou (Casamance)',
    latitude: 12.7081,
    longitude: -15.5569,
    type: { id: 'org-pep', name: 'Pépinière', created_at: NOW_ISO },
    is_verified: true,
    is_certified: true,
    is_premium: false,
    specializations: makeSpecializations('static-pepiniere-sedhiou', [
      'Anacarde',
      'Mangue',
      'Semences certifiées',
      'Maraîchage',
    ]),
  },

  // ─── TOGO / BURKINA / CAMEROUN / RÉGIONAL ──────────────────────────────
  {
    id: 'static-tg-itra',
    name: 'ITRA — Institut Togolais de Recherche Agronomique',
    description:
      'Recherche variétale, analyses physico-chimiques des sols et certification de semences (Soja biologique, Maïs, Ananas, Riz) au Togo.',
    country: 'Togo',
    location: 'Lomé',
    latitude: 6.2156,
    longitude: 1.2015,
    type: { id: 'org-res', name: 'Recherche & Développement', created_at: NOW_ISO },
    website: 'https://itra.tg/',
    is_verified: true,
    is_certified: true,
    is_premium: false,
    specializations: makeSpecializations('static-tg-itra', [
      'Soja',
      'Maïs',
      'Analyse de sol',
      'Semences certifiées',
    ]),
  },
  {
    id: 'static-bf-inera',
    name: 'INERA — Institut de l’Environnement et de Recherches Agricoles',
    description:
      'Semences résilientes à la sécheresse (Sésame, Niébé, Sorgho, Maïs, Anacarde), techniques zaï et conseil agro-écologique au Burkina Faso.',
    country: 'Burkina Faso',
    location: 'Ouagadougou / Farako-Bâ',
    latitude: 12.3714,
    longitude: -1.5197,
    type: { id: 'org-res', name: 'Recherche & Développement', created_at: NOW_ISO },
    website: 'https://www.inera.bf/',
    is_verified: true,
    is_certified: true,
    is_premium: false,
    specializations: makeSpecializations('static-bf-inera', [
      'Sésame',
      'Niébé',
      'Anacarde',
      'Semences certifiées',
    ]),
  },
  {
    id: 'static-cm-irad',
    name: 'IRAD — Institut de Recherche Agricole pour le Développement',
    description:
      'Plants de Cacao, Banane Plantain (PIF), Palmier à huile, Maïs et appui pisciculture/élevage au Cameroun.',
    country: 'Cameroun',
    location: 'Yaoundé / Nkolbisson',
    latitude: 3.8667,
    longitude: 11.45,
    type: { id: 'org-res', name: 'Recherche & Développement', created_at: NOW_ISO },
    website: 'https://irad.cm/',
    is_verified: true,
    is_certified: true,
    is_premium: false,
    specializations: makeSpecializations('static-cm-irad', [
      'Cacao',
      'Banane Plantain',
      'Pisciculture',
      'Semences certifiées',
    ]),
  },
  {
    id: 'static-fao-raf',
    name: "FAO - Bureau Régional pour l'Afrique",
    description:
      "Organisation des Nations Unies pour l'alimentation et l'agriculture. Appui technique, projets de développement durable et statistiques agricoles.",
    country: 'Ghana',
    location: 'Accra',
    latitude: 5.56,
    longitude: -0.2057,
    type: { id: 'org-intl', name: 'Organisation Internationale', created_at: NOW_ISO },
    contact_email: 'FAO-RAF@fao.org',
    website: 'https://www.fao.org/africa/fr/',
    is_verified: true,
    is_certified: true,
    is_premium: false,
    logo_url: 'https://www.fao.org/typo3conf/ext/fao_theme/Resources/Public/Images/fao-logo-fr.svg',
    specializations: makeSpecializations('static-fao-raf', [
      'Conseil agronomique',
      'Financement',
      'Agroécologie',
    ]),
  },
  {
    id: 'static-ifad-west',
    name: 'FIDA (Fonds International de Développement Agricole)',
    description:
      'Financement de projets de développement rural, structuration de coopératives et résilience climatique en Afrique de l’Ouest et du Centre.',
    country: 'Régional',
    location: 'Dakar / Abidjan',
    latitude: 14.7167,
    longitude: -17.4677,
    type: { id: 'org-intl', name: 'Organisation Internationale', created_at: NOW_ISO },
    website: 'https://www.ifad.org/fr/',
    is_verified: true,
    is_certified: true,
    is_premium: false,
    specializations: makeSpecializations('static-ifad-west', [
      'Financement',
      'Coopératives',
      'Irrigation',
    ]),
  },
];

// Enrichit automatiquement les contacts des Country Strategy Packs avec des spécialisations & coordonnées par défaut si absentes
const PACK_DEFAULT_COORDS: Record<string, { lat: number; lng: number }> = {
  Bénin: { lat: 6.3703, lng: 2.3912 },
  Togo: { lat: 6.1319, lng: 1.2228 },
  "Côte d'Ivoire": { lat: 5.3599, lng: -4.0083 },
  Sénégal: { lat: 14.7167, lng: -17.4677 },
};

function enrichPackContact(contact: Partial<Organization>): Partial<Organization> {
  const id = contact.id || `static-pack-${(contact.name || 'org').slice(0, 16)}`;
  const coords = PACK_DEFAULT_COORDS[contact.country || ''];
  const existingSpecs = contact.specializations && contact.specializations.length > 0;
  const inferredSpecs: string[] = [];
  const text = `${contact.name || ''} ${contact.description || ''}`.toLowerCase();

  if (text.includes('fnda') || text.includes('mifa') || text.includes('financement') || text.includes('guichet')) {
    inferredSpecs.push('Financement');
  }
  if (text.includes('gdiz') || text.includes('transformation')) inferredSpecs.push('Transformation');
  if (text.includes('cajou') || text.includes('anacarde')) inferredSpecs.push('Anacarde');
  if (text.includes('soja')) inferredSpecs.push('Soja');
  if (text.includes('ananas')) inferredSpecs.push('Ananas');
  if (text.includes('semence') || text.includes('vitroplant')) inferredSpecs.push('Semences certifiées');
  if (text.includes('atda') || text.includes('conseil')) inferredSpecs.push('Conseil agronomique');

  return {
    ...contact,
    latitude: contact.latitude ?? coords?.lat,
    longitude: contact.longitude ?? coords?.lng,
    specializations: existingSpecs
      ? contact.specializations
      : inferredSpecs.length > 0
        ? makeSpecializations(id, inferredSpecs)
        : undefined,
  };
}

export const staticContacts: Partial<Organization>[] = [
  ...getAllPackDirectoryContacts().map(enrichPackContact),
  ...baseStaticContacts,
];
