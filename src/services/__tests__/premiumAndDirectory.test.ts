import { describe, it, expect, beforeEach } from 'vitest';
import { crops } from '../../data/crops';
import { FREE_CROPS, isShowcaseCrop } from '../../data/freeCrops';
import {
  canViewCropFinancials,
  canExportPDF,
  canExportNationalPassport,
  canExportExcel,
  canUsePatrimonialVault,
  canUseCooperativeHub,
  canAccessInvestorAnalytics,
  canAccessMachineryBrokerage,
  canAccessDirectDirectoryContacts,
  canSubmitPartnerLead,
} from '../../utils/premium';
import {
  checkActionRateLimit,
  detectSuspiciousContent,
  recordRateLimitedAction,
  registerExportedDocumentCode,
  verifyOfficialReference,
} from '../../utils/antiScamService';
import { quotaService, PLAN_LIMITS } from '../quotaService';
import { pocStorage } from '../../lib/pocketbase';
import { staticContacts } from '../../data/staticContacts';
import { mockOpportunities } from '../../data/opportunities';
import {
  extractSpecializations,
  filterAndSortOrganizations,
  getCleanPhoneDigits,
  getWhatsAppUrl,
  evaluateOpportunityEligibility,
} from '../../utils/directoryUtils';
import type { Organization } from '../../types/directory';
import type { LandParcel } from '../../types/workspace';

// Ensure localStorage exists in Node/Vitest
const memStore = new Map<string, string>();
if (typeof globalThis.localStorage === 'undefined') {
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem: (k: string) => memStore.get(k) ?? null,
      setItem: (k: string, v: string) => memStore.set(k, v),
      removeItem: (k: string) => memStore.delete(k),
      clear: () => memStore.clear(),
    },
    configurable: true,
  });
}

