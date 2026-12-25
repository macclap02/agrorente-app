// project/src/data/freeCrops.ts
// 5 cultures vitrines "Démo Complète" : analyse financière (CAPEX + projection 5 ans)
// et simulations interactives à l'écran intégralement offertes sans abonnement.

export interface ShowcaseCropMeta {
  id: string;
  label: string;
  angle: string;
  badge: string;
}

export const SHOWCASE_CROPS_META: Record<string, ShowcaseCropMeta> = {
  ananas: {
    id: 'ananas',
    label: 'Ananas',
    angle: 'Export, jus & transformation à forte valeur',
    badge: 'Export & Jus',
  },
  mais: {
    id: 'mais',
    label: 'Maïs',
    angle: 'Vivrier de base, tuteur 3 Sœurs & intercropping',
    badge: 'Vivrier & 3 Sœurs',
  },
  'tomate-contre-saison': {
    id: 'tomate-contre-saison',
    label: 'Tomate Contre-Saison',
    angle: 'Maraîchage cycle court & cash-flow rapide',
    badge: 'Cash-Flow Rapide',
  },
  anacarde_benin: {
    id: 'anacarde_benin',
    label: 'Anacarde (Cajou)',
    angle: 'Verger agroforestier, légumineuses & distillation Feni',
    badge: 'Verger & Eau-de-vie',
  },
  poisson_chat: {
    id: 'poisson_chat',
    label: 'Poisson-Chat (Clarias)',
    angle: 'Pisciculture hors-sol périurbaine à forte demande',
    badge: 'Pisciculture Hors-Sol',
  },
};

export const FREE_CROPS: string[] = Object.keys(SHOWCASE_CROPS_META);

const SHOWCASE_ALIASES: Record<string, string> = {
  anacarde: 'anacarde_benin',
  cajou: 'anacarde_benin',
  tomate: 'tomate-contre-saison',
  clarias: 'poisson_chat',
  silure: 'poisson_chat',
};

const SHOWCASE_SET = new Set(FREE_CROPS.map((id) => id.toLowerCase()));

/**
 * Indique si une culture fait partie des 5 cultures vitrines offertes en démo complète.
 */
export function isShowcaseCrop(cropId: string | null | undefined): boolean {
  if (!cropId) return false;
  const normalized = cropId.trim().toLowerCase();
  if (SHOWCASE_SET.has(normalized)) return true;
  const canonical = SHOWCASE_ALIASES[normalized];
  return canonical ? SHOWCASE_SET.has(canonical) : false;
}

export function getShowcaseCropMeta(cropId: string | null | undefined): ShowcaseCropMeta | null {
  if (!cropId) return null;
  const normalized = cropId.trim().toLowerCase();
  const key = SHOWCASE_ALIASES[normalized] || normalized;
  return SHOWCASE_CROPS_META[key] || null;
}
