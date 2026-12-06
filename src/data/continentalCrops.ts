import cropImages from './cropImages';
import type { Crop } from './crops';

/**
 * Extension continentale du catalogue AgroRente Africa :
 * Légumineuses (rotations azotées), rentes export, maraîchage rapide et ateliers d'élevage rentables.
 */
export const continentalCrops: Crop[] = [
  {
    id: 'niebe',
    name: 'Niébé (Haricot africain)',
    category: 'conventional',
    highlighted: true,
    description:
      "Légumineuse incontournable d'Afrique de l'Ouest et du Centre. Résiste à la sécheresse, fixe l'azote du sol et assure un débouché alimentaire massif.",
    image: cropImages.niebe,
    riskLevel: 'low',
    keyPoints: {
      yield: { min: 1000, max: 2000, unit: 'kg/ha' },
      cycle: '65 à 85 jours',
      timeToFirstHarvest: '2,5 mois',
      harvestsPerYear: 2,
      investment: {
        initial: { min: 220000, max: 380000, unit: 'FCFA/ha', currency: 'FCFA' },
        details: ['Semences améliorées résistantes', 'Labour léger & semis', 'Biocontrôle pucerons/thrips', 'Sacs PICS hermétiques'],
      },
      marketPrice: { min: 450, max: 750, unit: 'FCFA/kg', currency: 'FCFA' },
    },
    requirements: {
      soil: 'Sableux à limono-sableux, bien drainé (pH 5,5–7,0)',
      climate: 'Sahélien à subhumide (350–900 mm/an)',
      water: 'Faible — tolérant au stress hydrique',
      cultivableRegions: ['Sahel', 'Savanes Ouest & Centre', 'Afrique de l’Est'],
    },
    pests: [
      { name: 'Pucerons & thrips des fleurs', solutions: ['Traitement préventif huile de neem', 'Semis précoce'] },
      { name: 'Bruches en stockage', solutions: ['Stockage en sacs PICS triple couche sans insecticide'] },
    ],
    secondaryProducts: [
      { name: 'Fanes de niébé (fourrage riche)', description: 'Fourrage très recherché pour moutons et bovins en saison sèche' },
    ],
  },
  {
    id: 'arachide',
    name: 'Arachide',
    category: 'conventional',
    description:
      "Culture oléagineuse et vivrière majeure (Sénégal, Mali, Nigeria, Afrique australe), offrant un double débouché bouche et huilerie/tourteaux.",
    image: cropImages.arachide,
    riskLevel: 'low',
    keyPoints: {
      yield: { min: 1200, max: 2400, unit: 'kg/ha (coques)' },
      cycle: '90 à 120 jours',
      timeToFirstHarvest: '3,5 mois',
      harvestsPerYear: 1,
      investment: {
        initial: { min: 280000, max: 450000, unit: 'FCFA/ha', currency: 'FCFA' },
        details: ['Semences certifiées', 'Préparation sol meuble', 'Sarclage & buttage', 'Séchage anti-aflatoxine'],
      },
      marketPrice: { min: 420, max: 680, unit: 'FCFA/kg', currency: 'FCFA' },
    },
    requirements: {
      soil: 'Sableux léger et meuble pour la pénétration des gousses',
      climate: 'Soudano-sahélien à subhumide (500–1000 mm)',
      water: 'Modéré, drainage impératif',
      cultivableRegions: ['Sénégal', 'Mali', 'Burkina Faso', 'Nigeria', 'Afrique australe'],
    },
    pests: [
      { name: 'Rosette & cercosporiose', solutions: ['Variétés tolérantes', 'Rotation avec céréales'] },
      { name: 'Aflatoxines post-récolte', solutions: ['Récolte à maturité exacte', 'Séchage rapide sur bâches'] },
    ],
    secondaryProducts: [
      { name: 'Pâte et huile d’arachide', description: 'Transformation locale à forte valeur ajoutée' },
      { name: 'Tourteau d’arachide', description: 'Riche en protéines pour volailles et pisciculture' },
    ],
  },
  {
    id: 'pois_angole',
    name: "Pois d'Angole (Cajanus cajan)",
    category: 'alternative',
    description:
      "Arbuste légumineux ultra-résilient à la sécheresse, très apprécié en agroforesterie pour régénérer les sols pauvres tout en produisant des grains nutritifs.",
    image: cropImages.pois_angole,
    riskLevel: 'low',
    keyPoints: {
      yield: { min: 1000, max: 2000, unit: 'kg/ha' },
      cycle: '150 à 180 jours',
      timeToFirstHarvest: '5 mois',
      harvestsPerYear: 1,
      investment: {
        initial: { min: 180000, max: 300000, unit: 'FCFA/ha', currency: 'FCFA' },
        details: ['Semences', 'Semis en association ou pur', 'Entretien minimal'],
      },
      marketPrice: { min: 500, max: 800, unit: 'FCFA/kg', currency: 'FCFA' },
    },
    requirements: {
      soil: 'Tous sols drainés, même pauvres ou latéritiques',
      climate: 'Semi-aride à tropical humide',
      water: 'Très faible grâce au pivot racinaire profond',
    },
    pests: [
      { name: 'Foreurs de gousses', solutions: ['Piégeage', 'Extrait de neem en floraison'] },
    ],
  },
  {
    id: 'pois_chiche',
    name: 'Pois chiche',
    category: 'alternative',
    description:
      "Légumineuse de saison fraîche majeure en Afrique du Nord, en Éthiopie et sur les hauts plateaux d'Afrique de l'Est, à forte valeur commerciale.",
    image: cropImages.pois_chiche,
    riskLevel: 'low',
    keyPoints: {
      yield: { min: 1200, max: 2200, unit: 'kg/ha' },
      cycle: '100 à 120 jours',
      timeToFirstHarvest: '3,5 mois',
      harvestsPerYear: 1,
      investment: {
        initial: { min: 260000, max: 420000, unit: 'FCFA/ha', currency: 'FCFA' },
        details: ['Semences Kabuli/Desi', 'Inoculum rhizobium', 'Désherbage'],
      },
      marketPrice: { min: 650, max: 1050, unit: 'FCFA/kg', currency: 'FCFA' },
    },
    requirements: {
      soil: 'Limono-argileux bien drainé (pH 6,5–8,0)',
      climate: 'Méditerranéen, hauts plateaux frais (15–26 °C)',
      water: 'Faible à modéré (350–600 mm)',
      cultivableRegions: ['Afrique du Nord', 'Éthiopie', 'Hauts plateaux Afrique de l’Est'],
    },
    pests: [
      { name: 'Anthracnose (Ascochyta)', solutions: ['Semences saines', 'Rotation 3 ans'] },
    ],
  },
  {
    id: 'cacao',
    name: 'Cacao',
    category: 'perennial',
    highlighted: true,
    isHighValue: true,
    description:
      "Culture pérenne phare d'Afrique de l'Ouest et du Centre (Côte d'Ivoire, Ghana, Cameroun, Nigeria), portée par des cours mondiaux historiquement soutenus.",
    image: cropImages.cacao,
    riskLevel: 'moderate',
    minInvestmentHorizon: 4,
    keyPoints: {
      yield: { min: 800, max: 1800, unit: 'kg/ha (fèves sèches)' },
      cycle: 'Pérenne (25–30 ans)',
      timeToFirstHarvest: '3 ans (hybrides)',
      harvestsPerYear: 2,
      investment: {
        initial: { min: 950000, max: 1650000, unit: 'FCFA/ha', currency: 'FCFA' },
        details: ['Plants hybrides certifiés', 'Ombrage provisoire (banane plantain)', 'Entretien & taille', 'Aires de fermentation/séchage'],
      },
      marketPrice: { min: 1500, max: 2500, unit: 'FCFA/kg', currency: 'FCFA' },
    },
    requirements: {
      soil: 'Profond, riche en humus, bien drainé (pH 5,5–7,0)',
      climate: 'Équatorial humide (1400–2500 mm/an)',
      water: 'Élevé et régulier',
      cultivableRegions: ["Côte d'Ivoire", 'Ghana', 'Cameroun', 'Nigeria', 'Togo', 'Gabon'],
    },
    pests: [
      { name: 'Pourriture brune des cabosses', solutions: ['Taille d’aération', 'Récolte sanitaire', 'Bouillie bordelaise raisonnée'] },
      { name: 'Mirides (capsides)', solutions: ['Gestion de l’ombrage', 'Suivi sanitaire ciblé'] },
    ],
    secondaryProducts: [
      { name: 'Beurre & poudre de cacao', description: 'Transformation locale ou artisanale' },
      { name: 'Jus de pulpe de cacao', description: 'Valorisation de la pulpe fraîche en boisson' },
    ],
  },
  {
    id: 'cafe',
    name: 'Café (Robusta / Arabica)',
    category: 'perennial',
    isHighValue: true,
    description:
      "Culture d'exportation stratégique (Robusta en basse altitude humide, Arabica sur les hauts plateaux d'Éthiopie, Kenya, Ouganda, Cameroun).",
    image: cropImages.cafe,
    riskLevel: 'moderate',
    minInvestmentHorizon: 3,
    keyPoints: {
      yield: { min: 900, max: 2000, unit: 'kg/ha (café marchand)' },
      cycle: 'Pérenne (25 ans)',
      timeToFirstHarvest: '3 ans',
      harvestsPerYear: 1,
      investment: {
        initial: { min: 900000, max: 1500000, unit: 'FCFA/ha', currency: 'FCFA' },
        details: ['Plants sélectionnés', 'Arbres d’ombrage', 'Paillage & taille', 'Dépulpage / séchage'],
      },
      marketPrice: { min: 1400, max: 2600, unit: 'FCFA/kg', currency: 'FCFA' },
    },
    requirements: {
      soil: 'Volcanique ou limoneux profond, acide (pH 5,0–6,5)',
      climate: 'Tropical humide (Robusta) ou altitude 1200–2000 m (Arabica)',
      water: '1300–2000 mm/an',
      cultivableRegions: ['Éthiopie', 'Ouganda', 'Kenya', "Côte d'Ivoire", 'Cameroun', 'Rwanda'],
    },
    pests: [
      { name: 'Scolyte des baies', solutions: ['Pièges à alcool', 'Récolte sanitaire complète'] },
      { name: 'Rouille orangée', solutions: ['Variétés résistantes', 'Taille aérée'] },
    ],
  },
  {
    id: 'hevea',
    name: 'Hévéa (Caoutchouc naturel)',
    category: 'perennial',
    description:
      "Rente forestière de long terme très développée en Côte d'Ivoire, Cameroun et Gabon, offrant des revenus mensuels réguliers après entrée en saignée.",
    image: cropImages.hevea,
    riskLevel: 'moderate',
    minInvestmentHorizon: 6,
    keyPoints: {
      yield: { min: 1500, max: 2500, unit: 'kg/ha/an (caoutchouc sec)' },
      cycle: 'Pérenne (30–35 ans)',
      timeToFirstHarvest: '5 à 6 ans',
      harvestsPerYear: 10,
      investment: {
        initial: { min: 1100000, max: 1800000, unit: 'FCFA/ha', currency: 'FCFA' },
        details: ['Plants greffés clones haut rendement', 'Défrichement & piquetage', 'Entretien 5 ans (couvert par intercalaires)'],
      },
      marketPrice: { min: 450, max: 750, unit: 'FCFA/kg (fond de tasse)', currency: 'FCFA' },
    },
    requirements: {
      soil: 'Profond, acide à neutre, sans nappe stagnante',
      climate: 'Équatorial humide (> 1600 mm/an)',
      water: 'Pluvial humide',
      cultivableRegions: ["Côte d'Ivoire", 'Cameroun', 'Gabon', 'Libéria', 'Nigeria'],
    },
    pests: [
      { name: 'Pourridié blanc (Fomes)', solutions: ['Dessouchage soigné avant plantation', 'Fossés d’isolement'] },
    ],
  },
  {
    id: 'banane_plantain',
    name: 'Banane Plantain',
    category: 'perennial',
    highlighted: true,
    description:
      "Aliment de base urbain en déficit chronique dans les métropoles d'Afrique de l'Ouest et du Centre. Idéale aussi comme ombrage rentable du jeune cacao.",
    image: cropImages.banane_plantain,
    riskLevel: 'low',
    keyPoints: {
      yield: { min: 12000, max: 22000, unit: 'kg/ha' },
      cycle: '11 à 13 mois',
      timeToFirstHarvest: '11 mois',
      harvestsPerYear: 1,
      investment: {
        initial: { min: 850000, max: 1400000, unit: 'FCFA/ha', currency: 'FCFA' },
        details: ['Plants PIF sains (1600/ha)', 'Trouaison & fumure organique', 'Paillage & tuteurage'],
      },
      marketPrice: { min: 250, max: 450, unit: 'FCFA/kg', currency: 'FCFA' },
    },
    requirements: {
      soil: 'Riche en matière organique, profond, bien drainé',
      climate: 'Humide à subhumide (1200–2500 mm)',
      water: 'Élevé — irrigation d’appoint en saison sèche très rentable',
      cultivableRegions: ["Côte d'Ivoire", 'Cameroun', 'Ghana', 'Nigeria', 'Gabon', 'RDC', 'Bénin'],
    },
    pests: [
      { name: 'Charançon noir & nématodes', solutions: ['Plants issus de PIF assainis', 'Pièges pseudotroncs'] },
    ],
    secondaryProducts: [
      { name: 'Chips de plantain & farine', description: 'Très forte demande urbaine et diaspora' },
    ],
  },
  {
    id: 'papaye_solo',
    name: 'Papaye Solo',
    category: 'alternative',
    highlighted: true,
    isHighValue: true,
    description:
      "Arbre fruitier à entrée en production record (8–9 mois), calibre commercial calibré très prisé des supermarchés urbains et de l'export.",
    image: cropImages.papaye_solo,
    riskLevel: 'moderate',
    keyPoints: {
      yield: { min: 25000, max: 45000, unit: 'kg/ha/an' },
      cycle: '2,5 à 3 ans productifs',
      timeToFirstHarvest: '9 mois',
      harvestsPerYear: 12,
      investment: {
        initial: { min: 1100000, max: 1800000, unit: 'FCFA/ha', currency: 'FCFA' },
        details: ['Semences Solo F1 / Sunrise', 'Pépinière & goutte-à-goutte', 'Fumure organique riche'],
      },
      marketPrice: { min: 350, max: 650, unit: 'FCFA/kg', currency: 'FCFA' },
    },
    requirements: {
      soil: 'Léger, très bien drainé (craint absolument l’eau stagnante)',
      climate: 'Tropical chaud (22–32 °C)',
      water: 'Régulier au goutte-à-goutte',
    },
    pests: [
      { name: 'Virus des taches annulaires & acariens', solutions: ['Élimination précoce des plants virosés', 'Paillage & soufre mouillable'] },
    ],
    secondaryProducts: [
      { name: 'Papaye séchée & jus', description: 'Valorisation des fruits hors-calibre' },
    ],
  },
  {
    id: 'pasteque',
    name: 'Pastèque',
    category: 'conventional',
    highlighted: true,
    description:
      "Culture maraîchère à cycle très court (75–85 jours) offrant une rotation de trésorerie rapide, très demandée en période chaude sur tout le continent.",
    image: cropImages.pasteque,
    riskLevel: 'moderate',
    keyPoints: {
      yield: { min: 20000, max: 35000, unit: 'kg/ha' },
      cycle: '75 à 85 jours',
      timeToFirstHarvest: '2,5 mois',
      harvestsPerYear: 2,
      investment: {
        initial: { min: 450000, max: 750000, unit: 'FCFA/ha', currency: 'FCFA' },
        details: ['Semences hybrides (Kaolack / Sugar Baby)', 'Irrigation localisée', 'Fumure organique & potasse'],
      },
      marketPrice: { min: 150, max: 280, unit: 'FCFA/kg', currency: 'FCFA' },
    },
    requirements: {
      soil: 'Sablo-limoneux léger, chaud et bien drainé',
      climate: 'Chaud et ensoleillé (25–35 °C)',
      water: 'Modéré et régulier (arrêter avant maturité pour le taux de sucre)',
    },
    pests: [
      { name: 'Mouches des cucurbitacées', solutions: ['Pièges attractifs', 'Ensachage ou lutte intégrée'] },
    ],
  },
  {
    id: 'aubergine_africaine',
    name: 'Aubergine africaine (Diakhatou / Gboma)',
    category: 'conventional',
    description:
      "Légume-fruit très consommé en Afrique de l'Ouest et du Centre, rustique, productif sur plusieurs mois et générant des récoltes hebdomadaires.",
    image: cropImages.aubergine_africaine,
    riskLevel: 'low',
    keyPoints: {
      yield: { min: 15000, max: 25000, unit: 'kg/ha' },
      cycle: '4 à 6 mois',
      timeToFirstHarvest: '3 mois',
      harvestsPerYear: 2,
      investment: {
        initial: { min: 400000, max: 650000, unit: 'FCFA/ha', currency: 'FCFA' },
        details: ['Pépinière', 'Repiquage & fumure organique', 'Irrigation & paillage'],
      },
      marketPrice: { min: 300, max: 550, unit: 'FCFA/kg', currency: 'FCFA' },
    },
    requirements: {
      soil: 'Limono-sableux fertile et drainé',
      climate: 'Tropical chaud',
      water: 'Régulier',
    },
    pests: [
      { name: 'Acariens & foreurs de fruits', solutions: ['Rotation hors solanacées', 'Savon noir / neem'] },
    ],
  },
  {
    id: 'poivre_noir',
    name: 'Poivre noir (type Penja)',
    category: 'perennial',
    isHighValue: true,
    description:
      "Épice d'excellence (IGP Penja au Cameroun, Madagascar) à très forte valeur au kilogramme, adaptée aux zones forestières humides avec tuteurs vivants.",
    image: cropImages.poivre_noir,
    riskLevel: 'moderate',
    minInvestmentHorizon: 3,
    keyPoints: {
      yield: { min: 1500, max: 3500, unit: 'kg/ha (poivre sec)' },
      cycle: 'Pérenne (15–20 ans)',
      timeToFirstHarvest: '3 ans',
      harvestsPerYear: 1,
      investment: {
        initial: { min: 1800000, max: 3000000, unit: 'FCFA/ha', currency: 'FCFA' },
        details: ['Boutures saines', 'Tuteurs vivants (Gliricidia)', 'Paillage & séchage solaire'],
      },
      marketPrice: { min: 3500, max: 7500, unit: 'FCFA/kg', currency: 'FCFA' },
    },
    requirements: {
      soil: 'Volcanique ou forestier riche, très drainé',
      climate: 'Équatorial humide (> 2000 mm/an)',
      water: 'Élevé, sans asphyxie racinaire',
      cultivableRegions: ['Cameroun', 'Madagascar', 'Guinée', "Côte d'Ivoire"],
    },
    pests: [
      { name: 'Pourriture du pied (Phytophthora)', solutions: ['Drainage strict', 'Paillage aéré', 'Trichoderma'] },
    ],
  },
  {
    id: 'poules_pondeuses',
    name: 'Poules pondeuses (Œufs)',
    category: 'livestock',
    highlighted: true,
    description:
      "Atelier avicole à trésorerie quotidienne : un lot de 500 à 1 000 pondeuses produit des plateaux d'œufs chaque jour pendant 12 à 14 mois, avec fumure valorisable.",
    image: cropImages.poules_pondeuses,
    riskLevel: 'moderate',
    keyPoints: {
      yield: { min: 270, max: 310, unit: 'œufs/poule/an' },
      cycle: '18 mois (5 mois élevage + 13 mois ponte)',
      timeToFirstHarvest: '5 mois',
      harvestsPerYear: 12,
      investment: {
        initial: { min: 2200000, max: 3800000, unit: 'FCFA / 500 sujets', currency: 'FCFA' },
        details: ['Poulailler ventilé & pondoirs', 'Poussins sexés (ISA Brown / Lohmann)', 'Aliment démarrage/ponte', 'Prophylaxie vaccinale'],
      },
      marketPrice: { min: 2200, max: 2800, unit: 'FCFA / plateau de 30', currency: 'FCFA' },
    },
    requirements: {
      soil: 'Bâtiment sec, surélevé et ventilé (~0,03 ha pour 500 sujets)',
      climate: 'Tous climats (brumisation/ombrage en zone très chaude)',
      water: 'Eau potable propre en permanence',
    },
    pests: [
      { name: 'Newcastle & Gumboro', solutions: ['Calendrier vaccinal strict', 'Biosécurité (pédiluve)'] },
    ],
    secondaryProducts: [
      { name: 'Fientes séchées', description: 'Engrais organique à haute teneur en azote pour le maraîchage' },
      { name: 'Poules de réforme', description: 'Revente en fin de cycle de ponte' },
    ],
  },
  {
    id: 'porciculture',
    name: 'Porciculture',
    category: 'livestock',
    description:
      "Élevage à très haute prolificité (16 à 20 porcelets/truie/an) valorisant les sous-produits agricoles locaux (sons, drêches, manioc).",
    image: cropImages.porciculture,
    riskLevel: 'moderate',
    keyPoints: {
      yield: { min: 1400, max: 2200, unit: 'kg carcasse / truie / an' },
      cycle: '6 mois (engraissement)',
      timeToFirstHarvest: '6 mois',
      harvestsPerYear: 2,
      investment: {
        initial: { min: 1500000, max: 2800000, unit: 'FCFA / module 5 truies', currency: 'FCFA' },
        details: ['Porcherie bétonnée ventilée', 'Reproducteurs améliorés (Large White / Landrace)', 'Aliment & biosécurité'],
      },
      marketPrice: { min: 1600, max: 2400, unit: 'FCFA/kg vif', currency: 'FCFA' },
    },
    requirements: {
      soil: 'Terrain drainé avec fosse à lisier/compostage',
      climate: 'Humide à subhumide (prévoir fraîcheur)',
      water: 'Élevé (abreuvement + nettoyage)',
    },
    pests: [
      { name: 'Peste porcine africaine (PPA)', solutions: ['Biosécurité stricte (clôture, quarantaine, jamais de restes non cuits)'] },
    ],
    secondaryProducts: [
      { name: 'Lisier composté / Biogaz', description: 'Amendement puissant pour bananeraies et maïs' },
    ],
  },
  {
    id: 'cuniculture',
    name: 'Cuniculture (Lapins)',
    category: 'livestock',
    description:
      "Élevage à très faible emprise foncière et démarrage accessible, très apprécié en zone périurbaine pour sa viande maigre et sa rapidité de reproduction.",
    image: cropImages.cuniculture,
    riskLevel: 'low',
    keyPoints: {
      yield: { min: 30, max: 45, unit: 'lapereaux / femelle / an' },
      cycle: '3 mois (sevrage + engraissement)',
      timeToFirstHarvest: '3,5 mois',
      harvestsPerYear: 4,
      investment: {
        initial: { min: 450000, max: 900000, unit: 'FCFA / 10 femelles', currency: 'FCFA' },
        details: ['Clapiers grillagés ventilés', 'Reproducteurs', 'Granulés + fourrage vert'],
      },
      marketPrice: { min: 2500, max: 3500, unit: 'FCFA/kg vif', currency: 'FCFA' },
    },
    requirements: {
      soil: 'Abri ombragé ventilé (~0,01 ha)',
      climate: 'Tempéré à tropical ombragé (craint la chaleur > 34 °C)',
      water: 'Eau fraîche propre en permanence',
    },
    pests: [
      { name: 'Coccidiose & gale des oreilles', solutions: ['Hygiène quotidienne des cages', 'Quarantaine'] },
    ],
  },
  {
    id: 'heliciculture',
    name: 'Héliciculture (Escargots géants)',
    category: 'livestock',
    description:
      "Élevage d'escargots géants africains (Archachatina / Achatina) à très faible coût alimentaire (feuilles, fruits invendus) et forte marge en saison sèche.",
    image: cropImages.heliciculture,
    riskLevel: 'low',
    keyPoints: {
      yield: { min: 400, max: 900, unit: 'kg / 100 m² / an' },
      cycle: '8 à 12 mois',
      timeToFirstHarvest: '9 mois',
      harvestsPerYear: 1,
      investment: {
        initial: { min: 350000, max: 750000, unit: 'FCFA / 100 m²', currency: 'FCFA' },
        details: ['Escargotière ombragée anti-fourmis', 'Reproducteurs', 'Substrat humide & calcium'],
      },
      marketPrice: { min: 2200, max: 4000, unit: 'FCFA/kg', currency: 'FCFA' },
    },
    requirements: {
      soil: 'Sol meuble riche en humus, humide et ombragé',
      climate: 'Humide (75–85 % hygrométrie)',
      water: 'Brumisation quotidienne en saison sèche',
    },
    pests: [
      { name: 'Fourmis magnans & rongeurs', solutions: ['Rigoles d’eau/cendre autour des enclos', 'Grillage fin'] },
    ],
  },
  {
    id: 'mouches_soldats_noires',
    name: 'Mouches soldats noires (BSF — Protéines)',
    category: 'alternative',
    highlighted: true,
    description:
      "Bio-conversion de déchets organiques en larves riches en protéines (42 %) pour nourrir poissons et volailles : réduit de 30 à 50 % le poste aliment en ferme intégrée.",
    image: cropImages.mouches_soldats_noires,
    riskLevel: 'moderate',
    keyPoints: {
      yield: { min: 1500, max: 3500, unit: 'kg larves fraîches / 50 m² / an' },
      cycle: '14 à 18 jours par lot',
      timeToFirstHarvest: '1 mois',
      harvestsPerYear: 18,
      investment: {
        initial: { min: 500000, max: 1200000, unit: 'FCFA / unité 50 m²', currency: 'FCFA' },
        details: ['Vollière de ponte (love cage)', 'Bacs d’élevage larvaire', 'Souche initiale', 'Déchets organiques locaux'],
      },
      marketPrice: { min: 600, max: 1200, unit: 'FCFA/kg (larves fraîches)', currency: 'FCFA' },
    },
    requirements: {
      soil: 'Local ventilé ombragé (~50 m²)',
      climate: 'Chaud et lumineux (27–32 °C)',
      water: 'Faible',
    },
    pests: [
      { name: 'Fourmis & lézards', solutions: ['Pieds de bacs dans l’eau', 'Moustiquaires fines'] },
    ],
    secondaryProducts: [
      { name: 'Frass (compost larvaire)', description: 'Engrais organique de très haute qualité pour le maraîchage' },
    ],
  },
];