describe('Cultures Vitrines, Sécurisation Premium & Refonte Annuaire', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('1. Les 5 Cultures Vitrines (Démo Complète)', () => {
    it('contient exactement 5 cultures vitrines valides présentes dans crops.ts', () => {
      expect(FREE_CROPS).toHaveLength(5);
      const cropIds = new Set(crops.map((c) => c.id));
      for (const id of FREE_CROPS) {
        expect(cropIds.has(id)).toBe(true);
        expect(isShowcaseCrop(id)).toBe(true);
      }
      // Alias courants reconnus
      expect(isShowcaseCrop('anacarde')).toBe(true);
      expect(isShowcaseCrop('clarias')).toBe(true);
      expect(isShowcaseCrop('gingembre')).toBe(false);
    });

    it('débloque les projections financières aux gratuits UNIQUEMENT sur les 5 cultures vitrines', () => {
      const freeUser = { id: 'u-free', subscription_tier: 'free' } as never;
      const seasonalUser = { id: 'u-seas', subscription_tier: 'seasonal' } as never;

      for (const id of FREE_CROPS) {
        expect(canViewCropFinancials(id, null)).toBe(true);
        expect(canViewCropFinancials(id, freeUser)).toBe(true);
      }

      expect(canViewCropFinancials('gingembre', null)).toBe(false);
      expect(canViewCropFinancials('gingembre', freeUser)).toBe(false);
      expect(canViewCropFinancials('gingembre', seasonalUser)).toBe(true);
    });
  });

  describe('2. Gating par palier (PDF, Excel 7 onglets, Coffre Patrimonial, Quotas)', () => {
    it('verrouille correctement PDF (dès seasonal), Coffre/Coop (dès farmer) et Excel (investor uniquement)', () => {
      const freeUser = { id: 'u1', subscription_tier: 'free' } as never;
      const seasonalUser = { id: 'u2', subscription_tier: 'seasonal' } as never;
      const farmerUser = { id: 'u3', subscription_tier: 'farmer' } as never;
      const investorUser = { id: 'u4', subscription_tier: 'investor' } as never;

      // PDF & Passeport National
      expect(canExportPDF(null)).toBe(false);
      expect(canExportPDF(freeUser)).toBe(false);
      expect(canExportNationalPassport(freeUser)).toBe(false);
      expect(canExportPDF(seasonalUser)).toBe(true);
      expect(canExportNationalPassport(seasonalUser)).toBe(true);
      expect(canExportPDF(farmerUser)).toBe(true);
      expect(canExportPDF(investorUser)).toBe(true);

      // Excel 7 onglets & Analytics Investisseur
      expect(canExportExcel(freeUser)).toBe(false);
      expect(canExportExcel(seasonalUser)).toBe(false);
      expect(canExportExcel(farmerUser)).toBe(false);
      expect(canExportExcel(investorUser)).toBe(true);
      expect(canAccessInvestorAnalytics(farmerUser)).toBe(false);
      expect(canAccessInvestorAnalytics(investorUser)).toBe(true);

      // Coffre Patrimonial & Hub Coopératives
      expect(canUsePatrimonialVault(seasonalUser)).toBe(false);
      expect(canUseCooperativeHub(seasonalUser)).toBe(false);
      expect(canUsePatrimonialVault(farmerUser)).toBe(true);
      expect(canUseCooperativeHub(farmerUser)).toBe(true);

      // Courtage Machinisme & Contacts directs Annuaire (exclus du Gratuit et du Pass 2 000 FCFA)
      expect(canAccessMachineryBrokerage(null)).toBe(false);
      expect(canAccessMachineryBrokerage(freeUser)).toBe(false);
      expect(canAccessMachineryBrokerage(seasonalUser)).toBe(false);
      expect(canAccessMachineryBrokerage(farmerUser)).toBe(true);
      expect(canAccessMachineryBrokerage(investorUser)).toBe(true);

      expect(canAccessDirectDirectoryContacts(freeUser)).toBe(false);
      expect(canAccessDirectDirectoryContacts(seasonalUser)).toBe(false);
      expect(canAccessDirectDirectoryContacts(farmerUser)).toBe(true);
      expect(canSubmitPartnerLead(freeUser)).toBe(false);
      expect(canSubmitPartnerLead(seasonalUser)).toBe(true);
    });

    it('détecte les textes de broutage, applique le rate-limiting et authentifie les empreintes PDF', () => {
      const scam = detectSuspiciousContent('Crédit express 100% garanti, envoyer frais de dossier sur mon MoMo');
      expect(scam.flagged).toBe(true);
      expect(scam.reasons.length).toBeGreaterThanOrEqual(2);

      const clean = detectSuspiciousContent('Pépinière de plants certifiés d’ananas Pain de Sucre à Allada');
      expect(clean.flagged).toBe(false);

      // Rate-limiting (max 2 actions)
      expect(checkActionRateLimit('brokerage', 2).allowed).toBe(true);
      recordRateLimitedAction('brokerage');
      recordRateLimitedAction('brokerage');
      expect(checkActionRateLimit('brokerage', 2).allowed).toBe(false);

      // Empreinte document PDF & vérification officielle
      const code = registerExportedDocumentCode('BUSINESS_PLAN_PDF', {
        cropName: 'Ananas',
        country: 'Bénin',
        areaHa: 3,
      });
      const verified = verifyOfficialReference(code);
      expect(verified.status).toBe('verified_local');
      expect(verified.category).toBe('Business Plan PDF');

      const bogus = verifyOfficialReference('FAKE-SCAM-999');
      expect(bogus.status).toBe('invalid');
    });

    it('applique la limite gratuite (2 audits hors vitrines) tout en laissant les 5 cultures vitrines libres', async () => {
      expect(PLAN_LIMITS.free).toBe(2);
      expect(PLAN_LIMITS.seasonal).toBe(10);
      expect(PLAN_LIMITS.farmer).toBe(-1);

      const now = new Date().toISOString();
      pocStorage.set('simulations', [
        { user_id: 'poc-guest', crop: 'ananas', created: now }, // culture vitrine -> exemptée
        { user_id: 'poc-guest', crop: 'gingembre', created: now }, // compte 1
        { user_id: 'poc-guest', crop: 'cacao', created: now }, // compte 2
      ]);

      const quota = await quotaService.getUserQuota('poc-guest');
      expect(quota.simulationsUsed).toBe(2);
      expect(quota.simulationsLimit).toBe(2);

      // Une 3e culture hors vitrine doit être bloquée
      const blocked = await quotaService.canSimulate('poc-guest', 'oignon');
      expect(blocked.allowed).toBe(false);
      expect(blocked.reason).toContain('2 audits');

      // Mais les 5 cultures vitrines restent toujours testables
      const allowedShowcase = await quotaService.canSimulate('poc-guest', 'poisson_chat');
      expect(allowedShowcase.allowed).toBe(true);
    });
  });

  describe('3. Annuaire : intégrité des contacts, WhatsApp sécurisé, filtres unifiés & éligibilité parcelles', () => {
    const formattedOrgs: Organization[] = staticContacts.map((c, idx) => ({
      ...c,
      id: c.id || `static-${idx}`,
      name: c.name || 'Org',
      location: c.location || 'Afrique',
      country: c.country || 'Régional',
      type_id: c.type?.id || 'static',
      verification_status: 'verified',
      is_verified: c.is_verified ?? true,
      is_certified: c.is_certified ?? true,
      is_premium: c.is_premium ?? false,
      rating: 4.9,
      reviews_count: 0,
      owner_id: 'system',
      created_at: '2026-01-01T00:00:00.000Z',
      updated_at: '2026-01-01T00:00:00.000Z',
    })) as Organization[];

    it('ne contient aucun numéro placeholder factice et empêche les liens wa.me/undefined', () => {
      for (const org of formattedOrgs) {
        if (org.contact_phone) {
          expect(org.contact_phone).not.toContain('123 45 67');
        }
        if (org.whatsapp_number) {
          expect(org.whatsapp_number).not.toContain('123 45 67');
        }
      }

      expect(getCleanPhoneDigits('+221 77 123 45 67')).toBeNull();
      expect(getWhatsAppUrl({ name: 'Sans Tel', contact_phone: undefined, whatsapp_number: undefined })).toBeNull();
      expect(getWhatsAppUrl({ name: 'Valide', contact_phone: '+225 27 22 52 81 81' })).toMatch(
        /^https:\/\/wa\.me\/2252722528181\?text=/
      );
    });

    it('filtre réellement les contacts statiques par recherche, pays, besoin terrain, spécialisation et priorise le pack pays', () => {
      // Spécialisations non vides hors-ligne
      const specs = extractSpecializations(formattedOrgs);
      expect(specs.length).toBeGreaterThanOrEqual(10);

      // Recherche texte sur statiques (ancien bug : ignoré)
      const anacardeResults = filterAndSortOrganizations(formattedOrgs, { searchQuery: 'anacarde' });
      expect(anacardeResults.length).toBeGreaterThanOrEqual(2);
      expect(anacardeResults.every((o) => JSON.stringify(o).toLowerCase().includes('anacard') || JSON.stringify(o).toLowerCase().includes('cajou'))).toBe(true);

      // Filtre pays strict
      const beninOnly = filterAndSortOrganizations(formattedOrgs, { filters: { country: 'Bénin' } });
      expect(beninOnly.length).toBeGreaterThanOrEqual(5);
      expect(beninOnly.every((o) => o.country === 'Bénin')).toBe(true);

      // Filtre besoin terrain "equipment" (Irrigation & Machinisme)
      const equipResults = filterAndSortOrganizations(formattedOrgs, {
        filters: { needCategory: 'equipment' },
      });
      expect(equipResults.length).toBeGreaterThanOrEqual(2);

      // Priorisation automatique du CountryPack actif (Bénin en tête)
      const sortedForBenin = filterAndSortOrganizations(formattedOrgs, {
        activeCountryName: 'Bénin',
      });
      expect(sortedForBenin[0].country).toBe('Bénin');
    });

    it('calcule automatiquement l’éligibilité des subventions à partir des parcelles de l’utilisateur', () => {
      const parcels: LandParcel[] = [
        {
          id: 'p-benin-1',
          userId: 'u1',
          name: 'Verger Allada',
          country: 'Bénin',
          region: 'Atlantique',
          areaHa: 4,
          soilType: 'limoneux',
          topography: 'plateau',
          waterAccess: 'borehole',
          gpsCoordinates: '6.66, 2.15',
          features: [],
          ownerPresence: 'resident',
          notes: '',
          status: 'active',
          checklist: {
            titleVerified: true,
            waterSecured: true,
            soilAnalyzed: false,
            budgetReady: true,
            operatorIdentified: true,
          },
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ];

      const eligibleOps = mockOpportunities.filter(
        (op) => evaluateOpportunityEligibility(op, parcels).eligible
      );
      expect(eligibleOps.length).toBeGreaterThanOrEqual(1);
      expect(
        eligibleOps.every((op) => op.criteria.country?.includes('Bénin'))
      ).toBe(true);

      // Une opportunité strictement Côte d'Ivoire ne doit pas matcher une parcelle au Bénin
      const ciOp = mockOpportunities.find((o) => o.id === 'ci-ccc-replanting')!;
      expect(evaluateOpportunityEligibility(ciOp, parcels).eligible).toBe(false);
    });
  });
});
