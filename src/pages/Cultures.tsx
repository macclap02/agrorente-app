import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Info, ArrowRight, Search, Heart, X, Gift } from 'lucide-react';
import { pb, isPocketBaseConfigured } from '../lib/pocketbase';
import CropDetail from '../components/crops/CropDetail';
import { pathCrop } from '../utils/paths';
import { useFavorites } from '../hooks/useFavorites';
import { crops as localCrops } from '../data/crops';
import { FREE_CROPS, isShowcaseCrop } from '../data/freeCrops';
import { getCropImageUrl } from '../data/cropImages';
import { resolveAssetUrl } from '../utils/assetsUrl';
import { Helmet } from 'react-helmet-async';
import { useCountryPack } from '../context/CountryPackContext';
import { getPriorityCropPolicy, sortCropsByPackPriority } from '../packs';

const categories = [
  { id: 'all', label: 'Toutes les filières', icon: '🌍' },
  { id: 'conventional', label: 'Cultures Conventionnelles', icon: '🌾' },
  { id: 'alternative', label: 'Cultures Innovantes & Pérennes', icon: '🌱' },
  { id: 'livestock', label: 'Élevage', icon: '🐄' },
  { id: 'pisciculture', label: 'Pisciculture', icon: '🐟' },
];

const badges: Record<string, { icon: string; label: string }> = {
  bio_export: { icon: '🌿', label: 'Potentiel Bio / Export' },
  low_water: { icon: '💧', label: 'Sobre en eau' },
  high_profit: { icon: '🔥', label: 'Haute valeur' },
};

