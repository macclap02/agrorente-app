import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookmarkCheck,
  Calendar,
  CheckCircle2,
  Compass,
  Droplets,
  Globe2,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sprout,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { crops as allCrops } from '../../data/crops';
import { africanCountries } from '../../data/countries';
import {
  estimateWorkshopFootprintHa,
  generateMarketPortfolios,
  getSuggestedIntercrops,
  getSuggestedRotations,
  isPerennialCrop,
  isShortCycleCrop,
} from '../../services/portfolioRecommenderService';
import { runConsolidatedMultiCropAudit } from '../../services/multiCropAuditService';
import {
  buildThreeSistersPreset,
  getTreeLegumeIntercropPlan,
  THREE_SISTERS_ROLE_META,
} from '../../services/agroecologyService';
import {
  analyzeFarmArchitecture,
  buildArchetypeBlueprint,
  FARM_ARCHETYPES,
  type FarmProjectArchetype,
} from '../../services/farmArchitectureService';
import type { SoilType } from '../../services/cropSoilClimateMatcher';
import type {
  ConsolidatedAuditResult,
  OrientationAnswers,
  ParcelCompartment,
  PrimaryObjective,
  RecommendedPortfolio,
  RevenueHorizon,
  RiskTolerance,
  WaterAccessType,
} from '../../types/multiCrop';
import type { MarketOutlet } from '../../services/marketIntelligenceService';
import { formatCurrency, getCurrencyForCountry } from '../../utils/currencyUtils';
import { useAuth } from '../../context/AuthContext';
import { useCountryPack } from '../../context/CountryPackContext';
import { listUserParcels, saveUserProjection } from '../../services/landWorkspaceService';
import type { LandParcel } from '../../types/workspace';

interface MultiCropWizardProps {
  initialLandId?: string;
  initialCropId?: string;
  initialAreaHa?: number;
  initialCountry?: string;
  initialSoilTexture?: SoilType;
  initialWaterSource?: WaterAccessType;
  initialPreset?: '3sisters' | 'agroforestry';
  onSwitchToMono: () => void;
}

type WizardPhase = 'orientation' | 'questionnaire' | 'portfolios' | 'editor' | 'audit';

const LOT_COLORS = [
  'bg-emerald-500',
  'bg-amber-500',
  'bg-sky-500',
  'bg-purple-500',
  'bg-rose-500',
  'bg-teal-500',
];

const MONTHS = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];

function resolveInitialArchetype(
  initialPreset?: '3sisters' | 'agroforestry',
  initialCropId?: string
): FarmProjectArchetype {
  if (initialPreset === '3sisters') return 'staple_resilience';
  if (initialPreset === 'agroforestry') return 'orchard_agroforestry';
  if (initialCropId) {
    const crop = allCrops.find((c) => c.id === initialCropId);
    if (crop?.category === 'livestock' || crop?.category === 'pisciculture') return 'integrated_circular';
    if (crop && isPerennialCrop(crop.id)) return 'orchard_agroforestry';
    if (crop && isShortCycleCrop(crop.id)) return 'market_gardening';
    return 'custom';
  }
  return 'custom';
}

