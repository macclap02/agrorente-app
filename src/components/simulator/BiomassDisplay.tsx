import React from 'react';
import { Leaf, TrendingDown, MapPin, Truck, AlertTriangle, CheckCircle, Info } from 'lucide-react';
import { BiomassRecommendation } from '../../services/biomassService';
import { formatCurrency } from '../../utils/currencyUtils';

interface BiomassDisplayProps {
    recommendation: BiomassRecommendation;
}

const BiomassDisplay: React.FC<BiomassDisplayProps> = ({ recommendation }) => {
    if (!recommendation.source) return null;

    const {
        viable,
        source,
        transportCost,
        savings,
        costPerTon,
        chemicalFertilizerEquivalent,
        recommendations,
        warnings,
        alternativeSources
    } = recommendation;

    return (
        <div className={`premium-card p-6 ${viable ? 'bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-green-200 dark:border-green-800' : 'bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 border-amber-200 dark:border-amber-800'}`}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-3">
                    <div className={`p-3 rounded-xl ${viable ? 'bg-green-100 dark:bg-green-900/40' : 'bg-amber-100 dark:bg-amber-900/40'}`}>
                        <Leaf className={`h-6 w-6 ${viable ? 'text-green-600 dark:text-green-400' : 'text-amber-600 dark:text-amber-400'}`} />
                    </div>
                    <div>
                        <h4 className="text-sm font-black uppercase tracking-widest text-slate-900 dark:text-white">
                            Valorisation Biomasse
                        </h4>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                            {source.type === 'jacinthe' ? '🌿 Jacinthe d\'eau' : '🛒 Déchets de marché'} • {source.name}
                        </p>
                    </div>
                </div>

                {/* Viability Badge */}
                <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl ${viable ? 'bg-green-600 text-white' : 'bg-amber-600 text-white'}`}>
                    {viable ? (
                        <>
                            <CheckCircle className="h-4 w-4" />
                            <span className="text-xs font-black uppercase tracking-widest">Économiquement Viable</span>
                        </>
                    ) : (
                        <>
                            <AlertTriangle className="h-4 w-4" />
                            <span className="text-xs font-black uppercase tracking-widest">Attention : Coûts Élevés</span>
                        </>
                    )}
                </div>
            </div>

            {/* Products for Markets */}
            {source.type === 'marche' && source.products && (
                <div className="mb-6 p-4 bg-white/50 dark:bg-slate-800/50 rounded-xl border border-dashed border-emerald-300 dark:border-emerald-700">
                    <h5 className="text-xs font-black uppercase tracking-widest text-emerald-700 dark:text-emerald-400 mb-2">Biomasse récupérable sur ce site :</h5>
                    <div className="flex flex-wrap gap-2">
                        {source.products.map((p, i) => (
                            <span key={i} className="text-xs bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200 px-2 py-1 rounded-md font-bold">
                                {p}
                            </span>
                        ))}
                    </div>
                </div>
            )}

            {/* Key Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                    <div className="flex items-center gap-2 mb-2">
                        <MapPin className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Distance</p>
                    </div>
                    <p className="text-lg font-black text-slate-900 dark:text-white">
                        {transportCost?.distanceKm.toFixed(1)} km
                    </p>
                </div>

                <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                    <div className="flex items-center gap-2 mb-2">
                        <Truck className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Transport Total</p>
                    </div>
                    <p className="text-lg font-black text-slate-900 dark:text-white">
                        {formatCurrency(transportCost?.totalCost || 0)}
                    </p>
                </div>

                <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                    <div className="flex items-center gap-2 mb-2">
                        <Leaf className="h-4 w-4 text-green-600 dark:text-green-400" />
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Coût/Tonne</p>
                    </div>
                    <p className="text-lg font-black text-slate-900 dark:text-white">
                        {formatCurrency(costPerTon)}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        vs {formatCurrency(chemicalFertilizerEquivalent)} (NPK)
                    </p>
                </div>

                <div className={`p-4 rounded-xl border ${viable ? 'bg-green-100 dark:bg-green-900/40 border-green-200 dark:border-green-800' : 'bg-red-100 dark:bg-red-900/40 border-red-200 dark:border-red-800'}`}>
                    <div className="flex items-center gap-2 mb-2">
                        <TrendingDown className={`h-4 w-4 ${viable ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`} />
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Économie</p>
                    </div>
                    <p className={`text-lg font-black ${viable ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'}`}>
                        {savings > 0 ? '+' : ''}{formatCurrency(savings)}
                    </p>
                </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
                <div>
                    {/* Transport Details */}
                    {transportCost && (
                        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 h-full">
                            <h5 className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 mb-3">
                                Détail Logistique (Tricycle)
                            </h5>
                            <div className="grid grid-cols-3 gap-4 text-sm">
                                <div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase">Rotations</p>
                                    <p className="font-bold text-slate-900 dark:text-white">{transportCost.rotationsNeeded}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase">Jours estimés</p>
                                    <p className="font-bold text-slate-900 dark:text-white">{transportCost.daysNeeded}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase">Loc. Journalière</p>
                                    <p className="font-bold text-slate-900 dark:text-white">{formatCurrency(transportCost.tricycleRentalPerDay)}</p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <div className="space-y-4">
                    {/* Alternatives */}
                    {alternativeSources && alternativeSources.length > 0 && (
                        <div className="bg-slate-100 dark:bg-slate-800/80 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                            <h5 className="text-xs font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-2">Alternatives de proximité :</h5>
                            <div className="space-y-2">
                                {alternativeSources.map((alt, idx) => (
                                    <div key={idx} className="flex justify-between items-center text-xs">
                                        <span className="text-slate-700 dark:text-slate-300 font-bold">
                                            {alt.source.type === 'jacinthe' ? '🌿' : '🛒'} {alt.source.name}
                                        </span>
                                        <span className="text-slate-500 font-mono">{alt.distance.toFixed(1)} km</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <div className="mt-6 grid md:grid-cols-2 gap-6">
                {/* Recommendations */}
                {recommendations.length > 0 && (
                    <div className="space-y-2">
                        <h5 className="text-xs font-black uppercase tracking-widest text-green-700 dark:text-green-300 flex items-center gap-2">
                            <CheckCircle className="h-4 w-4" />
                            Plan d'Action
                        </h5>
                        {recommendations.map((rec, i) => (
                            <div key={i} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                                <span className="text-green-600 dark:text-green-400 shrink-0">•</span>
                                <p>{rec}</p>
                            </div>
                        ))}
                    </div>
                )}

                {/* Warnings */}
                {warnings.length > 0 && (
                    <div className="space-y-2">
                        <h5 className="text-xs font-black uppercase tracking-widest text-amber-700 dark:text-amber-300 flex items-center gap-2">
                            <AlertTriangle className="h-4 w-4" />
                            Points d'Attention
                        </h5>
                        {warnings.map((warn, i) => (
                            <div key={i} className="flex items-start gap-2 text-xs text-amber-700 dark:text-amber-300">
                                <span className="shrink-0">⚠️</span>
                                <p>{warn}</p>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Info Footer */}
            <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700 flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Info className="h-4 w-4 shrink-0 mt-0.5" />
                <p>
                    <strong>Expertise Agrorente :</strong> Base de valorisation biomasse Bénin 2026. L'analyse de rentabilité intègre les coûts de récolte et le delta logistique tricycle.
                </p>
            </div>
        </div>
    );
};

export default BiomassDisplay;
