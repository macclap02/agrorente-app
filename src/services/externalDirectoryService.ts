/**
 * Service pour interroger Overpass (OpenStreetMap) et Wikidata.
 * Inclut un cache mémoire + localStorage (TTL 24h) et un timeout strict (6s)
 * pour garantir une expérience fluide sans jamais bloquer l'Annuaire.
 */

import type { Organization } from '../types/directory';

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 6000;
const CACHE_PREFIX = 'agrorente_ext_dir_v2_';

type ExternalOrg = Organization;

interface OsmElement {
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat?: number; lon?: number };
  tags?: Record<string, string>;
}

interface WikidataBinding {
  item: { value: string };
  itemLabel: { value: string };
  itemDescription?: { value: string };
  website?: { value: string };
  logo?: { value: string };
  image?: { value: string };
}

const memoryCache = new Map<string, { ts: number; data: ExternalOrg[] }>();

function getCached(key: string): ExternalOrg[] | null {
  const mem = memoryCache.get(key);
  if (mem && Date.now() - mem.ts < CACHE_TTL_MS) {
    return mem.data;
  }
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(`${CACHE_PREFIX}${key}`);
      if (raw) {
        const parsed = JSON.parse(raw) as { ts: number; data: ExternalOrg[] };
        if (parsed && Date.now() - parsed.ts < CACHE_TTL_MS && Array.isArray(parsed.data)) {
          memoryCache.set(key, parsed);
          return parsed.data;
        }
      }
    }
  } catch {
    // Ignore storage quota or JSON issues
  }
  return null;
}

