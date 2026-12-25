import { pb, isPocketBaseConfigured, pocStorage } from '../lib/pocketbase';
import { getSubscriptionTier, type SubscriptionTier } from '../utils/premium';
import { isShowcaseCrop } from '../data/freeCrops';

export interface UserQuota {
  userId: string;
  simulationsUsed: number;
  simulationsLimit: number;
  planType: SubscriptionTier;
  windowLabel: 'mois' | 'campagne (3 mois)' | 'illimité';
  resetDate: string;
}

/**
 * Quotas cohérents avec les offres commerciales :
 * - Gratuit : 2 audits découverte/mois sur les 74 autres filières (+ accès illimité écran aux 5 cultures vitrines)
 * - Pass Campagne (seasonal) : 10 audits complets sur la fenêtre de 90 jours (3 mois)
 * - Pack Exploitant (farmer) & Pack Investisseur (investor) : illimité (-1)
 */
export const PLAN_LIMITS: Record<SubscriptionTier, number> = {
  free: 2,
  seasonal: 10,
  farmer: -1,
  investor: -1,
};

function getQuotaWindow(planType: SubscriptionTier): {
  windowStart: Date;
  resetDate: Date;
  windowLabel: UserQuota['windowLabel'];
} {
  const now = new Date();

  if (planType === 'seasonal') {
    const windowStart = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    const resetDate = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
    return { windowStart, resetDate, windowLabel: 'campagne (3 mois)' };
  }

  const windowStart = new Date(now);
  windowStart.setDate(1);
  windowStart.setHours(0, 0, 0, 0);
  const resetDate = new Date(windowStart);
  resetDate.setMonth(resetDate.getMonth() + 1);

  return {
    windowStart,
    resetDate,
    windowLabel: planType === 'free' ? 'mois' : 'illimité',
  };
}

interface StoredSimulationEntry {
  user_id?: string;
  crop?: string;
  cropId?: string;
  created?: string;
  created_at?: string;
}

export const quotaService = {
  async getUserQuota(userId: string): Promise<UserQuota> {
    const isLocalUser =
      !isPocketBaseConfigured ||
      !userId ||
      userId === 'poc-guest' ||
      userId.startsWith('POC-') ||
      userId.startsWith('TEMP-') ||
      userId.startsWith('GUEST-');

    if (isLocalUser) {
      const planType = getSubscriptionTier(pb.authStore.model);
      const { windowStart, resetDate, windowLabel } = getQuotaWindow(planType);
      const localSims = pocStorage.get<StoredSimulationEntry[]>('simulations', []);
      const usedInWindow = localSims.filter((s) => {
        const matchesUser = s.user_id === userId || !userId;
        const createdAt = new Date(s.created || s.created_at || 0).getTime();
        // Les 5 cultures vitrines ne consomment pas le quota gratuit
        const isFreeDemoExempt = planType === 'free' && isShowcaseCrop(s.crop || s.cropId);
        return matchesUser && !isFreeDemoExempt && createdAt >= windowStart.getTime();
      }).length;

      return {
        userId: userId || 'poc-guest',
        simulationsUsed: usedInWindow,
        simulationsLimit: PLAN_LIMITS[planType],
        planType,
        windowLabel,
        resetDate: resetDate.toISOString(),
      };
    }

    try {
      const user = await pb.collection('users').getOne(userId);
      const planType = getSubscriptionTier(user);
      const limit = PLAN_LIMITS[planType];
      const { windowStart, resetDate, windowLabel } = getQuotaWindow(planType);

      const result = await pb.collection('simulations').getList(1, 50, {
        filter: `user_id = "${userId}" && created >= "${windowStart.toISOString()}"`,
      });

      const usedInWindow =
        planType === 'free'
          ? (result.items || []).filter(
              (item) =>
                !isShowcaseCrop(
                  (item as StoredSimulationEntry).crop || (item as StoredSimulationEntry).cropId
                )
            ).length
          : result.totalItems || 0;

      return {
        userId,
        simulationsUsed: usedInWindow,
        simulationsLimit: limit,
        planType,
        windowLabel,
        resetDate: resetDate.toISOString(),
      };
    } catch {
      const planType = getSubscriptionTier(pb.authStore.model);
      const { resetDate, windowLabel } = getQuotaWindow(planType);
      return {
        userId,
        simulationsUsed: 0,
        simulationsLimit: PLAN_LIMITS[planType],
        planType,
        windowLabel,
        resetDate: resetDate.toISOString(),
      };
    }
  },

  async canSimulate(userId: string, cropId?: string): Promise<{ allowed: boolean; reason?: string }> {
    // Les 5 cultures vitrines (Ananas, Maïs, Tomate contre-saison, Anacarde, Poisson-Chat)
    // sont librement testables à l'écran en démonstration.
    if (isShowcaseCrop(cropId)) {
      return { allowed: true };
    }

    const quota = await this.getUserQuota(userId);
    if (quota.simulationsLimit === -1) {
      return { allowed: true };
    }

    if (quota.simulationsUsed >= quota.simulationsLimit) {
      const upgradeHint =
        quota.planType === 'free'
          ? `Limite gratuite de ${quota.simulationsLimit} audits/${quota.windowLabel} atteinte (hors nos 5 cultures vitrines). Passez au Pass Campagne (2 000 FCFA) ou au Pack Exploitant pour continuer.`
          : `Vos ${quota.simulationsLimit} audits du Pass Campagne (${quota.windowLabel}) sont utilisés. Passez au Pack Exploitant pour des simulations illimitées.`;
      return {
        allowed: false,
        reason: upgradeHint,
      };
    }

    return { allowed: true };
  },

  async incrementSimulationCount(_userId: string): Promise<void> {
    void _userId;
    // Calculé dynamiquement depuis les simulations persistées
  },
};
