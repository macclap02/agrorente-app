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
