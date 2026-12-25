import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Building2, Users, Banknote } from 'lucide-react';
import { useDirectory } from '../hooks/useDirectory';
import DirectoryFilters from '../components/directory/DirectoryFilters';
import DirectoryList from '../components/directory/DirectoryList';
import DirectorySearch from '../components/directory/DirectorySearch';
import OpportunityList from '../components/directory/OpportunityList';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { mockOpportunities } from '../data/opportunities';
import { useCountryPack } from '../context/CountryPackContext';

const Directory = () => {
  const { activePack } = useCountryPack();
  const [viewMode, setViewMode] = React.useState<'directory' | 'opportunities'>('directory');
  const {
    organizations,
    types,
    specializations,
    loading,
    error,
    filters,
    setFilters,
    searchQuery,
    setSearchQuery,
    userLocation,
  } = useDirectory();

  const prioritizedOpportunities = React.useMemo(() => {
    if (!activePack) return mockOpportunities;
    return [...mockOpportunities].sort((a, b) => {
      const aMatch = a.criteria?.country?.includes(activePack.countryName) ? 0 : 1;
      const bMatch = b.criteria?.country?.includes(activePack.countryName) ? 0 : 1;
      return aMatch - bMatch;
    });
  }, [activePack]);

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-20">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-4">
          <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">Annuaire & <span className="text-emerald-600">Opportunités</span></h1>
          <p className="text-slate-600 dark:text-slate-400 max-w-2xl text-lg font-medium">
            Connectez-vous avec des partenaires certifiés ou trouvez des financements pour vos projets agricoles.
          </p>
        </div>
        <Link
          to="/directory/register"
          className="bg-slate-900 dark:bg-emerald-600 text-white px-6 py-3 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center gap-3 hover:bg-slate-800 dark:hover:bg-emerald-500 transition-all shadow-xl shadow-slate-200 dark:shadow-none shrink-0"
        >
          <Building2 className="h-4 w-4" />
          Vous êtes un Professionnel ?
        </Link>
      </header>

      {/* Segmented Control - Tabs iOS Style */}
      <SegmentedControl
        options={[
          { 
            value: 'directory', 
            label: 'Partenaires & Experts',
            icon: <Users className="w-4 h-4" />,
            badge: organizations.length
          },
          { 
            value: 'opportunities', 
            label: 'Subventions',
            icon: <Banknote className="w-4 h-4" />,
            badge: mockOpportunities.length
          },
        ]}
        value={viewMode}
        onChange={(value) => setViewMode(value as 'directory' | 'opportunities')}
        size="md"
        className="mb-4"
      />

      {viewMode === 'directory' ? (
        <>
          <div className="premium-card p-2 overflow-hidden dark:bg-slate-900 dark:border-slate-800">
            <DirectorySearch
              value={searchQuery}
              onChange={setSearchQuery}
            />
          </div>

          <div className="grid lg:grid-cols-4 gap-8">
            <div className="lg:col-span-1">
              <div className="sticky top-24">
                <DirectoryFilters
                  types={types}
                  specializations={specializations}
                  filters={filters}
                  onFilterChange={setFilters}
                  userLocation={userLocation}
                />
              </div>
            </div>

            <div className="lg:col-span-3">
              {error ? (
                <div className="premium-card p-6 bg-red-50 border-red-100 text-red-700 flex items-center space-x-3">
                  <AlertCircle className="h-5 w-5" />
                  <span className="font-medium">{error}</span>
                </div>
              ) : (
                <DirectoryList
                  organizations={organizations}
                  loading={loading}
                />
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="animate-slideUp">
          <div className="mb-6 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 p-4 rounded-2xl flex gap-3">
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
    </div>
  );
};

export default Directory;