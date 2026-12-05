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

const Directory = () => {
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
          <div className="mb-6 bg-blue-50 border border-blue-100 p-4 rounded-xl flex gap-3">
            <div className="bg-blue-100 p-2 rounded-lg h-fit">
              <AlertCircle className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <h3 className="font-bold text-blue-800 text-sm">Base de données en construction</h3>
              <p className="text-xs text-blue-600 mt-1">
                Nous recensons actuellement les opportunités pour 2025/2026. Si vous connaissez une subvention, contactez-nous pour l'ajouter.
              </p>
            </div>
          </div>
          <OpportunityList opportunities={mockOpportunities} />
        </div>
      )}
    </div>
  );
};

export default Directory;