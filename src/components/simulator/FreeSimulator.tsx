import React, { useState, useEffect, useCallback } from 'react';
import { MapPin, Search, Loader2, Lock, ArrowRight, AlertTriangle, CheckCircle, Calculator, Info, ChevronDown, Sprout, Coins, FileText, Sparkles, Snowflake, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { crops as allCrops } from '../../data/crops';
import LocationPicker from '../ui/LocationPicker';
import { agroServices } from '../../services/agroServices';
import type { SoilData } from '../../types/simulator';
import { calculateLivestockViability, LivestockViabilityInput } from '../../services/livestockViabilityService';
import { livestockGuides } from '../../data/livestockGuides';
import { Link } from 'react-router-dom';
import { useDirectory } from '../../hooks/useDirectory';
import RecommendedProviders from './RecommendedProviders';
import AgroecologyInsightsCard from './AgroecologyInsightsCard';
import Logo from '../Logo';
import { pb, isPocketBaseConfigured, pocStorage } from '../../lib/pocketbase';
import { calculateColdChainImpact, isEligibleForColdChain, ARDMAC_PUREVER_CONFIG } from '../../services/coldChainService';
import { calculatePiscicultureViability, PiscicultureInput, PiscicultureCycleResult } from '../../services/piscicultureService';
import { customsExemptionService } from '../../services/customsExemptionService';
import { parseCostAmount } from '../../services/calculationService';

const FreeSimulator = ({
    onUpgrade,
    initialData,
}: {
    onUpgrade: (data?: {
        gps: string;
        cropId: string;
        country: string;
        userProfile?: string;
        area?: string;
        livestockBudget?: string;
        farmingModel?: 'standard' | 'modern' | 'bio';
        useColdChain?: boolean;
        livestockInputs?: any;
    }) => void;
    initialData?: { cropId?: string; landId?: string; gps?: string; country?: string; area?: string } | null;
}) => {
    const [gps, setGps] = useState(initialData?.gps || '');
    const [area, setArea] = useState(initialData?.area || '1');
    const [selectedCrop, setSelectedCrop] = useState(initialData?.cropId || '');
    const [loading, setLoading] = useState(false);
    const [simError, setSimError] = useState<string | null>(null);
    const { organizations, loading: orgsLoading, userLocation } = useDirectory();
    const { user } = useAuth();
    const [savedLands, setSavedLands] = useState<{ id: string; name: string; size: number; region: string; latitude?: number; longitude?: number }[]>([]);
    const [selectedLandId, setSelectedLandId] = useState(initialData?.landId || '');
    const [countryName, setCountryName] = useState<string>(initialData?.country || 'Bénin');
    const [userProfile, setUserProfile] = useState<'investor_absent' | 'farmer_self' | 'multidisciplinary_ferme'>('investor_absent');
    const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);
    const [openSection, setOpenSection] = useState<'details' | 'alternatives' | 'providers' | null>(null);
    
    // État pour élevage et chaîne du froid
    const [isLivestock, setIsLivestock] = useState(false);
    const [livestockBudget, setLivestockBudget] = useState('5000000'); // FCFA
    const [farmingModel, setFarmingModel] = useState<'standard' | 'modern' | 'bio'>('modern');
    const [useColdChain, setUseColdChain] = useState(false);
    const [coldChainImpact, setColdChainImpact] = useState<any>(null);
    const [livestockInputs, setLivestockInputs] = useState({
        hasShelter: false,
        shelterQuality: 'none' as 'none' | 'basic' | 'good' | 'excellent',
        waterAccess: 'limited' as 'none' | 'limited' | 'regular' | 'abundant',
        waterQuality: 'acceptable' as 'poor' | 'acceptable' | 'good',
        hasShade: false,
        technicalSkill: 'beginner' as 'beginner' | 'intermediate' | 'expert',
        hasVetAccess: false,
        marketProximity: 'medium' as 'far' | 'medium' | 'close'
    });

    // État pour la pisciculture
    const [isPisciculture, setIsPisciculture] = useState(false);
    const [piscicultureVolume, setPiscicultureVolume] = useState('50'); // m³
    const [piscicultureWaterSource, setPiscicultureWaterSource] = useState<'forage' | 'riviere' | 'puits' | 'pluie_retention' | 'reseau'>('forage');
    const [piscicultureEnergy, setPiscicultureEnergy] = useState<'secteur' | 'solaire' | 'groupe_electrogene' | 'mixte' | 'aucune'>('solaire');
    const [piscicultureTech, setPiscicultureTech] = useState<'debutant' | 'intermediaire' | 'expert'>('debutant');
    const [piscicultureSystem, setPiscicultureSystem] = useState<'bacs_hors_sol' | 'etangs_terre' | 'cages_flottantes' | 'aquaponie'>('bacs_hors_sol');

    const handleUpgradeInternal = () => {
        onUpgrade({
            gps,
            cropId: selectedCrop,
            country: countryName,
            userProfile,
            area,
            livestockBudget,
            farmingModel,
            useColdChain,
            livestockInputs,
        });
    };

    useEffect(() => {
        if (user) {
            const fetchLands = async () => {
                try {
                    const records = isPocketBaseConfigured
                        ? await pb.collection('land_profiles').getFullList({ filter: `user_id = "${user.id}"` })
                        : pocStorage.get<any[]>('land_profiles', []).filter((l) => l.user_id === user.id);
                    if (records) {
                        setSavedLands(records as any);

                        const params = new URLSearchParams(window.location.search);
                        const landId = initialData?.landId || params.get('land_id');
                        if (landId) {
                            const land = records.find((l: any) => l.id === landId);
                            if (land) {
                                setSelectedLandId(landId);
                                if (land.size) setArea(String(land.size));
                                if (land.latitude && land.longitude) {
                                    setGps(`${land.latitude.toFixed(4)}, ${land.longitude.toFixed(4)}`);
                                }
                            }
                        }
                    }
                } catch {
                    const localLands = pocStorage.get<any[]>('land_profiles', []).filter((l) => l.user_id === user.id);
                    setSavedLands(localLands);
                }
            };
            fetchLands();
        }
    }, [user, initialData?.landId]);
    
    // Détecter si la sélection est un élevage ou de la pisciculture
    useEffect(() => {
        if (selectedCrop) {
            const crop = allCrops.find(c => c.id === selectedCrop);
            setIsLivestock(crop?.category === 'livestock');
            setIsPisciculture(crop?.category === 'pisciculture');
        }
    }, [selectedCrop]);

    const handleLandSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const id = e.target.value;
        setSelectedLandId(id);
        const land = savedLands.find(l => l.id === id);
        if (land && land.latitude && land.longitude) {
            setGps(`${land.latitude.toFixed(4)}, ${land.longitude.toFixed(4)}`);
        } else {
            if (!id) setGps('');
        }
    };

    const handleLocationSelect = useCallback(async (lat: number, lng: number) => {
        setGps(`${lat.toFixed(4)}, ${lng.toFixed(4)}`);
        const country = await agroServices.getCountryFromCoordinates(lat, lng);
        setCountryName(country);
    }, []);

    const getNationalContext = (cropId: string, country: string) => {
        const c = country.toLowerCase();
        const msg = `Cette culture présente un potentiel intéressant pour le marché local de ${country}. Une étude de marché spécifique est recommandée.`;

        if (cropId === 'ananas') {
            if (c.includes('benin') || c.includes('bénin')) return "Le Bénin est le 4ème exportateur africain d'ananas (Pain de Sucre). La variété Pain de Sucre est labellisée IG (Indication Géographique). Potentiel énorme à Allada/Zè.";
            if (c.includes('ivoire')) return "La Côte d'Ivoire est un leader historique. La variété MD2 est privilégiée pour l'export Europe. Zone idéale : Bonoua.";
        }
        if (cropId === 'cacao') {
            if (c.includes('ivoire')) return "1er producteur mondial (40% de l'offre). Le prix bord champ est fixé par l'État (CCC). Attention au Swollen Shoot dans certaines zones.";
            if (c.includes('cameroun')) return "Cacao 'Rouge' très prisé. Le marché est libéralisé, offrant des opportunités de vente directe aux chocolatiers premium.";
        }
        if (cropId === 'anacarde') {
            if (c.includes('ivoire')) return "1er producteur mondial. La transformation locale est fortement subventionnée par l'État. Zone : Nord et Centre.";
            if (c.includes('benin')) return "Filière majeure (2ème export après le coton). Interdiction d'exportation de noix brutes à partir de 2024 (à vérifier), focus sur la transformation.";
        }
        if (cropId === 'mais') {
            return "Culture vivrière de base. La demande est constante pour l'alimentation humaine et animale (aviculture).";
        }
        return msg;
    };

    const [result, setResult] = useState<{
        status: 'favorable' | 'risky';
        soilData: SoilData & { isPisciculture?: boolean; isLivestock?: boolean };
        recommendations: any;
        message: string;
        cropId?: string;
        estimatedProfit?: string;
        estimatedRevenue?: string;
        successPercentage?: number;
        coherenceExplanation?: string;
        amendment?: any;
        adaptedCrops?: any[];
        explanationText?: string;
        isCoherent?: boolean;
    } | null>(null);

    const simulatePisciculture = () => {
        try {
            const vol = parseFloat(piscicultureVolume || '50');
            const userBudgetNum = parseFloat(livestockBudget || '3000000');
            const input: PiscicultureInput = {
                species: selectedCrop as any,
                systemType: piscicultureSystem,
                totalVolumeM3: vol,
                budget: userBudgetNum,
                waterSource: piscicultureWaterSource,
                energyType: piscicultureEnergy,
                techLevel: piscicultureTech,
                hasMarketAccess: true,
                nearUrbanCenter: true,
                country: countryName || 'Bénin'
            };
            const viability = calculatePiscicultureViability(input);

            const estimatedRevenue = new Intl.NumberFormat('fr-FR', {
                style: 'currency',
                currency: 'XOF',
                maximumFractionDigits: 0
            }).format(viability.chiffreAffairesAnnuel);

            const estimatedProfit = new Intl.NumberFormat('fr-FR', {
                style: 'currency',
                currency: 'XOF',
                maximumFractionDigits: 0
            }).format(viability.beneficeAnnuel);

            const isCoherent = viability.viabilityStatus === 'tres_viable' || viability.viabilityStatus === 'viable';
            const isDiscouraged = viability.viabilityStatus === 'non_viable';
            const coherenceExplanation = isCoherent
                ? `✅ Projet Aquacole viable ! Modèle ${viability.systemType} dimensionné à ${viability.nombrePoissons} poissons pour ${vol} m³.`
                : `⚠️ ${viability.weaknesses[0] || 'Des ajustements budgétaires ou d\'infrastructures sont nécessaires.'}`;

            const explanationText = `Faisabilité aquacole pour ${viability.species} : La production en ${viability.systemType} est indépendante de la fertilité chimique du sol. Toutefois, l'eau des bassins riche en nutriments est un engrais naturel exceptionnel pour fertiliser des cultures maraîchères sur le sol de votre parcelle.`;

            const fakeSoilData = {
                texture: 'limoneux' as any,
                ph: 7.0,
                organicMatter: 'moyen' as any,
                moisture: 'bon' as any,
                nitrogen: 'moyen' as any,
                source: 'Calcul Piscicole' as any,
                confidence: 'high' as any,
                regionDetected: countryName || 'Bénin',
                isPisciculture: true
            };

            const granularRecs = agroServices.getGranularRecommendations(fakeSoilData.texture, 4);
            const adaptedCrops = granularRecs.slice(0, 3).map(r => {
                const c = allCrops.find(crop => crop.id === r.cropId);
                return { name: c?.name || '', score: r.score };
            });

            setResult({
                status: isDiscouraged ? 'risky' : 'favorable',
                soilData: fakeSoilData,
                recommendations: {
                    advice: viability.recommendations.join('. ') || 'Consultez un technicien aquacole.',
                    suitable: isCoherent ? [selectedCrop] : [],
                    discouraged: isDiscouraged ? [selectedCrop] : [],
                    amendments: viability.recommendations
                },
                message: viability.recommendations[0] || 'Simulation de pisciculture.',
                cropId: selectedCrop,
                estimatedProfit,
                estimatedRevenue,
                successPercentage: viability.viabilityScore,
                coherenceExplanation,
                amendment: null,
                adaptedCrops,
                explanationText,
                isCoherent
            });
        } catch (e) {
            console.error("Pisciculture simulation error", e);
        } finally {
            setLoading(false);
        }
    };

    const simulateFree = async () => {
        setLoading(true);
        try {
            // Si c'est un élevage, utiliser la simulation spécifique élevage
            if (isLivestock) {
                await simulateLivestock();
                return;
            }

            // Si c'est de la pisciculture, utiliser la simulation spécifique
            if (isPisciculture) {
                await simulatePisciculture();
                return;
            }
            
            const [lat, lng] = gps.split(',').map((s: string) => parseFloat(s.trim()));
            const soilData = await agroServices.getSoilData(lat, lng);
            const recommendations = agroServices.getRecommendations(soilData, selectedCrop);
            
            // Calculate Success Percentage
            const granularRecs = agroServices.getGranularRecommendations(soilData.texture, 8);
            const cropRec = granularRecs.find(r => r.cropId === selectedCrop);
            const successPercentage = cropRec ? cropRec.score : 50; // default 50% if not found

            // Coherence & Improvements
            const textureTypes = ['limoneux', 'sableux', 'argileux', 'latéritique', 'franco-sableux'];
            let maxRev = 0;
            let idealSoil = '';
            textureTypes.forEach(t => {
                const rev = agroServices.calculateRefinedRevenue(selectedCrop, parseFloat(area || '1'), t);
                if (rev && rev.annualRevenue > maxRev) {
                    maxRev = rev.annualRevenue;
                    idealSoil = t;
                }
            });

            const actualRevData = agroServices.calculateRefinedRevenue(selectedCrop, parseFloat(area || '1'), soilData.texture);
            const actualRev = actualRevData ? actualRevData.annualRevenue : 0;
            const lossPercent = maxRev > 0 ? ((maxRev - actualRev) / maxRev) * 100 : 0;
            
            // CORRECTION: isCoherent doit aussi vérifier le score de compatibilité, pas seulement la perte de revenu
            const isCoherent = lossPercent < 30 && successPercentage >= 70;
            const isPartiallyCoherent = successPercentage >= 40 && successPercentage < 70;
            
            let coherenceExplanation = '';
            if (isCoherent) {
                coherenceExplanation = `Choix très cohérent ! Le sol ${soilData.texture} est bien adapté à cette culture.`;
            } else if (isPartiallyCoherent) {
                coherenceExplanation = `Choix acceptable avec précautions. Le sol ${soilData.texture} peut convenir mais nécessite des aménagements.`;
            } else {
                coherenceExplanation = `Choix risqué. Cette culture préfère un sol ${idealSoil}, alors que votre sol est ${soilData.texture}.`;
            }

            const amendment = !isCoherent ? agroServices.getAmendmentRecommendations(selectedCrop, soilData.texture) : null;
            
            // Adapted Crops (filtrer les entrées sans nom correspondant dans crops.ts)
            const adaptedCrops = granularRecs
                .filter(r => r.category === 'optimal' || r.category === 'good')
                .map(r => {
                    const c = allCrops.find(crop => crop.id === r.cropId);
                    return { name: c?.name || '', score: r.score };
                })
                .filter(r => r.name.length > 0)
                .slice(0, 3);

            const cropName = allCrops.find(c => c.id === selectedCrop)?.name || '';
            const isDiscouraged = recommendations.discouraged.some((d: string) => d.toLowerCase().includes(cropName.toLowerCase()));

            let estimatedProfit = "Non disponible";
            let estimatedRevenue = "Non disponible";
            const areaNum = Math.max(0.1, parseFloat(area) || 1);
            // IDs des cultures à cycle long (> 12 mois avant première récolte)
            const LONG_CYCLE_CROPS: Record<string, { firstHarvestLabel: string; firstProfitYear: number }> = {
                'ananas':              { firstHarvestLabel: '18 mois', firstProfitYear: 2 },
                'palmier_huile':       { firstHarvestLabel: '3-4 ans', firstProfitYear: 4 },
                'mangue-contre-saison':{ firstHarvestLabel: '4 ans',   firstProfitYear: 5 },
                'njansan':             { firstHarvestLabel: '3-4 ans', firstProfitYear: 4 },
                'bobimbi':             { firstHarvestLabel: '2-3 ans', firstProfitYear: 3 },
                'raisin':              { firstHarvestLabel: '2-3 ans', firstProfitYear: 3 },
                'pitaya':              { firstHarvestLabel: '12-18 mois', firstProfitYear: 2 },
                'anacarde_benin':      { firstHarvestLabel: '3 ans',  firstProfitYear: 4 },
                'macadamia':           { firstHarvestLabel: '4-5 ans', firstProfitYear: 5 },
                'avocat':              { firstHarvestLabel: '3-4 ans', firstProfitYear: 4 },
                'canne_sucre':         { firstHarvestLabel: '12-18 mois', firstProfitYear: 2 },
                'jatropha':            { firstHarvestLabel: '2-3 ans', firstProfitYear: 3 },
            };
            const longCycleInfo = LONG_CYCLE_CROPS[selectedCrop];
            const refinedData = agroServices.calculateRefinedRevenue(selectedCrop, areaNum, soilData.texture);

            if (longCycleInfo) {
                estimatedRevenue = `Revenus dès l'An ${longCycleInfo.firstProfitYear}`;
                estimatedProfit = `__LONG_CYCLE__${longCycleInfo.firstHarvestLabel}__${longCycleInfo.firstProfitYear}`;
            } else if (refinedData) {
                estimatedRevenue = new Intl.NumberFormat('fr-FR', {
                    style: 'currency',
                    currency: 'XOF',
                    maximumFractionDigits: 0
                }).format(refinedData.annualRevenue);

                const cropConfig = allCrops.find(c => c.id === selectedCrop);
                const invPerHa = parseCostAmount(cropConfig?.keyPoints?.investment?.initial, 1_200_000);
                const invInit = invPerHa * areaNum;

                const profitVal = refinedData.annualRevenue - invInit;
                estimatedProfit = profitVal < 0
                    ? `__SMALL_LOSS__${Math.abs(Math.round(profitVal))}`
                    : new Intl.NumberFormat('fr-FR', {
                        style: 'currency',
                        currency: 'XOF',
                        maximumFractionDigits: 0
                    }).format(profitVal);
            }

            const explanationText = `Sur la base de l'estimation zonale de votre parcelle de ${areaNum} ha, le sol estimé est de type ${soilData.texture}. ${coherenceExplanation} Le rendement financier estimé est proportionnel à votre surface.`;
            setSimError(null);

            setResult({
                status: isDiscouraged ? 'risky' : 'favorable',
                soilData,
                recommendations,
                message: recommendations.advice,
                cropId: selectedCrop,
                estimatedProfit,
                estimatedRevenue,
                successPercentage,
                coherenceExplanation,
                amendment,
                adaptedCrops,
                explanationText,
                isCoherent
            });
        } catch (e: any) {
            console.error("Simulation error", e);
            setSimError(e?.message || "Une erreur est survenue lors du calcul. Vérifiez la localisation et la surface.");
        } finally {
            setLoading(false);
        }
    };
    
    // Fonction de simulation pour l'élevage (utilise le moteur unifié livestockViabilityService)
    const simulateLivestock = () => {
        try {
            setSimError(null);
            const userBudgetNum = Math.max(500_000, parseFloat(livestockBudget || '5000000') || 5_000_000);
            const impact = calculateColdChainImpact(selectedCrop, userBudgetNum, useColdChain);
            setColdChainImpact(impact);

            const avgTemp = countryName.toLowerCase().includes('benin') ||
                           countryName.toLowerCase().includes('bénin') ||
                           countryName.toLowerCase().includes('togo') ||
                           countryName.toLowerCase().includes('ghana') ? 28 :
                           countryName.toLowerCase().includes('senegal') ||
                           countryName.toLowerCase().includes('sénégal') ||
                           countryName.toLowerCase().includes('mali') ? 32 : 26;

            const viability = calculateLivestockViability({
                livestockId: selectedCrop,
                hasShelter: livestockInputs.hasShelter,
                shelterQuality: livestockInputs.shelterQuality,
                availableSpace: Math.max(50, (parseFloat(area || '1') || 1) * 10000),
                waterAccess: livestockInputs.waterAccess,
                waterQuality: livestockInputs.waterQuality,
                avgTemperature: avgTemp,
                hasShade: livestockInputs.hasShade,
                budget: userBudgetNum,
                technicalSkill: livestockInputs.technicalSkill,
                hasVetAccess: livestockInputs.hasVetAccess,
                marketProximity: livestockInputs.marketProximity
            });

            const modelBonus = farmingModel === 'bio' ? 1.15 : farmingModel === 'modern' ? 1.08 : 1.0;
            const coldChainPremium = useColdChain && impact.isEligible ? 1.18 : 1.0;
            const finalAnimalCount = viability.maxAnimalsRecommended;

            const isCoherent = viability.overallScore >= 50;
            const isDiscouraged = viability.status === 'not_viable';

            const coherenceExplanation = isCoherent
                ? `Projet viable ! Modèle ${farmingModel.toUpperCase()} dimensionné à ${finalAnimalCount} têtes (prix moyen ~${viability.estimatedSalePricePerAnimal.toLocaleString('fr-FR')} FCFA/tête) sur ${viability.cyclesPerYear} cycle(s)/an.`
                : `${viability.weaknesses[0] || 'Des ajustements budgétaires ou techniques sont nécessaires.'}`;

            const cropConfig = allCrops.find(c => c.id === selectedCrop);

            const totalRevenue = Math.round(viability.estimatedAnnualRevenue * modelBonus * coldChainPremium);
            const extraColdCost = useColdChain && !impact.requiresCredit ? ARDMAC_PUREVER_CONFIG.costFcfa : 0;
            const totalCost = Math.round(viability.estimatedAnnualCost + extraColdCost);
            const profit = totalRevenue - totalCost;

            const estimatedRevenue = new Intl.NumberFormat('fr-FR', {
                style: 'currency',
                currency: 'XOF',
                maximumFractionDigits: 0
            }).format(totalRevenue);

            const estimatedProfit = profit < 0
                ? `__SMALL_LOSS__${Math.abs(Math.round(profit))}`
                : new Intl.NumberFormat('fr-FR', {
                    style: 'currency',
                    currency: 'XOF',
                    maximumFractionDigits: 0
                }).format(profit);

            const explanationText = `Faisabilité zoo-économique pour ${cropConfig?.name || selectedCrop} : cheptel calibré à ${finalAnimalCount} têtes d'après votre budget (${userBudgetNum.toLocaleString('fr-FR')} FCFA) et votre espace disponible. Le sol de la parcelle peut être valorisé pour le fourrage et le compostage des déjections.`;
            
            // Faux soilData pour compatibilité UI
            const fakeSoilData = {
                texture: 'limoneux' as any,
                ph: 7.0,
                organicMatter: 'moyen' as any,
                moisture: 'bon' as any,
                nitrogen: 'moyen' as any,
                source: 'iSDAsoil (Simulation)' as any,
                confidence: 'high' as any,
                regionDetected: countryName || 'Bénin',
                isLivestock: true
            };

            const granularRecs = agroServices.getGranularRecommendations(fakeSoilData.texture, 4);
            const adaptedCrops = granularRecs.slice(0, 3).map(r => {
                const c = allCrops.find(crop => crop.id === r.cropId);
                return { name: c?.name || '', score: r.score };
            });
            
            setResult({
                status: isDiscouraged ? 'risky' : 'favorable',
                soilData: fakeSoilData,
                recommendations: {
                    advice: viability.recommendations.join('. ') || 'Consultez un vétérinaire pour validation.',
                    suitable: isCoherent ? [selectedCrop] : [],
                    discouraged: isDiscouraged ? [selectedCrop] : [],
                    amendments: viability.recommendations
                },
                message: viability.recommendations[0] || 'Analyse d\'élevage basée sur votre budget.',
                cropId: selectedCrop,
                estimatedProfit,
                estimatedRevenue,
                successPercentage: viability.overallScore,
                coherenceExplanation,
                amendment: null,
                adaptedCrops,
                explanationText,
                isCoherent
            });
        } catch (e) {
            console.error("Livestock simulation error", e);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-2xl mx-auto">
            <div className="text-center mb-10">
                <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Simulation Rapide</h2>
                <p className="text-slate-500 dark:text-slate-400 mt-2">Vérifiez la viabilité de votre terrain en 2 minutes gratuitement.</p>
            </div>

            <div className="space-y-8">
                {/* CALCULATION LOADER */}
                {loading && (
                    <div className="bg-white/50 backdrop-blur-sm rounded-3xl p-20 flex flex-col items-center justify-center space-y-6 animate-fadeIn">
                        <Logo animated={true} showText={false} />
                        <div className="text-center">
                            <p className="text-emerald-900 font-black tracking-widest text-xs uppercase animate-pulse">
                                Estimation Agro-Financière en cours...
                            </p>
                        </div>
                    </div>
                )}

                {!loading && !result && (
                    <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl shadow-xl border border-slate-100 dark:border-slate-800 space-y-6">
                        {/* WIZARD STEPS HEADER */}
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-2">
                            <button
                                type="button"
                                onClick={() => setCurrentStep(1)}
                                className={`flex items-center gap-2 text-xs font-black uppercase tracking-wider transition-colors ${currentStep === 1 ? 'text-emerald-600' : 'text-slate-400'}`}
                            >
                                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${currentStep === 1 ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>1</span>
                                <span>Pays & Terrain</span>
                            </button>
                            <span className="text-slate-300 dark:text-slate-700">──</span>
                            <button
                                type="button"
                                onClick={() => setCurrentStep(2)}
                                className={`flex items-center gap-2 text-xs font-black uppercase tracking-wider transition-colors ${currentStep === 2 ? 'text-emerald-600' : 'text-slate-400'}`}
                            >
                                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${currentStep === 2 ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>2</span>
                                <span>Spéculation</span>
                            </button>
                            <span className="text-slate-300 dark:text-slate-700">──</span>
                            <button
                                type="button"
                                onClick={() => setCurrentStep(3)}
                                className={`flex items-center gap-2 text-xs font-black uppercase tracking-wider transition-colors ${currentStep === 3 ? 'text-emerald-600' : 'text-slate-400'}`}
                            >
                                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${currentStep === 3 ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>3</span>
                                <span>Gouvernance & Profil</span>
                            </button>
                        </div>

                        {/* ÉTAPE 1 : PAYS & TERRAIN */}
                        {currentStep === 1 && (
                            <div className="space-y-5 animate-fadeIn">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 uppercase tracking-wider">
                                        🌍 Pays d'implantation du projet
                                    </label>
                                    <select
                                        className="w-full p-4 bg-slate-50 dark:bg-slate-800 border-none rounded-xl font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                                        value={countryName}
                                        onChange={(e) => setCountryName(e.target.value)}
                                    >
                                        <option value="Bénin">🇧🇯 Bénin (Exonération intégrale Douane & TVA)</option>
                                        <option value="Togo">🇹🇬 Togo (Exonération intégrale Matériel Agricole)</option>
                                        <option value="Côte d'Ivoire">🇨🇮 Côte d'Ivoire (Régime Déclaration Code Agricole)</option>
                                        <option value="Sénégal">🇸🇳 Sénégal (Plan Sénégal Émergent / TVA suspendue)</option>
                                        <option value="Burkina Faso">🇧🇫 Burkina Faso (Dégrèvement fiscal douanier)</option>
                                        <option value="Mali">🇲🇱 Mali (Loi d'Orientation Agricole)</option>
                                        <option value="Cameroun">🇨🇲 Cameroun (Régime Préférentiel Investissement Privé)</option>
                                        <option value="Guinée">🇬🇳 Guinée</option>
                                        <option value="Ghana">🇬🇭 Ghana</option>
                                        <option value="Niger">🇳🇪 Niger</option>
                                    </select>
                                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-1">
                                        ✓ {customsExemptionService.getCountryBenefit(countryName).highlight}
                                    </p>
                                </div>

                                {/* Localisation GPS (uniquement si non purement hors-sol) */}
                                <div className="space-y-3">
                                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                                        📍 Coordonnées GPS / Carte de la parcelle
                                    </label>
                                    <LocationPicker onLocationSelect={handleLocationSelect} />
                                    {gps ? (
                                        <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold text-right flex items-center justify-end gap-1">
                                            <CheckCircle className="h-3.5 w-3.5" /> Coordonnées : {gps} {countryName && `(${countryName})`}
                                        </p>
                                    ) : (
                                        <p className="text-xs text-slate-400 dark:text-slate-500 text-right">
                                            Cliquez sur la carte ou saisissez les coordonnées pour calibrer le sol
                                        </p>
                                    )}
                                </div>

                                {user && savedLands.length > 0 && (
                                    <div className="space-y-2">
                                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                                            ★ Utiliser un terrain enregistré dans votre compte
                                        </label>
                                        <select
                                            className="w-full p-3.5 bg-slate-50 dark:bg-slate-800 border-none rounded-xl font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                                            value={selectedLandId}
                                            onChange={handleLandSelect}
                                        >
                                            <option value="" className="dark:bg-slate-800">-- Sélectionner une parcelle existante --</option>
                                            {savedLands.map((l) => (
                                                <option key={l.id} value={l.id} className="dark:bg-slate-800">
                                                    {l.name} ({l.size} ha - {l.region})
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                )}

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 uppercase tracking-wider">
                                        📐 Superficie disponible (Hectares)
                                    </label>
                                    <input
                                        type="number"
                                        className="w-full p-4 bg-slate-50 dark:bg-slate-800 border-none rounded-xl font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                                        value={area}
                                        onChange={(e) => setArea(e.target.value)}
                                        min="0.1"
                                        step="0.1"
                                        placeholder="Ex: 2.5"
                                    />
                                </div>

                                <div className="pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setCurrentStep(2)}
                                        className="w-full py-3.5 bg-slate-900 text-white dark:bg-emerald-600 rounded-xl font-black uppercase tracking-wider text-xs flex items-center justify-center gap-2 hover:bg-slate-800"
                                    >
                                        Étape Suivante : Spéculation →
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* ÉTAPE 2 : SPÉCULATION */}
                        {currentStep === 2 && (
                            <div className="space-y-5 animate-fadeIn">
                                <div className="space-y-3">
                                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                                        🌱 Choisissez la production à tester
                                    </label>
                                    <select
                                        className="w-full p-4 bg-slate-50 dark:bg-slate-800 border-none rounded-xl font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                                        value={selectedCrop}
                                        onChange={(e) => setSelectedCrop(e.target.value)}
                                    >
                                        <option value="" className="dark:bg-slate-800">Sélectionnez ce que vous souhaitez tester...</option>
                                        <optgroup label="🐟 Pisciculture / Aquaculture">
                                            {allCrops.filter(c => c.category === 'pisciculture').map((c) => (
                                                <option key={c.id} value={c.id} className="dark:bg-slate-800">{c.name}</option>
                                            ))}
                                        </optgroup>
                                        <optgroup label="🌾 Cultures Conventionnelles & Innovantes">
                                            {allCrops.filter(c => c.category !== 'pisciculture' && c.category !== 'livestock').map((c) => (
                                                <option key={c.id} value={c.id} className="dark:bg-slate-800">{c.name}</option>
                                            ))}
                                        </optgroup>
                                        <optgroup label="🐄 Élevage / Production Animale">
                                            {allCrops.filter(c => c.category === 'livestock').map((c) => (
                                                <option key={c.id} value={c.id} className="dark:bg-slate-800">{c.name}</option>
                                            ))}
                                        </optgroup>
                                    </select>

                                    {/* National Context Info Panel */}
                                    {selectedCrop && countryName && !isLivestock && !isPisciculture && (
                                        <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800 rounded-xl p-4 animate-fade-in text-sm text-slate-700 dark:text-slate-300">
                                            <p className="font-bold text-blue-900 dark:text-blue-300 mb-1 leading-tight">
                                                Contexte : {allCrops.find(c => c.id === selectedCrop)?.name} au {countryName}
                                            </p>
                                            <p className="text-xs leading-relaxed opacity-90">
                                                {getNationalContext(selectedCrop, countryName)}
                                            </p>
                                        </div>
                                    )}
                                </div>

                                <div className="flex gap-3 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setCurrentStep(1)}
                                        className="py-3 px-4 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl font-bold text-xs"
                                    >
                                        ← Retour
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setCurrentStep(3)}
                                        disabled={!selectedCrop}
                                        className="flex-1 py-3.5 bg-slate-900 text-white dark:bg-emerald-600 rounded-xl font-black uppercase tracking-wider text-xs flex items-center justify-center gap-2 hover:bg-slate-800 disabled:opacity-50"
                                    >
                                        Étape Suivante : Gouvernance →
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* ÉTAPE 3 : GOUVERNANCE & PROFIL INVESTISSEUR */}
                        {currentStep === 3 && (
                            <div className="space-y-5 animate-fadeIn">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 uppercase tracking-wider">
                                        👤 Votre mode d'exploitation et de présence
                                    </label>
                                    <div className="grid grid-cols-1 gap-3">
                                        <button
                                            type="button"
                                            onClick={() => setUserProfile('investor_absent')}
                                            className={`p-4 rounded-2xl text-left border-2 transition-all flex items-start gap-3.5 ${userProfile === 'investor_absent' ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20' : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'}`}
                                        >
                                            <div className="text-2xl mt-0.5">🏢</div>
                                            <div>
                                                <p className="font-bold text-sm text-slate-900 dark:text-white">
                                                    Investisseur Non-Résident / Métayage
                                                </p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                    Propriétaire absent de la parcelle, gestion confiée à un métayer ou gérant local. Recommandation Télématique IoT et suivi GPS incluse.
                                                </p>
                                            </div>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => setUserProfile('farmer_self')}
                                            className={`p-4 rounded-2xl text-left border-2 transition-all flex items-start gap-3.5 ${userProfile === 'farmer_self' ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20' : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'}`}
                                        >
                                            <div className="text-2xl mt-0.5">🚜</div>
                                            <div>
                                                <p className="font-bold text-sm text-slate-900 dark:text-white">
                                                    Exploitant Direct sur Place
                                                </p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                    Présent au quotidien sur la terre, pilotage direct de la main d'œuvre et des intrants.
                                                </p>
                                            </div>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => setUserProfile('multidisciplinary_ferme')}
                                            className={`p-4 rounded-2xl text-left border-2 transition-all flex items-start gap-3.5 ${userProfile === 'multidisciplinary_ferme' ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20' : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'}`}
                                        >
                                            <div className="text-2xl mt-0.5">🌾</div>
                                            <div>
                                                <p className="font-bold text-sm text-slate-900 dark:text-white">
                                                    Agro-Business / Ferme Mixte Polyvalente
                                                </p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                    Projet d'envergure combinant plusieurs activités (cultures + élevage/pisciculture + location d'engins aux voisins).
                                                </p>
                                            </div>
                                        </button>
                                    </div>
                                </div>

                                <div className="flex gap-3 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setCurrentStep(2)}
                                        className="py-3 px-4 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl font-bold text-xs"
                                    >
                                        ← Retour
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Inputs spécifiques pour l'élevage */}
                        {isLivestock && selectedCrop && (
                            <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 rounded-xl p-4 space-y-4 animate-fade-in">
                                <p className="font-bold text-amber-900 dark:text-amber-400 text-sm flex items-center gap-2">
                                    🐄 Configuration de l'élevage & Budget
                                </p>
                                
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                                        Budget d'investissement envisagé (FCFA)
                                    </label>
                                    <input
                                        type="number"
                                        className="w-full p-3 bg-white dark:bg-slate-800 border border-amber-200 dark:border-slate-700 rounded-xl font-bold text-slate-900 dark:text-white"
                                        value={livestockBudget}
                                        onChange={(e) => setLivestockBudget(e.target.value)}
                                        step="500000"
                                        min="500000"
                                        placeholder="Ex: 5000000"
                                    />
                                    <p className="text-[10px] text-slate-500 mt-1">
                                        La taille de votre élevage sera calculée en fonction de votre capacité financière.
                                    </p>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                                        Modèle d'exploitation souhaité
                                    </label>
                                    <select
                                        className="w-full p-2.5 bg-white dark:bg-slate-800 border border-amber-200 dark:border-slate-700 rounded-lg text-sm font-medium"
                                        value={farmingModel}
                                        onChange={(e) => setFarmingModel(e.target.value as any)}
                                    >
                                        <option value="standard">Standard (Bâtiment traditionnel, équipements basiques)</option>
                                        <option value="modern">Moderne / Technologique (Climatisé, alimentation auto - Recommandé)</option>
                                        <option value="bio">Bio / Plein air (Label premium, plus d'espace requis)</option>
                                    </select>
                                </div>

                                <div className="grid grid-cols-2 gap-2 pt-1">
                                    <label className="flex items-center gap-2 text-sm">
                                        <input 
                                            type="checkbox" 
                                            checked={livestockInputs.hasShelter}
                                            onChange={(e) => setLivestockInputs({...livestockInputs, hasShelter: e.target.checked})}
                                            className="rounded text-emerald-600"
                                        />
                                        Abri existant
                                    </label>
                                    <label className="flex items-center gap-2 text-sm">
                                        <input 
                                            type="checkbox" 
                                            checked={livestockInputs.hasShade}
                                            onChange={(e) => setLivestockInputs({...livestockInputs, hasShade: e.target.checked})}
                                            className="rounded text-emerald-600"
                                        />
                                        Ombrage disponible
                                    </label>
                                </div>
                                
                                <div className="grid grid-cols-2 gap-2">
                                    <select
                                        className="w-full p-2 bg-white dark:bg-slate-800 border border-amber-200 dark:border-slate-700 rounded-lg text-xs"
                                        value={livestockInputs.waterAccess}
                                        onChange={(e) => setLivestockInputs({...livestockInputs, waterAccess: e.target.value as any})}
                                    >
                                        <option value="none">Pas d'accès eau</option>
                                        <option value="limited">Accès eau limité</option>
                                        <option value="regular">Accès eau régulier</option>
                                        <option value="abundant">Eau abondante</option>
                                    </select>
                                    
                                    <select
                                        className="w-full p-2 bg-white dark:bg-slate-800 border border-amber-200 dark:border-slate-700 rounded-lg text-xs"
                                        value={livestockInputs.technicalSkill}
                                        onChange={(e) => setLivestockInputs({...livestockInputs, technicalSkill: e.target.value as any})}
                                    >
                                        <option value="beginner">Débutant</option>
                                        <option value="intermediate">Intermédiaire</option>
                                        <option value="expert">Expert</option>
                                    </select>
                                </div>
                            </div>
                        )}

                        {/* Inputs spécifiques pour la pisciculture */}
                        {isPisciculture && selectedCrop && (
                            <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 rounded-xl p-4 space-y-4 animate-fade-in">
                                <p className="font-bold text-blue-950 dark:text-blue-300 text-sm flex items-center gap-2">
                                    🐟 Configuration de la Pisciculture & Budget
                                </p>
                                
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                                        Budget disponible (FCFA)
                                    </label>
                                    <input
                                        type="number"
                                        className="w-full p-3 bg-white dark:bg-slate-800 border border-blue-200 dark:border-slate-700 rounded-xl font-bold text-slate-900 dark:text-white"
                                        value={livestockBudget}
                                        onChange={(e) => setLivestockBudget(e.target.value)}
                                        step="500000"
                                        min="500000"
                                        placeholder="Ex: 3000000"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                                        Volume total d'élevage (m³)
                                    </label>
                                    <input
                                        type="number"
                                        className="w-full p-3 bg-white dark:bg-slate-800 border border-blue-200 dark:border-slate-700 rounded-xl font-bold text-slate-900 dark:text-white"
                                        value={piscicultureVolume}
                                        onChange={(e) => setPiscicultureVolume(e.target.value)}
                                        min="5"
                                        max="5000"
                                        placeholder="Ex: 50"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                                        Système d'élevage
                                    </label>
                                    <select
                                        className="w-full p-2.5 bg-white dark:bg-slate-800 border border-blue-200 dark:border-slate-700 rounded-lg text-sm font-medium"
                                        value={piscicultureSystem}
                                        onChange={(e) => setPiscicultureSystem(e.target.value as any)}
                                    >
                                        <option value="bacs_hors_sol">Bacs hors-sol (PEHD / Béton)</option>
                                        <option value="etangs_terre">Étangs en terre</option>
                                        <option value="cages_flottantes">Cages flottantes</option>
                                        <option value="aquaponie">Aquaponie (intégration légumes)</option>
                                    </select>
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <label className="block text-[10px] font-bold text-slate-500 mb-1">Source d'eau</label>
                                        <select
                                            className="w-full p-2 bg-white dark:bg-slate-800 border border-blue-200 dark:border-slate-700 rounded-lg text-xs"
                                            value={piscicultureWaterSource}
                                            onChange={(e) => setPiscicultureWaterSource(e.target.value as any)}
                                        >
                                            <option value="forage">Forage</option>
                                            <option value="riviere">Rivière</option>
                                            <option value="puits">Puits</option>
                                            <option value="pluie_retention">Rétention d'eau</option>
                                            <option value="reseau">Réseau public</option>
                                        </select>
                                    </div>
                                    
                                    <div>
                                        <label className="block text-[10px] font-bold text-slate-500 mb-1">Source d'énergie</label>
                                        <select
                                            className="w-full p-2 bg-white dark:bg-slate-800 border border-blue-200 dark:border-slate-700 rounded-lg text-xs"
                                            value={piscicultureEnergy}
                                            onChange={(e) => setPiscicultureEnergy(e.target.value as any)}
                                        >
                                            <option value="solaire">Solaire (Recommandé)</option>
                                            <option value="secteur">Secteur (Réseau)</option>
                                            <option value="groupe_electrogene">Groupe électrogène</option>
                                            <option value="mixte">Mixte</option>
                                            <option value="aucune">Aucune</option>
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-[10px] font-bold text-slate-500 mb-1">Niveau d'expérience technique</label>
                                    <select
                                        className="w-full p-2 bg-white dark:bg-slate-800 border border-blue-200 dark:border-slate-700 rounded-lg text-xs"
                                        value={piscicultureTech}
                                        onChange={(e) => setPiscicultureTech(e.target.value as any)}
                                    >
                                        <option value="debutant">Débutant (moins de 2 ans ou pas de formation)</option>
                                        <option value="intermediaire">Intermédiaire (accompagné ou petite expérience)</option>
                                        <option value="expert">Expert (professionnel aquacole)</option>
                                    </select>
                                </div>
                                
                                <div>
                                    <label className="block text-[10px] font-bold text-slate-500 mb-1">Pays du projet</label>
                                    <select
                                        className="w-full p-2 bg-white dark:bg-slate-800 border border-blue-200 dark:border-slate-700 rounded-lg text-xs"
                                        value={countryName}
                                        onChange={(e) => setCountryName(e.target.value)}
                                    >
                                        <option value="Bénin">Bénin</option>
                                        <option value="Sénégal">Sénégal</option>
                                        <option value="Côte d'Ivoire">Côte d'Ivoire</option>
                                        <option value="Mali">Mali</option>
                                        <option value="Togo">Togo</option>
                                        <option value="Cameroun">Cameroun</option>
                                    </select>
                                </div>
                            </div>
                        )}

                        {/* Option Chaîne du Froid (Ardmac / Purever) pour Élevages et Crops d'exportation */}
                        {selectedCrop && isEligibleForColdChain(selectedCrop) && (
                            <div className="bg-gradient-to-r from-blue-900 to-indigo-900 text-white rounded-2xl p-4 shadow-lg space-y-3 animate-fade-in border border-blue-400/30">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <Snowflake className="w-5 h-5 text-cyan-300 animate-spin-slow" />
                                        <div>
                                            <h4 className="font-bold text-sm text-cyan-100 flex items-center gap-1.5">
                                                Option Chaîne du Froid (Ardmac / Purever)
                                                <span className="bg-cyan-400 text-blue-950 text-[10px] font-black px-1.5 py-0.5 rounded-full uppercase">Haute Valeur</span>
                                            </h4>
                                            <p className="text-[11px] text-blue-200">
                                                Chambre froide modulaire Plug & Play pour la vente en morceaux nobles (filets, cuisses) sans braderie.
                                            </p>
                                        </div>
                                    </div>
                                    <label className="relative inline-flex items-center cursor-pointer">
                                        <input 
                                            type="checkbox" 
                                            checked={useColdChain}
                                            onChange={(e) => setUseColdChain(e.target.checked)}
                                            className="sr-only peer"
                                        />
                                        <div className="w-11 h-6 bg-blue-950 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-400"></div>
                                    </label>
                                </div>

                                {useColdChain && (
                                    <div className="bg-white/10 rounded-xl p-3 text-xs space-y-1.5 border border-white/10">
                                        <p className="font-semibold text-cyan-200">
                                            💡 Valorisation : Permet de vendre vos produits à un équivalent de 3 000 FCFA+ / unité au lieu de 2 400 FCFA.
                                        </p>
                                        {parseFloat(livestockBudget || '0') < ARDMAC_PUREVER_CONFIG.costFcfa && (
                                            <div className="bg-amber-400/20 border border-amber-400/40 rounded-lg p-2 text-amber-200 flex items-start gap-1.5">
                                                <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                                                <span>
                                                    <strong>Financement Crédit Recommandé :</strong> Votre budget ({parseFloat(livestockBudget || '0').toLocaleString('fr-FR')} FCFA) est inférieur au coût de l'équipement ({ARDMAC_PUREVER_CONFIG.costFcfa.toLocaleString('fr-FR')} FCFA). Nous suggérons de solliciter un crédit d'équipement.
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                        
                        {simError && (
                            <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm font-bold flex items-center gap-2">
                                <AlertTriangle className="h-5 w-5 shrink-0" />
                                <span>{simError}</span>
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={simulateFree}
                            disabled={(selectedCrop === '') || (!isPisciculture && !isLivestock && !gps) || loading}
                            className="w-full py-4 bg-emerald-600 text-white rounded-xl font-black uppercase tracking-widest hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            Lancer l'analyse rapide
                        </button>
                    </div>
                )}

                {result && !loading && (
                    <div className="space-y-4 animate-fadeIn">
                        {/* CARTE D'IDENTITÉ PRINCIPALE */}
                        <div className={`bg-white dark:bg-slate-900 rounded-3xl shadow-xl overflow-hidden border-2 ${result.status === 'favorable' ? 'border-emerald-500' : 'border-amber-500'}`}>
                            {/* Header avec verdict */}
                            <div className={`p-6 text-center ${result.status === 'favorable' ? 'bg-emerald-500' : 'bg-amber-500'}`}>
                                <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 rounded-full mb-3">
                                    <span className="text-4xl">{result.status === 'favorable' ? '✅' : '⚠️'}</span>
                                </div>
                                <h3 className="text-2xl font-black text-white mb-1">
                                    {result.status === 'favorable' ? 'Projet Viable' : 'Risques Détectés'}
                                </h3>
                                <p className="text-white/80 text-sm">
                                    {allCrops.find(c => c.id === result.cropId)?.name} • {area} ha • {countryName}
                                </p>
                            </div>

                            {/* Score et revenu */}
                            <div className="p-6 space-y-6">
                                {/* Score de réussite */}
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                                            {result.soilData.isPisciculture ? 'Faisabilité Aquacole' : result.soilData.isLivestock ? 'Faisabilité Élevage' : 'Compatibilité Sol'}
                                        </p>
                                        <p className="text-sm text-slate-600">
                                            {result.soilData.isPisciculture ? `Bacs & Eau • Sol parcelle ${result.soilData.texture}` : result.soilData.isLivestock ? `Enclos & Eau • Sol parcelle ${result.soilData.texture}` : `Sol ${result.soilData.texture}`}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <div className={`text-4xl font-black ${result.successPercentage && result.successPercentage >= 70 ? 'text-emerald-600' : result.successPercentage && result.successPercentage >= 40 ? 'text-amber-600' : 'text-red-600'}`}>
                                            {result.successPercentage}%
                                        </div>
                                        <p className="text-xs text-slate-400 font-bold uppercase">de réussite</p>
                                    </div>
                                </div>

                                {/* Barre de progression */}
                                <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                                    <div 
                                        className={`h-full transition-all duration-1000 ${result.successPercentage && result.successPercentage >= 70 ? 'bg-emerald-500' : result.successPercentage && result.successPercentage >= 40 ? 'bg-amber-500' : 'bg-red-500'}`}
                                        style={{width: `${result.successPercentage}%`}}
                                    />
                                </div>

                                {/* Revenu estimé / Phase de croissance */}
                                {result.estimatedProfit?.startsWith('__LONG_CYCLE__') ? (() => {
                                    const parts = result.estimatedProfit.split('__');
                                    const harvestLabel = parts[2] || '18 mois';
                                    const profitYear = parts[3] || '2';
                                    return (
                                        <div className="bg-amber-50 dark:bg-amber-900/20 rounded-2xl p-5 text-center overflow-hidden">
                                            <p className="text-xs font-bold text-amber-600 uppercase tracking-widest mb-2">🌱 Phase de Croissance (An 1 à An {profitYear})</p>
                                            <p className="text-2xl font-black text-slate-900 dark:text-white mb-1 break-words">
                                                Plantation & Mise en place
                                            </p>
                                            <p className="text-xs text-amber-600/80">Première récolte attendue dans <strong>{harvestLabel}</strong></p>
                                            <div className="mt-3 inline-flex items-center gap-1.5 bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold px-3 py-1.5 rounded-full">
                                                <span>📅</span>
                                                <span>Rentabilité dès l'An {profitYear} — Investissement de long terme</span>
                                            </div>
                                        </div>
                                    );
                                })() : result.estimatedProfit?.startsWith('__SMALL_LOSS__') ? (() => {
                                    const lossVal = parseInt(result.estimatedProfit.replace('__SMALL_LOSS__', ''), 10);
                                    const lossFormatted = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(lossVal);
                                    return (
                                        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-2xl p-5 text-center overflow-hidden">
                                            <p className="text-xs font-bold text-blue-600 uppercase tracking-widest mb-2">Phase d'investissement initial</p>
                                            <p className="text-lg font-black text-slate-900 dark:text-white mb-1 break-words">
                                                Mise de départ : {lossFormatted}
                                            </p>
                                            <p className="text-xs text-blue-600/70 break-words">sur {result.estimatedRevenue} de CA prévu en An 1</p>
                                            <div className="mt-2 inline-flex items-center gap-1.5 bg-blue-100 dark:bg-blue-900/40 text-blue-700 text-xs font-bold px-3 py-1.5 rounded-full">
                                                <span>📈</span>
                                                <span>L'investissement se rentabilise dès l'An 2</span>
                                            </div>
                                        </div>
                                    );
                                })() : (
                                    <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl p-5 text-center overflow-hidden">
                                        <p className="text-xs font-bold text-emerald-600 uppercase tracking-widest mb-2">Profit Net Estimé (An 1)</p>
                                        <p className="text-3xl font-black text-slate-900 dark:text-white mb-1 break-words min-w-0">
                                            {result.estimatedProfit || '---'}
                                        </p>
                                        <p className="text-xs text-emerald-600/70 break-words">sur {result.estimatedRevenue} de CA</p>
                                    </div>
                                )}


                                {/* Résumé en une phrase */}
                                <p className="text-sm text-center leading-relaxed">
                                    {result.soilData.isPisciculture ? (
                                        result.isCoherent 
                                            ? <span className="text-emerald-600 dark:text-emerald-400 font-medium">✓ Projet aquacole cohérent ! Production indépendante du sol, avec un sol {result.soilData.texture} propice à la valorisation de l'eau en maraîchage.</span>
                                            : <span className="text-amber-600 dark:text-amber-400 font-medium">{result.coherenceExplanation}</span>
                                    ) : result.soilData.isLivestock ? (
                                        result.isCoherent
                                            ? <span className="text-emerald-600 dark:text-emerald-400 font-medium">✓ Projet d'élevage cohérent ! Installations adaptées, avec un sol {result.soilData.texture} idéal pour cultiver du fourrage sur place et valoriser le fumier.</span>
                                            : <span className="text-amber-600 dark:text-amber-400 font-medium">{result.coherenceExplanation}</span>
                                    ) : (
                                        result.isCoherent 
                                            ? <span className="text-emerald-600 dark:text-emerald-400 font-medium">✓ Excellent choix ! Le sol {result.soilData.texture} est idéal pour {allCrops.find(c => c.id === result.cropId)?.name}.</span>
                                            : result.successPercentage && result.successPercentage >= 70
                                                ? <span className="text-emerald-600 dark:text-emerald-400 font-medium">✓ Très bon choix ! {allCrops.find(c => c.id === result.cropId)?.name} est très adapté à votre sol {result.soilData.texture}.</span>
                                                : result.successPercentage && result.successPercentage >= 40
                                                    ? <span className="text-amber-600 dark:text-amber-400 font-medium">⚠️ Choix acceptable mais attention : {allCrops.find(c => c.id === result.cropId)?.name} préférerait un sol différent. Des améliorations sont recommandées.</span>
                                                    : <span className="text-red-600 dark:text-red-400 font-medium">❌ Mauvais choix : {allCrops.find(c => c.id === result.cropId)?.name} n'est pas adapté à votre sol {result.soilData.texture}. Changez de culture ou envisagez des amendements importants.</span>
                                    )}
                                </p>
                            </div>
                        </div>

                        {/* ACCORDÉONS POUR LES DÉTAILS */}
                        <div className="space-y-3">
                            {/* Détails de l'analyse */}
                            <details className="bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 group">
                                <summary className="p-4 flex items-center justify-between cursor-pointer list-none hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
                                            <FileText className="w-5 h-5 text-blue-600" />
                                        </div>
                                        <div>
                                            <p className="font-bold text-slate-900 dark:text-white">Détails de l'analyse</p>
                                            <p className="text-xs text-slate-500">Explication complète du résultat</p>
                                        </div>
                                    </div>
                                    <ChevronDown className="w-5 h-5 text-slate-400 transition-transform group-open:rotate-180" />
                                </summary>
                                <div className="p-4 pt-0 border-t border-slate-100 dark:border-slate-800">
                                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed py-4">
                                        {result.explanationText}
                                    </p>
                                    
                                    {/* Contexte national (si pertinent) */}
                                    {result.cropId && countryName && (
                                        <div className="bg-blue-50 dark:bg-blue-900/10 rounded-xl p-4 mb-4">
                                            <p className="text-xs font-bold text-blue-900 dark:text-blue-300 mb-1">📍 Contexte local: {countryName}</p>
                                            <p className="text-xs text-blue-700 dark:text-blue-400 leading-relaxed">
                                                {getNationalContext(result.cropId, countryName)}
                                            </p>
                                        </div>
                                    )}

                                    {/* Amendements (si incohérent) */}
                                    {!result.isCoherent && result.amendment && (
                                        <div className="bg-amber-50 dark:bg-amber-900/10 rounded-xl p-4">
                                            <p className="text-xs font-bold text-amber-800 dark:text-amber-300 mb-2 flex items-center gap-1">
                                                <Sparkles className="w-3 h-3" /> Améliorations possibles
                                            </p>
                                            <ul className="space-y-1">
                                                {result.amendment.actions.map((act: string, idx: number) => (
                                                    <li key={idx} className="text-xs text-amber-700 dark:text-amber-400 flex items-start gap-2">
                                                        <span className="text-amber-500">•</span>
                                                        {act}
                                                    </li>
                                                ))}
                                            </ul>
                                            <p className="text-xs text-amber-600 mt-2 italic">
                                                Coût estimé: {result.amendment.estimatedCost} • Probabilité de succès: {result.amendment.successProbability}%
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </details>

                            {/* Cultures alternatives / Synergiques */}
                            {result.adaptedCrops && result.adaptedCrops.length > 0 && (
                                <details className="bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 group">
                                    <summary className="p-4 flex items-center justify-between cursor-pointer list-none hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-emerald-100 dark:bg-emerald-900/30 rounded-xl flex items-center justify-center">
                                                <Sprout className="w-5 h-5 text-emerald-600" />
                                            </div>
                                            <div>
                                                <p className="font-bold text-slate-900 dark:text-white">
                                                    {result.soilData.isPisciculture || result.soilData.isLivestock ? '🌿 Cultures Synergiques pour votre sol' : 'Autres cultures adaptées à votre sol'}
                                                </p>
                                                <p className="text-xs text-slate-500">
                                                    {result.soilData.isPisciculture || result.soilData.isLivestock 
                                                        ? `Opportunités pour valoriser le reste de votre parcelle (Sol ${result.soilData.texture})`
                                                        : `${result.adaptedCrops.length} recommandation(s) pour ce sol`}
                                                </p>
                                            </div>
                                        </div>
                                        <ChevronDown className="w-5 h-5 text-slate-400 transition-transform group-open:rotate-180" />
                                    </summary>
                                    <div className="p-4 pt-0 border-t border-slate-100 dark:border-slate-800">
                                        <p className="text-xs text-slate-500 dark:text-slate-400 py-3 italic">
                                            {result.soilData.isPisciculture 
                                                ? `💡 Vu l'emplacement et le sol ${result.soilData.texture} de votre parcelle, ces cultures sont idéales pour être irriguées et fertilisées par l'eau riche de vos bacs piscicoles.`
                                                : result.soilData.isLivestock
                                                ? `💡 Le sol ${result.soilData.texture} de votre parcelle est propice à ces productions fourragères et vivrières fertilisées au compost d'élevage.`
                                                : `Ces cultures présentent un excellent taux d'adaptation pédologique.`
                                            }
                                        </p>
                                        <div className="space-y-2 pb-4">
                                            {result.adaptedCrops.map((c: any, idx: number) => (
                                                <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                                                    <span className="font-medium text-slate-900 dark:text-white">{c.name}</span>
                                                    <span className={`text-sm font-bold px-2 py-1 rounded-lg ${c.score >= 85 ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
                                                        {c.score}% compatibilité
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </details>
                            )}

                            {/* PARCELLAGE, COMPAGNES / CONCURRENTES, ARBRES+LÉGUMINEUSES, 3 SŒURS & DISTILLATION */}
                            {!result.soilData.isPisciculture && !result.soilData.isLivestock && (
                                <AgroecologyInsightsCard
                                    cropId={result.cropId}
                                    soilTexture={result.soilData.texture}
                                    areaHa={parseFloat(area || '1') || 1}
                                    country={countryName}
                                    compact={true}
                                />
                            )}

                            {/* BANNIÈRE SIMULATION CROISÉE / FERME INTÉGRÉE (Si Pisciculture ou Élevage) */}
                            {(result.soilData.isPisciculture || result.soilData.isLivestock) && (
                                <div className="bg-gradient-to-br from-emerald-800 via-teal-900 to-slate-900 text-white rounded-3xl p-6 shadow-xl border border-emerald-700/50 space-y-4">
                                    <div className="flex items-start gap-3">
                                        <div className="p-2.5 bg-emerald-500/20 rounded-2xl border border-emerald-400/30 text-2xl">
                                            🌿
                                        </div>
                                        <div>
                                            <span className="bg-emerald-500/30 text-emerald-200 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border border-emerald-400/30">
                                                Parcellage & Synergies Ferme Intégrée
                                            </span>
                                            <h4 className="text-base font-black text-white mt-1">
                                                Parceller votre terrain en exploitation mixte et synergique
                                            </h4>
                                        </div>
                                    </div>
                                    <p className="text-xs text-emerald-100/90 leading-relaxed">
                                        Posséder un terrain offre l'opportunité de créer une <strong>ferme multidisciplinaire</strong> : votre production principale ({allCrops.find(c => c.id === result.cropId)?.name}) associée à du maraîchage fertilisé et des légumineuses sur sol <strong>{result.soilData.texture}</strong> valorise 100% de votre terre sans dépendre d'une monoculture.
                                    </p>
                                    <div className="pt-2 flex flex-col sm:flex-row gap-3">
                                        <Link
                                            to={`/parcellage?area=${encodeURIComponent(area || '2')}&country=${encodeURIComponent(countryName)}&soil=${encodeURIComponent(result.soilData.texture || 'limoneux')}`}
                                            className="btn-primary !py-3 !px-5 !text-xs font-black uppercase tracking-wider text-center shadow-lg hover:scale-[1.02] transition-transform"
                                        >
                                            Ouvrir le Parcellage de mon terrain →
                                        </Link>
                                    </div>
                                </div>
                            )}

                            {/* Fournisseurs recommandés */}
                            <details className="bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 group">
                                <summary className="p-4 flex items-center justify-between cursor-pointer list-none hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-xl flex items-center justify-center">
                                            <Coins className="w-5 h-5 text-purple-600" />
                                        </div>
                                        <div>
                                            <p className="font-bold text-slate-900 dark:text-white">Fournisseurs & Financement</p>
                                            <p className="text-xs text-slate-500">Contacts utiles près de vous</p>
                                        </div>
                                    </div>
                                    <ChevronDown className="w-5 h-5 text-slate-400 transition-transform group-open:rotate-180" />
                                </summary>
                                <div className="p-4 pt-0 border-t border-slate-100 dark:border-slate-800">
                                    <div className="py-4">
                                        <RecommendedProviders
                                            cropName={allCrops.find(c => c.id === result.cropId)?.name || ''}
                                            userLocation={userLocation || undefined}
                                            organizations={organizations}
                                            loading={orgsLoading}
                                        />
                                    </div>
                                </div>
                            </details>
                        </div>

                        {/* CTA EXPERT - Entonnoir à Haute Conversion */}
                        {(() => {
                            const taxBenefit = customsExemptionService.calculateExemption(24500000, countryName);
                            return (
                                <div className="bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-2xl border-2 border-emerald-500/50 space-y-6 relative overflow-hidden">
                                    <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
                                        <Sparkles className="w-40 h-40 text-emerald-400" />
                                    </div>

                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-emerald-800/60 pb-5">
                                        <div className="flex items-center gap-3">
                                            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
                                                <Lock className="w-6 h-6" />
                                            </div>
                                            <div>
                                                <span className="bg-emerald-500/30 text-emerald-300 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border border-emerald-400/30">
                                                    Audit Agro-Financier Expert
                                                </span>
                                                <h4 className="font-black text-xl text-white mt-1">
                                                    Passez au Dossier Complet & Rentabilisation
                                                </h4>
                                            </div>
                                        </div>
                                    </div>

                                    {/* 3 BLOCS DE VALEUR CONCRÈTES */}
                                    <div className="grid sm:grid-cols-3 gap-4">
                                        {/* Avantage Fiscal */}
                                        <div className="bg-white/5 backdrop-blur-sm rounded-2xl p-4 border border-emerald-500/20 space-y-2">
                                            <p className="text-[10px] font-black uppercase tracking-wider text-emerald-400">
                                                🎁 Fiscalité {countryName}
                                            </p>
                                            <p className="text-lg font-black text-white">
                                                -{taxBenefit.taxSavingsFcfa.toLocaleString('fr-FR')} FCFA
                                            </p>
                                            <p className="text-[11px] text-emerald-100/70 leading-relaxed">
                                                {taxBenefit.highlight} sur le matériel certifié.
                                            </p>
                                        </div>

                                        {/* IoT & Supervision */}
                                        <div className="bg-white/5 backdrop-blur-sm rounded-2xl p-4 border border-emerald-500/20 space-y-2">
                                            <p className="text-[10px] font-black uppercase tracking-wider text-cyan-400">
                                                📡 Télématique & IoT
                                            </p>
                                            <p className="text-sm font-black text-white">
                                                {userProfile === 'investor_absent' ? 'Sécurité Métayage' : 'Contrôle à distance'}
                                            </p>
                                            <p className="text-[11px] text-emerald-100/70 leading-relaxed">
                                                GPS temps-réel, horamètre digital & jauge anti-siphonnage diesel.
                                            </p>
                                        </div>

                                        {/* Courtage & Location */}
                                        <div className="bg-white/5 backdrop-blur-sm rounded-2xl p-4 border border-emerald-500/20 space-y-2">
                                            <p className="text-[10px] font-black uppercase tracking-wider text-amber-400">
                                                🚜 Modèle de Courtage
                                            </p>
                                            <p className="text-sm font-black text-white">
                                                Cash-flow par Location
                                            </p>
                                            <p className="text-[11px] text-emerald-100/70 leading-relaxed">
                                                Amortissez l'équipement en le louant aux exploitations voisines.
                                            </p>
                                        </div>
                                    </div>

                                    <button 
                                        onClick={handleUpgradeInternal} 
                                        className="w-full py-4 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black rounded-2xl text-xs uppercase tracking-widest shadow-xl transition-all transform hover:scale-[1.01] active:scale-95 flex items-center justify-center gap-2"
                                    >
                                        <span>Débloquer l'Audit Expert & Bilan d'Investissement</span>
                                        <ArrowRight className="w-4 h-4" />
                                    </button>
                                </div>
                            );
                        })()}

                        {/* Recommencer */}
                        <div className="text-center">
                            <button 
                                onClick={() => setResult(null)} 
                                className="text-slate-400 hover:text-slate-600 text-sm font-bold transition-colors inline-flex items-center gap-2"
                            >
                                <ArrowRight className="w-4 h-4 rotate-180" />
                                Nouvelle simulation
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default FreeSimulator;
