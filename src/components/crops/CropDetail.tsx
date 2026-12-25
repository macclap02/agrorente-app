import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { canViewAnalyticalDetails, canViewCropFinancials } from '../../utils/premium';
import { getShowcaseCropMeta, isShowcaseCrop } from '../../data/freeCrops';
import {
  Lock,
  Sprout,
  TrendingUp,
  ShieldAlert,
  Droplets,
  Sun,
  MapPin,
  Gem,
  Calculator,
  Heart,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Stethoscope,
  Utensils,
  Layers,
  Globe2,
  CheckCircle2,
  XCircle,
  Gift,
} from 'lucide-react';
import { formatCurrency } from '../../utils/currencyUtils';
import { useFavorites } from '../../hooks/useFavorites';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { useDirectory } from '../../hooks/useDirectory';
import RecommendedProviders from '../simulator/RecommendedProviders';
import { livestockGuides } from '../../data/livestockGuides';
import { getCropImageUrl } from '../../data/cropImages';
import { resolveAssetUrl } from '../../utils/assetsUrl';
import { getPrice } from '../../data/marketPrices';
import {
  getCropCompanionship,
  getTreeLegumeIntercropPlan,
} from '../../services/agroecologyService';
import { coproductsService } from '../../services/coproductsService';

interface CropDetailProps {
  crop: any;
}

/**
 * Parse un montant FCFA exprimé sous forme libre ("1,200,000 FCFA/ha", "1.5M", "600k", "800 000 - 1 200 000").
 */
export function parseMoneyValue(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (raw && typeof raw === 'object') {
    const obj = raw as { min?: number; max?: number; amount?: unknown };
    if (typeof obj.min === 'number' && typeof obj.max === 'number') return Math.round((obj.min + obj.max) / 2);
    if (typeof obj.min === 'number') return obj.min;
    if (obj.amount !== undefined) return parseMoneyValue(obj.amount);
    return 0;
  }
  if (typeof raw !== 'string') return 0;

  // Normaliser espaces/virgules de milliers : "1,200,000" ou "1 200 000" -> "1200000"
  const normalized = raw.replace(/(\d)[,\s](\d{3})(?!\d)/g, '$1$2').replace(/(\d)[,\s](\d{3})(?!\d)/g, '$1$2');

  // Prendre la partie après ":" si présente ("10 ruches modernes : 600k" -> "600k")
  const segment = normalized.includes(':') ? normalized.split(':').slice(1).join(':') : normalized;

  const matches = [...segment.matchAll(/(\d+(?:[.,]\d+)?)\s*([kKmM])?/g)];
  if (matches.length === 0) return 0;

  const values = matches
    .map((m) => {
      const n = parseFloat(m[1].replace(',', '.'));
      const suffix = (m[2] || '').toLowerCase();
      if (suffix === 'm') return n * 1_000_000;
      if (suffix === 'k') return n * 1_000;
      return n;
    })
    .filter((v) => Number.isFinite(v) && v > 0);

  if (values.length === 0) return 0;
  // Si fourchette "800000 - 1200000", prendre la moyenne
  return values.length >= 2 ? Math.round((values[0] + values[1]) / 2) : Math.round(values[0]);
}

function getInvestmentObject(crop: any) {
  return crop.keyPoints?.investment || crop.investment || {};
}

function formatInitialInvestmentLabel(crop: any): string {
  const inv = getInvestmentObject(crop);
  const initial = inv.initial || crop.keyPoints?.initialInvestment;
  if (!initial) return 'Sur devis';

  if (typeof initial === 'string') {
    return initial.split('/')[0].trim();
  }
  if (typeof initial === 'number') {
    return formatCurrency(initial);
  }
  if (typeof initial === 'object') {
    const min = initial.min;
    const max = initial.max;
    const unit = initial.unit && initial.unit !== 'unit' && initial.unit !== 'FCFA' ? ` / ${initial.unit}` : '';
    if (typeof min === 'number' && typeof max === 'number') {
      return `${(min / 1_000_000).toFixed(min < 1_000_000 ? 1 : 1)}M – ${(max / 1_000_000).toFixed(1)}M FCFA${unit}`;
    }
    if (typeof min === 'number') return `${formatCurrency(min)}${unit}`;
  }
  return 'Sur devis';
}

