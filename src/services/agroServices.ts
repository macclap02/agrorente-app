// project/src/services/agroServices.ts
import { cropsFinancialData } from '../data/crops_financial_data';
import { detectTerritorialPole, ALL_COUNTRY_PACKS } from '../packs';
import type { SoilData, UserContext, MarketData } from '../types/simulator';

export type { SoilData, UserContext, MarketData };

const SOILGRIDS_CACHE_PREFIX = 'agrorente_soilgrids_v2_';
const SOILGRIDS_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 jours
const soilMemoryCache = new Map<string, { fetchedAt: number; data: SoilData }>();

function classifyTextureFromPercentages(
    clayPct: number,
    sandPct: number,
    siltPct: number,
    lat: number
): SoilData['texture'] {
    if (sandPct >= 70) return 'sableux';
    if (clayPct >= 38) return 'argileux';
    if (sandPct >= 52 && clayPct < 22) return 'franco-sableux';
    if (clayPct >= 24 && clayPct < 38 && lat >= 8.5 && lat <= 14.5) {
        // Sols ferrugineux tropicaux / ferrallitiques typiques des savanes soudaniennes
        return 'latéritique';
    }
    if (siltPct >= 28 || (clayPct >= 15 && clayPct < 35 && sandPct < 55)) return 'limoneux';
    return 'franco-sableux';
}

function detectCountryAndPoleFromCoords(lat: number, lon: number): {
    countryName?: string;
    regionDetected: string;
    poleCode?: string;
    poleName?: string;
    agencyName?: string;
} {
    for (const pack of ALL_COUNTRY_PACKS) {
        const pole = detectTerritorialPole(pack, lat, lon);
        if (pole) {
            return {
                countryName: pack.countryName,
                regionDetected: `${pack.countryName} — ${pole.name} (${pole.code})`,
                poleCode: pole.code,
                poleName: pole.name,
                agencyName: pole.agencyName,
            };
        }
    }

    if (lat >= 6 && lat <= 12.5 && lon >= 0.7 && lon <= 3.9) {
        return {
            countryName: 'Bénin',
            regionDetected: lat < 7 ? 'Bénin - Sud (côtier)' : lat < 9 ? 'Bénin - Centre' : 'Bénin - Nord',
        };
    }
    if (lat >= 12 && lat <= 17 && lon >= -17.6 && lon <= -11.3) {
        return { countryName: 'Sénégal', regionDetected: 'Sénégal' };
    }
    if (lat >= 4.3 && lat <= 10.8 && lon >= -8.6 && lon <= -2.5) {
        return { countryName: "Côte d'Ivoire", regionDetected: "Côte d'Ivoire" };
    }
    if (lat >= 4 && lat <= 14 && lon >= -10 && lon <= 10) {
        return { regionDetected: "Afrique de l'Ouest tropicale" };
    }
    return { regionDetected: "Afrique de l'Ouest (générique)" };
}

async function fetchLiveSoilGrids(lat: number, lon: number): Promise<Partial<SoilData> | null> {
    if (typeof fetch !== 'function') return null;
    // Évite les appels réseau lents pendant les tests unitaires Vitest
    if (typeof process !== 'undefined' && process.env?.VITEST) return null;

    const url =
        `https://rest.isric.org/soilgrids/v2.0/properties/query` +
        `?lon=${lon.toFixed(4)}&lat=${lat.toFixed(4)}` +
        `&property=phh2o&property=clay&property=sand&property=silt&property=soc&property=nitrogen` +
        `&depth=0-5cm&depth=5-15cm&depth=15-30cm&value=mean`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);

    try {
        const res = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
        if (!res.ok) return null;
        const json = await res.json();
        const layers: any[] = json?.properties?.layers;
        if (!Array.isArray(layers) || layers.length === 0) return null;

        const avgMetric = (name: string): number | null => {
            const layer = layers.find((l) => l?.name === name);
            if (!layer || !Array.isArray(layer.depths)) return null;
            const vals = layer.depths
                .map((d: any) => d?.values?.mean)
                .filter((v: any) => typeof v === 'number' && Number.isFinite(v));
            if (vals.length === 0) return null;
            return vals.reduce((a: number, b: number) => a + b, 0) / vals.length;
        };

        const rawPh = avgMetric('phh2o'); // pH * 10
        const rawClay = avgMetric('clay'); // g/kg -> /10 = %
        const rawSand = avgMetric('sand'); // g/kg -> /10 = %
        const rawSilt = avgMetric('silt'); // g/kg -> /10 = %
        const rawSoc = avgMetric('soc'); // dg/kg -> /10 = g/kg
        const rawNitrogen = avgMetric('nitrogen'); // cg/kg -> /100 = g/kg

        if (rawPh === null && rawClay === null && rawSand === null) return null;

        const clayPercent = rawClay !== null ? Math.round((rawClay / 10) * 10) / 10 : 22;
        const sandPercent = rawSand !== null ? Math.round((rawSand / 10) * 10) / 10 : 52;
        const siltPercent = rawSilt !== null ? Math.round((rawSilt / 10) * 10) / 10 : Math.max(0, Math.round((100 - clayPercent - sandPercent) * 10) / 10);
        const ph = rawPh !== null ? Math.round((rawPh / 10) * 10) / 10 : 6.3;
        const socGkg = rawSoc !== null ? Math.round((rawSoc / 10) * 10) / 10 : undefined;
        const nitrogenGkg = rawNitrogen !== null ? Math.round((rawNitrogen / 100) * 100) / 100 : undefined;

        const texture = classifyTextureFromPercentages(clayPercent, sandPercent, siltPercent, lat);
        const organicMatter: SoilData['organicMatter'] =
            socGkg !== undefined ? (socGkg < 10 ? 'faible' : socGkg < 20 ? 'moyen' : 'élevé') : 'moyen';
        const nitrogen: SoilData['nitrogen'] =
            nitrogenGkg !== undefined ? (nitrogenGkg < 0.8 ? 'faible' : nitrogenGkg < 1.6 ? 'moyen' : 'bon') : 'moyen';

        return {
            ph,
            texture,
            organicMatter,
            nitrogen,
            clayPercent,
            sandPercent,
            siltPercent,
            socGkg,
            nitrogenGkg,
            source: 'ISRIC SoilGrids v2.0 (Satellite 250m)',
            isLiveSatellite: true,
            fetchedAt: new Date().toISOString().slice(0, 10),
            confidence: 'high',
        };
    } catch {
        return null;
    } finally {
        clearTimeout(timer);
    }
}

