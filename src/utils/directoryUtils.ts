import type { Organization, Specialization } from '../types/directory';
import type { Opportunity } from '../types/database';
import type { LandParcel } from '../types/workspace';
import { calculateDistance } from './distanceCalculator';

export type TerrainNeedCategory =
  | 'all'
  | 'offtakers'
  | 'seeds'
  | 'equipment'
  | 'financing'
  | 'advisory';

export interface TerrainNeedOption {
  id: TerrainNeedCategory;
  label: string;
  shortLabel: string;
  icon: string;
  description: string;
}

export const TERRAIN_NEED_CATEGORIES: TerrainNeedOption[] = [
  {
    id: 'all',
    label: 'Tous les acteurs',
    shortLabel: 'Tous',
    icon: '🌍',
    description: 'L’ensemble de l’écosystème agricole vérifié',
  },
  {
    id: 'offtakers',
    label: 'Acheteurs & Usines',
    shortLabel: 'Acheteurs & Usines',
    icon: '🏭',
    description: 'Usines de transformation, coopératives export & marchés de gros',
  },
  {
    id: 'seeds',
    label: 'Pépinières & Semences',
    shortLabel: 'Pépinières & Intrants',
    icon: '🌱',
    description: 'Plants certifiés, vitroplants, semences améliorées et intrants',
  },
  {
    id: 'equipment',
    label: 'Irrigation & Machinisme',
    shortLabel: 'Irrigation & Matériel',
    icon: '💧',
    description: 'Goutte-à-goutte, pompage solaire, tracteurs, chambres froides & logistique',
  },
  {
    id: 'financing',
    label: 'Financement & Guichets',
    shortLabel: 'Financement',
    icon: '🏛️',
    description: 'Fonds nationaux (FNDA, MIFA, DER, FIRCA), banques agricoles & bailleurs',
  },
  {
    id: 'advisory',
    label: 'Conseil, Labos & Recherche',
    shortLabel: 'Conseil & Labos',
    icon: '🔬',
    description: 'Instituts agronomiques, analyses de sol, fermes modèles & experts terrain',
  },
];

export interface DirectoryFilterState {
  type?: string;
  country?: string;
  specialization?: string;
  needCategory?: TerrainNeedCategory;
  verified?: boolean;
  certified?: boolean;
  premium?: boolean;
  maxDistance?: number;
  localOnly?: boolean;
}

