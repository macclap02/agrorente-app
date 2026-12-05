import { getTaxRegime } from '../data/taxRegimes';

export interface AssetDepreciation {
    category: 'equipment' | 'buildings' | 'irrigation' | 'vehicles' | 'greenhouses';
    purchaseValue: number;
    country: string;
    purchaseDate?: Date;
}

export interface DepreciationSchedule {
    year: number;
    linearAmount: number;
    degressiveAmount: number;
    cumulative: number;
    netBookValue: number;
    taxSaving: number; // Économie d'impôt
}

export class DepreciationService {

    /**
     * Calcule le tableau d'amortissement complet selon la méthode dégressive UEMOA
     */
    static calculateDepreciationSchedule(
        asset: AssetDepreciation,
        years: number = 5
    ): DepreciationSchedule[] {
        const regime = getTaxRegime(asset.country);
        const assetConfig = regime.depreciation[asset.category];

        const schedule: DepreciationSchedule[] = [];
        let remainingValue = asset.purchaseValue;
        let cumulative = 0;

        // Taux linéaire de base
        const linearRate = 1 / assetConfig.years;
        // Taux dégressif avec coefficient UEMOA
        let degressiveRate = linearRate * (('coefficient' in assetConfig && typeof assetConfig.coefficient === 'number') ? assetConfig.coefficient : 1);

        for (let year = 1; year <= years; year++) {
            // Année 1 : Bonus de 50% (amortissement accéléré)
            const isFirstYear = year === 1;
            const bonusMultiplier = isFirstYear ? 1.5 : 1;

            // Calcul dégressif
            const degressiveAmount = remainingValue * degressiveRate * bonusMultiplier;

            // Calcul linéaire pour comparaison (basé sur valeur d'origine)
            const linearAmount = (asset.purchaseValue * linearRate) * bonusMultiplier;

            // On prend le MAX pour optimiser fiscalement (méthode fiscale UEMOA)
            const actualAmount = Math.max(degressiveAmount, linearAmount);

            // Si l'amortissement dégressif devient inférieur au linéaire, on bascule
            if (degressiveAmount < linearAmount && degressiveRate > linearRate) {
                degressiveRate = linearRate; // Basculement linéaire
            }

            // S'assurer qu'on n'amortit pas plus que la valeur
            const finalAmount = Math.min(actualAmount, remainingValue);

            cumulative += finalAmount;
            remainingValue -= finalAmount;

            // Économie d'impôt (taux IS agricole du pays)
            const taxSaving = finalAmount * (regime.corporateTax.agricultural / 100);

            schedule.push({
                year,
                linearAmount: Math.round(linearAmount),
                degressiveAmount: Math.round(degressiveAmount),
                cumulative: Math.round(cumulative),
                netBookValue: Math.round(remainingValue),
                taxSaving: Math.round(taxSaving)
            });

            // Stop si complètement amorti
            if (remainingValue <= 0) break;
        }

        return schedule;
    }

    /**
     * Calcule l'amortissement total pour un projet complet
     */
    static calculateTotalDepreciation(projectAssets: AssetDepreciation[]): {
        totalDepreciation: number;
        scheduleByAsset: Record<string, DepreciationSchedule[]>;
        totalTaxSaving: number;
    } {
        let totalDepreciation = 0;
        let totalTaxSaving = 0;
        const scheduleByAsset: Record<string, DepreciationSchedule[]> = {};

        projectAssets.forEach((asset, index) => {
            const schedule = this.calculateDepreciationSchedule(asset);
            scheduleByAsset[`asset_${index}`] = schedule;

            const assetTotalDepreciation = schedule[0]?.cumulative || 0; // Année 1
            const assetTaxSaving = schedule.reduce((sum, year) => sum + year.taxSaving, 0);

            totalDepreciation += assetTotalDepreciation;
            totalTaxSaving += assetTaxSaving;
        });

        return {
            totalDepreciation: Math.round(totalDepreciation),
            scheduleByAsset,
            totalTaxSaving: Math.round(totalTaxSaving)
        };
    }

    /**
     * Détermine la catégorie d'un actif à partir de son libellé
     */
    static categorizeAsset(description: string): AssetDepreciation['category'] {
        const descriptionLower = description.toLowerCase();

        if (descriptionLower.includes('tracteur') ||
            descriptionLower.includes('motoculteur') ||
            descriptionLower.includes('pulvérisateur')) {
            return 'equipment';
        }
        if (descriptionLower.includes('hangar') ||
            descriptionLower.includes('silos') ||
            descriptionLower.includes('bâtiment')) {
            return 'buildings';
        }
        if (descriptionLower.includes('forage') ||
            descriptionLower.includes('irrigation') ||
            descriptionLower.includes('puits')) {
            return 'irrigation';
        }
        if (descriptionLower.includes('tricycle') ||
            descriptionLower.includes('camion')) {
            return 'vehicles';
        }
        if (descriptionLower.includes('serre') ||
            descriptionLower.includes('ombrière')) {
            return 'greenhouses';
        }

        return 'equipment'; // Défaut
    }
}