import React from 'react';
import { BusinessPlan } from '../../services/businessPlanService';
import { formatCurrency } from '../../utils/currencyUtils';
import { TrendingUp, AlertTriangle, CheckCircle, DollarSign, Calendar, Shield } from 'lucide-react';

interface ExecutiveSummaryProps {
    businessPlan: BusinessPlan;
}

export const ExecutiveSummary: React.FC<ExecutiveSummaryProps> = ({ businessPlan }) => {
    const summary = businessPlan.executiveSummary;

    const metrics = [
        {
            label: 'ROI Projeté',
            value: `${summary.projectedROI.toFixed(1)}%`,
            icon: TrendingUp,
            color: 'text-emerald-600',
            bg: 'bg-emerald-50'
        },
        {
            label: 'Délai Retour',
            value: `${summary.paybackPeriod} mois`,
            icon: Calendar,
            color: 'text-blue-600',
            bg: 'bg-blue-50'
        },
        {
            label: 'Investissement Total',
            value: formatCurrency(summary.investmentRequired),
            icon: DollarSign,
            color: 'text-purple-600',
            bg: 'bg-purple-50'
        },
        {
            label: 'Point Mort',
            value: `${summary.breakEvenQuantity.toLocaleString()} kg`,
            icon: AlertTriangle,
            color: 'text-amber-600',
            bg: 'bg-amber-50'
        }
    ];

    return (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 shadow-xl border border-slate-100 dark:border-slate-800">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                        Executive Summary
                    </h2>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">
                        Synthèse financière et recommandations stratégiques
                    </p>
                </div>
                <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl ${summary.riskLevel === 'LOW' ? 'bg-emerald-100 text-emerald-700' :
                    summary.riskLevel === 'MEDIUM' ? 'bg-amber-100 text-amber-700' :
                        'bg-red-100 text-red-700'
                    }`}>
                    <Shield className="h-4 w-4" />
                    <span className="text-xs font-black uppercase tracking-widest">
                        Risque {summary.riskLevel}
                    </span>
                </div>
            </div>

            {/* Métriques clés */}
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                {metrics.map((metric, index) => (
                    <div key={index} className={`${metric.bg} dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700`}>
                        <div className="flex items-center gap-3 mb-3">
                            <metric.icon className={`h-6 w-6 ${metric.color}`} />
                            <p className="text-xs font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
                                {metric.label}
                            </p>
                        </div>
                        <p className={`text-2xl font-black ${metric.color.replace('50', '900')}`}>
                            {metric.value}
                        </p>
                    </div>
                ))}
            </div>

            {/* Structure de financement */}
            <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-6 mb-6">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-emerald-600" />
                    Structure de Financement Recommandée
                </h3>

                <div className="grid md:grid-cols-3 gap-4">
                    <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                        <p className="text-xs font-black uppercase text-slate-500 dark:text-slate-400 mb-2">Apport Propre</p>
                        <p className="text-lg font-bold text-emerald-600">{formatCurrency(summary.ownContribution)}</p>
                        <p className="text-xs text-slate-400 mt-1">
                            {businessPlan.technicalMetadata.timeToHarvestMonths > 12 ? '45% minimum exigé (Arboriculture)' : '30% minimum recommandé'}
                        </p>
                    </div>

                    <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                        <p className="text-xs font-black uppercase text-slate-500 dark:text-slate-400 mb-2">Prêt Bancaire</p>
                        <p className="text-lg font-bold text-blue-600">{formatCurrency(summary.loanAmount)}</p>
                        <p className="text-xs text-slate-400 mt-1">
                            Taux 5-7% / 5-7 ans
                            {businessPlan.technicalMetadata.timeToHarvestMonths > 12 && 
                                ` (+ Différé ${businessPlan.technicalMetadata.timeToHarvestMonths} mois)`
                            }
                        </p>
                    </div>

                    <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                        <p className="text-xs font-black uppercase text-slate-500 dark:text-slate-400 mb-2">Fonds de Roulement</p>
                        <p className="text-lg font-bold text-purple-600">{formatCurrency(summary.workingCapital)}</p>
                        <p className="text-xs text-slate-400 mt-1">Stock + débiteurs</p>
                    </div>
                </div>
            </div>

            {/* Avantages fiscaux */}
            {summary.taxIncentives.length > 0 && (
                <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl p-6 border border-emerald-100 dark:border-emerald-800/30">
                    <h3 className="text-lg font-bold text-emerald-900 dark:text-emerald-300 mb-4 flex items-center gap-2">
                        <CheckCircle className="h-5 w-5 text-emerald-600" />
                        Avantages Fiscaux Disponibles
                    </h3>
                    <ul className="space-y-2">
                        {summary.taxIncentives.map((incentive, index) => (
                            <li key={index} className="flex items-start gap-2 text-sm text-emerald-800 dark:text-emerald-200">
                                <span className="text-emerald-600 mt-0.5">✓</span>
                                <span>{incentive}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {/* Disclaimer */}
            <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400 flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                    Les projections sont basées sur les données actuelles du marché et les conditions météorologiques moyennes.
                    Les résultats réels peuvent varier. Validez avec votre conseiller financier local.
                </p>
            </div>
        </div>
    );
};

// Export par défaut pour usage direct
export default ExecutiveSummary;