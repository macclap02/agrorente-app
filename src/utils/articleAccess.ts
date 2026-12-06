import type { AuthModel } from 'pocketbase';
import type { Article } from '../services/articleService';
import { getSubscriptionTier } from './premium';

type ArticleMeta = Pick<Article, 'access_level'>;

/**
 * Détermine si l'utilisateur peut lire l'intégralité d'un dossier.
 * - free     : tout le monde
 * - standard : dès le Pass Campagne
 * - premium  : dès le Pack Exploitant
 */
export function hasArticleAccess(article: ArticleMeta, user: AuthModel | null | undefined): boolean {
  if (article.access_level === 'free') return true;
  const tier = getSubscriptionTier(user);
  if (article.access_level === 'standard') {
    return tier === 'seasonal' || tier === 'farmer' || tier === 'investor';
  }
  if (article.access_level === 'premium') {
    return tier === 'farmer' || tier === 'investor';
  }
  return false;
}

export function accessBadgeLabel(level: Article['access_level']): string | null {
  if (level === 'standard') return 'Pass Campagne+';
  if (level === 'premium') return 'Pack Exploitant+';
  return null;
}

export interface EvidenceMeta {
  label: string;
  pillClass: string;
  bannerClass: string;
  notice: string;
}

export function isExploratoryArticle(article: Pick<Article, 'is_experimental' | 'evidence_level'>): boolean {
  return Boolean(article.is_experimental) || article.evidence_level !== 'validated';
}

export function getEvidenceMeta(
  article: Pick<Article, 'is_experimental' | 'evidence_level'>
): EvidenceMeta | null {
  const level =
    article.evidence_level !== 'validated'
      ? article.evidence_level
      : article.is_experimental
        ? 'experimental'
        : 'validated';

  if (level === 'ongoing_study') {
    return {
      label: 'Études en cours',
      pillClass: 'bg-sky-900/85 text-sky-200',
      bannerClass:
        'bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800 text-sky-900 dark:text-sky-100',
      notice:
        "Veille scientifique & précaution : ce dossier aborde des pistes faisant l'objet d'études en cours ou de débats toxicologiques. Appliquez les précautions d'usage et ne remplacez pas un protocole validé sur grande surface.",
    };
  }

  if (level === 'experimental') {
    return {
      label: 'Expérimental',
      pillClass: 'bg-purple-900/85 text-purple-200',
      bannerClass:
        'bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-800 text-purple-900 dark:text-purple-100',
      notice:
        'Piste exploratoire sans consensus scientifique établi : testez uniquement sur une micro-parcelle témoin avant tout déploiement sur votre campagne.',
    };
  }

  return null;
}
