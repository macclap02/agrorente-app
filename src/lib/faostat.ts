import { pb, isPocketBaseConfigured } from './pocketbase';

const BASE_URL = 'https://fenixservices.fao.org/faostat/api/v1/en/data/QC';

interface FAOStatData {
  year: number;
  value: number;
  unit: string;
  crop: string;
  country: string;
}

interface FAOApiItem {
  year: string | number;
  value: string | number;
  unit: string;
}

// Map des codes pays FAOSTAT
const countryCodeMap: Record<string, string> = {
  'Bénin': '53',
  'Burkina Faso': '233',
  'Cameroun': '32',
  'Cap-Vert': '35',
  "Côte d'Ivoire": '107',
  'Gambie': '75',
  'Ghana': '81',
  'Guinée': '90',
  'Guinée-Bissau': '175',
  'Libéria': '123',
  'Mali': '133',
  'Niger': '158',
  'Nigeria': '159',
  'Sénégal': '195',
  'Sierra Leone': '197',
  'Togo': '217',
};

// Map corrigée des codes cultures FAOSTAT (norme FAOSTAT QCL)
const cropCodeMap: Record<string, string> = {
  mais: '56',
  riz: '27',
  sorgho: '83',
  mil: '79',
  fonio: '94',
  soja: '236',
  sesame: '289',
  coton: '767',
  manioc: '125',
  igname: '137',
  taro: '136',
  'patate-douce-orange': '122',
  pommedeterre: '116',
  ananas: '574', // Code FAOSTAT correct pour Pineapples (571 = Mangues)
  mangue: '571',
  'mangue-contre-saison': '571',
  avocat: '572',
  banane: '486',
  anacarde_benin: '217',
  palmier_huile: '254',
  canne_sucre: '156',
  tomate: '388',
  'tomate-contre-saison': '388',
  oignon: '403',
  'oignon-contre-saison': '403',
  ail: '406',
  'ail-contre-saison': '406',
  gingembre: '720',
  piment: '689',
  gombo: '430', // Code FAOSTAT correct pour Okra (826 était Tabac)
  fraise: '544',
  raisin: '560',
  melon_charentais: '568',
};

const memoryCache = new Map<string, FAOStatData[]>();

export const getFAOStatData = async (
  country: string,
  crop: string,
  startYear: number = new Date().getFullYear() - 5,
  endYear: number = new Date().getFullYear(),
  elementCode: '5510' | '5419' = '5419'
): Promise<FAOStatData[]> => {
  const cacheKey = `${country}|${crop}|${elementCode}|${startYear}|${endYear}`;
  if (memoryCache.has(cacheKey)) {
    return memoryCache.get(cacheKey)!;
  }

  const countryCode = countryCodeMap[country];
  const cropCode = cropCodeMap[crop.toLowerCase()];
  if (!countryCode || !cropCode) {
    return [];
  }

  // 1. Lire le cache PocketBase uniquement si PocketBase est configuré (sans bloquer sur erreur)
  if (isPocketBaseConfigured) {
    try {
      const filter = `country="${country}" && crop="${crop}" && element="${elementCode}" && year >= ${startYear} && year <= ${endYear}`;
      const cachedRecords = await pb.collection('faostat_cache').getList(1, 50, {
        filter,
        sort: 'year',
      });
      if (cachedRecords.items.length > 0) {
        const mapped = cachedRecords.items.map((record) => ({
          year: record.year,
          value: record.value,
          unit: record.unit,
          crop: record.crop,
          country: record.country,
        })) as FAOStatData[];
        memoryCache.set(cacheKey, mapped);
        return mapped;
      }
    } catch {
      // Cache absent ou PocketBase injoignable : on continue sans bloquer
    }
  }

  // 2. Appel API FAOSTAT avec timeout court via fetch natif (sans dépendance axios)
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 4000);
  try {
    const query = new URLSearchParams({
      area: countryCode,
      item: cropCode,
      element: elementCode,
      year: `${startYear}:${endYear}`,
      show_codes: 'false',
      output_type: 'json',
    });
    const response = await fetch(`${BASE_URL}?${query.toString()}`, {
      signal: controller.signal,
    });
    if (!response.ok) {
      memoryCache.set(cacheKey, []);
      return [];
    }
    const payload = await response.json();

    if (!payload?.data || !Array.isArray(payload.data)) {
      memoryCache.set(cacheKey, []);
      return [];
    }

    const formattedData: (FAOStatData & { element: string })[] = payload.data
      .map((item: FAOApiItem) => ({
        year: Number(item.year),
        value: Number(item.value),
        unit: item.unit || 'hg/ha',
        crop,
        country,
        element: elementCode,
      }))
      .filter((item: FAOStatData) => Number.isFinite(item.value) && item.value > 0);

    memoryCache.set(cacheKey, formattedData);

    // Sauvegarde asynchrone best-effort si PocketBase configuré
    if (isPocketBaseConfigured && formattedData.length > 0) {
      Promise.allSettled(
        formattedData.map((item) =>
          pb.collection('faostat_cache').create({
            ...item,
            created_at: new Date().toISOString(),
          })
        )
      ).catch(() => {});
    }

    return formattedData;
  } catch {
    memoryCache.set(cacheKey, []);
    return [];
  } finally {
    clearTimeout(timeoutId);
  }
};

export const getHistoricalYields = async (
  country: string,
  cropId: string,
  years: number = 5
): Promise<{ year: number; yield: number }[]> => {
  const endYear = new Date().getFullYear() - 1;
  const startYear = endYear - years;

  try {
    const data = await getFAOStatData(country, cropId, startYear, endYear, '5419');
    return data.map((item) => {
      let yieldKgHa = item.value;
      const unitLower = (item.unit || '').toLowerCase();
      if (unitLower.includes('hg/ha')) {
        yieldKgHa = item.value * 0.1;
      } else if (unitLower.includes('t/ha')) {
        yieldKgHa = item.value * 1000;
      }
      return {
        year: item.year,
        yield: yieldKgHa,
      };
    });
  } catch {
    return [];
  }
};