function formatYieldLabel(crop: any): string {
  const y = crop.keyPoints?.yield;
  if (!y) return '--';
  if (typeof y === 'string') return y;
  if (typeof y === 'object') {
    if (y.saison || y.contreSaison) {
      return [y.saison && `Saison: ${y.saison}`, y.contreSaison && `Contre-saison: ${y.contreSaison}`]
        .filter(Boolean)
        .join(' | ');
    }
    if (typeof y.min === 'number' && typeof y.max === 'number') {
      return `${y.min.toLocaleString('fr-FR')}–${y.max.toLocaleString('fr-FR')} ${y.unit || ''}`.trim();
    }
  }
  return '--';
}

function formatCycleLabel(crop: any): string {
  const kp = crop.keyPoints || {};
  if (kp.cycle) return kp.cycle;
  if (kp.timeline && typeof kp.timeline === 'object') {
    return `${kp.timeline.min}–${kp.timeline.max} ${kp.timeline.unit}`;
  }
  return '--';
}

function parseCostBreakdown(details: string[]) {
  if (!details || details.length === 0) return [];
  return details
    .map((d) => {
      const label = d.split(':')[0].trim();
      const value = parseMoneyValue(d);
      return { name: label || 'Poste', value };
    })
    .filter((item) => item.value > 0);
}

/**
 * Génère une projection indicative cohérente (sans NaN ni erreurs d'unité x1000).
 */
function generateFinancialProjection(crop: any) {
  const inv = getInvestmentObject(crop);
  const initialCost = parseMoneyValue(inv.initial || crop.keyPoints?.initialInvestment) || 1_500_000;
  const recurringRaw = parseMoneyValue(inv.recurring);
  const recurringCost = recurringRaw > 0 ? recurringRaw : Math.round(initialCost * 0.45);

  const isPerennial =
    crop.category === 'perennial' ||
    String(crop.keyPoints?.cycle || '').toLowerCase().includes('pérenne') ||
    String(crop.keyPoints?.timeToFirstHarvest || '').toLowerCase().includes('an');

  // Calcul du revenu annuel réaliste en tenant compte des unités (tonnes -> kg)
  let annualRevenue = 0;
  const kp = crop.keyPoints || {};
  const mp = kp.marketPrice || crop.marketPrice;
  const priceFromCatalog = getPrice(crop.id, 'Bénin');
  const unitPrice = mp ? parseMoneyValue(mp) : priceFromCatalog || 350;

  if (crop.category === 'livestock' || crop.category === 'pisciculture') {
    // Revenu basé sur un scénario prudent lié au CAPEX + marge filière
    const marginFactor = crop.category === 'pisciculture' ? 1.45 : 1.35;
    annualRevenue = Math.round((initialCost * 0.6 + recurringCost) * marginFactor);
  } else {
    let yieldKg = 0;
    const y = kp.yield;
    if (y && typeof y === 'object' && typeof y.min === 'number') {
      const avg = (y.min + (y.max || y.min)) / 2;
      const unitStr = String(y.unit || '').toLowerCase();
      if (unitStr.includes('tonne') || unitStr.includes('t/ha')) {
        yieldKg = avg * 1000;
      } else if (unitStr.includes('ruche')) {
        yieldKg = avg * 10; // Base 10 ruches comme dans le CAPEX
      } else if (unitStr.includes('m²') || unitStr.includes('m2')) {
        yieldKg = avg * 100; // Base 100 m² comme dans le CAPEX
      } else {
        yieldKg = avg;
      }
    } else if (typeof y === 'string') {
      const clean = y.replace(/(\d)[,\s](\d{3})/g, '$1$2');
      const nums = clean.match(/\d+(?:\.\d+)?/g)?.map(Number) || [];
      const avg = nums.length >= 2 ? (nums[0] + nums[1]) / 2 : nums[0] || 0;
      yieldKg = y.toLowerCase().includes('tonne') ? avg * 1000 : avg;
    }

    // Cas particulier spiruline : CAPEX est pour 200 m² (0.02 ha)
    if (crop.id === 'spiruline') {
      yieldKg = yieldKg * 0.02;
    }
    // Cas particulier canne à sucre : prix à la tonne si marketPrice.unit === 'tonne'
    const pricePerKg =
      mp && String(mp.unit || '').toLowerCase().includes('tonne') ? unitPrice / 1000 : unitPrice;

    const harvests = Math.min(Number(kp.harvestsPerYear) || 1, 3);
    annualRevenue = Math.round(yieldKg * pricePerKg * (isPerennial ? 1 : Math.max(1, harvests * 0.85)));
    if (!Number.isFinite(annualRevenue) || annualRevenue <= 0) {
      annualRevenue = Math.round(initialCost * 1.4);
    }
  }

  if (isPerennial) {
    const maint = Math.round(recurringCost * 0.7);
    return [
      { year: 'Année 1', depenses: initialCost, revenus: 0, profit: -initialCost },
      { year: 'Année 2', depenses: maint, revenus: 0, profit: -maint },
      { year: 'Année 3', depenses: maint, revenus: Math.round(annualRevenue * 0.4), profit: Math.round(annualRevenue * 0.4) - maint },
      { year: 'Année 4', depenses: recurringCost, revenus: Math.round(annualRevenue * 0.8), profit: Math.round(annualRevenue * 0.8) - recurringCost },
      { year: 'Année 5', depenses: recurringCost, revenus: annualRevenue, profit: annualRevenue - recurringCost },
    ];
  }

  return [1, 2, 3, 4, 5].map((yr) => {
    const dep = yr === 1 ? initialCost : Math.round(recurringCost * Math.pow(1.03, yr - 1));
    const rev = Math.round(annualRevenue * Math.pow(1.04, yr - 1));
    return { year: `Année ${yr}`, depenses: dep, revenus: rev, profit: rev - dep };
  });
}

