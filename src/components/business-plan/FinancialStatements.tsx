import React from 'react';
import { BusinessPlan } from '../../services/businessPlanService';
import { formatCurrency } from '../../utils/currencyUtils';
import { BarChart3, TrendingUp, PieChart, Shield } from 'lucide-react';
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    PieChart as RePieChart,
    Pie,
    Cell
} from 'recharts';

interface FinancialStatementsProps {
    businessPlan: BusinessPlan;
}

export const FinancialStatements: React.FC<FinancialStatementsProps> = ({ businessPlan }) => {
    const { incomeStatement, cashFlow, ratios, scenarios } = businessPlan.financialStatements;

    // Données pour graphiques
    const profitChartData = incomeStatement.years.map(is => ({
        year: is.year,
        revenue: is.revenue,
        profit: is.netProfit,
        ebitda: is.ebitda
    }));

    const ratiosData = [
        { name: 'Marge Brute', value: ratios.grossMargin, color: '#10b981' },
        { name: 'Marge EBITDA', value: ratios.ebitdaMargin, color: '#3b82f6' },
        { name: 'Marge Nette', value: ratios.netMargin, color: '#8b5cf6' }
    ];

    return (
        <div className="space-y-8">
            {/* Compte de Résultat */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 shadow-xl border border-slate-100 dark:border-slate-800">
                <h3 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2 mb-6">
                    <BarChart3 className="h-6 w-6 text-emerald-600" />
                    Compte de Résultat Projeté (5 ans)
                </h3>

                <div className="overflow-x-auto mb-6">
                    <table className="w-full text-xs">
                        <thead>
                            <tr className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                                <th className="p-3 text-left">Année</th>
                                <th className="p-3 text-right">Revenus</th>
                                <th className="p-3 text-right">Charges</th>
                                <th className="p-3 text-right">EBITDA</th>
                                <th className="p-3 text-right">Bénéfice Net</th>
                                <th className="p-3 text-right">Marge Nette</th>
                            </tr>
                        </thead>
                        <tbody className="font-medium">
                            {incomeStatement.years.map((is, index) => {
                                const marginPct = is.revenue > 0 ? `${((is.netProfit / is.revenue) * 100).toFixed(1)}%` : '—';
                                return (
                                <tr key={is.year} className={`border-b border-slate-100 dark:border-slate-800 ${index % 2 === 0 ? 'bg-slate-50/30 dark:bg-slate-800/20' : ''
                                    }`}>
                                    <td className="p-3 font-bold">{is.year}</td>
                                    <td className="p-3 text-right">{formatCurrency(is.revenue)}</td>
                                    <td className="p-3 text-right">{formatCurrency(is.operatingCosts)}</td>
                                    <td className="p-3 text-right text-emerald-600">{formatCurrency(is.ebitda)}</td>
                                    <td className={`p-3 text-right font-bold ${is.netProfit >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>{formatCurrency(is.netProfit)}</td>
                                    <td className="p-3 text-right">{marginPct}</td>
                                </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {/* Graphique évolution */}
                <div className="h-64 bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={profitChartData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="year" />
                            <YAxis tickFormatter={(v) => `${Math.round(v / 1000000)}M`} />
                            <Tooltip formatter={(value: any) => formatCurrency(Number(value))} />
                            <Legend />
                            <Bar dataKey="revenue" fill="#3b82f6" name="Revenus" />
                            <Bar dataKey="profit" fill="#10b981" name="Bénéfice Net" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Ratios financiers */}
            <div className="grid md:grid-cols-2 gap-8">
                <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-xl border border-slate-100 dark:border-slate-800">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
                        <PieChart className="h-5 w-5 text-purple-600" />
                        Ratios Clés (%)
                    </h3>
                    <div className="h-48">
                        <ResponsiveContainer width="100%" height="100%">
                            <RePieChart>
                                <Pie
                                    data={ratiosData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={40}
                                    outerRadius={70}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {ratiosData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                </Pie>
                                <Tooltip formatter={(value: any) => `${Number(value).toFixed(1)}%`} />
                            </RePieChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="mt-4 space-y-2">
                        {ratiosData.map(ratio => (
                            <div key={ratio.name} className="flex justify-between text-xs">
                                <span className="text-slate-500">{ratio.name}</span>
                                <span className="font-bold" style={{ color: ratio.color }}>
                                    {ratio.value.toFixed(1)}%
                                </span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Scénarios */}
                <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-xl border border-slate-100 dark:border-slate-800">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
                        <Shield className="h-5 w-5 text-amber-600" />
                        Scénarios (Année 1)
                    </h3>
                    <div className="space-y-3">
                        <div className="flex justify-between items-center p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg">
                            <span className="text-sm font-bold text-emerald-800 dark:text-emerald-300">Optimiste</span>
                            <span className="text-sm font-black text-emerald-700 dark:text-emerald-400">
                                {formatCurrency(scenarios.optimistic.profit)}
                            </span>
                        </div>
                        <div className="flex justify-between items-center p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                            <span className="text-sm font-bold text-blue-800 dark:text-blue-300">Réaliste</span>
                            <span className="text-sm font-black text-blue-700 dark:text-blue-400">
                                {formatCurrency(scenarios.realistic.profit)}
                            </span>
                        </div>
                        <div className="flex justify-between items-center p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                            <span className="text-sm font-bold text-red-800 dark:text-red-300">Pessimiste</span>
                            <span className="text-sm font-black text-red-700 dark:text-red-400">
                                {formatCurrency(scenarios.pessimistic.profit)}
                            </span>
                        </div>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">
                        Optimiste : CA +15 %, Charges -5 % • Prudent : CA -20 %, Charges +10 %
                    </p>
                </div>
            </div>

            {/* Tableau de trésorerie */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 shadow-xl border border-slate-100 dark:border-slate-800">
                <h3 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2 mb-6">
                    <TrendingUp className="h-6 w-6 text-blue-600" />
                    Plan de Trésorerie Mensuel (Année 1)
                </h3>

                <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={cashFlow}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="month" />
                            <YAxis tickFormatter={(v) => `${Math.round(v / 1000000)}M`} />
                            <Tooltip formatter={(value: any) => formatCurrency(Number(value))} />
                            <Legend />
                            <Line type="monotone" dataKey="cumulative" stroke="#10b981" name="Trésorerie Cumulative" strokeWidth={2} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
};

export default FinancialStatements;