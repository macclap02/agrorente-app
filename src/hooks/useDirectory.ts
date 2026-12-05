import { useState, useEffect, useCallback } from 'react';
import { directoryService } from '../services/directoryService';
import { calculateDistance } from '../utils/distanceCalculator';
import { pb } from '../lib/pocketbase';
import type { Organization, OrganizationType, Specialization } from '../types/directory';
import type { LandProfile } from '../types/database';

interface DirectoryFilters {
  type?: string;
  country?: string;
  specialization?: string;
  verified?: boolean;
  certified?: boolean;
  premium?: boolean;
  maxDistance?: number;
  localOnly?: boolean;
}

interface UseDirectoryReturn {
  organizations: Organization[];
  types: OrganizationType[];
  specializations: Specialization[];
  loading: boolean;
  error: string | null;
  filters: DirectoryFilters;
  setFilters: (filters: DirectoryFilters) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  refreshData: () => Promise<void>;
  userLocation: { lat: number; lng: number } | null;
}

import { externalDirectoryService } from '../services/externalDirectoryService';
import { staticContacts } from '../data/staticContacts';

export const useDirectory = (): UseDirectoryReturn => {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [types, setTypes] = useState<OrganizationType[]>([]);
  const [specializations, setSpecializations] = useState<Specialization[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<DirectoryFilters>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);

  // Récupérer la localisation de l'utilisateur
  useEffect(() => {
    const fetchUserLocation = async () => {
      try {
        // Priorité 1: Récupérer depuis le profil terrain de l'utilisateur
        if (pb.authStore.model) {
          const userId = pb.authStore.model.id;
          
          try {
            const profiles = await pb.collection('land_profiles').getList(1, 1, {
              filter: `user_id = "${userId}"`,
              sort: '-created'
            });

            if (profiles.items.length > 0) {
              const profile = profiles.items[0];
              if (profile.latitude && profile.longitude) {
                setUserLocation({
                  lat: profile.latitude,
                  lng: profile.longitude
                });
                return; // Utiliser la localisation du terrain
              }
            }
          } catch (e: any) {
            if (e?.status !== 0 && !e?.isAbort) {
              console.warn("Could not fetch land profile for location:", e?.message || e);
            }
          }
        }

        // Priorité 2: Géolocalisation du navigateur
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (position) => {
              setUserLocation({
                lat: position.coords.latitude,
                lng: position.coords.longitude
              });
            },
            (error) => {
              console.log('Geolocation not available:', error);
            }
          );
        }
      } catch (err) {
        console.error('Error fetching user location:', err);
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

      try {
        const [o, t, s] = await Promise.all([
          (searchQuery
            ? directoryService.searchOrganizations(searchQuery)
            : directoryService.getOrganizations({ ...filters })
          ).catch(() => [] as Organization[]),
          directoryService.getOrganizationTypes().catch(() => [] as OrganizationType[]),
          directoryService.getSpecializations().catch(() => [] as Specialization[])
        ]);
        orgsData = o;
        typesData = t;
        specsData = s;
      } catch (dbErr: any) {
        if (dbErr?.status !== 0 && !dbErr?.isAbort) {
          console.warn("Database directory fetch failed, falling back to static/external data only");
        }
      }

      // Enrich with static expert data and external data
      let enrichedOrgs = [...orgsData];
      
      // 1. Add static contacts (experts/institutions)
      const relevantStatic = staticContacts.filter(c => 
        !filters.country || c.country === filters.country || c.country === 'Régional' || c.country === 'Ghana' // FAO is regional HQs
      );
      
      const staticFormatted = relevantStatic.map(c => ({
        ...c,
        name: c.name || 'Organisation Sans Nom',
        location: c.location || 'N/A',
        country: c.country || 'N/A',
        verification_status: 'verified' as const,
        is_verified: true,
        is_certified: true,
        is_premium: c.is_premium || false,
        type_id: c.type?.id || 'static',
        rating: 5,
        reviews_count: 0,
        owner_id: 'system',
        updated_at: new Date().toISOString(),
        created_at: c.created_at || new Date().toISOString(),
      })) as Organization[];

      // Merge static contacts (avoid duplicates by name)
      const existingNames = new Set(enrichedOrgs.map((o: Organization) => o.name.toLowerCase()));
      staticFormatted.forEach(org => {
        if (!existingNames.has(org.name.toLowerCase())) {
          enrichedOrgs.push(org);
          existingNames.add(org.name.toLowerCase());
        }
      });

      // 2. Add external OSM data if a country is selected
      if (filters.country) {
        try {
          const externalOrgs = await externalDirectoryService.fetchAgriBusinesses(
            filters.country,
            filters.type
          );
          // Add external orgs that don't duplicate names already in the DB or static list
          const uniqueExternal = externalOrgs.filter((o: Organization) => !existingNames.has(o.name.toLowerCase()));
          enrichedOrgs = [...enrichedOrgs, ...uniqueExternal];
        } catch (e) {
          console.warn("Could not fetch external directory data", e);
        }
      }

      // Calculer la distance pour chaque organisation si localisation disponible
      if (userLocation) {
        enrichedOrgs = enrichedOrgs.map((org: Organization) => {
          if (org.latitude && org.longitude) {
            const distance = calculateDistance(
              userLocation.lat,
              userLocation.lng,
              org.latitude,
              org.longitude
            );
            return { ...org, distance };
          }
          return { ...org, distance: undefined };
        });

        // Appliquer les filtres de distance
        if (filters.localOnly) {
          // Filtrer uniquement les organisations à moins de 100 km
          enrichedOrgs = enrichedOrgs.filter((org: Organization) =>
            org.distance !== undefined && org.distance < 100
          );
        } else if (filters.maxDistance) {
          // Filtrer selon le rayon défini
          enrichedOrgs = enrichedOrgs.filter((org: Organization) =>
            org.distance === undefined || org.distance <= filters.maxDistance!
          );
        }

        // Tri intelligent par distance
        enrichedOrgs.sort((a: Organization, b: Organization) => {
          // Priorité 1: Organisations Premium
          if (a.is_premium && !b.is_premium) return -1;
          if (!a.is_premium && b.is_premium) return 1;

          // Priorité 2: Certifiés
          if (a.is_certified && !b.is_certified) return -1;
          if (!a.is_certified && b.is_certified) return 1;

          // Priorité 3: Vérifiés
          if (a.is_verified && !b.is_verified) return -1;
          if (!a.is_verified && b.is_verified) return 1;

          // Priorité 4: Distance
          // Les organisations avec distance connue en premier
          if (a.distance !== undefined && b.distance === undefined) return -1;
          if (a.distance === undefined && b.distance !== undefined) return 1;

          // Si les deux ont une distance, trier par distance croissante
          if (a.distance !== undefined && b.distance !== undefined) {
            return a.distance - b.distance;
          }

          // Si aucune distance, trier par nom
          return a.name.localeCompare(b.name);
        });
      } else {
        // Pas de localisation : tri par Premium puis par nom
        enrichedOrgs.sort((a: Organization, b: Organization) => {
          if (a.is_premium && !b.is_premium) return -1;
          if (!a.is_premium && b.is_premium) return 1;
          return a.name.localeCompare(b.name);
        });
      }

      setOrganizations(enrichedOrgs);

      // Merge database types with our "preferred" categories for a better UX
      const preferredCategories = [
        "Pépinière", "Coopérative", "Usine de transformation", 
        "Fournisseur d'intrants", "Expert Conseil", "Marché", 
        "Matériel Agricole", "Transport / Logistique", "Ferme Modèle"
      ];
      
      const mergedTypes = [...typesData];
      preferredCategories.forEach(cat => {
        if (!mergedTypes.find(t => t.name === cat)) {
          mergedTypes.push({ id: `ext-${cat}`, name: cat, created_at: new Date().toISOString() });
        }
      });
      
      setTypes(mergedTypes);
      setSpecializations(specsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      console.error('Error loading data:', err);
    } finally {
      setLoading(false);
    }
  }, [filters, searchQuery, userLocation]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return {
    organizations,
    types,
    specializations,
    loading,
    error,
    filters,
    setFilters,
    searchQuery,
    setSearchQuery,
    refreshData: fetchData,
    userLocation
  };
};