function stripAccents(str: string): string {
  return (str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Estime la durée du cycle en jours à partir des différents schémas présents dans crops.ts
 * (ex: "90-120 jours", "4-5 semaines", "18 mois", { min: 6, max: 8, unit: 'semaines' }, "Pérenne").
 */
export function parseCycleDays(crop: any): number {
  if (typeof crop.cycle_days === 'number' && crop.cycle_days > 0) return crop.cycle_days;
  const kp = crop.keyPoints || {};

  // Format élevage : timeline { min, max, unit }
  if (kp.timeline && typeof kp.timeline === 'object') {
    const avg = ((kp.timeline.min || 0) + (kp.timeline.max || kp.timeline.min || 0)) / 2;
    const unit = (kp.timeline.unit || '').toLowerCase();
    if (unit.includes('semaine')) return Math.round(avg * 7);
    if (unit.includes('mois')) return Math.round(avg * 30);
    if (unit.includes('an')) return Math.round(avg * 365);
    if (avg > 0) return Math.round(avg);
  }

  const cycleStr = String(kp.cycle || kp.timeToFirstHarvest || '').toLowerCase();
  if (!cycleStr) return 9999;
  if (cycleStr.includes('continu')) return 60;
  if (cycleStr.includes('pérenne') || cycleStr.includes('plusieurs années')) {
    const ttfh = String(kp.timeToFirstHarvest || '').toLowerCase();
    const mAn = ttfh.match(/(\d+(?:\.\d+)?)\s*(?:-\s*(\d+(?:\.\d+)?))?\s*an/);
    if (mAn) {
      const a = parseFloat(mAn[1]);
      const b = mAn[2] ? parseFloat(mAn[2]) : a;
      return Math.round(((a + b) / 2) * 365);
    }
    return 1095;
  }

  const nums = cycleStr.match(/(\d+(?:[.,]\d+)?)/g)?.map((n) => parseFloat(n.replace(',', '.'))) || [];
  const avg = nums.length >= 2 ? (nums[0] + nums[1]) / 2 : nums[0] || 0;
  if (avg <= 0) return 9999;

  if (cycleStr.includes('jour') || cycleStr.includes('day')) return Math.round(avg);
  if (cycleStr.includes('semaine') || cycleStr.includes('week')) return Math.round(avg * 7);
  if (cycleStr.includes('mois') || cycleStr.includes('month')) return Math.round(avg * 30);
  if (cycleStr.includes('an') || cycleStr.includes('year')) return Math.round(avg * 365);
  return 9999;
}

export function formatCycleLabel(crop: any): string {
  const kp = crop.keyPoints || {};
  if (kp.cycle) return kp.cycle;
  if (kp.timeline && typeof kp.timeline === 'object') {
    return `${kp.timeline.min}-${kp.timeline.max} ${kp.timeline.unit}`;
  }
  if (crop.cycle_days) return `${crop.cycle_days} jours`;
  return '--';
}

const getCropCategory = (crop: any): 'conventional' | 'alternative' | 'livestock' | 'pisciculture' => {
  if (crop.category === 'pisciculture') return 'pisciculture';
  if (crop.category === 'livestock') return 'livestock';
  const name = stripAccents(crop.name || crop.id || '');
  if (
    name.includes('poulet') ||
    name.includes('pintade') ||
    name.includes('canard') ||
    name.includes('dinde') ||
    name.includes('mouton') ||
    name.includes('chevre') ||
    name.includes('boeuf') ||
    name.includes('veau')
  ) {
    return 'livestock';
  }
  if (crop.category === 'alternative' || crop.category === 'perennial') return 'alternative';
  return 'conventional';
};

const getCategoryBadgeLabel = (crop: any): { label: string; style: string } => {
  if (crop.isHighValue) {
    return {
      label: '💎 Forte Valeur',
      style: 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800',
    };
  }
  switch (crop.category) {
    case 'livestock':
      return {
        label: 'Élevage',
        style: 'bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 border border-orange-200 dark:border-orange-800',
      };
    case 'pisciculture':
      return {
        label: 'Pisciculture',
        style: 'bg-cyan-50 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800',
      };
    case 'perennial':
      return {
        label: 'Pérenne',
        style: 'bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800',
      };
    case 'alternative':
      return {
        label: 'Innovante',
        style: 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-100 dark:border-blue-800',
      };
    default:
      return {
        label: 'Conventionnelle',
        style: 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border border-emerald-100 dark:border-emerald-800',
      };
  }
};

const getCropBadges = (crop: any): string[] => {
  const b: string[] = [];
  const cat = getCropCategory(crop);
  const description = (crop.description || crop.summary || '').toLowerCase();
  const req = crop.requirements || {};
  const waterStr = (req.water || '').toString().toLowerCase();

  // Bio / Export : exclure les faux positifs "biocarburant", "bioéthanol", "biodiesel" et la pisciculture
  const cleanDesc = description.replace(/bio(carburant|éthanol|ethanol|diesel|gaz|masse)/g, '');
  if (cat !== 'pisciculture' && cat !== 'livestock' && (cleanDesc.includes('export') || cleanDesc.includes('biologique'))) {
    b.push('bio_export');
  }

  // Sobre en eau : uniquement pour les cultures végétales en mm/an (ne jamais matcher 1 dans "1,800mm", ni L/jour ni mg/L)
  if (cat !== 'pisciculture' && cat !== 'livestock') {
    const normalizedWater = waterStr.replace(/(\d)[,\s](\d{3})/g, '$1$2');
    const mmMatches = [...normalizedWater.matchAll(/(\d{3,4})\s*(?:-\s*(\d{3,4}))?\s*mm/g)];
    const maxMm = mmMatches.reduce((acc, m) => Math.max(acc, parseInt(m[2] || m[1], 10)), 0);
    const droughtTolerant =
      waterStr.includes('sécheresse') ||
      waterStr.includes('faible') ||
      waterStr.includes('peu exigeant');
    if (droughtTolerant || (maxMm > 0 && maxMm <= 750)) {
      b.push('low_water');
    }
  }

  if (crop.isHighValue || description.includes('forte valeur') || description.includes('très rentable')) {
    b.push('high_profit');
  }

  return b;
};

const useCropsList = () => {
  const [data, setData] = useState<any[]>(localCrops);

  useEffect(() => {
    if (!isPocketBaseConfigured) return;

    let cancelled = false;
    async function fetchCrops() {
      try {
        const records = await pb.collection('crops').getFullList({ sort: 'name' });
        // Ne remplacer les données locales que si la collection PocketBase est réellement peuplée et typée
        if (!cancelled && records.length > 0 && records[0].name) {
          const mapped = records.map((r) => ({
            ...r,
            id: r.crop_id || r.id,
          }));
          setData(mapped);
        }
      } catch {
        // Fallback silencieux sur localCrops (sans flash de chargement)
      }
    }
    fetchCrops();
    return () => {
      cancelled = true;
    };
  }, []);

  return { data, loading: false };
};

export const CultureDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const { data: crops } = useCropsList();
  const crop = useMemo(
    () => crops.find((c) => (c.id || '').toLowerCase() === (id || '').toLowerCase()) || null,
    [crops, id]
  );

  if (!crop) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-4">
        <p className="text-lg font-bold text-slate-700 dark:text-slate-200">Spéculation introuvable</p>
        <Link to="/cultures" className="btn-secondary inline-flex items-center gap-2 text-sm">
          Retour au catalogue
        </Link>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>{crop.name} - Fiche Technique | AgroRente Africa</title>
        <meta
          name="description"
          content={crop.summary || crop.description || `Fiche agronomique et financière pour ${crop.name}.`}
        />
      </Helmet>
      <CropDetail crop={crop} />
    </>
  );
};

