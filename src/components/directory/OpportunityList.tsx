import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import type { Opportunity } from '../../types/database';
import type { LandParcel } from '../../types/workspace';
import {
  Calculator,
  ExternalLink,
  CheckCircle2,
  Search,
  Sparkles,
  Calendar,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { listUserParcels } from '../../services/landWorkspaceService';
import {
  evaluateOpportunityEligibility,
  normalizeDirectoryText,
} from '../../utils/directoryUtils';

interface OpportunityListProps {
  opportunities: Opportunity[];
}

const OpportunityList: React.FC<OpportunityListProps> = ({ opportunities }) => {
  const { user } = useAuth();
  const [filterCountry, setFilterCountry] = useState<string>('');
  const [filterType, setFilterType] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [onlyEligible, setOnlyEligible] = useState<boolean>(false);
  const [parcels, setParcels] = useState<LandParcel[]>([]);

  useEffect(() => {
    const uid = user?.id || 'poc-guest';
    listUserParcels(uid)
      .then((list) => setParcels(list))
      .catch(() => setParcels([]));
  }, [user?.id]);

  const enriched = useMemo(
    () =>
      opportunities.map((op) => ({
        op,
        eligibility: evaluateOpportunityEligibility(op, parcels),
      })),
    [opportunities, parcels]
  );

  const eligibleCount = useMemo(
    () => enriched.filter((e) => e.eligibility.eligible).length,
    [enriched]
  );

  const filtered = useMemo(() => {
    const q = normalizeDirectoryText(searchQuery);
    return enriched
      .filter(({ op, eligibility }) => {
        if (filterCountry && !op.criteria.country?.includes(filterCountry)) return false;
        if (filterType && op.type !== filterType) return false;
        if (onlyEligible && !eligibility.eligible) return false;
        if (q) {
          const hay = normalizeDirectoryText(
            [
              op.title,
              op.provider,
              op.description,
              ...(op.criteria.crop || []),
              ...(op.criteria.country || []),
            ].join(' ')
          );
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => Number(b.eligibility.eligible) - Number(a.eligibility.eligible));
  }, [enriched, filterCountry, filterType, searchQuery, onlyEligible]);

  const countries = Array.from(
    new Set(opportunities.flatMap((o) => o.criteria.country || []))
  ).sort((a, b) => a.localeCompare(b, 'fr'));
  const types = Array.from(new Set(opportunities.map((o) => o.type))).sort();

  return (
    <div className="space-y-6">
      {/* Bandeau Matching automatique parcelles */}
      {parcels.length > 0 ? (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-teal-50 to-emerald-50 dark:from-teal-950/40 dark:to-emerald-950/30 border border-teal-200 dark:border-teal-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Sparkles className="h-5 w-5 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="font-black text-teal-950 dark:text-teal-200">
                Matching automatique avec vos {parcels.length} parcelle{parcels.length > 1 ? 's' : ''} :{' '}
                <span className="text-emerald-700 dark:text-emerald-300">
                  {eligibleCount} financement{eligibleCount > 1 ? 's' : ''} éligible
                  {eligibleCount > 1 ? 's' : ''}
                </span>
              </p>
              <p className="text-teal-800/80 dark:text-teal-300/80 mt-0.5">
                Basé sur le pays et la superficie de vos parcelles enregistrées dans Mon Espace Terres.
              </p>
            </div>
          </div>
          {eligibleCount > 0 && (
            <button
              type="button"
              onClick={() => setOnlyEligible((v) => !v)}
              className={`shrink-0 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all border ${
                onlyEligible
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700 hover:bg-emerald-50'
              }`}
            >
              {onlyEligible ? '✓ Éligibles affichés' : `Filtrer mes éligibles (${eligibleCount})`}
            </button>
          )}
        </div>
      ) : (
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Enregistrez une parcelle dans <strong>Mon Espace Terres</strong> pour détecter automatiquement les subventions et crédits bonifiés auxquels vous êtes éligible.
          </p>
          <Link
            to="/mon-espace"
            className="shrink-0 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-xs font-black uppercase tracking-wider text-center"
          >
            Ajouter ma parcelle
          </Link>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher un guichet, une filière (Anacarde, Riz, FNDA, MIFA...)"
            aria-label="Rechercher une opportunité de financement"
            className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-slate-900 dark:text-white focus:border-emerald-500 outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Effacer la recherche"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <select
          aria-label="Filtrer par pays"
          value={filterCountry}
          onChange={(e) => setFilterCountry(e.target.value)}
          className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-bold text-slate-800 dark:text-white"
        >
          <option value="">Tous les pays</option>
          {countries.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtrer par type d'aide"
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-bold text-slate-800 dark:text-white"
        >
          <option value="">Tous les types d'aides</option>
          {types.map((t) => (
            <option key={t} value={t}>
              {t === 'GRANT'
                ? 'Subvention (Don)'
                : t === 'LOAN'
                  ? 'Prêt / Crédit bonifié'
                  : t === 'TRAINING'
                    ? 'Formation'
                    : t === 'SUBSIDY'
                      ? 'Intrants / Équipements'
                      : t}
            </option>
          ))}
        </select>
      </div>

      {/* List */}
      <div className="grid gap-5">
        {filtered.map(({ op, eligibility }) => (
          <div
            key={op.id}
            className={`premium-card p-6 bg-white dark:bg-slate-900 flex flex-col md:flex-row gap-6 transition-all group border ${
              eligibility.eligible
                ? 'border-emerald-400/70 dark:border-emerald-700 ring-1 ring-emerald-500/20'
                : 'border-slate-200/70 dark:border-slate-800 hover:border-emerald-500'
            }`}
          >
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span
                  className={`text-[11px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg ${
                    op.type === 'GRANT'
                      ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                      : op.type === 'LOAN'
                        ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {op.type === 'GRANT'
                    ? 'Don / Subvention'
                    : op.type === 'LOAN'
                      ? 'Crédit bonifié'
                      : op.type === 'TRAINING'
                        ? 'Formation'
                        : 'Appui équipements'}
                </span>

                {eligibility.eligible && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-black">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Éligible · {eligibility.matchedParcels[0].name}
                    {eligibility.matchedParcels.length > 1 &&
                      ` (+${eligibility.matchedParcels.length - 1})`}
                  </span>
                )}

                {op.amount_range && (
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    💰 {op.amount_range}
                  </span>
                )}

                {op.deadline && (
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                    <Calendar className="h-3 w-3" /> {op.deadline}
                  </span>
                )}
              </div>

              <h3 className="text-lg font-black text-slate-900 dark:text-white mb-1 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                {op.title}
              </h3>
              <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mb-2.5">
                {op.provider}
              </p>

              <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed mb-4">
                {op.description}
              </p>

              <div className="flex flex-wrap gap-2">
                {op.criteria.crop?.map((c: string) => (
                  <span
                    key={c}
                    className="text-xs font-bold bg-slate-50 dark:bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-200/70 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                  >
                    🌱 {c}
                  </span>
                ))}
                {op.criteria.country?.map((c: string) => (
                  <span
                    key={c}
                    className="text-xs font-bold bg-slate-50 dark:bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-200/70 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                  >
                    📍 {c}
                  </span>
                ))}
                {op.criteria.min_size_ha && (
                  <span className="text-xs font-bold bg-amber-50 dark:bg-amber-950/30 px-2.5 py-1 rounded-lg border border-amber-200 dark:border-amber-800/50 text-amber-800 dark:text-amber-300">
                    Min. {op.criteria.min_size_ha} ha
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-row md:flex-col justify-center md:border-l border-slate-100 dark:border-slate-800 md:pl-6 gap-2.5 shrink-0">
              <Link
                to="/simulator"
                className="px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-600 text-emerald-700 dark:text-emerald-300 hover:text-white border border-emerald-200 dark:border-emerald-800 text-xs font-black flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
              >
                <Calculator className="h-3.5 w-3.5" />
                <span>Simuler dossier</span>
              </Link>
              {op.link ? (
                <a
                  href={op.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary flex items-center justify-center gap-2 text-xs py-2.5 px-4 whitespace-nowrap"
                >
                  <span>Postuler</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                <span className="bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-4 py-2.5 rounded-xl text-xs font-bold text-center whitespace-nowrap">
                  Dépôt au guichet
                </span>
              )}
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="text-center p-10 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
            <p className="text-slate-500 dark:text-slate-400 font-bold">
              Aucune opportunité ne correspond à vos critères actuels.
            </p>
            <button
              type="button"
              onClick={() => {
                setFilterCountry('');
                setFilterType('');
                setSearchQuery('');
                setOnlyEligible(false);
              }}
              className="text-xs font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-wider hover:underline"
            >
              Réinitialiser les filtres
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default OpportunityList;