const COLORS = ['#10B981', '#3B82F6', '#F59E0B', '#EF4444', '#8B5CF6', '#14B8A6'];

const BlurredSection = ({
  title,
  children,
  isLocked,
  subtitle,
}: {
  title: string;
  children: React.ReactNode;
  isLocked: boolean;
  subtitle?: string;
}) => {
  const navigate = useNavigate();
  return (
    <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm transition-all duration-300">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest">{title}</h3>
        {isLocked && <Lock className="h-4 w-4 text-amber-500" />}
      </div>

      <div className={`transition-all duration-500 ${isLocked ? 'blur-md select-none pointer-events-none opacity-45' : 'opacity-100'}`}>
        {children}
      </div>

      {isLocked && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 bg-white/10 dark:bg-slate-950/30 backdrop-blur-[2px] z-10">
          <div className="bg-slate-900 dark:bg-slate-800 text-white p-5 rounded-2xl shadow-2xl flex flex-col items-center text-center max-w-[260px] border border-white/10">
            <Gem className="h-6 w-6 text-emerald-400 mb-2" />
            <p className="text-xs font-bold leading-snug mb-3">
              {subtitle || 'Analyse financière réservée aux abonnés AgroRente'}
            </p>
            <button
              type="button"
              onClick={() => navigate('/premium')}
              className="bg-emerald-500 hover:bg-emerald-600 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all"
            >
              Débloquer
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const CATEGORY_LABELS: Record<string, string> = {
  conventional: 'Culture Conventionnelle',
  alternative: 'Culture Innovante',
  perennial: 'Culture Pérenne',
  livestock: 'Élevage',
  pisciculture: 'Pisciculture',
};

const CropDetail = ({ crop }: CropDetailProps) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isPremiumSubscriber = canViewAnalyticalDetails(user);
  const isShowcase = isShowcaseCrop(crop?.id);
  const showcaseMeta = useMemo(() => getShowcaseCropMeta(crop?.id), [crop?.id]);
  const hasFinancialAccess = canViewCropFinancials(crop?.id, user);
  const isLivestock = crop?.category === 'livestock';
  const isPisciculture = crop?.category === 'pisciculture';
  const { isFavorite, toggleFavorite } = useFavorites();
  const { organizations, loading: orgsLoading } = useDirectory();

  const investment = useMemo(() => getInvestmentObject(crop || {}), [crop]);
  const financialData = useMemo(() => (crop ? generateFinancialProjection(crop) : []), [crop]);
  const costBreakdown = useMemo(() => parseCostBreakdown(investment.details || []), [investment]);
  const livestockGuide = useMemo(
    () => (crop && isLivestock ? livestockGuides.find((g) => g.id === crop.id) || null : null),
    [crop, isLivestock]
  );
  const companionship = useMemo(
    () => (crop && !isLivestock && !isPisciculture ? getCropCompanionship(crop.id) : null),
    [crop, isLivestock, isPisciculture]
  );
  const treeLegumePlan = useMemo(
    () => (crop && !isLivestock && !isPisciculture ? getTreeLegumeIntercropPlan(crop.id, 'limoneux') : null),
    [crop, isLivestock, isPisciculture]
  );
  const distillationOptions = useMemo(
    () => (crop ? coproductsService.getDistillationOptionsForCrop(crop.id) : []),
    [crop]
  );

  if (!crop) return <div className="p-8 text-center text-slate-400">Filière introuvable</div>;

  const requirements = crop.requirements || {};
  const secondaryList = Array.isArray(crop.secondaryProducts) && crop.secondaryProducts.length > 0
    ? crop.secondaryProducts
    : Array.isArray(crop.coproducts) && crop.coproducts.length > 0
      ? crop.coproducts
      : [];

  const heroImg = resolveAssetUrl(crop.image_url || crop.image || getCropImageUrl(crop.id));

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-32 animate-fadeIn px-2 sm:px-4 lg:px-0">
      {/* Fil d'ariane / Retour */}
      <div>
        <Link
          to="/cultures"
          className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour au catalogue agricole
        </Link>
      </div>

      {/* Hero Section */}
      <section className="relative h-[280px] md:h-[380px] rounded-[2rem] overflow-hidden shadow-2xl bg-slate-900">
        <img
          src={heroImg}
          alt={crop.name}
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = '/leaf.svg';
          }}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/40 to-transparent" />
        <div className="absolute bottom-6 left-6 right-6 md:bottom-8 md:left-8 md:right-8">
          <div className="flex flex-wrap gap-2 mb-3">
            <span className="bg-emerald-600 text-white px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider">
              {CATEGORY_LABELS[crop.category] || crop.category}
            </span>
            {crop.isHighValue && (
              <span className="bg-amber-500 text-white px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider flex items-center gap-1">
                <Gem className="h-3 w-3" /> Forte Valeur
              </span>
            )}
            {isShowcase && (
              <span className="bg-teal-500 text-white px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider flex items-center gap-1">
                <Gift className="h-3 w-3" /> Démo Complète Gratuite
              </span>
            )}
          </div>
          <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight leading-none">{crop.name}</h1>

          <button
            type="button"
            onClick={() => toggleFavorite(crop.id)}
            className={`mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full backdrop-blur-md transition-all font-bold text-sm ${
              isFavorite(crop.id)
                ? 'bg-white text-red-500'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            <Heart className={`h-4 w-4 ${isFavorite(crop.id) ? 'fill-current' : ''}`} />
            {isFavorite(crop.id) ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          </button>
        </div>
      </section>

      {/* Specific Warning Badge if present */}
      {crop.warningBadge && (
        <div className="bg-red-50 dark:bg-red-950/30 border-l-4 border-red-500 p-4 rounded-r-xl flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400 mt-0.5 shrink-0" />
          <p className="text-sm font-bold text-red-800 dark:text-red-200">{crop.warningBadge}</p>
        </div>
      )}

      {/* General Advisory */}
      <div className="bg-amber-50 dark:bg-amber-950/25 border-l-4 border-amber-500 p-4 rounded-r-xl flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
        <div>
          <p className="text-xs font-bold text-amber-900 dark:text-amber-300 uppercase tracking-wide mb-1">
            Ordres de grandeur régionaux
          </p>
          <p className="text-sm text-amber-800 dark:text-amber-200/90 leading-relaxed">
            Les coûts, rendements et prix affichés sont des moyennes régionales indicatives. Lancez le simulateur pour adapter ces paramètres à votre pays, votre surface et votre modèle d'exploitation.
          </p>
        </div>
      </div>

      {/* Main Content + Sidebar */}
      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          {/* Aperçu (100% Gratuit) */}
          <section className="premium-card p-6 md:p-8 dark:bg-slate-900 dark:border-slate-800 space-y-3">
            <h2 className="text-base font-black text-slate-900 dark:text-white uppercase tracking-widest flex items-center gap-2">
              <Sprout className="h-5 w-5 text-emerald-600" /> Présentation de la filière
            </h2>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
              {crop.detailedDescription || crop.summary || crop.description}
            </p>
          </section>

          {/* Exigences Agro-écologiques (100% Gratuit) */}
          <BlurredSection
            title={isLivestock ? "Exigences d'Élevage" : isPisciculture ? 'Paramètres Aquacoles' : 'Exigences Agro-écologiques'}
            isLocked={false}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-start gap-3 p-4 bg-slate-50 dark:bg-slate-800/70 rounded-2xl">
                <MapPin className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-black text-slate-400 uppercase tracking-widest">
                    {isLivestock ? 'Infrastructure' : isPisciculture ? 'Bacs / Bassins' : 'Sol'}
                  </p>
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-200">{requirements.soil || 'Non spécifié'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-4 bg-slate-50 dark:bg-slate-800/70 rounded-2xl">
                <Sun className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-black text-slate-400 uppercase tracking-widest">
                    {isLivestock ? 'Environnement' : 'Climat'}
                  </p>
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-200">{requirements.climate || 'Non spécifié'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-4 bg-slate-50 dark:bg-slate-800/70 rounded-2xl sm:col-span-2">
                <Droplets className="h-5 w-5 text-blue-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Eau</p>
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-200">{requirements.water || 'Non spécifié'}</p>
                </div>
              </div>
            </div>
          </BlurredSection>

          {/* Agroécologie : Intercalaires Arbres+Légumineuses, Compagnes/Concurrentes & 3 Sœurs */}
          {companionship && (
            <BlurredSection title="Agroécologie : Associations, Compagnes & 3 Sœurs" isLocked={false}>
              <div className="space-y-6">
                {/* Badge famille + Rôle 3 Sœurs */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                    Famille : {companionship.botanicalFamily}
                  </span>
                  {companionship.isLegume && (
                    <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300">
                      🌱 Légumineuse fixatrice d’azote (N₂)
                    </span>
                  )}
                  {companionship.threeSistersRoles.map((role) => (
                    <span
                      key={role.role}
                      className="px-3 py-1 rounded-full text-xs font-black bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200"
                    >
                      {role.roleIcon} Dynamique 3 Sœurs : {role.roleLabel}
                    </span>
                  ))}
                </div>

                {/* Encadré Dynamique 3 Sœurs */}
                {companionship.threeSistersRoles.length > 0 && (
                  <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/50 space-y-2">
                    <p className="text-xs font-black uppercase tracking-wider text-amber-900 dark:text-amber-300">
                      🌽🫘🎃 Intégration dans la guilde des 3 Sœurs (Tuteur · Grimpante Azote · Couvre-sol Courge)
                    </p>
                    {companionship.threeSistersRoles.map((r) => (
                      <div key={r.role} className="text-xs text-slate-700 dark:text-slate-200 space-y-1">
                        <p>
                          <strong>{r.roleIcon} {r.stratum} :</strong> {r.mechanism}
                        </p>
                        {r.note && <p className="text-amber-800 dark:text-amber-300 italic">Note : {r.note}</p>}
                      </div>
                    ))}
                  </div>
                )}

                {/* Plan Intercalaire Arbres + Légumineuses */}
                {treeLegumePlan && (
                  <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800/50 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-black uppercase tracking-wider text-emerald-900 dark:text-emerald-300">
                        🌳 Intercaler avec des Légumineuses pour enrichir le sol
                      </p>
                      <span className="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-emerald-600 text-white">
                        −{treeLegumePlan.fertilizerSavingsPercent} % engrais azotés
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                      Espacement {treeLegumePlan.spacingMeters} · <strong>{treeLegumePlan.usableInterrowPercent} % d’interligne libre</strong> ({treeLegumePlan.intercropWindowYears}) · Rayon dégagé au tronc : {treeLegumePlan.trunkClearanceMeters} m.
                    </p>
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      {treeLegumePlan.legumeOptions.slice(0, 4).map((leg) => (
                        <Link
                          key={leg.cropId}
                          to={`/cultures/${leg.cropId}`}
                          className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200/80 dark:border-emerald-800/60 hover:border-emerald-500 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-black text-slate-900 dark:text-white">{leg.cropName}</span>
                            <span className="text-[10px] font-black text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 rounded-full">
                              +{leg.nitrogenFixationKgHa[0]}–{leg.nitrogenFixationKgHa[1]} kg N/ha
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">{leg.benefitSummary}</p>
                        </Link>
                      ))}
                    </div>
                    <p className="text-[11px] text-emerald-900 dark:text-emerald-200 italic">
                      💡 {treeLegumePlan.technicalTip}
                    </p>
                  </div>
                )}

                {/* Plantes Compagnes vs Concurrentes */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4" /> Plantes Compagnes ({companionship.companions.length})
                    </h4>
                    <div className="space-y-2">
                      {companionship.companions.map((comp) => (
                        <div
                          key={comp.cropId}
                          className="p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40"
                        >
                          {comp.isExternalReference ? (
                            <p className="text-xs font-black text-slate-900 dark:text-white">{comp.cropName}</p>
                          ) : (
                            <Link
                              to={`/cultures/${comp.cropId}`}
                              className="text-xs font-black text-emerald-800 dark:text-emerald-300 hover:underline"
                            >
                              {comp.cropName} →
                            </Link>
                          )}
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">{comp.reason}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <h4 className="text-xs font-black uppercase tracking-wider text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
                      <XCircle className="h-4 w-4" /> Plantes Concurrentes / À éloigner ({companionship.competitors.length})
                    </h4>
                    {companionship.competitors.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                        Peu de concurrence directe documentée ; maintenir une rotation botanique variée.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {companionship.competitors.map((conf) => (
                          <div
                            key={conf.cropId}
                            className="p-3 rounded-xl bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200/70 dark:border-rose-900/40"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-black text-rose-900 dark:text-rose-200">{conf.cropName}</span>
                              <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${conf.severity === 'high' ? 'bg-rose-600 text-white' : 'bg-amber-200 text-amber-900'}`}>
                                {conf.severity === 'high' ? 'Conflit fort' : 'Concurrence'}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-700 dark:text-slate-300 mt-0.5 leading-snug">{conf.reason}</p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                              <strong>Parade :</strong> {conf.mitigation}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </BlurredSection>
          )}

          {/* Valorisation Distillation / Eau-de-vie (Benchmark mondial) */}
          {distillationOptions.length > 0 && (
            <BlurredSection title="Valorisation Haute Valeur : Distillation & Eau-de-vie (Monde)" isLocked={false}>
              <div className="space-y-4">
                {distillationOptions.map((opt) => (
                  <div
                    key={opt.id}
                    className="p-4 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50/60 dark:from-amber-950/30 dark:to-slate-900 border border-amber-200 dark:border-amber-800/60 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                        <span>{opt.icon}</span>
                        <span>{opt.name}</span>
                      </h4>
                      <span className="inline-flex items-center gap-1 text-[11px] font-black px-2.5 py-1 rounded-full bg-amber-600 text-white">
                        <Globe2 className="h-3.5 w-3.5" /> ~{formatCurrency(opt.revenuePerKg)} / kg valorisé
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">{opt.description}</p>
                    {opt.worldReference && (
                      <p className="text-xs font-bold text-amber-900 dark:text-amber-300 bg-white/80 dark:bg-slate-900/70 px-3 py-2 rounded-xl border border-amber-200/70 dark:border-amber-800/40">
                        🌍 Références mondiales : {opt.worldReference}
                      </p>
                    )}
                    {opt.alcoholYieldNote && (
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        <strong>⚗️ Rendement matière :</strong> {opt.alcoholYieldNote}
                      </p>
                    )}
                    {opt.regulatoryNote && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">
                        ⚖️ {opt.regulatoryNote}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </BlurredSection>
          )}

          {/* Ravageurs & Prophylaxie (100% Gratuit pour crédibilité agronomique) */}
          {Array.isArray(crop.pests) && crop.pests.length > 0 && (
            <BlurredSection
              title={isLivestock || isPisciculture ? 'Santé, Maladies & Prévention' : 'Ravageurs & Protection'}
              isLocked={false}
            >
              <div className="space-y-4">
                {crop.pests.map((pest: any, i: number) => (
                  <div
                    key={i}
                    className="p-4 bg-red-50/60 dark:bg-red-950/25 rounded-2xl border border-red-100 dark:border-red-900/40"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <ShieldAlert className="h-4 w-4 text-red-500 shrink-0" />
                      <h4 className="text-xs font-black text-red-900 dark:text-red-300 uppercase">{pest.name}</h4>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {pest.solutions?.map((sol: string, j: number) => (
                        <span
                          key={j}
                          className="bg-white dark:bg-slate-800 px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200/70 dark:border-slate-700"
                        >
                          {sol}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </BlurredSection>
          )}

          {/* Guide Technique Élevage issu de livestockGuides.ts (enfin exploité !) */}
          {livestockGuide && (
            <BlurredSection title="Guide Opérationnel d'Élevage (Alimentation & Prophylaxie)" isLocked={false}>
              <div className="space-y-6">
                {livestockGuide.feeding?.length > 0 && (
                  <div>
                    <h4 className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                      <Utensils className="h-4 w-4 text-emerald-600" /> Programme Alimentaire
                    </h4>
                    <div className="grid sm:grid-cols-2 gap-3">
                      {livestockGuide.feeding.map((f, idx) => (
                        <div key={idx} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-700">
                          <p className="text-xs font-black text-emerald-700 dark:text-emerald-400">{f.age} — {f.type}</p>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{f.quantity} ({f.frequency})</p>
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-100 mt-1">
                            ~{formatCurrency(f.costPerDay)} / jour / tête
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {livestockGuide.healthCalendar?.length > 0 && (
                  <div>
                    <h4 className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                      <Stethoscope className="h-4 w-4 text-blue-600" /> Calendrier Sanitaire Indicatif
                    </h4>
                    <div className="space-y-2">
                      {livestockGuide.healthCalendar.slice(0, 6).map((h, idx) => (
                        <div
                          key={idx}
                          className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-xs"
                        >
                          <div>
                            <span className="font-black text-blue-700 dark:text-blue-400 mr-2">Semaine {h.week} :</span>
                            <span className="font-bold text-slate-800 dark:text-slate-100">{h.action}</span>
                          </div>
                          <span className="text-slate-500 dark:text-slate-400 font-semibold">{formatCurrency(h.cost)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {livestockGuide.phases?.length > 0 && (
                  <div>
                    <h4 className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-amber-600" /> Étapes Clés du Cycle
                    </h4>
                    <div className="space-y-2">
                      {livestockGuide.phases.map((phase, idx) => (
                        <div key={idx} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-700">
                          <p className="text-xs font-black text-slate-900 dark:text-white">{phase.title}</p>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                            {phase.tasks.slice(0, 3).join(' • ')}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </BlurredSection>
          )}

          {/* Analyse Financière (Débloquée sur les 5 cultures vitrines ou dès le Pass Campagne) */}
          <BlurredSection
            title="Structure des Coûts & Projection 5 Ans"
            isLocked={!hasFinancialAccess}
            subtitle="Débloquez la structure détaillée des coûts et les projections 5 ans sur les 79 filières dès 2 000 FCFA (Pass Campagne)."
          >
            {isShowcase && !isPremiumSubscriber && (
              <div className="mb-6 p-4 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-teal-950/30 border border-emerald-200 dark:border-emerald-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-xl bg-emerald-600 text-white shrink-0">
                    <Gift className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                      Culture Vitrine offerte · {showcaseMeta?.badge || 'Démo Complète'}
                    </p>
                    <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5 leading-relaxed">
                      Analyse CAPEX et projection 5 ans intégralement débloquées en démonstration. Débloquez les 74 autres filières et l’export PDF bancable dès le Pass Campagne.
                    </p>
                  </div>
                </div>
                <Link
                  to="/premium"
                  className="shrink-0 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black uppercase tracking-wider text-center transition-colors"
                >
                  Voir les offres
                </Link>
              </div>
            )}
            <div className="space-y-8 mt-2">
              {costBreakdown.length > 0 && (
                <div>
                  <h4 className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-4">
                    Répartition indicative du CAPEX
                  </h4>
                  <div className="h-64 flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={costBreakdown}
                          cx="50%"
                          cy="50%"
                          innerRadius={55}
                          outerRadius={80}
                          paddingAngle={4}
                          dataKey="value"
                        >
                          {costBreakdown.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value: number) => formatCurrency(value)} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              <div>
                <h4 className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-4">
                  Projection Financière Indicative (5 Ans)
                </h4>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={financialData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorRevenus" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10B981" stopOpacity={0.7} />
                          <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.7} />
                          <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="year" fontSize={11} tick={{ fill: '#94a3b8' }} />
                      <YAxis fontSize={11} tick={{ fill: '#94a3b8' }} tickFormatter={(val) => `${Math.round(val / 1000)}k`} />
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#33415533" />
                      <Tooltip formatter={(value: number) => formatCurrency(value)} />
                      <Area type="monotone" dataKey="revenus" stroke="#10B981" fillOpacity={1} fill="url(#colorRevenus)" name="Revenus" />
                      <Area type="monotone" dataKey="profit" stroke="#3B82F6" fillOpacity={1} fill="url(#colorProfit)" name="Résultat Net" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {investment.details?.length > 0 && (
                <div className="space-y-2 pt-4 border-t border-slate-100 dark:border-slate-800">
                  {investment.details.map((detail: string, i: number) => (
                    <div key={i} className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800/70 rounded-xl">
                      <div className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                      <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">{detail}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </BlurredSection>

          {/* Recommended Providers */}
          <RecommendedProviders
            cropName={crop.name}
            cropCategory={crop.category}
            organizations={organizations}
            loading={orgsLoading}
          />
        </div>

        {/* Sidebar Performance */}
        <div className="space-y-6">
          <div className="premium-card p-6 md:p-8 bg-slate-900 dark:bg-slate-900 text-white border border-slate-800 relative overflow-hidden">
            <div className="absolute -top-12 -right-12 w-32 h-32 bg-emerald-500/15 blur-3xl rounded-full" />
            <div className="relative z-10 space-y-6">
              <div>
                <p className="text-xs font-black uppercase tracking-widest text-slate-400 mb-1.5">Investissement Initial</p>
                <p className="text-2xl font-black leading-tight">{formatInitialInvestmentLabel(crop)}</p>
              </div>

              <div className="pt-5 border-t border-white/10 space-y-3.5 text-sm">
                <div className="flex justify-between items-start gap-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Cycle</p>
                  <p className="font-bold text-emerald-400 text-right">{formatCycleLabel(crop)}</p>
                </div>
                <div className="flex justify-between items-start gap-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Rendement</p>
                  <p className="font-bold text-emerald-400 text-right">{formatYieldLabel(crop)}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate(`/simulator?crop=${encodeURIComponent(crop.id)}`)}
                className="w-full bg-emerald-500 hover:bg-emerald-400 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow-xl shadow-emerald-500/20 active:scale-95 transition-all"
              >
                <Calculator className="h-4 w-4" /> Simuler cette filière
              </button>

              {!isLivestock && !isPisciculture && (
                <button
                  type="button"
                  onClick={() => navigate(`/parcellage?crop=${encodeURIComponent(crop.id)}`)}
                  className="w-full bg-white/10 hover:bg-white/20 border border-white/20 text-white py-3 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 active:scale-95 transition-all"
                >
                  <Layers className="h-4 w-4 text-teal-300" /> Associer en Parcellage
                </button>
              )}
            </div>
          </div>

          <div className="premium-card p-6 border border-emerald-200/70 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/20">
            <h3 className="text-xs font-black text-emerald-900 dark:text-emerald-300 uppercase tracking-widest mb-4">
              Potentiel & Valorisation
            </h3>
            <div className="space-y-4">
              {!isLivestock && !isPisciculture && (
                <div className="flex items-start gap-3">
                  <TrendingUp className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-black text-slate-400 uppercase tracking-widest leading-none mb-1">
                      Rotation culturale
                    </p>
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                      Alterner avec des légumineuses (niébé, soja) pour régénérer l'azote du sol.
                    </p>
                  </div>
                </div>
              )}

              {secondaryList.length > 0 ? (
                <div className="space-y-2.5">
                  <p className="text-xs font-black text-emerald-700 dark:text-emerald-400 uppercase tracking-widest">
                    Co-produits valorisables ({secondaryList.length})
                  </p>
                  {secondaryList.slice(0, 3).map((sp: any, idx: number) => (
                    <div
                      key={idx}
                      className="p-3.5 bg-white dark:bg-slate-900 rounded-2xl shadow-sm space-y-1 border border-emerald-100 dark:border-slate-800"
                    >
                      <p className="text-sm font-bold text-slate-800 dark:text-white">{sp.name}</p>
                      {sp.description && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug">{sp.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Utilisez le simulateur d'Audit Expert pour évaluer la rentabilité nette et les scénarios de marché.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CropDetail;
