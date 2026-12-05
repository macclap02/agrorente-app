import React from 'react';
import { Filter } from 'lucide-react';
import type { OrganizationType, Specialization } from '../../types/directory';
import { africanCountries } from '../../data/countries';

interface DirectoryFiltersProps {
  types: OrganizationType[];
  specializations: Specialization[];
  filters: {
    type?: string;
    country?: string;
    specialization?: string;
    verified?: boolean;
    certified?: boolean;
    premium?: boolean;
    maxDistance?: number;
    localOnly?: boolean;
  };
  onFilterChange: (filters: any) => void;
  userLocation?: { lat: number; lng: number } | null;
}

const DirectoryFilters: React.FC<DirectoryFiltersProps> = ({
  types,
  specializations,
  filters,
  onFilterChange,
  userLocation,
}) => {
  const handleChange = (name: string, value: any) => {
    onFilterChange({ ...filters, [name]: value });
  };

  return (
    <div className="premium-card p-6 space-y-8 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm sticky top-24 dark:border-slate-800">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest">Filtres</h2>
        </div>
        <button
          onClick={() => onFilterChange({})}
          className="text-xs font-bold text-slate-400 dark:text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors uppercase tracking-widest"
        >
          Réinitialiser
        </button>
      </div>

      <div className="space-y-6">
        {/* Distance Filter - Only show if geolocation is available */}
        {userLocation && (
          <div className="space-y-3 pb-6 border-b border-slate-100 dark:border-slate-800">
            <label className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest ml-1">
              📍 Rayon de recherche
            </label>
            <div className="space-y-2">
              <input
                type="range"
                min="10"
                max="500"
                step="10"
                value={filters.maxDistance || 500}
                onChange={(e) => handleChange('maxDistance', parseInt(e.target.value))}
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

            <label className="flex items-center group cursor-pointer mt-3">
              <div className="relative flex items-center">
                <input
                  type="checkbox"
                  checked={filters.localOnly || false}
                  onChange={(e) => handleChange('localOnly', e.target.checked)}
                  className="peer h-5 w-5 opacity-0 absolute cursor-pointer"
                />
                <div className="h-5 w-5 bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-lg group-hover:border-emerald-400 transition-all peer-checked:bg-emerald-600 peer-checked:border-emerald-600 flex items-center justify-center">
                  <div className="h-2 w-2 bg-white rounded-sm opacity-0 peer-checked:opacity-100 transition-opacity"></div>
                </div>
              </div>
              <span className="ml-3 text-[11px] font-bold text-slate-600 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">
                Uniquement acteurs locaux (&lt; 100 km)
              </span>
            </label>
          </div>
        )}

        <div className="space-y-2">
          <label className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest ml-1">
            Secteur d'activité
          </label>
          <select
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-emerald-500 transition-colors"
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

        <div className="space-y-2">
          <label className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest ml-1">
            Zone Géographique
          </label>
          <select
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-emerald-500 transition-colors"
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

        <div className="space-y-2">
          <label className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest ml-1">
            Spécialisation
          </label>
          <select
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-emerald-500 transition-colors"
            value={filters.specialization || ''}
            onChange={(e) => handleChange('specialization', e.target.value)}
          >
            <option value="">Toutes les expertises</option>
            {specializations.map((spec) => (
              <option key={spec.id} value={spec.name}>
                {spec.name}
              </option>
            ))}
          </select>
        </div>

        <div className="pt-4 space-y-3">
          <label className="flex items-center group cursor-pointer">
            <div className="relative flex items-center">
              <input
                type="checkbox"
                checked={filters.verified || false}
                onChange={(e) => handleChange('verified', e.target.checked)}
                className="peer h-5 w-5 opacity-0 absolute cursor-pointer"
              />
              <div className="h-5 w-5 bg-slate-50 border-2 border-slate-200 rounded-lg group-hover:border-emerald-400 transition-all peer-checked:bg-emerald-600 peer-checked:border-emerald-600 flex items-center justify-center">
                <div className="h-2 w-2 bg-white rounded-sm opacity-0 peer-checked:opacity-100 transition-opacity"></div>
              </div>
            </div>
            <span className="ml-3 text-[11px] font-bold text-slate-600 group-hover:text-slate-900 transition-colors">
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
              <div className="h-5 w-5 bg-slate-50 border-2 border-slate-200 rounded-lg group-hover:border-emerald-400 transition-all peer-checked:bg-amber-600 peer-checked:border-amber-600 flex items-center justify-center">
                <div className="h-2 w-2 bg-white rounded-sm opacity-0 peer-checked:opacity-100 transition-opacity"></div>
              </div>
            </div>
            <span className="ml-3 text-[11px] font-bold text-slate-600 group-hover:text-slate-900 transition-colors">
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
              <div className="h-5 w-5 bg-slate-50 border-2 border-slate-200 rounded-lg group-hover:border-amber-400 transition-all peer-checked:bg-amber-500 peer-checked:border-amber-500 flex items-center justify-center">
                <div className="h-2 w-2 bg-white rounded-sm opacity-0 peer-checked:opacity-100 transition-opacity"></div>
              </div>
            </div>
            <span className="ml-3 text-[11px] font-bold text-slate-600 group-hover:text-slate-900 transition-colors">
              Membres Elite (Premium)
            </span>
          </label>
        </div>
      </div>

      <div className="p-4 bg-emerald-50 rounded-2xl">
        <p className="text-xs text-emerald-800 font-medium leading-relaxed">
          <b>Note :</b> Les partenaires sont mis à jour mensuellement selon les certifications nationales.
        </p>
      </div>
    </div>
  );
};

export default DirectoryFilters;