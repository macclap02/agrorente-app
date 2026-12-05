/**
 * Résolution unifiée des URLs d'assets statiques (images cultures, articles, équipements).
 *
 * - Par défaut (VITE_ASSETS_BASE_URL vide) : sert les fichiers WebP directement depuis Vercel (`/assets/...`).
 * - Si VITE_ASSETS_BASE_URL est défini (ex: https://cdn.jsdelivr.net/gh/macclap02/agrorente-images@main) :
 *   redirige automatiquement tous les chemins `/assets/...` vers le CDN distant sans modifier le code.
 */

const rawBase = (import.meta.env.VITE_ASSETS_BASE_URL || '').trim().replace(/\/+$/, '');

export const ASSETS_BASE_URL = rawBase;

export function resolveAssetUrl(path: string | undefined | null): string {
  if (!path) return '/leaf.svg';
  const trimmed = path.trim();
  if (!trimmed) return '/leaf.svg';

  // Laisser les URLs absolues ou data: intactes
  if (/^(https?:|data:|blob:)/i.test(trimmed)) {
    return trimmed;
  }

  if (!rawBase) {
    return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  }

  // Remappe `/assets/crops/x.webp` -> `${rawBase}/crops/x.webp`
  const normalized = trimmed.replace(/^\/?assets\//, '').replace(/^\/+/, '');
  return `${rawBase}/${normalized}`;
}

/**
 * Réécrit les attributs src="/assets/..." à l'intérieur d'un contenu HTML d'article.
 */
export function rewriteHtmlAssetUrls(html: string): string {
  if (!html || !rawBase) return html;
  return html.replace(/src=(["'])\/?assets\/([^"']+)\1/gi, (_match, quote, relPath) => {
    return `src=${quote}${rawBase}/${relPath}${quote}`;
  });
}
