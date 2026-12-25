import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
    Calculator,
    Search,
    MapPin,
    TrendingUp,
    BarChart3,
    Info,
    Loader2,
    CheckCircle2,
    AlertCircle,
    Map,
    BookOpen,
    CloudSun,
    Wind,
    Droplets,
    FileDown,
    Calendar,
    Bell
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { simulateProfitability } from '../../services/calculationService';
import type { SimResult } from '../../types/simulator';
import { pb, isPocketBaseConfigured, pocStorage } from '../../lib/pocketbase';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency } from '../../utils/currencyUtils';
import { crops as allCrops } from '../../data/crops';
import LocationPicker from '../ui/LocationPicker';
import { agroServices } from '../../services/agroServices';
import { calculateLivestockViability, parseLivestockSalePrice, LivestockViabilityInput } from '../../services/livestockViabilityService';
import { livestockGuides } from '../../data/livestockGuides';
import { useDirectory } from '../../hooks/useDirectory';
import RecommendedProviders from './RecommendedProviders';
import { getWeatherData, WeatherData } from '../../services/weatherApi';
import { quotaService } from '../../services/quotaService';
import { alertService, Alert } from '../../services/alertService';
import { biomassService, BiomassRecommendation } from '../../services/biomassService';
import { coproductsService } from '../../services/coproductsService';
import PremiumBusinessPlan from '../business-plan/BusinessPlanDashboard';
import Logo from '../Logo';
import CoproductsSelector from './CoproductsSelector';
import AgroecologyInsightsCard from './AgroecologyInsightsCard';
import { calculatePiscicultureViability, PiscicultureInput, PiscicultureCycleResult } from '../../services/piscicultureService';
import { generateZoningRecommendations, ZoningResult } from '../../services/parcelZoningService';
import { LoadingState } from '../common/LoadingState';
import { useCountryPack } from '../../context/CountryPackContext';
import { getPriorityCropPolicy } from '../../packs';

