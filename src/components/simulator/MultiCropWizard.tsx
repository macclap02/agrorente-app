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

import { useAuth } from '../../context/AuthContext';
import { listUserParcels, saveUserProjection } from '../../services/landWorkspaceService';
import type { LandParcel } from '../../types/workspace';

interface MultiCropWizardProps {
  initialLandId?: string;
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

const fmtFcfa = (v: number) =>
  new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(Math.round(v)) + ' FCFA';

const MultiCropWizard: React.FC<MultiCropWizardProps> = ({ initialLandId, onSwitchToMono }) => {
  const { user } = useAuth();
  const [phase, setPhase] = useState<WizardPhase>('orientation');
  const [loading, setLoading] = useState(false);
  const [userParcels, setUserParcels] = useState<LandParcel[]>([]);
  const [targetParcelId, setTargetParcelId] = useState<string>(initialLandId || '');
  const [savedToWorkspace, setSavedToWorkspace] = useState(false);

  const [answers, setAnswers] = useState<OrientationAnswers>({
    mode: 'multi_recommended',
    country: 'Bénin',
    totalAreaHa: 3,
    budgetFcfa: 3500000,
    waterSource: 'borehole',
    objective: 'stable_income',
    horizon: '6_to_18m',
    outlet: 'urban',
    riskTolerance: 'balanced',
    labor: 'small_team',
    includeLivestockOrFish: true,
    heterogeneousLand: false,
  });

  const [portfolios, setPortfolios] = useState<RecommendedPortfolio[]>([]);
  const [compartments, setCompartments] = useState<ParcelCompartment[]>([
    {
      id: 'lot-1',
      label: 'Lot 1 — Maraîchage contre-saison',
      kind: 'crop',
      areaHa: 0.75,
      cropId: 'tomate-contre-saison',
      waterAccess: 'borehole',
      startMonth: 2,
    },
    {
      id: 'lot-2',
      label: 'Lot 2 — Légumineuse / Rente',
      kind: 'crop',
      areaHa: 1.25,
      cropId: 'soja',
      waterAccess: 'rain',
      startMonth: 5,
    },
    {
      id: 'lot-3',
      label: 'Lot 3 — Culture principale',
      kind: 'crop',
      areaHa: 1,
      cropId: 'mais',
      waterAccess: 'rain',
      startMonth: 4,
    },
  ]);

  const [audit, setAudit] = useState<ConsolidatedAuditResult | null>(null);
  const [activeTab, setActiveTab] = useState<'global' | string>('global');

  useEffect(() => {
    if (!user?.id) return;
    listUserParcels(user.id).then((list) => {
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
    });
  }, [user?.id, initialLandId]);

  const handleSaveAuditToParcel = () => {
    if (!audit || !user?.id) return;
    saveUserProjection({
      id: '',
      userId: user.id,
      parcelId: targetParcelId || undefined,
      title: `Plan multi-cultures (${audit.compartments.length} lots · ${audit.totalAreaHa} ha)`,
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
  const areaDiff = Math.round((answers.totalAreaHa - allocatedArea) * 100) / 100;

  const handleGeneratePortfolios = async () => {
    setLoading(true);
    try {
      const res = await generateMarketPortfolios(answers, 'limoneux');
      setPortfolios(res);
      setPhase('portfolios');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPortfolio = (p: RecommendedPortfolio) => {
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
      {/* Barre de progression du parcours */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center text-emerald-700 dark:text-emerald-400">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
              Audit Multi-Cultures · Ouvert à tous
            </p>
            <h2 className="text-lg font-black text-slate-900 dark:text-white leading-tight">
              {phase === 'orientation' && 'Étape 0 — Comment exploiter votre parcelle ?'}
              {phase === 'questionnaire' && 'Votre profil & besoins de marché'}
              {phase === 'portfolios' && `3 portefeuilles recommandés pour : ${answers.country}`}
              {phase === 'editor' && 'Compartimentage de la parcelle (lots & ateliers)'}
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

      {/* ÉTAPE 0 : ORIENTATION */}
      {phase === 'orientation' && (
        <div className="grid md:grid-cols-3 gap-6">
          <button
            type="button"
            onClick={onSwitchToMono}
            className="group text-left p-7 rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 hover:border-emerald-500 transition-all shadow-sm hover:shadow-xl flex flex-col"
          >
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-5 text-slate-700 dark:text-emerald-400">
              <Sprout className="h-6 w-6" />
            </div>
            <span className="text-[11px] font-black uppercase tracking-widest text-slate-400 mb-1">Parcours A</span>
            <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">Une seule culture</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6 flex-1">
              Vous avez déjà choisi votre filière unique (ex. 2 ha d'ananas ou 100 m³ de silures). Lancez l'audit
              classique directement.
            </p>
            <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Aller en Monoculture <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setAnswers((a) => ({ ...a, mode: 'multi_custom' }));
              setPhase('editor');
            }}
            className="group text-left p-7 rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 hover:border-emerald-500 transition-all shadow-sm hover:shadow-xl flex flex-col"
          >
            <div className="w-12 h-12 rounded-2xl bg-sky-100 dark:bg-sky-900/40 flex items-center justify-center mb-5 text-sky-700 dark:text-sky-400">
              <Layers className="h-6 w-6" />
            </div>
            <span className="text-[11px] font-black uppercase tracking-widest text-sky-600 mb-1">Parcours B</span>
            <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">Je compose mes lots</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6 flex-1">
              Découpez votre terrain en plusieurs lots végétaux et ateliers (élevage, pisciculture) avec mutualisation
              des équipements.
            </p>
            <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-sky-600 dark:text-sky-400">
              Ouvrir l'éditeur de lots <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setAnswers((a) => ({ ...a, mode: 'multi_recommended' }));
              setPhase('questionnaire');
            }}
            className="group text-left p-7 rounded-3xl bg-gradient-to-br from-emerald-900 to-teal-900 text-white border-2 border-emerald-600 shadow-xl hover:shadow-2xl transition-all flex flex-col"
          >
            <div className="flex items-center justify-between mb-5">
              <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center">
                <Compass className="h-6 w-6 text-emerald-300" />
              </div>
              <span className="bg-emerald-500 text-white text-[10px] font-black uppercase px-2.5 py-1 rounded-full tracking-wider">
                Marchés Live
              </span>
            </div>
            <span className="text-[11px] font-black uppercase tracking-widest text-emerald-300 mb-1">Parcours C</span>
            <h3 className="text-xl font-black mb-2">Conseillez-moi selon mon pays</h3>
            <p className="text-sm text-emerald-100/85 leading-relaxed mb-6 flex-1">
              Répondez à 6 questions : notre moteur croise les prix locaux (PAM / HDX), les déficits nationaux et vos
              objectifs pour proposer 3 portefeuilles optimisés.
            </p>
            <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-300">
              Démarrer le questionnaire <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </span>
          </button>
        </div>
      )}

      {/* QUESTIONNAIRE MARCHÉ (PARCOURS C) */}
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
                onChange={(e) => setAnswers((a) => ({ ...a, totalAreaHa: Math.max(0.25, parseFloat(e.target.value) || 0.25) }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-2">
                Budget disponible (FCFA)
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
                <option value="long_term">Patrimoine & verger long terme</option>
                <option value="export">Export & cultures à haute valeur</option>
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
                <option value="offensive">Offensif (contre-saison & niches à forte marge)</option>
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
              <ArrowLeft className="h-4 w-4" /> Retour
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
                  <Sparkles className="h-4 w-4" /> Générer 3 portefeuilles adaptés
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
                : `Référentiel marché régional AgroRente / FAO (${answers.country}) · Mis à jour le ${portfolios[0]?.marketUpdatedAt}`}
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

                {/* Composition des lots */}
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

                {/* Chiffres clés */}
                <div className="grid grid-cols-2 gap-2.5 mb-5 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                    <p className="text-slate-400 font-bold uppercase text-[10px]">Invest. net</p>
                    <p className="font-black text-slate-900 dark:text-white mt-0.5">{fmtFcfa(p.estimatedCapexFcfa)}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50">
                    <p className="text-emerald-700 dark:text-emerald-400 font-bold uppercase text-[10px]">Marge / an</p>
                    <p className="font-black text-emerald-700 dark:text-emerald-300 mt-0.5">
                      {fmtFcfa(p.estimatedAnnualProfitFcfa)}
                    </p>
                  </div>
                </div>

                {/* Raisons marché */}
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
                  Choisir & ajuster les lots <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ÉDITEUR DE COMPARTIMENTS (PARCOURS B & AJUSTEMENT PARCOURS C) */}
      {phase === 'editor' && (
        <div className="space-y-6">
          {/* Paramètres globaux + barre de surface */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-5">
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-black uppercase text-slate-500 mb-1.5">Pays</label>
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
                <label className="block text-xs font-black uppercase text-slate-500 mb-1.5">Surface totale (ha)</label>
                <input
                  type="number"
                  step="0.25"
                  min="0.25"
                  value={answers.totalAreaHa}
                  onChange={(e) =>
                    setAnswers((a) => ({ ...a, totalAreaHa: Math.max(0.25, parseFloat(e.target.value) || 0.25) }))
                  }
                  className="input-field !py-2.5 text-sm"
                />
              </div>
              <div className="flex flex-col justify-end">
                <div
                  className={`px-4 py-2.5 rounded-xl text-xs font-black flex items-center justify-between ${
                    Math.abs(areaDiff) <= 0.05
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : areaDiff < 0
                        ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                        : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                  }`}
                >
                  <span>Alloué : {allocatedArea} ha</span>
                  <span>
                    {Math.abs(areaDiff) <= 0.05
                      ? '100 % ✓'
                      : areaDiff > 0
                        ? `Reste ${areaDiff} ha`
                        : `Dépasse de ${Math.abs(areaDiff)} ha`}
                  </span>
                </div>
              </div>
            </div>

            {/* Barre visuelle des lots */}
            <div className="h-4 w-full rounded-full overflow-hidden bg-slate-100 dark:bg-slate-800 flex">
              {compartments.map((lot, idx) => {
                const denom = Math.max(answers.totalAreaHa, allocatedArea, 0.1);
                const pct = Math.max(3, (lot.areaHa / denom) * 100);
                return (
                  <div
                    key={lot.id}
                    style={{ width: `${pct}%` }}
                    title={`${lot.label} (${lot.areaHa} ha)`}
                    className={`${LOT_COLORS[idx % LOT_COLORS.length]} h-full transition-all border-r border-white/40`}
                  />
                );
              })}
            </div>
          </div>

          {/* Liste des lots */}
          <div className="space-y-4">
            {compartments.map((lot, idx) => {
              const intercropOptions = getSuggestedIntercrops(lot.cropId);
              const rotationOptions = getSuggestedRotations(lot.cropId);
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
                            {c.name} ({c.category === 'livestock' ? 'Élevage' : c.category === 'pisciculture' ? 'Pisciculture' : 'Végétal'})
                          </option>
                        ))}
                      </select>
                    </div>

                    {lot.kind === 'crop' ? (
                      <div>
                        <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">Surface (ha)</label>
                        <input
                          type="number"
                          step="0.1"
                          min="0.05"
                          value={lot.areaHa}
                          onChange={(e) => updateLot(lot.id, { areaHa: Math.max(0.05, parseFloat(e.target.value) || 0.05) })}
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
                      <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">Mois de démarrage</label>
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

                  {/* Options 1 clic : Intercalaire sous pérenne OU Rotation sur cycle court */}
                  {lot.kind === 'crop' && (intercropOptions.length > 0 || rotationOptions.length > 0) && (
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-3 text-xs">
                      {intercropOptions.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-emerald-700 dark:text-emerald-400">
                            🌱 Intercalaire An 1–3 (comble le trou de trésorerie) :
                          </span>
                          <select
                            value={lot.intercropId || ''}
                            onChange={(e) => updateLot(lot.id, { intercropId: e.target.value || undefined })}
                            className="px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/30 font-bold text-xs dark:text-white"
                          >
                            <option value="">Aucune</option>
                            {intercropOptions.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {rotationOptions.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-sky-700 dark:text-sky-400 inline-flex items-center gap-1">
                            <RefreshCw className="h-3.5 w-3.5" /> 2e cycle (rotation anti-ravageurs) :
                          </span>
                          <select
                            value={lot.successionCropId || ''}
                            onChange={(e) => updateLot(lot.id, { successionCropId: e.target.value || undefined })}
                            className="px-3 py-1.5 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50/50 dark:bg-sky-950/30 font-bold text-xs dark:text-white"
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

      {/* RÉSULTAT : AUDIT CONSOLIDÉ */}
      {phase === 'audit' && audit && (
        <div className="space-y-6">
          {/* KPIs consolidés */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">Investissement Net</p>
              <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                {fmtFcfa(audit.consolidatedCapexFcfa)}
              </p>
              {audit.sharedInfrastructureSavingsFcfa > 0 && (
                <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                  −{fmtFcfa(audit.sharedInfrastructureSavingsFcfa)} mutualisés
                </p>
              )}
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">Chiffre d'affaires / an</p>
              <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                {fmtFcfa(audit.consolidatedAnnualRevenueFcfa)}
              </p>
              <p className="text-xs text-slate-500 mt-1">{audit.compartments.length} lots · {audit.totalAreaHa} ha</p>
            </div>

            <div className="bg-emerald-600 text-white p-5 rounded-2xl shadow-lg">
              <p className="text-[11px] font-black uppercase tracking-wider text-emerald-100">Profit Net Estimé / an</p>
              <p className="text-2xl font-black mt-1">{fmtFcfa(audit.consolidatedAnnualProfitFcfa)}</p>
              {audit.synergyOpexSavingsFcfa > 0 && (
                <p className="text-xs font-bold text-emerald-100 mt-1">
                  +{fmtFcfa(audit.synergyOpexSavingsFcfa)} d'économie synergies
                </p>
              )}
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">ROI Global & Risque</p>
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

          {/* Onglets Exploitation vs Lots */}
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
              {/* Mutualisation & Synergies */}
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
                      <Sparkles className="h-4 w-4 text-amber-500" /> Synergies agronomiques & élevage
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
                        Ajoutez un atelier élevage/pisciculture ou une culture intercalaire pour activer les économies
                        d'intrants.
                      </p>
                    )}
                  </div>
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
                        const active = Array.from({ length: bar.durationMonths }, (_, k) => ((bar.startMonth - 1 + k) % 12) + 1).includes(
                          monthNum
                        );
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
                  Flux de trésorerie mensuels estimés (An 1 — FCFA)
                </h3>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={audit.monthlyCashflow}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${Math.round(v / 1000000)}M`} />
                      <Tooltip formatter={(val: number) => fmtFcfa(val)} />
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
                      <p className="text-lg font-black mt-1">{fmtFcfa(selected.effectiveCapexFcfa)}</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800">
                      <p className="text-xs text-slate-400 font-bold uppercase">CA annuel (incl. rotation/intercalaire)</p>
                      <p className="text-lg font-black mt-1">{fmtFcfa(selected.effectiveAnnualRevenueFcfa)}</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40">
                      <p className="text-xs text-emerald-700 dark:text-emerald-400 font-bold uppercase">Marge nette lot</p>
                      <p className="text-lg font-black text-emerald-700 dark:text-emerald-300 mt-1">
                        {fmtFcfa(selected.effectiveAnnualProfitFcfa)}
                      </p>
                    </div>
                  </div>

                  {selected.signal && (
                    <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1.5 text-sm">
                      <p className="font-black text-slate-800 dark:text-white">
                        Signal marché ({audit.country}) : {selected.signal.marketHeadline}
                      </p>
                      <p className="text-xs text-slate-500">
                        Prix référence : {selected.signal.livePriceFcfa} FCFA/kg · Sources :{' '}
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
