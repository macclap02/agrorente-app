// project/src/utils/premium.ts
import type { AuthModel } from 'pocketbase';

const PREMIUM_TIERS = new Set(['seasonal', 'premium', 'pro', 'farmer', 'investor', 'admin']);

/**
 * Vérifie si l'utilisateur dispose d'un abonnement payant actif (non expiré).
 * Inclut le Pass Campagne ('seasonal'), le Pack Exploitant ('farmer') et le Pack Investisseur ('investor').
 */
export function isPremium(user: AuthModel | null | undefined): boolean {
  if (!user) return false;
  const tier = (user.subscription_tier || user.role || '').toString().toLowerCase().trim();
  if (!PREMIUM_TIERS.has(tier)) return false;

  if (user.subscription_expires) {
    const expiry = new Date(user.subscription_expires);
    if (!Number.isNaN(expiry.getTime()) && expiry.getTime() <= Date.now()) {
      return false;
    }
  }
  return true;
}

/**
 * Niveau d'abonnement normalisé.
 */
export function getSubscriptionTier(user: AuthModel | null | undefined): 'free' | 'seasonal' | 'farmer' | 'investor' {
  if (!isPremium(user)) return 'free';
  const tier = (user?.subscription_tier || user?.role || '').toString().toLowerCase().trim();
  if (tier === 'investor' || tier === 'admin') return 'investor';
  if (tier === 'farmer' || tier === 'premium' || tier === 'pro') return 'farmer';
  if (tier === 'seasonal') return 'seasonal';
  return 'free';
}

/**
 * Politique Freemium AgroRente v2 :
 * Les fiches agronomiques de base sont librement accessibles (acquisition & SEO).
 * Les audits financiers avancés, exports bancables et dossiers experts restent réservés aux abonnés.
 */
export function canViewCropBasic(_cropId: string, _user: AuthModel | null | undefined): boolean {
  void _cropId;
  void _user;
  return true;
}

export const canViewCropFull = canViewCropBasic;

/**
 * Accès aux détails analytiques avancés (Audit Expert, Business Plan, Exports).
 */
export function canViewAnalyticalDetails(user: AuthModel | null | undefined): boolean {
  return isPremium(user);
}

/**
 * Nombre maximal de parcelles enregistrables :
 * - 1 parcelle en compte gratuit
 * - Illimité dès le Pass Campagne (seasonal) et au-dessus
 */
export function getMaxParcels(user: AuthModel | null | undefined): number {
  return getSubscriptionTier(user) === 'free' ? 1 : Infinity;
}

/**
 * Le Coffre Patrimonial (PIN 6 chiffres) et le Protocole Notaire / Transmission
 * sont réservés au Pack Exploitant (farmer) et au Pack Investisseur (investor).
 * Exclus du compte gratuit et du Pass Campagne (2 000 FCFA).
 */
export function canUsePatrimonialVault(user: AuthModel | null | undefined): boolean {
  const tier = getSubscriptionTier(user);
  return tier === 'farmer' || tier === 'investor';
}
