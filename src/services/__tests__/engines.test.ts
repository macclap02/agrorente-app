import { describe, it, expect, vi } from 'vitest';

// Evite les appels reseau FAOSTAT pendant les tests unitaires
vi.mock('../../lib/faostat', () => ({
  getHistoricalYields: vi.fn().mockResolvedValue([]),
}));

import { simulateProfitability } from '../calculationService';
import { calculateLivestockViability, parseLivestockSalePrice } from '../livestockViabilityService';
import { calculatePiscicultureViability } from '../piscicultureService';
import { BusinessPlanService } from '../businessPlanService';
import { getPrice } from '../../data/marketPrices';
import { isPremium, getSubscriptionTier } from '../../utils/premium';
import { formatCurrency, getCurrencyForCountry } from '../../utils/currencyUtils';
import { generateBusinessPlanPDF } from '../../utils/businessPlanPDF';
import { generateBusinessPlanExcel } from '../../utils/businessPlanExcel';
import type { SimResult } from '../../types/simulator';

describe('AgroRente Core Engines - Regression & Financial Integrity Suite', () => {
  describe('1. Market Prices & Currency Formatting', () => {
    it('retourne 0 pour une culture inconnue au lieu du faux fallback 1000', () => {
      expect(getPrice('culture_inexistante_xyz', 'Bénin')).toBe(0);
    });

    it('retourne des prix realistes corriges pour le Benin', () => {
      expect(getPrice('ananas', 'Bénin')).toBe(250);
      expect(getPrice('gingembre', 'Bénin')).toBe(850);
      expect(getPrice('avocat', 'Bénin')).toBe(550);
      expect(getPrice('fraise', 'Bénin')).toBe(2600);
    });

    it('formate les devises FCFA/XOF/XAF/GHS/NGN/EUR sans RangeError', () => {
      expect(() => formatCurrency(1500000, 'FCFA')).not.toThrow();
      expect(() => formatCurrency(1500000, 'XOF')).not.toThrow();
      expect(() => formatCurrency(1500000, 'XAF')).not.toThrow();
      expect(() => formatCurrency(1500000, 'GHS')).not.toThrow();
      expect(() => formatCurrency(1500000, 'NGN')).not.toThrow();
      expect(getCurrencyForCountry('Cameroun')).toBe('XAF');
      expect(getCurrencyForCountry('Bénin')).toBe('XOF');
      expect(getCurrencyForCountry('Ghana')).toBe('GHS');
    });
  });

  describe('2. Entitlements Premium', () => {
    it('inclut le Pass Campagne (seasonal) et bloque les abonnements expires', () => {
      const future = new Date(Date.now() + 86_400_000 * 30).toISOString();
      const past = new Date(Date.now() - 86_400_000 * 2).toISOString();

      expect(isPremium({ id: 'u1', subscription_tier: 'seasonal', subscription_expires: future } as any)).toBe(true);
      expect(getSubscriptionTier({ id: 'u1', subscription_tier: 'seasonal', subscription_expires: future } as any)).toBe('seasonal');

      expect(isPremium({ id: 'u2', subscription_tier: 'farmer', subscription_expires: past } as any)).toBe(false);
      expect(getSubscriptionTier({ id: 'u2', subscription_tier: 'farmer', subscription_expires: past } as any)).toBe('free');

      expect(isPremium({ id: 'u3', subscription_tier: 'free' } as any)).toBe(false);
    });
  });

  describe('3. Moteur Production Vegetale (simulateProfitability)', () => {
    it('est deterministe et renvoie un rendement + CA positifs en irrigue comme en pluvial (mais)', async () => {
      const baseParams = {
        country: 'Bénin',
        cropId: 'mais',
        areaHectares: 2,
        waterSource: 'borehole' as const,
        gpsCoordinates: '6.3703, 2.3912',
        employmentModel: 'self_managed' as const,
      };

      const run1 = await simulateProfitability(baseParams);
      const run2 = await simulateProfitability(baseParams);

      expect(run1.expectedYieldKg).toBeGreaterThan(0);
      expect(run1.revenue).toBeGreaterThan(0);
      expect(run1.totalCost).toBeGreaterThan(0);
      expect(run1.revenue).toBe(run2.revenue);
      expect(run1.netProfit).toBe(run2.netProfit);
      expect(run1.expectedYieldKg).toBe(run2.expectedYieldKg);

      const rainfed = await simulateProfitability({ ...baseParams, waterSource: 'rain' });
      expect(rainfed.expectedYieldKg).toBeGreaterThan(0);
      expect(rainfed.revenue).toBeGreaterThan(0);
    });

    it('calcule correctement la duree du piment (3 mois, jamais 75 mois)', async () => {
      const res = await simulateProfitability({
        country: 'Bénin',
        cropId: 'piment',
        areaHectares: 1,
        waterSource: 'borehole',
        employmentModel: 'self_managed',
      });
      expect(res.timeToHarvestMonths).toBeGreaterThanOrEqual(2);
      expect(res.timeToHarvestMonths).toBeLessThanOrEqual(5);
    });

    it('respecte la montee en charge d\'une culture perenne (anacarde_benin : An 1 CA=0, An 4-5 positifs)', async () => {
      const res = await simulateProfitability({
        country: 'Bénin',
        cropId: 'anacarde_benin',
        areaHectares: 5,
        waterSource: 'rain',
        employmentModel: 'hired_workers',
      });
      expect(res.projection.length).toBe(5);
      expect(res.projection[0].revenue).toBe(0);
      expect(res.projection[4].revenue).toBeGreaterThan(0);
    });

    it('differencie self_managed, metayage et hired_workers sans ecraser totalCost a 0', async () => {
      const common = {
        country: 'Bénin',
        cropId: 'tomate-contre-saison',
        areaHectares: 2,
        waterSource: 'borehole' as const,
      };

      const selfManaged = await simulateProfitability({ ...common, employmentModel: 'self_managed' });
      const metayage = await simulateProfitability({ ...common, employmentModel: 'metayage' });
      const hired = await simulateProfitability({ ...common, employmentModel: 'hired_workers' });

      expect(selfManaged.revenue).toBeGreaterThan(0);
      expect(selfManaged.totalCost).toBeGreaterThan(0);
      expect(metayage.revenue).toBeLessThan(selfManaged.revenue);
      expect(metayage.totalCost).toBeGreaterThan(0);
      expect(hired.totalCost).toBeGreaterThan(0);
    });

    it('scale proportionnellement avec la surface (5 ha > 1 ha)', async () => {
      const oneHa = await simulateProfitability({
        country: 'Bénin',
        cropId: 'mais',
        areaHectares: 1,
        waterSource: 'borehole',
        employmentModel: 'self_managed',
      });
      const fiveHa = await simulateProfitability({
        country: 'Bénin',
        cropId: 'mais',
        areaHectares: 5,
        waterSource: 'borehole',
        employmentModel: 'self_managed',
      });

      expect(fiveHa.expectedYieldKg).toBeGreaterThan(oneHa.expectedYieldKg * 4);
      expect(fiveHa.revenue).toBeGreaterThan(oneHa.revenue * 4);
    });
  });

  describe('4. Moteur Elevage & Pisciculture', () => {
    it('parse correctement les fourchettes de prix elevage sans concatener les chiffres', () => {
      expect(parseLivestockSalePrice('3500-4500 FCFA/poulet', 'poulet_chair')).toBe(4000);
      expect(parseLivestockSalePrice('150 000 - 250 000 FCFA', 'mouton')).toBe(200000);
      expect(parseLivestockSalePrice('2 400 FCFA/kg carcasse', 'boeuf')).toBeGreaterThan(500000);
    });

    it('ne crash jamais sur poulet_chair meme sans abri (ancien crash Intl.NumberFormat FCFA)', () => {
      const res = calculateLivestockViability({
        livestockId: 'poulet_chair',
        hasShelter: false,
        shelterQuality: 'none',
        availableSpace: 100,
        waterAccess: 'regular',
        waterQuality: 'good',
        avgTemperature: 27,
        hasShade: true,
        budget: 1_500_000,
        technicalSkill: 'intermediate',
        hasVetAccess: true,
        marketProximity: 'close',
      });

      expect(res.overallScore).toBeGreaterThanOrEqual(0);
      expect(res.overallScore).toBeLessThanOrEqual(100);
      expect(res.estimatedSalePricePerAnimal).toBeGreaterThanOrEqual(2500);
      expect(res.estimatedSalePricePerAnimal).toBeLessThanOrEqual(8000);
      expect(res.estimatedAnnualRevenue).toBeGreaterThan(0);
      expect(res.recommendations.length).toBeGreaterThan(0);
    });

    it('evalue correctement la pisciculture tilapia et poisson_chat', () => {
      const tilapia = calculatePiscicultureViability({
        species: 'tilapia',
        systemType: 'bacs_hors_sol',
        totalVolumeM3: 60,
        budget: 5_000_000,
        waterSource: 'forage',
        energyType: 'solaire',
        techLevel: 'intermediaire',
        hasMarketAccess: true,
        nearUrbanCenter: true,
        country: 'Bénin',
      });

      expect(tilapia.biomasseTotaleKg).toBeGreaterThan(0);
      expect(tilapia.chiffreAffairesAnnuel).toBeGreaterThan(0);
      expect(tilapia.viabilityScore).toBeGreaterThan(0);

      const silure = calculatePiscicultureViability({
        species: 'poisson_chat',
        systemType: 'bacs_hors_sol',
        totalVolumeM3: 40,
        budget: 4_000_000,
        waterSource: 'forage',
        energyType: 'mixte',
        techLevel: 'intermediaire',
        hasMarketAccess: true,
        nearUrbanCenter: true,
        country: 'Bénin',
      });

      expect(silure.biomasseTotaleKg).toBeGreaterThan(0);
      expect(silure.chiffreAffairesAnnuel).toBeGreaterThan(0);
    });
  });

  describe('5. Comptabilite Business Plan & Export PDF Bancable / Excel', () => {
    it('produit des amortissements > 0, des impots >= 0, un TRI borne, NPV/DSCR finis et des scenarios ordonnes', async () => {
      const simRes = await simulateProfitability({
        country: 'Bénin',
        cropId: 'ananas',
        areaHectares: 3,
        waterSource: 'borehole',
        gpsCoordinates: '6.65, 2.35',
        employmentModel: 'hired_workers',
      });

      const bp = await BusinessPlanService.generateBusinessPlan(simRes, 'Allada, Bénin', 'Bénin');

      // Amortissements non nuls
      const totalDep = bp.financialStatements.incomeStatement.years.reduce((s, y) => s + y.depreciation, 0);
      expect(totalDep).toBeGreaterThan(0);
      expect(bp.financialStatements.depreciationTable.length).toBeGreaterThan(0);

      // Aucun impot negatif
      for (const y of bp.financialStatements.incomeStatement.years) {
        expect(y.tax).toBeGreaterThanOrEqual(0);
        if (y.preTaxProfit <= 0) expect(y.tax).toBe(0);
      }

      // TRI, VAN, DSCR finis et realistes
      expect(Number.isFinite(bp.executiveSummary.IRR)).toBe(true);
      expect(bp.executiveSummary.IRR).toBeLessThan(400);
      expect(Number.isFinite(bp.executiveSummary.NPV)).toBe(true);
      expect(Number.isFinite(bp.executiveSummary.DSCR)).toBe(true);

      // Scenarios toujours ordonnes (Optimiste >= Realiste >= Prudent)
      const sc = bp.financialStatements.scenarios;
      expect(sc.optimistic.profit).toBeGreaterThanOrEqual(sc.realistic.profit);
      expect(sc.realistic.profit).toBeGreaterThanOrEqual(sc.pessimistic.profit);

      // Smoke test PDF Bancable multi-pages & Excel 7 onglets sans crash
      const pdfDoc = await generateBusinessPlanPDF(bp, 'Allada, Bénin', { save: false });
      expect(pdfDoc.getNumberOfPages()).toBeGreaterThanOrEqual(7);

      const wb = generateBusinessPlanExcel(bp, 'Allada, Bénin', { save: false });
      expect(wb.SheetNames.length).toBe(7);
    });

    it('ordonne aussi les scenarios correctement en cas d\'annee deficitaire (ex: anacarde An 1)', async () => {
      const simRes = await simulateProfitability({
        country: 'Bénin',
        cropId: 'anacarde_benin',
        areaHectares: 5,
        waterSource: 'rain',
        employmentModel: 'hired_workers',
      });

      const bp = await BusinessPlanService.generateBusinessPlan(simRes, 'Parakou, Bénin', 'Bénin');
      const sc = bp.financialStatements.scenarios;

      expect(sc.optimistic.profit).toBeGreaterThanOrEqual(sc.realistic.profit);
      expect(sc.realistic.profit).toBeGreaterThanOrEqual(sc.pessimistic.profit);
      expect(bp.financialStatements.incomeStatement.years[0].tax).toBe(0);
    });

    it('genere un PDF bancable complet pour l\'Elevage (avec protocole zootechnique) et la Pisciculture', async () => {
      const livestockSim: SimResult = {
        source: 'EXPERT',
        isLivestock: true,
        cropId: 'poulet_chair',
        cropName: 'Poulet de Chair',
        country: 'Sénégal',
        yieldPerHaKg: 500,
        expectedYieldKg: 2500,
        marketPricePerKg: 4000,
        revenue: 10_000_000,
        totalCost: 6_500_000,
        costPerHa: 6_500_000,
        netProfit: 3_500_000,
        timeToHarvestMonths: 2,
        financialRisk: 'medium',
        viabilityStatus: 'viable',
        viabilityScore: 82,
        areaHectares: 0.2,
        assumptions: { notes: ['Test unitaire élevage'] },
        costBreakdown: [
          { category: 'Infrastructure poulailler', amount: 2_500_000, description: 'Batiment ventile + abreuvoirs' },
          { category: 'Poussins & Alimentation', amount: 3_200_000, description: 'Lot de demarrage' },
          { category: 'Prophylaxie veterinaire', amount: 800_000, description: 'Vaccins Newcastle / Gumboro' },
        ],
        projection: [1, 2, 3, 4, 5].map((i) => ({
          year: 2026 + i - 1,
          revenue: 10_000_000 + i * 300_000,
          cost: 6_500_000 + i * 150_000,
          profit: 3_500_000 + i * 150_000,
        })),
      };

      const bpLivestock = await BusinessPlanService.generateBusinessPlan(livestockSim, 'Thiès', 'Sénégal');
      const pdfLivestock = await generateBusinessPlanPDF(bpLivestock, 'Thiès', { save: false });
      expect(pdfLivestock.getNumberOfPages()).toBeGreaterThanOrEqual(7);

      const pisciSim: SimResult = {
        ...livestockSim,
        isLivestock: false,
        isPisciculture: true,
        cropId: 'tilapia',
        cropName: 'Tilapia du Nil',
        country: 'Cameroun',
        costBreakdown: [
          { category: 'Infrastructure bacs hors-sol', amount: 3_000_000, description: 'Bacs PEHD + pompes solaires' },
          { category: 'Alevins & Aliment', amount: 2_800_000, description: 'Cycle 6 mois' },
        ],
      };

      const bpPisci = await BusinessPlanService.generateBusinessPlan(pisciSim, 'Douala', 'Cameroun');
      expect(bpPisci.currency).toBe('XAF');
      const pdfPisci = await generateBusinessPlanPDF(bpPisci, 'Douala', { save: false });
      expect(pdfPisci.getNumberOfPages()).toBeGreaterThanOrEqual(7);
    });
  });
});
