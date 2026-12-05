import { pb, getFileUrl } from '../lib/pocketbase';
import type { Organization, OrganizationType, Specialization, Review } from '../types/directory';

export const directoryService = {
  // Organisations
  async getOrganizations(filters?: {
    type?: string;
    country?: string;
    specialization?: string;
    verified?: boolean;
    certified?: boolean;
    premium?: boolean;
  }) {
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
        expand: 'type,specializations.specialization'
      });

      return records.map(record => ({
        ...record,
        logo_url: record.logo ? getFileUrl(record, record.logo) : null,
        type: record.expand?.type,
        specializations: record.expand?.specializations?.map((s: any) => s.expand?.specialization)
      })) as unknown as Organization[];
    } catch (error: any) {
      if (!error?.isAbort && error?.status !== 0) {
        console.error('Error fetching organizations:', error);
      } else {
        console.warn('[DirectoryService] PocketBase hors-ligne, bascule sur les données statiques.');
      }
      throw error;
    }
  },

  async getOrganizationById(id: string) {
    try {
      // Handle fallback for non-database organizations
      if (id.startsWith('static-')) {
        const { staticContacts } = await import('../data/staticContacts');
        const org = staticContacts.find(c => c.id === id);
        if (org) {
          return {
            ...org,
            rating: 5,
            reviews_count: 0,
            owner_id: 'system',
            verification_status: 'verified',
            is_verified: true,
            is_certified: true,
            updated_at: new Date().toISOString(),
            created_at: org.created_at || new Date().toISOString(),
          } as unknown as Organization;
        }
      }

      if (id.startsWith('osm-') || id.startsWith('wd-')) {
        const { externalDirectoryService } = await import('./externalDirectoryService');
        const org = await externalDirectoryService.fetchById(id);
        if (org) return org as unknown as Organization;
      }

      const record = await pb.collection('organizations').getOne(id, {
        expand: 'type,specializations.specialization,reviews'
      });

      return {
        ...record,
        logo_url: record.logo ? getFileUrl(record, record.logo) : null,
        type: record.expand?.type,
        specializations: record.expand?.specializations?.map((s: any) => s.expand?.specialization),
        reviews: record.expand?.reviews || []
      } as unknown as Organization;
    } catch (error) {
      console.error('Error fetching organization by id:', error);
      // If not found in DB, try static as last resort if not already checked
      if (!id.startsWith('static-')) {
         const { staticContacts } = await import('../data/staticContacts');
         const org = staticContacts.find(c => c.id === id);
         if (org) return org as Organization;
      }
      throw error;
    }
  },

  async createOrganization(organization: Partial<Organization>) {
    try {
      const record = await pb.collection('organizations').create(organization);
      return record as unknown as Organization;
    } catch (error) {
      console.error('Error creating organization:', error);
      throw error;
    }
  },

  async updateOrganization(id: string, updates: Partial<Organization>) {
    try {
      const record = await pb.collection('organizations').update(id, updates);
      return record as unknown as Organization;
    } catch (error) {
      console.error('Error updating organization:', error);
      throw error;
    }
  },

  async deleteOrganization(id: string) {
    try {
      await pb.collection('organizations').delete(id);
    } catch (error) {
      console.error('Error deleting organization:', error);
      throw error;
    }
  },

  // Types d'organisations
  async getOrganizationTypes() {
    try {
      const records = await pb.collection('organization_types').getFullList();
      return records as unknown as OrganizationType[];
    } catch (error: any) {
      if (!error?.isAbort && error?.status !== 0) {
        console.error('Error fetching organization types:', error);
      }
      throw error;
    }
  },

  // Spécialisations
  async getSpecializations() {
    try {
      const records = await pb.collection('specializations').getFullList();
      return records as unknown as Specialization[];
    } catch (error: any) {
      if (!error?.isAbort && error?.status !== 0) {
        console.error('Error fetching specializations:', error);
      }
      throw error;
    }
  },

  // Avis
  async createReview(review: Partial<Review>) {
    try {
      const record = await pb.collection('reviews').create(review);
      return record as unknown as Review;
    } catch (error) {
      console.error('Error creating review:', error);
      throw error;
    }
  },

  async updateReview(id: string, updates: Partial<Review>) {
    try {
      const record = await pb.collection('reviews').update(id, updates);
      return record as unknown as Review;
    } catch (error) {
      console.error('Error updating review:', error);
      throw error;
    }
  },

  async deleteReview(id: string) {
    try {
      await pb.collection('reviews').delete(id);
    } catch (error) {
      console.error('Error deleting review:', error);
      throw error;
    }
  },

  // Utilitaires
  async searchOrganizations(query: string) {
    try {
      const records = await pb.collection('organizations').getFullList({
        filter: `name ~ "${query}" || description ~ "${query}"`,
        expand: 'type,specializations.specialization'
      });

      return records.map(record => ({
        ...record,
        logo_url: record.logo ? getFileUrl(record, record.logo) : null,
        type: record.expand?.type,
        specializations: record.expand?.specializations?.map((s: any) => s.expand?.specialization)
      })) as unknown as Organization[];
    } catch (error) {
      console.error('Error searching organizations:', error);
      throw error;
    }
  }
};