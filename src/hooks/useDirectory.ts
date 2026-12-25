import { useState, useEffect, useCallback, useMemo } from 'react';
import { directoryService, DEFAULT_ORGANIZATION_TYPES } from '../services/directoryService';
import { externalDirectoryService } from '../services/externalDirectoryService';
import { staticContacts } from '../data/staticContacts';
import { pb, isPocketBaseConfigured } from '../lib/pocketbase';
import { useCountryPack } from '../context/CountryPackContext';
import type { Organization, OrganizationType, Specialization } from '../types/directory';
import {
  extractSpecializations,
  filterAndSortOrganizations,
  type DirectoryFilterState,
} from '../utils/directoryUtils';

export type DirectoryFilters = DirectoryFilterState;

interface UseDirectoryReturn {
  organizations: Organization[];
  totalCount: number;
  types: OrganizationType[];
  specializations: Specialization[];
  loading: boolean;
  error: string | null;
  filters: DirectoryFilters;
  setFilters: (filters: DirectoryFilters) => void;
  resetFilters: () => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  refreshData: () => Promise<void>;
  userLocation: { lat: number; lng: number } | null;
  activeCountryName: string | null;
}

function formatStaticContacts(): Organization[] {
  const now = new Date().toISOString();
  return staticContacts.map((c, idx) => ({
    ...c,
    id: c.id || `static-${idx}`,
    name: c.name || 'Organisation Agricole',
    location: c.location || 'Afrique de l’Ouest',
    country: c.country || 'Régional',
    verification_status: 'verified' as const,
    is_verified: c.is_verified ?? true,
    is_certified: c.is_certified ?? true,
    is_premium: c.is_premium ?? false,
    type_id: c.type?.id || 'static',
    rating: c.rating ?? 4.9,
    reviews_count: c.reviews_count ?? 0,
    owner_id: 'system',
    updated_at: now,
    created_at: c.created_at || now,
  })) as Organization[];
}

export const useDirectory = (): UseDirectoryReturn => {
  const { activePack } = useCountryPack();
  const [rawOrganizations, setRawOrganizations] = useState<Organization[]>([]);
  const [types, setTypes] = useState<OrganizationType[]>(DEFAULT_ORGANIZATION_TYPES);
  const [dbSpecializations, setDbSpecializations] = useState<Specialization[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<DirectoryFilters>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);

  const activeCountryName = activePack?.countryName || null;

  // Récupérer la localisation utilisateur (profil terrain ou géolocalisation navigateur)
  useEffect(() => {
    const fetchUserLocation = async () => {
      try {
        if (isPocketBaseConfigured && pb.authStore.model) {
          const userId = pb.authStore.model.id;
          try {
            const profiles = await pb.collection('land_profiles').getList(1, 1, {
              filter: `user_id = "${userId}"`,
              sort: '-created',
            });
            if (profiles.items.length > 0) {
              const profile = profiles.items[0];
              if (profile.latitude && profile.longitude) {
                setUserLocation({ lat: profile.latitude, lng: profile.longitude });
                return;
              }
            }
          } catch {
            // Fallback silencieux
          }
        }

        if (typeof navigator !== 'undefined' && navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (position) => {
              setUserLocation({
                lat: position.coords.latitude,
                lng: position.coords.longitude,
              });
            },
            () => {
              // Refus ou indisponibilité silencieux
            }
          );
        }
      } catch {
        // Ignore
      }
    };

    fetchUserLocation();
  }, []);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      let orgsData: Organization[] = [];
      let typesData: OrganizationType[] = [];
      let specsData: Specialization[] = [];

      if (isPocketBaseConfigured) {
        const [o, t, s] = await Promise.all([
          directoryService.getOrganizations().catch(() => [] as Organization[]),
          directoryService.getOrganizationTypes().catch(() => DEFAULT_ORGANIZATION_TYPES),
          directoryService.getSpecializations().catch(() => [] as Specialization[]),
        ]);
        orgsData = o;
        typesData = t;
        specsData = s;
      } else {
        typesData = DEFAULT_ORGANIZATION_TYPES;
      }

      // Fusion : DB + Inscriptions locales POC + Contacts statiques & Country Packs
      const localRegistered = directoryService.getLocalRegisteredOrganizations();
      const staticFormatted = formatStaticContacts();

      const merged: Organization[] = [];
      const seenNames = new Set<string>();

      const pushUnique = (org: Organization) => {
        const key = (org.name || '').toLowerCase().trim();
        if (!key || seenNames.has(key)) return;
        seenNames.add(key);
        merged.push(org);
      };

      orgsData.forEach(pushUnique);
      localRegistered.forEach(pushUnique);
      staticFormatted.forEach(pushUnique);

      // Enrichissement externe OSM/Wikidata (caché 24h, timeout 6s) uniquement si un pays précis est sélectionné
      if (filters.country) {
        try {
          const externalOrgs = await externalDirectoryService.fetchAgriBusinesses(
            filters.country,
            filters.type
          );
          externalOrgs.forEach((org: Organization) => pushUnique(org));
        } catch {
          // Ne bloque jamais l'affichage des partenaires vérifiés
        }
      }

      setRawOrganizations(merged);

      // Fusionne les types DB avec nos catégories de référence
      const mergedTypes = [...typesData];
      DEFAULT_ORGANIZATION_TYPES.forEach((cat) => {
        if (!mergedTypes.find((t) => t.name === cat.name)) {
          mergedTypes.push(cat);
        }
      });
      setTypes(mergedTypes);
      setDbSpecializations(specsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors du chargement de l’annuaire');
    } finally {
      setLoading(false);
    }
  }, [filters.country, filters.type]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Spécialisations dérivées dynamiquement de tous les acteurs disponibles (jamais vide hors-ligne)
  const specializations = useMemo(
    () => extractSpecializations(rawOrganizations, dbSpecializations),
    [rawOrganizations, dbSpecializations]
  );

  // Filtrage & tri unifiés sur 100 % des acteurs (DB + Statiques + CountryPacks + OSM/Wikidata)
  const organizations = useMemo(
    () =>
      filterAndSortOrganizations(rawOrganizations, {
        searchQuery,
        filters,
        activeCountryName,
        userLocation,
      }),
    [rawOrganizations, searchQuery, filters, activeCountryName, userLocation]
  );

  const resetFilters = useCallback(() => {
    setFilters({});
    setSearchQuery('');
  }, []);

  return {
    organizations,
    totalCount: rawOrganizations.length,
    types,
    specializations,
    loading,
    error,
    filters,
    setFilters,
    resetFilters,
    searchQuery,
    setSearchQuery,
    refreshData: fetchData,
    userLocation,
    activeCountryName,
  };
};
