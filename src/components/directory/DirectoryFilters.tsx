import React from 'react';
import { Filter, MapPin } from 'lucide-react';
import type { OrganizationType, Specialization } from '../../types/directory';
import type { DirectoryFilterState } from '../../utils/directoryUtils';
import { africanCountries } from '../../data/countries';

interface DirectoryFiltersProps {
  types: OrganizationType[];
  specializations: Specialization[];
  filters: DirectoryFilterState;
  onFilterChange: (filters: DirectoryFilterState) => void;
  onReset?: () => void;
  userLocation?: { lat: number; lng: number } | null;
  activeCountryName?: string | null;
  activeCountryFlag?: string;
}

const DirectoryFilters: React.FC<DirectoryFiltersProps> = ({
  types,
  specializations,
  filters,
  onFilterChange,
  onReset,
  userLocation,
  activeCountryName,
  activeCountryFlag,
}) => {
  const handleChange = <K extends keyof DirectoryFilterState>(
    name: K,
    value: DirectoryFilterState[K]
  ) => {
    const next = { ...filters, [name]: value };
    if (value === '' || value === false || value === undefined) {
      delete next[name];
    }
    onFilterChange(next);
  };

  const activeFiltersCount = Object.entries(filters).filter(
    ([k, v]) => v !== undefined && v !== '' && v !== false && !(k === 'needCategory' && v === 'all')
  ).length;

  return (
    <div className="premium-card p-6 space-y-6 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm sticky top-24 border border-slate-200/70 dark:border-slate-800">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest">
            Filtres
          </h2>
          {activeFiltersCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black">
              {activeFiltersCount}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => (onReset ? onReset() : onFilterChange({}))}
          className="text-xs font-bold text-slate-400 dark:text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors uppercase tracking-widest"
        >
          Réinitialiser
        </button>
      </div>

      {/* Raccourci pays du Country Pack actif */}
      {activeCountryName && (
        <button
          type="button"
          onClick={() =>
            handleChange(
              'country',
              filters.country === activeCountryName ? undefined : activeCountryName
            )
          }
          className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-black flex items-center justify-between transition-all border ${
            filters.country === activeCountryName
              ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
              : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-100 dark:hover:bg-emerald-950/60'
          }`}
        >
          <span className="flex items-center gap-2">
            <span>{activeCountryFlag || '📍'}</span>
            <span>Uniquement {activeCountryName}</span>
          </span>
          <MapPin className="h-3.5 w-3.5" />
        </button>
      )}

      <div className="space-y-5">
        {/* Distance Filter - Only show if geolocation is available */}
        {userLocation && (
          <div className="space-y-3 pb-5 border-b border-slate-100 dark:border-slate-800">
            <label className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">
              📍 Rayon de recherche
            </label>
            <div className="space-y-2">
              <input
                type="range"
                aria-label="Rayon de recherche en kilomètres"
                min="10"
                max="500"
                step="10"
                value={filters.maxDistance || 500}
                onChange={(e) => handleChange('maxDistance', parseInt(e.target.value, 10))}
                className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-600"
              />
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400 font-medium">10 km</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-black">
                  {filters.maxDistance || 500} km
                </span>
                <span className="text-slate-500 dark:text-slate-400 font-medium">500 km</span>
              </div>
            </div>

            <label className="flex items-center group cursor-pointer mt-2">
              <div className="relative flex items-center">
                <input
                  type="checkbox"
                  checked={filters.localOnly || false}
                  onChange={(e) => handleChange('localOnly', e.target.checked)}
                  className="peer h-5 w-5 opacity-0 absolute cursor-pointer"
                />
                <div className="h-5 w-5 bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-lg group-hover:border-emerald-400 transition-all peer-checked:bg-emerald-600 peer-checked:border-emerald-600 flex items-center justify-center">
                  <div className="h-2 w-2 bg-white rounded-sm opacity-0 peer-checked:opacity-100 transition-opacity" />
                </div>
              </div>
              <span className="ml-3 text-xs font-bold text-slate-600 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">
                Acteurs locaux (&lt; 100 km)
              </span>
            </label>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">
            Secteur d'activité
          </label>
          <select
            aria-label="Filtrer par secteur d'activité"
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-emerald-500 transition-colors"
            value={filters.type || ''}
            onChange={(e) => handleChange('type', e.target.value)}
          >
            <option value="">Tous les types</option>
            {types.map((type) => (
              <option key={type.id} value={type.name}>
                {type.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">
            Pays
          </label>
          <select
            aria-label="Filtrer par pays"
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-emerald-500 transition-colors"
            value={filters.country || ''}
            onChange={(e) => handleChange('country', e.target.value)}
          >
            <option value="">Tous les pays d'Afrique</option>
            {africanCountries.map((country) => (
              <option key={country.name} value={country.name}>
                {country.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">
            Filière / Spécialisation
          </label>
          <select
            aria-label="Filtrer par filière ou spécialisation"
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-emerald-500 transition-colors"
            value={filters.specialization || ''}
            onChange={(e) => handleChange('specialization', e.target.value)}
          >
            <option value="">Toutes les expertises ({specializations.length})</option>
            {specializations.map((spec) => (
              <option key={spec.id} value={spec.name}>
                {spec.name}
              </option>
            ))}
          </select>
        </div>

        <div className="pt-2 space-y-3 border-t border-slate-100 dark:border-slate-800">
          <label className="flex items-center group cursor-pointer">
            <div className="relative flex items-center">
              <input
                type="checkbox"
                checked={filters.verified || false}
                onChange={(e) => handleChange('verified', e.target.checked)}
                className="peer h-5 w-5 opacity-0 absolute cursor-pointer"
              />
              <div className="h-5 w-5 bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-lg group-hover:border-emerald-400 transition-all peer-checked:bg-emerald-600 peer-checked:border-emerald-600 flex items-center justify-center">
                <div className="h-2 w-2 bg-white rounded-sm opacity-0 peer-checked:opacity-100 transition-opacity" />
              </div>
            </div>
            <span className="ml-3 text-xs font-bold text-slate-600 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">
              Comptes vérifiés
            </span>
          </label>

          <label className="flex items-center group cursor-pointer">
            <div className="relative flex items-center">
              <input
                type="checkbox"
                checked={filters.certified || false}
                onChange={(e) => handleChange('certified', e.target.checked)}
                className="peer h-5 w-5 opacity-0 absolute cursor-pointer"
              />
              <div className="h-5 w-5 bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-lg group-hover:border-amber-400 transition-all peer-checked:bg-amber-600 peer-checked:border-amber-600 flex items-center justify-center">
                <div className="h-2 w-2 bg-white rounded-sm opacity-0 peer-checked:opacity-100 transition-opacity" />
              </div>
            </div>
            <span className="ml-3 text-xs font-bold text-slate-600 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">
              Partenaires certifiés
            </span>
          </label>

          <label className="flex items-center group cursor-pointer">
            <div className="relative flex items-center">
              <input
                type="checkbox"
                checked={filters.premium || false}
                onChange={(e) => handleChange('premium', e.target.checked)}
                className="peer h-5 w-5 opacity-0 absolute cursor-pointer"
              />
              <div className="h-5 w-5 bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-lg group-hover:border-amber-400 transition-all peer-checked:bg-amber-500 peer-checked:border-amber-500 flex items-center justify-center">
                <div className="h-2 w-2 bg-white rounded-sm opacity-0 peer-checked:opacity-100 transition-opacity" />
              </div>
            </div>
            <span className="ml-3 text-xs font-bold text-slate-600 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">
              Membres Elite (Prioritaires)
            </span>
          </label>
        </div>
      </div>

      <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/50 rounded-2xl">
        <p className="text-xs text-emerald-900 dark:text-emerald-200 font-medium leading-relaxed">
          <b>Info :</b> Sélectionnez un pays précis pour enrichir aussi avec les acteurs locaux OpenStreetMap &amp; Wikidata.
        </p>
      </div>
    </div>
  );
};

export default DirectoryFilters;
