import { pb, getFileUrl, isPocketBaseConfigured, pocStorage } from '../lib/pocketbase';
import type { Organization, OrganizationType, Specialization, Review } from '../types/directory';

export interface PartnerLeadRequest {
  id?: string;
  organization_id: string;
  organization_name: string;
  requester_name: string;
  requester_email?: string;
  requester_phone?: string;
  country: string;
  need_type: string;
  crop_or_activity?: string;
  area_ha?: number;
  budget_fcfa?: number;
  message: string;
  created_at?: string;
}

export const DEFAULT_ORGANIZATION_TYPES: OrganizationType[] = [
  'Usine de transformation',
  'Pépinière',
  'Matériel Agricole',
  "Fournisseur d'intrants",
  'Coopérative',
  'Institution Publique',
  'Recherche & Développement',
  'Expert Conseil',
  'Ferme Modèle',
  'Transport / Logistique',
  'Marché',
  'Organisation Internationale',
].map((name) => ({
  id: `type-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
  name,
  created_at: '2026-01-01T00:00:00.000Z',
}));

export const directoryService = {
  getLocalRegisteredOrganizations(): Organization[] {
    return pocStorage.get<Organization[]>('registered_organizations', []);
  },

  async getOrganizations(filters?: {
    type?: string;
    country?: string;
    specialization?: string;
    verified?: boolean;
    certified?: boolean;
    premium?: boolean;
  }) {
    if (!isPocketBaseConfigured) return [];
    try {
      const filterParts: string[] = [];

      if (filters?.type) {
        filterParts.push(`type.name = "${filters.type}"`);
      }
      if (filters?.country) {
        filterParts.push(`country = "${filters.country}"`);
      }
      if (filters?.verified !== undefined) {
        filterParts.push(`is_verified = ${filters.verified}`);
      }
      if (filters?.premium !== undefined) {
        filterParts.push(`is_premium = ${filters.premium}`);
      }
      if (filters?.certified !== undefined) {
        filterParts.push(`is_certified = ${filters.certified}`);
      }

      const records = await pb.collection('organizations').getFullList({
        filter: filterParts.join(' && '),
        expand: 'type,specializations.specialization',
      });

      return records.map((record) => ({
        ...record,
        logo_url: record.logo ? getFileUrl(record, record.logo) : null,
        type: record.expand?.type,
        specializations: record.expand?.specializations?.map(
          (s: { id: string; expand?: { specialization?: Specialization } }) => ({
            organization_id: record.id,
            specialization_id: s.id,
            specialization: s.expand?.specialization || s,
          })
        ),
      })) as unknown as Organization[];
    } catch (error: unknown) {
      const pbErr = error as { isAbort?: boolean; status?: number };
      if (!pbErr?.isAbort && pbErr?.status !== 0) {
        console.error('Error fetching organizations:', error);
      }
      throw error;
    }
  },

  async getOrganizationById(id: string) {
    // 1. Organisations locales créées en mode POC / hors-ligne
    const localOrg = this.getLocalRegisteredOrganizations().find((o) => o.id === id);
    if (localOrg) return localOrg;

    try {
      // 2. Contacts statiques & Country Packs
      if (id.startsWith('static-')) {
        const { staticContacts } = await import('../data/staticContacts');
        const org = staticContacts.find((c) => c.id === id);
        if (org) {
          return {
            ...org,
            rating: org.rating ?? 5,
            reviews_count: org.reviews_count ?? 0,
            owner_id: 'system',
            verification_status: 'verified',
            is_verified: org.is_verified ?? true,
            is_certified: org.is_certified ?? true,
            is_premium: org.is_premium ?? false,
            updated_at: new Date().toISOString(),
            created_at: org.created_at || new Date().toISOString(),
          } as unknown as Organization;
        }
      }

      // 3. OpenStreetMap / Wikidata
      if (id.startsWith('osm-') || id.startsWith('wd-')) {
        const { externalDirectoryService } = await import('./externalDirectoryService');
        const org = await externalDirectoryService.fetchById(id);
        if (org) return org as unknown as Organization;
      }

      if (!isPocketBaseConfigured) {
        const { staticContacts } = await import('../data/staticContacts');
        const org = staticContacts.find((c) => c.id === id);
        if (org) return org as Organization;
        return null;
      }

      const record = await pb.collection('organizations').getOne(id, {
        expand: 'type,specializations.specialization,reviews',
      });

      return {
        ...record,
        logo_url: record.logo ? getFileUrl(record, record.logo) : null,
        type: record.expand?.type,
        specializations: record.expand?.specializations?.map(
          (s: { id: string; expand?: { specialization?: Specialization } }) => ({
            organization_id: record.id,
            specialization_id: s.id,
            specialization: s.expand?.specialization || s,
          })
        ),
        reviews: record.expand?.reviews || [],
      } as unknown as Organization;
    } catch (error) {
      console.error('Error fetching organization by id:', error);
      const { staticContacts } = await import('../data/staticContacts');
      const org = staticContacts.find((c) => c.id === id);
      if (org) return org as Organization;
      throw error;
    }
  },

  async createOrganization(organization: Partial<Organization>) {
    const typeMatch = DEFAULT_ORGANIZATION_TYPES.find(
      (t) => t.id === organization.type_id || t.name === organization.type_id
    );
    const now = new Date().toISOString();

    const localRecord: Organization = {
      id: `local-org-${Date.now()}`,
      name: organization.name || 'Organisation',
      type_id: organization.type_id || typeMatch?.id || 'org-custom',
      type: organization.type || typeMatch || { id: 'org-custom', name: 'Acteur Agricole', created_at: now },
      description: organization.description || '',
      location: organization.location || '',
      country: organization.country || 'Bénin',
      contact_email: organization.contact_email,
      contact_phone: organization.contact_phone,
      whatsapp_number: organization.whatsapp_number,
      website: organization.website,
      local_landmarks: organization.local_landmarks,
      registration_number: organization.registration_number,
      official_accreditation: organization.official_accreditation,
      latitude: organization.latitude,
      longitude: organization.longitude,
      verification_status: organization.verification_status || 'pending',
      is_premium: false,
      is_verified: false,
      is_certified: false,
      rating: 0,
      reviews_count: 0,
      owner_id: organization.owner_id || pb.authStore.model?.id || 'poc-user',
      specializations: organization.specializations || [],
      created_at: now,
      updated_at: now,
    };

    if (!isPocketBaseConfigured) {
      const prev = this.getLocalRegisteredOrganizations();
      pocStorage.set('registered_organizations', [localRecord, ...prev]);
      return localRecord;
    }

    try {
      const record = await pb.collection('organizations').create(organization);
      return record as unknown as Organization;
    } catch {
      const prev = this.getLocalRegisteredOrganizations();
      pocStorage.set('registered_organizations', [localRecord, ...prev]);
      return localRecord;
    }
  },

  async submitPartnerLead(lead: PartnerLeadRequest): Promise<PartnerLeadRequest> {
    const saved: PartnerLeadRequest = {
      ...lead,
      id: `lead-${Date.now()}`,
      created_at: new Date().toISOString(),
    };

    const prev = pocStorage.get<PartnerLeadRequest[]>('partner_leads', []);
    pocStorage.set('partner_leads', [saved, ...prev].slice(0, 50));

    if (isPocketBaseConfigured) {
      try {
        await pb.collection('partner_leads').create(saved);
      } catch {
        // Collection optionnelle côté backend : déjà persistée localement
      }
    }

    return saved;
  },

  getSavedPartnerLeads(): PartnerLeadRequest[] {
    return pocStorage.get<PartnerLeadRequest[]>('partner_leads', []);
  },

  async updateOrganization(id: string, updates: Partial<Organization>) {
    const record = await pb.collection('organizations').update(id, updates);
    return record as unknown as Organization;
  },

  async deleteOrganization(id: string) {
    await pb.collection('organizations').delete(id);
  },

  async getOrganizationTypes() {
    if (!isPocketBaseConfigured) return DEFAULT_ORGANIZATION_TYPES;
    try {
      const records = await pb.collection('organization_types').getFullList();
      if (records.length === 0) return DEFAULT_ORGANIZATION_TYPES;
      return records as unknown as OrganizationType[];
    } catch {
      return DEFAULT_ORGANIZATION_TYPES;
    }
  },

  async getSpecializations() {
    if (!isPocketBaseConfigured) return [];
    try {
      const records = await pb.collection('specializations').getFullList();
      return records as unknown as Specialization[];
    } catch {
      return [];
    }
  },

  async createReview(review: Partial<Review>) {
    const record = await pb.collection('reviews').create(review);
    return record as unknown as Review;
  },

  async updateReview(id: string, updates: Partial<Review>) {
    const record = await pb.collection('reviews').update(id, updates);
    return record as unknown as Review;
  },

  async deleteReview(id: string) {
    await pb.collection('reviews').delete(id);
  },

  async searchOrganizations(query: string) {
    if (!isPocketBaseConfigured) return [];
    const records = await pb.collection('organizations').getFullList({
      filter: `name ~ "${query}" || description ~ "${query}"`,
      expand: 'type,specializations.specialization',
    });

    return records.map((record) => ({
      ...record,
      logo_url: record.logo ? getFileUrl(record, record.logo) : null,
      type: record.expand?.type,
      specializations: record.expand?.specializations?.map(
        (s: { id: string; expand?: { specialization?: Specialization } }) => ({
          organization_id: record.id,
          specialization_id: s.id,
          specialization: s.expand?.specialization || s,
        })
      ),
    })) as unknown as Organization[];
  },
};