const Cultures = () => {
  const { data: crops } = useCropsList();
  const { activePack } = useCountryPack();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [onlyPriority, setOnlyPriority] = useState(false);
  const [onlyShowcase, setOnlyShowcase] = useState(false);
  const [q, setQ] = useState('');
  const [tri, setTri] = useState<'priority' | 'alpha' | 'cycle_asc' | 'cycle_desc'>('priority');
  const navigate = useNavigate();
  const { isFavorite, toggleFavorite } = useFavorites();
  const [showSearchFab, setShowSearchFab] = useState(false);
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleScroll = () => setShowSearchFab(window.scrollY > 300);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const filteredCrops = useMemo(() => {
    const needle = stripAccents(q.trim());
    let arr = crops.filter(
      (c) =>
        !needle ||
        stripAccents(c.name || '').includes(needle) ||
        stripAccents(c.id || '').includes(needle) ||
        stripAccents(c.summary || c.description || '').includes(needle)
    );

    if (onlyPriority && activePack) {
      arr = arr.filter((crop) => Boolean(getPriorityCropPolicy(activePack, crop.id)));
    }

    if (onlyShowcase) {
      arr = arr.filter((crop) => isShowcaseCrop(crop.id));
    }

    if (selectedCategory !== 'all') {
      arr = arr.filter((crop) => getCropCategory(crop) === selectedCategory);
    }

    switch (tri) {
      case 'priority':
        return activePack
          ? sortCropsByPackPriority(arr, activePack)
          : [...arr].sort((a, b) => (a.name || a.id || '').localeCompare(b.name || b.id || '', 'fr'));
      case 'cycle_asc':
        return [...arr].sort((a, b) => parseCycleDays(a) - parseCycleDays(b));
      case 'cycle_desc':
        return [...arr].sort((a, b) => parseCycleDays(b) - parseCycleDays(a));
      default:
        return [...arr].sort((a, b) => (a.name || a.id || '').localeCompare(b.name || b.id || '', 'fr'));
    }
  }, [crops, q, tri, selectedCategory, onlyPriority, onlyShowcase, activePack]);

  return (
    <div className="space-y-10 pb-20">
      <Helmet>
        <title>Catalogue Cultures, Élevages & Pisciculture | AgroRente Africa</title>
        <meta
          name="description"
          content="Consultez les fiches techniques et exigences agro-écologiques de 62 cultures, élevages et spéculations piscicoles en Afrique de l'Ouest."
        />
      </Helmet>

      <header className="space-y-3">
        <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">
          Catalogue <span className="text-emerald-600">Agricole</span>
        </h1>
        <p className="text-slate-600 dark:text-slate-400 max-w-2xl text-lg">
          {crops.length} fiches agronomiques, d'élevage et de pisciculture accessibles gratuitement pour préparer vos simulations de rentabilité.
        </p>
      </header>

      {/* Barre de Recherche & Filtres */}
      <div className="premium-card p-6 space-y-5 dark:bg-slate-900 dark:border-slate-800">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <input
              ref={searchInputRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Rechercher une culture ou un élevage"
              className="input-field pl-12 pr-10 dark:bg-slate-800 dark:border-slate-700 dark:text-white text-base"
              placeholder="Rechercher (ex: Maïs, Ananas, Poulet, Tilapia...)"
              autoComplete="off"
              enterKeyHint="search"
            />
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            {q && (
              <button
                type="button"
                onClick={() => {
                  setQ('');
                  searchInputRef.current?.focus();
                }}
                aria-label="Effacer la recherche"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <select
            aria-label="Trier les filières"
            value={tri}
            onChange={(e) => setTri(e.target.value as 'priority' | 'alpha' | 'cycle_asc' | 'cycle_desc')}
            className="input-field md:w-72 font-bold text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200"
          >
            {activePack && (
              <option value="priority">
                Trier par : Priorités {activePack.programShortBadge}
              </option>
            )}
            <option value="alpha">Trier par : Alphabétique (A → Z)</option>
            <option value="cycle_asc">Cycle : Court → Long</option>
            <option value="cycle_desc">Cycle : Long → Court</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setOnlyShowcase((v) => !v)}
            className={`px-4 py-2.5 rounded-xl font-black text-sm transition-all flex items-center gap-2 border ${
              onlyShowcase
                ? 'bg-teal-600 text-white border-teal-600 shadow-lg shadow-teal-200 dark:shadow-none'
                : 'bg-teal-50 dark:bg-teal-950/30 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800 hover:bg-teal-100'
            }`}
          >
            <Gift className="h-4 w-4" />
            <span>{FREE_CROPS.length} Démos Complètes</span>
          </button>
          {activePack && (
            <button
              type="button"
              onClick={() => setOnlyPriority((v) => !v)}
              className={`px-4 py-2.5 rounded-xl font-black text-sm transition-all flex items-center gap-2 border ${
                onlyPriority
                  ? 'bg-amber-500 text-white border-amber-500 shadow-lg shadow-amber-200 dark:shadow-none'
                  : 'bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800 hover:bg-amber-100'
              }`}
            >
              <span>{activePack.flagEmoji}</span>
              <span>
                Filières Prioritaires {activePack.programShortBadge} ({activePack.priorityCrops.length})
              </span>
            </button>
          )}
          {categories.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => setSelectedCategory(category.id)}
              className={`px-4 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 ${
                selectedCategory === category.id
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200 dark:shadow-none'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 border border-slate-200/70 dark:border-slate-700'
              }`}
            >
              <span>{category.icon}</span>
              <span>{category.label}</span>
            </button>
          ))}
        </div>
      </div>

      {filteredCrops.length === 0 ? (
        <div className="premium-card p-16 text-center text-slate-500 dark:text-slate-400">
          <p className="text-lg font-bold">Aucune filière ne correspond à votre recherche.</p>
          <button
            type="button"
            onClick={() => {
              setQ('');
              setSelectedCategory('all');
              setOnlyPriority(false);
              setOnlyShowcase(false);
            }}
            className="mt-4 text-emerald-600 dark:text-emerald-400 font-bold underline"
          >
            Réinitialiser les filtres
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredCrops.map((crop) => {
            const catBadge = getCategoryBadgeLabel(crop);
            const cropBadges = getCropBadges(crop);
            const priorityPolicy = activePack ? getPriorityCropPolicy(activePack, crop.id) : null;
            const showcase = isShowcaseCrop(crop.id);
            const imgSrc = resolveAssetUrl(crop.image_url || crop.image || getCropImageUrl(crop.id));

            return (
              <div
                key={crop.id}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate(pathCrop(crop.id));
                  }
                }}
                className={`premium-card group overflow-hidden cursor-pointer flex flex-col h-full hover:-translate-y-1 transition-transform dark:bg-slate-900 ${
                  priorityPolicy
                    ? 'ring-2 ring-emerald-500/40 dark:border-emerald-700/70'
                    : 'dark:border-slate-800'
                }`}
                onClick={() => navigate(pathCrop(crop.id))}
              >
                <div className="relative h-48 overflow-hidden bg-slate-100 dark:bg-slate-800">
                  <img
                    src={imgSrc}
                    alt={crop.name}
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = '/leaf.svg';
                    }}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  {(priorityPolicy || showcase) && (
                    <div className="absolute top-3 left-3 z-10 flex flex-col items-start gap-1.5">
                      {showcase && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-teal-600/95 text-white text-[10px] font-black uppercase tracking-wider shadow-md backdrop-blur-sm">
                          <Gift className="h-3 w-3" /> Démo Complète
                        </span>
                      )}
                      {priorityPolicy && activePack && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600/95 text-white text-[10px] font-black uppercase tracking-wider shadow-md backdrop-blur-sm">
                          {activePack.flagEmoji} {priorityPolicy.badgeLabel}
                        </span>
                      )}
                    </div>
                  )}
                  <div className="absolute top-3 right-3">
                    <button
                      type="button"
                      aria-label={isFavorite(crop.id) ? `Retirer ${crop.name} des favoris` : `Ajouter ${crop.name} aux favoris`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(crop.id);
                      }}
                      className={`p-2 rounded-full backdrop-blur-sm transition-all ${
                        isFavorite(crop.id)
                          ? 'bg-white text-red-500 hover:scale-110'
                          : 'bg-black/30 text-white hover:bg-white hover:text-red-500'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${isFavorite(crop.id) ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                  {cropBadges.length > 0 && (
                    <div className="absolute bottom-0 left-0 right-0">
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/25 to-transparent" />
                      <div className="relative flex flex-wrap gap-1.5 px-3 py-2 items-end">
                        {cropBadges.map((bid) => (
                          <span
                            key={bid}
                            className="bg-white/20 backdrop-blur-md border border-white/30 text-white px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wide flex items-center gap-1"
                          >
                            {badges[bid].icon} {badges[bid].label}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex flex-wrap justify-between items-start gap-2 mb-2">
                    <h3 className="text-lg font-black text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors leading-tight">
                      {crop.name}
                    </h3>
                    <span className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider shrink-0 ${catBadge.style}`}>
                      {catBadge.label}
                    </span>
                  </div>

                  <p className="text-slate-600 dark:text-slate-400 text-sm line-clamp-2 leading-relaxed mb-3">
                    {crop.summary || crop.description}
                  </p>

                  {priorityPolicy && (
                    <div className="mb-4 px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/50 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 line-clamp-2">
                      {priorityPolicy.nationalTarget || priorityPolicy.subsidyHighlight}
                    </div>
                  )}

                  <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                        Cycle
                      </span>
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate block">
                        {formatCycleLabel(crop)}
                      </span>
                    </div>
                    <div className="bg-slate-100 dark:bg-slate-800 p-2 rounded-xl group-hover:bg-emerald-600 group-hover:text-white transition-all shrink-0">
                      <ArrowRight className="h-4 w-4" />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="bg-emerald-50 dark:bg-emerald-900/15 p-6 rounded-3xl border border-emerald-200/70 dark:border-emerald-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-4">
          <div className="bg-emerald-600 p-3 rounded-2xl text-white shrink-0">
            <Info className="h-6 w-6" />
          </div>
          <div>
            <p className="text-emerald-950 dark:text-emerald-100 font-bold">
              5 Cultures Vitrines en démo financière complète + {crops.length} fiches gratuites
            </p>
            <p className="text-emerald-800 dark:text-emerald-300 text-sm">
              Explorez Ananas, Maïs, Tomate contre-saison, Anacarde et Poisson-Chat avec CAPEX et projection 5 ans débloqués. Passez au Pass Campagne (2 000 FCFA) ou Pack Exploitant pour débloquer les {Math.max(0, crops.length - FREE_CROPS.length)} autres filières et l’export PDF bancable.
            </p>
          </div>
        </div>
        <Link to="/simulator" className="btn-primary !py-2.5 !px-6 text-sm text-center shrink-0">
          Lancer une simulation
        </Link>
      </div>

      {showSearchFab && (
        <button
          type="button"
          onClick={() => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            setTimeout(() => searchInputRef.current?.focus(), 400);
          }}
          className="fixed bottom-24 right-4 bg-emerald-600 text-white p-3.5 rounded-full shadow-2xl hover:bg-emerald-700 transition-all z-40"
          aria-label="Revenir à la barre de recherche"
        >
          <Search className="h-5 w-5" />
        </button>
      )}
    </div>
  );
};

export default Cultures;
