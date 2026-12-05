import PocketBase from 'pocketbase';

const rawPbUrl = (import.meta.env.VITE_POCKETBASE_URL || '').trim();

const isBrowser = typeof window !== 'undefined';
const isLocalHost =
  isBrowser &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

const pointsToLocalhost = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/i.test(rawPbUrl);

/**
 * Indique si une instance PocketBase joignable est configurée pour cet environnement.
 * En mode POC déployé (ex. Vercel) sans VITE_POCKETBASE_URL distant, l'application bascule
 * automatiquement en mode autonome local (localStorage + catalogues embarqués) sans erreur réseau.
 */
export const isPocketBaseConfigured: boolean = Boolean(
  rawPbUrl && (isLocalHost || !pointsToLocalhost)
);

const pbUrl = isPocketBaseConfigured ? rawPbUrl : 'http://127.0.0.1:8090';

export const pb = new PocketBase(pbUrl);
pb.autoCancellation(false);

// Helper pour formater les URLs d'images/fichiers PocketBase
export const getFileUrl = (record: any, fileName: string) => {
  if (!fileName || !isPocketBaseConfigured) return '';
  return pb.files.getUrl(record, fileName);
};

// ─── Stockage autonome POC (localStorage) ─────────────────────────────────────
const POC_PREFIX = 'agrorente_poc_';

export const pocStorage = {
  get<T>(key: string, fallback: T): T {
    if (!isBrowser) return fallback;
    try {
      const raw = window.localStorage.getItem(`${POC_PREFIX}${key}`);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  },
  set<T>(key: string, value: T): void {
    if (!isBrowser) return;
    try {
      window.localStorage.setItem(`${POC_PREFIX}${key}`, JSON.stringify(value));
    } catch {
      // Ignore quota errors in restricted browsing modes
    }
  },
  remove(key: string): void {
    if (!isBrowser) return;
    try {
      window.localStorage.removeItem(`${POC_PREFIX}${key}`);
    } catch {
      // Ignore
    }
  },
};
