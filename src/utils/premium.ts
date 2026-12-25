// project/src/utils/premium.ts
import type { AuthModel } from 'pocketbase';
import { isShowcaseCrop } from '../data/freeCrops';

const PREMIUM_TIERS = new Set(['seasonal', 'premium', 'pro', 'farmer', 'investor', 'admin']);

export type SubscriptionTier = 'free' | 'seasonal' | 'farmer' | 'investor';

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
export function getSubscriptionTier(user: AuthModel | null | undefined): SubscriptionTier {
  if (!isPremium(user)) return 'free';
  const tier = (user?.subscription_tier || user?.role || '').toString().toLowerCase().trim();
  if (tier === 'investor' || tier === 'admin') return 'investor';
  if (tier === 'farmer' || tier === 'premium' || tier === 'pro') return 'farmer';
  if (tier === 'seasonal') return 'seasonal';
  return 'free';
}

/**
 * Politique Freemium AgroRente v3 :
 * - Les fiches agronomiques & agroécologiques de base sont librement accessibles (acquisition & SEO).
 * - Les 5 cultures vitrines (FREE_CROPS) débloquent intégralement l'analyse financière (CAPEX + 5 ans) en démo.
 * - Les 74 autres filières, les exports bancables (PDF / Excel) et le Coffre Patrimonial sont graduellement débloqués par palier.
 */
export function canViewCropBasic(_cropId: string, _user: AuthModel | null | undefined): boolean {
  void _cropId;
  void _user;
  return true;
}

export const canViewCropFull = canViewCropBasic;

/**
 * Accès global aux détails analytiques avancés (toutes les 79 filières).
 */
export function canViewAnalyticalDetails(user: AuthModel | null | undefined): boolean {
  return isPremium(user);
}

/**
 * Accès à la structure financière (CAPEX + projection 5 ans) sur une fiche culture donnée :
 * - Gratuit sur les 5 cultures vitrines (démo complète)
 * - Débloqué sur l'ensemble du catalogue dès le Pass Campagne
 */
export function canViewCropFinancials(
  cropId: string | null | undefined,
  user: AuthModel | null | undefined
): boolean {
  return isShowcaseCrop(cropId) || canViewAnalyticalDetails(user);
}

/**
 * Export du Business Plan Bancable PDF (9 sections) :
 * Débloqué dès le Pass Campagne (seasonal), Pack Exploitant (farmer) et Pack Investisseur (investor).
 */
export function canExportPDF(user: AuthModel | null | undefined): boolean {
  const tier = getSubscriptionTier(user);
  return tier === 'seasonal' || tier === 'farmer' || tier === 'investor';
}

/**
 * Export du Passeport Programme National PDF (FNDA / MIFA / DER / FIRCA) :
 * Aligné sur l'accès PDF bancable (Pass Campagne et supérieur).
 */
export function canExportNationalPassport(user: AuthModel | null | undefined): boolean {
  return canExportPDF(user);
}

/**
 * Export du Classeur Excel Financier dynamique (7 onglets) :
 * Réservé au Pack Investisseur (investor).
 */
export function canExportExcel(user: AuthModel | null | undefined): boolean {
  return getSubscriptionTier(user) === 'investor';
}

/**
 * Accès aux fonctionnalités Coopératives & Groupements :
 * Pack Exploitant (farmer) et Pack Investisseur (investor).
 */
export function canUseCooperativeHub(user: AuthModel | null | undefined): boolean {
  const tier = getSubscriptionTier(user);
  return tier === 'farmer' || tier === 'investor';
}

/**
 * Stress-tests avancés Monte-Carlo & Gouvernance Diaspora dédiée :
 * Pack Investisseur (investor).
 */
export function canAccessInvestorAnalytics(user: AuthModel | null | undefined): boolean {
  return getSubscriptionTier(user) === 'investor';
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

export { isShowcaseCrop };
