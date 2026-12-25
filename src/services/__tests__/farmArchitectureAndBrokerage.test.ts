import { describe, it, expect, beforeEach } from 'vitest';
import {
  analyzeFarmArchitecture,
  buildArchetypeBlueprint,
  FARM_ARCHETYPES,
} from '../farmArchitectureService';
import {
  getCountryBrokerageChannel,
  getSeniorPartnerApplications,
  submitSeniorPartnerApplication,
} from '../brokerageNetworkService';
import type { ParcelCompartment } from '../../types/multiCrop';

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

describe('Architecture Parcellaire Adaptative & Réseau Courtage Pan-Africain', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('1. Studio Parcellage Adaptatif par Profil de Projet', () => {
    it('génère des plans valides et proportionnés pour les 6 archétypes africains', () => {
      expect(FARM_ARCHETYPES).toHaveLength(6);

      for (const arch of FARM_ARCHETYPES) {
        const lots = buildArchetypeBlueprint(arch.id, {
          totalAreaHa: 4,
          waterSource: 'borehole',
          soilTexture: 'limoneux',
        });
        expect(lots.length).toBeGreaterThanOrEqual(2);
        const total = lots.reduce((s, l) => s + l.areaHa, 0);
        expect(total).toBeGreaterThan(0);
        expect(total).toBeLessThanOrEqual(4.2);
      }
    });

    it('n’impose pas les modules 3 Sœurs / Verger hors contexte et active uniquement les modules pertinents', () => {
      // Profil Maraîchage Intensif : Rotations + Compagnes, PAS de 3 Sœurs ni Verger
      const mgLots = buildArchetypeBlueprint('market_gardening', {
        totalAreaHa: 2,
        waterSource: 'borehole',
        soilTexture: 'limoneux',
      });
      const mgDiag = analyzeFarmArchitecture(mgLots, {
        totalAreaHa: 2,
        waterSource: 'borehole',
        soilTexture: 'limoneux',
        selectedArchetype: 'market_gardening',
      });
      expect(mgDiag.modules.showRotationSanitaryModule).toBe(true);
      expect(mgDiag.modules.showCompanionRadar).toBe(true);
      expect(mgDiag.modules.showThreeSistersModule).toBe(false);
      expect(mgDiag.modules.showTreeLegumeModule).toBe(false);

      // Profil Verger Agroforestier : Intercalaires Verger actif, PAS de 3 Sœurs
      const orchLots = buildArchetypeBlueprint('orchard_agroforestry', {
        totalAreaHa: 5,
        waterSource: 'rain',
        soilTexture: 'sableux',
      });
      const orchDiag = analyzeFarmArchitecture(orchLots, {
        totalAreaHa: 5,
        waterSource: 'rain',
        soilTexture: 'sableux',
        selectedArchetype: 'orchard_agroforestry',
      });
      expect(orchDiag.modules.showTreeLegumeModule).toBe(true);
      expect(orchDiag.modules.showThreeSistersModule).toBe(false);

      // Profil Vivrier & Résilience : 3 Sœurs actif
      const stapleLots = buildArchetypeBlueprint('staple_resilience', {
        totalAreaHa: 3,
        waterSource: 'rain',
        soilTexture: 'limoneux',
      });
      const stapleDiag = analyzeFarmArchitecture(stapleLots, {
        totalAreaHa: 3,
        waterSource: 'rain',
        soilTexture: 'limoneux',
        selectedArchetype: 'staple_resilience',
      });
      expect(stapleDiag.modules.showThreeSistersModule).toBe(true);

      // Profil Ferme Intégrée : Économie Circulaire active avec boucles chiffrées
      const circLots = buildArchetypeBlueprint('integrated_circular', {
        totalAreaHa: 3,
        waterSource: 'borehole',
        soilTexture: 'limoneux',
      });
      const circDiag = analyzeFarmArchitecture(circLots, {
        totalAreaHa: 3,
        waterSource: 'borehole',
        soilTexture: 'limoneux',
        selectedArchetype: 'integrated_circular',
      });
      expect(circDiag.modules.showCircularEconomyModule).toBe(true);
      expect(circDiag.circularLoops.length).toBeGreaterThanOrEqual(2);
    });

    it('détecte les alertes d’ingénierie : bilan hydrique critique, trou de trésorerie et pics de main-d’œuvre', () => {
      const riskyLots: ParcelCompartment[] = [
        {
          id: 'r1',
          label: 'Anacarde pur 1',
          kind: 'crop',
          areaHa: 3,
          cropId: 'anacarde_benin',
          waterAccess: 'borehole',
          startMonth: 5,
        },
        {
          id: 'r2',
          label: 'Avocat pur 2',
          kind: 'crop',
          areaHa: 2,
          cropId: 'avocat',
          waterAccess: 'borehole',
          startMonth: 5,
        },
        {
          id: 'r3',
          label: 'Mangue pur 3',
          kind: 'crop',
          areaHa: 2,
          cropId: 'mangue-contre-saison',
          waterAccess: 'borehole',
          startMonth: 5,
        },
      ];

      const diag = analyzeFarmArchitecture(riskyLots, {
        totalAreaHa: 8,
        waterSource: 'rain', // Source pluviale malgré lots irrigués
        soilTexture: 'limoneux',
        selectedArchetype: 'custom',
      });

      expect(diag.detectedArchetype).toBe('orchard_agroforestry');
      expect(diag.waterBalance.status).toBe('critical');
      expect(diag.cashflowBalance.hasCashflowGapRisk).toBe(true);
      expect(diag.laborPeaks.hasCongestion).toBe(true);
      expect(diag.laborPeaks.peakMonths).toContain('Mai');
    });
  });

  describe('2. Réseau Courtage Bénin & Partenaires Seniors Pan-Africains', () => {
    it('route sobrement Bénin en Desk Direct, les pays partenaires en réseau agréé et le reste en Pan-Africain', () => {
      const bj = getCountryBrokerageChannel('Bénin');
      expect(bj.mode).toBe('direct_hub');
      expect(bj.badge).toContain('Bénin');

      const cm = getCountryBrokerageChannel('Cameroun');
      expect(cm.mode).toBe('partner_network');
      expect(cm.headline).toContain('Partenaires Agréés');

      const ke = getCountryBrokerageChannel('Kenya');
      expect(ke.mode).toBe('pan_african_desk');
      expect(ke.headline).toContain('Kenya');
    });

    it('enregistre une candidature Partenaire Senior Pays avec référence unique', async () => {
      const app = await submitSeniorPartnerApplication({
        full_name: 'Jean-Marc Ekotto',
        country: 'Cameroun',
        city: 'Douala',
        profile_role: 'Transitaire / Commissionnaire en douane agréé',
        years_experience: 12,
        phone: '+237 699 00 11 22',
        email: 'jm.ekotto@example.cm',
        network_summary: 'Réseau coopératives cacao/plantain et importations portuaires Douala.',
      });

      expect(app.reference).toMatch(/^AGRO-SP\d{2}-[A-Z0-9]{5}$/);
      const saved = getSeniorPartnerApplications();
      expect(saved.length).toBe(1);
      expect(saved[0].country).toBe('Cameroun');
    });
  });
});