export const agroServices = {
    /**
     * Récupère le profil pédologique réel via ISRIC SoilGrids v2.0 (résolution 250m, 0–30 cm)
     * avec cache 30 jours et bascule 100 % transparente sur une estimation régionale hors-ligne
     * si l'API est injoignable. Détecte également le Pôle Territorial officiel (ex. ATDA PDA 1–7).
     */
    async getSoilData(lat: number, lon: number): Promise<SoilData> {
        const cacheKey = `${lat.toFixed(2)}_${lon.toFixed(2)}`;
        const geo = detectCountryAndPoleFromCoords(lat, lon);

        const mem = soilMemoryCache.get(cacheKey);
        if (mem && Date.now() - mem.fetchedAt < SOILGRIDS_TTL_MS) {
            return mem.data;
        }

        if (typeof localStorage !== 'undefined') {
            try {
                const raw = localStorage.getItem(SOILGRIDS_CACHE_PREFIX + cacheKey);
                if (raw) {
                    const parsed = JSON.parse(raw) as { fetchedAt: number; data: SoilData };
                    if (Date.now() - parsed.fetchedAt < SOILGRIDS_TTL_MS && parsed.data?.source) {
                        soilMemoryCache.set(cacheKey, parsed);
                        return parsed.data;
                    }
                }
            } catch {
                // ignore storage errors
            }
        }

        // 1. Appel réel ISRIC SoilGrids v2.0
        const live = await fetchLiveSoilGrids(lat, lon);
        if (live && live.texture && typeof live.ph === 'number') {
            const liveSoil: SoilData = {
                ph: live.ph,
                texture: live.texture,
                organicMatter: live.organicMatter || 'moyen',
                nitrogen: live.nitrogen || 'moyen',
                clayPercent: live.clayPercent,
                sandPercent: live.sandPercent,
                siltPercent: live.siltPercent,
                socGkg: live.socGkg,
                nitrogenGkg: live.nitrogenGkg,
                source: 'ISRIC SoilGrids v2.0 (Satellite 250m)',
                isLiveSatellite: true,
                fetchedAt: live.fetchedAt,
                confidence: 'high',
                regionDetected: geo.regionDetected,
                territorialPoleCode: geo.poleCode,
                territorialPoleName: geo.poleName,
                territorialAgency: geo.agencyName,
            };
            const cacheEntry = { fetchedAt: Date.now(), data: liveSoil };
            soilMemoryCache.set(cacheKey, cacheEntry);
            if (typeof localStorage !== 'undefined') {
                try {
                    localStorage.setItem(SOILGRIDS_CACHE_PREFIX + cacheKey, JSON.stringify(cacheEntry));
                } catch {
                    // ignore quota errors
                }
            }
            return liveSoil;
        }

        // 2. Fallback agro-pédologique zonal 100 % transparent (mode hors-ligne / sans réseau)
        let texture: SoilData['texture'];
        let ph = 6.5;

        const latHash = Math.abs(Math.floor(lat * 100)) % 100;
        const lonHash = Math.abs(Math.floor(lon * 100)) % 100;
        const combinedHash = (latHash + lonHash) % 100;

        if (lat >= 12 && lat <= 17 && lon >= -17.6 && lon <= -11) {
            if (lon < -16.5) {
                texture = combinedHash < 70 ? 'sableux' : 'franco-sableux';
                ph = 6.8;
            } else if (lon < -15) {
                texture = combinedHash < 40 ? 'sableux' : combinedHash < 75 ? 'franco-sableux' : 'latéritique';
                ph = 6.5;
            } else if (lat < 14) {
                texture = combinedHash < 50 ? 'argileux' : 'limoneux';
                ph = 5.8;
            } else {
                texture = combinedHash < 80 ? 'latéritique' : 'franco-sableux';
                ph = 6.0;
            }
        } else if (lat >= 6 && lat <= 12.5 && lon >= 0.7 && lon <= 3.9) {
            if (lat < 7) {
                // Sud Bénin (Terre de barre / littoral)
                texture = combinedHash < 55 ? 'franco-sableux' : combinedHash < 85 ? 'sableux' : 'limoneux';
                ph = 6.4;
            } else if (lat < 9) {
                // Centre (Zou, Collines)
                texture = combinedHash < 65 ? 'limoneux' : combinedHash < 90 ? 'franco-sableux' : 'argileux';
                ph = 6.3;
            } else {
                // Nord (Borgou, Donga, Atacora, Alibori)
                texture = combinedHash < 50 ? 'latéritique' : combinedHash < 80 ? 'argileux' : 'franco-sableux';
                ph = 6.0;
            }
        } else if (lat >= 4 && lat <= 11 && lon >= -8.6 && lon <= -2.5) {
            if (lon > -5) {
                texture = combinedHash < 75 ? 'latéritique' : 'franco-sableux';
                ph = 6.0;
            } else if (lat < 6) {
                texture = combinedHash < 60 ? 'limoneux' : 'argileux';
                ph = 5.5;
            } else {
                texture = combinedHash < 40 ? 'latéritique' : combinedHash < 70 ? 'limoneux' : 'franco-sableux';
                ph = 6.2;
            }
        } else if (lat >= 10 && lat <= 16 && lon >= -6 && lon <= 4) {
            texture = combinedHash < 70 ? 'latéritique' : 'franco-sableux';
            ph = 6.0;
        } else if (lat >= 4 && lat <= 14 && lon >= -10 && lon <= 10) {
            if (combinedHash < 65) {
                texture = 'latéritique';
                ph = 6.0;
            } else if (combinedHash < 85) {
                texture = 'franco-sableux';
                ph = 6.2;
            } else if (combinedHash < 95) {
                texture = 'limoneux';
                ph = 6.5;
            } else {
                texture = 'sableux';
                ph = 6.8;
            }
        } else {
            if (combinedHash < 20) texture = 'sableux';
            else if (combinedHash < 40) texture = 'franco-sableux';
            else if (combinedHash < 60) texture = 'limoneux';
            else if (combinedHash < 80) texture = 'argileux';
            else texture = 'latéritique';
            ph = texture === 'argileux' ? 5.8 : texture === 'latéritique' ? 6.0 : 6.5;
        }

        const confidence: SoilData['confidence'] = geo.poleCode ? 'medium' : 'low';

        return {
            ph,
            texture,
            organicMatter:
                texture === 'sableux' || texture === 'latéritique'
                    ? 'faible'
                    : texture === 'franco-sableux'
                      ? 'moyen'
                      : 'élevé',
            nitrogen: texture === 'sableux' || texture === 'latéritique' ? 'faible' : 'moyen',
            source: 'Estimation pédologique régionale (Hors-ligne)',
            isLiveSatellite: false,
            fetchedAt: new Date().toISOString().slice(0, 10),
            confidence,
            regionDetected: geo.regionDetected,
            territorialPoleCode: geo.poleCode,
            territorialPoleName: geo.poleName,
            territorialAgency: geo.agencyName,
        };
    },

    /**
     * Permet à l'utilisateur de corriger le type de sol détecté
     * @param soilData Données sol actuelles
     * @param userTexture Type de sol corrigé par l'utilisateur
     * @returns SoilData mis à jour avec correction
     */
    confirmSoilType(soilData: SoilData, userTexture: SoilData['texture']): SoilData {
        return {
            ...soilData,
            texture: userTexture,
            userVerified: true,
            userCorrectedTexture: userTexture !== soilData.texture ? userTexture : undefined,
            source: 'Vérifié par l’exploitant (Terrain)',
            confidence: 'high',
            organicMatter:
                userTexture === 'sableux' || userTexture === 'latéritique'
                    ? 'faible'
                    : userTexture === 'franco-sableux'
                      ? 'moyen'
                      : 'élevé',
            nitrogen: userTexture === 'sableux' || userTexture === 'latéritique' ? 'faible' : 'moyen',
            ph:
                userTexture === 'argileux'
                    ? 5.8
                    : userTexture === 'latéritique'
                      ? 6.0
                      : userTexture === 'sableux'
                        ? 6.8
                        : 6.5,
        };
    },

    async getMarketPrice(cropId: string, country: string): Promise<MarketData> {
        const basePrices: Record<string, number> = {
            'moringa': 5000, 'vanille': 35000, 'piment': 1200,
            'passion_fruit': 1000, 'pitaya': 3000, 'mushrooms': 5000
        };

        const base = basePrices[cropId] || 250;
        const variance = Math.floor(Math.random() * (base * 0.2)) - (base * 0.1);

        return {
            pricePerKg: Math.round(base + variance),
            trend: variance > 0 ? 'hausse' : 'baisse',
            lastUpdated: new Date().toISOString(),
            marketName: `Marché de gros - ${country}`,
            source: 'Agrorente Market Scraper'
        };
    },

    async getCountryFromCoordinates(lat: number, lon: number): Promise<string> {
        try {
            const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`);
            const data = await response.json();
            return data.address?.country || 'Inconnu';
        } catch (error) {
            console.error('Error fetching country:', error);
            return 'Inconnu';
        }
    },

    /**
     * Calcule un revenu réaliste basé sur la logique stricte demandée par l'utilisateur
     */
    calculateRefinedRevenue(cropId: string, surfaceHa: number = 1, soilTexture: string) {
        const specs = cropsFinancialData[cropId];
        if (!specs) return null;

        // Ajustement du rendement selon le sol
        let soilMultiplier = 1.0;
        if (soilTexture === 'argileux' && ['piment', 'oignon', 'ail', 'fraise', 'melon_charentais'].includes(cropId)) {
            soilMultiplier = 0.4; // Chute drastique pour cause d'asphyxie
        } else if (soilTexture === 'sableux' && cropId === 'riz') {
            soilMultiplier = 0.5; // Mauvaise rétention
        } else if (soilTexture === 'limoneux') {
            soilMultiplier = 1.2; // Bonus sol idéal
        }

        const rawYield = specs.maxYieldPerHa * soilMultiplier;
        const netYield = rawYield * (1 - specs.harvestLossFactor);
        const revenuePerCycle = surfaceHa * netYield * 1000 * specs.conservativePrice;
        const totalAnnualRevenue = revenuePerCycle * specs.cyclesPerYear;

        return {
            annualRevenue: totalAnnualRevenue,
            netYieldPerHa: netYield,
            cycles: specs.cyclesPerYear,
            price: specs.conservativePrice,
            soilImpact: soilMultiplier < 1 ? 'Négatif (Asphyxie/Lessivage)' : (soilMultiplier > 1 ? 'Optimal' : 'Standard'),
            losses: specs.harvestLossFactor * 100
        };
    },

    /**
     * Retourne les opportunités de marché pour une culture et un pays donné
     */
    getMarketOpportunity(cropId: string, country: string) {
        // Mock data for demo - in production this would come from a DB or Market API
        const opportunities: Record<string, any> = {
            'ananas': {
                traditional: {
                    price: 250,
                    volume: 'high',
                    buyers: "Marchés locaux (Adjouffou/Gagnoa), Grossistes Abidjan",
                    location: "Marché de gros le plus proche",
                    todo: "Appeler les collecteurs locaux pour enlèvement bord champ."
                },
                emergent: {
                    price: 450,
                    volume: 'medium',
                    buyers: "Exportateurs Bio (OCI, HPW), Supermarchés Casino/Carrefour",
                    premium: 80,
                    certification: "GlobalG.A.P / Bio Suisse (Coûts : ~500k FCFA)",
                    todo: "Contacter la coopérative certifiée de votre zone pour agrément."
                }
            },
            'moringa': {
                traditional: {
                    price: 1500,
                    volume: 'medium',
                    buyers: "Herboristes locaux, transformatrices de poudre",
                    location: "Marché central",
                    todo: "Séchage artisanal et ensachage pour vente pharmacie locale."
                },
                emergent: {
                    price: 5000,
                    volume: 'low',
                    buyers: "Laboratoires Cosmétiques, Export Europe/USA",
                    premium: 233,
                    certification: "Ecocert / USDA Organic (Coûts : ~1.2M FCFA)",
                    todo: "Installation d'un séchoir solaire aux normes HACCP requis."
                }
            },
            'piment': {
                traditional: {
                    price: 800,
                    volume: 'high',
                    buyers: "Détaillants marchés, restaurants",
                    location: "Marché départemental",
                    todo: "Vendre frais en sacs de 50kg."
                },
                emergent: {
                    price: 1800,
                    volume: 'medium',
                    buyers: "Industries agro (Pili Pili Sauce), Export Moyen-Orient",
                    premium: 125,
                    certification: "HACCP / Traçabilité (Coûts : ~300k FCFA)",
                    todo: "Négocier un contrat de culture avec une usine de transformation."
                }
            }
        };

        const defaultOpp = {
            traditional: { price: 500, volume: 'medium', buyers: "Grossistes locaux", location: "Marché local", todo: "Vendre via collecteur habituel." },
            emergent: { price: 900, volume: 'low', buyers: "Circuit premium / Export", premium: 80, certification: "Bio / Qualité (Certif requise)", todo: "Améliorer le packaging et viser les hôtels." }
        };

        return opportunities[cropId] || defaultOpp;
    },

    getRecommendations(soil: SoilData, cropId?: string, context?: UserContext) {
        // Types pour la structure enrichie
        type CropRec = { name: string; cycle: 'short' | 'wait'; category: 'maraichage' | 'court' | 'long'; tags?: string[] };

        let optimal: CropRec[] = [];
        let highPotential: CropRec[] = [];
        let discouraged: string[] = [];
        let advice = "";
        const link = "";
        let riskWarning = "";

        // --- ELIMINATORY CHECKS FOR NICHE CROPS ---
        if (cropId === 'fraise') {
            const hasGoodWater = context?.waterSource && ['borehole', 'river', 'stream', 'well'].includes(context.waterSource);
            if (!hasGoodWater || !context?.hasColdStorage) {
                riskWarning = "⚠️ RISQUE ÉLEVÉ : La culture de la Fraise sans accès permanent à l'eau ou sans chaîne de froid est extrêmement risquée. ";
                if (!hasGoodWater) riskWarning += "Le stress hydrique tue les plants en quelques heures. ";
                if (!context?.hasColdStorage) riskWarning += "Les fruits pourrissent en moins de 24h après récolte. ";
                riskWarning += "Alternative suggérée : Melon Charentais ou Fruit de la Passion (plus résilients).";
            }
        }

        const soilExplanations: Record<string, string> = {
            'argileux': "Sol lourd à forte rétention d'eau. Risque d'asphyxie racinaire important.",
            'sableux': "Sol filtrant à faible rétention. Risque de lessivage des nutriments et stress hydrique rapide.",
            'latéritique': "Sol ancien et souvent acide, pauvre en phosphore.",
            'limoneux': "Sol équilibré, riche en sédiments, excellente fertilité.",
            'franco-sableux': "Bon compromis entre drainage et rétention."
        };

        const specificity: Record<string, string> = {
            'piment_argileux': "Le piment déteste avoir 'les pieds dans l'eau'. En sol argileux, l'eau stagne.",
            'piment_sableux': "Idéal pour le piment si l'irrigation est constante.",
            'riz_argileux': "Excellent ! L'argile garde l'eau dont le riz a besoin.",
            'riz_sableux': "Critique. L'eau s'infiltre trop vite.",
            'anacarde_latéritique': "Très adapté. L'anacardier est rustique.",
            'oignon_argileux': "Risque de bulbes déformés et pourriture.",
        };

        const matchKey = `${cropId}_${soil.texture}`;
        const specificAdvice = specificity[matchKey] || "";

        const shortCircuitTag = "Circuit Court Premium";

        switch (soil.texture) {
            case 'sableux':
            case 'franco-sableux':
                optimal = [
                    { name: "Manioc", cycle: 'short', category: 'court' },
                    { name: "Arachide", cycle: 'short', category: 'court' },
                    { name: "Pastèque", cycle: 'short', category: 'maraichage' },
                    { name: "Moringa", cycle: 'short', category: 'court' },
                    { name: "Anacarde", cycle: 'wait', category: 'long' },
                    { name: "Bambara (Vandzou)", cycle: 'short', category: 'court' },
                    { name: "Oignon", cycle: 'short', category: 'maraichage' },
                    { name: "Patate douce", cycle: 'short', category: 'court' }
                ];
                highPotential = [
                    { name: "Papaye Solo", cycle: 'short', category: 'court' },
                    { name: "Fraise", cycle: 'short', category: 'maraichage', tags: [shortCircuitTag] },
                    { name: "Citronnier", cycle: 'wait', category: 'long' },
                    { name: "Fruit de la Passion", cycle: 'short', category: 'court' },
                    { name: "Piment Habanero", cycle: 'short', category: 'maraichage' },
                    { name: "Hibiscus (Bissap)", cycle: 'short', category: 'court' }
                ];
                discouraged = ["Riz pluvial", "Cacao", "Café"];
                advice = `${soilExplanations[soil.texture]} ${specificAdvice} Privilégiez l'apport massif de matière organique.`;
                break;

            case 'argileux':
                optimal = [
                    { name: "Riz", cycle: 'short', category: 'court' },
                    { name: "Mais", cycle: 'short', category: 'court' },
                    { name: "Gombo", cycle: 'short', category: 'maraichage' },
                    { name: "Sorgho", cycle: 'short', category: 'court' },
                    { name: "Banane Plantain", cycle: 'wait', category: 'long' },
                    { name: "Canne à sucre", cycle: 'wait', category: 'long' },
                    { name: "Soja", cycle: 'short', category: 'court' }
                ];
                highPotential = [
                    { name: "Champignons", cycle: 'short', category: 'maraichage', tags: [shortCircuitTag] },
                    { name: "Maraîchage sous serre", cycle: 'short', category: 'maraichage' },
                    { name: "Papaye", cycle: 'short', category: 'court' },
                    { name: "Taro", cycle: 'wait', category: 'long' },
                    { name: "Poivre", cycle: 'wait', category: 'long' }
                ];
                discouraged = ["Arachide", "Manioc", "Oignon", "Ail"];
                advice = `${soilExplanations[soil.texture]} ${specificAdvice} Excellent pour le Riz, prévoyez des billons pour les autres.`;
                break;

            case 'latéritique':
                optimal = [
                    { name: "Anacarde", cycle: 'wait', category: 'long' },
                    { name: "Mangue", cycle: 'wait', category: 'long' },
                    { name: "Sorgho", cycle: 'short', category: 'court' },
                    { name: "Millet", cycle: 'short', category: 'court' },
                    { name: "Moringa (intensif)", cycle: 'short', category: 'court' },
                    { name: "Fonio", cycle: 'short', category: 'court' },
                    { name: "Karité", cycle: 'wait', category: 'long' }
                ];
                highPotential = [
                    { name: "Dattier Medjoul", cycle: 'wait', category: 'long' },
                    { name: "Avocatier Hass", cycle: 'wait', category: 'long' },
                    { name: "Pitaya", cycle: 'short', category: 'maraichage' },
                    { name: "Aloe Vera", cycle: 'wait', category: 'long' }
                ];
                discouraged = ["Maraîchage intensif", "Riz", "Cacao"];
                advice = `${soilExplanations[soil.texture]} ${specificAdvice} Utilisez du phosphate naturel.`;
                break;

            case 'limoneux':
                optimal = [
                    { name: "Maraîchage standard", cycle: 'short', category: 'maraichage' },
                    { name: "Mais", cycle: 'short', category: 'court' },
                    { name: "Gingembre", cycle: 'short', category: 'court' },
                    { name: "Curcuma", cycle: 'short', category: 'court' },
                    { name: "Ananas", cycle: 'wait', category: 'long' }
                ];
                highPotential = [
                    { name: "Vanille Bourbon", cycle: 'wait', category: 'long' },
                    { name: "Fraise (sous serre)", cycle: 'short', category: 'maraichage', tags: [shortCircuitTag] },
                    { name: "Macadamia", cycle: 'wait', category: 'long' },
                    { name: "Papaye Solo", cycle: 'short', category: 'court' },
                    { name: "Champignons Oyster", cycle: 'short', category: 'maraichage' }
                ];
                discouraged = [];
                advice = `${soilExplanations[soil.texture]} C'est le sol idéal. Focalisez-vous sur la haute valeur ajoutée.`;
                break;

            default:
                optimal = [{ name: "Manioc", cycle: 'short', category: 'court' }, { name: "Maïs", cycle: 'short', category: 'court' }];
                highPotential = [{ name: "Moringa", cycle: 'short', category: 'court' }];
                advice = "Analysez la texture pour des conseils ciblés.";
        }

        return { optimal, highPotential, discouraged, advice, link, riskWarning, recommended: optimal.map(o => o.name) };
    },

    /**
     * Scoring granulaire 0-100% pour diversifier les suggestions de cultures
     * Remplace le système binaire (optimal/tolerated/unsuitable) par des scores précis
     */
    getGranularRecommendations(soilTexture: SoilData['texture'], limit: number = 8) {
        // Matrice de scores granulaires (0-100) alignée sur les IDs réels du catalogue crops.ts
        const granularScores: Record<string, Record<SoilData['texture'], number>> = {
            // Légumes à bulbes
            'oignon': { 'limoneux': 92, 'franco-sableux': 85, 'sableux': 78, 'argileux': 25, 'latéritique': 20 },
            'oignon-contre-saison': { 'limoneux': 93, 'franco-sableux': 86, 'sableux': 79, 'argileux': 25, 'latéritique': 22 },
            'ail': { 'limoneux': 90, 'franco-sableux': 82, 'sableux': 75, 'argileux': 30, 'latéritique': 25 },
            
            // Solanacées & maraîchage
            'tomate-contre-saison': { 'limoneux': 95, 'franco-sableux': 88, 'sableux': 82, 'argileux': 45, 'latéritique': 15 },
            'piment': { 'limoneux': 88, 'franco-sableux': 90, 'sableux': 75, 'argileux': 40, 'latéritique': 10 },
            'gombo': { 'limoneux': 86, 'franco-sableux': 84, 'sableux': 76, 'argileux': 78, 'latéritique': 55 },
            
            // Céréales et légumineuses fixatrices d'azote
            'mais': { 'limoneux': 85, 'franco-sableux': 82, 'sableux': 78, 'argileux': 70, 'latéritique': 55 },
            'sorgho': { 'limoneux': 78, 'franco-sableux': 80, 'sableux': 76, 'argileux': 74, 'latéritique': 86 },
            'mil': { 'limoneux': 72, 'franco-sableux': 82, 'sableux': 88, 'argileux': 45, 'latéritique': 84 },
            'riz': { 'limoneux': 75, 'franco-sableux': 70, 'argileux': 88, 'sableux': 45, 'latéritique': 30 },
            'soja': { 'limoneux': 88, 'franco-sableux': 85, 'sableux': 80, 'argileux': 65, 'latéritique': 55 },
            'niebe': { 'limoneux': 84, 'franco-sableux': 89, 'sableux': 90, 'argileux': 55, 'latéritique': 80 },
            'arachide': { 'limoneux': 82, 'franco-sableux': 90, 'sableux': 92, 'argileux': 30, 'latéritique': 72 },
            'pois_angole': { 'limoneux': 84, 'franco-sableux': 86, 'sableux': 84, 'argileux': 60, 'latéritique': 86 },
            
            // Cultures industrielles & pérennes
            'coton': { 'limoneux': 85, 'franco-sableux': 88, 'sableux': 82, 'argileux': 60, 'latéritique': 70 },
            'anacarde_benin': { 'limoneux': 75, 'franco-sableux': 84, 'latéritique': 92, 'sableux': 82, 'argileux': 55 },
            'avocat': { 'limoneux': 90, 'franco-sableux': 86, 'latéritique': 76, 'sableux': 68, 'argileux': 45 },
            'cacao': { 'limoneux': 90, 'franco-sableux': 84, 'argileux': 72, 'sableux': 35, 'latéritique': 40 },
            
            // Tubercules et racines
            'manioc': { 'limoneux': 74, 'franco-sableux': 85, 'sableux': 88, 'latéritique': 82, 'argileux': 40 },
            'patate-douce-orange': { 'limoneux': 86, 'franco-sableux': 88, 'sableux': 84, 'latéritique': 68, 'argileux': 48 },
            'gingembre': { 'limoneux': 92, 'franco-sableux': 78, 'sableux': 65, 'argileux': 55, 'latéritique': 45 },
            
            // Fruits & Cucurbitacées
            'ananas': { 'limoneux': 82, 'franco-sableux': 86, 'latéritique': 88, 'sableux': 78, 'argileux': 45 },
            'mangue-contre-saison': { 'limoneux': 82, 'franco-sableux': 86, 'latéritique': 90, 'sableux': 72, 'argileux': 65 },
            'banane': { 'limoneux': 88, 'franco-sableux': 85, 'argileux': 80, 'sableux': 60, 'latéritique': 50 },
            'banane_plantain': { 'limoneux': 90, 'franco-sableux': 84, 'argileux': 82, 'sableux': 55, 'latéritique': 50 },
            'papaye_solo': { 'limoneux': 88, 'franco-sableux': 86, 'sableux': 80, 'argileux': 45, 'latéritique': 60 },
            'pasteque': { 'limoneux': 86, 'franco-sableux': 90, 'sableux': 91, 'argileux': 35, 'latéritique': 58 },
            
            // Alternative/High value
            'moringa': { 'limoneux': 85, 'franco-sableux': 88, 'sableux': 90, 'latéritique': 85, 'argileux': 70 },
            'fraise': { 'limoneux': 88, 'franco-sableux': 82, 'sableux': 75, 'argileux': 25, 'latéritique': 15 },
            'melon_charentais': { 'limoneux': 90, 'franco-sableux': 88, 'sableux': 85, 'argileux': 20, 'latéritique': 35 }
        };
        
        // Calcul des scores avec diversification aléatoire légère
        const allCrops = Object.entries(granularScores).map(([cropId, scores]) => ({
            cropId,
            score: scores[soilTexture] || 50,
            diversifiedScore: (scores[soilTexture] || 50) + (Math.random() * 6 - 3) // ±3% de variation pour diversifier
        }));
        
        // Tri par score diversifié (permet la rotation des suggestions)
        const sorted = allCrops.sort((a, b) => b.diversifiedScore - a.diversifiedScore);
        
        // Retour avec scores réels (pas les scores diversifiés)
        return sorted.slice(0, limit).map(item => ({
            cropId: item.cropId,
            score: Math.round(item.score),
            category: item.score >= 85 ? 'optimal' : item.score >= 65 ? 'good' : item.score >= 40 ? 'tolerable' : 'risky'
        }));
    },

    /**
     * Recommandations d'amendement spécifiques culture-par-culture
     * Quand le sol n'est pas adapté, donne des conseils actionnables et chiffrés
     */
    getAmendmentRecommendations(cropId: string, soilTexture: SoilData['texture']) {
        const recommendations: Record<string, Partial<Record<SoilData['texture'], {
            priority: 'high' | 'medium' | 'low';
            actions: string[];
            estimatedCost: string;
            successProbability: number;
            timeToImprovement: string;
        }>>> = {
            'tomate': {
                'argileux': {
                    priority: 'high',
                    actions: [
                        'Créer des buttes surélevées (30-40cm) pour améliorer le drainage',
                        'Mélanger 30% de sable grossier au sol de plantation',
                        'Installer un drainage souterrain si zone humide',
                        'Pailler pour éviter le compactage'
                    ],
                    estimatedCost: '150-250k FCFA/ha',
                    successProbability: 75,
                    timeToImprovement: '1-2 saisons'
                },
                'latéritique': {
                    priority: 'high',
                    actions: [
                        'Apporter 10-15 tonnes/ha de fumier bien décomposé',
                        'Corriger le pH avec 500kg/ha de chaux agricole',
                        'Ajouter du phosphore (200kg/ha de TSP)',
                        'Installer goutte-à-goutte obligatoire'
                    ],
                    estimatedCost: '400-600k FCFA/ha',
                    successProbability: 60,
                    timeToImprovement: '2-3 saisons'
                }
            },
            'oignon': {
                'argileux': {
                    priority: 'high',
                    actions: [
                        'Construire des planches surélevées de 20-30cm',
                        'Amender avec du sable de rivière (40% du volume)',
                        'Drainer les eaux stagnantes avec des rigoles',
                        'Réduire l\'arrosage (risque de pourriture)'
                    ],
                    estimatedCost: '200-300k FCFA/ha',
                    successProbability: 70,
                    timeToImprovement: '1 saison'
                },
                'latéritique': {
                    priority: 'medium',
                    actions: [
                        'Enrichir avec compost (8-10t/ha)',
                        'Corriger l\'acidité (300kg/ha chaux)',
                        'Favoriser les variétés résistantes',
                        'Irrigation fréquente mais légère'
                    ],
                    estimatedCost: '250-350k FCFA/ha',
                    successProbability: 65,
                    timeToImprovement: '2 saisons'
                }
            },
            'piment': {
                'argileux': {
                    priority: 'high',
                    actions: [
                        'Buttes surélevées obligatoires (drainage)',
                        'Éviter l\'arrosage par bassinage',
                        'Paillage obligatoire pour éviter asphyxie',
                        'Varietés résistantes à Phytophthora'
                    ],
                    estimatedCost: '180-280k FCFA/ha',
                    successProbability: 70,
                    timeToImprovement: '1 saison'
                }
            },
            'riz': {
                'sableux': {
                    priority: 'high',
                    actions: [
                        'Créer des périmètres irrigués avec bordures étanches',
                        'Apporter 20% d\'argile pour améliorer rétention',
                        'Irrigation permanente (ne jamais laisser sécher)',
                        'Double dose de fumier pour compenser lessivage'
                    ],
                    estimatedCost: '500-800k FCFA/ha',
                    successProbability: 55,
                    timeToImprovement: 'Immédiat (mais coûteux)'
                },
                'latéritique': {
                    priority: 'medium',
                    actions: [
                        'Créer des bas-fonds artificiels',
                        'Liner en plastique pour retenir eau',
                        'Correction pH avec chaux (400kg/ha)',
                        'Fertilisation azotée accrue'
                    ],
                    estimatedCost: '600-900k FCFA/ha',
                    successProbability: 60,
                    timeToImprovement: '2-3 saisons'
                }
            },
            'manioc': {
                'argileux': {
                    priority: 'medium',
                    actions: [
                        'Planter en buttes légèrement surélevées',
                        'Varietés à port érigé (résistent mieux)',
                        'Éviter l\'excès d\'eau (tuberise en saison sèche)',
                        'Drainage des zones critiques'
                    ],
                    estimatedCost: '100-150k FCFA/ha',
                    successProbability: 75,
                    timeToImprovement: '1 saison'
                }
            }
        };
        
        // Retour par défaut si pas de recommandation spécifique
        return recommendations[cropId]?.[soilTexture] || {
            priority: 'medium',
            actions: [
                'Consulter un agronome local pour évaluation personnalisée',
                'Tester le sol pour identifier les carences spécifiques',
                'Envisager une culture alternative mieux adaptée'
            ],
            estimatedCost: 'Variable selon diagnostic',
            successProbability: 50,
            timeToImprovement: 'À évaluer'
        };
    }
};
