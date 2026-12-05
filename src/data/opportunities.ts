import { Opportunity } from "../types/database";

export const mockOpportunities: Opportunity[] = [
    // -------------------------------------------------------------
    // BÉNIN
    // -------------------------------------------------------------
    {
        id: "benin-cajou-fndaj",
        title: "Appui à la Filière Anacarde (Plants greffés)",
        provider: "FNDAB (Fonds National de Développement Agricole)",
        type: "SUBSIDY",
        amount_range: "Subvention 50% sur les plants",
        description: "Mécanisme de facilitation pour l'accès aux plants d'anacardiers greffés certifiés. Le FNDA prend en charge 50% du coût des plants pour les producteurs enregistrés.",
        criteria: {
            country: ["Bénin"],
            crop: ["Anacarde"],
            min_size_ha: 1,
            user_status: ["individual", "cooperative"]
        },
        deadline: "Permanent"
    },
    {
        id: "benin-fnm-agri",
        title: "Crédit Agricole d'Amorçage",
        provider: "FNM (Fonds National de Microfinance)",
        type: "LOAN",
        amount_range: "1M - 5M FCFA",
        description: "Prêt à taux bonifié (max 8% l'an) pour les jeunes agri-preneurs s'installant dans les filières porteuses (Anacarde, Soja, Maraîchage).",
        criteria: {
            country: ["Bénin"],
            crop: ["Anacarde", "Soja", "Tomate"],
            min_size_ha: 0,
            user_status: ["individual"]
        }
    },

    // -------------------------------------------------------------
    // CÔTE D'IVOIRE
    // -------------------------------------------------------------
    {
        id: "ci-ccc-replanting",
        title: "Programme 2QC - Réhabilitation Cacaoyère",
        provider: "Conseil Café-Cacao",
        type: "GRANT",
        description: "Distribution gratuite de matériel végétal (plants cacao Mercedes améliorés) aux producteurs arrachant leurs vergers atteint de Swollen Shoot.",
        criteria: {
            country: ["Côte d'Ivoire"],
            crop: ["Cacao"],
            min_size_ha: 0.5,
            user_status: ["individual"]
        },
        deadline: "30 Juin (Chaque année)"
    },
    {
        id: "ci-firca-anacarde",
        title: "Fonds Compétitif Anacarde",
        provider: "FIRCA / Conseil Coton-Anacarde",
        type: "TRAINING",
        description: "Formation gratuite aux Bonnes Pratiques Agricoles (BPA) et dotation en petits équipements de récolte pour les groupements de producteurs.",
        criteria: {
            country: ["Côte d'Ivoire"],
            crop: ["Anacarde"],
            user_status: ["cooperative"]
        }
    },

    // -------------------------------------------------------------
    // SÉNÉGAL
    // -------------------------------------------------------------
    {
        id: "sn-anida-fermes",
        title: "Aménagement Fermes Naatangué",
        provider: "ANIDA",
        type: "SUBSIDY",
        amount_range: "Jusqu'à 20M FCFA",
        description: "Subvention importante pour l'équipement d'irrigation (goutte-à-goutte, forage solaire) pour les périmètres horticoles intégrés.",
        criteria: {
            country: ["Sénégal"],
            crop: ["Oignon", "Tomate", "Papaye", "Moringa"],
            min_size_ha: 1,
            user_status: ["individual", "cooperative"]
        }
    },
    {
        id: "sn-der-fj",
        title: "Financement DER Filières Prioritaires",
        provider: "DER/FJ",
        type: "LOAN",
        amount_range: "500k - 10M FCFA",
        description: "Guichet unique pour le financement des jeunes et femmes dans l'agriculture (Aviculture, Anacarde en Casamance, Riz Vallée Fleuve).",
        criteria: {
            country: ["Sénégal"],
            crop: ["Riz", "Anacarde", "Arachide"],
            user_status: ["individual", "woman_group"]
        }
    },

    // -------------------------------------------------------------
    // INTERNATIONAL / RÉGIONAL
    // -------------------------------------------------------------
    {
        id: "usadf-grants",
        title: "USADF Community Grants",
        provider: "US African Development Foundation",
        type: "GRANT",
        amount_range: "$50k - $250k",
        description: "Subventions directes aux coopératives agricoles africaines pour améliorer la transformation, la commercialisation et la gestion financière.",
        criteria: {
            country: ["Bénin", "Côte d'Ivoire", "Sénégal", "Mali", "Niger"],
            user_status: ["cooperative"]
        },
        link: "https://www.usadf.gov/apply"
    }
];
