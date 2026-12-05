import { WeatherData } from './weatherApi';
import { SoilData } from './agroServices';

export interface Alert {
    id: string;
    type: 'weather' | 'pest' | 'soil' | 'market';
    severity: 'info' | 'warning' | 'critical';
    title: string;
    message: string;
    actionable: boolean;
    action?: string;
    timestamp: string;
}

export const alertService = {
    /**
     * Génère des alertes basées sur les données météo
     */
    generateWeatherAlerts(weather: WeatherData, cropName?: string): Alert[] {
        const alerts: Alert[] = [];
        const now = new Date().toISOString();

        // Alerte température extrême
        if (weather.temperature > 35) {
            alerts.push({
                id: `weather-heat-${Date.now()}`,
                type: 'weather',
                severity: 'warning',
                title: 'Température Élevée',
                message: `Température actuelle : ${weather.temperature}°C. Risque de stress thermique pour ${cropName || 'vos cultures'}. Augmentez l'irrigation.`,
                actionable: true,
                action: 'Irriguer en fin de journée (après 17h)',
                timestamp: now
            });
        }

        if (weather.temperature < 15) {
            alerts.push({
                id: `weather-cold-${Date.now()}`,
                type: 'weather',
                severity: 'warning',
                title: 'Température Basse',
                message: `Température actuelle : ${weather.temperature}°C. Risque de ralentissement de croissance.`,
                actionable: false,
                timestamp: now
            });
        }

        // Alerte humidité
        if (weather.humidity > 85) {
            alerts.push({
                id: `weather-humidity-${Date.now()}`,
                type: 'weather',
                severity: 'warning',
                title: 'Humidité Élevée',
                message: `Humidité : ${weather.humidity}%. Risque accru de maladies fongiques (mildiou, oïdium).`,
                actionable: true,
                action: 'Appliquer un fongicide préventif bio (bouillie bordelaise)',
                timestamp: now
            });
        }

        // Alerte sécheresse
        if (weather.rainfall === 0 && weather.humidity < 40) {
            alerts.push({
                id: `weather-drought-${Date.now()}`,
                type: 'weather',
                severity: 'critical',
                title: 'Conditions Sèches',
                message: 'Aucune précipitation récente et faible humidité. Irrigation urgente recommandée.',
                actionable: true,
                action: 'Irriguer immédiatement (10-15L/m²)',
                timestamp: now
            });
        }

        // Alerte pluie excessive
        if (weather.rainfall > 50) {
            alerts.push({
                id: `weather-rain-${Date.now()}`,
                type: 'weather',
                severity: 'warning',
                title: 'Fortes Précipitations',
                message: `${weather.rainfall}mm de pluie. Risque de lessivage des nutriments et d'asphyxie racinaire.`,
                actionable: true,
                action: 'Vérifier le drainage, éviter l\'irrigation pendant 3-5 jours',
                timestamp: now
            });
        }

        return alerts;
    },

    /**
     * Génère des alertes basées sur le type de sol
     */
    generateSoilAlerts(soil: SoilData, cropName?: string): Alert[] {
        const alerts: Alert[] = [];
        const now = new Date().toISOString();

        // Alerte pH
        if (soil.ph < 5.5) {
            alerts.push({
                id: `soil-acidic-${Date.now()}`,
                type: 'soil',
                severity: 'warning',
                title: 'Sol Acide Détecté',
                message: `pH : ${soil.ph}. La plupart des cultures préfèrent un pH entre 6.0 et 7.0.`,
                actionable: true,
                action: 'Appliquer de la chaux agricole (200-300 kg/ha)',
                timestamp: now
            });
        }

        if (soil.ph > 7.5) {
            alerts.push({
                id: `soil-alkaline-${Date.now()}`,
                type: 'soil',
                severity: 'info',
                title: 'Sol Alcalin',
                message: `pH : ${soil.ph}. Certains nutriments (fer, zinc) peuvent être moins disponibles.`,
                actionable: true,
                action: 'Utiliser du compost acide ou du soufre agricole',
                timestamp: now
            });
        }

        // Alerte matière organique
        if (soil.organicMatter === 'faible') {
            alerts.push({
                id: `soil-organic-${Date.now()}`,
                type: 'soil',
                severity: 'info',
                title: 'Faible Matière Organique',
                message: 'Le sol manque de matière organique. Cela affecte la rétention d\'eau et la fertilité.',
                actionable: true,
                action: 'Incorporer 10-20 tonnes/ha de compost mûr',
                timestamp: now
            });
        }

        return alerts;
    },

    /**
     * Alertes ravageurs basées sur la culture et les conditions
     */
    generatePestAlerts(cropName: string, weather: WeatherData): Alert[] {
        const alerts: Alert[] = [];
        const now = new Date().toISOString();

        // Conditions favorables aux ravageurs
        const hotAndHumid = weather.temperature > 25 && weather.humidity > 70;

        if (hotAndHumid) {
            const pestsByCrop: Record<string, string[]> = {
                'Tomate': ['Aleurodes (mouches blanches)', 'Mildiou'],
                'Maïs': ['Chenilles légionnaires', 'Foreurs de tiges'],
                'Cacao': ['Mirides', 'Pourriture brune des cabosses'],
                'Riz': ['Pyriculariose', 'Cicadelles']
            };

            const pests = pestsByCrop[cropName] || ['Ravageurs généraux'];

            alerts.push({
                id: `pest-risk-${Date.now()}`,
                type: 'pest',
                severity: 'warning',
                title: 'Risque Ravageurs Élevé',
                message: `Conditions favorables (${weather.temperature}°C, ${weather.humidity}% humidité) pour : ${pests.join(', ')}`,
                actionable: true,
                action: 'Inspecter les plants quotidiennement, préparer un traitement préventif',
                timestamp: now
            });
        }

        return alerts;
    },

    /**
     * Combine toutes les alertes
     */
    getAllAlerts(
        weather?: WeatherData,
        soil?: SoilData,
        cropName?: string
    ): Alert[] {
        const alerts: Alert[] = [];

        if (weather) {
            alerts.push(...this.generateWeatherAlerts(weather, cropName));
            if (cropName) {
                alerts.push(...this.generatePestAlerts(cropName, weather));
            }
        }

        if (soil) {
            alerts.push(...this.generateSoilAlerts(soil, cropName));
        }

        // Trier par sévérité
        const severityOrder = { critical: 0, warning: 1, info: 2 };
        return alerts.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);
    }
};
