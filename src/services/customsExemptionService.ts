/**
 * Service d'Évaluation des Exonérations Fiscales et Douanières (CEDEAO / UEMOA / CEMAC)
 * Permet de chiffrer l'économie d'impôts (Droits de Douane + TVA) sur le matériel agricole importé
 * (Tracteurs Hürlimann, Iseki, Outils Galucho, Chambres Froides Ardmac / Purever).
 */

export interface CountryTaxBenefit {
    country: string;
    isFullyExempt: boolean;
    customsDutyRatePercent: number; // Taux normal sans exonération
    vatRatePercent: number; // TVA normale
    totalExemptionRatePercent: number; // Économie totale réalisée
    legalReference: string;
    description: string;
    highlight: string;
}

export const COUNTRY_TAX_BENEFITS: Record<string, CountryTaxBenefit> = {
    'bénin': {
        country: 'Bénin',
        isFullyExempt: true,
        customsDutyRatePercent: 10,
        vatRatePercent: 18,
        totalExemptionRatePercent: 28,
        legalReference: 'Loi de Finances & Code des Douanes (Art. Exonération Machinisme Agricole)',
        description: 'Exonération totale des droits et taxes de douane et de la TVA sur tous les équipements agricoles, d\'irrigation et de conservation.',
        highlight: '0% Douane & 0% TVA (Économie de 28% sur l\'importation)'
    },
    'benin': {
        country: 'Bénin',
        isFullyExempt: true,
        customsDutyRatePercent: 10,
        vatRatePercent: 18,
        totalExemptionRatePercent: 28,
        legalReference: 'Loi de Finances & Code des Douanes (Art. Exonération Machinisme Agricole)',
        description: 'Exonération totale des droits et taxes de douane et de la TVA sur tous les équipements agricoles, d\'irrigation et de conservation.',
        highlight: '0% Douane & 0% TVA (Économie de 28% sur l\'importation)'
    },
    'togo': {
        country: 'Togo',
        isFullyExempt: true,
        customsDutyRatePercent: 10,
        vatRatePercent: 18,
        totalExemptionRatePercent: 28,
        legalReference: 'Code Général des Impôts & Politique Nationale de Mécanisation',
        description: 'Franchise douanière totale et exonération de TVA pour les engins agricoles neufs, charrues et chambres froides solaires.',
        highlight: 'Exonération intégrale Douane + TVA'
    },
    'côte d\'ivoire': {
        country: 'Côte d\'Ivoire',
        isFullyExempt: true,
        customsDutyRatePercent: 10,
        vatRatePercent: 18,
        totalExemptionRatePercent: 25,
        legalReference: 'Code des Investissements Agricoles (Régime Déclaration B)',
        description: 'Suspension de la TVA et droits de douane nuls sur les tracteurs et équipements de transformation primaire.',
        highlight: 'Avantage fiscal Code Agricole (Économie estimée ~25%)'
    },
    'cote d\'ivoire': {
        country: 'Côte d\'Ivoire',
        isFullyExempt: true,
        customsDutyRatePercent: 10,
        vatRatePercent: 18,
        totalExemptionRatePercent: 25,
        legalReference: 'Code des Investissements Agricoles (Régime Déclaration B)',
        description: 'Suspension de la TVA et droits de douane nuls sur les tracteurs et équipements de transformation primaire.',
        highlight: 'Avantage fiscal Code Agricole (Économie estimée ~25%)'
    },
    'sénégal': {
        country: 'Sénégal',
        isFullyExempt: true,
        customsDutyRatePercent: 8,
        vatRatePercent: 18,
        totalExemptionRatePercent: 26,
        legalReference: 'Plan Sénégal Émergent (PSE Vert) & Décret d\'exemption machinisme',
        description: 'Admission en franchise douanière pour le matériel de traction et les modules frigorifiques agricoles.',
        highlight: 'Franchise douanière & TVA suspendue (Gain ~26%)'
    },
    'senegal': {
        country: 'Sénégal',
        isFullyExempt: true,
        customsDutyRatePercent: 8,
        vatRatePercent: 18,
        totalExemptionRatePercent: 26,
        legalReference: 'Plan Sénégal Émergent (PSE Vert) & Décret d\'exemption machinisme',
        description: 'Admission en franchise douanière pour le matériel de traction et les modules frigorifiques agricoles.',
        highlight: 'Franchise douanière & TVA suspendue (Gain ~26%)'
    },
    'burkina faso': {
        country: 'Burkina Faso',
        isFullyExempt: true,
        customsDutyRatePercent: 10,
        vatRatePercent: 18,
        totalExemptionRatePercent: 25,
        legalReference: 'Loi d\'Orientation Agro-Sylvo-Pastorale (LOASP)',
        description: 'Dégrèvement fiscal sur les équipements de labour et remorques pour intensifier la production vivrière.',
        highlight: 'Dégrèvement fiscal douanier (~25%)'
    },
    'mali': {
        country: 'Mali',
        isFullyExempt: true,
        customsDutyRatePercent: 10,
        vatRatePercent: 18,
        totalExemptionRatePercent: 25,
        legalReference: 'Loi d\'Orientation Agricole du Mali (LOA)',
        description: 'Exonération des taxes d\'importation sur le matériel de motorisation agricole et conservation.',
        highlight: 'Exonération LOA Machinisme (~25%)'
    },
    'cameroun': {
        country: 'Cameroun',
        isFullyExempt: false,
        customsDutyRatePercent: 10,
        vatRatePercent: 19.25,
        totalExemptionRatePercent: 20,
        legalReference: 'Loi d\'incitations à l\'investissement privé de 2013 (Secteur Agropastoral)',
        description: 'Réduction de 70% des droits de douane et déduction TVA sous convention d\'exploitation certifiée.',
        highlight: 'Régime Préférentiel Agro-Industrie (~20%)'
    }
};

