import { pb, isPocketBaseConfigured, pocStorage } from '../lib/pocketbase';
import { getSubscriptionTier } from '../utils/premium';

export interface UserQuota {
  userId: string;
  simulationsUsed: number;
  simulationsLimit: number;
  planType: 'free' | 'seasonal' | 'farmer' | 'investor';
  resetDate: string;
}

const PLAN_LIMITS: Record<UserQuota['planType'], number> = {
  free: 5, // 5 audits/mois en découverte/POC
  seasonal: 10,
  farmer: -1, // illimité
  investor: -1, // illimité
};

function getCurrentMonthBounds() {
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);
  const resetDate = new Date(startOfMonth);
  resetDate.setMonth(resetDate.getMonth() + 1);
  return { startOfMonth, resetDate };
}

export const quotaService = {
  async getUserQuota(userId: string): Promise<UserQuota> {
    const { startOfMonth, resetDate } = getCurrentMonthBounds();
    const isLocalUser =
      !isPocketBaseConfigured ||
      !userId ||
      userId === 'poc-guest' ||
      userId.startsWith('POC-') ||
      userId.startsWith('TEMP-') ||
      userId.startsWith('GUEST-');

    if (isLocalUser) {
      const planType = getSubscriptionTier(pb.authStore.model);
      const localSims = pocStorage.get<any[]>('simulations', []);
      const usedThisMonth = localSims.filter(
        (s) =>
          (s.user_id === userId || !userId) &&
          new Date(s.created || s.created_at || 0).getTime() >= startOfMonth.getTime()
      ).length;

      return {
        userId: userId || 'poc-guest',
        simulationsUsed: usedThisMonth,
        simulationsLimit: PLAN_LIMITS[planType],
        planType,
        resetDate: resetDate.toISOString(),
      };
    }

    try {
      const user = await pb.collection('users').getOne(userId);
      const planType = getSubscriptionTier(user);
      const limit = PLAN_LIMITS[planType];

      const result = await pb.collection('simulations').getList(1, 1, {
        filter: `user_id = "${userId}" && created >= "${startOfMonth.toISOString()}"`,
      });

      return {
        userId,
        simulationsUsed: result.totalItems || 0,
        simulationsLimit: limit,
        planType,
        resetDate: resetDate.toISOString(),
      };
    } catch {
      const planType = getSubscriptionTier(pb.authStore.model);
      return {
        userId,
        simulationsUsed: 0,
        simulationsLimit: PLAN_LIMITS[planType],
        planType,
        resetDate: resetDate.toISOString(),
      };
    }
  },

  async canSimulate(userId: string, cropId?: string): Promise<{ allowed: boolean; reason?: string }> {
    // Culture de démonstration librement testable
    if (cropId === 'ananas' || cropId === 'coton' || cropId === 'mais') {
      return { allowed: true };
    }

    const quota = await this.getUserQuota(userId);
    if (quota.simulationsLimit === -1) {
      return { allowed: true };
    }

    if (quota.simulationsUsed >= quota.simulationsLimit) {
      return {
        allowed: false,
        reason: `Limite de ${quota.simulationsLimit} audits atteinte ce mois-ci. Passez au Pack Exploitant pour des simulations illimitées.`,
      };
    }

    return { allowed: true };
  },

  async incrementSimulationCount(_userId: string): Promise<void> {
    // Calculé dynamiquement depuis les simulations persistées
  },
};
