import { describe, it, expect, vi } from 'vitest';

vi.mock('../../lib/faostat', () => ({
  getHistoricalYields: vi.fn().mockResolvedValue([]),
}));

import {
  beninAgriconnectPack,
  detectTerritorialPole,
  getCountryPackForCountry,
  getLockedCountryPack,
  getPriorityCropPolicy,
  sortCropsByPackPriority,
} from '../../packs';
import { agroServices } from '../agroServices';
import { simulateProfitability } from '../calculationService';
import { BusinessPlanService } from '../businessPlanService';
import { paymentService } from '../paymentService';
import { exportNationalFinancingPassportPDF } from '../../utils/fndaPassportPDF';
import {
  buildCooperativeGeoJson,
  computeCooperativeMetrics,
  computeMemberAgroScore,
  createStarterCooperative,
  exportCooperativePassportPDF,
} from '../cooperativeService';

describe('Architecture Core + Country Strategy Packs & AgriConnect Bénin', () => {
  describe('1. Résolution Multi-Pays & Mode Verrouillé Dédié', () => {
    it('résout les packs Bénin, Togo, Côte d’Ivoire et Sénégal depuis un socle unique', () => {
      expect(getCountryPackForCountry('Bénin')?.id).toBe('benin_agriconnect');
      expect(getCountryPackForCountry('Togo')?.id).toBe('togo_zaap_mifa');
      expect(getCountryPackForCountry("Côte d'Ivoire")?.id).toBe('ci_pnia');
      expect(getCountryPackForCountry('Sénégal')?.id).toBe('senegal_pse_der');
    });

    it('supporte le verrouillage par variable d’environnement (mode marque blanche pays)', () => {
      expect(getLockedCountryPack('benin_agriconnect')?.countryCode).toBe('BJ');
      expect(getLockedCountryPack('togo_zaap_mifa')?.countryCode).toBe('TG');
      expect(getLockedCountryPack('')).toBeNull();
    });

    it('place les 5 filières prioritaires AgriConnect Bénin en tête du catalogue', () => {
      const sample = [
        { id: 'gingembre', name: 'Gingembre' },
        { id: 'riz', name: 'Riz' },
        { id: 'ananas', name: 'Ananas' },
        { id: 'mais', name: 'Maïs' },
        { id: 'anacarde_benin', name: 'Anacarde' },
        { id: 'soja', name: 'Soja' },
      ];
      const sorted = sortCropsByPackPriority(sample, beninAgriconnectPack);
      expect(sorted.slice(0, 5).map((c) => c.id)).toEqual([
        'mais',
        'soja',
        'ananas',
        'anacarde_benin',
        'riz',
      ]);
    });
  });

  describe('2. Auto-détection des 7 Pôles ATDA Bénin & Transparence Sol', () => {
    it('détecte automatiquement les bons Pôles ATDA (PDA 1 à 7) depuis les coordonnées GPS', () => {
      expect(detectTerritorialPole('Bénin', 6.6655, 2.1514)?.code).toBe('PDA-7'); // Allada (Ananas IGP)
      expect(detectTerritorialPole('Bénin', 9.3372, 2.6303)?.code).toBe('PDA-4'); // Parakou (Anacarde/Soja)
      expect(detectTerritorialPole('Bénin', 11.8682, 3.3833)?.code).toBe('PDA-1'); // Malanville (Vallée du Niger)
      expect(detectTerritorialPole('Bénin', 7.1783, 2.0667)?.code).toBe('PDA-5'); // Bohicon (Zou-Couffo)
      expect(detectTerritorialPole('Bénin', 6.9801, 2.6649)?.code).toBe('PDA-6'); // Pobè (Plateau)
    });

    it('n’affiche plus le label trompeur iSDAsoil (Simulation) et attache le Pôle ATDA détecté', async () => {
      const soil = await agroServices.getSoilData(6.6655, 2.1514);
      expect(soil.source).not.toContain('Simulation');
      expect(soil.territorialPoleCode).toBe('PDA-7');
      expect(soil.territorialAgency).toContain('ATDA Pôle 7');
    });
  });

  describe('3. Intensification Semences Certifiées & Comparateur FNDA Guichets 1-2-3', () => {
    it('augmente le rendement en mode Intensification (semences certifiées / vitroplants)', async () => {
      const base = await simulateProfitability({
        country: 'Bénin',
        cropId: 'mais',
        areaHectares: 3,
        waterSource: 'rain',
        gpsCoordinates: '9.3372, 2.6303',
        employmentModel: 'self_managed',
        useCertifiedSeeds: false,
      });

      const intensified = await simulateProfitability({
        country: 'Bénin',
        cropId: 'mais',
        areaHectares: 3,
        waterSource: 'rain',
        gpsCoordinates: '9.3372, 2.6303',
        employmentModel: 'self_managed',
        useCertifiedSeeds: true,
      });

      expect(intensified.expectedYieldKg).toBeGreaterThan(base.expectedYieldKg);
      expect(intensified.revenue).toBeGreaterThan(base.revenue);
    });

    it('calcule un comparatif FNDA Guichet 3 (taux ~2 %, garantie 50 %, économie d’intérêts > 0, DSCR amélioré) et génère le Passeport PDF', async () => {
      const sim = await simulateProfitability({
        country: 'Bénin',
        cropId: 'soja',
        areaHectares: 5,
        waterSource: 'rain',
        gpsCoordinates: '9.3372, 2.6303',
        employmentModel: 'hired_workers',
        useCertifiedSeeds: true,
      });

      const bp = await BusinessPlanService.generateBusinessPlan(sim, 'Parakou, Bénin', 'Bénin');
      const cmp = bp.publicFinancingComparison;
      const ctx = bp.countryPolicyContext;

      expect(cmp).toBeDefined();
      expect(ctx?.territorialPole?.code).toBe('PDA-4');
      expect(ctx?.priorityCropPolicy?.requiresLocalProcessing).toBe(true);
      expect(cmp!.subsidizedScenario.interestRatePercent).toBe(2);
      expect(cmp!.subsidizedScenario.guaranteeCoveragePercent).toBe(50);
      expect(cmp!.interestSavings5YearsFcfa).toBeGreaterThan(0);
      expect(cmp!.subsidizedScenario.dscr).toBeGreaterThanOrEqual(cmp!.standardScenario.dscr);

      const pdf = exportNationalFinancingPassportPDF(bp, 'Parakou, Bénin', { save: false });
      expect(pdf.getNumberOfPages()).toBeGreaterThanOrEqual(2);
    });

    it('expose les règles GDIZ & IGP pour les filières béninoises', () => {
      expect(getPriorityCropPolicy('Bénin', 'ananas')?.igpLabel).toContain('Pain de Sucre');
      expect(getPriorityCropPolicy('Bénin', 'anacarde_benin')?.requiresLocalProcessing).toBe(true);
      expect(getPriorityCropPolicy('Bénin', 'soja')?.requiresLocalProcessing).toBe(true);
    });
  });

  describe('4. Paiements Bénin (FedaPay, KKiaPay & Celtiis Cash)', () => {
    it('propose FedaPay en priorité, KKiaPay et Celtiis Cash pour le Bénin (BJ)', () => {
      const detected = paymentService.detectBestProvider('BJ');
      expect(['fedapay', 'kkiapay', 'cinetpay']).toContain(detected);

      const methods = paymentService.getPaymentMethodsForCountry('BJ');
      const providerIds = methods.providers.map((p) => p.id);
      expect(methods.providers[0].id).toBe('fedapay');
      expect(providerIds).toContain('fedapay');
      expect(providerIds).toContain('kkiapay');
      expect(methods.providers[0].networks).toContain('Celtiis Cash');
      expect(methods.providers[0].networks).toContain('MTN Mobile Money');
      expect(methods.providers[0].networks).toContain('Moov Money');
    });
  });

  describe('5. Module Coopérative, Agrégation GDIZ, AgroScore & Polygones GeoJSON EUDR', () => {
    it('calcule un AgroScore cohérent, consolide les volumes/ESG et exporte un GeoJSON WGS84 valide + PDF', () => {
      const coop = createStarterCooperative('user-test', 'Bénin');
      expect(coop.members.length).toBeGreaterThanOrEqual(3);

      const score0 = computeMemberAgroScore(coop.members[0]);
      expect(score0.score).toBeGreaterThan(600);
      expect(['A+', 'A']).toContain(score0.grade);

      const metrics = computeCooperativeMetrics(coop);
      expect(metrics.totalAreaHa).toBeGreaterThan(0);
      expect(metrics.estimatedTotalYieldTonnes).toBeGreaterThan(0);
      expect(metrics.womenPercent).toBeGreaterThan(0);
      expect(metrics.youthPercent).toBeGreaterThan(0);
      expect(metrics.eudrGeoTraceabilityPercent).toBe(100);

      const geoJson = buildCooperativeGeoJson(coop);
      expect(geoJson.type).toBe('FeatureCollection');
      expect(geoJson.features.length).toBe(coop.members.length);
      // Un polygone GeoJSON fermé a 5 sommets dont le 1er === le dernier
      const ring = geoJson.features[0].geometry.coordinates[0];
      expect(ring.length).toBe(5);
      expect(ring[0]).toEqual(ring[4]);

      const pdf = exportCooperativePassportPDF(coop, { save: false });
      expect(pdf.getNumberOfPages()).toBeGreaterThanOrEqual(1);
    });
  });
});
