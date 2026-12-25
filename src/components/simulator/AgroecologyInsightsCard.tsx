import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Globe2,
  Layers,
  Sparkles,
  Sprout,
  XCircle,
} from 'lucide-react';
import {
  getCropCompanionship,
  getTreeLegumeIntercropPlan,
} from '../../services/agroecologyService';
import { generateZoningRecommendations } from '../../services/parcelZoningService';
import { coproductsService } from '../../services/coproductsService';
import type { SoilType } from '../../services/cropSoilClimateMatcher';
import { formatCurrency } from '../../utils/currencyUtils';

interface AgroecologyInsightsCardProps {
  cropId?: string;
  soilTexture?: string;
  areaHa?: number;
  country?: string;
  waterSource?: string;
  compact?: boolean;
}

const ZONE_BAR_COLORS = [
  'bg-emerald-500',
  'bg-amber-500',
  'bg-sky-500',
  'bg-teal-500',
  'bg-lime-500',
];

const normalizeSoil = (raw?: string): SoilType => {
  const valid: SoilType[] = ['sableux', 'argileux', 'limoneux', 'franco-sableux', 'latéritique'];
  return valid.includes(raw as SoilType) ? (raw as SoilType) : 'limoneux';
};

export const AgroecologyInsightsCard: React.FC<AgroecologyInsightsCardProps> = ({
  cropId,
  soilTexture,
  areaHa = 2,
  country = 'Bénin',
  waterSource = 'rain',
  compact = false,
}) => {
  const soil = normalizeSoil(soilTexture);
  const safeArea = Number.isFinite(areaHa) && areaHa > 0 ? areaHa : 2;

  const companionship = useMemo(
    () => (cropId ? getCropCompanionship(cropId) : null),
    [cropId]
  );

  const treePlan = useMemo(
    () => (cropId ? getTreeLegumeIntercropPlan(cropId, soil) : null),
    [cropId, soil]
  );

  const distillationOptions = useMemo(
    () => (cropId ? coproductsService.getDistillationOptionsForCrop(cropId) : []),
    [cropId]
  );

  const zoningPreview = useMemo(() => {
    if (safeArea < 1) return null;
    return generateZoningRecommendations(safeArea, 'multidisciplinary_ferme', soil, 3500000);
  }, [safeArea, soil]);

  const parcelingUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (cropId) params.set('crop', cropId);
    params.set('area', String(safeArea));
    if (country) params.set('country', country);
    params.set('soil', soil);
    if (waterSource) params.set('water', waterSource);
    return `/parcellage?${params.toString()}`;
  }, [cropId, safeArea, country, soil, waterSource]);

  const threeSistersUrl = useMemo(() => {
    const params = new URLSearchParams();
    params.set('preset', '3sisters');
    params.set('area', String(safeArea));
    if (country) params.set('country', country);
    params.set('soil', soil);
    if (waterSource) params.set('water', waterSource);
    return `/parcellage?${params.toString()}`;
  }, [safeArea, country, soil, waterSource]);

  return (
    <div className="space-y-5">
      {/* 1. PARCELLAGE MIS EN AVANT AU BON MOMENT (DÈS LE DIAGNOSTIC) */}
      <div className="bg-gradient-to-br from-slate-900 via-teal-950 to-emerald-950 text-white rounded-3xl p-6 shadow-xl border border-teal-700/60 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/25 border border-teal-400/40 text-teal-200 text-[10px] font-black uppercase tracking-widest">
              <Layers className="h-3.5 w-3.5" /> Parcellage & Agroécologie ({safeArea} ha · Sol {soil})
            </span>
            <h4 className="text-lg sm:text-xl font-black text-white leading-tight">
              Découpez votre terrain en lots complémentaires au lieu de tout miser sur une monoculture
            </h4>
            <p className="text-xs text-teal-100/85 leading-relaxed">
              Associez vergers + légumineuses (soja, niébé) pour enrichir le sol, évitez les plantes concurrentes et
              activez la dynamique des 3 Sœurs (Maïs + Grimpant + Courge/Pastèque).
            </p>
          </div>
          <Link
            to={parcelingUrl}
            className="bg-teal-400 hover:bg-teal-300 text-slate-950 px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-wider inline-flex items-center gap-2 shadow-lg transition-all shrink-0"
          >
            Parceller mon terrain <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Barre visuelle de parcellage suggéré si surface >= 1 ha */}
        {zoningPreview && zoningPreview.recommendations.length > 0 && (
          <div className="space-y-2.5 pt-2 border-t border-white/10">
            <div className="w-full h-3.5 rounded-full overflow-hidden flex bg-slate-950/60 border border-white/10">
              {zoningPreview.recommendations.map((zone, i) => {
                const pct = Math.max(5, (zone.areaHa / zoningPreview.totalArea) * 100);
                return (
                  <div
                    key={zone.type}
                    style={{ width: `${pct}%` }}
                    title={`${zone.label} : ${zone.areaHa} ha`}
                    className={`${ZONE_BAR_COLORS[i % ZONE_BAR_COLORS.length]} h-full border-r border-slate-950/30`}
                  />
                );
              })}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] font-bold text-teal-100/90">
              {zoningPreview.recommendations.map((zone, i) => (
                <span key={zone.type} className="inline-flex items-center gap-1.5">
                  <span className={`w-2.5 h-2.5 rounded-full ${ZONE_BAR_COLORS[i % ZONE_BAR_COLORS.length]}`} />
                  {zone.icon} {zone.label.split('(')[0].trim()} ({zone.areaHa} ha)
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 2. OPTIMISATION INTERCALAIRE ARBRES + LÉGUMINEUSES */}
      {treePlan && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border-2 border-emerald-200 dark:border-emerald-800/60 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="text-2xl">🌳</span>
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
                  Agroforesterie & Enrichissement des Sols
                </p>
                <h4 className="text-base font-black text-slate-900 dark:text-white">
                  Intercaler {treePlan.treeCropName} avec des Légumineuses (Sol {soil})
                </h4>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 text-xs font-black">
              −{treePlan.fertilizerSavingsPercent} % engrais azotés
            </span>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <strong>{treePlan.usableInterrowPercent} % d’interligne valorisable</strong> ({treePlan.intercropWindowYears}) ·
            Espacement {treePlan.spacingMeters} · Garder <strong>{treePlan.trunkClearanceMeters} m</strong> dégagés autour de chaque pied.
          </p>

          <div className={`grid ${compact ? 'grid-cols-1 sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-4'} gap-2.5`}>
            {treePlan.legumeOptions.slice(0, compact ? 2 : 4).map((leg) => (
              <div
                key={leg.cropId}
                className={`p-3 rounded-2xl border ${
                  leg.isRecommendedForSoil
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-black text-slate-900 dark:text-white">{leg.cropName}</span>
                  <span className="text-[10px] font-black text-emerald-700 dark:text-emerald-300">
                    +{leg.nitrogenFixationKgHa[0]}–{leg.nitrogenFixationKgHa[1]} kg N/ha
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-snug">{leg.benefitSummary}</p>
                {leg.soilWarning && (
                  <p className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 mt-1">
                    ⚠️ {leg.soilWarning}
                  </p>
                )}
              </div>
            ))}
          </div>

          {!compact && treePlan.greenManureServices.length > 0 && (
            <div className="bg-slate-50 dark:bg-slate-800/70 rounded-2xl p-3.5 text-xs space-y-1.5 border border-slate-200/70 dark:border-slate-700">
              <p className="font-black text-slate-700 dark:text-slate-200 uppercase text-[10px] tracking-wider">
                Légumineuses de couverture & engrais verts complémentaires :
              </p>
              {treePlan.greenManureServices.map((gm) => (
                <p key={gm.name} className="text-slate-600 dark:text-slate-300">
                  • <strong>{gm.name}</strong> (<em>{gm.latinName}</em>, {gm.nitrogenFixationKgHa}) : {gm.role}
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. PLANTES COMPAGNES / CONCURRENTES + 3 SŒURS */}
      {companionship && (companionship.companions.length > 0 || companionship.competitors.length > 0) && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
                Associations Culturales · Famille {companionship.botanicalFamily}
              </p>
              <h4 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Sprout className="h-4 w-4 text-emerald-600" />
                Plantes Compagnes, Concurrentes & 3 Sœurs ({companionship.cropName})
              </h4>
            </div>
            {companionship.threeSistersRoles.length > 0 && (
              <Link
                to={threeSistersUrl}
                className="px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 dark:bg-amber-900/50 text-amber-950 dark:text-amber-200 text-[11px] font-black inline-flex items-center gap-1.5 transition-colors"
              >
                🌽🫘🎃 Modèle 3 Sœurs →
              </Link>
            )}
          </div>

          {companionship.threeSistersRoles.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs space-y-1">
              {companionship.threeSistersRoles.map((r) => (
                <p key={r.role} className="text-amber-950 dark:text-amber-200">
                  <strong>{r.roleIcon} {r.roleLabel} :</strong> {r.mechanism}
                </p>
              ))}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-2">
              <p className="text-xs font-black text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" /> Plantes Compagnes recommandées
              </p>
              {companionship.companions.slice(0, compact ? 3 : 4).map((c) => (
                <div
                  key={c.cropId}
                  className="p-2.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/25 border border-emerald-200/60 dark:border-emerald-900/50 text-xs"
                >
                  <p className="font-black text-slate-900 dark:text-white">{c.cropName}</p>
                  <p className="text-slate-600 dark:text-slate-300 text-[11px] mt-0.5">{c.reason}</p>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-black text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
                <XCircle className="h-4 w-4" /> Plantes Concurrentes à éloigner
              </p>
              {companionship.competitors.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                  Peu de concurrence directe recensée ; alternez les familles botaniques d’une campagne à l’autre.
                </p>
              ) : (
                companionship.competitors.slice(0, compact ? 2 : 3).map((c) => (
                  <div
                    key={c.cropId}
                    className="p-2.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200/70 dark:border-rose-900/50 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-black text-rose-900 dark:text-rose-200">{c.cropName}</p>
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                          c.severity === 'high' ? 'bg-rose-600 text-white' : 'bg-amber-200 text-amber-950'
                        }`}
                      >
                        {c.severity === 'high' ? 'À éviter' : 'Attention'}
                      </span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-300 text-[11px] mt-0.5">{c.reason}</p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">→ {c.mitigation}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. VALORISATION DISTILLATION / EAU-DE-VIE (BENCHMARK MONDIAL) */}
      {distillationOptions.length > 0 && (
        <div className="bg-amber-50/80 dark:bg-amber-950/25 rounded-3xl p-5 border border-amber-200 dark:border-amber-800/60 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-black uppercase tracking-wider text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              Valorisation Distillation / Eau-de-vie (Benchmark mondial)
            </p>
            <span className="inline-flex items-center gap-1 text-[11px] font-black px-2.5 py-0.5 rounded-full bg-amber-600 text-white">
              <Globe2 className="h-3 w-3" /> ~{formatCurrency(distillationOptions[0].revenuePerKg)}/kg valorisé
            </span>
          </div>
          {distillationOptions.map((opt) => (
            <div key={opt.id} className="text-xs text-slate-700 dark:text-slate-200 space-y-1">
              <p className="font-black text-slate-900 dark:text-white">
                {opt.icon} {opt.name}
              </p>
              <p>{opt.description}</p>
              {opt.worldReference && (
                <p className="font-semibold text-amber-900 dark:text-amber-300">
                  🌍 Pratiqué ailleurs dans le monde : {opt.worldReference}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AgroecologyInsightsCard;
