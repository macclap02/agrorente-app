import cropImages from './cropImages';
import { resolveAssetUrl } from '../utils/assetsUrl';

export interface Article {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  author: string;
  date: string;
  readTime: string;
  imageUrl: string;
  categories: string[];
  isPremium: boolean;
  accessLevel: 'free' | 'standard' | 'premium';
  relatedCropId?: string;
}

/**
 * Catalogue éditorial validé du Hub Knowledge.
 * Note : L'article "électroculture" (non validé scientifiquement) et les 3 ébauches courtes
 * (Fraise, Champignons, Patate douce) ont été retirés du catalogue public en attendant
 * leur réécriture complète et sourcée (FAO/CIRAD/INRAB).
 */
export const articles: Article[] = [
  {
    id: 'jacintheamendem',
    title: "Valorisation de la Jacinthe d'Eau : De Peste à Or Vert",
    excerpt: "Comment transformer une plante invasive obstruant les canaux côtiers en un compost riche en matière organique pour le maraîchage.",
    content: "Contenu chargé depuis le support local.",
    author: "Comité Agronomique AgroRente",
    date: "15 Oct 2024",
    readTime: "4 min",
    imageUrl: resolveAssetUrl("/assets/articles/jacinthe_tahiti.webp"),
    categories: ["Agroécologie & Sols", "Amendements"],
    isPremium: true,
    accessLevel: 'standard',
  },
  {
    id: 'paillageorganiq',
    title: "Paillage Organique : L'Arme Anti-Sécheresse",
    excerpt: "Techniques pratiques pour réduire l'évaporation jusqu'à 50 % et protéger la vie biologique du sol à moindre coût.",
    content: "Contenu chargé depuis le support local.",
    author: "Équipe Technique",
    date: "20 Sept 2024",
    readTime: "3 min",
    imageUrl: resolveAssetUrl("/assets/articles/paillage_article.webp"),
    categories: ["Techniques Culturales", "Agroécologie & Sols"],
    isPremium: false,
    accessLevel: 'free',
  },
  {
    id: 'maitrisemelonch',
    title: "Melon Charentais : L'Opportunité d'un Marché Premium",
    excerpt: "Analyse agronomique et commerciale d'une filière maraîchère à forte marge sur les marchés urbains d'Afrique de l'Ouest.",
    content: "Contenu chargé depuis le support local.",
    author: "Comité Agronomique AgroRente",
    date: "03 Jan 2026",
    readTime: "5 min",
    imageUrl: cropImages.melon_charentais,
    categories: ["Rentabilité & Marchés", "Maraîchage"],
    isPremium: false,
    accessLevel: 'free',
    relatedCropId: 'melon_charentais',
  },
  {
    id: 'methodmelonchar',
    title: "Méthode AgroRente : Maîtriser le Melon Charentais",
    excerpt: "Dossier Technique : gestion de l'irrigation, taille/pincement et protection phytosanitaire pour viser un calibrage commercial.",
    content: "Contenu chargé depuis le support local.",
    author: "Comité Technique",
    date: "08 Avr 2026",
    readTime: "4 min",
    imageUrl: cropImages.melon_charentais,
    categories: ["Techniques Culturales", "Maraîchage"],
    isPremium: true,
    accessLevel: 'premium',
    relatedCropId: 'melon_charentais',
  },
  {
    id: 'stoppesticidesc',
    title: "Pesticides Chimiques : Vers une Protection Intégrée (IPM)",
    excerpt: "Pourquoi la dépendance aux pesticides de synthèse fragilise la rentabilité des exploitations et comment adopter la lutte intégrée.",
    content: "Contenu chargé depuis le support local.",
    author: "Comité Scientifique",
    date: "04 Jan 2026",
    readTime: "3 min",
    imageUrl: resolveAssetUrl("/assets/articles/pesticides_main.webp"),
    categories: ["Biocontrôle & Santé", "Agroécologie & Sols"],
    isPremium: false,
    accessLevel: 'free',
  },
  {
    id: 'neemmiraclemira',
    title: "Le Dossier Neem : Entre Opportunité et Bonnes Pratiques",
    excerpt: "Usage raisonné de l'azadirachtine en maraîchage : efficacité, qualité des graines, délais avant récolte et protection des applicateurs.",
    content: "Contenu chargé depuis le support local.",
    author: "Comité Agronomique AgroRente",
    date: "20 Jan 2026",
    readTime: "4 min",
    imageUrl: resolveAssetUrl("/assets/articles/neem_main.webp"),
    categories: ["Biocontrôle & Santé", "Agroécologie & Sols"],
    isPremium: false,
    accessLevel: 'free',
  },
  {
    id: 'heritagefabrech',
    title: "Protection Sensorielle & Push-Pull en Maraîchage",
    excerpt: "Comment les associations de plantes aromatiques et le brouillage olfactif réduisent la pression des chenilles défoliatrices.",
    content: "Contenu chargé depuis le support local.",
    author: "Comité Scientifique",
    date: "12 Avr 2026",
    readTime: "3 min",
    imageUrl: resolveAssetUrl("/assets/articles/heritage_fabre_article.webp"),
    categories: ["Biocontrôle & Santé", "Techniques Culturales"],
    isPremium: true,
    accessLevel: 'standard',
  },
  {
    id: 'jacinthebiostim',
    title: "Jacinthe d'Eau : Du Déchet au Biostimulant Foliaire",
    excerpt: "Procédé de fermentation et dilution de la biomasse aquatique, avec protocole de vigilance sur la qualité des eaux de collecte.",
    content: "Contenu chargé depuis le support local.",
    author: "Comité Technique",
    date: "26 Avr 2026",
    readTime: "4 min",
    imageUrl: resolveAssetUrl("/assets/articles/jacinthe_lac_tana.webp"),
    categories: ["Agroécologie & Sols", "Amendements"],
    isPremium: false,
    accessLevel: 'free',
  },
];

export default articles;