export function normalizeDirectoryText(value: string | null | undefined): string {
  return (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const PLACEHOLDER_PHONE_PATTERNS = ['1234567', '0000000', '9999999', '1111111'];

/**
 * Nettoie et valide un numéro de téléphone / WhatsApp avant de générer un lien wa.me.
 * Empêche définitivement les liens cassés `https://wa.me/undefined` ou numéros factices.
 */
export function getCleanPhoneDigits(raw?: string | null): string | null {
  if (!raw) return null;
  const digits = raw.replace(/[^0-9]/g, '');
  if (digits.length < 8 || digits.length > 15) return null;
  if (PLACEHOLDER_PHONE_PATTERNS.some((p) => digits.includes(p))) return null;
  return digits;
}

export function getWhatsAppUrl(
  org: Pick<Organization, 'whatsapp_number' | 'contact_phone' | 'name'>,
  customMessage?: string
): string | null {
  const digits = getCleanPhoneDigits(org.whatsapp_number) || getCleanPhoneDigits(org.contact_phone);
  if (!digits) return null;
  const msg =
    customMessage ||
    `Bonjour ${org.name}, je vous contacte via AgroRente Africa concernant vos services.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
}

export function getOrgSpecNames(org: Partial<Organization>): string[] {
  if (!Array.isArray(org.specializations)) return [];
  return org.specializations
    .map((s) => {
      const entry = s as { specialization?: { name?: string }; name?: string };
      return entry?.specialization?.name || entry?.name || '';
    })
    .filter((name): name is string => Boolean(name && name.trim()));
}

export function makeSpecializations(
  orgId: string,
  names: string[]
): Organization['specializations'] {
  const now = new Date().toISOString();
  return names.map((name, idx) => ({
    organization_id: orgId,
    specialization_id: `spec-${normalizeDirectoryText(name).replace(/[^a-z0-9]+/g, '-')}-${idx}`,
    specialization: {
      id: `spec-${normalizeDirectoryText(name).replace(/[^a-z0-9]+/g, '-')}`,
      name,
      created_at: now,
    },
  }));
}

export function matchesTerrainNeed(
  org: Partial<Organization>,
  need: TerrainNeedCategory | undefined
): boolean {
  if (!need || need === 'all') return true;

  const haystack = normalizeDirectoryText(
    [
      org.type?.name || '',
      org.name || '',
      org.description || '',
      ...getOrgSpecNames(org),
    ].join(' ')
  );

  switch (need) {
    case 'offtakers':
      return /(usine|transformation|acheteur|export|cooperative|marche|offtaker|gdiz|cajou|soja|rizerie|conditionnement|collecte)/.test(
        haystack
      );
    case 'seeds':
      return /(pepiniere|semence|plant|vitroplant|intrant|engrais|phytosanitaire|bouture|alevin)/.test(
        haystack
      );
    case 'equipment':
      return /(irrigation|goutte|machinisme|materiel|tracteur|pompe|solaire|froid|logistique|transport|serre|equipement|forage)/.test(
        haystack
      );
    case 'financing':
      return /(financement|guichet|fnda|mifa|der|firca|banque|credit|subvention|garantie|fida|fonds|institution publique|organisation internationale)/.test(
        haystack
      );
    case 'advisory':
      return /(conseil|recherche|institut|inrab|isra|cnra|itra|inera|irad|ancar|atda|laboratoire|analyse de sol|ferme modele|formation|vulgarisation|expert)/.test(
        haystack
      );
    default:
      return true;
  }
}

export function extractSpecializations(
  organizations: Organization[],
  dbSpecs: Specialization[] = []
): Specialization[] {
  const map = new Map<string, Specialization>();

  dbSpecs.forEach((s) => {
    if (s?.name) map.set(normalizeDirectoryText(s.name), s);
  });

  const now = new Date().toISOString();
  organizations.forEach((org) => {
    getOrgSpecNames(org).forEach((name) => {
      const key = normalizeDirectoryText(name);
      if (key && !map.has(key)) {
        map.set(key, {
          id: `spec-${key.replace(/[^a-z0-9]+/g, '-')}`,
          name,
          created_at: now,
        });
      }
    });
  });

  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}

export function filterAndSortOrganizations(
  organizations: Organization[],
  options: {
    searchQuery?: string;
    filters?: DirectoryFilterState;
    activeCountryName?: string | null;
    userLocation?: { lat: number; lng: number } | null;
  }
): Organization[] {
  const { searchQuery = '', filters = {}, activeCountryName, userLocation } = options;
  const queryNorm = normalizeDirectoryText(searchQuery);
  const countryNorm = normalizeDirectoryText(filters.country);
  const typeNorm = normalizeDirectoryText(filters.type);
  const specNorm = normalizeDirectoryText(filters.specialization);
  const activePackNorm = normalizeDirectoryText(activeCountryName);

  // 1. Calcul des distances si coordonnées disponibles
  let list = organizations.map((org) => {
    if (userLocation && typeof org.latitude === 'number' && typeof org.longitude === 'number') {
      return {
        ...org,
        distance: calculateDistance(userLocation.lat, userLocation.lng, org.latitude, org.longitude),
      };
    }
    return org;
  });

  // 2. Filtrage unifié (DB + Statiques + CountryPacks + OSM/Wikidata)
  list = list.filter((org) => {
    if (countryNorm) {
      const orgCountryNorm = normalizeDirectoryText(org.country);
      if (orgCountryNorm !== countryNorm) return false;
    }

    if (typeNorm) {
      const orgTypeNorm = normalizeDirectoryText(org.type?.name);
      if (orgTypeNorm !== typeNorm && !orgTypeNorm.includes(typeNorm)) return false;
    }

    if (filters.needCategory && filters.needCategory !== 'all') {
      if (!matchesTerrainNeed(org, filters.needCategory)) return false;
    }

    if (specNorm) {
      const specsText = normalizeDirectoryText(getOrgSpecNames(org).join(' '));
      const fallbackText = normalizeDirectoryText(`${org.name} ${org.description || ''}`);
      if (!specsText.includes(specNorm) && !fallbackText.includes(specNorm)) return false;
    }

    if (filters.verified && !org.is_verified) return false;
    if (filters.certified && !org.is_certified) return false;
    if (filters.premium && !org.is_premium) return false;

    if (userLocation) {
      if (filters.localOnly && (org.distance === undefined || org.distance >= 100)) return false;
      if (
        filters.maxDistance &&
        org.distance !== undefined &&
        org.distance > filters.maxDistance
      ) {
        return false;
      }
    }

    if (queryNorm) {
      const searchable = normalizeDirectoryText(
        [
          org.name,
          org.description || '',
          org.location || '',
          org.country || '',
          org.local_landmarks || '',
          org.type?.name || '',
          ...getOrgSpecNames(org),
        ].join(' ')
      );
      const tokens = queryNorm.split(/\s+/).filter(Boolean);
      if (!tokens.every((t) => searchable.includes(t))) return false;
    }

    return true;
  });

  // 3. Tri intelligent : Pays du CountryPack actif -> Elite -> Certifié -> Vérifié -> Distance -> Nom
  list.sort((a, b) => {
    if (activePackNorm && !countryNorm) {
      const aMatch = normalizeDirectoryText(a.country) === activePackNorm ? 0 : 1;
      const bMatch = normalizeDirectoryText(b.country) === activePackNorm ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
    }

    if (a.is_premium !== b.is_premium) return a.is_premium ? -1 : 1;
    if (a.is_certified !== b.is_certified) return a.is_certified ? -1 : 1;
    if (a.is_verified !== b.is_verified) return a.is_verified ? -1 : 1;

    if (a.distance !== undefined && b.distance === undefined) return -1;
    if (a.distance === undefined && b.distance !== undefined) return 1;
    if (a.distance !== undefined && b.distance !== undefined && a.distance !== b.distance) {
      return a.distance - b.distance;
    }

    return (a.name || '').localeCompare(b.name || '', 'fr');
  });

  return list;
}

export interface OpportunityEligibilityResult {
  eligible: boolean;
  matchedParcels: LandParcel[];
  reasons: string[];
}

/**
 * Évalue l'éligibilité automatique d'une opportunité de financement par rapport aux parcelles
 * enregistrées par l'utilisateur dans son Espace Terres.
 */
export function evaluateOpportunityEligibility(
  opportunity: Opportunity,
  parcels: LandParcel[]
): OpportunityEligibilityResult {
  if (!parcels || parcels.length === 0) {
    return { eligible: false, matchedParcels: [], reasons: [] };
  }

  const allowedCountries = (opportunity.criteria?.country || []).map(normalizeDirectoryText);
  const minSizeHa = opportunity.criteria?.min_size_ha || 0;

  const matchedParcels: LandParcel[] = [];
  const reasonsSet = new Set<string>();

  for (const parcel of parcels) {
    const parcelCountry = normalizeDirectoryText(parcel.country);
    const countryMatches =
      allowedCountries.length === 0 ||
      allowedCountries.some((c) => c === parcelCountry || c.includes(parcelCountry));

    if (!countryMatches) continue;

    const area = Number(parcel.areaHa || 0);
    if (area < minSizeHa) continue;

    matchedParcels.push(parcel);
    reasonsSet.add(`Pays éligible (${parcel.country})`);
    if (minSizeHa > 0) {
      reasonsSet.add(`Surface ${area} ha ≥ ${minSizeHa} ha`);
    }
  }

  return {
    eligible: matchedParcels.length > 0,
    matchedParcels,
    reasons: Array.from(reasonsSet),
  };
}