const MultiCropWizard: React.FC<MultiCropWizardProps> = ({
  initialLandId,
  initialCropId,
  initialAreaHa,
  initialCountry,
  initialSoilTexture,
  initialWaterSource,
  initialPreset,
  onSwitchToMono,
}) => {
  const { user } = useAuth();
  const { activePack } = useCountryPack();

  const [selectedArchetype, setSelectedArchetype] = useState<FarmProjectArchetype>(() =>
    resolveInitialArchetype(initialPreset, initialCropId)
  );
  const [soilTexture, setSoilTexture] = useState<SoilType>(initialSoilTexture || 'limoneux');
  const [phase, setPhase] = useState<WizardPhase>(() =>
    initialPreset || initialCropId ? 'editor' : 'orientation'
  );
  const [loading, setLoading] = useState(false);
  const [userParcels, setUserParcels] = useState<LandParcel[]>([]);
  const [targetParcelId, setTargetParcelId] = useState<string>(initialLandId || '');
  const [savedToWorkspace, setSavedToWorkspace] = useState(false);

  const [answers, setAnswers] = useState<OrientationAnswers>({
    mode: initialPreset || initialCropId ? 'multi_custom' : 'multi_recommended',
    country: initialCountry || activePack?.countryName || 'Bénin',
    totalAreaHa: initialAreaHa && initialAreaHa > 0 ? initialAreaHa : 3,
    budgetFcfa: 3500000,
    waterSource: initialWaterSource || 'borehole',
    objective: 'stable_income',
    horizon: '6_to_18m',
    outlet: 'urban',
    riskTolerance: 'balanced',
    labor: 'small_team',
    includeLivestockOrFish: true,
    heterogeneousLand: false,
  });

  const [portfolios, setPortfolios] = useState<RecommendedPortfolio[]>([]);
  const [compartments, setCompartments] = useState<ParcelCompartment[]>(() => {
    const area = initialAreaHa && initialAreaHa > 0 ? initialAreaHa : 3;
    const water: WaterAccessType = initialWaterSource || 'borehole';
    const soil: SoilType = initialSoilTexture || 'limoneux';
    const startArch = resolveInitialArchetype(initialPreset, initialCropId);
    return buildArchetypeBlueprint(startArch, {
      totalAreaHa: area,
      waterSource: water,
      soilTexture: soil,
      primaryCropId: initialCropId,
    });
  });

  const [audit, setAudit] = useState<ConsolidatedAuditResult | null>(null);
  const [activeTab, setActiveTab] = useState<'global' | string>('global');

  const activeCurrency = useMemo(() => getCurrencyForCountry(answers.country), [answers.country]);
  const fmtMoney = (v: number) => formatCurrency(Math.round(v), activeCurrency);

  useEffect(() => {
    const uid = user?.id || 'poc-guest';
    listUserParcels(uid)
      .then((list) => {
        setUserParcels(list);
        const matched = initialLandId ? list.find((p) => p.id === initialLandId) : list[0];
        if (matched) {
          setTargetParcelId(matched.id);
          if (initialLandId) {
            setAnswers((prev) => ({
              ...prev,
              country: matched.country || prev.country,
              totalAreaHa: matched.areaHa || prev.totalAreaHa,
              waterSource: matched.waterAccess || prev.waterSource,
            }));
          }
        }
      })
      .catch(() => setUserParcels([]));
  }, [user?.id, initialLandId]);

  const handleLoadFromParcel = (parcelId: string) => {
    setTargetParcelId(parcelId);
    const parcel = userParcels.find((p) => p.id === parcelId);
    if (!parcel) return;
    setAnswers((prev) => ({
      ...prev,
      country: parcel.country || prev.country,
      totalAreaHa: parcel.areaHa || prev.totalAreaHa,
      waterSource: parcel.waterAccess || prev.waterSource,
    }));
    if (parcel.soilType) {
      setSoilTexture(parcel.soilType as SoilType);
    }
  };

  const handleSaveAuditToParcel = () => {
    if (!audit || !user?.id) return;
    saveUserProjection({
      id: '',
      userId: user.id,
      parcelId: targetParcelId || undefined,
      title: `Plan ${architecture.archetypeMeta.shortTitle} (${audit.compartments.length} lots · ${audit.totalAreaHa} ha)`,
      mode: 'multi',
      country: audit.country,
      areaHa: audit.totalAreaHa,
      summaryCrops: audit.compartments.map((c) => c.cropName),
      investmentFcfa: audit.consolidatedCapexFcfa,
      annualRevenueFcfa: audit.consolidatedAnnualRevenueFcfa,
      annualProfitFcfa: audit.consolidatedAnnualProfitFcfa,
      roiPercent: audit.consolidatedRoiPercent,
      firstRevenueMonths: 4,
      diversificationScore: Math.max(0, 100 - audit.maxSingleCropDependencyPercent),
      isPinned: false,
      createdAt: new Date().toISOString(),
    });
    setSavedToWorkspace(true);
  };

  const allocatedArea = useMemo(
    () => Math.round(compartments.reduce((s, c) => s + (Number(c.areaHa) || 0), 0) * 100) / 100,
    [compartments]
  );

  // Diagnostic global & contextuel d'architecture parcellaire
  const architecture = useMemo(
    () =>
      analyzeFarmArchitecture(compartments, {
        totalAreaHa: answers.totalAreaHa,
        waterSource: answers.waterSource,
        soilTexture,
        selectedArchetype,
      }),
    [compartments, answers.totalAreaHa, answers.waterSource, soilTexture, selectedArchetype]
  );

  const areaWithInfra = Math.round((allocatedArea + architecture.infrastructureReserveHa) * 100) / 100;
  const areaDiff = Math.round((answers.totalAreaHa - areaWithInfra) * 100) / 100;

  const handleChooseArchetype = (archetype: FarmProjectArchetype) => {
    const meta = FARM_ARCHETYPES.find((a) => a.id === archetype);
    setSelectedArchetype(archetype);
    if (meta) {
      setAnswers((prev) => ({
        ...prev,
        objective: meta.defaultObjective,
        horizon: meta.defaultHorizon,
        mode: 'multi_custom',
      }));
    }
    const nextLots = buildArchetypeBlueprint(archetype, {
      totalAreaHa: answers.totalAreaHa,
      waterSource: answers.waterSource,
      soilTexture,
      primaryCropId: initialCropId,
    });
    setCompartments(nextLots);
    setPhase('editor');
  };

  const handleApplyThreeSisters = () => {
    const usable = Math.max(0.25, Math.round(answers.totalAreaHa * 0.92 * 100) / 100);
    setSelectedArchetype('staple_resilience');
    setCompartments(
      buildThreeSistersPreset(
        usable,
        answers.waterSource,
        answers.waterSource === 'rain' && soilTexture === 'sableux'
      )
    );
  };

  const addSpecificCropLot = (cropIdToAdd: string, labelSuffix?: string) => {
    const cropObj = allCrops.find((c) => c.id === cropIdToAdd);
    if (!cropObj) return;
    const idx = compartments.length + 1;
    const remaining = Math.max(0.2, Math.round((answers.totalAreaHa - allocatedArea) * 100) / 100);
    setCompartments((prev) => [
      ...prev,
      {
        id: `lot-${Date.now()}-${cropIdToAdd}`,
        label: `Lot ${idx} — ${cropObj.name}${labelSuffix ? ` (${labelSuffix})` : ''}`,
        kind:
          cropObj.category === 'pisciculture'
            ? 'pisciculture'
            : cropObj.category === 'livestock'
              ? 'livestock'
              : 'crop',
        areaHa: remaining,
        cropId: cropObj.id,
        waterAccess: answers.waterSource,
        startMonth: 4,
      },
    ]);
  };

  const handleGeneratePortfolios = async () => {
    setLoading(true);
    try {
      const res = await generateMarketPortfolios(answers, soilTexture);
      setPortfolios(res);
      setPhase('portfolios');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPortfolio = (p: RecommendedPortfolio) => {
    setSelectedArchetype('custom');
    setCompartments(p.compartments);
    setPhase('editor');
  };

  const handleRunAudit = async () => {
    if (compartments.length === 0) return;
    setLoading(true);
    try {
      const res = await runConsolidatedMultiCropAudit({
        country: answers.country,
        totalAreaHa: Math.max(allocatedArea, answers.totalAreaHa),
        compartments,
        soilTexture,
      });
      setAudit(res);
      setActiveTab('global');
      setPhase('audit');
    } finally {
      setLoading(false);
    }
  };

  const updateLot = (id: string, patch: Partial<ParcelCompartment>) => {
    setCompartments((prev) =>
      prev.map((lot) => {
        if (lot.id !== id) return lot;
        const next = { ...lot, ...patch };
        if (patch.cropId) {
          const cropObj = allCrops.find((c) => c.id === patch.cropId);
          if (cropObj) {
            const nextKind: ParcelCompartment['kind'] =
              cropObj.category === 'pisciculture'
                ? 'pisciculture'
                : cropObj.category === 'livestock'
                  ? 'livestock'
                  : 'crop';
            next.kind = nextKind;
            if (nextKind === 'pisciculture') {
              next.volumeM3 = next.volumeM3 || 60;
              next.headCount = undefined;
              next.areaHa = estimateWorkshopFootprintHa('pisciculture', next.volumeM3, answers.totalAreaHa);
            } else if (nextKind === 'livestock') {
              next.headCount = next.headCount || 300;
              next.volumeM3 = undefined;
              next.areaHa = estimateWorkshopFootprintHa('livestock', next.headCount, answers.totalAreaHa);
            }
            if (!isShortCycleCrop(patch.cropId)) next.successionCropId = undefined;
            if (!isPerennialCrop(patch.cropId)) next.intercropId = undefined;
          }
        }
        return next;
      })
    );
  };

  const addLot = (kind: ParcelCompartment['kind']) => {
    const idx = compartments.length + 1;
    const defaultCrop =
      kind === 'pisciculture' ? 'poisson_chat' : kind === 'livestock' ? 'poulet_chair' : 'oignon-contre-saison';
    const remaining = Math.max(0.1, Math.round((answers.totalAreaHa - allocatedArea) * 100) / 100);
    const areaHa =
      kind === 'crop'
        ? remaining
        : estimateWorkshopFootprintHa(kind, kind === 'pisciculture' ? 50 : 300, answers.totalAreaHa);

    setCompartments((prev) => [
      ...prev,
      {
        id: `lot-${Date.now()}`,
        label:
          kind === 'pisciculture'
            ? `Atelier ${idx} — Pisciculture`
            : kind === 'livestock'
              ? `Atelier ${idx} — Élevage`
              : `Lot ${idx} — Parcelle`,
        kind,
        areaHa,
        cropId: defaultCrop,
        waterAccess: answers.waterSource,
        startMonth: 3,
        headCount: kind === 'livestock' ? 300 : undefined,
        volumeM3: kind === 'pisciculture' ? 50 : undefined,
      },
    ]);
  };

  const removeLot = (id: string) => {
    setCompartments((prev) => prev.filter((c) => c.id !== id));
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Barre de progression du Studio */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center text-emerald-700 dark:text-emerald-400">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
              Studio d’Architecture &amp; Parcellage · {answers.country} ({activeCurrency})
            </p>
            <h2 className="text-lg font-black text-slate-900 dark:text-white leading-tight">
              {phase === 'orientation' && 'Étape 1 — Identifiez le profil de votre projet agricole'}
              {phase === 'questionnaire' && 'Recommandation par les marchés & contraintes terrain'}
              {phase === 'portfolios' && `3 architectures recommandées pour : ${answers.country}`}
              {phase === 'editor' && `Plan d’exploitation — ${architecture.archetypeMeta.title}`}
              {phase === 'audit' && `Audit Consolidé — ${answers.country}`}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold">
          {(['orientation', 'portfolios', 'editor', 'audit'] as const).map((stepKey, i) => (
            <span
              key={stepKey}
              className={`px-3 py-1 rounded-full ${
                phase === stepKey || (phase === 'questionnaire' && stepKey === 'orientation')
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
              }`}
            >
              {i + 1}
            </span>
          ))}
        </div>
      </div>

      {/* ÉTAPE 1 : ORIENTATION GLOBALE PAR PROFIL DE PROJET */}
      {phase === 'orientation' && (
        <div className="space-y-8">
          {/* Paramètres terrain rapides dès l'entrée */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Cadre de votre terrain
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ajustez votre pays, votre surface et votre accès à l’eau : le plan généré s’adaptera instantanément.
                </p>
              </div>
              {userParcels.length > 0 && (
                <select
                  aria-label="Importer une de mes parcelles"
                  value={targetParcelId}
                  onChange={(e) => handleLoadFromParcel(e.target.value)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-black text-emerald-800 dark:text-emerald-300"
                >
                  <option value="">Importer une parcelle enregistrée…</option>
                  {userParcels.map((p) => (
                    <option key={p.id} value={p.id}>
                      📍 {p.name} ({p.areaHa} ha · {p.country})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">Pays</label>
                <select
                  value={answers.country}
                  onChange={(e) => setAnswers((a) => ({ ...a, country: e.target.value }))}
                  className="input-field !py-2.5 text-sm"
                >
                  {africanCountries.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                  Surface totale (ha)
                </label>
                <input
                  type="number"
                  step="0.25"
                  min="0.25"
                  value={answers.totalAreaHa}
                  onChange={(e) =>
                    setAnswers((a) => ({
                      ...a,
                      totalAreaHa: Math.max(0.25, parseFloat(e.target.value) || 0.25),
                    }))
                  }
                  className="input-field !py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                  Source d’eau
                </label>
                <select
                  value={answers.waterSource}
                  onChange={(e) =>
                    setAnswers((a) => ({ ...a, waterSource: e.target.value as WaterAccessType }))
                  }
                  className="input-field !py-2.5 text-sm"
                >
                  <option value="borehole">Forage / Irrigation permanente</option>
                  <option value="river">Cours d’eau / Bas-fond</option>
                  <option value="well">Puits</option>
                  <option value="rain">Pluvial uniquement</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                  Texture du sol
                </label>
                <select
                  value={soilTexture}
                  onChange={(e) => setSoilTexture(e.target.value as SoilType)}
                  className="input-field !py-2.5 text-sm"
                >
                  <option value="limoneux">Limoneux (équilibré)</option>
                  <option value="franco-sableux">Franco-sableux</option>
                  <option value="sableux">Sableux (léger)</option>
                  <option value="latéritique">Latéritique / Ferrugineux</option>
                  <option value="argileux">Argileux (lourd)</option>
                </select>
              </div>
            </div>
          </div>

          {/* 6 Archétypes d'Exploitation Africains */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white">
                  Quel type d’exploitation souhaitez-vous concevoir ?
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                  Les recommandations agronomiques (rotations, intercalaires légumineuses, 3 Sœurs, boucles circulaires, chaîne du froid) s’activent uniquement selon votre profil.
                </p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {FARM_ARCHETYPES.map((arch) => (
                <button
                  key={arch.id}
                  type="button"
                  onClick={() => handleChooseArchetype(arch.id)}
                  className="group text-left p-6 rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 hover:border-emerald-500 transition-all shadow-sm hover:shadow-xl flex flex-col"
                >
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="w-12 h-12 rounded-2xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-2xl border border-slate-100 dark:border-slate-700 group-hover:scale-105 transition-transform">
                      {arch.icon}
                    </span>
                    <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800">
                      {arch.badge}
                    </span>
                  </div>

                  <h4 className="text-lg font-black text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors mb-1.5">
                    {arch.title}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-bold mb-2.5">
                    {arch.idealAreaLabel} · {arch.idealWaterLabel}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-4 flex-1">
                    {arch.summary}
                  </p>

                  <ul className="space-y-1 mb-5 text-[11px] text-slate-500 dark:text-slate-400">
                    {arch.keyLevers.slice(0, 2).map((lv, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{lv}</span>
                      </li>
                    ))}
                  </ul>

                  <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    Architecturer ce modèle <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Alternatives : Recommandation par les marchés Live OU Monoculture */}
          <div className="grid md:grid-cols-2 gap-5">
            <button
              type="button"
              onClick={() => {
                setAnswers((a) => ({ ...a, mode: 'multi_recommended' }));
                setPhase('questionnaire');
              }}
              className="group text-left p-6 rounded-3xl bg-gradient-to-br from-emerald-900 to-teal-900 text-white border border-emerald-600 shadow-lg hover:shadow-xl transition-all flex items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-emerald-300">
                  <Compass className="h-3.5 w-3.5" /> Assistant Marchés Live
                </span>
                <h4 className="text-lg font-black">Indécis ? Laissez les marchés de votre pays décider</h4>
                <p className="text-xs text-emerald-100/85">
                  Répondez à 6 questions : notre moteur croise les prix locaux, déficits nationaux et votre budget pour générer 3 portefeuilles.
                </p>
              </div>
              <ArrowRight className="h-5 w-5 text-emerald-300 shrink-0 group-hover:translate-x-1 transition-transform" />
            </button>

            <button
              type="button"
              onClick={onSwitchToMono}
              className="group text-left p-6 rounded-3xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-400 transition-all flex items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400">
                  <Sprout className="h-3.5 w-3.5" /> Filière unique
                </span>
                <h4 className="text-lg font-black text-slate-900 dark:text-white">
                  Vous préférez auditer une seule culture ou un seul atelier ?
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Passez directement au simulateur d’Audit Expert monoculture avec Business Plan 5 ans.
                </p>
              </div>
              <ArrowRight className="h-5 w-5 text-slate-400 shrink-0 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      )}

      {/* QUESTIONNAIRE MARCHÉ */}
      {phase === 'questionnaire' && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-8 border border-slate-200 dark:border-slate-800 shadow-lg space-y-6">
          <div className="grid md:grid-cols-3 gap-5">
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-2">Pays</label>
              <select
                value={answers.country}
                onChange={(e) => setAnswers((a) => ({ ...a, country: e.target.value }))}
                className="input-field"
              >
                {africanCountries.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-2">
                Surface totale (hectares)
              </label>
              <input
                type="number"
                step="0.25"
                min="0.25"
                value={answers.totalAreaHa}
                onChange={(e) =>
                  setAnswers((a) => ({ ...a, totalAreaHa: Math.max(0.25, parseFloat(e.target.value) || 0.25) }))
                }
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-2">
                Budget disponible ({activeCurrency})
              </label>
              <input
                type="number"
                step="250000"
                min="250000"
                value={answers.budgetFcfa}
                onChange={(e) => setAnswers((a) => ({ ...a, budgetFcfa: parseInt(e.target.value, 10) || 0 }))}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-2">
                Source d'eau principale
              </label>
              <select
                value={answers.waterSource}
                onChange={(e) => setAnswers((a) => ({ ...a, waterSource: e.target.value as WaterAccessType }))}
                className="input-field"
              >
                <option value="borehole">Forage / Irrigation permanente</option>
                <option value="river">Cours d'eau / Bas-fond</option>
                <option value="well">Puits</option>
                <option value="rain">Pluvial uniquement</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-2">
                Objectif prioritaire
              </label>
              <select
                value={answers.objective}
                onChange={(e) => setAnswers((a) => ({ ...a, objective: e.target.value as PrimaryObjective }))}
                className="input-field"
              >
                <option value="fast_cash">Trésorerie rapide (&lt; 6 mois)</option>
                <option value="stable_income">Revenu stable toute l'année</option>
                <option value="long_term">Patrimoine &amp; verger long terme</option>
                <option value="export">Export &amp; cultures à haute valeur</option>
                <option value="integrated">Ferme intégrée (végétal + élevage/pisciculture)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-2">
                Horizon des premiers revenus
              </label>
              <select
                value={answers.horizon}
                onChange={(e) => setAnswers((a) => ({ ...a, horizon: e.target.value as RevenueHorizon }))}
                className="input-field"
              >
                <option value="under_6m">Moins de 6 mois</option>
                <option value="6_to_18m">6 à 18 mois</option>
                <option value="over_2y">Plus de 2 ans accepté (verger)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-2">
                Débouché visé
              </label>
              <select
                value={answers.outlet}
                onChange={(e) => setAnswers((a) => ({ ...a, outlet: e.target.value as MarketOutlet }))}
                className="input-field"
              >
                <option value="urban">Marchés urbains / grandes villes</option>
                <option value="local">Marché local / proximité</option>
                <option value="processing">Transformateur / usine / provenderie</option>
                <option value="export">Export régional ou international</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-2">
                Tolérance au risque
              </label>
              <select
                value={answers.riskTolerance}
                onChange={(e) => setAnswers((a) => ({ ...a, riskTolerance: e.target.value as RiskTolerance }))}
                className="input-field"
              >
                <option value="prudent">Prudent (prix stables, cultures rustiques)</option>
                <option value="balanced">Équilibré</option>
                <option value="offensive">Offensif (contre-saison &amp; niches à forte marge)</option>
              </select>
            </div>

            <div className="flex items-center gap-3 pt-6">
              <input
                id="include-livestock"
                type="checkbox"
                checked={answers.includeLivestockOrFish}
                onChange={(e) => setAnswers((a) => ({ ...a, includeLivestockOrFish: e.target.checked }))}
                className="h-5 w-5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <label htmlFor="include-livestock" className="text-sm font-bold text-slate-700 dark:text-slate-200">
                Inclure un atelier élevage ou pisciculture (synergies fumure / effluents)
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setPhase('orientation')}
              className="btn-secondary !py-3 !px-5 text-xs inline-flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" /> Retour aux profils
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={handleGeneratePortfolios}
              className="btn-primary !py-3.5 !px-6 text-xs uppercase tracking-wider inline-flex items-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Analyse des marchés ({answers.country})…
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" /> Générer 3 architectures adaptées
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* SÉLECTEUR DES 3 PORTEFEUILLES */}
      {phase === 'portfolios' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-2xl px-4 py-3 text-xs text-emerald-900 dark:text-emerald-200">
            <span className="inline-flex items-center gap-2 font-bold">
              <Globe2 className="h-4 w-4" />
              {portfolios[0]?.isLiveMarketData
                ? `Signaux marché synchronisés (HDX HAPI / PAM + bilans FAO) · Mis à jour le ${portfolios[0]?.marketUpdatedAt}`
                : `Référentiel marché AgroRente / FAO (${answers.country}) · Mis à jour le ${portfolios[0]?.marketUpdatedAt}`}
            </span>
            <button
              type="button"
              onClick={() => setPhase('questionnaire')}
              className="font-black underline"
            >
              Modifier mes critères
            </button>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {portfolios.map((p) => (
              <div
                key={p.id}
                className={`rounded-3xl p-6 flex flex-col border-2 transition-all bg-white dark:bg-slate-900 ${
                  p.id === 'balanced'
                    ? 'border-emerald-500 shadow-xl ring-4 ring-emerald-500/10'
                    : 'border-slate-200 dark:border-slate-800 shadow-sm'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                    {p.badge}
                  </span>
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    1er revenu ~{p.firstRevenueMonths} mois
                  </span>
                </div>

                <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">{p.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-5">{p.tagline}</p>

                <div className="space-y-2 mb-5">
                  {p.compartments.map((lot, i) => {
                    const crop = allCrops.find((c) => c.id === lot.cropId);
                    return (
                      <div
                        key={lot.id}
                        className="flex items-center justify-between gap-2 text-xs bg-slate-50 dark:bg-slate-800/70 px-3 py-2 rounded-xl"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${LOT_COLORS[i % LOT_COLORS.length]}`} />
                          <span className="font-bold text-slate-800 dark:text-slate-100 truncate">
                            {crop?.name || lot.cropId}
                            {lot.intercropId && ' + intercalaire'}
                            {lot.successionCropId && ' + 2e cycle'}
                          </span>
                        </div>
                        <span className="font-black text-slate-500 shrink-0">
                          {lot.kind === 'pisciculture'
                            ? `${lot.volumeM3} m³`
                            : lot.kind === 'livestock'
                              ? `${lot.headCount} sujets`
                              : `${lot.areaHa} ha`}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-2.5 mb-5 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                    <p className="text-slate-400 font-bold uppercase text-[10px]">Invest. net</p>
                    <p className="font-black text-slate-900 dark:text-white mt-0.5">{fmtMoney(p.estimatedCapexFcfa)}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50">
                    <p className="text-emerald-700 dark:text-emerald-400 font-bold uppercase text-[10px]">Marge / an</p>
                    <p className="font-black text-emerald-700 dark:text-emerald-300 mt-0.5">
                      {fmtMoney(p.estimatedAnnualProfitFcfa)}
                    </p>
                  </div>
                </div>

                <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 mb-6 flex-1">
                  {p.marketReasons.map((r, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <TrendingUp className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => handleSelectPortfolio(p)}
                  className="btn-primary !py-3 w-full text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2"
                >
                  Choisir &amp; ajuster les lots <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ÉTAPE 2 : STUDIO D'ARCHITECTURE PARCELLAIRE + COPILOTE ADAPTATIF */}
      {phase === 'editor' && (
        <div className="space-y-6">
          {/* Bandeau Profil actif + Paramètres globaux + Plan 2D */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{architecture.archetypeMeta.icon}</span>
                <div>
                  <p className="text-[11px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    Profil identifié : {architecture.archetypeMeta.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Le copilote ci-dessous n’affiche que les leviers pertinents pour vos lots et votre profil.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Changer d'archétype de projet"
                  value={selectedArchetype}
                  onChange={(e) => handleChooseArchetype(e.target.value as FarmProjectArchetype)}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-black text-slate-800 dark:text-slate-200"
                >
                  {FARM_ARCHETYPES.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.icon} {a.shortTitle}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setPhase('orientation')}
                  className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200"
                >
                  Tous les profils
                </button>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
              <div>
                <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">Pays</label>
                <select
                  value={answers.country}
                  onChange={(e) => setAnswers((a) => ({ ...a, country: e.target.value }))}
                  className="input-field !py-2 text-sm"
                >
                  {africanCountries.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">Surface (ha)</label>
                <input
                  type="number"
                  step="0.25"
                  min="0.25"
                  value={answers.totalAreaHa}
                  onChange={(e) =>
                    setAnswers((a) => ({
                      ...a,
                      totalAreaHa: Math.max(0.25, parseFloat(e.target.value) || 0.25),
                    }))
                  }
                  className="input-field !py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">Source d’eau</label>
                <select
                  value={answers.waterSource}
                  onChange={(e) =>
                    setAnswers((a) => ({ ...a, waterSource: e.target.value as WaterAccessType }))
                  }
                  className="input-field !py-2 text-sm"
                >
                  <option value="borehole">Forage / Irrigué</option>
                  <option value="river">Rivière / Bas-fond</option>
                  <option value="well">Puits</option>
                  <option value="rain">Pluvial</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">Sol</label>
                <select
                  value={soilTexture}
                  onChange={(e) => setSoilTexture(e.target.value as SoilType)}
                  className="input-field !py-2 text-sm"
                >
                  <option value="limoneux">Limoneux</option>
                  <option value="franco-sableux">Franco-sableux</option>
                  <option value="sableux">Sableux</option>
                  <option value="latéritique">Latéritique</option>
                  <option value="argileux">Argileux</option>
                </select>
              </div>
              <div className="flex flex-col justify-end">
                <div
                  className={`px-3 py-2 rounded-xl text-xs font-black flex items-center justify-between ${
                    Math.abs(areaDiff) <= 0.15
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : areaDiff < 0
                        ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                        : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                  }`}
                >
                  <span>{allocatedArea} + {architecture.infrastructureReserveHa} ha</span>
                  <span>
                    {Math.abs(areaDiff) <= 0.15
                      ? 'OK ✓'
                      : areaDiff > 0
                        ? `−${areaDiff} ha`
                        : `+${Math.abs(areaDiff)} ha`}
                  </span>
                </div>
              </div>
            </div>

            {/* Plan de Parcellage Visuel 2D (Lots productifs + Zone technique) */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                  Plan visuel de l’exploitation ({compartments.length} lots productifs · {allocatedArea} ha +{' '}
                  {architecture.infrastructureReserveHa} ha d’infrastructures techniques)
                </p>
              </div>
              <div className="grid grid-cols-12 gap-2 p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800">
                {compartments.map((lot, idx) => {
                  const denom = Math.max(answers.totalAreaHa, areaWithInfra, 0.1);
                  const cols = Math.max(2, Math.min(10, Math.round((lot.areaHa / denom) * 12)));
                  const cropObj = allCrops.find((c) => c.id === lot.cropId);
                  const interObj = lot.intercropId ? allCrops.find((c) => c.id === lot.intercropId) : null;
                  const rotObj = lot.successionCropId ? allCrops.find((c) => c.id === lot.successionCropId) : null;
                  return (
                    <div
                      key={lot.id}
                      style={{ gridColumn: `span ${cols} / span ${cols}` }}
                      className={`${LOT_COLORS[idx % LOT_COLORS.length]} text-white rounded-xl p-3 flex flex-col justify-between min-h-[78px] shadow-sm`}
                    >
                      <div className="flex items-start justify-between gap-1">
                        <span className="text-xs font-black leading-tight line-clamp-1">
                          {cropObj?.name || lot.cropId}
                        </span>
                        <span className="text-[10px] font-black bg-black/20 px-1.5 py-0.5 rounded-md shrink-0">
                          {lot.kind === 'pisciculture'
                            ? `${lot.volumeM3} m³`
                            : lot.kind === 'livestock'
                              ? `${lot.headCount} suj.`
                              : `${lot.areaHa} ha`}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {interObj && (
                          <span className="text-[10px] font-bold bg-white/20 px-1.5 py-0.5 rounded-md">
                            +{interObj.name}
                          </span>
                        )}
                        {rotObj && (
                          <span className="text-[10px] font-bold bg-black/20 px-1.5 py-0.5 rounded-md">
                            ↻ {rotObj.name}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
                {/* Zone Technique / Infrastructures partagées */}
                <div className="col-span-12 sm:col-span-3 bg-slate-800 dark:bg-slate-800 text-slate-100 rounded-xl p-3 flex flex-col justify-between min-h-[78px] border border-dashed border-slate-500">
                  <div className="flex items-start justify-between gap-1">
                    <span className="text-[11px] font-black uppercase tracking-wider">Zone Technique</span>
                    <span className="text-[10px] font-black bg-white/15 px-1.5 py-0.5 rounded-md">
                      {architecture.infrastructureReserveHa} ha
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-300 leading-snug mt-1">
                    Voirie, point d’eau, brise-vent &amp; stockage
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 3 JAUGES D'INGÉNIERIE TRANSVERSALES (Toujours utiles quel que soit le projet) */}
          <div className="grid md:grid-cols-3 gap-4">
            {/* 1. Bilan Hydrique */}
            <div
              className={`p-4 rounded-2xl border space-y-1.5 ${
                architecture.waterBalance.status === 'critical'
                  ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800'
                  : architecture.waterBalance.status === 'tight'
                    ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800'
                    : 'bg-sky-50/70 dark:bg-sky-950/25 border-sky-200 dark:border-sky-800/60'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-black uppercase tracking-wider">
                <span className="flex items-center gap-1.5 text-slate-800 dark:text-white">
                  <Droplets className="h-4 w-4 text-sky-600" /> Bilan Hydrique Pointe
                </span>
                <span className="text-sky-700 dark:text-sky-300">
                  {architecture.waterBalance.peakDailyM3} m³/j
                </span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                {architecture.waterBalance.message}
              </p>
            </div>

            {/* 2. Équilibre Trésorerie */}
            <div
              className={`p-4 rounded-2xl border space-y-1.5 ${
                architecture.cashflowBalance.hasCashflowGapRisk
                  ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800'
                  : 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800/60'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-black uppercase tracking-wider">
                <span className="flex items-center gap-1.5 text-slate-800 dark:text-white">
                  <Wallet className="h-4 w-4 text-emerald-600" /> Trésorerie CT / MT / LT
                </span>
                <span className="text-emerald-700 dark:text-emerald-300">
                  {architecture.cashflowBalance.shortTermPercent}% / {architecture.cashflowBalance.mediumTermPercent}% / {architecture.cashflowBalance.longTermPercent}%
                </span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                {architecture.cashflowBalance.message}
              </p>
            </div>

            {/* 3. Pics Main-d'œuvre */}
            <div
              className={`p-4 rounded-2xl border space-y-1.5 ${
                architecture.laborPeaks.hasCongestion
                  ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800'
                  : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-black uppercase tracking-wider">
                <span className="flex items-center gap-1.5 text-slate-800 dark:text-white">
                  <Users className="h-4 w-4 text-indigo-500" /> Charge Main-d’œuvre
                </span>
                <span className="text-slate-600 dark:text-slate-300">
                  {architecture.laborPeaks.hasCongestion ? 'Pic détecté' : 'Étalée ✓'}
                </span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                {architecture.laborPeaks.message}
              </p>
            </div>
          </div>

          {/* COPILOTE ADAPTATIF : n'affiche QUE les modules pertinents au profil et aux lots */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
                  Copilote Agronomique Adaptatif
                </p>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  Recommandations ciblées pour votre profil « {architecture.archetypeMeta.shortTitle} »
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-black">
                <span className="px-3 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300">
                  Synergie : {architecture.agroecology.agroecologyScore}/100
                </span>
                {architecture.agroecology.estimatedNitrogenKgHa > 0 && (
                  <span className="px-3 py-1 rounded-xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-300">
                    Azote fixé : +{architecture.agroecology.estimatedNitrogenKgHa} kg N/ha
                  </span>
                )}
              </div>
            </div>

            {/* 1. Alertes Plantes Concurrentes (prioritaire si conflit) */}
            {architecture.agroecology.activeConflicts.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-black uppercase tracking-wider text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
                  <XCircle className="h-4 w-4" /> Conflits de voisinage détectés ({architecture.agroecology.activeConflicts.length})
                </p>
                <div className="grid md:grid-cols-2 gap-3">
                  {architecture.agroecology.activeConflicts.map((conf, i) => (
                    <div
                      key={i}
                      className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/70 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-black text-rose-900 dark:text-rose-200">
                          {conf.cropAName} × {conf.cropBName}
                        </span>
                        <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${conf.severity === 'high' ? 'bg-rose-600 text-white' : 'bg-amber-200 text-amber-950'}`}>
                          {conf.severity === 'high' ? 'Conflit fort' : 'Concurrence'}
                        </span>
                      </div>
                      <p className="text-slate-700 dark:text-slate-300">{conf.reason}</p>
                      <p className="text-rose-800 dark:text-rose-300 font-semibold">→ Parade : {conf.mitigation}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 2. Module Économie Circulaire (Uniquement si élevage/pisciculture ou Ferme Intégrée) */}
            {architecture.modules.showCircularEconomyModule && (
              <div className="p-4 rounded-2xl bg-cyan-50/70 dark:bg-cyan-950/25 border border-cyan-200 dark:border-cyan-800/60 space-y-2">
                <p className="text-xs font-black uppercase tracking-wider text-cyan-900 dark:text-cyan-300">
                  🐟🐓 Boucles d’Économie Circulaire actives
                </p>
                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
                  {architecture.circularLoops.map((loop, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-cyan-600 shrink-0 mt-0.5" />
                      <span>{loop}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* 3. Module Radar Plantes Compagnes (si ≥ 2 cultures végétales) */}
            {architecture.modules.showCompanionRadar && (
              <div className="grid lg:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-900/50 space-y-2">
                  <p className="text-xs font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4" /> Plantes Compagnes actives ({architecture.agroecology.activeSynergies.length})
                  </p>
                  {architecture.agroecology.activeSynergies.length === 0 ? (
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Ajoutez une plante compagne ou une rotation légumineuse pour renforcer la résilience sanitaire de vos lots.
                    </p>
                  ) : (
                    <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
                      {architecture.agroecology.activeSynergies.slice(0, 4).map((syn, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-emerald-600 dark:text-emerald-400 font-black">✓</span>
                          <span>
                            <strong>{syn.cropAName} + {syn.cropBName} :</strong> {syn.reason}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                  <p className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    💡 Compagnes complémentaires à envisager
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {architecture.agroecology.suggestedCompanionsToAdd.map((cand) => (
                      <button
                        key={cand.cropId}
                        type="button"
                        onClick={() => addSpecificCropLot(cand.cropId, 'Compagne')}
                        title={cand.primaryReason}
                        className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Plus className="h-3.5 w-3.5 text-emerald-600" />
                        <span>{cand.cropName}</span>
                        <span className="text-[10px] text-emerald-700 dark:text-emerald-400">
                          (aide {cand.helpsCrops[0]})
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 4. Module Export & Chaîne du Froid (Uniquement si Export / Forte valeur) */}
            {architecture.modules.showExportColdChainModule && (
              <div className="p-4 rounded-2xl bg-purple-50/70 dark:bg-purple-950/25 border border-purple-200 dark:border-purple-800/60 space-y-2">
                <p className="text-xs font-black uppercase tracking-wider text-purple-900 dark:text-purple-300">
                  🚢 Structuration Export, Échelonnement &amp; Froid
                </p>
                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
                  {architecture.exportTips.map((tip, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-purple-600 shrink-0 mt-0.5" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* 5. Module Dynamique des 3 Sœurs (AFFICHÉ UNIQUEMENT si profil Vivrier ou guilde déjà présente !) */}
            {architecture.modules.showThreeSistersModule && (
              <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/60 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-black uppercase tracking-wider text-amber-950 dark:text-amber-200">
                    🌽🫘🎃 Synergie 3 Sœurs (adaptée à votre profil Vivrier) :{' '}
                    {architecture.agroecology.threeSisters.scoreOutOf3} / 3 strates
                  </p>
                  {architecture.agroecology.threeSisters.isComplete ? (
                    <span className="px-3 py-0.5 rounded-full bg-emerald-600 text-white text-[11px] font-black">
                      ✓ Guilde complète
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleApplyThreeSisters}
                      className="text-xs font-black text-amber-900 dark:text-amber-300 underline"
                    >
                      Compléter le trio 3 Sœurs
                    </button>
                  )}
                </div>

                <div className="grid sm:grid-cols-3 gap-2.5 text-xs">
                  {(['tutor', 'climber_nitrogen', 'ground_cover'] as const).map((roleKey) => {
                    const meta = THREE_SISTERS_ROLE_META[roleKey];
                    const matched = architecture.agroecology.threeSisters.matchedByRole[roleKey];
                    const missingRec = architecture.agroecology.threeSisters.recommendedAdditions.find(
                      (r) => r.role === roleKey
                    );
                    return (
                      <div
                        key={roleKey}
                        className={`p-3 rounded-xl border ${
                          matched.length > 0
                            ? 'bg-white dark:bg-slate-900 border-emerald-400 dark:border-emerald-700'
                            : 'bg-white/60 dark:bg-slate-900/50 border-dashed border-amber-300 dark:border-amber-700'
                        }`}
                      >
                        <p className="font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span>{meta.icon}</span>
                          <span>{meta.label.split('—')[1]?.trim() || meta.label}</span>
                        </p>
                        {matched.length > 0 ? (
                          <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 mt-1">
                            ✓ {matched.map((m) => m.cropName).join(', ')}
                          </p>
                        ) : (
                          missingRec?.suggestedCrops[0] && (
                            <button
                              type="button"
                              onClick={() =>
                                addSpecificCropLot(
                                  missingRec.suggestedCrops[0].cropId,
                                  meta.label.split('—')[0].trim()
                                )
                              }
                              className="mt-1.5 text-[11px] font-black text-amber-800 dark:text-amber-300 hover:underline inline-flex items-center gap-1"
                            >
                              <Plus className="h-3 w-3" /> Ajouter {missingRec.suggestedCrops[0].cropName}
                            </button>
                          )
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Infrastructures recommandées sur la Zone Technique */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="font-black uppercase text-slate-600 dark:text-slate-300">
                Infrastructures ({architecture.infrastructureReserveHa} ha) :
              </span>
              {architecture.infrastructureItems.map((inf, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold"
                >
                  {inf}
                </span>
              ))}
            </div>
          </div>

          {/* Liste des lots */}
          <div className="space-y-4">
            {compartments.map((lot, idx) => {
              const intercropOptions = getSuggestedIntercrops(lot.cropId, soilTexture);
              const rotationOptions = getSuggestedRotations(lot.cropId);
              const treePlan = lot.kind === 'crop' ? getTreeLegumeIntercropPlan(lot.cropId, soilTexture) : null;
              const selectedLegumeDetail = treePlan?.legumeOptions.find((l) => l.cropId === lot.intercropId);
              return (
                <div
                  key={lot.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 flex-1 min-w-[200px]">
                      <span className={`w-3.5 h-3.5 rounded-full shrink-0 ${LOT_COLORS[idx % LOT_COLORS.length]}`} />
                      <input
                        type="text"
                        value={lot.label}
                        onChange={(e) => updateLot(lot.id, { label: e.target.value })}
                        className="font-black text-slate-900 dark:text-white bg-transparent border-b border-transparent focus:border-emerald-500 outline-none flex-1 text-sm"
                      />
                    </div>
                    {compartments.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeLot(lot.id)}
                        aria-label="Supprimer ce lot"
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                        Culture / Atelier
                      </label>
                      <select
                        value={lot.cropId}
                        onChange={(e) => updateLot(lot.id, { cropId: e.target.value })}
                        className="input-field !py-2 text-xs font-bold"
                      >
                        {allCrops.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} (
                            {c.category === 'livestock'
                              ? 'Élevage'
                              : c.category === 'pisciculture'
                                ? 'Pisciculture'
                                : 'Végétal'}
                            )
                          </option>
                        ))}
                      </select>
                    </div>

                    {lot.kind === 'crop' ? (
                      <div>
                        <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                          Surface (ha)
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          min="0.05"
                          value={lot.areaHa}
                          onChange={(e) =>
                            updateLot(lot.id, { areaHa: Math.max(0.05, parseFloat(e.target.value) || 0.05) })
                          }
                          className="input-field !py-2 text-xs font-bold"
                        />
                      </div>
                    ) : lot.kind === 'pisciculture' ? (
                      <div>
                        <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                          Volume (m³ · {lot.areaHa} ha)
                        </label>
                        <input
                          type="number"
                          step="10"
                          min="10"
                          value={lot.volumeM3 || 60}
                          onChange={(e) => {
                            const vol = Math.max(10, parseInt(e.target.value, 10) || 10);
                            updateLot(lot.id, {
                              volumeM3: vol,
                              areaHa: estimateWorkshopFootprintHa('pisciculture', vol, answers.totalAreaHa),
                            });
                          }}
                          className="input-field !py-2 text-xs font-bold"
                        />
                      </div>
                    ) : (
                      <div>
                        <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                          Effectif (sujets · {lot.areaHa} ha)
                        </label>
                        <input
                          type="number"
                          step="50"
                          min="10"
                          value={lot.headCount || 300}
                          onChange={(e) => {
                            const cnt = Math.max(10, parseInt(e.target.value, 10) || 10);
                            updateLot(lot.id, {
                              headCount: cnt,
                              areaHa: estimateWorkshopFootprintHa('livestock', cnt, answers.totalAreaHa),
                            });
                          }}
                          className="input-field !py-2 text-xs font-bold"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">Accès à l'eau</label>
                      <select
                        value={lot.waterAccess}
                        onChange={(e) => updateLot(lot.id, { waterAccess: e.target.value as WaterAccessType })}
                        className="input-field !py-2 text-xs font-bold"
                      >
                        <option value="borehole">Forage / Irrigué</option>
                        <option value="river">Cours d'eau / Bas-fond</option>
                        <option value="well">Puits</option>
                        <option value="rain">Pluvial</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                        Mois de démarrage
                      </label>
                      <select
                        value={lot.startMonth}
                        onChange={(e) => updateLot(lot.id, { startMonth: parseInt(e.target.value, 10) })}
                        className="input-field !py-2 text-xs font-bold"
                      >
                        {MONTHS.map((m, i) => (
                          <option key={m} value={i + 1}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Options contextuelles du lot : Intercalaire (uniquement sur pérennes) OU Rotation (uniquement cycles courts) */}
                  {lot.kind === 'crop' && (intercropOptions.length > 0 || rotationOptions.length > 0) && (
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-xs">
                      <div className="flex flex-wrap items-center gap-3">
                        {intercropOptions.length > 0 && (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-emerald-700 dark:text-emerald-400">
                              🌳🌱 Intercalaire sous verger ({treePlan?.intercropWindowYears || 'An 1–4'}) :
                            </span>
                            <select
                              value={lot.intercropId || ''}
                              onChange={(e) => updateLot(lot.id, { intercropId: e.target.value || undefined })}
                              className="px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/30 font-bold text-xs text-slate-900 dark:text-white"
                            >
                              <option value="">Aucune</option>
                              {intercropOptions.map((c) => {
                                const legInfo = treePlan?.legumeOptions.find((l) => l.cropId === c.id);
                                return (
                                  <option key={c.id} value={c.id}>
                                    {c.name}
                                    {legInfo
                                      ? ` (+${legInfo.nitrogenFixationKgHa[0]}–${legInfo.nitrogenFixationKgHa[1]} kg N/ha)`
                                      : ''}
                                  </option>
                                );
                              })}
                            </select>
                          </div>
                        )}

                        {rotationOptions.length > 0 && (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sky-700 dark:text-sky-400 inline-flex items-center gap-1">
                              <RefreshCw className="h-3.5 w-3.5" /> 2e cycle (rotation sanitaire) :
                            </span>
                            <select
                              value={lot.successionCropId || ''}
                              onChange={(e) => updateLot(lot.id, { successionCropId: e.target.value || undefined })}
                              className="px-3 py-1.5 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50/50 dark:bg-sky-950/30 font-bold text-xs text-slate-900 dark:text-white"
                            >
                              <option value="">Aucune</option>
                              {rotationOptions.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>

                      {treePlan && (
                        <div className="p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-900/50 text-[11px] text-slate-700 dark:text-slate-300 space-y-1">
                          <p>
                            <strong className="text-emerald-800 dark:text-emerald-300">
                              {selectedLegumeDetail
                                ? `✓ ${selectedLegumeDetail.cropName} (+${selectedLegumeDetail.nitrogenFixationKgHa[0]}–${selectedLegumeDetail.nitrogenFixationKgHa[1]} kg N/ha)`
                                : `Conseil agroforestier (${treePlan.spacingMeters})`} :
                            </strong>{' '}
                            {selectedLegumeDetail ? selectedLegumeDetail.benefitSummary : treePlan.technicalTip}
                          </p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">
                            Rayon dégagé au tronc : {treePlan.trunkClearanceMeters} m · Économie estimée : −
                            {treePlan.fertilizerSavingsPercent} % d’engrais azotés.
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Boutons d'ajout de lot/atelier */}
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => addLot('crop')}
              className="btn-secondary !py-2.5 !px-4 text-xs inline-flex items-center gap-1.5"
            >
              <Plus className="h-4 w-4" /> Ajouter un lot végétal
            </button>
            <button
              type="button"
              onClick={() => addLot('livestock')}
              className="btn-secondary !py-2.5 !px-4 text-xs inline-flex items-center gap-1.5"
            >
              <Plus className="h-4 w-4" /> Ajouter un atelier élevage
            </button>
            <button
              type="button"
              onClick={() => addLot('pisciculture')}
              className="btn-secondary !py-2.5 !px-4 text-xs inline-flex items-center gap-1.5"
            >
              <Plus className="h-4 w-4" /> Ajouter un atelier pisciculture
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setPhase(portfolios.length > 0 ? 'portfolios' : 'orientation')}
              className="btn-secondary !py-3 !px-5 text-xs inline-flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" /> Retour
            </button>
            <button
              type="button"
              disabled={loading || compartments.length === 0}
              onClick={handleRunAudit}
              className="btn-primary !py-3.5 !px-7 text-xs uppercase tracking-wider inline-flex items-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Calcul consolidé en cours…
                </>
              ) : (
                <>
                  <BarChart3 className="h-4 w-4" /> Lancer l'Audit Consolidé ({compartments.length} lots)
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ÉTAPE 3 : AUDIT CONSOLIDÉ */}
      {phase === 'audit' && audit && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">Investissement Net</p>
              <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                {fmtMoney(audit.consolidatedCapexFcfa)}
              </p>
              {audit.sharedInfrastructureSavingsFcfa > 0 && (
                <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                  −{fmtMoney(audit.sharedInfrastructureSavingsFcfa)} mutualisés
                </p>
              )}
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">Chiffre d'affaires / an</p>
              <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                {fmtMoney(audit.consolidatedAnnualRevenueFcfa)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {audit.compartments.length} lots · {audit.totalAreaHa} ha
              </p>
            </div>

            <div className="bg-emerald-600 text-white p-5 rounded-2xl shadow-lg">
              <p className="text-[11px] font-black uppercase tracking-wider text-emerald-100">Profit Net Estimé / an</p>
              <p className="text-2xl font-black mt-1">{fmtMoney(audit.consolidatedAnnualProfitFcfa)}</p>
              {audit.synergyOpexSavingsFcfa > 0 && (
                <p className="text-xs font-bold text-emerald-100 mt-1">
                  +{fmtMoney(audit.synergyOpexSavingsFcfa)} d'économie synergies
                </p>
              )}
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">ROI Global &amp; Risque</p>
              <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                {audit.consolidatedRoiPercent} %
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Dépendance 1er lot : {audit.maxSingleCropDependencyPercent} %
              </p>
            </div>
          </div>

          {audit.concentrationWarning && (
            <div className="flex items-start gap-3 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-sm text-amber-900 dark:text-amber-200">
              <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
              <p className="font-semibold">{audit.concentrationWarning}</p>
            </div>
          )}

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setActiveTab('global')}
              className={`whitespace-nowrap px-4 py-2 rounded-xl font-bold text-xs uppercase tracking-wider border ${
                activeTab === 'global'
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              Exploitation consolidée
            </button>
            {audit.compartments.map((c) => (
              <button
                key={c.compartment.id}
                type="button"
                onClick={() => setActiveTab(c.compartment.id)}
                className={`whitespace-nowrap px-4 py-2 rounded-xl font-bold text-xs uppercase tracking-wider border ${
                  activeTab === c.compartment.id
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {c.cropName} ({c.revenueSharePercent}%)
              </button>
            ))}
          </div>

          {activeTab === 'global' ? (
            <div className="space-y-6">
              {(audit.sharedInfrastructureItems.length > 0 || audit.synergyNotes.length > 0) && (
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-emerald-500" /> Infrastructures mutualisées
                    </h3>
                    <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                      {audit.sharedInfrastructureItems.map((item, i) => (
                        <li key={i} className="flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" /> {item}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-amber-500" /> Synergies agronomiques &amp; circulaires
                    </h3>
                    {audit.synergyNotes.length > 0 ? (
                      <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                        {audit.synergyNotes.map((note, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <CheckCircle2 className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" /> {note}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-slate-500">
                        Ajoutez une rotation, un intercalaire ou un atelier élevage/pisciculture pour activer les économies d’intrants.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {audit.agroecologyReport && audit.agroecologyReport.activeConflicts.length > 0 && (
                <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 rounded-2xl p-5 space-y-2.5">
                  <h3 className="text-xs font-black uppercase tracking-wider text-rose-800 dark:text-rose-300 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4" /> Plantes concurrentes à séparer ({audit.agroecologyReport.activeConflicts.length})
                  </h3>
                  <div className="space-y-2 text-xs">
                    {audit.agroecologyReport.activeConflicts.map((c, idx) => (
                      <p key={idx} className="text-slate-700 dark:text-slate-200">
                        • <strong>{c.cropAName} × {c.cropBName} :</strong> {c.reason} <em>(Parade : {c.mitigation})</em>
                      </p>
                    ))}
                  </div>
                </div>
              )}

              {audit.distillationOpportunities && audit.distillationOpportunities.length > 0 && (
                <div className="bg-gradient-to-br from-amber-50 to-orange-50/60 dark:from-amber-950/30 dark:to-slate-900 border border-amber-200 dark:border-amber-800/60 rounded-3xl p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-black uppercase tracking-widest text-amber-800 dark:text-amber-300">
                        🥃 Valorisation Haute Valeur Ajoutée · Benchmark Mondial
                      </p>
                      <h3 className="text-lg font-black text-slate-900 dark:text-white">
                        Pistes de Transformation en Eau-de-vie (Alcool) pour vos cultures retenues
                      </h3>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-amber-600 text-white text-xs font-black">
                      {audit.distillationOpportunities.length} filière(s) éligible(s)
                    </span>
                  </div>
                  <div className="grid md:grid-cols-2 gap-3">
                    {audit.distillationOpportunities.map((item) => (
                      <div
                        key={`${item.cropId}-${item.option.id}`}
                        className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-amber-800/50 space-y-1.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-black text-slate-900 dark:text-white">
                            {item.option.icon} {item.cropName} → {item.option.name}
                          </span>
                          <span className="text-[11px] font-black text-amber-700 dark:text-amber-300 shrink-0">
                            ~{fmtMoney(item.option.revenuePerKg)}/kg
                          </span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-300">{item.option.description}</p>
                        {item.option.worldReference && (
                          <p className="text-[11px] font-bold text-amber-900 dark:text-amber-300">
                            🌍 Ailleurs dans le monde : {item.option.worldReference}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] text-amber-900/80 dark:text-amber-200/80 italic">
                    ⚖️ Distillation contrôlée et agrément sanitaire/fiscal requis selon le pays. Alternative sans alcool : vinaigre de fruit ou alcool neutre cosmétique/pharmaceutique.
                  </p>
                </div>
              )}

              {/* Calendrier cultural (Gantt 12 mois) */}
              <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4 overflow-x-auto">
                <h3 className="text-sm font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-emerald-600" /> Calendrier cultural annuel (Gantt)
                </h3>
                <div className="min-w-[640px] space-y-2">
                  <div className="grid grid-cols-[180px_repeat(12,minmax(0,1fr))] gap-1 text-[11px] font-black text-slate-400 text-center">
                    <span className="text-left">Lot / Cycle</span>
                    {MONTHS.map((m) => (
                      <span key={m}>{m}</span>
                    ))}
                  </div>
                  {audit.gantt.map((bar, idx) => (
                    <div
                      key={bar.compartmentId}
                      className="grid grid-cols-[180px_repeat(12,minmax(0,1fr))] gap-1 items-center"
                    >
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate pr-2">
                        {bar.cropName}
                        {bar.isRotation ? ' (2e)' : bar.isIntercrop ? ' (inter.)' : ''}
                      </span>
                      {Array.from({ length: 12 }, (_, mIdx) => {
                        const monthNum = mIdx + 1;
                        const active = Array.from(
                          { length: bar.durationMonths },
                          (_, k) => ((bar.startMonth - 1 + k) % 12) + 1
                        ).includes(monthNum);
                        const isHarvest = bar.harvestMonths.includes(monthNum);
                        return (
                          <div
                            key={mIdx}
                            className={`h-6 rounded-md text-[10px] font-black flex items-center justify-center ${
                              isHarvest
                                ? 'bg-amber-500 text-white'
                                : active
                                  ? `${LOT_COLORS[idx % LOT_COLORS.length]} opacity-80 text-white`
                                  : 'bg-slate-100 dark:bg-slate-800'
                            }`}
                            title={isHarvest ? 'Récolte / Vente' : active ? 'Culture en place' : ''}
                          >
                            {isHarvest ? '★' : ''}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-slate-400">★ = Mois de récolte / encaissement principal</p>
              </div>

              {/* Trésorerie mensuelle */}
              <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4">
                <h3 className="text-sm font-black uppercase tracking-wider text-slate-700 dark:text-slate-200">
                  Flux de trésorerie mensuels estimés (An 1 — {activeCurrency})
                </h3>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={audit.monthlyCashflow}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${Math.round(v / 1000000)}M`} />
                      <Tooltip formatter={(val: number) => fmtMoney(val)} />
                      <Legend />
                      <Bar dataKey="inflows" name="Encaissements" fill="#10b981" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="outflows" name="Décaissements" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          ) : (
            (() => {
              const selected = audit.compartments.find((c) => c.compartment.id === activeTab);
              if (!selected) return null;
              return (
                <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-black uppercase tracking-wider text-emerald-600">
                        {selected.compartment.label}
                      </p>
                      <h3 className="text-2xl font-black text-slate-900 dark:text-white">{selected.cropName}</h3>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-black text-slate-700 dark:text-slate-200">
                      {selected.compartment.areaHa} ha · {selected.revenueSharePercent} % du CA
                    </span>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-4 text-sm">
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800">
                      <p className="text-xs text-slate-400 font-bold uppercase">Investissement lot</p>
                      <p className="text-lg font-black mt-1">{fmtMoney(selected.effectiveCapexFcfa)}</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800">
                      <p className="text-xs text-slate-400 font-bold uppercase">CA annuel</p>
                      <p className="text-lg font-black mt-1">{fmtMoney(selected.effectiveAnnualRevenueFcfa)}</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40">
                      <p className="text-xs text-emerald-700 dark:text-emerald-400 font-bold uppercase">Marge nette lot</p>
                      <p className="text-lg font-black text-emerald-700 dark:text-emerald-300 mt-1">
                        {fmtMoney(selected.effectiveAnnualProfitFcfa)}
                      </p>
                    </div>
                  </div>

                  {selected.signal && (
                    <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1.5 text-sm">
                      <p className="font-black text-slate-800 dark:text-white">
                        Signal marché ({audit.country}) : {selected.signal.marketHeadline}
                      </p>
                      <p className="text-xs text-slate-500">
                        Prix référence : {fmtMoney(selected.signal.livePriceFcfa)}/kg · Sources :{' '}
                        {selected.signal.sources.join(', ')} ({selected.signal.updatedAt})
                      </p>
                    </div>
                  )}
                </div>
              );
            })()
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <button
              type="button"
              onClick={() => setPhase('editor')}
              className="btn-secondary !py-3 !px-5 text-xs inline-flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" /> Ajuster mes compartiments
            </button>

            {user?.id && (
              <div className="flex flex-wrap items-center gap-2">
                {userParcels.length > 0 && (
                  <select
                    aria-label="Choisir la parcelle de destination"
                    value={targetParcelId}
                    onChange={(e) => {
                      setTargetParcelId(e.target.value);
                      setSavedToWorkspace(false);
                    }}
                    className="input-field !w-auto !py-2.5 text-xs font-bold"
                  >
                    {userParcels.map((p) => (
                      <option key={p.id} value={p.id}>
                        Dossier : {p.name}
                      </option>
                    ))}
                  </select>
                )}
                {savedToWorkspace ? (
                  <Link
                    to="/profile"
                    className="btn-primary !py-2.5 !px-4 text-xs inline-flex items-center gap-1.5"
                  >
                    <BookmarkCheck className="h-4 w-4" /> Enregistré · Voir Mon Espace
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={handleSaveAuditToParcel}
                    className="btn-primary !py-2.5 !px-4 text-xs inline-flex items-center gap-1.5"
                  >
                    <BookmarkCheck className="h-4 w-4" /> Enregistrer dans Mon Espace
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setPhase('questionnaire')}
              className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              Relancer une recommandation marché
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default MultiCropWizard;
