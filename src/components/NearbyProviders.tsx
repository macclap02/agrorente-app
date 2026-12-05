import React from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, ExternalLink, Star, Award } from 'lucide-react';
import type { Organization } from '../types/directory';
import { formatDistance } from '../utils/distanceCalculator';

interface NearbyProvidersProps {
    landProfileName: string;
    landLocation: { lat: number; lng: number };
    organizations: Organization[];
    loading?: boolean;
}

const NearbyProviders: React.FC<NearbyProvidersProps> = ({
    landProfileName,
    landLocation,
    organizations,
    loading = false
}) => {
    const navigate = useNavigate();

    // Filtrer et trier les organisations les plus proches
    const nearbyOrgs = organizations
        .filter(org => org.distance !== undefined && org.distance < 200) // Moins de 200 km
        .slice(0, 5); // Limiter à 5 recommandations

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

    if (nearbyOrgs.length === 0) {
        return (
            <div className="premium-card p-6 bg-slate-50 dark:bg-slate-900 border-slate-100 dark:border-slate-800">
                <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tight mb-2">
                    🏘️ Acteurs Locaux
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    Aucun acteur trouvé à proximité de <span className="font-bold">{landProfileName}</span>.
                </p>
                <button
                    onClick={() => navigate('/directory')}
                    className="mt-4 text-sm font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
                >
                    Explorer l'annuaire complet
                    <ExternalLink className="h-3 w-3" />
                </button>
            </div>
        );
    }

    return (
        <div className="premium-card p-6 bg-emerald-50/30 dark:bg-emerald-900/10 border-emerald-100 dark:border-emerald-900/30">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tight">
                    🏘️ Acteurs Locaux
                </h3>
                <button
                    onClick={() => navigate('/directory')}
                    className="text-sm font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
                >
                    Voir tous
                    <ExternalLink className="h-3 w-3" />
                </button>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                Acteurs agricoles à proximité de <span className="font-bold text-emerald-700 dark:text-emerald-400">{landProfileName}</span> :
            </p>

            <div className="space-y-3">
                {nearbyOrgs.map((org) => (
                    <div
                        key={org.id}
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
                                    {org.is_premium && (
                                        <span className="bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 text-xs font-black uppercase px-1.5 py-0.5 rounded">
                                            Elite
                                        </span>
                                    )}
                                </div>
                                <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                                    <div className="flex items-center gap-1">
                                        <MapPin className="h-3 w-3" />
                                        {org.location}
                                    </div>
                                    {org.distance && (
                                        <span className="text-emerald-600 dark:text-emerald-400 font-black">
                                            À {formatDistance(org.distance)}
                                        </span>
                                    )}
                                    {org.rating && (
                                        <div className="flex items-center gap-1 text-amber-500">
                                            <Star className="h-3 w-3 fill-amber-500" />
                                            {org.rating.toFixed(1)}
                                        </div>
                                    )}
                                </div>
                            </div>
                            <ExternalLink className="h-4 w-4 text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors" />
                        </div>
                    </div>
                ))}
            </div>

            <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-100 dark:border-blue-900/30">
                <p className="text-xs text-blue-800 dark:text-blue-300 font-medium">
                    💡 <span className="font-bold">Astuce :</span> Travailler avec des acteurs locaux réduit les coûts de transport et facilite le suivi de votre exploitation.
                </p>
            </div>
        </div>
    );
};

export default NearbyProviders;
