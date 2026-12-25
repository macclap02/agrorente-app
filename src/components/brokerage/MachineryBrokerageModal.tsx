import React, { useState } from 'react';
import { 
    machineryBrokerageService, 
    BROKERAGE_EQUIPMENT_CATALOG, 
    RentalSimulationResult 
} from '../../services/machineryBrokerageService';
import { canAccessMachineryBrokerage } from '../../utils/premium';
import { checkActionRateLimit, recordRateLimitedAction } from '../../utils/antiScamService';
import AntiScamBanner from '../common/AntiScamBanner';
import { useAuth } from '../../context/AuthContext';
import { pb, isPocketBaseConfigured, pocStorage } from '../../lib/pocketbase';
import { formatCurrency } from '../../utils/currencyUtils';
import { getCountryBrokerageChannel } from '../../services/brokerageNetworkService';
import { 
    X, 
    Shield, 
    CheckCircle2, 
    TrendingUp, 
    Users, 
    Clock, 
    Crown, 
    FileText, 
    Sparkles,
    Sliders,
    ArrowRight,
    Loader2
} from 'lucide-react';
import { Link } from 'react-router-dom';

interface MachineryBrokerageModalProps {
    isOpen: boolean;
    onClose: () => void;
    preselectedAreaHa?: number;
    cropId?: string;
    isLivestock?: boolean;
    isPisciculture?: boolean;
    country?: string;
}

