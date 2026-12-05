import React, { useState } from 'react';
import type { SimResult } from '../../types/simulator';
import { BusinessPlan } from '../../services/businessPlanService';
import { customsExemptionService } from '../../services/customsExemptionService';
import { 
    BROKERAGE_EQUIPMENT_CATALOG, 
    machineryBrokerageService,
    EquipmentItem
} from '../../services/machineryBrokerageService';
import { calculateColdRoomSizing } from '../../services/coldChainService';
import { formatCurrency } from '../../utils/currencyUtils';
import { 
    Shield, 
    Sparkles, 
    TrendingUp, 
    CheckCircle2, 
    Radio, 
    Lock, 
    Clock, 
    Coins, 
    ArrowRight, 
    Info, 
    Snowflake, 
    AlertTriangle,
    Zap,
    Cpu,
    Compass
} from 'lucide-react';
import {
    BarChart,
    Bar,
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Legend
} from 'recharts';

interface ExpertConsultingReportProps {
    result: SimResult;
    businessPlan: BusinessPlan;
    location: string;
    country: string;
    onOpenBrokerageModal: () => void;
}

export const ExpertConsultingReport: React.FC<ExpertConsultingReportProps> = ({
    result,
    businessPlan,
    location,
    country,
    onOpenBrokerageModal
}) => {
    const areaHa = result.area ?? result.areaHectares ?? 5;
    const isAbsentee = result.employmentModel === 'metayage' || 
                       result.ownerPresence === 'absent' || 
                       result.persona === 'diaspora_investor' || 
                       result.persona === 'urban_absentee';

    // Obtenir l'équipement recommandé
    const recommendedList = machineryBrokerageService.getRecommendedEquipment(
        areaHa, 
        result.cropId, 
        result.isLivestock, 
        result.isPisciculture
    );
    const mainEquipment: EquipmentItem = recommendedList[0] || BROKERAGE_EQUIPMENT_CATALOG[0];

    // Calcul de l'exonération douanière et TVA
    const taxBenefit = customsExemptionService.calculateExemption(mainEquipment.priceFcfa, country);

    // Calcul de simulation de location aux tiers
    const rentalSim = machineryBrokerageService.calculateRentalROI({
        equipmentId: mainEquipment.id,
        ownFarmAreaHa: areaHa,
        rentedAreaToNeighborsHa: Math.max(15, Math.round(areaHa * 3.5)),
        rentalRatePerHaFcfa: mainEquipment.rentalMetrics.standardRentalRatePerHaFcfa,
        seasonsPerYear: 2,
        country
    });

    // Calcul de dimensionnement de la chambre froide
    const coldRoomSizing = calculateColdRoomSizing(areaHa, result.cropId || '');

    // Données pour le Graphique 1 : Temps de travail & Rendement (Manuel vs Mécanisé)
    const mechanizationData = [
        {
            operation: 'Labour & Préparation',
            manuelJours: Math.round(areaHa * 18),
            mecaniseJours: Math.max(1, Math.round(areaHa * 0.35 * 10) / 10),
            gainRendement: 25
        },
        {
            operation: 'Semis & Lit de Semences',
            manuelJours: Math.round(areaHa * 8),
            mecaniseJours: Math.max(1, Math.round(areaHa * 0.25 * 10) / 10),
            gainRendement: 30
        },
        {
            operation: 'Désherbage & Entretien',
            manuelJours: Math.round(areaHa * 12),
            mecaniseJours: Math.max(1, Math.round(areaHa * 0.4 * 10) / 10),
            gainRendement: 20
        }
    ];

    // Données pour le Graphique 2 : Sauvegarde de la Valeur Marchande (Sans Froid vs Avec Chambre Froide Purever)
    const baseValue = result.revenue > 0 ? result.revenue : 15000000;
    const coldChainData = [
        { jour: 'J+0 (Récolte)', sansFroid: baseValue, avecFroid: baseValue },
        { jour: 'J+5', sansFroid: Math.round(baseValue * 0.82), avecFroid: Math.round(baseValue * 0.99) },
        { jour: 'J+10 (Braderie)', sansFroid: Math.round(baseValue * 0.55), avecFroid: Math.round(baseValue * 0.98) },
        { jour: 'J+15 (Saturation)', sansFroid: Math.round(baseValue * 0.32), avecFroid: Math.round(baseValue * 0.97) },
        { jour: 'J+20 (Pénurie)', sansFroid: Math.round(baseValue * 0.15), avecFroid: Math.round(baseValue * 1.15) }, // Cours du marché en hausse
        { jour: 'J+30 (Pic de Prix)', sansFroid: 0, avecFroid: Math.round(baseValue * 1.30) } // Prix fort capté !
    ];

    return (
        <div className="space-y-8 animate-fadeIn">
            
            {/* 1. CARTE BANDEAU : AVANTAGE FISCAL & DOUANIER RÉGIONAL */}
            <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-2xl border-2 border-emerald-500/40 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
                    <Sparkles className="w-48 h-48 text-emerald-400" />
                </div>
                
                <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div className="space-y-2 max-w-3xl">
                        <div className="inline-flex items-center gap-2 bg-emerald-500/25 text-emerald-300 text-[11px] font-black uppercase px-3 py-1 rounded-full border border-emerald-400/40">
                            <span>🏛️ Avantage Fiscal État</span>
                            <span>•</span>
                            <span>{taxBenefit.countryName}</span>
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                            Exonération Intégrale Douane & TVA sur le Matériel Certifié
                        </h2>
                        <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
                            En application de la politique d'incitation agricole au <strong>{taxBenefit.countryName}</strong> (<em>{taxBenefit.legalReference}</em>), 
                            les équipements de motorisation, outils de labour et modules frigorifiques bénéficient d'une <strong>franchise douanière totale et d'une suspension de TVA</strong>.
                        </p>
                    </div>

                    <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/20 text-center lg:text-right shrink-0">
                        <p className="text-[10px] font-black uppercase tracking-widest text-emerald-300">
                            Économie Fiscale Réalisée
                        </p>
                        <p className="text-3xl font-black text-white mt-1">
                            -{taxBenefit.taxSavingsFcfa.toLocaleString('fr-FR')} FCFA
                        </p>
                        <p className="text-[11px] text-emerald-200/80 mt-1 font-semibold">
                            {taxBenefit.highlight}
                        </p>
                    </div>
                </div>
            </div>

            {/* 2. DOSSIER CONSULTING : SÉCURISATION DU PROJET À DISTANCE (IOT & TÉLÉMATIQUE) */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-100 dark:border-slate-800 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
                    <div>
                        <span className="bg-cyan-100 dark:bg-cyan-900/40 text-cyan-800 dark:text-cyan-300 text-[10px] font-black uppercase px-3 py-1 rounded-full tracking-wider">
                            🛡️ Gouvernance & Contrôle à Distance
                        </span>
                        <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-2">
                            {isAbsentee ? 'Sécurisation du Métayage & Pack Télématique IoT' : 'Pilotage Connecté & Traçabilité des Opérations'}
                        </h3>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                        <Radio className="w-4 h-4 text-emerald-500 animate-pulse" />
                        <span>Surveillance Satellite 24h/24</span>
                    </div>
                </div>

                <div className="bg-slate-50 dark:bg-slate-800/60 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    <p>
                        <strong>L'Analyse du Cabinet AgroRente :</strong> Lorsque le propriétaire n'est pas physiquement présent sur la parcelle ({areaHa} ha au {country}), 
                        le risque principal réside dans la <em>sous-déclaration des heures d'usage, le travail non-autorisé sur les champs voisins au profit exclusif du gérant, ou le siphonnage du carburant diesel (1 200 FCFA/L)</em>. 
                        Pour lever ce frein, chaque matériel de notre catalogue peut être doté de notre pack télématique inviolable.
                    </p>
                </div>

                <div className="grid md:grid-cols-3 gap-5">
                    <div className="p-5 rounded-2xl bg-cyan-50/50 dark:bg-cyan-950/20 border border-cyan-100 dark:border-cyan-800/40 space-y-2">
                        <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 flex items-center justify-center font-bold">
                            <Clock className="w-5 h-5" />
                        </div>
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white">Horamètre Digital Inviolable</h4>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            Mesure exacte du temps de travail du moteur. Vous savez précisément combien d'hectares ont été travaillés et pouvez facturer les tiers au centime près.
                        </p>
                    </div>

                    <div className="p-5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-800/40 space-y-2">
                        <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                            <Compass className="w-5 h-5" />
                        </div>
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white">Balise GPS & Geofencing</h4>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            Délimitation d'un périmètre d'exploitation sur smartphone. Si le tracteur sort de la zone autorisée, une alerte SMS instantanée est déclenchée.
                        </p>
                    </div>

                    <div className="p-5 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-800/40 space-y-2">
                        <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
                            <Zap className="w-5 h-5" />
                        </div>
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white">Sonde Carburant Anti-Vol</h4>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            Contrôle de la consommation au litre près. Détection immédiate de toute baisse anormale de niveau du réservoir diesel de station.
                        </p>
                    </div>
                </div>

                <div className="bg-gradient-to-r from-slate-900 to-cyan-950 text-white p-4 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
                    <div>
                        <p className="font-bold text-cyan-200 uppercase tracking-wide">Budget d'équipement Télématique IoT estimé :</p>
                        <p className="text-slate-300 mt-0.5">150 000 FCFA (boîtier autonome étanche IP67) + 90 000 FCFA/an (connectivité satellite/GSM).</p>
                    </div>
                    <span className="bg-cyan-500/20 text-cyan-300 px-3 py-1.5 rounded-full font-black uppercase text-[10px] border border-cyan-400/30">
                        100% de l'investissement sécurisé
                    </span>
                </div>
            </div>

            {/* 3. RECOMMANDATIONS MATÉRIEL CERTIFIÉ & CATALOGUES PARTENAIRES */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-100 dark:border-slate-800 space-y-6">
                <div>
                    <span className="bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300 text-[10px] font-black uppercase px-3 py-1 rounded-full tracking-wider">
                        🚜 Machinisme & Catalogues Certifiés
                    </span>
                    <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-2">
                        Configuration Optimale pour votre Parcelle de {areaHa} ha
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                        Sélection tirée des catalogues officiels Hürlimann, Iseki, Galucho et Ardmac / Purever.
                    </p>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                    {recommendedList.slice(0, 2).map((item) => {
                        const itemExemption = customsExemptionService.calculateExemption(item.priceFcfa, country);
                        return (
                            <div key={item.id} className="border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden flex flex-col bg-slate-50/50 dark:bg-slate-800/40">
                                <div className="relative h-48 w-full overflow-hidden bg-slate-950">
                                    <img src={item.image} alt={item.title} className="w-full h-full object-cover opacity-90 hover:scale-105 transition-transform duration-500" />
                                    <div className="absolute top-3 left-3 bg-slate-950/80 backdrop-blur-sm text-white px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider">
                                        {item.brand} • {item.model}
                                    </div>
                                    <div className="absolute bottom-3 right-3 bg-emerald-600 text-white px-3 py-1 rounded-xl text-xs font-black">
                                        {item.priceFcfa.toLocaleString('fr-FR')} FCFA
                                    </div>
                                </div>

                                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                                    <div>
                                        <h4 className="font-bold text-base text-slate-900 dark:text-white mb-1">{item.title}</h4>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">{item.tagline}</p>
                                        
                                        <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                                            {item.features.slice(0, 3).map((f, i) => (
                                                <li key={i} className="flex items-start gap-2">
                                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                                                    <span>{f}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>

                                    <div className="bg-emerald-50 dark:bg-emerald-950/30 p-3 rounded-xl border border-emerald-200 dark:border-emerald-800/50 text-[11px] text-emerald-800 dark:text-emerald-300 font-semibold flex items-center justify-between">
                                        <span>Économie fiscale au {country} :</span>
                                        <span className="font-black text-emerald-600 dark:text-emerald-400">-{itemExemption.taxSavingsFcfa.toLocaleString('fr-FR')} FCFA</span>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* 4. DATAVIZ & GRAPHIQUES COMPARATIFS RECHARTS */}
            <div className="grid lg:grid-cols-2 gap-8">
                
                {/* GRAPHIQUE A : TEMPS DE TRAVAIL & RENDEMENT (MANUEL VS MÉCANISÉ) */}
                <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-100 dark:border-slate-800 space-y-4">
                    <div className="flex items-start justify-between">
                        <div>
                            <span className="bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full">
                                Productivité & Calendrier
                            </span>
                            <h4 className="text-lg font-black text-slate-900 dark:text-white mt-2">
                                Jours de Travail : Manuel vs Mécanisé
                            </h4>
                            <p className="text-xs text-slate-500">
                                Gain de temps massif pour respecter la fenêtre de pluie optimale.
                            </p>
                        </div>
                    </div>

                    <div className="h-64 pt-4">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={mechanizationData} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                                <XAxis type="number" unit=" j" />
                                <YAxis dataKey="operation" type="category" width={110} tick={{ fontSize: 11 }} />
                                <Tooltip formatter={(val: number) => `${val} jours de travail`} />
                                <Legend />
                                <Bar dataKey="manuelJours" name="Travail Manuel" fill="#94a3b8" radius={[0, 6, 6, 0]} />
                                <Bar dataKey="mecaniseJours" name="Mécanisé (Tracteur)" fill="#10b981" radius={[0, 6, 6, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>

                    <p className="text-[11px] text-slate-500 dark:text-slate-400 italic text-center">
                        ⚡ Réduction de 90% du temps de préparation du sol, permettant d'étendre la surface cultivée sans pénurie de main d'œuvre.
                    </p>
                </div>

                {/* GRAPHIQUE B : SAUVEGARDE DE LA VALEUR RÉCOLTÉE (CHAMBRE FROIDE ARDMAC/PUREVER) */}
                <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-100 dark:border-slate-800 space-y-4">
                    <div className="flex items-start justify-between">
                        <div>
                            <span className="bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-300 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full">
                                Élimination des Pertes Post-Récolte
                            </span>
                            <h4 className="text-lg font-black text-slate-900 dark:text-white mt-2">
                                Maintien de la Valeur Marchande (sur 30j)
                            </h4>
                            <p className="text-xs text-slate-500 mb-2">
                                Comparatif de valorisation avec et sans chambre froide Purever.
                            </p>
                            {coldRoomSizing && (
                                <div className="mt-2 p-2.5 bg-blue-50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/50 rounded-xl space-y-1">
                                    <div className="flex items-center gap-1.5">
                                        <span className="bg-blue-600 text-white text-[9px] font-black uppercase px-2 py-0.5 rounded-full">
                                            {coldRoomSizing.moduleRec.series}
                                        </span>
                                        <p className="text-xs font-bold text-blue-900 dark:text-blue-200">
                                            {coldRoomSizing.moduleRec.name}
                                        </p>
                                    </div>
                                    <p className="text-[11px] text-blue-700 dark:text-blue-300">
                                        Flux estimé : ~{coldRoomSizing.dailyInflowKg.toFixed(0)} kg/jour • Capacité utile : {coldRoomSizing.moduleRec.capacity}
                                    </p>
                                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                                        ⚡ Alimentation : {coldRoomSizing.moduleRec.powerSupply}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="h-64 pt-4">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={coldChainData}>
                                <defs>
                                    <linearGradient id="colorAvecFroid" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.8}/>
                                        <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                                    </linearGradient>
                                    <linearGradient id="colorSansFroid" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.6}/>
                                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="jour" tick={{ fontSize: 10 }} />
                                <YAxis tickFormatter={(v) => `${(v / 1000000).toFixed(1)}M`} />
                                <Tooltip formatter={(val: number) => formatCurrency(val)} />
                                <Legend />
                                <Area type="monotone" dataKey="sansFroid" name="Sans Froid (Dégradation)" stroke="#ef4444" fillOpacity={1} fill="url(#colorSansFroid)" />
                                <Area type="monotone" dataKey="avecFroid" name="Avec Froid Purever (Captation prix haut)" stroke="#06b6d4" fillOpacity={1} fill="url(#colorAvecFroid)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>

                    <p className="text-[11px] text-slate-500 dark:text-slate-400 italic text-center">
                        ❄️ Grâce à la régulation 0°C - +12°C, vous conservez vos récoltes et vendez lorsque le marché est en pénurie pour capter les meilleurs cours.
                    </p>
                </div>
            </div>

            {/* 5. LEVIER DE RENTABILISATION PAR LE COURTAGE & LOCATION AUX TIERS */}
            <div className="bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-emerald-700/60 relative overflow-hidden">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
                    <div className="space-y-3 max-w-2xl">
                        <div className="inline-flex items-center gap-2 bg-emerald-500/20 text-emerald-300 text-[10px] font-black uppercase px-3 py-1 rounded-full border border-emerald-400/30">
                            <Coins className="w-3.5 h-3.5" /> Levier de Financement & Cash-flow
                        </div>
                        <h3 className="text-2xl font-black text-white tracking-tight">
                            Rentabiliser l'Équipement par Prestation de Location aux Voisins
                        </h3>
                        <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
                            {rentalSim.summaryPitch}
                        </p>
                        
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                            <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                                <p className="text-[10px] text-emerald-300 uppercase font-bold">Cash-flow Annuel Net</p>
                                <p className="text-base font-black text-white">{rentalSim.netRentalCashFlowAnnualFcfa.toLocaleString('fr-FR')} FCFA</p>
                            </div>
                            <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                                <p className="text-[10px] text-emerald-300 uppercase font-bold">Retour sur Investissement</p>
                                <p className="text-base font-black text-emerald-400">{rentalSim.paybackPeriodMonths} mois</p>
                            </div>
                            <div className="bg-white/5 p-3 rounded-xl border border-white/10 col-span-2 sm:col-span-1">
                                <p className="text-[10px] text-emerald-300 uppercase font-bold">Économie Fiscale État</p>
                                <p className="text-base font-black text-amber-300">-{taxBenefit.taxSavingsFcfa.toLocaleString('fr-FR')} FCFA</p>
                            </div>
                        </div>
                    </div>

                    <div className="flex-shrink-0">
                        <button
                            onClick={onOpenBrokerageModal}
                            className="w-full sm:w-auto px-6 py-4 bg-gradient-to-r from-amber-500 to-emerald-500 text-slate-950 rounded-2xl font-black text-xs uppercase tracking-wider shadow-2xl hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-2"
                        >
                            <span>🚜</span>
                            <span>Déclencher une Demande de Cotation Proforma</span>
                            <ArrowRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </div>

        </div>
    );
};