const PremiumSimulator = ({ initialData }: { initialData?: any }) => {
    const { user } = useAuth();
    const { activePack, defaultCountryName } = useCountryPack();
    const { organizations, loading: orgsLoading } = useDirectory();
    const [country, setCountry] = useState(initialData?.country || defaultCountryName || 'Bénin');
    const [cropId, setCropId] = useState(initialData?.cropId || '');
    const [area, setArea] = useState(initialData?.area || '2.5');
    const [waterSource, setWaterSource] = useState<'none' | 'rain' | 'well' | 'borehole' | 'river' | 'stream'>('rain');
    const [budget, setBudget] = useState('');
    const [hasColdStorage, setHasColdStorage] = useState(false);
    const [hasGreenhouse, setHasGreenhouse] = useState(false);
    const [useCertifiedSeeds, setUseCertifiedSeeds] = useState(true);
    const [gps, setGps] = useState(initialData?.gps || '');
    const [showMap, setShowMap] = useState(false);
    const [loading, setLoading] = useState(false);
    const [userProfile, setUserProfile] = useState<'investor_absent' | 'farmer_self' | 'multidisciplinary_ferme'>(initialData?.userProfile || 'investor_absent');
    const [ownerPresence, setOwnerPresence] = useState<'absent' | 'occasional' | 'resident'>('absent');
    const [selectedEmploymentModel, setSelectedEmploymentModel] = useState<string | null>(null);
    const [includeSecondaryProducts, setIncludeSecondaryProducts] = useState(false);
    const [selectedCoproducts, setSelectedCoproducts] = useState<string[]>([]);
    const [investorProfile, setInvestorProfile] = useState<'low_cost' | 'standard' | 'institutional'>('standard');
    
    // État pour élevage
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
    const [piscicultureVolume, setPiscicultureVolume] = useState('100'); // m³
    const [piscicultureWaterSource, setPiscicultureWaterSource] = useState<'forage' | 'riviere' | 'puits' | 'pluie_retention' | 'reseau'>('forage');
    const [piscicultureEnergy, setPiscicultureEnergy] = useState<'secteur' | 'solaire' | 'groupe_electrogene' | 'mixte' | 'aucune'>('solaire');
    const [piscicultureTech, setPiscicultureTech] = useState<'debutant' | 'intermediaire' | 'expert'>('intermediaire');
    const [piscicultureSystem, setPiscicultureSystem] = useState<'bacs_hors_sol' | 'etangs_terre' | 'cages_flottantes' | 'aquaponie'>('bacs_hors_sol');

    // État pour le zonage multi-parcellaire
    const [useZoning, setUseZoning] = useState(false);
    const [zoningResult, setZoningResult] = useState<ZoningResult | null>(null);

    // New State for Interactive Flow
    const [step, setStep] = useState<'input' | 'diagnostic' | 'audit'>('input');
    const [diagnosticData, setDiagnosticData] = useState<any>(null);
    const [resultMode, setResultMode] = useState<'simple' | 'detailed'>('simple');
    const [coproductRevenue, setCoproductRevenue] = useState<number>(0);
    const refinementRef = useRef<HTMLDivElement>(null);
    const [auditError, setAuditError] = useState<string | null>(null);

    const handleLocationSelect = useCallback(async (lat: number, lng: number) => {
        setGps(`${lat.toFixed(4)}, ${lng.toFixed(4)}`);
        const detectedCountry = await agroServices.getCountryFromCoordinates(lat, lng);
        setCountry(detectedCountry);
        setShowMap(false);
    }, []);
    const [res, setRes] = useState<SimResult | null>(null);
    const [msg, setMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);
    const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
    const [isExporting, setIsExporting] = useState(false);
    const [alerts, setAlerts] = useState<Alert[]>([]);
    const [biomassReco, setBiomassReco] = useState<BiomassRecommendation | null>(null);

    // Calcul SYNCHRONE (useMemo) — remplace useEffect pour éviter la fermeture stale
    const classicCrops = useMemo(() => allCrops.filter(c => c.category === 'conventional'), []);
    const livestockCrops = useMemo(() => allCrops.filter(c => c.category === 'livestock'), []);
    const piscicultureCrops = useMemo(() => allCrops.filter(c => c.category === 'pisciculture'), []);
    const innovativeCrops = useMemo(() => allCrops.filter(c => c.category !== 'conventional' && c.category !== 'livestock' && c.category !== 'pisciculture'), []);

    // isLivestock calculé de façon synchrone — jamais de décalage entre le rendu et la valeur
    const isLivestock = useMemo(() => {
        if (!cropId) return false;
        return allCrops.find(c => c.id === cropId)?.category === 'livestock';
    }, [cropId]);

    const isPisciculture = useMemo(() => {
        if (!cropId) return false;
        return allCrops.find(c => c.id === cropId)?.category === 'pisciculture';
    }, [cropId]);

    const zoningRes = useMemo(() => {
        const areaNum = parseFloat(area || '0');
        if (areaNum >= 1.5 && userProfile === 'multidisciplinary_ferme') {
            return generateZoningRecommendations(areaNum, userProfile, diagnosticData?.soil?.texture || 'limoneux', parseFloat(budget || '3000000'));
        }
        return null;
    }, [area, userProfile, diagnosticData, budget]);

    // Step 1: Run Diagnostic (Soil & Coherence Check)
    const onRunDiagnostic = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setMsg(null);

        try {
            // Si c'est de la pisciculture, utiliser la simulation pisciculture
            if (isPisciculture && cropId) {
                await runPiscicultureDiagnostic();
                return;
            }

            // Si c'est un élevage, utiliser la simulation élevage
            if (isLivestock && cropId) {
                await runLivestockDiagnostic();
                return;
            }
            
            const [lat, lng] = gps.split(',').map((s: string) => parseFloat(s.trim()));
            const soil = await agroServices.getSoilData(lat, lng);
            const recommendations = agroServices.getRecommendations(soil, cropId || undefined);

            let coherenceAnalysis = null;
            if (cropId) {
                // Determine Ideal Revenue (Baseline)
                const textureTypes = ['limoneux', 'sableux', 'argileux', 'latéritique', 'franco-sableux'];
                let maxRev = 0;
                let idealSoil = '';

                textureTypes.forEach(t => {
                    const rev = agroServices.calculateRefinedRevenue(cropId, parseFloat(area || '1'), t);
                    if (rev && rev.annualRevenue > maxRev) {
                        maxRev = rev.annualRevenue;
                        idealSoil = t;
                    }
                });

                // Determine Actual Revenue
                const actualRevData = agroServices.calculateRefinedRevenue(cropId, parseFloat(area || '1'), soil.texture);
                const actualRev = actualRevData ? actualRevData.annualRevenue : 0;

                const loss = maxRev - actualRev;
                const lossPercent = maxRev > 0 ? (loss / maxRev) * 100 : 0;

                coherenceAnalysis = {
                    score: lossPercent < 15 ? 'excellent' : (lossPercent < 40 ? 'fair' : 'poor'),
                    lossAmount: loss,
                    lossPercent: Math.round(lossPercent),
                    idealSoil,
                    actualSoil: soil.texture,
                    isCoherent: lossPercent < 30
                };
            }

            setDiagnosticData({
                soil,
                recommendations,
                coherenceAnalysis,
                weather: await getWeatherData(gps) // Pre-fetch weather
            });
            setStep('diagnostic');

        } catch (err) {
            console.error(err);
            setMsg({ type: 'error', text: "Erreur lors de l'analyse diagnostic." });
        } finally {
            setLoading(false);
        }
    };
    
    // Simulation diagnostic pour élevage
    const runLivestockDiagnostic = async () => {
        try {
            // Estimer la température selon le pays
            const avgTemp = country.toLowerCase().includes('benin') || 
                           country.toLowerCase().includes('togo') ||
                           country.toLowerCase().includes('ghana') ? 28 :
                           country.toLowerCase().includes('senegal') ||
                           country.toLowerCase().includes('mali') ? 32 : 25;
            
            // Récupérer le sol réel si GPS est renseigné pour évaluer le potentiel fourrager/maraîcher
            let parcelSoil: any = {
                texture: 'limoneux',
                ph: 6.8,
                organicMatter: 'moyen',
                moisture: 'bon',
                nitrogen: 'moyen',
                source: 'iSDAsoil (Simulation)',
                confidence: 'high',
                regionDetected: country || 'Bénin'
            };

            if (gps && gps.includes(',')) {
                try {
                    const [lat, lng] = gps.split(',').map((s: string) => parseFloat(s.trim()));
                    if (!isNaN(lat) && !isNaN(lng)) {
                        const realSoil = await agroServices.getSoilData(lat, lng);
                        if (realSoil) parcelSoil = realSoil;
                    }
                } catch (e) {
                    console.warn('GPS soil fetch fallback for livestock', e);
                }
            }

            // Calculer la viabilité
            const viabilityInput = {
                livestockId: cropId!,
                hasShelter: livestockInputs.hasShelter,
                shelterQuality: livestockInputs.shelterQuality,
                availableSpace: parseFloat(area || '0') * 10000,
                waterAccess: livestockInputs.waterAccess,
                waterQuality: livestockInputs.waterQuality,
                avgTemperature: avgTemp,
                hasShade: livestockInputs.hasShade,
                budget: parseFloat(budget || '5000000'),
                technicalSkill: livestockInputs.technicalSkill,
                hasVetAccess: livestockInputs.hasVetAccess,
                marketProximity: livestockInputs.marketProximity
            };
            
            const viability = calculateLivestockViability(viabilityInput);
            const isCoherent = viability.overallScore >= 50;
            
            const coherenceAnalysis = {
                score: viability.overallScore >= 70 ? 'excellent' : viability.overallScore >= 40 ? 'fair' : 'poor',
                lossAmount: 0,
                lossPercent: 100 - viability.overallScore,
                idealSoil: 'Support fourrager',
                actualSoil: parcelSoil.texture,
                isCoherent
            };
            
            const soilWithLivestock = {
                ...parcelSoil,
                isLivestock: true,
                viabilityScore: viability.overallScore,
                maxAnimals: viability.maxAnimalsRecommended
            };
            
            setDiagnosticData({
                soil: soilWithLivestock,
                recommendations: {
                    advice: viability.recommendations.join('. ') || 'Analyse de viabilité élevage complète.',
                    suitable: isCoherent ? [cropId!] : [],
                    discouraged: !isCoherent ? [cropId!] : [],
                    amendments: viability.recommendations
                },
                coherenceAnalysis,
                weather: await getWeatherData(gps),
                livestockViability: viability
            });
            setStep('diagnostic');
            
        } catch (err) {
            console.error('Livestock diagnostic error:', err);
            setMsg({ type: 'error', text: "Erreur lors de l'analyse de l'élevage." });
        } finally {
            setLoading(false);
        }
    };

    // Simulation diagnostic pour la pisciculture
    const runPiscicultureDiagnostic = async () => {
        try {
            const vol = parseFloat(piscicultureVolume || '100');
            const userBudgetNum = parseFloat(budget || '3000000');
            
            // Récupérer le sol réel si GPS renseigné pour évaluer le potentiel maraîcher d'irrigation
            let parcelSoil: any = {
                texture: 'limoneux',
                ph: 6.8,
                organicMatter: 'moyen',
                moisture: 'bon',
                nitrogen: 'moyen',
                source: 'Calcul Piscicole & Sol Réel',
                confidence: 'high',
                regionDetected: country || 'Bénin'
            };

            if (gps && gps.includes(',')) {
                try {
                    const [lat, lng] = gps.split(',').map((s: string) => parseFloat(s.trim()));
                    if (!isNaN(lat) && !isNaN(lng)) {
                        const realSoil = await agroServices.getSoilData(lat, lng);
                        if (realSoil) parcelSoil = realSoil;
                    }
                } catch (e) {
                    console.warn('GPS soil fetch fallback for pisciculture', e);
                }
            }

            const input: PiscicultureInput = {
                species: cropId as any,
                systemType: piscicultureSystem,
                totalVolumeM3: vol,
                budget: userBudgetNum,
                waterSource: piscicultureWaterSource,
                energyType: piscicultureEnergy,
                techLevel: piscicultureTech,
                hasMarketAccess: true,
                nearUrbanCenter: true,
                country: country || 'Bénin'
            };
            const viability = calculatePiscicultureViability(input);
            const isCoherent = viability.viabilityStatus === 'tres_viable' || viability.viabilityStatus === 'viable';

            const coherenceAnalysis = {
                score: viability.viabilityStatus === 'tres_viable' ? 'excellent' : viability.viabilityStatus === 'viable' ? 'fair' : 'poor',
                lossAmount: 0,
                lossPercent: 100 - viability.viabilityScore,
                idealSoil: 'Support hydro-maraîcher',
                actualSoil: parcelSoil.texture,
                isCoherent
            };

            const soilWithPisciculture = {
                ...parcelSoil,
                isPisciculture: true,
                viabilityScore: viability.viabilityScore,
                volume: viability.volumeM3
            };

            setDiagnosticData({
                soil: soilWithPisciculture,
                recommendations: {
                    advice: viability.recommendations.join('. ') || 'Analyse de viabilité aquacole complète.',
                    suitable: isCoherent ? [cropId!] : [],
                    discouraged: !isCoherent ? [cropId!] : [],
                    amendments: viability.recommendations
                },
                coherenceAnalysis,
                weather: await getWeatherData(gps),
                piscicultureViability: viability
            });
            setStep('diagnostic');
        } catch (err) {
            console.error('Pisciculture diagnostic error:', err);
            setMsg({ type: 'error', text: "Erreur lors de l'analyse de la pisciculture." });
        } finally {
            setLoading(false);
        }
    };
    
    // Audit complet pour élevage
    const runLivestockAudit = async (finalCropId: string) => {
        try {
            const viability = diagnosticData?.livestockViability;
            if (!viability) {
                throw new Error('Données de viabilité manquantes');
            }
            
            const guide = livestockGuides.find(g => g.id === finalCropId);
            const cropName = allCrops.find(c => c.id === finalCropId)?.name || finalCropId;

            const avgPrice = viability.estimatedSalePricePerAnimal || parseLivestockSalePrice(guide?.marketing[0]?.price, finalCropId);
            const annualRevenue = viability.estimatedAnnualRevenue || Math.round(avgPrice * viability.maxAnimalsRecommended);
            const annualCost = viability.estimatedAnnualCost || Math.round(viability.investmentRequired + viability.monthlyOperatingCost * 12);
            const netProfit = annualRevenue - annualCost;
            const expectedYieldKg = viability.maxAnimalsRecommended;

            const viabilityStatus: 'viable' | 'conditional' | 'unviable' =
                viability.status === 'highly_viable' || viability.status === 'viable'
                    ? 'viable'
                    : viability.status === 'conditional'
                    ? 'conditional'
                    : 'unviable';

            const baseYear = new Date().getFullYear();
            const recurringYearlyCost = Math.round(viability.monthlyOperatingCost * 12);
            const projection5y = Array.from({ length: 5 }, (_, y) => {
                const yearRevenue = y === 0 ? Math.round(annualRevenue * 0.75) : Math.round(annualRevenue * Math.pow(1.03, y));
                const yearCost = y === 0 ? annualCost : Math.round(recurringYearlyCost * Math.pow(1.025, y));
                return {
                    year: baseYear + y,
                    revenue: yearRevenue,
                    cost: yearCost,
                    profit: yearRevenue - yearCost
                };
            });

            const recsArray: string[] = Array.isArray(viability.recommendations) ? viability.recommendations : [];

            const livestockResult: SimResult = {
                // Champs d'identification
                source: 'EXPERT',
                isLivestock: true,
                cropId: finalCropId,
                cropName,
                country,
                // Rendement (animaux = unités)
                yieldPerHaKg: expectedYieldKg,
                expectedYieldKg,
                // Financier
                marketPricePerKg: expectedYieldKg > 0 ? annualRevenue / expectedYieldKg : 0,
                revenue: annualRevenue,
                totalCost: annualCost,
                costPerHa: annualCost / Math.max(parseFloat(area || '1'), 0.01),
                netProfit,
                // Temps et risque
                timeToHarvestMonths: 12,
                financialRisk: viability.riskLevel,
                viabilityStatus,
                viabilityScore: viability.overallScore,
                // Projection 5 ans
                projection: projection5y,
                // Décomposition coûts
                costBreakdown: [
                    { category: 'Investissement initial (infrastructure)', amount: viability.investmentRequired, description: 'Abri, équipements, animaux de départ' },
                    { category: 'Alimentation annuelle', amount: viability.monthlyOperatingCost * 6, description: 'Aliments, compléments minéraux' },
                    { category: 'Soins vétérinaires', amount: viability.monthlyOperatingCost * 3, description: 'Vaccins, médicaments, consultations' },
                    { category: 'Charges diverses', amount: viability.monthlyOperatingCost * 3, description: 'Main-d\'œuvre, énergie, transport' }
                ],
                // Recommandations normalisées (SimResult.recommendations)
                recommendations: {
                    recommended: recsArray.slice(0, 3),
                    optimal: [],
                    highPotential: [],
                    discouraged: [],
                    advice: recsArray.join('. ') || `Élevage de ${cropName} — potentiel ${viabilityStatus}.`,
                    riskWarning: viability.weaknesses?.[0] || ''
                },
                // Champs optionnels
                assumptions: { notes: [`Score viabilité élevage : ${viability.overallScore}/100`, `Animaux recommandés : ${viability.maxAnimalsRecommended}`] },
                areaHectares: parseFloat(area || '1')
            };
            
            setRes(livestockResult);
            setWeatherData(diagnosticData.weather);
            
            // Sauvegarder dans PocketBase ou pocStorage (mode POC autonome)
            const livestockSimPayload = {
                id: `poc-sim-${Date.now()}`,
                created: new Date().toISOString(),
                user_id: user?.id || 'poc-guest',
                country,
                crop: finalCropId,
                area_ha: parseFloat(area || '0'),
                expected_yield: expectedYieldKg,
                net_profit: netProfit,
                raw_result: livestockResult
            };
            if (user && isPocketBaseConfigured) {
                try {
                    await pb.collection('simulations').create(livestockSimPayload);
                } catch {
                    const prev = pocStorage.get<any[]>('simulations', []);
                    pocStorage.set('simulations', [livestockSimPayload, ...prev].slice(0, 30));
                }
            } else {
                const prev = pocStorage.get<any[]>('simulations', []);
                pocStorage.set('simulations', [livestockSimPayload, ...prev].slice(0, 30));
            }
            setMsg({ type: 'success', text: 'Audit Élevage généré avec succès.' });
            
            setStep('audit');
            
        } catch (err) {
            console.error('Livestock audit error:', err);
            setMsg({ type: 'error', text: `Erreur lors de l'audit élevage: ${err}` });
        } finally {
            setLoading(false);
        }
    };

    // Audit complet pour la pisciculture
    const runPiscicultureAudit = async (finalCropId: string) => {
        try {
            const viability = diagnosticData?.piscicultureViability;
            if (!viability) {
                throw new Error('Données de viabilité piscicole manquantes');
            }

            const cropName = allCrops.find(c => c.id === finalCropId)?.name || finalCropId;
            const annualCost = viability.investissementInitialFcfa + (viability.coutCycleFcfa * (viability.cyclesParAn - 1));
            const netProfit = viability.beneficeAnnuel;
            const annualRevenue = viability.chiffreAffairesAnnuel;

            const viabilityStatus: 'viable' | 'conditional' | 'unviable' =
                viability.viabilityStatus === 'tres_viable' || viability.viabilityStatus === 'viable'
                    ? 'viable'
                    : viability.viabilityStatus === 'conditionnel'
                    ? 'conditional'
                    : 'unviable';

            const baseYear = new Date().getFullYear();
            const projection5y = Array.from({ length: 5 }, (_, y) => {
                const yearRevenue = y === 0 ? viability.chiffreAffairesCycle : Math.round(annualRevenue * Math.pow(1.02, y));
                const yearCost = y === 0 ? viability.investissementInitialFcfa : Math.round(viability.coutCycleFcfa * viability.cyclesParAn * Math.pow(1.025, y));
                return {
                    year: baseYear + y,
                    revenue: yearRevenue,
                    cost: yearCost,
                    profit: yearRevenue - yearCost
                };
            });

            const recsArray: string[] = Array.isArray(viability.recommendations) ? viability.recommendations : [];

            const piscicultureResult: SimResult = {
                source: 'EXPERT',
                isPisciculture: true,
                cropId: finalCropId,
                cropName,
                country,
                yieldPerHaKg: viability.biomasseTotaleKg,
                expectedYieldKg: viability.biomasseTotaleKg,
                marketPricePerKg: viability.prixMarche.min,
                revenue: annualRevenue,
                totalCost: annualCost,
                costPerHa: annualCost,
                netProfit,
                timeToHarvestMonths: Math.round(viability.dureeCycleMois),
                financialRisk: viability.viabilityStatus === 'tres_viable' ? 'low' : viability.viabilityStatus === 'viable' ? 'medium' : 'high',
                viabilityStatus,
                viabilityScore: viability.viabilityScore,
                projection: projection5y,
                costBreakdown: [
                    { category: 'Infrastructure (Bacs, étangs, aérateurs)', amount: viability.investissementInitialFcfa - viability.coutCycleFcfa, description: 'Bacs, pompes, tuyauterie' },
                    { category: 'Alevins', amount: viability.coutAlevinseFcfa, description: 'Alevins de départ' },
                    { category: 'Aliment concentré', amount: viability.coutAlimentFcfa, description: 'Alimentation du cycle' },
                    { category: 'Charges opérationnelles', amount: viability.coutCycleFcfa - viability.coutAlevinseFcfa - viability.coutAlimentFcfa, description: 'Énergie, main d\'œuvre, intrants de traitement' }
                ],
                recommendations: {
                    recommended: recsArray.slice(0, 3),
                    optimal: [],
                    highPotential: [],
                    discouraged: [],
                    advice: recsArray.join('. ') || `Pisciculture de ${cropName} — potentiel ${viabilityStatus}.`,
                    riskWarning: viability.weaknesses?.[0] || ''
                },
                assumptions: { notes: [`Volume d'eau utile : ${viability.volumeM3} m³`, `Densité ciblée : ${viability.densiteKgM3} kg/m³`] },
                areaHectares: 0
            };

            setRes(piscicultureResult);
            setWeatherData(diagnosticData.weather);

            const simPayload = {
                id: `poc-sim-${Date.now()}`,
                created: new Date().toISOString(),
                user_id: user?.id || 'poc-guest',
                country,
                crop: finalCropId,
                area_ha: 0,
                expected_yield: viability.biomasseTotaleKg,
                net_profit: netProfit,
                raw_result: piscicultureResult
            };
            if (user && isPocketBaseConfigured) {
                try {
                    await pb.collection('simulations').create(simPayload);
                } catch {
                    const prev = pocStorage.get<any[]>('simulations', []);
                    pocStorage.set('simulations', [simPayload, ...prev].slice(0, 30));
                }
            } else {
                const prev = pocStorage.get<any[]>('simulations', []);
                pocStorage.set('simulations', [simPayload, ...prev].slice(0, 30));
            }
            setMsg({ type: 'success', text: 'Audit Pisciculture généré avec succès.' });

            setStep('audit');
        } catch (err) {
            console.error('Pisciculture audit error:', err);
            setMsg({ type: 'error', text: `Erreur lors de l'audit pisciculture: ${err}` });
        } finally {
            setLoading(false);
        }
    };

    // Step 2: Confirm & Launch Full Audit
    const onConfirmAudit = async (finalCropId: string) => {
        setCropId(finalCropId);
        setLoading(true);
        setMsg(null);

        console.log('[Audit] Démarrage audit pour culture:', finalCropId);

        try {
            // Vérification du quota (connecté ou invité POC)
            const quotaUserId = user?.id || 'poc-guest';
            const quotaCheck = await quotaService.canSimulate(quotaUserId, finalCropId);
            if (!quotaCheck.allowed) {
                setMsg({ type: 'error', text: quotaCheck.reason || 'Limite mensuelle de simulations atteinte. Passez à un plan supérieur pour continuer.' });
                setLoading(false);
                return;
            }

            // Vérifier que diagnosticData existe
            if (!diagnosticData) {
                console.error('[Audit] diagnosticData est null!');
                setMsg({ type: 'error', text: 'Erreur: Données diagnostic manquantes. Veuillez relancer le diagnostic.' });
                setLoading(false);
                return;
            }

            // Si c'est de la pisciculture, utiliser la simulation pisciculture
            if (isPisciculture) {
                console.log('[Audit] Lancement audit pisciculture...');
                await runPiscicultureAudit(finalCropId);
                return;
            }

            // Si c'est un élevage, utiliser la simulation élevage
            if (isLivestock) {
                console.log('[Audit] Lancement audit élevage...');
                await runLivestockAudit(finalCropId);
                return;
            }
            
            console.log('[Audit] Appel simulateProfitability...');
            const r = await simulateProfitability({
                country,
                cropId: finalCropId,
                areaHectares: parseFloat(area || '0'),
                waterSource,
                gpsCoordinates: gps,
                budget: parseFloat(budget || '0'),
                hasGreenhouse,
                hasColdStorage,
                ownerPresence,
                employmentModel: userProfile === 'farmer_self' ? 'self_managed' : (selectedEmploymentModel as 'metayage' | 'resident_subsistence' | 'hired_workers' | undefined),
                includeSecondaryProducts,
                investorProfile,
                useCertifiedSeeds
            });
            console.log('[Audit] Résultat reçu:', r);
            
            if (!r) {
                throw new Error('Le calcul a retourné un résultat vide ou null');
            }
            setRes(r);
            setAuditError(null);
            setWeatherData(diagnosticData.weather);

            // Generate Alerts & Biomass
            console.log('[Audit] Génération des alertes...');
            const [lat, lon] = gps.split(',').map((s: string) => parseFloat(s.trim()));
            const cropName = allCrops.find(c => c.id === finalCropId)?.name;
            setAlerts(alertService.getAllAlerts(diagnosticData.weather, diagnosticData.soil, cropName));
            setBiomassReco(biomassService.analyzeBiomassOpportunity(lat, lon, parseFloat(area || '1'), country));

            const cropSimPayload = {
                id: `poc-sim-${Date.now()}`,
                created: new Date().toISOString(),
                user_id: user?.id || 'poc-guest',
                country,
                crop: finalCropId,
                area_ha: parseFloat(area || '0'),
                expected_yield: r.expectedYieldKg,
                net_profit: r.netProfit,
                raw_result: r
            };
            if (user && isPocketBaseConfigured) {
                try {
                    await pb.collection('simulations').create(cropSimPayload);
                } catch {
                    const prev = pocStorage.get<any[]>('simulations', []);
                    pocStorage.set('simulations', [cropSimPayload, ...prev].slice(0, 30));
                }
            } else {
                const prev = pocStorage.get<any[]>('simulations', []);
                pocStorage.set('simulations', [cropSimPayload, ...prev].slice(0, 30));
            }
            setMsg({ type: 'success', text: 'Audit Expert généré avec succès.' });
            
            console.log('[Audit] Passage à l\'étape audit...');
            setStep('audit');
            
        } catch (err: any) {
            console.error('[Audit] Erreur critique:', err);
            const errMsg = `Erreur lors de la génération: ${err.message || 'Problème technique'}. Vérifiez vos paramètres et réessayez.`;
            setMsg({ type: 'error', text: errMsg });
            setAuditError(errMsg);
            // Si on est déjà en step audit et que res est null, revenir au diagnostic
            setStep(prev => prev === 'audit' ? 'diagnostic' : prev);
        } finally {
            console.log('[Audit] Fin du processus, loading=false');
            setLoading(false);
        }
    };

    const pieData = useMemo(() => {
        if (!res) return [];
        return [
            { name: 'Coût Production', value: res.totalCost },
            { name: 'Profit Net', value: res.netProfit }
        ];
    }, [res]);

    // -- RENDER HELPERS -- //
    const renderSoilBadge = (texture: string) => {
        const colors: any = {
            'argileux': 'bg-amber-800 text-amber-100 border-amber-900',
            'sableux': 'bg-yellow-100 text-yellow-900 border-yellow-300 dark:bg-yellow-900/50 dark:text-yellow-200 dark:border-yellow-700',
            'limoneux': 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-900/50 dark:text-emerald-200 dark:border-emerald-700',
            'franco-sableux': 'bg-teal-100 text-teal-900 border-teal-300 dark:bg-teal-900/50 dark:text-teal-200 dark:border-teal-700',
            'latéritique': 'bg-red-100 text-red-900 border-red-300 dark:bg-red-900/50 dark:text-red-200 dark:border-red-700',
        };
        return (
            <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-widest border ${colors[texture] || 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700'}`}>
                {texture}
            </span>
        );
    };

    return (
        <div className="space-y-8 animate-fadeIn">
            {/* HEADERS */}
            {/* STEPPER DE PROGRESSION */}
            <div className="mb-8">
                <div className="flex items-center justify-center mb-6">
                    <div className="flex items-center space-x-2">
                        {/* Étape 1 */}
                        <div className={`flex items-center gap-2 px-4 py-2 rounded-full ${step === 'input' ? 'bg-emerald-600 text-white shadow-lg' : step === 'diagnostic' || step === 'audit' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'}`}>
                            <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-xs font-black">1</span>
                            <span className="text-sm font-bold hidden sm:inline">Localisation</span>
                        </div>
                        <div className={`w-8 h-0.5 ${step === 'diagnostic' || step === 'audit' ? 'bg-emerald-500' : 'bg-slate-200'}`} />
                        {/* Étape 2 */}
                        <div className={`flex items-center gap-2 px-4 py-2 rounded-full ${step === 'diagnostic' ? 'bg-blue-600 text-white shadow-lg' : step === 'audit' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-400'}`}>
                            <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-xs font-black">2</span>
                            <span className="text-sm font-bold hidden sm:inline">Diagnostic</span>
                        </div>
                        <div className={`w-8 h-0.5 ${step === 'audit' ? 'bg-blue-500' : 'bg-slate-200'}`} />
                        {/* Étape 3 */}
                        <div className={`flex items-center gap-2 px-4 py-2 rounded-full ${step === 'audit' ? 'bg-purple-600 text-white shadow-lg' : 'bg-slate-100 text-slate-400'}`}>
                            <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-xs font-black">3</span>
                            <span className="text-sm font-bold hidden sm:inline">Audit Complet</span>
                        </div>
                    </div>
                </div>

                <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight text-center">
                    {step === 'input' && 'Où se trouve votre terrain ?'}
                    {step === 'diagnostic' && 'Diagnostic de compatibilité'}
                    {step === 'audit' && 'Audit Expert Agro-Financier'}
                </h2>
                <p className="text-slate-600 dark:text-slate-400 mt-2 text-center max-w-xl mx-auto">
                    {step === 'input' && 'Localisez votre parcelle et configurez votre filière pour lancer le diagnostic.'}
                    {step === 'diagnostic' && 'Vérifiez la compatibilité de votre projet et ajustez vos paramètres.'}
                    {step === 'audit' && 'Projection financière complète sur 5 ans, ratios bancaires et rapport PDF.'}
                </p>

                {msg && (
                    <div
                        role="alert"
                        className={`mt-4 max-w-2xl mx-auto p-4 rounded-2xl border text-sm font-bold flex items-center justify-between gap-3 ${
                            msg.type === 'error'
                                ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
                                : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                        }`}
                    >
                        <span>{msg.text}</span>
                        {msg.type === 'error' && msg.text.toLowerCase().includes('limite') && (
                            <Link to="/premium" className="shrink-0 bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-xs font-black uppercase">
                                Voir les offres
                            </Link>
                        )}
                    </div>
                )}
            </div>

            <div className="grid lg:grid-cols-3 gap-8">
                {/* LEFT COLUMN: INPUT FORM (Visible in input & diagnostic steps) */}
                <div className={`lg:col-span-1 ${step === 'audit' ? 'hidden lg:block opacity-50 pointer-events-none filter grayscale' : ''}`}>
                    <div className="premium-card p-8 sticky top-24 border-2 border-emerald-500/20 shadow-xl shadow-emerald-500/5">
                        <h2 className="text-xl font-bold mb-6 flex items-center">
                            Données Terrain
                        </h2>
                        <form onSubmit={onRunDiagnostic} className="space-y-6">

                            {/* cropId Select (First) */}
                            <div className="space-y-1 opacity-95 hover:opacity-100 transition-opacity">
                                <label className="text-xs font-black text-slate-900 dark:text-slate-100 uppercase tracking-widest ml-1">
                                    Type de Production / Spéculation
                                </label>
                                <select
                                    className="input-field pl-2 !text-xs font-bold"
                                    value={cropId}
                                    onChange={(e) => setCropId(e.target.value)}
                                    required
                                >
                                    <option value="">-- Sélectionner une production --</option>
                                    <optgroup label="🐟 Pisciculture / Aquaculture">
                                        {piscicultureCrops.map((c) => (
                                            <option key={c.id} value={c.id}>{c.name}</option>
                                        ))}
                                    </optgroup>
                                    <optgroup label="🌾 Cultures classiques">
                                        {classicCrops.map((c) => (
                                            <option key={c.id} value={c.id}>{c.name}</option>
                                        ))}
                                    </optgroup>
                                    <optgroup label="🌿 Cultures innovantes">
                                        {innovativeCrops.map((c) => (
                                            <option key={c.id} value={c.id}>{c.name}</option>
                                        ))}
                                    </optgroup>
                                    <optgroup label="🐄 Élevage">
                                        {livestockCrops.map((c) => (
                                            <option key={c.id} value={c.id}>{c.name}</option>
                                        ))}
                                    </optgroup>
                                </select>
                            </div>

                            {/* GPS & Area (Only for non-pisciculture) */}
                            {!isPisciculture && (
                                <>
                                    {/* GPS SECTION */}
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-slate-900 dark:text-slate-100 uppercase tracking-widest flex items-center gap-2">
                                            <MapPin className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                                            Localisation du terrain
                                        </label>
                                        <div className="p-4 bg-emerald-50/50 dark:bg-emerald-950/30 rounded-xl border border-emerald-100 dark:border-emerald-900/50 space-y-3">
                                            <div className="relative">
                                                <input
                                                    type="text"
                                                    className="input-field !text-xs font-bold pr-8"
                                                    placeholder="Ex: 14.692, -17.447"
                                                    value={gps}
                                                    onChange={(e) => setGps(e.target.value)}
                                                    required
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowMap(!showMap)}
                                                    className="absolute right-2 top-1/2 -translate-y-1/2 text-emerald-600 hover:text-emerald-700 p-1"
                                                >
                                                    <Map className="h-5 w-5" />
                                                </button>
                                            </div>
                                            {showMap && (
                                                <div className="rounded-xl overflow-hidden animate-slideUp border border-emerald-100 shadow-lg mt-2">
                                                    <LocationPicker onLocationSelect={handleLocationSelect} />
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="space-y-1">
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Surface (ha)</label>
                                        <input
                                            type="number"
                                            className="input-field !text-xs font-bold"
                                            value={area}
                                            onChange={(e) => setArea(e.target.value)}
                                            step="0.01"
                                            required
                                        />
                                    </div>

                                    {/* Champ Irrigation — masqué pour l'élevage */}
                                    {!isLivestock && (
                                        <div className="space-y-1">
                                            <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Irrigation</label>
                                            <select
                                                className="input-field pl-2 !text-xs font-bold"
                                                value={waterSource}
                                                onChange={(e) => setWaterSource(e.target.value as any)}
                                            >
                                                <option value="rain">Pluvial / Saison des pluies</option>
                                                <option value="borehole">Forage (Maîtrise totale)</option>
                                                <option value="river">Rivière</option>
                                            </select>
                                        </div>
                                    )}
                                </>
                            )}
                            
                            {/* Inputs spécifiques pour l'élevage */}
                            {isLivestock && cropId && (
                                <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 rounded-xl p-4 space-y-3 animate-fade-in">
                                    <p className="font-bold text-amber-900 dark:text-amber-400 text-sm flex items-center gap-2">
                                        🐄 Configuration de l'élevage
                                    </p>
                                    
                                    <div className="grid grid-cols-2 gap-2 text-xs">
                                        <label className="flex items-center gap-2">
                                            <input 
                                                type="checkbox" 
                                                checked={livestockInputs.hasShelter}
                                                onChange={(e) => setLivestockInputs({...livestockInputs, hasShelter: e.target.checked})}
                                                className="rounded"
                                            />
                                            Abri existant
                                        </label>
                                        <label className="flex items-center gap-2">
                                            <input 
                                                type="checkbox" 
                                                checked={livestockInputs.hasShade}
                                                onChange={(e) => setLivestockInputs({...livestockInputs, hasShade: e.target.checked})}
                                                className="rounded"
                                            />
                                            Ombrage disponible
                                        </label>
                                        <label className="flex items-center gap-2">
                                            <input 
                                                type="checkbox" 
                                                checked={livestockInputs.hasVetAccess}
                                                onChange={(e) => setLivestockInputs({...livestockInputs, hasVetAccess: e.target.checked})}
                                                className="rounded"
                                            />
                                            Accès véterinaire
                                        </label>
                                    </div>
                                    
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Accès eau</label>
                                        <select
                                            className="input-field pl-2 !text-xs font-bold"
                                            value={livestockInputs.waterAccess}
                                            onChange={(e) => setLivestockInputs({...livestockInputs, waterAccess: e.target.value as any})}
                                        >
                                            <option value="none">Pas d'accès eau</option>
                                            <option value="limited">Accès eau limité</option>
                                            <option value="regular">Accès eau régulier</option>
                                            <option value="abundant">Eau abondante</option>
                                        </select>
                                    </div>
                                    
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Votre expérience</label>
                                        <select
                                            className="input-field pl-2 !text-xs font-bold"
                                            value={livestockInputs.technicalSkill}
                                            onChange={(e) => setLivestockInputs({...livestockInputs, technicalSkill: e.target.value as any})}
                                        >
                                            <option value="beginner">Débutant en élevage</option>
                                            <option value="intermediate">Expérience intermédiaire</option>
                                            <option value="expert">Expert en élevage</option>
                                        </select>
                                    </div>
                                    
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Proximité marché</label>
                                        <select
                                            className="input-field pl-2 !text-xs font-bold"
                                            value={livestockInputs.marketProximity}
                                            onChange={(e) => setLivestockInputs({...livestockInputs, marketProximity: e.target.value as any})}
                                        >
                                            <option value="far">Marché distant (&gt;50km)</option>
                                            <option value="medium">Marché à proximité moyenne</option>
                                            <option value="close">Marché proche (&lt;10km)</option>
                                        </select>
                                    </div>
                                </div>
                            )}

                            {/* Inputs spécifiques pour la pisciculture */}
                            {isPisciculture && cropId && (
                                <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 rounded-xl p-4 space-y-3 animate-fade-in">
                                    <p className="font-bold text-blue-950 dark:text-blue-300 text-sm flex items-center gap-2">
                                        🐟 Configuration Pisciculture
                                    </p>

                                    <div className="space-y-1">
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Volume total d'élevage (m³)</label>
                                        <input
                                            type="number"
                                            className="input-field !text-xs font-bold"
                                            value={piscicultureVolume}
                                            onChange={(e) => setPiscicultureVolume(e.target.value)}
                                            min="5"
                                            max="5000"
                                            required
                                        />
                                    </div>

                                    <div className="space-y-1">
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Système d'élevage</label>
                                        <select
                                            className="input-field pl-2 !text-xs font-bold"
                                            value={piscicultureSystem}
                                            onChange={(e) => setPiscicultureSystem(e.target.value as any)}
                                        >
                                            <option value="bacs_hors_sol">Bacs hors-sol (PEHD / Béton)</option>
                                            <option value="etangs_terre">Étangs en terre</option>
                                            <option value="cages_flottantes">Cages flottantes</option>
                                            <option value="aquaponie">Aquaponie (intégration légumes)</option>
                                        </select>
                                    </div>

                                    <div className="space-y-1">
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Source d'eau</label>
                                        <select
                                            className="input-field pl-2 !text-xs font-bold"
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

                                    <div className="space-y-1">
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Source d'énergie</label>
                                        <select
                                            className="input-field pl-2 !text-xs font-bold"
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

                                    <div className="space-y-1">
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Niveau d'expérience technique</label>
                                        <select
                                            className="input-field pl-2 !text-xs font-bold"
                                            value={piscicultureTech}
                                            onChange={(e) => setPiscicultureTech(e.target.value as any)}
                                        >
                                            <option value="debutant">Débutant (sans formation)</option>
                                            <option value="intermediaire">Intermédiaire (pratique moyenne)</option>
                                            <option value="expert">Expert aquacole</option>
                                        </select>
                                    </div>

                                    <div className="space-y-1">
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Pays du projet</label>
                                        <select
                                            className="input-field pl-2 !text-xs font-bold"
                                            value={country}
                                            onChange={(e) => setCountry(e.target.value)}
                                            required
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

                            {step === 'input' && (
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="btn-primary w-full py-4 flex items-center justify-center space-x-2"
                                >
                                    {loading ? <Loader2 className="animate-spin h-5 w-5" /> : <Search className="h-5 w-5" />}
                                    <span>Lancer le Diagnostic</span>
                                </button>
                            )}
                        </form>
                    </div>
                </div>

                {/* RIGHT COLUMN: DYNAMIC CONTENT */}
                <div className="lg:col-span-2 space-y-8">

                    {/* CALCULATION / TRANSITION LOADER — uniquement visible hors étape audit */}
                    {loading && step !== 'audit' && (
                        <div className="premium-card p-20 animate-fadeIn bg-white/50 backdrop-blur-sm min-h-[400px]">
                            <LoadingState
                                variant={step === 'diagnostic' ? 'calculation' : 'agriculture'}
                                message={step === 'diagnostic' ? 'Génération de l\'Audit Expert...' : 'Analyse Satellite iSDAsoil en cours...'}
                                subMessage="Calcul des opportunités de transformation régionale"
                                size="xl"
                            />
                        </div>
                    )}

                    {/* STEP 1: EMPTY STATE */}
                    {step === 'input' && !loading && (
                        <div className="premium-card p-20 text-center flex flex-col items-center border-dashed border-2 border-slate-200 dark:border-slate-700 h-full justify-center bg-slate-50/50 dark:bg-slate-900/70">
                            <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl mb-4 shadow-sm">
                                <MapPin className="h-12 w-12 text-emerald-500" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-900 dark:text-white">En attente de localisation</h3>
                            <p className="text-slate-500 dark:text-slate-400 max-w-sm mt-2 text-sm">
                                Sélectionnez votre terrain à gauche pour lancer l'analyse pédologique.
                            </p>
                        </div>
                    )}

                    {/* STEP 2: DIAGNOSTIC & COHERENCE */}
                    {step === 'diagnostic' && diagnosticData && !loading && (
                        <div className="space-y-6 animate-slideUp">

                            {/* GESTION DÉDIÉE PAR CATÉGORIE (PISCICULTURE / ÉLEVAGE / AGRICULTURE) */}
                            {isPisciculture ? (
                                /* ============================================================ */
                                /* A. VUE DIAGNOSTIC PISCICULTURE & SYNERGIES HYDRO-MARAÎCHÈRES */
                                /* ============================================================ */
                                <div className="space-y-6">
                                    {/* 1. CARTE FAISABILITÉ AQUACOLE */}
                                    <div className="bg-gradient-to-br from-blue-900 to-slate-900 text-white rounded-3xl p-8 shadow-xl border border-blue-800 space-y-6 relative overflow-hidden">
                                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                            <div className="flex items-center gap-4">
                                                <div className="w-16 h-16 bg-blue-500/20 rounded-2xl border border-blue-400/30 flex items-center justify-center text-3xl">
                                                    🐟
                                                </div>
                                                <div>
                                                    <span className="bg-blue-500/30 text-blue-200 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border border-blue-400/30">
                                                        Faisabilité Aquacole & Technique
                                                    </span>
                                                    <h3 className="text-2xl font-black text-white mt-1">
                                                        {allCrops.find(c => c.id === cropId)?.name || 'Projet Piscicole'}
                                                    </h3>
                                                    <p className="text-xs text-blue-200/70">
                                                        Système {piscicultureSystem === 'bacs_hors_sol' ? 'Bacs hors-sol' : piscicultureSystem === 'etangs_terre' ? 'Étangs en terre' : piscicultureSystem === 'aquaponie' ? 'Aquaponie' : 'Cages flottantes'} • {country}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10 text-right min-w-[140px]">
                                                <p className="text-[10px] font-bold uppercase tracking-widest text-blue-300">Score de Viabilité</p>
                                                <p className="text-3xl font-black text-cyan-400">
                                                    {diagnosticData.piscicultureViability?.viabilityScore || 80}%
                                                </p>
                                                <p className="text-[10px] text-emerald-300 font-bold uppercase mt-1">
                                                    {diagnosticData.piscicultureViability?.viabilityStatus === 'tres_viable' ? 'Très Viable' : 'Viable'}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Métriques clés */}
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                                            <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                                                <p className="text-[10px] text-blue-300 font-bold uppercase">Volume Total</p>
                                                <p className="text-lg font-black text-white">{piscicultureVolume} m³</p>
                                            </div>
                                            <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                                                <p className="text-[10px] text-blue-300 font-bold uppercase">Charge Alevins</p>
                                                <p className="text-lg font-black text-white">{diagnosticData.piscicultureViability?.nombrePoissons?.toLocaleString('fr-FR') || 5000} têtes</p>
                                            </div>
                                            <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                                                <p className="text-[10px] text-blue-300 font-bold uppercase">Biomasse / Cycle</p>
                                                <p className="text-lg font-black text-cyan-300">{diagnosticData.piscicultureViability?.biomasseTotaleKg?.toLocaleString('fr-FR') || 2500} kg</p>
                                            </div>
                                            <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                                                <p className="text-[10px] text-blue-300 font-bold uppercase">Indice FCR</p>
                                                <p className="text-lg font-black text-white">~{diagnosticData.piscicultureViability?.fcr || 1.2}</p>
                                            </div>
                                        </div>

                                        {/* Recommandations techniques */}
                                        <div className="bg-blue-950/60 rounded-2xl p-4 border border-blue-800/60 space-y-2 text-xs">
                                            <p className="font-bold text-blue-300 uppercase tracking-wider text-[11px]">Recommandations techniques clés :</p>
                                            <ul className="space-y-1 text-blue-100/90">
                                                {diagnosticData.piscicultureViability?.recommendations?.map((r: string, idx: number) => (
                                                    <li key={idx} className="flex items-start gap-2">
                                                        <span className="text-cyan-400 mt-0.5">•</span>
                                                        <span>{r}</span>
                                                    </li>
                                                )) || <li>Contrôle de l'eau et aération solaire continue.</li>}
                                            </ul>
                                        </div>
                                    </div>

                                    {/* 2. CARTE SYNERGIE DU SOL DE LA PARCELLE */}
                                    <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border-2 border-emerald-100 dark:border-slate-800 shadow-xl space-y-6">
                                        <div className="flex items-start justify-between">
                                            <div>
                                                <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase px-3 py-1 rounded-full tracking-wider">
                                                    🌍 Diagnostic Pédologique & Synergies
                                                </span>
                                                <h3 className="text-xl font-black text-slate-900 dark:text-white mt-2">
                                                    Valorisation du Sol de votre Parcelle ({area || '1'} ha)
                                                </h3>
                                                <p className="text-slate-500 text-xs mt-1">
                                                    L'aquaculture est hors-sol, mais votre terre peut accueillir des cultures synergiques.
                                                </p>
                                            </div>
                                            <div className="text-right">
                                                <span className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-xl font-black text-xs border border-emerald-200 capitalize">
                                                    Sol {diagnosticData.soil.texture} (pH {diagnosticData.soil.ph})
                                                </span>
                                            </div>
                                        </div>

                                        <div className="bg-emerald-50/70 dark:bg-emerald-950/30 rounded-2xl p-5 border border-emerald-100 dark:border-emerald-900/50 space-y-3">
                                            <p className="text-xs text-emerald-900 dark:text-emerald-200 leading-relaxed font-medium">
                                                💡 <strong>Opportunité de Fertigation Maraîchère :</strong> L'eau issue de la vidange des bacs ({piscicultureVolume} m³) est riche en azote organique (nitrates). En l'utilisant pour irriguer les parcelles maraîchères adaptées à votre sol <strong>{diagnosticData.soil.texture}</strong>, vous fertilisez vos légumes gratuitement tout en rentabilisant l'espace disponible.
                                            </p>
                                        </div>

                                        {/* Cultures synergiques sur ce sol */}
                                        <div className="space-y-3">
                                            <p className="text-xs font-black text-slate-400 uppercase tracking-widest">
                                                🌱 Cultures maraîchères idéales à fertiliser avec vos effluents :
                                            </p>
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                                {agroServices.getGranularRecommendations(diagnosticData.soil.texture, 3).map((rec, idx) => {
                                                    const cropObj = allCrops.find(c => c.id === rec.cropId);
                                                    if (!cropObj) return null;
                                                    return (
                                                        <div key={idx} className="bg-slate-50 dark:bg-slate-800 p-3 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center gap-3">
                                                            <img src={cropObj.image} alt={cropObj.name} className="w-12 h-12 rounded-xl object-cover" />
                                                            <div className="flex-1">
                                                                <p className="text-xs font-black text-slate-900 dark:text-white leading-tight">{cropObj.name}</p>
                                                                <p className="text-[10px] text-emerald-600 font-bold mt-0.5">{rec.score}% compatibilité sol</p>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        {/* Boutons d'action */}
                                        <div className="flex flex-col sm:flex-row gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                                            <button
                                                onClick={() => {
                                                    setUserProfile('multidisciplinary_ferme');
                                                    refinementRef.current?.scrollIntoView({ behavior: 'smooth' });
                                                }}
                                                className="flex-1 py-4 px-6 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 text-white font-black text-xs uppercase tracking-widest shadow-xl hover:scale-[1.02] transition-transform flex items-center justify-center gap-2"
                                            >
                                                <span>🌿</span>
                                                <span>Configurer Ferme Multidisciplinaire (Synergies & Zonage)</span>
                                            </button>
                                            <button
                                                onClick={() => onConfirmAudit(cropId)}
                                                className="py-4 px-6 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs uppercase hover:bg-slate-200 transition-colors"
                                            >
                                                Poursuivre Pisciculture Seule →
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ) : isLivestock ? (
                                /* ======================================================== */
                                /* B. VUE DIAGNOSTIC ÉLEVAGE & SYNERGIES FOURRAGÈRES DU SOL */
                                /* ======================================================== */
                                <div className="space-y-6">
                                    {/* 1. CARTE FAISABILITÉ ÉLEVAGE */}
                                    <div className="bg-gradient-to-br from-amber-950 to-slate-900 text-white rounded-3xl p-8 shadow-xl border border-amber-800 space-y-6 relative overflow-hidden">
                                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                            <div className="flex items-center gap-4">
                                                <div className="w-16 h-16 bg-amber-500/20 rounded-2xl border border-amber-400/30 flex items-center justify-center text-3xl">
                                                    🐄
                                                </div>
                                                <div>
                                                    <span className="bg-amber-500/30 text-amber-200 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border border-amber-400/30">
                                                        Faisabilité Zoo-Économique
                                                    </span>
                                                    <h3 className="text-2xl font-black text-white mt-1">
                                                        {allCrops.find(c => c.id === cropId)?.name || 'Projet d\'Élevage'}
                                                    </h3>
                                                    <p className="text-xs text-amber-200/70">
                                                        Exploitation de {area || '1'} ha • {country}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10 text-right min-w-[140px]">
                                                <p className="text-[10px] font-bold uppercase tracking-widest text-amber-300">Score de Viabilité</p>
                                                <p className="text-3xl font-black text-amber-400">
                                                    {diagnosticData.livestockViability?.overallScore || 70}%
                                                </p>
                                                <p className="text-[10px] text-emerald-300 font-bold uppercase mt-1">
                                                    {diagnosticData.livestockViability?.status === 'highly_viable' ? 'Très Favorable' : 'Favorable'}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Métriques clés élevage */}
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                                            <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                                                <p className="text-[10px] text-amber-300 font-bold uppercase">Capacité Conseillée</p>
                                                <p className="text-lg font-black text-white">{diagnosticData.livestockViability?.maxAnimalsRecommended || 20} têtes</p>
                                            </div>
                                            <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                                                <p className="text-[10px] text-amber-300 font-bold uppercase">Espace Disponible</p>
                                                <p className="text-lg font-black text-white">{(parseFloat(area || '1') * 10000).toLocaleString('fr-FR')} m²</p>
                                            </div>
                                            <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                                                <p className="text-[10px] text-amber-300 font-bold uppercase">Accès Eau</p>
                                                <p className="text-lg font-black text-cyan-300 capitalize">{livestockInputs.waterAccess}</p>
                                            </div>
                                            <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                                                <p className="text-[10px] text-amber-300 font-bold uppercase">Infrastructure</p>
                                                <p className="text-lg font-black text-white">{livestockInputs.hasShelter ? 'Abri présent' : 'Abri à prévoir'}</p>
                                            </div>
                                        </div>

                                        {/* Recommandations élevage */}
                                        <div className="bg-amber-950/60 rounded-2xl p-4 border border-amber-800/60 space-y-2 text-xs">
                                            <p className="font-bold text-amber-300 uppercase tracking-wider text-[11px]">Recommandations sanitaires & techniques :</p>
                                            <ul className="space-y-1 text-amber-100/90">
                                                {diagnosticData.livestockViability?.recommendations?.map((r: string, idx: number) => (
                                                    <li key={idx} className="flex items-start gap-2">
                                                        <span className="text-amber-400 mt-0.5">•</span>
                                                        <span>{r}</span>
                                                    </li>
                                                )) || <li>Assurer un suivi vétérinaire et un approvisionnement continu en eau.</li>}
                                            </ul>
                                        </div>
                                    </div>

                                    {/* 2. CARTE SYNERGIES DU SOL DE LA PARCELLE */}
                                    <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border-2 border-amber-100 dark:border-slate-800 shadow-xl space-y-6">
                                        <div className="flex items-start justify-between">
                                            <div>
                                                <span className="bg-amber-100 text-amber-900 text-[10px] font-black uppercase px-3 py-1 rounded-full tracking-wider">
                                                    🌍 Potentiel Pédologique & Fourrager
                                                </span>
                                                <h3 className="text-xl font-black text-slate-900 dark:text-white mt-2">
                                                    Valorisation Fourragère & Organique du Sol ({area || '1'} ha)
                                                </h3>
                                                <p className="text-slate-500 text-xs mt-1">
                                                    L'élevage génère du fumier précieux pour fertiliser le sol de votre terrain.
                                                </p>
                                            </div>
                                            <div className="text-right">
                                                <span className="px-3 py-1 bg-amber-50 text-amber-800 rounded-xl font-black text-xs border border-amber-200 capitalize">
                                                    Sol {diagnosticData.soil.texture} (pH {diagnosticData.soil.ph})
                                                </span>
                                            </div>
                                        </div>

                                        <div className="bg-amber-50/70 dark:bg-amber-950/30 rounded-2xl p-5 border border-amber-100 dark:border-amber-900/50 space-y-3">
                                            <p className="text-xs text-amber-950 dark:text-amber-200 leading-relaxed font-medium">
                                                💡 <strong>Synergie Polyculture-Élevage :</strong> Le sol <strong>{diagnosticData.soil.texture}</strong> de votre parcelle est propice à la production autonome de fourrage (maïs, luzerne, panicum) pour réduire vos coûts alimentaires, et absorbera le fumier composté pour nourrir vos parcelles vivrières ou maraîchères.
                                            </p>
                                        </div>

                                        {/* Cultures fourragères et vivrières recommandées */}
                                        <div className="space-y-3">
                                            <p className="text-xs font-black text-slate-400 uppercase tracking-widest">
                                                🌾 Cultures fourragères & vivrières complémentaires pour ce sol :
                                            </p>
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                                {agroServices.getGranularRecommendations(diagnosticData.soil.texture, 3).map((rec, idx) => {
                                                    const cropObj = allCrops.find(c => c.id === rec.cropId);
                                                    if (!cropObj) return null;
                                                    return (
                                                        <div key={idx} className="bg-slate-50 dark:bg-slate-800 p-3 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center gap-3">
                                                            <img src={cropObj.image} alt={cropObj.name} className="w-12 h-12 rounded-xl object-cover" />
                                                            <div className="flex-1">
                                                                <p className="text-xs font-black text-slate-900 dark:text-white leading-tight">{cropObj.name}</p>
                                                                <p className="text-[10px] text-amber-600 font-bold mt-0.5">{rec.score}% compatibilité sol</p>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        {/* Boutons d'action */}
                                        <div className="flex flex-col sm:flex-row gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                                            <button
                                                onClick={() => {
                                                    setUserProfile('multidisciplinary_ferme');
                                                    refinementRef.current?.scrollIntoView({ behavior: 'smooth' });
                                                }}
                                                className="flex-1 py-4 px-6 rounded-2xl bg-gradient-to-r from-amber-600 to-emerald-700 text-white font-black text-xs uppercase tracking-widest shadow-xl hover:scale-[1.02] transition-transform flex items-center justify-center gap-2"
                                            >
                                                <span>🌿</span>
                                                <span>Configurer Ferme Multidisciplinaire (Polyculture-Élevage)</span>
                                            </button>
                                            <button
                                                onClick={() => onConfirmAudit(cropId)}
                                                className="py-4 px-6 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs uppercase hover:bg-slate-200 transition-colors"
                                            >
                                                Poursuivre Élevage Seul →
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                /* ======================================================== */
                                /* C. VUE DIAGNOSTIC CULTURES AGRICOLES CLASSIQUES & NOUVELLES */
                                /* ======================================================== */
                                <>
                                    {/* 2.1 SOIL CARD */}
                                    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 shadow-lg relative overflow-hidden">
                                        <div className="absolute top-0 right-0 p-4 opacity-10">
                                            <CloudSun className="h-32 w-32" />
                                        </div>
                                        <div className="flex items-start justify-between mb-4 relative z-10">
                                            <div>
                                                <p className="text-xs font-black uppercase tracking-widest text-slate-400 mb-1">Diagnostic Pédologique</p>
                                                <div className="flex items-center gap-3">
                                                    <h3 className="text-3xl font-black text-slate-900 dark:text-white capitalize">
                                                        Sol {diagnosticData.soil.texture}
                                                    </h3>
                                                    {renderSoilBadge(diagnosticData.soil.texture)}
                                                </div>
                                            </div>
                                            <div className="text-right bg-emerald-50 dark:bg-emerald-900/30 rounded-2xl p-4 border border-emerald-100 dark:border-emerald-800">
                                                <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest mb-1">pH Mesuré</p>
                                                <p className="text-3xl font-black text-emerald-700 dark:text-emerald-300">{diagnosticData.soil.ph}</p>
                                                <p className="text-[10px] text-emerald-500 mt-1">
                                                    {diagnosticData.soil.ph < 6 ? 'Acide' : diagnosticData.soil.ph > 7.5 ? 'Basique' : 'Neutre'}
                                                </p>
                                            </div>
                                        </div>
                                        <p className="text-slate-600 dark:text-slate-300 text-sm font-medium leading-relaxed max-w-2xl relative z-10 bg-slate-50/80 dark:bg-slate-800/80 p-4 rounded-xl">
                                            ℹ️ {diagnosticData.recommendations.advice.split('|')[0]}
                                        </p>
                                    </div>

                                    {/* 2.1.5 MODE SELECTOR - Simple vs Detailed */}
                                    <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200">
                                        <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3">Format des Résultats</p>
                                        <div className="flex gap-3">
                                            <button
                                                onClick={() => setResultMode('simple')}
                                                className={`flex-1 py-3 px-4 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                                                    resultMode === 'simple'
                                                        ? 'bg-emerald-600 text-white shadow-lg'
                                                        : 'bg-slate-100 text-slate-600 hover:bg-emerald-50'
                                                }`}
                                            >
                                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                                <span>Simple & Rapide</span>
                                            </button>
                                            <button
                                                onClick={() => setResultMode('detailed')}
                                                className={`flex-1 py-3 px-4 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                                                    resultMode === 'detailed'
                                                        ? 'bg-blue-600 text-white shadow-lg'
                                                        : 'bg-slate-100 text-slate-600 hover:bg-blue-50'
                                                }`}
                                            >
                                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                </svg>
                                                <span>Complet & Détaillé</span>
                                            </button>
                                        </div>
                                        <p className="text-xs text-slate-400 mt-2">
                                            {resultMode === 'simple'
                                                ? '✓ Vue simplifiée avec indicateurs visuels - idéale pour une compréhension rapide'
                                                : '✓ Vue complète avec tous les chiffres et analyses détaillées'}
                                        </p>
                                    </div>

                                    {/* 2.2 COHERENCE CHECK (If Crop Selected) */}
                                    {cropId && diagnosticData.coherenceAnalysis && (
                                        <div className={`rounded-3xl p-8 border-2 ${diagnosticData.coherenceAnalysis.isCoherent
                                            ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800'
                                            : 'bg-white dark:bg-slate-900 border-amber-300 dark:border-amber-700 shadow-xl'
                                            }`}>
                                            <div className="flex items-start justify-between mb-6">
                                                <div className="flex items-center gap-3">
                                                    <div className={`p-3 rounded-xl ${diagnosticData.coherenceAnalysis.isCoherent ? 'bg-emerald-200 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200' : 'bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300'
                                                        }`}>
                                                        {diagnosticData.coherenceAnalysis.isCoherent ? <CheckCircle2 className="h-8 w-8" /> : <AlertCircle className="h-8 w-8" />}
                                                    </div>
                                                    <div>
                                                        <h3 className={`text-xl font-black ${diagnosticData.coherenceAnalysis.isCoherent ? 'text-emerald-900 dark:text-emerald-200' : 'text-slate-900 dark:text-white'}`}>
                                                            {diagnosticData.coherenceAnalysis.isCoherent ? 'Choix Cohérent' : '⚠️ Incohérence Détectée'}
                                                        </h3>
                                                        <p className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-widest">Analyse de Viabilité</p>
                                                    </div>
                                                </div>
                                            </div>

                                            {!diagnosticData.coherenceAnalysis.isCoherent && (() => {
                                                const amendment = agroServices.getAmendmentRecommendations(cropId || '', diagnosticData.soil.texture);
                                                return (
                                                    <div className="mb-6">
                                                        <p className="text-slate-700 dark:text-slate-200 text-sm mb-4">
                                                            Attention, vous envisagez de cultiver du <span className="font-bold">{allCrops.find(c => c.id === cropId)?.name}</span> sur un sol <span className="font-bold border-b-2 border-amber-400">{diagnosticData.soil.texture}</span> alors qu'il préfère un sol <span className="font-bold text-emerald-600 dark:text-emerald-400">{diagnosticData.coherenceAnalysis.idealSoil}</span>.
                                                        </p>

                                                        <div className="bg-amber-50 dark:bg-amber-950/40 p-4 rounded-xl border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-4">
                                                            <div>
                                                                <p className="text-xs font-bold text-amber-800 dark:text-amber-300 uppercase">Manque à gagner estimé</p>
                                                                <p className="text-xs text-amber-700 dark:text-amber-200/80">Dû à l'inadéquation du sol</p>
                                                            </div>
                                                            <div className="text-right">
                                                                <p className="text-2xl font-black text-amber-600 dark:text-amber-400">-{diagnosticData.coherenceAnalysis.lossPercent}%</p>
                                                                <p className="text-xs font-bold text-amber-800 dark:text-amber-300">Soit ~{formatCurrency(diagnosticData.coherenceAnalysis.lossAmount)} / an</p>
                                                            </div>
                                                        </div>

                                                        {/* RECOMMANDATIONS D'AMENDEMENT */}
                                                        <div className="mt-6 bg-blue-50 dark:bg-blue-950/35 rounded-xl border border-blue-200 dark:border-blue-800 p-5">
                                                            <div className="flex items-center gap-2 mb-4">
                                                                <div className={`w-3 h-3 rounded-full ${amendment.priority === 'high' ? 'bg-red-500' : amendment.priority === 'medium' ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                                                                <h4 className="text-sm font-black text-blue-900 dark:text-blue-200 uppercase tracking-widest">
                                                                    {amendment.priority === 'high' ? 'Amendements Prioritaires Requis' : 'Amendements Recommandés'}
                                                                </h4>
                                                                <span className="ml-auto text-xs font-bold text-blue-700 dark:text-blue-200 bg-blue-100 dark:bg-blue-900/60 px-2 py-1 rounded-full">
                                                                    {amendment.successProbability}% de réussite
                                                                </span>
                                                            </div>

                                                            <ul className="space-y-2 mb-4">
                                                                {amendment.actions.map((action, idx) => (
                                                                    <li key={idx} className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-200">
                                                                        <span className="text-blue-600 dark:text-blue-400 mt-0.5">•</span>
                                                                        <span>{action}</span>
                                                                    </li>
                                                                ))}
                                                            </ul>

                                                            <div className="flex items-center justify-between pt-4 border-t border-blue-200 dark:border-blue-800">
                                                                <div>
                                                                    <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Coût estimé</p>
                                                                    <p className="text-sm font-bold text-slate-900 dark:text-white">{amendment.estimatedCost}</p>
                                                                </div>
                                                                <div className="text-right">
                                                                    <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Délai d'amélioration</p>
                                                                    <p className="text-sm font-bold text-slate-900 dark:text-white">{amendment.timeToImprovement}</p>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })()}

                                            <div className="flex flex-col md:flex-row gap-4 mt-6">
                                                <button
                                                    onClick={() => onConfirmAudit(cropId)}
                                                    disabled={loading}
                                                    className={`flex-1 py-4 rounded-xl font-bold border-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed ${diagnosticData.coherenceAnalysis.isCoherent
                                                        ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700 shadow-lg'
                                                        : 'bg-transparent text-slate-500 border-slate-200 hover:bg-slate-50'
                                                        }`}
                                                >
                                                    {loading ? (
                                                        <span className="flex items-center justify-center gap-2">
                                                            <Loader2 className="animate-spin h-5 w-5" />
                                                            Génération en cours...
                                                        </span>
                                                    ) : diagnosticData.coherenceAnalysis.isCoherent ? (
                                                        'Lancer l\'Audit Complet'
                                                    ) : (
                                                        `Confirmer malgré le risque (-${diagnosticData.coherenceAnalysis.lossPercent}%)`
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    {/* 2.3 SUGGESTIONS AVEC SCORING GRANULAIRE - MODE SIMPLE OU DETAILLE */}
                                    {(() => {
                                        const granularRecs = agroServices.getGranularRecommendations(diagnosticData.soil.texture, 8);
                                        const optimal = granularRecs.filter(r => r.category === 'optimal');
                                        const good = granularRecs.filter(r => r.category === 'good');
                                        const tolerable = granularRecs.filter(r => r.category === 'tolerable');
                                        
                                        // MODE SIMPLE - Vue accessible avec icônes et moins de chiffres
                                        if (resultMode === 'simple') {
                                            return (
                                                <div className="space-y-6 mt-8">
                                                    <h3 className="text-lg font-black text-slate-900 dark:text-white text-center">
                                                        🌱 Cultures Recommandées pour votre sol
                                                    </h3>
                                                    
                                                    {/* TOP 3 - GROSSES CARTES VISUELLES */}
                                                    <div className="grid grid-cols-1 gap-4">
                                                        {granularRecs.slice(0, 3).map((rec, idx) => {
                                                            const cropObj = allCrops.find(c => c.id === rec.cropId);
                                                            if (!cropObj) return null;
                                                            const isTop = idx === 0;
                                                            return (
                                                                <div key={idx} 
                                                                    className={`relative overflow-hidden rounded-2xl cursor-pointer transition-all active:scale-95 ${
                                                                        isTop
                                                                            ? 'bg-emerald-600 text-white shadow-lg'
                                                                            : 'bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 hover:border-emerald-400 dark:hover:border-emerald-500'
                                                                    }`}
                                                                    onClick={() => {
                                                                        setCropId(cropObj.id);
                                                                        refinementRef.current?.scrollIntoView({ behavior: 'smooth' });
                                                                    }}
                                                                >
                                                                    <div className="flex items-center p-4 gap-4">
                                                                        <div className={`w-16 h-16 rounded-xl overflow-hidden flex-shrink-0 ${isTop ? 'ring-4 ring-white/30' : ''}`}>
                                                                            <img src={cropObj.image} alt={cropObj.name} className="w-full h-full object-cover" />
                                                                        </div>
                                                                        <div className="flex-1">
                                                                            <div className="flex items-center gap-2">
                                                                                <h4 className={`font-black text-lg ${isTop ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                                                                                    {cropObj.name}
                                                                                </h4>
                                                                                {isTop && <span className="text-2xl">🏆</span>}
                                                                            </div>
                                                                            <p className={`text-sm ${isTop ? 'text-emerald-100' : 'text-slate-600 dark:text-slate-300'}`}>
                                                                                {isTop ? 'Meilleur choix pour votre terrain' : 'Bien adapté à votre sol'}
                                                                            </p>
                                                                        </div>
                                                                        <div className={`text-right ${isTop ? 'text-white' : 'text-slate-800 dark:text-slate-100'}`}>
                                                                            <div className="text-2xl font-black">{rec.score}%</div>
                                                                            <div className="text-xs opacity-80">adaptation</div>
                                                                        </div>
                                                                    </div>
                                                                    {/* Barre de score visuelle simplifiée */}
                                                                    <div className={`h-1.5 w-full ${isTop ? 'bg-emerald-700' : 'bg-slate-100 dark:bg-slate-800'}`}>
                                                                        <div className={`h-full ${isTop ? 'bg-white' : 'bg-emerald-500'}`} style={{width: `${rec.score}%`}} />
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>

                                                    {/* AUTRES OPTIONS - EN GRID COMPACT */}
                                                    {granularRecs.length > 3 && (
                                                        <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                                                            <p className="text-sm font-bold text-slate-600 dark:text-slate-300 mb-3">Autres options possibles :</p>
                                                            <div className="grid grid-cols-2 gap-3">
                                                                {granularRecs.slice(3, 7).map((rec, idx) => {
                                                                    const cropObj = allCrops.find(c => c.id === rec.cropId);
                                                                    if (!cropObj) return null;
                                                                    return (
                                                                        <div key={idx} 
                                                                            className="bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-xl p-3 cursor-pointer hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors"
                                                                            onClick={() => {
                                                                                setCropId(cropObj.id);
                                                                                refinementRef.current?.scrollIntoView({ behavior: 'smooth' });
                                                                            }}
                                                                        >
                                                                            <div className="flex items-center gap-2">
                                                                                <img src={cropObj.image} alt={cropObj.name} className="w-8 h-8 rounded-lg object-cover" />
                                                                                <div>
                                                                                    <p className="font-bold text-sm text-slate-900 dark:text-white">{cropObj.name}</p>
                                                                                    <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold">{rec.score}%</p>
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                        </div>
                                                    )}

                                                    {/* RÉSUMÉ VISUEL SIMPLIFIÉ DÉROULANT */}
                                                    <details className="bg-emerald-50 dark:bg-emerald-900/20 rounded-xl group overflow-hidden border border-emerald-100 dark:border-emerald-800">
                                                        <summary className="p-4 text-center cursor-pointer list-none flex flex-col items-center justify-center relative outline-none">
                                                            <p className="text-emerald-800 dark:text-emerald-300 font-bold text-lg flex items-center justify-center gap-2">
                                                                ✓ {optimal.length + good.length} cultures très adaptées
                                                                <svg className="w-5 h-5 transition-transform group-open:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                                                            </p>
                                                            <p className="text-emerald-600 dark:text-emerald-400 text-sm mt-1">
                                                                Cliquez pour voir la liste avec les scores
                                                            </p>
                                                        </summary>
                                                        <div className="bg-white dark:bg-slate-900 p-2 max-h-64 overflow-y-auto border-t border-emerald-100 dark:border-emerald-800/50">
                                                            <div className="space-y-1">
                                                                {[...optimal, ...good].map((rec, idx) => {
                                                                    const cropObj = allCrops.find(c => c.id === rec.cropId);
                                                                    if (!cropObj) return null;
                                                                    return (
                                                                        <div 
                                                                            key={idx} 
                                                                            className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${cropId === cropObj.id ? 'bg-emerald-100 dark:bg-emerald-900/50' : 'hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                                                                            onClick={() => setCropId(cropObj.id)}
                                                                        >
                                                                            <div className="flex items-center gap-3">
                                                                                <img src={cropObj.image} alt={cropObj.name} className="w-8 h-8 rounded-lg object-cover" />
                                                                                <span className="font-bold text-slate-800 dark:text-slate-200">{cropObj.name}</span>
                                                                            </div>
                                                                            <span className={`font-black ${rec.score >= 85 ? 'text-emerald-600 dark:text-emerald-400' : 'text-blue-600 dark:text-blue-400'}`}>{rec.score}%</span>
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                        </div>
                                                    </details>
                                                </div>
                                            );
                                        }

                                        // MODE DETAILLE - Vue complète avec tous les scores
                                        return (
                                            <div className="space-y-8 mt-8">
                                                {/* SCORE OPTIMAL (85-100%) */}
                                                {optimal.length > 0 && (
                                                    <div className="space-y-4">
                                                        <h3 className="text-sm font-black text-emerald-700 dark:text-emerald-400 uppercase tracking-widest flex items-center gap-2">
                                                            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                                                            Excellente Adaptation (85-100%)
                                                        </h3>
                                                        <div className="grid md:grid-cols-2 gap-4">
                                                            {optimal.slice(0, 3).map((rec, idx) => {
                                                                const cropObj = allCrops.find(c => c.id === rec.cropId);
                                                                if (!cropObj) return null;
                                                                return (
                                                                    <div key={idx} className="bg-white dark:bg-slate-900 p-4 rounded-xl border-2 border-emerald-200 dark:border-emerald-800/60 hover:border-emerald-500 hover:shadow-md transition-all cursor-pointer group"
                                                                        onClick={() => {
                                                                            setCropId(cropObj.id);
                                                                            refinementRef.current?.scrollIntoView({ behavior: 'smooth' });
                                                                        }}
                                                                    >
                                                                        <div className="flex items-center gap-3">
                                                                            <img src={cropObj.image} alt={cropObj.name} className="w-12 h-12 rounded-lg object-cover" />
                                                                            <div className="flex-1">
                                                                                <div className="flex items-center justify-between">
                                                                                    <p className="font-bold text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400">{cropObj.name}</p>
                                                                                    <span className="text-sm font-black text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-1 rounded-lg">{rec.score}%</span>
                                                                                </div>
                                                                                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 mt-2">
                                                                                    <div className="bg-emerald-500 h-2 rounded-full transition-all" style={{width: `${rec.score}%`}} />
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                )}

                                                {/* BON ADAPTATION (65-84%) */}
                                                {good.length > 0 && (
                                                    <div className="space-y-4">
                                                        <h3 className="text-sm font-black text-blue-700 dark:text-blue-400 uppercase tracking-widest flex items-center gap-2">
                                                            <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                                                            Bon Potentiel (65-84%)
                                                        </h3>
                                                        <div className="grid md:grid-cols-2 gap-4">
                                                            {good.slice(0, 3).map((rec, idx) => {
                                                                const cropObj = allCrops.find(c => c.id === rec.cropId);
                                                                if (!cropObj) return null;
                                                                return (
                                                                    <div key={idx} className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 hover:shadow-md transition-all cursor-pointer group"
                                                                        onClick={() => {
                                                                            setCropId(cropObj.id);
                                                                            refinementRef.current?.scrollIntoView({ behavior: 'smooth' });
                                                                        }}
                                                                    >
                                                                        <div className="flex items-center gap-3">
                                                                            <img src={cropObj.image} alt={cropObj.name} className="w-12 h-12 rounded-lg object-cover" />
                                                                            <div className="flex-1">
                                                                                <div className="flex items-center justify-between">
                                                                                    <p className="font-bold text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400">{cropObj.name}</p>
                                                                                    <span className="text-sm font-black text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 px-2 py-1 rounded-lg">{rec.score}%</span>
                                                                                </div>
                                                                                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 mt-2">
                                                                                    <div className="bg-blue-500 h-2 rounded-full transition-all" style={{width: `${rec.score}%`}} />
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                )}

                                                {/* TOLERABLE (40-64%) */}
                                                {tolerable.length > 0 && (
                                                    <div className="space-y-4">
                                                        <h3 className="text-sm font-black text-amber-700 dark:text-amber-400 uppercase tracking-widest flex items-center gap-2">
                                                            <div className="w-2 h-2 bg-amber-500 rounded-full"></div>
                                                            Tolérable avec Aménagements (40-64%)
                                                        </h3>
                                                        <div className="grid md:grid-cols-2 gap-4">
                                                            {tolerable.slice(0, 2).map((rec, idx) => {
                                                                const cropObj = allCrops.find(c => c.id === rec.cropId);
                                                                if (!cropObj) return null;
                                                                return (
                                                                    <div key={idx} className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-amber-500 hover:shadow-md transition-all cursor-pointer group"
                                                                        onClick={() => {
                                                                            setCropId(cropObj.id);
                                                                            refinementRef.current?.scrollIntoView({ behavior: 'smooth' });
                                                                        }}
                                                                    >
                                                                        <div className="flex items-center gap-3">
                                                                            <img src={cropObj.image} alt={cropObj.name} className="w-12 h-12 rounded-lg object-cover" />
                                                                            <div className="flex-1">
                                                                                <div className="flex items-center justify-between">
                                                                                    <p className="font-bold text-slate-900 dark:text-white group-hover:text-amber-700 dark:group-hover:text-amber-400">{cropObj.name}</p>
                                                                                    <span className="text-sm font-black text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-2 py-1 rounded-lg">{rec.score}%</span>
                                                                                </div>
                                                                                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 mt-2">
                                                                                    <div className="bg-amber-500 h-2 rounded-full transition-all" style={{width: `${rec.score}%`}} />
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                        <p className="text-xs text-slate-500 dark:text-slate-400 italic">
                                                            * Ces cultures nécessitent des aménagements spécifiques mais peuvent être viables avec investissement.
                                                        </p>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })()}
                                </>
                            )}

                            {/* 2.3.5 PARCELLAGE, INTERCALAIRES LÉGUMINEUSES, COMPAGNES/CONCURRENTES & 3 SŒURS (AU BON MOMENT DANS LE PARCOURS) */}
                            {!isLivestock && !isPisciculture && (
                                <div className="mt-6">
                                    <AgroecologyInsightsCard
                                        cropId={cropId || undefined}
                                        soilTexture={diagnosticData?.soil?.texture}
                                        areaHa={parseFloat(area || '2') || 2}
                                        country={country}
                                        waterSource={waterSource}
                                    />
                                </div>
                            )}

                            {/* 2.4 SITE ORGANIZATION (Refactored) */}
                            <div ref={refinementRef} className="premium-card p-8 border-2 border-emerald-100 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl">
                                <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-widest flex items-center gap-2 mb-6">
                                    <span className="bg-emerald-600 text-white rounded-xl w-8 h-8 flex items-center justify-center text-sm shadow-lg">3</span>
                                    Organisation & Profil d'Investissement
                                </h3>

                                <div className="space-y-8">
                                    {/* A. INVESTMENT STYLE (NEW) */}
                                    <div className="space-y-4">
                                        <p className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                            Style d'Investissement
                                        </p>
                                        <div className="grid md:grid-cols-3 gap-3">
                                            {[
                                                { id: 'low_cost', label: 'Traditionnel', cost: 'Bas', icon: '🛖' },
                                                { id: 'standard', label: 'Standard', cost: 'Moyen', icon: '🚜' },
                                                { id: 'institutional', label: 'Institutionnel', cost: 'Élevé', icon: '🏢' }
                                            ].map(i => (
                                                <button
                                                    key={i.id}
                                                    onClick={() => setInvestorProfile(i.id as any)}
                                                    className={`p-4 rounded-2xl border-2 text-center transition-all flex flex-col items-center gap-2 ${investorProfile === i.id ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/40 shadow-md ring-4 ring-emerald-500/10' : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 opacity-75 hover:opacity-100'}`}
                                                >
                                                    <span className="text-2xl">{i.icon}</span>
                                                    <div>
                                                        <p className="text-[11px] font-black uppercase text-slate-900 dark:text-white leading-tight">{i.label}</p>
                                                        <p className={`text-xs font-bold mt-1 ${i.cost === 'Élevé' ? 'text-red-600 dark:text-red-400' : 'text-slate-500 dark:text-slate-400'}`}>Capacité: {i.cost}</p>
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                        <p className="text-xs text-slate-400 italic">
                                            {investorProfile === 'low_cost' && "Priorité à l'économie : semences traditionnelles, outils manuels, sécurité minimale."}
                                            {investorProfile === 'standard' && "Équilibre recommandé : semences hybrides, forage, matériels semi-modernes."}
                                            {investorProfile === 'institutional' && "Haute performance : mécanisation, irrigation auto, sécurité 24/7 et surveillance."}
                                        </p>

                                        {/* Mode Intensification : Semences Certifiées / Vitroplants (Programme National) */}
                                        {(() => {
                                            const seedPolicy = getPriorityCropPolicy(country, cropId);
                                            return (
                                                <label className="mt-3 flex items-start gap-3 p-4 rounded-2xl border-2 border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/60 dark:bg-emerald-950/20 cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={useCertifiedSeeds}
                                                        onChange={(e) => setUseCertifiedSeeds(e.target.checked)}
                                                        className="mt-1 h-4 w-4 rounded accent-emerald-600"
                                                    />
                                                    <div className="text-xs space-y-0.5">
                                                        <p className="font-black text-emerald-900 dark:text-emerald-200 uppercase tracking-wide">
                                                            Mode Intensification · {seedPolicy?.certifiedSeedLabel || 'Semences Certifiées / Vitroplants'}
                                                        </p>
                                                        <p className="text-emerald-800/80 dark:text-emerald-300/80">
                                                            Booste le rendement estimé de +{Math.round(((seedPolicy?.certifiedSeedYieldMultiplier ?? 1.32) - 1) * 100)} % (sans étendre la surface) pour un surcoût intrants de +{Math.round((seedPolicy?.certifiedSeedCostBonusRatio ?? 0.14) * 100)} %.
                                                            {activePack && ` Aligné sur ${activePack.programShortBadge}.`}
                                                        </p>
                                                    </div>
                                                </label>
                                            );
                                        })()}
                                    </div>

                                    {/* B. USER PROFILE */}
                                    <div className="space-y-4">
                                        <p className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                            Profil de l'Exploitant
                                        </p>
                                        <div className="grid md:grid-cols-3 gap-4">
                                            {[
                                                { id: 'farmer_self', label: 'Propriétaire Fermier', note: 'Gestion directe sur place & autonomie', icon: '🚜' },
                                                { id: 'investor_absent', label: 'Investisseur / Citadin', note: 'Gestion déléguée & valorisation foncière', icon: '🏢' },
                                                { id: 'multidisciplinary_ferme', label: 'Ferme Multidisciplinaire', note: 'Synergies polyculture, élevage & foncier', icon: '🌿' }
                                            ].map(p => (
                                                <button
                                                    key={p.id}
                                                    onClick={() => { setUserProfile(p.id as any); setSelectedEmploymentModel(null); }}
                                                    className={`p-4 rounded-2xl border-2 text-left transition-all flex items-center gap-4 ${userProfile === p.id ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/40 shadow-md ring-4 ring-emerald-500/10' : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 opacity-75 hover:opacity-100'}`}
                                                >
                                                    <span className="text-3xl">{p.icon}</span>
                                                    <div>
                                                        <p className="text-sm font-black uppercase tracking-tight text-slate-900 dark:text-white">{p.label}</p>
                                                        <p className="text-xs text-slate-500 dark:text-slate-400">{p.note}</p>
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* B. PRESENCE (IF INVESTOR) */}
                                    {userProfile === 'investor_absent' && (
                                        <div className="space-y-4 animate-fadeIn">
                                            <p className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                                Fréquence de vos visites
                                            </p>
                                            <div className="grid md:grid-cols-3 gap-3">
                                                {[
                                                    { id: 'absent', label: 'Absent', note: '1-2 fois par an' },
                                                    { id: 'occasional', label: 'Occasionnel', note: 'Visites régulières' },
                                                    { id: 'resident', label: 'Proche du site', note: 'Habite la région' }
                                                ].map(v => (
                                                    <button
                                                        key={v.id}
                                                        onClick={() => setOwnerPresence(v.id as any)}
                                                        className={`p-3 rounded-xl border-2 text-center transition-all ${ownerPresence === v.id ? 'border-emerald-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm font-bold' : 'border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300 opacity-75'}`}
                                                    >
                                                        <p className="text-[11px] uppercase tracking-tight">{v.label}</p>
                                                        <p className="text-xs text-slate-500 dark:text-slate-400">{v.note}</p>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* C. EMPLOYMENT MODELS (IF INVESTOR) */}
                                    {userProfile === 'investor_absent' && (
                                        <div className="space-y-4 animate-slideUp">
                                            <p className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                                                Délégation & Surveillance
                                            </p>
                                            <div className="space-y-3">
                                                {[
                                                    { id: 'metayage', label: 'Métayage (Partage)', desc: 'Paysan résident rémunéré à 50% récolte. Zéro salaire, surveillance 24/7 incluse.', icon: '🤝' },
                                                    { id: 'resident_subsistence', label: 'Résident + Subsistance', desc: 'Gestion familiale. Sécurité alimentaire du paysan garantie = stabilité max.', icon: '🏡' },
                                                    { id: 'hired_workers', label: 'Salariat (Tiers)', desc: 'Main d\'œuvre journalière. Rendements max mais coût élevé et surveillance complexe.', icon: '⚒️' }
                                                ].map(m => (
                                                    <button
                                                        key={m.id}
                                                        onClick={() => setSelectedEmploymentModel(m.id)}
                                                        className={`w-full p-4 rounded-xl border-2 text-left transition-all flex items-center gap-4 ${selectedEmploymentModel === m.id ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/35 shadow-lg ring-4 ring-blue-500/10' : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 opacity-80 hover:opacity-100'}`}
                                                    >
                                                        <span className="text-2xl">{m.icon}</span>
                                                        <div className="flex-1">
                                                            <div className="flex justify-between items-center mb-1">
                                                                <p className="text-sm font-black uppercase text-slate-900 dark:text-white">{m.label}</p>
                                                                {selectedEmploymentModel === m.id && <span className="bg-blue-600 text-white text-xs font-black px-2 py-0.5 rounded-full uppercase">Sélectionné</span>}
                                                            </div>
                                                            <p className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-tight">{m.desc}</p>
                                                        </div>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    {/* D. SELF MANAGED NOTE */}
                                    {userProfile === 'farmer_self' && (
                                        <div className="bg-emerald-900 rounded-2xl p-6 text-white space-y-3 animate-fadeIn">
                                            <div className="flex items-center gap-3">
                                                <TrendingUp className="h-6 w-6 text-emerald-400" />
                                                <p className="font-black uppercase tracking-tight">Modèle Rentabilité Directe</p>
                                            </div>
                                            <p className="text-sm text-emerald-100 italic">
                                                "En gérant vous-même l'exploitation, vous économisez les frais de cabanon résidentiel et gardez 100% de la production. Ce modèle est idéal si vous habitez à proximité ou sur le terrain."
                                            </p>
                                        </div>
                                    )}

                                    {/* E. VALORISATION OPTIONS */}
                                    <div className="pt-6 border-t border-slate-100">
                                        {/* VALORISATION DES COPRODUITS - Composant détaillé */}
                                        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm">
                                            <h4 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                                                <TrendingUp className="w-5 h-5 text-emerald-600" />
                                                Valorisation des Coproduits
                                                <span className="text-xs font-normal text-slate-500 bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded-full">
                                                    {selectedCoproducts.length} sélectionné(s)
                                                </span>
                                            </h4>
                                            
                                            {cropId ? (
                                                <CoproductsSelector
                                                    cropId={cropId}
                                                    yieldKg={parseFloat(area || '0') * (diagnosticData?.recommendations?.highPotential?.find((c: any) => c.id === cropId)?.yieldPerHectare || 5000)}
                                                    selectedCoproducts={selectedCoproducts}
                                                    onSelectionChange={(ids) => {
                                                        setSelectedCoproducts(ids);
                                                        setIncludeSecondaryProducts(ids.length > 0);
                                                        // Calculer le revenu des coproduits
                                                        if (ids.length > 0 && cropId) {
                                                            const calc = coproductsService.calculateCoproductRevenue(
                                                                cropId,
                                                                parseFloat(area || '0') * (diagnosticData?.recommendations?.highPotential?.find((c: any) => c.id === cropId)?.yieldPerHectare || 5000),
                                                                ids
                                                            );
                                                            setCoproductRevenue(calc.totalRevenue);
                                                        } else {
                                                            setCoproductRevenue(0);
                                                        }
                                                    }}
                                                    country={'FCFA'}
                                                />
                                            ) : (
                                                <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-4 text-center">
                                                    <p className="text-slate-500 text-sm">
                                                        Sélectionnez une culture pour voir les options de valorisation des coproduits.
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-center pt-8">
                                <button
                                    onClick={() => onConfirmAudit(cropId)}
                                    disabled={!cropId || (userProfile === 'investor_absent' && !selectedEmploymentModel)}
                                    className="btn-primary !px-16 !py-5 text-sm uppercase tracking-widest shadow-2xl hover:scale-105 transition-transform disabled:opacity-30 flex items-center gap-3"
                                >
                                    {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Générer l\'Audit Stratégique'}
                                </button>
                            </div>
                        </div>
                    )}

                    {/* STEP 3: FULL AUDIT RESULT */}
                    {step === 'audit' && (
                        <div className="space-y-8 animate-slideUp">
                            {/* Loader pendant que BusinessPlanDashboard génère le plan */}
                            {loading && (
                                <div className="premium-card p-20 flex flex-col items-center justify-center space-y-6 animate-fadeIn bg-white/50 backdrop-blur-sm min-h-[400px]">
                                    <Logo animated={true} showText={false} />
                                    <div className="text-center">
                                        <p className="text-emerald-900 dark:text-emerald-400 font-black tracking-widest text-xs uppercase animate-pulse">
                                            Génération de l'Audit Expert en cours...
                                        </p>
                                        <p className="text-slate-400 text-xs mt-2 italic">Calcul des projections financières et stratégiques</p>
                                    </div>
                                </div>
                            )}

                            {/* Erreur d'audit */}
                            {!loading && auditError && (
                                <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-8 text-center">
                                    <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
                                    <h3 className="text-xl font-black text-red-900 mb-2">Erreur de génération</h3>
                                    <p className="text-red-700 text-sm mb-6">{auditError}</p>
                                    <button
                                        onClick={() => { setStep('diagnostic'); setAuditError(null); }}
                                        className="btn-primary bg-red-600 hover:bg-red-700"
                                    >
                                        ← Retour au Diagnostic
                                    </button>
                                </div>
                            )}

                            {/* Résultats si disponibles */}
                            {!loading && !auditError && res && (
                                <>
                                    <PremiumBusinessPlan
                                        result={res}
                                        location={gps}
                                        country={country}
                                        mode={resultMode}
                                    />

                                    {/* BLOC DE ZONAGE MULTI-PARCELLAIRE ET SYNERGIES */}
                                    {zoningRes && (
                                        <div className="bg-gradient-to-br from-emerald-900 to-teal-950 text-white rounded-[2rem] p-8 shadow-2xl border border-emerald-800 space-y-6 animate-slideUp">
                                            <div>
                                                <span className="bg-emerald-500 text-white text-[10px] font-black uppercase px-3 py-1 rounded-full tracking-widest">
                                                    Zonage de la ferme multidisciplinaire
                                                </span>
                                                <h3 className="text-2xl font-black text-white mt-3">
                                                    🌿 Plan de Zonage & Synergies Recommandé
                                                </h3>
                                                <p className="text-emerald-100/70 text-sm mt-1">
                                                    Pour optimiser votre parcelle de {area} ha, nous recommandons une distribution de polyculture-élevage intégrée :
                                                </p>
                                            </div>

                                            {/* Visual distribution bar */}
                                            <div className="w-full h-5 bg-emerald-950 rounded-full overflow-hidden flex border border-emerald-800/30">
                                                {zoningRes.recommendations.map((r, idx) => {
                                                    const colors = [
                                                        'bg-emerald-500', 'bg-amber-500', 'bg-sky-500', 'bg-teal-500', 'bg-lime-500'
                                                    ];
                                                    const pct = (r.areaHa / zoningRes.totalArea) * 100;
                                                    return (
                                                        <div 
                                                            key={idx} 
                                                            className={`${colors[idx % colors.length]} h-full`} 
                                                            style={{ width: `${pct}%` }} 
                                                            title={`${r.label} : ${r.areaHa} ha`}
                                                        />
                                                    );
                                                })}
                                            </div>

                                            {/* Legend */}
                                            <div className="flex flex-wrap gap-4 text-xs font-bold pt-1">
                                                {zoningRes.recommendations.map((r, idx) => {
                                                    const colors = [
                                                        'bg-emerald-500', 'bg-amber-500', 'bg-sky-500', 'bg-teal-500', 'bg-lime-500'
                                                    ];
                                                    return (
                                                        <div key={idx} className="flex items-center gap-2">
                                                            <div className={`w-3.5 h-3.5 rounded ${colors[idx % colors.length]}`} />
                                                            <span>{r.label} ({r.areaHa} ha)</span>
                                                        </div>
                                                    );
                                                })}
                                            </div>

                                            {/* Consolidated figures */}
                                            <div className="grid md:grid-cols-3 gap-4 pt-4 border-t border-white/10">
                                                <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                                                    <p className="text-xs text-emerald-300 font-bold uppercase tracking-wider">Investissement Global</p>
                                                    <p className="text-xl font-black mt-1">
                                                        {new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(zoningRes.consolidatedInvestmentFcfa)}
                                                    </p>
                                                    <p className="text-[10px] text-emerald-200/50 mt-1">Estimé pour l'ensemble des zones</p>
                                                </div>
                                                <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                                                    <p className="text-xs text-emerald-300 font-bold uppercase tracking-wider">Revenu Annuel Consolidé</p>
                                                    <p className="text-xl font-black mt-1 text-emerald-400">
                                                        {new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(zoningRes.consolidatedAnnualRevenueFcfa)}
                                                    </p>
                                                    <p className="text-[10px] text-emerald-200/50 mt-1">Synergies de rentabilité incluses</p>
                                                </div>
                                                <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                                                    <p className="text-xs text-emerald-300 font-bold uppercase tracking-wider">Profit Annuel Estimé</p>
                                                    <p className="text-xl font-black mt-1 text-teal-300">
                                                        {new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(zoningRes.consolidatedProfitFcfa)}
                                                    </p>
                                                    <p className="text-[10px] text-emerald-200/50 mt-1">Après déduction des intrants / MO</p>
                                                </div>
                                            </div>

                                            {/* Synergy Banner */}
                                            <div className="bg-emerald-800/40 border border-emerald-700/60 rounded-2xl p-4 text-xs text-emerald-200">
                                                💡 <strong>Synergie globale :</strong> {zoningRes.globalSynergyBonus}
                                            </div>

                                            {/* Details of each zone */}
                                            <div className="space-y-4 pt-4 border-t border-white/10">
                                                <h4 className="text-sm font-black text-emerald-300 uppercase tracking-widest">Détail des parcelles</h4>
                                                {zoningRes.recommendations.map((r, idx) => (
                                                    <div key={idx} className="bg-white/5 border border-white/10 rounded-2xl p-5 space-y-3">
                                                        <div className="flex items-center justify-between">
                                                            <div className="flex items-center gap-2">
                                                                <span className="text-xl">{r.icon}</span>
                                                                <div>
                                                                    <p className="font-bold text-white leading-tight">{r.label}</p>
                                                                    <p className="text-xs text-emerald-300/70">{r.areaHa} ha</p>
                                                                </div>
                                                            </div>
                                                            <div className="text-right">
                                                                <p className="text-xs text-emerald-400 font-bold">CA : {new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(r.estimatedAnnualRevenueFcfa)}/an</p>
                                                            </div>
                                                        </div>
                                                        <p className="text-xs text-slate-300 leading-relaxed">
                                                            {r.description}
                                                        </p>
                                                        <div className="bg-emerald-950/40 rounded-xl p-3 border border-emerald-900/30 text-[11px] text-teal-200">
                                                            🤝 <strong>Bénéfice synergique :</strong> {r.synergyBenefit}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* EXTRAS */}
                                    <div className="space-y-8">
                                        <RecommendedProviders
                                            cropName={allCrops.find(c => c.id === cropId)?.name || ''}
                                            userLocation={gps ? { lat: parseFloat(gps.split(',')[0]), lng: parseFloat(gps.split(',')[1]) } : undefined}
                                            organizations={organizations}
                                            loading={orgsLoading}
                                        />
                                    </div>

                                    <div className="text-center pt-8">
                                        <button
                                            onClick={() => { setStep('input'); setRes(null); setAuditError(null); }}
                                            className="text-slate-400 hover:text-slate-600 text-sm font-bold underline"
                                        >
                                            Faire une nouvelle simulation
                                        </button>
                                    </div>
                                </>
                            )}

                            {/* Cas impossible mais défensif : step audit, pas loading, pas erreur, mais res null */}
                            {!loading && !auditError && !res && (
                                <div className="premium-card p-12 text-center">
                                    <AlertCircle className="h-10 w-10 text-amber-500 mx-auto mb-4" />
                                    <h3 className="text-lg font-black text-slate-900 mb-2">Aucun résultat disponible</h3>
                                    <p className="text-slate-500 text-sm mb-4">Le calcul n'a pas produit de résultat. Veuillez relancer l'audit.</p>
                                    <button
                                        onClick={() => { setStep('diagnostic'); }}
                                        className="btn-primary"
                                    >
                                        ← Relancer l'Audit
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div >
    );
};


export default PremiumSimulator;