export const MachineryBrokerageModal: React.FC<MachineryBrokerageModalProps> = ({
    isOpen,
    onClose,
    preselectedAreaHa = 5,
    cropId,
    isLivestock,
    isPisciculture,
    country = 'Bénin'
}) => {
    const { user } = useAuth();
    
    // Accès strictement réservé aux Packs Exploitant (9 900 FCFA/an) et Investisseur (49 000 FCFA/an)
    // Exclu du Gratuit et du Pass Campagne (2 000 FCFA) pour protéger la crédibilité du Desk Courtage
    const isPremium = canAccessMachineryBrokerage(user);

    // Équipement sélectionné
    const initialEquipment = machineryBrokerageService.getRecommendedEquipment(preselectedAreaHa, cropId, isLivestock, isPisciculture)[0] 
        || BROKERAGE_EQUIPMENT_CATALOG[0];
    const [selectedEquipmentId, setSelectedEquipmentId] = useState<string>(initialEquipment.id);
    const [activeCategory, setActiveCategory] = useState<'all' | 'tractor_heavy' | 'tractor_compact' | 'implement_soil' | 'cold_storage'>('all');

    // Paramètres du simulateur de location aux voisins
    const [ownArea, setOwnArea] = useState<number>(Math.max(1, preselectedAreaHa));
    const [rentedArea, setRentedArea] = useState<number>(Math.max(10, preselectedAreaHa * 3));
    const [rentalRate, setRentalRate] = useState<number>(45000); // 45 000 FCFA/ha
    const [seasonsCount] = useState<number>(2);

    // État de commande / courtage
    const [isOrderSubmitted, setIsOrderSubmitted] = useState(false);
    const [orderReference, setOrderReference] = useState('');
    const [clientName, setClientName] = useState(user?.name || '');
    const [clientPhone, setClientPhone] = useState(user?.phone || '');
    const [deliveryCountry, setDeliveryCountry] = useState(country || 'Bénin');
    const [acquisitionMode, setAcquisitionMode] = useState<'comptant' | 'leasing' | 'subvention'>('leasing');
    const [orderLoading, setOrderLoading] = useState(false);
    const [brokerageError, setBrokerageError] = useState<string | null>(null);

    if (!isOpen) return null;

    const selectedEquipment = machineryBrokerageService.getEquipmentById(selectedEquipmentId) || initialEquipment;
    const brokerageChannel = getCountryBrokerageChannel(deliveryCountry);

    // Calcul de rentabilité locative
    const simulationResult: RentalSimulationResult = machineryBrokerageService.calculateRentalROI({
        equipmentId: selectedEquipment.id,
        ownFarmAreaHa: ownArea,
        rentedAreaToNeighborsHa: rentedArea,
        rentalRatePerHaFcfa: rentalRate,
        seasonsPerYear: seasonsCount,
        country: deliveryCountry
    });

    const handleTriggerOrder = async (e: React.FormEvent) => {
        e.preventDefault();
        setBrokerageError(null);

        // Garde logique stricte (ne dépend pas uniquement du bouton HTML disabled)
        if (!canAccessMachineryBrokerage(user)) {
            setBrokerageError('Le déclenchement d’un mandat de courtage est réservé aux Packs Exploitant et Investisseur.');
            return;
        }

        const rateCheck = checkActionRateLimit('brokerage', 2);
        if (!rateCheck.allowed) {
            setBrokerageError(
                `Limite anti-spam atteinte (2 demandes de courtage / 24h). Réessayez dans ~${Math.ceil(rateCheck.retryAfterMinutes / 60)}h.`
            );
            return;
        }

        setOrderLoading(true);
        const ref = machineryBrokerageService.generateBrokerageReference();
        const orderRecord = {
            reference: ref,
            user_id: user?.id || 'guest',
            client_name: clientName,
            client_phone: clientPhone,
            delivery_country: deliveryCountry,
            execution_channel: brokerageChannel.mode,
            execution_label: brokerageChannel.headline,
            acquisition_mode: acquisitionMode,
            equipment_id: selectedEquipment.id,
            equipment_name: selectedEquipment.title,
            estimated_cost_fcfa: simulationResult.customsExemption.effectivePriceFcfa,
            created_at: new Date().toISOString(),
        };

        try {
            if (isPocketBaseConfigured) {
                await pb.collection('brokerage_requests').create(orderRecord).catch(() => {
                    const existing = pocStorage.get<any[]>('brokerage_requests', []);
                    pocStorage.set('brokerage_requests', [orderRecord, ...existing]);
                });
            } else {
                const existing = pocStorage.get<any[]>('brokerage_requests', []);
                pocStorage.set('brokerage_requests', [orderRecord, ...existing]);
            }
            recordRateLimitedAction('brokerage');
        } finally {
            setOrderReference(ref);
            setIsOrderSubmitted(true);
            setOrderLoading(false);
        }
    };

    const filteredCatalog = activeCategory === 'all' 
        ? BROKERAGE_EQUIPMENT_CATALOG 
        : BROKERAGE_EQUIPMENT_CATALOG.filter(e => e.category === activeCategory);

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
            <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-5xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200 dark:border-slate-800 relative">
                
                {/* EN-TÊTE MODAL */}
                <div className="sticky top-0 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-11 h-11 bg-gradient-to-br from-amber-500 to-emerald-600 rounded-2xl flex items-center justify-center text-white shadow-lg">
                            <Crown className="w-6 h-6" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">
                                    Pôle Courtage & Machinisme Agro-Industriel
                                </h2>
                                <span className="bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border border-amber-300 dark:border-amber-700">
                                    Certifié Agrorente
                                </span>
                            </div>
                            <p className="text-xs text-slate-500">
                                Hürlimann • Iseki • Galucho • Chambres Froides Purever / Ardmac
                            </p>
                        </div>
                    </div>
                    <button 
                        onClick={onClose}
                        className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-full hover:bg-slate-100 dark:bg-slate-800 transition-colors"
                    >
                        <X className="w-6 h-6" />
                    </button>
                </div>

                {/* CONTENU */}
                <div className="p-6 space-y-8">
                    
                    {/* PAYWALL BANNER SI UTILISATEUR NON PREMIUM */}
                    {!isPremium && (
                        <div className="bg-gradient-to-br from-amber-500 via-orange-600 to-emerald-800 text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                                <div className="space-y-2 max-w-2xl">
                                    <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider text-amber-100">
                                        <Shield className="w-4 h-4" /> Réservé aux Packs Exploitant &amp; Investisseur
                                    </div>
                                    <h3 className="text-2xl font-black text-white leading-tight">
                                        Débloquez le Service de Courtage &amp; Commandes Proforma
                                    </h3>
                                    <p className="text-xs sm:text-sm text-amber-100/90 leading-relaxed">
                                        Afin de protéger la crédibilité de nos accords constructeurs (Hürlimann, Iseki, Galucho, Purever) et d’écarter les demandes non qualifiées, le courtage et les cotations proforma sont exclus du compte Gratuit et du Pass Campagne (2 000 FCFA).
                                    </p>
                                </div>
                                <div className="flex-shrink-0">
                                    <Link 
                                        to="/premium"
                                        className="btn-primary !bg-white !text-slate-900 hover:!bg-amber-50 !py-3.5 !px-6 font-black text-xs uppercase tracking-wider shadow-2xl block text-center"
                                    >
                                        Souscrire un Pack Premium →
                                    </Link>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* SECTION 1: SÉLECTEUR DE CATÉGORIES & CATALOGUE */}
                    <div className="space-y-4">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                            <h3 className="text-sm font-black uppercase tracking-widest text-slate-500 flex items-center gap-2">
                                <Sliders className="w-4 h-4 text-emerald-600" />
                                1. Sélectionner un Équipement Agricole ou Frigorifique
                            </h3>
                            {/* Filtres par catégorie */}
                            <div className="flex gap-2 flex-wrap">
                                {[
                                    { id: 'all', label: 'Tous' },
                                    { id: 'tractor_heavy', label: '🚜 Hürlimann (70-100 CV)' },
                                    { id: 'tractor_compact', label: '🌱 Iseki (40-55 CV)' },
                                    { id: 'implement_soil', label: '⚙️ Galucho (Travail Sol)' },
                                    { id: 'cold_storage', label: '❄️ Chambres Froides' }
                                ].map(cat => (
                                    <button
                                        key={cat.id}
                                        onClick={() => setActiveCategory(cat.id as any)}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                                            activeCategory === cat.id
                                                ? 'bg-emerald-600 text-white shadow-md'
                                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                                        }`}
                                    >
                                        {cat.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Grille des équipements */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            {filteredCatalog.map(eq => {
                                const isSelected = eq.id === selectedEquipmentId;
                                return (
                                    <div
                                        key={eq.id}
                                        onClick={() => setSelectedEquipmentId(eq.id)}
                                        className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between group ${
                                            isSelected
                                                ? 'border-emerald-600 bg-emerald-50/40 dark:bg-emerald-950/20 shadow-lg ring-4 ring-emerald-500/10'
                                                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
                                        }`}
                                    >
                                        <div>
                                            <div className="relative h-32 w-full rounded-xl overflow-hidden mb-3 bg-slate-100">
                                                <img 
                                                    src={eq.image} 
                                                    alt={eq.title} 
                                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                                                />
                                                <span className="absolute top-2 left-2 bg-slate-900/80 backdrop-blur-md text-white text-[10px] font-black uppercase px-2 py-0.5 rounded-md">
                                                    {eq.brand}
                                                </span>
                                                {eq.powerCv && (
                                                    <span className="absolute top-2 right-2 bg-amber-500 text-slate-900 text-[10px] font-black px-2 py-0.5 rounded-md shadow">
                                                        {eq.powerCv} CV
                                                    </span>
                                                )}
                                            </div>
                                            <h4 className="font-black text-sm text-slate-900 dark:text-white leading-snug line-clamp-2">
                                                {eq.title}
                                            </h4>
                                            <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                                                {eq.tagline}
                                            </p>
                                        </div>
                                        <div className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                                            <div>
                                                <p className="text-[10px] text-slate-400 font-bold uppercase">Prix Clés en Main</p>
                                                <p className="text-xs font-black text-emerald-600 dark:text-emerald-400">
                                                    {formatCurrency(eq.priceFcfa)}
                                                </p>
                                            </div>
                                            <div className={`w-6 h-6 rounded-full flex items-center justify-center ${isSelected ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}>
                                                <CheckCircle2 className="w-4 h-4" />
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* SECTION 2: FICHE TECHNIQUE & SPÉCIFICATIONS CONSTRUCTEUR */}
                    <div className="bg-slate-50 dark:bg-slate-800/40 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 space-y-4">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div>
                                <span className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300 text-[10px] font-black uppercase px-3 py-1 rounded-full">
                                    Spécifications Constructeur
                                </span>
                                <h3 className="text-xl font-black text-slate-900 dark:text-white mt-1">
                                    {selectedEquipment.title} ({selectedEquipment.model})
                                </h3>
                            </div>
                            <div className="text-right">
                                <p className="text-xs text-slate-400 uppercase font-bold">Investissement Clés en Main</p>
                                <p className="text-2xl font-black text-emerald-600">
                                    {formatCurrency(selectedEquipment.priceFcfa)}
                                </p>
                                <p className="text-xs text-slate-500 font-medium">~{selectedEquipment.priceEuros.toLocaleString('fr-FR')} €</p>
                            </div>
                        </div>

                        {/* Points forts */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                            {selectedEquipment.features.map((feat, idx) => (
                                <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800">
                                    <div className="w-2 h-2 rounded-full bg-emerald-500 mt-1 flex-shrink-0"></div>
                                    <span>{feat}</span>
                                </div>
                            ))}
                        </div>

                        {/* Caractéristiques techniques */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                            {selectedEquipment.technicalSpecs.engine && (
                                <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800">
                                    <p className="text-[10px] text-slate-400 font-bold uppercase">Motorisation</p>
                                    <p className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">{selectedEquipment.technicalSpecs.engine}</p>
                                </div>
                            )}
                            {selectedEquipment.technicalSpecs.transmission && (
                                <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800">
                                    <p className="text-[10px] text-slate-400 font-bold uppercase">Transmission</p>
                                    <p className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">{selectedEquipment.technicalSpecs.transmission}</p>
                                </div>
                            )}
                            {selectedEquipment.technicalSpecs.liftCapacityKg && (
                                <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800">
                                    <p className="text-[10px] text-slate-400 font-bold uppercase">Relevage Max</p>
                                    <p className="text-xs font-bold text-emerald-600 mt-0.5">{selectedEquipment.technicalSpecs.liftCapacityKg} kg</p>
                                </div>
                            )}
                            {selectedEquipment.technicalSpecs.volumeM3 && (
                                <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800">
                                    <p className="text-[10px] text-slate-400 font-bold uppercase">Volume Utile</p>
                                    <p className="text-xs font-bold text-cyan-600 mt-0.5">{selectedEquipment.technicalSpecs.volumeM3} m³ (~{selectedEquipment.technicalSpecs.capacityTons} T)</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* SECTION 3: SIMULATEUR DE RENTABILITÉ PAR LA PRESTATION DE LOCATION AUX TIERS */}
                    <div className="bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-emerald-800/60 space-y-6">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div>
                                <span className="bg-emerald-500/20 text-emerald-300 text-[10px] font-black uppercase px-3 py-1 rounded-full border border-emerald-400/30">
                                    💡 Modèle Économique de Louage & Prestation
                                </span>
                                <h3 className="text-xl font-black text-white mt-1">
                                    Simulateur de Rentabilité & Amortissement Accéléré
                                </h3>
                                <p className="text-xs text-emerald-200/80 mt-1">
                                    Un équipement ne tourne que 10 à 15 jours sur votre propre terre. Louez-le aux agriculteurs voisins pour rentabiliser 100% de l'investissement !
                                </p>
                            </div>
                        </div>

                        {/* Curseurs interactifs */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-white/5 p-5 rounded-2xl border border-white/10">
                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <label className="text-xs font-bold text-emerald-200 uppercase">Votre Parcelle</label>
                                    <span className="text-sm font-black text-white bg-emerald-600 px-2 py-0.5 rounded-lg">{ownArea} ha</span>
                                </div>
                                <input 
                                    type="range" 
                                    min="1" 
                                    max="50" 
                                    value={ownArea} 
                                    onChange={(e) => setOwnArea(parseFloat(e.target.value))}
                                    className="w-full accent-emerald-500 cursor-pointer"
                                />
                                <p className="text-[10px] text-emerald-300/70 mt-1">Utilisation propre : ~{simulationResult.ownWorkDaysPerYear} j/an</p>
                            </div>

                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <label className="text-xs font-bold text-emerald-200 uppercase">Surfaces Louées aux Voisins</label>
                                    <span className="text-sm font-black text-white bg-cyan-600 px-2 py-0.5 rounded-lg">{rentedArea} ha / saison</span>
                                </div>
                                <input 
                                    type="range" 
                                    min="5" 
                                    max="200" 
                                    step="5"
                                    value={rentedArea} 
                                    onChange={(e) => setRentedArea(parseFloat(e.target.value))}
                                    className="w-full accent-cyan-400 cursor-pointer"
                                />
                                <p className="text-[10px] text-cyan-300/70 mt-1">Prestation aux tiers : ~{simulationResult.rentalDaysPerYear} j/an</p>
                            </div>

                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <label className="text-xs font-bold text-emerald-200 uppercase">Tarif Prestation Facturé</label>
                                    <span className="text-sm font-black text-white bg-amber-600 px-2 py-0.5 rounded-lg">{rentalRate.toLocaleString('fr-FR')} F/ha</span>
                                </div>
                                <input 
                                    type="range" 
                                    min="25000" 
                                    max="65000" 
                                    step="2500"
                                    value={rentalRate} 
                                    onChange={(e) => setRentalRate(parseFloat(e.target.value))}
                                    className="w-full accent-amber-400 cursor-pointer"
                                />
                                <p className="text-[10px] text-amber-300/70 mt-1">Prix moyen régional : 35 000 à 50 000 FCFA/ha</p>
                            </div>
                        </div>

                        {/* RÉSULTATS DU CALCUL DE RENTABILITÉ & IMPACT */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10">
                                <div className="flex items-center gap-2 text-emerald-300 mb-1">
                                    <TrendingUp className="w-4 h-4" />
                                    <p className="text-[10px] font-black uppercase tracking-wider">Cash-Flow Net Annuel</p>
                                </div>
                                <p className="text-2xl font-black text-emerald-400">
                                    +{formatCurrency(simulationResult.netRentalCashFlowAnnualFcfa)}
                                </p>
                                <p className="text-[10px] text-emerald-200/70 mt-1">Après carburant, chauffeur & réserve maintenance</p>
                            </div>

                            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10">
                                <div className="flex items-center gap-2 text-cyan-300 mb-1">
                                    <Clock className="w-4 h-4" />
                                    <p className="text-[10px] font-black uppercase tracking-wider">Amortissement Matériel</p>
                                </div>
                                <p className="text-2xl font-black text-cyan-400">
                                    {simulationResult.paybackPeriodMonths} mois
                                </p>
                                <p className="text-[10px] text-cyan-200/70 mt-1">Soit ~{(simulationResult.paybackPeriodMonths / 12).toFixed(1)} an(s) pour 100% du coût</p>
                            </div>

                            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10">
                                <div className="flex items-center gap-2 text-amber-300 mb-1">
                                    <Users className="w-4 h-4" />
                                    <p className="text-[10px] font-black uppercase tracking-wider">Agriculteurs Servis</p>
                                </div>
                                <p className="text-2xl font-black text-amber-400">
                                    ~{simulationResult.neighborsServedCount} producteurs
                                </p>
                                <p className="text-[10px] text-amber-200/70 mt-1">Bassin de production mécanisé et dynamisé</p>
                            </div>

                            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10">
                                <div className="flex items-center gap-2 text-purple-300 mb-1">
                                    <Sparkles className="w-4 h-4" />
                                    <p className="text-[10px] font-black uppercase tracking-wider">Pénibilité Épargnée</p>
                                </div>
                                <p className="text-2xl font-black text-purple-300">
                                    {simulationResult.manDaysSavedForNeighbors} j/homme
                                </p>
                                <p className="text-[10px] text-purple-200/70 mt-1">Temps libéré pour d'autres activités créatrices de valeur</p>
                            </div>
                        </div>

                        {/* Pitch explicatif */}
                        <div className="bg-emerald-950/80 rounded-2xl p-4 border border-emerald-700/50">
                            <p className="text-xs text-emerald-100 leading-relaxed">
                                🌟 <strong>Synthèse de l'Opportunité :</strong> {simulationResult.summaryPitch}
                            </p>
                        </div>
                    </div>

                    {/* SECTION 4: FORMULAIRE DE COURTAGE & DÉCLENCHEMENT DE COMMANDE PROFORMA */}
                    {isOrderSubmitted ? (
                        <div className="bg-emerald-50 dark:bg-emerald-950/40 rounded-3xl p-8 border-2 border-emerald-300 dark:border-emerald-800 text-center space-y-4 animate-scaleUp">
                            <div className="w-16 h-16 bg-emerald-600 text-white rounded-full flex items-center justify-center mx-auto shadow-xl">
                                <CheckCircle2 className="w-8 h-8" />
                            </div>
                            <span className="bg-emerald-200 text-emerald-900 text-xs font-black uppercase px-3 py-1 rounded-full">
                                Dossier de Courtage Initié
                            </span>
                            <h3 className="text-2xl font-black text-slate-900 dark:text-white">
                                Votre Demande de Cotation Proforma a été transmise
                            </h3>
                            <p className="text-slate-600 dark:text-slate-300 text-sm max-w-xl mx-auto leading-relaxed">
                                Référence dossier : <strong className="text-emerald-700 dark:text-emerald-400 font-mono text-base">{orderReference}</strong>
                                <br />
                                <strong className="text-slate-800 dark:text-white">{brokerageChannel.headline}</strong> : notre équipe prend contact sous 24h ouvrées pour la facture proforma officielle, le dossier d’exonération fiscale/douanière et le montage financier.
                            </p>
                            <div className="pt-4 flex justify-center gap-4">
                                <button
                                    onClick={() => setIsOrderSubmitted(false)}
                                    className="btn-secondary !text-xs !py-3 !px-5 font-bold uppercase"
                                >
                                    Modifier ou Faire une Autre Simulation
                                </button>
                                <button
                                    onClick={onClose}
                                    className="btn-primary !text-xs !py-3 !px-6 font-black uppercase"
                                >
                                    Fermer et Retourner au Tableau de Bord
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border-2 border-slate-200 dark:border-slate-800 shadow-xl space-y-6">
                            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                                <div>
                                    <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                                        <FileText className="w-5 h-5 text-emerald-600" />
                                        Déclencher une Demande de Courtage / Cotation Proforma
                                    </h3>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        Équipement ciblé : <strong>{selectedEquipment.title}</strong> (~{formatCurrency(selectedEquipment.priceFcfa)})
                                    </p>
                                    <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 mt-1">
                                        {brokerageChannel.badge} · {brokerageChannel.executionSummary}
                                    </p>
                                </div>
                            </div>

                            <AntiScamBanner compact />

                            {brokerageError && (
                                <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-xs font-bold text-red-700 dark:text-red-300">
                                    {brokerageError}
                                </div>
                            )}

                            <form onSubmit={handleTriggerOrder} className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 uppercase">
                                            Nom / Société Exploitation *
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={clientName}
                                            onChange={(e) => setClientName(e.target.value)}
                                            placeholder="Ex: Ferme Agro-Élite SA"
                                            className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-medium focus:ring-2 focus:ring-emerald-500 outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 uppercase">
                                            Téléphone WhatsApp *
                                        </label>
                                        <input
                                            type="tel"
                                            required
                                            value={clientPhone}
                                            onChange={(e) => setClientPhone(e.target.value)}
                                            placeholder="Ex: +229 97 00 00 00"
                                            className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-medium focus:ring-2 focus:ring-emerald-500 outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 uppercase">
                                            Pays & Région de Livraison *
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={deliveryCountry}
                                            onChange={(e) => setDeliveryCountry(e.target.value)}
                                            placeholder="Ex: Bénin (Allada / Parakou)"
                                            className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-medium focus:ring-2 focus:ring-emerald-500 outline-none"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 uppercase">
                                            Mode d'Acquisition Souhaité
                                        </label>
                                        <select
                                            value={acquisitionMode}
                                            onChange={(e) => setAcquisitionMode(e.target.value as any)}
                                            className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-medium focus:ring-2 focus:ring-emerald-500 outline-none"
                                        >
                                            <option value="leasing">Crédit-Bail / Leasing Agricole (Mensualités)</option>
                                            <option value="comptant">Achat Comptant Clés en Main</option>
                                            <option value="subvention">Programme / Subvention État & Bailleurs</option>
                                        </select>
                                    </div>
                                    <div className="md:col-span-2 flex items-end">
                                        <button
                                            type="submit"
                                            disabled={orderLoading || !isPremium}
                                            className={`w-full py-4 rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-xl ${
                                                isPremium 
                                                    ? 'bg-gradient-to-r from-emerald-600 to-teal-700 text-white hover:scale-[1.01]' 
                                                    : 'bg-slate-300 text-slate-500 cursor-not-allowed'
                                            }`}
                                        >
                                            {orderLoading ? (
                                                <>
                                                    <Loader2 className="w-5 h-5 animate-spin" />
                                                    <span>Transmission du dossier de courtage...</span>
                                                </>
                                            ) : isPremium ? (
                                                <>
                                                    <span>Générer Mandat de Courtage & Demande Proforma</span>
                                                    <ArrowRight className="w-5 h-5" />
                                                </>
                                            ) : (
                                                <span>🔒 Réservé aux Membres Premium (Souscrire pour commander)</span>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </form>
                        </div>
                    )}

                </div>
            </div>
        </div>
    );
};