function setCached(key: string, data: ExternalOrg[]): void {
  const entry = { ts: Date.now(), data };
  memoryCache.set(key, entry);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(entry));
    }
  } catch {
    // Ignore quota issues
  }
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = FETCH_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export const externalDirectoryService = {
  async fetchAgriBusinesses(country: string, category?: string) {
    const cacheKey = `${country}|${category || 'all'}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    const [osmResults, wdResults] = await Promise.all([
      this.fetchFromOSM(country, category),
      this.fetchFromWikidata(country, category),
    ]);

    const all = [...wdResults, ...osmResults];
    const seen = new Set<string>();
    const merged = all.filter((item) => {
      const name = (item.name || '').toLowerCase().trim();
      if (!name || seen.has(name)) return false;
      seen.add(name);
      return true;
    });

    if (merged.length > 0) {
      setCached(cacheKey, merged);
    }
    return merged;
  },

  async fetchFromOSM(country: string, category?: string) {
    const countryBbox: Record<string, string> = {
      Sénégal: '12.3,-17.6,16.7,-11.3',
      "Côte d'Ivoire": '4.3,-8.6,10.8,-2.4',
      Mali: '10.1,-12.3,25.0,4.3',
      'Burkina Faso': '9.4,-5.5,15.1,2.4',
      Bénin: '6.2,0.7,12.5,3.9',
      Togo: '6.1,0.1,11.2,1.9',
      Guinée: '7.1,-15.1,12.7,-7.6',
      Cameroun: '1.6,8.5,13.1,16.2',
      Gabon: '-3.9,8.5,2.4,14.5',
      'RD Congo': '-13.5,12.2,5.4,31.3',
      Burundi: '-4.5,29.0,-2.3,30.9',
      Rwanda: '-2.9,28.8,-1.0,30.9',
      Madagascar: '-25.7,43.2,-11.9,50.5',
      Maroc: '21.3,-17.2,35.9,-1.0',
      Tunisie: '30.1,7.5,37.6,11.6',
      Mauritanie: '14.7,-17.1,27.3,-4.8',
      Niger: '11.7,0.1,23.5,16.1',
      Ghana: '4.7,-3.3,11.2,1.2',
      Nigeria: '4.2,2.6,13.9,14.7',
    };

    const bbox = countryBbox[country];
    if (!bbox) return [];

    const tagMap: Record<string, string[]> = {
      Pépinière: ['landuse=nursery', 'shop=garden_centre'],
      Coopérative: ['office=cooperative', 'industrial=agriculture', 'agriculture=yes'],
      'Usine de transformation': ['man_made=silo', 'craft=agricultural_product_processing'],
      "Fournisseur d'intrants": ['shop=agrarian', 'shop=seed', 'shop=fertilizer'],
      'Expert Conseil': ['office=consulting', 'agriculture=yes'],
      'Transport / Logistique': ['industrial=cold_store', 'storage=grain'],
      'Matériel Agricole': ['shop=tractor', 'craft=agricultural_machinery'],
      Marché: ['amenity=marketplace'],
      'Ferme Modèle': ['shop=farm'],
    };

    const tags = tagMap[category || ''] || ['shop=agrarian', 'industrial=agriculture', 'landuse=nursery'];

    const subQueries = tags
      .map(
        (t) => `
          node[${t}](${bbox});
          way[${t}](${bbox});
        `
      )
      .join('\n');

    const query = `
      [out:json][timeout:8];
      (
        ${subQueries}
      );
      out center 40;
    `;

    try {
      const response = await fetchWithTimeout('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        body: query,
      });

      if (!response.ok) return [];

      const data = await response.json();

      const categoryImages: Record<string, string> = {
        Pépinière: 'https://images.unsplash.com/photo-1463123081488-729f651b052d?auto=format&fit=crop&q=60',
        'Usine de transformation': 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&q=60',
        Coopérative: 'https://images.unsplash.com/photo-1557221162-ffcc9775d0f2?auto=format&fit=crop&q=60',
        'Matériel Agricole': 'https://images.unsplash.com/photo-1594488654009-847fc58097d7?auto=format&fit=crop&q=60',
        default: 'https://images.unsplash.com/photo-1516253593875-bd7ba052fbc5?auto=format&fit=crop&q=60',
      };

      const excludedKeywords = [
        'airline',
        'railway',
        'airport',
        'station',
        'bank',
        'hotel',
        'tourism',
        'insurance',
        'sncf',
        'air france',
        'royal air maroc',
        'ethiopian air',
      ];

      return ((data.elements || []) as OsmElement[])
        .filter((el) => {
          if (!el.tags || !el.tags.name) return false;
          const name = el.tags.name.toLowerCase();
          if (excludedKeywords.some((key) => name.includes(key))) return false;
          if (el.tags.office === 'government' || el.tags.office === 'consulting') {
            const isAgri =
              name.includes('agri') ||
              name.includes('rural') ||
              name.includes('ferme') ||
              name.includes('elevage') ||
              name.includes('pêche') ||
              name.includes('fao');
            if (!isAgri) return false;
          }
          return true;
        })
        .slice(0, 35)
        .map((el): ExternalOrg => {
          const tags = el.tags || {};
          const lat = typeof el.lat === 'number' ? el.lat : el.center?.lat;
          const lon = typeof el.lon === 'number' ? el.lon : el.center?.lon;
          const now = new Date().toISOString();
          return {
            id: `osm-${el.id}`,
            name: tags.name || 'Établissement Agricole',
            type_id: 'osm-type',
            description:
              tags.description ||
              tags.note ||
              "Point d'intérêt agricole répertorié sur OpenStreetMap.",
            country,
            location: tags['addr:city'] || tags['addr:suburb'] || country,
            latitude: typeof lat === 'number' ? lat : undefined,
            longitude: typeof lon === 'number' ? lon : undefined,
            contact_phone: tags.phone || tags['contact:phone'] || '',
            contact_email: tags.email || tags['contact:email'] || '',
            website: tags.website || tags['contact:website'] || '',
            type: { id: 'osm-type', name: category || 'Secteur Rural', created_at: now },
            verification_status: 'none',
            is_verified: false,
            is_certified: false,
            is_premium: false,
            rating: 0,
            reviews_count: 0,
            owner_id: 'osm',
            image_url: categoryImages[category || ''] || categoryImages.default,
            logo_url: undefined,
            created_at: now,
            updated_at: now,
            specializations: [],
          };
        });
    } catch {
      return [];
    }
  },

  async fetchFromWikidata(country: string, category?: string) {
    const countryIds: Record<string, string> = {
      Sénégal: 'Q1041',
      "Côte d'Ivoire": 'Q1008',
      Mali: 'Q912',
      'Burkina Faso': 'Q965',
      Bénin: 'Q962',
      Togo: 'Q945',
      Niger: 'Q1032',
      Cameroun: 'Q1009',
      Ghana: 'Q117',
      Nigeria: 'Q1033',
      Gabon: 'Q1000',
      'RD Congo': 'Q974',
      Maroc: 'Q1028',
      Tunisie: 'Q948',
      Madagascar: 'Q1019',
    };

    const countryId = countryIds[country];
    if (!countryId) return [];

    const sparqlQuery = `
      SELECT ?item ?itemLabel ?itemDescription ?website ?logo ?image WHERE {
        ?item (wdt:P31/wdt:P279*) ?type.
        VALUES ?type {
          wd:Q13220391 wd:Q42817 wd:Q189110 wd:Q15911738
        }
        ?item wdt:P17 wd:${countryId}.
        OPTIONAL { ?item wdt:P856 ?website. }
        OPTIONAL { ?item wdt:P154 ?logo. }
        OPTIONAL { ?item wdt:P18 ?image. }
        SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,en". }
      }
      LIMIT 15
    `;

    const url = `https://query.wikidata.org/sparql?query=${encodeURIComponent(sparqlQuery)}&format=json`;

    try {
      const response = await fetchWithTimeout(url, {
        headers: { Accept: 'application/sparql-results+json' },
      });
      if (!response.ok) return [];

      const data = await response.json();

      return ((data.results?.bindings || []) as WikidataBinding[]).map((b): ExternalOrg => {
        const now = new Date().toISOString();
        return {
          id: `wd-${b.item.value.split('/').pop()}`,
          name: b.itemLabel.value,
          type_id: 'wd-type',
          description:
            b.itemDescription?.value ||
            'Institution ou organisme de référence identifié via Wikidata.',
          country,
          location: country,
          website: b.website?.value || '',
          type: { id: 'wd-type', name: category || 'Institution Publique', created_at: now },
          verification_status: 'verified',
          is_verified: true,
          is_certified: false,
          is_premium: false,
          rating: 0,
          reviews_count: 0,
          owner_id: 'wikidata',
          logo_url: b.logo?.value || undefined,
          image_url:
            b.image?.value ||
            'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&q=60',
          created_at: now,
          updated_at: now,
          specializations: [],
        };
      });
    } catch {
      return [];
    }
  },

  async fetchById(id: string): Promise<ExternalOrg | null> {
    if (id.startsWith('osm-')) {
      const osmId = id.replace('osm-', '');
      const query = `[out:json][timeout:8];(node(${osmId});way(${osmId});relation(${osmId}););out center;`;
      try {
        const response = await fetchWithTimeout('https://overpass-api.de/api/interpreter', {
          method: 'POST',
          body: query,
        });
        const data = await response.json();
        const el = data.elements?.[0] as OsmElement | undefined;
        if (!el) return null;
        const lat = typeof el.lat === 'number' ? el.lat : el.center?.lat;
        const lon = typeof el.lon === 'number' ? el.lon : el.center?.lon;
        const now = new Date().toISOString();
        return {
          id,
          name: el.tags?.name || 'Établissement Agricole',
          type_id: 'osm-type',
          description:
            el.tags?.description ||
            el.tags?.note ||
            "Point d'intérêt agricole répertorié sur OpenStreetMap.",
          country: 'Afrique',
          location: el.tags?.['addr:city'] || el.tags?.['addr:suburb'] || 'Localisation vérifiée',
          latitude: typeof lat === 'number' ? lat : undefined,
          longitude: typeof lon === 'number' ? lon : undefined,
          contact_phone: el.tags?.phone || el.tags?.['contact:phone'] || '',
          contact_email: el.tags?.email || el.tags?.['contact:email'] || '',
          website: el.tags?.website || el.tags?.['contact:website'] || '',
          type: { id: 'osm-type', name: 'Secteur Rural', created_at: now },
          verification_status: 'none',
          is_verified: false,
          is_certified: false,
          is_premium: false,
          rating: 0,
          reviews_count: 0,
          owner_id: 'osm',
          image_url:
            'https://images.unsplash.com/photo-1516253593875-bd7ba052fbc5?auto=format&fit=crop&q=60',
          created_at: now,
          updated_at: now,
          specializations: [],
        };
      } catch {
        return null;
      }
    }

    if (id.startsWith('wd-')) {
      const wdId = id.replace('wd-', '');
      const sparqlQuery = `
        SELECT ?itemLabel ?itemDescription ?website ?logo ?image WHERE {
          BIND(wd:${wdId} AS ?item)
          OPTIONAL { ?item wdt:P856 ?website. }
          OPTIONAL { ?item wdt:P154 ?logo. }
          OPTIONAL { ?item wdt:P18 ?image. }
          SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,en". }
        }
      `;
      const url = `https://query.wikidata.org/sparql?query=${encodeURIComponent(sparqlQuery)}&format=json`;
      try {
        const response = await fetchWithTimeout(url, {
          headers: { Accept: 'application/sparql-results+json' },
        });
        const data = await response.json();
        const b = data.results?.bindings?.[0] as WikidataBinding | undefined;
        if (!b) return null;
        const now = new Date().toISOString();
        return {
          id,
          name: b.itemLabel.value,
          type_id: 'wd-type',
          description: b.itemDescription?.value || 'Institution ou organisme de référence.',
          country: 'Afrique',
          location: 'Afrique',
          website: b.website?.value || '',
          type: { id: 'wd-type', name: 'Institution Publique', created_at: now },
          verification_status: 'verified',
          is_verified: true,
          is_certified: false,
          is_premium: false,
          rating: 0,
          reviews_count: 0,
          owner_id: 'wikidata',
          logo_url: b.logo?.value || undefined,
          image_url:
            b.image?.value ||
            'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&q=60',
          created_at: now,
          updated_at: now,
          specializations: [],
        };
      } catch {
        return null;
      }
    }
    return null;
  },
};
