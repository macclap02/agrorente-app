import { describe, it, expect } from 'vitest';
import {
  analyzeSelectedCropsInteractions,
  analyzeThreeSisters,
  buildAgroforestryLegumePreset,
  buildThreeSistersPreset,
  getCropCompanionship,
  getTreeLegumeIntercropPlan,
} from '../agroecologyService';
import { coproductsService } from '../coproductsService';
import { agroServices } from '../agroServices';
import { runConsolidatedMultiCropAudit } from '../multiCropAuditService';
import { crops as allCrops } from '../../data/crops';

describe('Agroecology Engine: Tree+Legumes, Companions/Competitors & Three Sisters', () => {
  it('optimizes tree + legume intercropping according to soil texture', () => {
    const cashewLateritic = getTreeLegumeIntercropPlan('anacarde_benin', 'latéritique');
    expect(cashewLateritic).not.toBeNull();
    expect(cashewLateritic!.legumeOptions.length).toBeGreaterThanOrEqual(3);
    expect(cashewLateritic!.usableInterrowPercent).toBeGreaterThanOrEqual(55);
    expect(cashewLateritic!.legumeOptions.some((l) => l.cropId === 'soja')).toBe(true);
    expect(cashewLateritic!.legumeOptions.some((l) => l.cropId === 'pois_angole')).toBe(true);
    // Sur sol latéritique, le pois d'Angole / niébé doivent être très bien notés
    expect(cashewLateritic!.legumeOptions[0].soilFitScore).toBeGreaterThanOrEqual(80);

    // Sur sol argileux, l'arachide doit émettre un avertissement sol
    const mangoClay = getTreeLegumeIntercropPlan('mangue-contre-saison', 'argileux');
    const peanutOnClay = mangoClay?.legumeOptions.find((l) => l.cropId === 'arachide');
    expect(peanutOnClay?.soilWarning).toBeTruthy();
    expect(peanutOnClay?.isRecommendedForSoil).toBe(false);
  });

  it('identifies companion synergies and competing plant conflicts across selected crops', () => {
    // Paire conflictuelle : Solanacées + Alliacée/Légumineuse
    const reportConflict = analyzeSelectedCropsInteractions(
      ['tomate-contre-saison', 'pommeDeTerre', 'oignon', 'niebe'],
      'limoneux'
    );
    expect(reportConflict.activeConflicts.length).toBeGreaterThanOrEqual(2);
    expect(
      reportConflict.activeConflicts.some(
        (c) =>
          (c.cropAId === 'tomate-contre-saison' && c.cropBId === 'pommeDeTerre') ||
          (c.cropAId === 'pommeDeTerre' && c.cropBId === 'tomate-contre-saison')
      )
    ).toBe(true);
    expect(
      reportConflict.activeConflicts.some(
        (c) =>
          (c.cropAId === 'oignon' && c.cropBId === 'niebe') ||
          (c.cropAId === 'niebe' && c.cropBId === 'oignon')
      )
    ).toBe(true);

    // Paire synergique : Anacarde + Soja + Apiculture
    const reportSynergy = analyzeSelectedCropsInteractions(
      ['anacarde_benin', 'soja', 'apiculture'],
      'franco-sableux'
    );
    expect(reportSynergy.activeConflicts).toHaveLength(0);
    expect(reportSynergy.activeSynergies.length).toBeGreaterThanOrEqual(2);
    expect(reportSynergy.estimatedNitrogenKgHa).toBeGreaterThanOrEqual(60);

    // Profil d'une culture individuelle
    const tomatoProfile = getCropCompanionship('tomate-contre-saison');
    expect(tomatoProfile.companions.some((c) => c.cropId === 'oignon-contre-saison')).toBe(true);
    expect(tomatoProfile.competitors.some((c) => c.cropId === 'piment')).toBe(true);
  });

  it('detects complete and partial Three Sisters guilds and builds valid presets', () => {
    const complete = analyzeThreeSisters(['mais', 'niebe', 'pasteque']);
    expect(complete.isComplete).toBe(true);
    expect(complete.scoreOutOf3).toBe(3);
    expect(complete.missingRoles).toHaveLength(0);

    const partial = analyzeThreeSisters(['mais']);
    expect(partial.isComplete).toBe(false);
    expect(partial.scoreOutOf3).toBe(1);
    expect(partial.missingRoles).toEqual(['climber_nitrogen', 'ground_cover']);
    expect(partial.recommendedAdditions).toHaveLength(2);

    const preset3S = buildThreeSistersPreset(3, 'rain', false);
    expect(preset3S).toHaveLength(3);
    const totalHa = preset3S.reduce((s, l) => s + l.areaHa, 0);
    expect(totalHa).toBeCloseTo(3, 1);
    expect(analyzeThreeSisters(preset3S.map((l) => l.cropId)).isComplete).toBe(true);

    const presetAF = buildAgroforestryLegumePreset(4, 'borehole', 'latéritique', 'anacarde_benin');
    expect(presetAF[0].cropId).toBe('anacarde_benin');
    expect(presetAF[0].intercropId).toBeTruthy();
  });
});

