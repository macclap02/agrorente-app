import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ExternalLink, MapPin, Star, Award } from 'lucide-react';
import type { Organization } from '../../types/directory';

interface RecommendedProvidersProps {
  cropName: string;
  cropCategory?: string;
  userLocation?: { lat: number; lng: number };
  organizations: Organization[];
  loading?: boolean;
}

const RecommendedProviders: React.FC<RecommendedProvidersProps> = ({
  cropName,
  cropCategory,
  organizations,
  loading = false,
}) => {
  const navigate = useNavigate();
  const isLivestock = cropCategory === 'livestock';
  const isPisciculture = cropCategory === 'pisciculture';

  const relevantOrgs = organizations
    .filter((org) => {
      const typeLower = (org.type?.name || '').toLowerCase();
      const specNames = (org.specializations || []).map((s) => (s.specialization?.name || '').toLowerCase());

      if (isLivestock) {
        return (
          specNames.some((n) => n.includes('élevage') || n.includes('aliment') || n.includes('vétérinaire') || n.includes(cropName.toLowerCase())) ||
          typeLower.includes('intrant') ||
          typeLower.includes('coopérative') ||
          typeLower.includes('vétérinaire')
        );
      }
      if (isPisciculture) {
        return (
          specNames.some((n) => n.includes('pisciculture') || n.includes('aquaculture') || n.includes('alevin') || n.includes('aliment')) ||
          typeLower.includes('intrant') ||
          typeLower.includes('équipement')
        );
      }
      const hasRelevantSpec = specNames.some(
        (n) => n.includes('semence') || n.includes('plant') || n.includes(cropName.toLowerCase())
      );
      return (
        hasRelevantSpec ||
        typeLower.includes('semencier') ||
        typeLower.includes('pépini') ||
        typeLower.includes('intrant')
      );
    })
    .slice(0, 3);

  if (loading) {
    return (
      <div className="premium-card p-6 dark:bg-slate-900 dark:border-slate-800">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded w-3/4"></div>
          <div className="h-20 bg-slate-100 dark:bg-slate-800 rounded"></div>
        </div>
      </div>
    );
  }

  if (relevantOrgs.length === 0) {
    return null;
  }

  const introVerb = isLivestock ? 'démarrer en' : isPisciculture ? 'produire en' : 'cultiver';
  const adviceText = isLivestock
    ? 'Contactez plusieurs fournisseurs pour comparer la qualité des reproducteurs/poussins, des aliments et le suivi vétérinaire.'
    : isPisciculture
      ? 'Comparez la qualité des alevins calibrés, le taux de conversion des aliments extrudés et la fiabilité des équipements.'
      : 'Contactez plusieurs fournisseurs pour comparer les prix et la qualité certifiée des semences et plants.';

  return (
    <div className="premium-card p-6 bg-emerald-50/50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-900/30">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-black text-slate-900 dark:text-white uppercase tracking-tight">
          Fournisseurs & Acteurs Recommandés
        </h3>
        <button
          type="button"
          onClick={() => navigate('/directory')}
          className="text-sm font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
        >
          Voir tous
          <ExternalLink className="h-3 w-3" />
        </button>
      </div>

      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
        Pour {introVerb}{' '}
        <span className="font-bold text-emerald-700 dark:text-emerald-400">{cropName}</span>, nous recommandons ces acteurs :
      </p>

      <div className="space-y-3">
        {relevantOrgs.map((org) => (
          <div
            key={org.id}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                navigate(`/directory/${org.id}`);
              }
            }}
            onClick={() => navigate(`/directory/${org.id}`)}
            className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-100 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-700 hover:shadow-md transition-all cursor-pointer group"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h4 className="font-bold text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                    {org.name}
                  </h4>
                  {org.is_verified && (
                    <Award className="h-4 w-4 text-emerald-500 fill-emerald-50 dark:fill-emerald-900/30" />
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {org.location}
                  </div>
                  {org.distance && (
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                      À {org.distance < 1 ? '< 1' : Math.round(org.distance)} km
                    </span>
                  )}
                  <div className="flex items-center gap-1 text-amber-500">
                    <Star className="h-3 w-3 fill-amber-500" />
                    {org.rating?.toFixed(1) || 'N/A'}
                  </div>
                </div>
              </div>
              <ExternalLink className="h-4 w-4 text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors" />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-100 dark:border-blue-900/30">
        <p className="text-xs text-blue-800 dark:text-blue-300 font-medium">
          <span className="font-bold">Conseil :</span> {adviceText}
        </p>
      </div>
    </div>
  );
};

export default RecommendedProviders;
