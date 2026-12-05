import React, { useState, useMemo } from 'react';
import { Opportunity } from '../../types/database';
import { Calculator, ExternalLink, Filter, MapPin } from 'lucide-react';

interface OpportunityListProps {
    opportunities: Opportunity[];
}

const OpportunityList: React.FC<OpportunityListProps> = ({ opportunities }) => {
    const [filterCountry, setFilterCountry] = useState<string>('');
    const [filterType, setFilterType] = useState<string>('');

    const filtered = useMemo(() => {
        return opportunities.filter(op => {
            if (filterCountry && !op.criteria.country?.includes(filterCountry)) return false;
            if (filterType && op.type !== filterType) return false;
            return true;
        });
    }, [opportunities, filterCountry, filterType]);

    const countries = Array.from(new Set(opportunities.flatMap(o => o.criteria.country || []))).sort();
    const types = Array.from(new Set(opportunities.map(o => o.type))).sort();

    return (
        <div className="space-y-6">
            {/* Filters */}
            <div className="flex flex-wrap gap-4 mb-6">
                <select
                    value={filterCountry}
                    onChange={(e) => setFilterCountry(e.target.value)}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-bold"
                >
                    <option value="">Tous les pays</option>
                    {countries.map(c => <option key={c} value={c}>{c}</option>)}
                </select>

                <select
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value)}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-bold"
                >
                    <option value="">Tous les types d'aides</option>
                    {types.map(t => (
                        <option key={t} value={t}>
                            {t === 'GRANT' ? 'Subvention (Don)' : t === 'LOAN' ? 'Prêt / Crédit' : t === 'TRAINING' ? 'Formation' : t === 'SUBSIDY' ? 'Intrants Subventionnés' : t}
                        </option>
                    ))}
                </select>
            </div>

            {/* List */}
            <div className="grid gap-6">
                {filtered.map((op) => (
                    <div key={op.id} className="premium-card p-6 border-slate-100 dark:border-slate-800 flex flex-col md:flex-row gap-6 hover:border-emerald-500 transition-colors group">
                        <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                                <span className={`text-xs font-black uppercase tracking-widest px-2 py-1 rounded-lg ${op.type === 'GRANT' ? 'bg-emerald-100 text-emerald-700' :
                                    op.type === 'LOAN' ? 'bg-blue-100 text-blue-700' :
                                        'bg-slate-100 text-slate-700'
                                    }`}>
                                    {op.type === 'GRANT' ? 'Don' : op.type === 'LOAN' ? 'Prêt' : op.type === 'TRAINING' ? 'Formation' : 'Subvention'}
                                </span>
                                {op.amount_range && (
                                    <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
                                        • 💰 {op.amount_range}
                                    </span>
                                )}
                            </div>

                            <h3 className="text-lg font-black text-slate-900 dark:text-white mb-1 group-hover:text-emerald-600 transition-colors">
                                {op.title}
                            </h3>
                            <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mb-3 block">
                                {op.provider}
                            </p>

                            <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed mb-4">
                                {op.description}
                            </p>

                            <div className="flex flex-wrap gap-2">
                                {op.criteria.crop?.map((c: string) => (
                                    <span key={c} className="text-xs font-bold bg-slate-50 dark:bg-slate-800 px-2 py-1 rounded border border-slate-100 dark:border-slate-700 text-slate-500">
                                        🌱 {c}
                                    </span>
                                ))}
                                {op.criteria.country?.map((c: string) => (
                                    <span key={c} className="text-xs font-bold bg-slate-50 dark:bg-slate-800 px-2 py-1 rounded border border-slate-100 dark:border-slate-700 text-slate-500">
                                        📍 {c}
                                    </span>
                                ))}
                            </div>
                        </div>

                        <div className="flex flex-col justify-center border-l border-slate-100 dark:border-slate-800 pl-6 gap-3">
                            {op.link ? (
                                <a href={op.link} target="_blank" rel="noopener noreferrer" className="btn-primary flex items-center gap-2 text-xs py-2 px-4 whitespace-nowrap">
                                    <span>Postuler</span>
                                    <ExternalLink className="h-3 w-3" />
                                </a>
                            ) : (
                                <button className="bg-slate-100 dark:bg-slate-800 text-slate-500 px-4 py-2 rounded-xl text-xs font-bold cursor-not-allowed">
                                    Au guichet
                                </button>
                            )}
                        </div>
                    </div>
                ))}
                {filtered.length === 0 && (
                    <div className="text-center p-8 text-slate-400 italic">
                        Aucune opportunité ne correspond à vos filtres.
                    </div>
                )}
            </div>
        </div>
    );
};

export default OpportunityList;