const DEFAULT_BENEFIT: CountryTaxBenefit = {
    country: 'Afrique de l\'Ouest / Centrale',
    isFullyExempt: true,
    customsDutyRatePercent: 10,
    vatRatePercent: 18,
    totalExemptionRatePercent: 20,
    legalReference: 'Tarif Extérieur Commun (TEC UEMOA/CEDEAO) - Régime Préférentiel Intrants & Matériels',
    description: 'Régimes douaniers incitatifs pour le développement de la mécanisation agricole locale.',
    highlight: 'Régime d\'incitation agricole (~20% d\'économies)'
};

export interface ExemptionCalculationResult {
    countryName: string;
    isEligible: boolean;
    basePriceFcfa: number;
    standardTheoreticalTaxesFcfa: number;
    taxSavingsFcfa: number;
    effectivePriceFcfa: number;
    exemptionRatePercent: number;
    legalReference: string;
    description: string;
    highlight: string;
}

export const customsExemptionService = {
    getCountryBenefit(countryName?: string): CountryTaxBenefit {
        if (!countryName) return DEFAULT_BENEFIT;
        const normalized = countryName.trim().toLowerCase();
        return COUNTRY_TAX_BENEFITS[normalized] || DEFAULT_BENEFIT;
    },

    calculateExemption(equipmentPriceFcfa: number, countryName?: string): ExemptionCalculationResult {
        const benefit = this.getCountryBenefit(countryName);
        const rate = benefit.totalExemptionRatePercent / 100;
        
        // Les taxes théoriques qu'un importateur payerait sans l'exonération agricole
        const standardTheoreticalTaxesFcfa = Math.round(equipmentPriceFcfa * rate);
        const taxSavingsFcfa = standardTheoreticalTaxesFcfa; // Économie intégrale permise par la législation agricole
        
        return {
            countryName: benefit.country,
            isEligible: true,
            basePriceFcfa: equipmentPriceFcfa,
            standardTheoreticalTaxesFcfa,
            taxSavingsFcfa,
            effectivePriceFcfa: equipmentPriceFcfa, // L'acheteur ne paie pas les taxes douanières
            exemptionRatePercent: benefit.totalExemptionRatePercent,
            legalReference: benefit.legalReference,
            description: benefit.description,
            highlight: benefit.highlight
        };
    }
};