describe('Global Eau-de-vie (Distillation) Valorization & Granular Catalog Alignment', () => {
  it('provides world distillation benchmarks for cashew apple (Feni India) and other key crops', () => {
    const cashewDist = coproductsService.getDistillationOptionsForCrop('anacarde_benin');
    expect(cashewDist.length).toBeGreaterThan(0);
    expect(cashewDist[0].worldReference).toContain('Goa');
    expect(cashewDist[0].worldReference).toContain('Feni');

    // Vérifier la couverture mondiale sur les cultures phares
    const expectedDistillable = [
      { id: 'manioc', keyword: 'Tiquira' },
      { id: 'patate-douce-orange', keyword: 'Shochu' },
      { id: 'sorgho', keyword: 'Baijiu' },
      { id: 'palmier_huile', keyword: 'Sodabi' },
      { id: 'banane_plantain', keyword: 'Waragi' },
      { id: 'canne_sucre', keyword: 'Cachaça' },
      { id: 'cacao', keyword: 'mucilage' },
      { id: 'cafe', keyword: 'Cascara' },
      { id: 'mangue-contre-saison', keyword: 'Brandy' },
      { id: 'ananas', keyword: 'Brandy' },
      { id: 'apiculture', keyword: 'Midus' },
      { id: 'riz', keyword: 'Shochu' },
      { id: 'mil', keyword: 'Raksi' },
    ];

    for (const item of expectedDistillable) {
      const opts = coproductsService.getDistillationOptionsForCrop(item.id);
      expect(opts.length, `Missing distillation option for ${item.id}`).toBeGreaterThan(0);
      expect(
        (opts[0].worldReference || '').toLowerCase(),
        `Expected ${item.keyword} in worldReference for ${item.id}`
      ).toContain(item.keyword.toLowerCase());
    }

    const allWorld = coproductsService.getAllWorldDistillationBenchmarks();
    expect(allWorld.length).toBeGreaterThanOrEqual(25);

    // Vérifier calcul revenu coproduit avec anacarde_benin
    const calc = coproductsService.calculateCoproductRevenue('anacarde_benin', 2000, [cashewDist[0].id]);
    expect(calc.totalRevenue).toBeGreaterThan(0);
  });

  it('ensures every granular recommendation resolves to a valid crop in crops.ts', () => {
    const validIds = new Set(allCrops.map((c) => c.id));
    const soils = ['limoneux', 'sableux', 'argileux', 'franco-sableux', 'latéritique'] as const;
    for (const soil of soils) {
      const recs = agroServices.getGranularRecommendations(soil, 12);
      expect(recs.length).toBeGreaterThan(0);
      for (const r of recs) {
        expect(validIds.has(r.cropId), `Invalid cropId "${r.cropId}" in getGranularRecommendations`).toBe(true);
      }
    }
  });

  it('includes agroecology report and distillation opportunities in consolidated multi-crop audit', async () => {
    const result = await runConsolidatedMultiCropAudit({
      country: 'Bénin',
      totalAreaHa: 3,
      soilTexture: 'latéritique',
      compartments: [
        {
          id: 'l1',
          label: 'Verger Cajou',
          kind: 'crop',
          areaHa: 1.5,
          cropId: 'anacarde_benin',
          waterAccess: 'rain',
          startMonth: 5,
          intercropId: 'soja',
        },
        {
          id: 'l2',
          label: '3 Sœurs Maïs',
          kind: 'crop',
          areaHa: 0.7,
          cropId: 'mais',
          waterAccess: 'rain',
          startMonth: 4,
        },
        {
          id: 'l3',
          label: '3 Sœurs Niébé',
          kind: 'crop',
          areaHa: 0.4,
          cropId: 'niebe',
          waterAccess: 'rain',
          startMonth: 4,
        },
        {
          id: 'l4',
          label: '3 Sœurs Pastèque',
          kind: 'crop',
          areaHa: 0.4,
          cropId: 'pasteque',
          waterAccess: 'rain',
          startMonth: 5,
        },
      ],
    });

    expect(result.agroecologyReport).toBeDefined();
    expect(result.agroecologyReport!.threeSisters.isComplete).toBe(true);
    expect(result.synergyOpexSavingsFcfa).toBeGreaterThan(0);
    expect(result.distillationOpportunities).toBeDefined();
    expect(result.distillationOpportunities!.some((d) => d.cropId === 'anacarde_benin')).toBe(true);
  });
});
