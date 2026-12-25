import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import type { SimResult } from '../../types/simulator';
import { BusinessPlan, BusinessPlanService } from '../../services/businessPlanService';
import ExecutiveSummary from './ExecutiveSummary';
import { FinancialStatements } from './FinancialStatements';
import { formatCurrency } from '../../utils/currencyUtils';
import { FileDown, Loader2, AlertTriangle, TrendingUp, Shield, BookOpen, Lock, Crown, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { canExportExcel, canExportPDF } from '../../utils/premium';
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer
} from 'recharts';
import { generateBusinessPlanPDF } from '../../utils/businessPlanPDF';
import { generateBusinessPlanExcel } from '../../utils/businessPlanExcel';
import { crops } from '../../data/crops';
import { Leaf } from 'lucide-react';
import { MachineryBrokerageModal } from '../brokerage/MachineryBrokerageModal';
import { ExpertConsultingReport } from './ExpertConsultingReport';
import { PublicFinancingCard } from './PublicFinancingCard';

interface BusinessPlanDashboardProps {
    result: SimResult;
    location: string;
    country: string;
    mode?: 'simple' | 'detailed';
}

const CropPresentation: React.FC<{ result: SimResult, businessPlan: BusinessPlan }> = ({ result, businessPlan }) => {
    const cropData = crops.find(c => c.id === result.cropId);
    if (!cropData) return null;

    return (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 shadow-xl border border-slate-100 dark:border-slate-800 mb-8 animate-fadeIn">
            <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mb-6 flex items-center gap-2">
                <Leaf className="h-6 w-6 text-emerald-600" />
                Présentation de la Culture & Analyse de Marché
            </h2>
            
            <div className="grid md:grid-cols-3 gap-8">
                {/* Image and Description */}
                <div className="col-span-1 space-y-4">
                    <img src={cropData.image} alt={cropData.name} className="w-full h-48 object-cover rounded-2xl" />
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white">{cropData.name}</h3>
                    <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                        {cropData.detailedDescription || cropData.description}
                    </p>
                </div>
                
                {/* Coherence & Soil */}
                <div className="col-span-1 space-y-4">
                    <h4 className="text-sm font-black uppercase tracking-widest text-slate-500 mb-2">
                        {result.isPisciculture ? 'Faisabilité Aquacole & Synergies' : result.isLivestock ? 'Faisabilité Zoo-Économique & Sol' : 'Cohérence Pédoclimatique'}
                    </h4>
                    <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700 h-full">
                        <div className="flex justify-between items-center mb-3">
                            <span className="text-xs text-slate-500 font-bold uppercase">
                                {result.isPisciculture ? 'Score Aquacole' : result.isLivestock ? 'Score Élevage' : 'Score de viabilité'}
                            </span>
                            <span className={`px-2 py-1 rounded text-xs font-black ${businessPlan.compatibilityAnalysis.verdict === 'incompatible' ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600'}`}>
                                {businessPlan.compatibilityAnalysis.overallScore}%
                            </span>
                        </div>
                        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                            {businessPlan.compatibilityAnalysis.explanationText.replace(/\*\*/g, '')}
                        </p>
                    </div>
                </div>
                
                {/* Market Potential */}
                <div className="col-span-1 space-y-4">
                    <h4 className="text-sm font-black uppercase tracking-widest text-slate-500 mb-2">Marché Potentiel</h4>
                    <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-4 h-full">
                        {businessPlan.marketAnalysis.distributionChannels.slice(0,2).map((c, i) => (
                            <div key={i} className="flex flex-col">
                                <span className="text-xs font-black text-slate-500 uppercase tracking-widest">Canal {c.channel}</span>
                                <span className="text-sm text-slate-900 dark:text-white font-medium mt-1">{c.recommendation}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export const PremiumBusinessPlan: React.FC<BusinessPlanDashboardProps> = ({
    result,
    location,
    country,
    mode = 'detailed'
}) => {
    const { user } = useAuth();
    const hasPdfAccess = canExportPDF(user);
    const hasExcelAccess = canExportExcel(user);
    const [businessPlan, setBusinessPlan] = useState<BusinessPlan | null>(null);
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState<'PDF' | 'EXCEL' | null>(null);
    const [upgradePrompt, setUpgradePrompt] = useState<'PDF' | 'EXCEL' | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isBrokerageModalOpen, setIsBrokerageModalOpen] = useState(false);

    useEffect(() => {
        const generatePlan = async () => {
            try {
                setLoading(true);
                const plan = await BusinessPlanService.generateBusinessPlan(result, location, country);
                setBusinessPlan(plan);
            } catch (err) {
                setError('Erreur lors de la génération du business plan');
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        generatePlan();
    }, [result, location, country]);

    const handleExport = async (type: 'PDF' | 'EXCEL') => {
        if (!businessPlan) return;

        if (type === 'PDF' && !hasPdfAccess) {
            setUpgradePrompt('PDF');
            return;
        }
        if (type === 'EXCEL' && !hasExcelAccess) {
            setUpgradePrompt('EXCEL');
            return;
        }

        setUpgradePrompt(null);
        setExporting(type);
        try {
            if (type === 'PDF') {
                await generateBusinessPlanPDF(businessPlan, location);
            } else {
                await generateBusinessPlanExcel(businessPlan, location);
            }
        } catch (err) {
            console.error('Export error:', err);
            alert('Erreur lors de l\'export');
        } finally {
            setExporting(null);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
                <span className="ml-3 text-slate-600 dark:text-slate-400">
                    Génération du business plan en cours...
                </span>
            </div>
        );
    }

    if (error || !businessPlan) {
        return (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-6">
                <div className="flex items-center gap-3">
                    <AlertTriangle className="h-6 w-6 text-red-600" />
                    <div>
                        <p className="font-bold text-red-900 dark:text-red-300">Erreur</p>
                        <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-fadeIn">
            {/* Header */}
            <div className="bg-gradient-to-r from-emerald-600 to-teal-500 rounded-3xl p-6 sm:p-8 text-white shadow-2xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-black tracking-tight">
                            Business Plan Premium
                        </h1>
                        <p className="text-emerald-100 mt-2">
                            Analyse agro-économique complète | {location} | {country}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <button
                            type="button"
                            onClick={() => handleExport('PDF')}
                            disabled={exporting === 'PDF'}
                            className={`backdrop-blur-sm px-5 py-3 rounded-xl font-bold text-sm uppercase tracking-widest flex items-center gap-2 transition-all disabled:opacity-50 ${
                                hasPdfAccess
                                    ? 'bg-white/20 hover:bg-white/30 text-white'
                                    : 'bg-slate-900/40 hover:bg-slate-900/60 text-amber-200 border border-amber-300/40'
                            }`}
                        >
                            {hasPdfAccess ? <FileDown className="h-5 w-5" /> : <Lock className="h-4 w-4 text-amber-300" />}
                            {exporting === 'PDF' ? 'Génération...' : hasPdfAccess ? 'PDF Bancable' : 'PDF (Premium)'}
                        </button>
                        <button
                            type="button"
                            onClick={() => handleExport('EXCEL')}
                            disabled={exporting === 'EXCEL'}
                            className={`backdrop-blur-sm px-5 py-3 rounded-xl font-bold text-sm uppercase tracking-widest flex items-center gap-2 transition-all disabled:opacity-50 ${
                                hasExcelAccess
                                    ? 'bg-white/20 hover:bg-white/30 text-white'
                                    : 'bg-slate-900/40 hover:bg-slate-900/60 text-purple-200 border border-purple-300/40'
                            }`}
                        >
                            {hasExcelAccess ? <FileDown className="h-5 w-5" /> : <Lock className="h-4 w-4 text-purple-300" />}
                            {exporting === 'EXCEL' ? 'Génération...' : hasExcelAccess ? 'Excel (7 onglets)' : 'Excel (Investisseur)'}
                        </button>
                    </div>
                </div>

                {upgradePrompt && (
                    <div className="mt-5 p-4 rounded-2xl bg-slate-950/75 border border-white/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-start gap-3">
                            <Crown className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                            <div className="text-sm">
                                <p className="font-black text-white">
                                    {upgradePrompt === 'PDF'
                                        ? 'Export Rapport PDF Bancable (9 sections) réservé aux abonnés'
                                        : 'Export Classeur Excel Financier (7 onglets) réservé au Pack Investisseur'}
                                </p>
                                <p className="text-emerald-100/90 text-xs mt-1">
                                    {upgradePrompt === 'PDF'
                                        ? 'Téléchargez votre dossier bancable complet (compte de résultat 5 ans, trésorerie, amortissements, DSCR, TRI/VAN) dès le Pass Campagne (2 000 FCFA) ou en illimité avec le Pack Exploitant (9 900 FCFA/an).'
                                        : 'Obtenez le modèle Excel éditable sur 7 onglets (Hypothèses, CAPEX, Amortissements, Compte de Résultat, Trésorerie, Scénarios, Ratios bancaires) avec le Pack Investisseur (49 000 FCFA/an).'}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            <Link
                                to="/premium"
                                className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs uppercase tracking-wider transition-colors"
                            >
                                Débloquer maintenant
                            </Link>
                            <button
                                type="button"
                                onClick={() => setUpgradePrompt(null)}
                                aria-label="Fermer l'alerte export"
                                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {mode === 'simple' ? (
                <div className="space-y-8 animate-fadeIn">
                    <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 shadow-xl border border-emerald-100 dark:border-emerald-800">
                        <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-6 text-center">
                            Résumé Financier Essentiel
                        </h2>
                        
                        <div className="grid md:grid-cols-2 gap-6 mb-8">
                            {(() => {
                                const cropData = crops.find(c => c.id === result.cropId);
                                const isLongCycle = cropData?.category === 'perennial' || (cropData?.minInvestmentHorizon && cropData.minInvestmentHorizon > 1);
                                const yearOneRevenue = businessPlan.financialStatements.incomeStatement.years[0].revenue;
                                return (
                                    <div className="bg-emerald-50 dark:bg-emerald-900/20 p-6 rounded-2xl border border-emerald-200 dark:border-emerald-800 text-center overflow-hidden">
                                        {isLongCycle && yearOneRevenue === 0 ? (
                                            <>
                                                <p className="text-sm font-bold text-amber-700 dark:text-amber-400 uppercase tracking-widest mb-2">Phase de Croissance (An 1)</p>
                                                <p className="text-2xl font-black text-slate-900 dark:text-white break-words">Mise en place</p>
                                                <p className="text-xs text-amber-600 mt-1">Première récolte : <strong>{cropData?.keyPoints?.timeToFirstHarvest || 'voir détails'}</strong></p>
                                            </>
                                        ) : (
                                            <>
                                                <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-widest mb-2">Chiffre d'Affaires Potentiel (An 1)</p>
                                                <p className="text-4xl font-black text-slate-900 dark:text-white break-words min-w-0">
                                                    {formatCurrency(yearOneRevenue)}
                                                </p>
                                            </>
                                        )}
                                    </div>
                                );
                            })()}
                            <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-2xl border border-blue-200 dark:border-blue-800 text-center overflow-hidden">
                                <p className="text-sm font-bold text-blue-700 dark:text-blue-400 uppercase tracking-widest mb-2">Investissement Initial Requis</p>
                                <p className="text-4xl font-black text-slate-900 dark:text-white break-words min-w-0">
                                    {formatCurrency(businessPlan.executiveSummary.investmentRequired)}
                                </p>
                            </div>
                        </div>


                        <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2">
                            <TrendingUp className="h-5 w-5 text-emerald-600" />
                            Projection sur 5 ans
                        </h3>
                        <div className="h-64 bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={businessPlan.financialStatements.incomeStatement.years.map((y, i) => ({
                                    year: `Année ${i + 1}`,
                                    revenue: y.revenue,
                                    profit: y.netProfit
                                }))}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="year" />
                                    <YAxis tickFormatter={(val) => `${(val / 1000000).toFixed(1)}M`} />
                                    <Tooltip formatter={(value: number) => formatCurrency(value)} />
                                    <Line type="monotone" name="Chiffre d'Affaires" dataKey="revenue" stroke="#10b981" strokeWidth={3} />
                                    <Line type="monotone" name="Profit Net" dataKey="profit" stroke="#3b82f6" strokeWidth={3} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* COMPARATEUR BANCABILITÉ PROGRAMME NATIONAL (FNDA / MIFA / DER) */}
                    <PublicFinancingCard businessPlan={businessPlan} location={location} />

                    {/* RAPPORT CONSULTING EXPERT : FISCALITÉ, IOT & MACHINISME AGRICOLE */}
                    <ExpertConsultingReport
                        result={result}
                        businessPlan={businessPlan}
                        location={location}
                        country={country}
                        onOpenBrokerageModal={() => setIsBrokerageModalOpen(true)}
                    />

                    {/* Modal de Courtage Machinisme & Chambres Froides */}
                    <MachineryBrokerageModal
                        isOpen={isBrokerageModalOpen}
                        onClose={() => setIsBrokerageModalOpen(false)}
                        preselectedAreaHa={result.area ?? result.areaHectares ?? 5}
                        cropId={result.cropId}
                        isLivestock={result.isLivestock}
                        isPisciculture={result.isPisciculture}
                        country={country}
                    />
                </div>
            ) : (
                <>
                    {/* Crop Presentation (New requirement) */}
                    <CropPresentation result={result} businessPlan={businessPlan} />

                    {/* Executive Summary */}
                    <ExecutiveSummary businessPlan={businessPlan} />

                    {/* Comparateur Bancabilité Programme National (FNDA / MIFA / DER) */}
                    <PublicFinancingCard businessPlan={businessPlan} location={location} />

            {/* Project Overview (New) */}
            <div className="grid md:grid-cols-2 gap-8">
                <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 shadow-xl border border-slate-100 dark:border-slate-800">
                    <h2 className="text-xl font-black text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                        <BookOpen className="h-6 w-6 text-emerald-600" />
                        Détails Techniques du Projet
                    </h2>
                    <div className="space-y-6">
                        <div className="flex justify-between border-b pb-3 dark:border-slate-800">
                            <span className="text-slate-500 font-bold uppercase text-xs">Variété Ciblée</span>
                            <span className="font-black text-slate-900 dark:text-white">{result.cropVariant}</span>
                        </div>
                        <div className="flex justify-between border-b pb-3 dark:border-slate-800">
                            <span className="text-slate-500 font-bold uppercase text-xs">Première Récolte Attendue</span>
                            <span className="font-black text-emerald-600 uppercase">{result.harvestDate}</span>
                        </div>
                        <div className="space-y-2">
                            <span className="text-slate-500 font-bold uppercase text-xs">Plan de Préparation</span>
                            <ul className="grid grid-cols-1 gap-2 mt-2">
                                {(result.preparationPlan || []).map((step, i) => (
                                    <li key={i} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                                        <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></div>
                                        {step}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>

                <div className="bg-emerald-900 text-white rounded-3xl p-8 shadow-xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-8 opacity-10">
                        <TrendingUp className="h-32 w-32" />
                    </div>
                    <h2 className="text-xl font-black mb-6 flex items-center gap-2 relative z-10">
                        <Shield className="h-6 w-6 text-emerald-400" />
                        Modèle d'Exploitation
                    </h2>
                    <div className="space-y-4 relative z-10">
                        <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20">
                            <p className="text-xs font-bold text-emerald-300 uppercase tracking-widest mb-1">Stratégie choisie</p>
                            <h3 className="text-xl font-black uppercase">
                                {result.employmentModel === 'self_managed' ? '🧑‍🌾 Propriétaire Exploitant (Gestion Directe)' :
                                    result.employmentModel === 'metayage' ? '🤝 Métayage (Partage 50/50)' :
                                        result.employmentModel === 'resident_subsistence' ? '🏡 Résident + Subsistance (70/30)' : '⚒️ Salariat Encadré (Tiers)'}
                            </h3>
                        </div>
                        <p className="text-sm text-emerald-100 italic leading-relaxed">
                            {result.employmentModelDetails?.rationale}
                        </p>
                        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/10">
                            <div>
                                <p className="text-xs font-bold text-emerald-300 uppercase">Rentabilité</p>
                                <p className="font-black text-white">{result.employmentModelDetails?.profitability.toUpperCase()}</p>
                            </div>
                            <div>
                                <p className="text-xs font-bold text-emerald-300 uppercase">Risque Financier</p>
                                <p className="font-black text-white">{result.employmentModelDetails?.risk.toUpperCase()}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* V3 Engine Scientific Data */}
            {result.v3EngineMetrics && (
                <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 shadow-xl border border-indigo-100 dark:border-indigo-900/50">
                    <h2 className="text-xl font-black text-indigo-900 dark:text-indigo-400 mb-6 flex items-center gap-2">
                        <BookOpen className="h-6 w-6 text-indigo-600" />
                        Variables Scientifiques & Stress (Moteur V3)
                    </h2>
                    
                    <div className="grid md:grid-cols-3 gap-6">
                        <div className="bg-indigo-50 dark:bg-indigo-900/20 p-5 rounded-2xl border border-indigo-100 dark:border-indigo-800">
                            <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-widest mb-2">
                                Valeur à Risque (VaR 95%)
                            </p>
                            <p className="text-2xl font-black text-slate-900 dark:text-white">
                                {formatCurrency(result.v3EngineMetrics.valueAtRisk95)}
                            </p>
                            <p className="text-xs text-slate-500 mt-1">Perte maximale estimée sur 95% des scénarios Monte-Carlo</p>
                        </div>
                        <div className="bg-orange-50 dark:bg-orange-900/20 p-5 rounded-2xl border border-orange-100 dark:border-orange-800">
                            <p className="text-xs font-bold text-orange-600 dark:text-orange-400 uppercase tracking-widest mb-2">
                                Stress Thermique
                            </p>
                            <p className="text-2xl font-black text-slate-900 dark:text-white">
                                -{result.v3EngineMetrics.yieldReductionDueToThermalStressPercent}%
                            </p>
                            <p className="text-xs text-slate-500 mt-1">Perte de rendement due aux extrêmes de température (GDD)</p>
                        </div>
                        <div className="bg-blue-50 dark:bg-blue-900/20 p-5 rounded-2xl border border-blue-100 dark:border-blue-800">
                            <p className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest mb-2">
                                Stress Hydrique
                            </p>
                            <p className="text-2xl font-black text-slate-900 dark:text-white">
                                -{result.v3EngineMetrics.yieldReductionDueToWaterStressPercent}%
                            </p>
                            <p className="text-xs text-slate-500 mt-1">Perte de rendement due à la sécheresse (Bilan ETR/ETP)</p>
                        </div>
                    </div>

                    {Object.keys(result.v3EngineMetrics.personaMetrics).length > 0 && (
                        <div className="mt-8">
                            <h3 className="font-bold text-slate-700 dark:text-slate-300 mb-4 uppercase text-xs tracking-widest">
                                Évaluation détaillée du Profil
                            </h3>
                            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                                {Object.entries(result.v3EngineMetrics.personaMetrics).map(([key, val], idx) => (
                                    <div key={idx} className="border-l-4 border-indigo-500 pl-4 py-1">
                                        <p className="text-xs uppercase font-bold text-slate-500 mb-1">{key}</p>
                                        <p className="text-sm font-black text-slate-900 dark:text-white">{String(val)}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Market Analysis */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 shadow-xl border border-slate-100 dark:border-slate-800">
                <h2 className="text-xl font-black text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                    <TrendingUp className="h-6 w-6 text-blue-600" />
                    Analyse de Marché & Positionnement
                </h2>
                <div className="grid md:grid-cols-2 gap-6">
                    <div>
                        <h3 className="font-bold text-slate-700 dark:text-slate-300 mb-3">Tendance Prix (12 mois)</h3>
                        <div className="h-48 bg-slate-50 dark:bg-slate-800/50 rounded-lg p-4">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={businessPlan.marketAnalysis.priceTrend.months.map((m, i) => ({
                                    month: m,
                                    price: businessPlan.marketAnalysis.priceTrend.prices[i]
                                }))}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="month" />
                                    <YAxis />
                                    <Tooltip formatter={(value: number | string) => `${value} FCFA/kg`} />
                                    <Line type="monotone" dataKey="price" stroke="#3b82f6" strokeWidth={2} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                    <div>
                        <h3 className="font-bold text-slate-700 dark:text-slate-300 mb-3">Canaux de Distribution</h3>
                        <div className="space-y-3">
                            {businessPlan.marketAnalysis.distributionChannels.map((channel, index) => (
                                <div key={index} className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-lg">
                                    <div className="flex justify-between items-start mb-2">
                                        <span className="font-bold text-slate-900 dark:text-white">{channel.channel}</span>
                                        <span className="text-sm text-slate-500">Marge: {channel.margin * 100}%</span>
                                    </div>
                                    <p className="text-xs text-slate-600 dark:text-slate-400">{channel.recommendation}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* RAPPORT CONSULTING EXPERT : FISCALITÉ, IOT & MACHINISME AGRICOLE */}
            <ExpertConsultingReport
                result={result}
                businessPlan={businessPlan}
                location={location}
                country={country}
                onOpenBrokerageModal={() => setIsBrokerageModalOpen(true)}
            />

            {/* Modal de Courtage Machinisme & Chambres Froides */}
            <MachineryBrokerageModal
                isOpen={isBrokerageModalOpen}
                onClose={() => setIsBrokerageModalOpen(false)}
                preselectedAreaHa={result.area ?? result.areaHectares ?? 5}
                cropId={result.cropId}
                isLivestock={result.isLivestock}
                isPisciculture={result.isPisciculture}
                country={country}
            />

            {/* Financial Statements */}
            <FinancialStatements businessPlan={businessPlan} />

            {/* Risk Assessment */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 shadow-xl border border-slate-100 dark:border-slate-800">
                <h2 className="text-xl font-black text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                    <Shield className="h-6 w-6 text-amber-600" />
                    Analyse des Risques & Mitigation
                </h2>
                <div className="grid md:grid-cols-2 gap-6">
                    <div>
                        <h3 className="font-bold text-slate-700 dark:text-slate-300 mb-4">Matrice des Risques</h3>
                        <div className="space-y-3">
                            {businessPlan.riskAssessment.riskMatrix.map((risk, index) => (
                                <div key={index} className="flex items-start gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                                    <div className={`h-3 w-3 rounded-full mt-1.5 ${risk.probability === 'HIGH' ? 'bg-red-500' :
                                        risk.probability === 'MEDIUM' ? 'bg-amber-500' : 'bg-green-500'
                                        }`} />
                                    <div className="flex-1">
                                        <p className="font-bold text-sm text-slate-900 dark:text-white">{risk.risk}</p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">{risk.mitigation}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div>
                        <h3 className="font-bold text-slate-700 dark:text-slate-300 mb-4">Recommandations Assurance</h3>
                        <ul className="space-y-2">
                            {businessPlan.riskAssessment.insuranceRecommendations.map((insurance, index) => (
                                <li key={index} className="text-sm text-slate-700 dark:text-slate-300 flex items-start gap-2">
                                    <span className="text-emerald-600 mt-0.5">•</span>
                                    {insurance}
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>
            </>
            )}

            {/* Footer */}
            <div className="text-center text-xs text-slate-500 dark:text-slate-400 pt-6 border-t border-slate-100 dark:border-slate-800">
                <p>
                    Document généré le {new Date().toLocaleDateString('fr-FR')} |
                    AgroRente Africa - Simulation basée sur données satellites et référentiels agro-économiques africains
                </p>
                <p className="mt-1">
                    <strong>Disclaimer :</strong> Ce business plan est une estimation basée sur les informations fournies.
                    Il ne constitue pas une garantie de performance. Validez avec un expert-comptable local.
                </p>
            </div>
        </div>
    );
};

// Export par défaut
export default PremiumBusinessPlan;