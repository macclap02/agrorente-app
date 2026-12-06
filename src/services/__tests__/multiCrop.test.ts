import { describe, it, expect } from 'vitest';
import { getMarketSignalSync } from '../marketIntelligenceService';
import {
  getSuggestedIntercrops,
  getSuggestedRotations,
  estimateWorkshopFootprintHa,
} from '../portfolioRecommenderService';
import { runConsolidatedMultiCropAudit } from '../multiCropAuditService';
import { crops } from '../../data/crops';

describe('Multi-Crop Audit & Continental Catalog', () => {
  it('includes priority continental crops and livestock workshops', () => {
    const ids = new Set(crops.map((c) => c.id));
    expect(ids.has('niebe')).toBe(true);
    expect(ids.has('arachide')).toBe(true);
    expect(ids.has('cacao')).toBe(true);
    expect(ids.has('cafe')).toBe(true);
    expect(ids.has('banane_plantain')).toBe(true);
    expect(ids.has('papaye_solo')).toBe(true);
    expect(ids.has('pasteque')).toBe(true);
    expect(ids.has('poules_pondeuses')).toBe(true);
    expect(ids.has('porciculture')).toBe(true);
    expect(ids.has('mouches_soldats_noires')).toBe(true);
  });

  it('returns coherent country market signals with seasonality', () => {
    const sig = getMarketSignalSync('Sénégal', 'oignon-contre-saison');
    expect(sig.country).toBe('Sénégal');
    expect(sig.demandLevel).toBe('deficit');
    expect(sig.seasonalityIndex).toHaveLength(12);
    expect(sig.livePriceFcfa).toBeGreaterThan(0);
  });

  it('suggests intercrops for perennials and botanically distinct rotations for short cycles', () => {
    const intercrops = getSuggestedIntercrops('anacarde_benin');
    expect(intercrops.length).toBeGreaterThan(0);
    expect(intercrops.some((c) => c.id === 'soja' || c.id === 'niebe')).toBe(true);

    const rotations = getSuggestedRotations('tomate-contre-saison');
    expect(rotations.length).toBeGreaterThan(0);
    // Ne doit pas recommander une autre solanacée (ex. piment) juste après tomate
    expect(rotations.some((c) => c.id === 'piment')).toBe(false);
  });

  it('estimates realistic small footprint for livestock & pisciculture workshops', () => {
    const fishHa = estimateWorkshopFootprintHa('pisciculture', 100, 2);
    expect(fishHa).toBeGreaterThan(0);
    expect(fishHa).toBeLessThanOrEqual(0.1);
  });

  it('consolidates multi-lot audit with shared infrastructure savings and synergy bonuses', async () => {
    const result = await runConsolidatedMultiCropAudit({
      country: 'Bénin',
      totalAreaHa: 2.5,
      compartments: [
        {
          id: 'l1',
          label: 'Maraîchage',
          kind: 'crop',
          areaHa: 0.5,
          cropId: 'tomate-contre-saison',
          waterAccess: 'borehole',
          startMonth: 2,
          successionCropId: 'niebe',
        },
        {
          id: 'l2',
          label: 'Verger',
          kind: 'crop',
          areaHa: 1.9,
          cropId: 'anacarde_benin',
          waterAccess: 'rain',
          startMonth: 5,
          intercropId: 'soja',
        },
        {
          id: 'l3',
          label: 'Pisciculture',
          kind: 'pisciculture',
          areaHa: 0.04,
          cropId: 'poisson_chat',
          waterAccess: 'borehole',
          startMonth: 1,
          volumeM3: 60,
        },
      ],
    });

    expect(result.compartments).toHaveLength(3);
    expect(result.sharedInfrastructureSavingsFcfa).toBeGreaterThan(0);
    expect(result.consolidatedCapexFcfa).toBeLessThan(result.rawCapexFcfa);
    expect(result.synergyOpexSavingsFcfa).toBeGreaterThan(0);
    expect(result.monthlyCashflow).toHaveLength(12);
    expect(result.gantt.length).toBeGreaterThanOrEqual(5); // 3 lots + 1 rotation + 1 intercalaire
  });
});
