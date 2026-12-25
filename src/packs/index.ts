/**
 * Registre central des Country Strategy Packs — AgroRente Core
 * Gère :
 * 1. Le mode "Pan-Africain" (détection automatique du pack selon le pays sélectionné ou le GPS)
 * 2. Le mode "Dédié / Marque Blanche Pays" via `VITE_LOCKED_COUNTRY_PACK` (ex. `benin_agriconnect`)
 */

import type { Opportunity } from '../types/database';
import type { Organization } from '../types/directory';
import { beninAgriconnectPack } from './beninAgriconnect';
import { togoZaapPack, coteIvoirePniaPack, senegalPseDerPack } from './regionalPacks';
import type {
  CountryPackId,
  CountryStrategyPack,
  PriorityCropPolicy,
  PublicFinancingWindow,
  TerritorialPole,
} from './types';

export * from './types';
export { beninAgriconnectPack, togoZaapPack, coteIvoirePniaPack, senegalPseDerPack };

export const COUNTRY_PACKS: Record<CountryPackId, CountryStrategyPack> = {
  benin_agriconnect: beninAgriconnectPack,
  togo_zaap_mifa: togoZaapPack,
  ci_pnia: coteIvoirePniaPack,
  senegal_pse_der: senegalPseDerPack,
};

export const ALL_COUNTRY_PACKS: CountryStrategyPack[] = Object.values(COUNTRY_PACKS);

function normalizeText(value: string): string {
  return (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

/**
 * Si `VITE_LOCKED_COUNTRY_PACK` est défini (ex. déploiement dédié `benin.agrorente.africa`),
 * verrouille l'application sur ce pack sans modifier le code source.
 */
export function getLockedCountryPack(overrideEnv?: string): CountryStrategyPack | null {
  const raw = (overrideEnv ?? (import.meta.env?.VITE_LOCKED_COUNTRY_PACK || '')).trim().toLowerCase();
  if (!raw) return null;
  const direct = COUNTRY_PACKS[raw as CountryPackId];
  if (direct) return direct;
  return (
    ALL_COUNTRY_PACKS.find(
      (p) => normalizeText(p.countryName) === normalizeText(raw) || p.countryCode.toLowerCase() === raw
    ) || null
  );
}

export function getCountryPackById(id: CountryPackId | null | undefined): CountryStrategyPack | null {
  if (!id) return null;
  return COUNTRY_PACKS[id] || null;
}

export function getCountryPackForCountry(countryName?: string | null): CountryStrategyPack | null {
  if (!countryName) return null;
  const target = normalizeText(countryName);
  return (
    ALL_COUNTRY_PACKS.find(
      (pack) =>
        normalizeText(pack.countryName) === target ||
        pack.countryCode.toLowerCase() === target ||
        (target === 'ivory coast' && pack.countryCode === 'CI')
    ) || null
  );
}

/**
 * Retourne la politique prioritaire d'une culture pour un pays donné (ou null si hors filières prioritaires).
 */
export function getPriorityCropPolicy(
  countryOrPack: string | CountryStrategyPack | null | undefined,
  cropId?: string | null
): PriorityCropPolicy | null {
  if (!countryOrPack || !cropId) return null;
  const pack =
    typeof countryOrPack === 'string' ? getCountryPackForCountry(countryOrPack) : countryOrPack;
  if (!pack) return null;
  const normId = cropId.trim().toLowerCase();
  return (
    pack.priorityCrops.find((p) => {
      const pid = p.cropId.toLowerCase();
      if (pid === normId) return true;
      // Compatibilité alias anacarde / anacarde_benin
      if (pid === 'anacarde_benin' && normId === 'anacarde') return true;
      return false;
    }) || null
  );
}

/**
 * Détecte automatiquement le Pôle Territorial officiel (ex. ATDA PDA 1 à 7 au Bénin)
 * à partir des coordonnées GPS (ou à défaut du département/région).
 */
export function detectTerritorialPole(
  countryOrPack: string | CountryStrategyPack | null | undefined,
  lat?: number,
  lon?: number,
  departmentOrRegion?: string
): TerritorialPole | null {
  if (!countryOrPack) return null;
  const pack =
    typeof countryOrPack === 'string' ? getCountryPackForCountry(countryOrPack) : countryOrPack;
  if (!pack || pack.territorialPoles.length === 0) return null;

  if (typeof lat === 'number' && typeof lon === 'number' && Number.isFinite(lat) && Number.isFinite(lon)) {
    const byBbox = pack.territorialPoles.find(
      (pole) =>
        lat >= pole.bbox.minLat &&
        lat <= pole.bbox.maxLat &&
        lon >= pole.bbox.minLon &&
        lon <= pole.bbox.maxLon
    );
    if (byBbox) return byBbox;
  }

  if (departmentOrRegion) {
    const normDep = normalizeText(departmentOrRegion);
    const byDep = pack.territorialPoles.find((pole) =>
      pole.departments.some((d) => normDep.includes(normalizeText(d)) || normalizeText(d).includes(normDep))
    );
    if (byDep) return byDep;
  }

  return null;
}

export function getPrimaryFinancingWindow(
  countryOrPack: string | CountryStrategyPack | null | undefined
): PublicFinancingWindow | null {
  if (!countryOrPack) return null;
  const pack =
    typeof countryOrPack === 'string' ? getCountryPackForCountry(countryOrPack) : countryOrPack;
  if (!pack) return null;
  return (
    pack.financingWindows.find((w) => w.id === pack.primaryLoanWindowId) ||
    pack.financingWindows[0] ||
    null
  );
}

/**
 * Trie une liste de cultures en plaçant les filières prioritaires subventionnées du pack en tête.
 */
export function sortCropsByPackPriority<T extends { id: string; name?: string }>(
  cropsList: T[],
  pack: CountryStrategyPack | null
): T[] {
  if (!pack) return cropsList;
  const rankMap = new Map<string, number>();
  pack.priorityCrops.forEach((p) => rankMap.set(p.cropId.toLowerCase(), p.rank));

  return [...cropsList].sort((a, b) => {
    const rA = rankMap.get((a.id || '').toLowerCase()) ?? 999;
    const rB = rankMap.get((b.id || '').toLowerCase()) ?? 999;
    if (rA !== rB) return rA - rB;
    return (a.name || a.id).localeCompare(b.name || b.id, 'fr');
  });
}

export function getAllPackOpportunities(pack?: CountryStrategyPack | null): Opportunity[] {
  if (pack) return pack.opportunities;
  return ALL_COUNTRY_PACKS.flatMap((p) => p.opportunities);
}

export function getAllPackDirectoryContacts(pack?: CountryStrategyPack | null): Partial<Organization>[] {
  if (pack) return pack.institutionalDirectory;
  return ALL_COUNTRY_PACKS.flatMap((p) => p.institutionalDirectory);
}
