import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Building2,
  Users,
  Banknote,
  Map as MapIcon,
  List as ListIcon,
  Sparkles,
  ShieldCheck,
  ArrowRight,
  Briefcase,
} from 'lucide-react';
import { useDirectory } from '../hooks/useDirectory';
import DirectoryFilters from '../components/directory/DirectoryFilters';
import DirectoryList from '../components/directory/DirectoryList';
import DirectorySearch from '../components/directory/DirectorySearch';
import DirectoryMapView from '../components/directory/DirectoryMapView';
import OpportunityList from '../components/directory/OpportunityList';
import PartnerLeadModal from '../components/directory/PartnerLeadModal';
import { SeniorPartnerModal } from '../components/brokerage/SeniorPartnerModal';
import AntiScamBanner from '../components/common/AntiScamBanner';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { mockOpportunities } from '../data/opportunities';
import { useCountryPack } from '../context/CountryPackContext';
import { TERRAIN_NEED_CATEGORIES, type TerrainNeedCategory } from '../utils/directoryUtils';
import type { Organization } from '../types/directory';

const Directory = () => {
  const { activePack } = useCountryPack();
  const [viewMode, setViewMode] = useState<'directory' | 'opportunities'>('directory');
  const [displayMode, setDisplayMode] = useState<'list' | 'map'>('list');
  const [leadTargetOrg, setLeadTargetOrg] = useState<Organization | null>(null);
  const [seniorModalOpen, setSeniorModalOpen] = useState(false);

  const {
    organizations,
    totalCount,
    types,
    specializations,
    loading,
    error,
    filters,
    setFilters,
    resetFilters,
    searchQuery,
    setSearchQuery,
    userLocation,
    activeCountryName,
  } = useDirectory();

  const prioritizedOpportunities = useMemo(() => {
    if (!activePack) return mockOpportunities;
    return [...mockOpportunities].sort((a, b) => {
      const aMatch = a.criteria?.country?.includes(activePack.countryName) ? 0 : 1;
      const bMatch = b.criteria?.country?.includes(activePack.countryName) ? 0 : 1;
      return aMatch - bMatch;
    });
  }, [activePack]);

  const activeNeed: TerrainNeedCategory = filters.needCategory || 'all';

  const handleSelectNeed = (need: TerrainNeedCategory) => {
    setFilters({
      ...filters,
      needCategory: need === 'all' ? undefined : need,
    });
  };

  const mappedCount = useMemo(
    () =>
      organizations.filter(
        (o) => typeof o.latitude === 'number' && typeof o.longitude === 'number'
      ).length,
    [organizations]
  );

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-20 animate-fadeIn">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-3">
          <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">
            Annuaire &amp; <span className="text-emerald-600">Opportunités</span>
          </h1>
          <p className="text-slate-600 dark:text-slate-400 max-w-2xl text-lg font-medium">
            Trouvez des acheteurs, pépinières, fournisseurs d’irrigation et guichets de financement vérifiés pour concrétiser vos projets agricoles.
          </p>
        </div>
        <Link
          to="/directory/register"
          className="bg-slate-900 dark:bg-emerald-600 text-white px-6 py-3.5 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center gap-3 hover:bg-slate-800 dark:hover:bg-emerald-500 transition-all shadow-xl shadow-slate-200 dark:shadow-none shrink-0"
        >
          <Building2 className="h-4 w-4" />
          Référencer mon entreprise
        </Link>
      </header>

      {/* Segmented Control - Tabs */}
      <AntiScamBanner compact />

      <SegmentedControl
        options={[
          {
            value: 'directory',
            label: 'Partenaires & Experts',
            icon: <Users className="w-4 h-4" />,
            badge: organizations.length,
          },
          {
            value: 'opportunities',
            label: 'Subventions & Financements',
            icon: <Banknote className="w-4 h-4" />,
            badge: mockOpportunities.length,
          },
        ]}
        value={viewMode}
        onChange={(value) => setViewMode(value as 'directory' | 'opportunities')}
        size="md"
        className="mb-2"
      />

      {viewMode === 'directory' ? (
        <>
          {/* CountryPack Prioritization Banner */}
          {activePack && (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 text-lg leading-none">
                  {activePack.flagEmoji}
                </div>
                <div>
                  <h2 className="font-black text-emerald-950 dark:text-emerald-200 text-sm">
                    Écosystème {activePack.countryName} ({activePack.programShortBadge}) prioritaire en tête
                  </h2>
                  <p className="text-xs text-emerald-800/80 dark:text-emerald-300/80 mt-0.5">
                    Les partenaires, usines, pépinières et guichets de {activePack.countryName} remontent automatiquement en premier. Demandez un devis B2B en 1 clic.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setFilters({
                    ...filters,
                    country:
                      filters.country === activePack.countryName
                        ? undefined
                        : activePack.countryName,
                  })
                }
                className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider border transition-all ${
                  filters.country === activePack.countryName
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700 hover:bg-emerald-100/60'
                }`}
              >
                {filters.country === activePack.countryName
                  ? `✓ Filtré sur ${activePack.countryName}`
                  : `Voir uniquement ${activePack.countryName}`}
              </button>
            </div>
          )}

          {/* Quick Terrain-Need Pills */}
          <div className="flex flex-wrap gap-2">
            {TERRAIN_NEED_CATEGORIES.map((cat) => {
              const isSelected = activeNeed === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectNeed(cat.id)}
                  title={cat.description}
                  className={`px-4 py-2.5 rounded-xl font-black text-xs sm:text-sm transition-all flex items-center gap-2 border ${
                    isSelected
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-lg shadow-emerald-500/20'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-emerald-400 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30'
                  }`}
                >
                  <span>{cat.icon}</span>
                  <span>{cat.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Search + View Toggle Bar */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4">
            <div className="flex-1 premium-card p-1 overflow-hidden bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
              <DirectorySearch value={searchQuery} onChange={setSearchQuery} />
            </div>

            <div className="inline-flex rounded-2xl bg-slate-100 dark:bg-slate-900 p-1.5 border border-slate-200 dark:border-slate-800 shrink-0 self-start md:self-auto">
              <button
                type="button"
                onClick={() => setDisplayMode('list')}
                className={`px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all ${
                  displayMode === 'list'
                    ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                <ListIcon className="h-4 w-4" />
                Liste ({organizations.length})
              </button>
              <button
                type="button"
                onClick={() => setDisplayMode('map')}
                className={`px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all ${
                  displayMode === 'map'
                    ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                <MapIcon className="h-4 w-4" />
                Carte ({mappedCount})
              </button>
            </div>
          </div>

          <div className="grid lg:grid-cols-4 gap-8">
            <div className="lg:col-span-1">
              <DirectoryFilters
                types={types}
                specializations={specializations}
                filters={filters}
                onFilterChange={setFilters}
                onReset={resetFilters}
                userLocation={userLocation}
                activeCountryName={activeCountryName}
                activeCountryFlag={activePack?.flagEmoji}
              />
            </div>

            <div className="lg:col-span-3 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 font-semibold px-1">
                <span>
                  {organizations.length} partenaire{organizations.length > 1 ? 's' : ''} affiché
                  {organizations.length > 1 ? 's' : ''} sur {totalCount} référencé
                  {totalCount > 1 ? 's' : ''}
                </span>
                {(searchQuery || Object.keys(filters).length > 0) && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-emerald-600 dark:text-emerald-400 font-black uppercase tracking-wider hover:underline"
                  >
                    Tout afficher
                  </button>
                )}
              </div>

              {error ? (
                <div className="premium-card p-6 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 flex items-center space-x-3">
                  <AlertCircle className="h-5 w-5 shrink-0" />
                  <span className="font-medium">{error}</span>
                </div>
              ) : displayMode === 'map' ? (
                <DirectoryMapView
                  organizations={organizations}
                  onRequestQuote={setLeadTargetOrg}
                  userLocation={userLocation}
                />
              ) : (
                <DirectoryList
                  organizations={organizations}
                  loading={loading}
                  onReset={resetFilters}
                  onRequestQuote={setLeadTargetOrg}
                  activeCountryName={activeCountryName}
                />
              )}

              {/* CTA B2B Monétisable Partenaire Certifié / Elite */}
              <div className="rounded-3xl bg-slate-900 text-white p-6 sm:p-8 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2 max-w-xl">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-[11px] font-black uppercase tracking-wider">
                    <Sparkles className="h-3.5 w-3.5" /> Espace Professionnels &amp; Fournisseurs B2B
                  </div>
                  <h3 className="text-xl font-black text-white">
                    Recevez des demandes de devis qualifiées de porteurs de projets
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Pépinières, usines d’offtake, fournisseurs d’irrigation, fabricants de bacs piscicoles ou cabinets conseil : obtenez le badge <strong className="text-emerald-400">Certifié</strong> ou la mise en avant <strong className="text-amber-300">Elite</strong> en tête de l’annuaire et dans les résultats du simulateur.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
                  <Link
                    to="/directory/register"
                    className="px-6 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-widest inline-flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-500/25"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Référencer ma structure
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSeniorModalOpen(true)}
                    className="px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-black text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all"
                  >
                    <Briefcase className="h-4 w-4 text-emerald-300" />
                    Devenir Partenaire Senior Pays
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="animate-slideUp space-y-6">
          <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 p-4 rounded-2xl flex gap-3">
            <div className="bg-emerald-100 dark:bg-emerald-900/50 p-2 rounded-lg h-fit">
              <Banknote className="h-5 w-5 text-emerald-700 dark:text-emerald-300" />
            </div>
            <div>
              <h3 className="font-black text-emerald-900 dark:text-emerald-200 text-sm">
                {activePack
                  ? `${activePack.flagEmoji} Guichets & Financements ${activePack.programShortBadge} prioritaires en tête`
                  : 'Guichets de Financement & Subventions Agricoles UEMOA / CEDEAO'}
              </h3>
              <p className="text-xs text-emerald-800/80 dark:text-emerald-300/80 mt-1">
                {activePack
                  ? `Inclut les dispositifs officiels (${activePack.financingWindows.map((w) => `${w.institution} ${w.windowCode}`).join(', ')}) et les programmes régionaux actifs 2026–${activePack.horizonYear}.`
                  : 'Retrouvez les guichets publics bonifiés, subventions intrants/équipements et fonds de garantie actifs.'}
              </p>
            </div>
          </div>
          <OpportunityList opportunities={prioritizedOpportunities} />
        </div>
      )}

      {/* Modal Demande de devis B2B */}
      <PartnerLeadModal organization={leadTargetOrg} onClose={() => setLeadTargetOrg(null)} />

      {/* Modal Candidature Partenaire Senior Pays */}
      <SeniorPartnerModal
        isOpen={seniorModalOpen}
        onClose={() => setSeniorModalOpen(false)}
        defaultCountry={activeCountryName || 'Bénin'}
      />
    </div>
  );
};

export default Directory;
