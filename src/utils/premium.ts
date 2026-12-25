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
 * Politique Freemium AgroRente v4 (Acquisition + Anti-Broutage + Qualification Courtage) :
 * - Gratuit : 79 fiches agronomiques, 5 cultures vitrines complètes, Studio Parcellage, Annuaire en lecture seule (contacts directs masqués anti-scraping).
 * - Pass Campagne (2 000 FCFA / 3 mois) : 79 filières débloquées, 10 audits/90j, Export PDF Bancable, demandes de devis tracées (3/mois max). Exclu du Courtage Machinisme & du Coffre Patrimonial.
 * - Pack Exploitant (9 900 FCFA / an) : Audits illimités, Coffre Patrimonial PIN & Notaire, Hub Coopératives, contacts directs annuaire, Simulateur Machinisme & Froid + Courtage (avec parcelle qualifiée).
 * - Pack Investisseur (49 000 FCFA / an) : Excel 7 onglets, Stress-tests VaR 95 %, Gouvernance Diaspora, Courtage Prioritaire & Proforma Constructeur.
 */
export function canViewCropBasic(_cropId: string, _user: AuthModel | null | undefined): boolean {
  void _cropId;
  void _user;
  return true;
}

export const canViewCropFull = canViewCropBasic;

export function canViewAnalyticalDetails(user: AuthModel | null | undefined): boolean {
  return isPremium(user);
}

export function canViewCropFinancials(
  cropId: string | null | undefined,
  user: AuthModel | null | undefined
): boolean {
  return isShowcaseCrop(cropId) || canViewAnalyticalDetails(user);
}

export function canExportPDF(user: AuthModel | null | undefined): boolean {
  const tier = getSubscriptionTier(user);
  return tier === 'seasonal' || tier === 'farmer' || tier === 'investor';
}

export function canExportNationalPassport(user: AuthModel | null | undefined): boolean {
  return canExportPDF(user);
}

export function canExportExcel(user: AuthModel | null | undefined): boolean {
  return getSubscriptionTier(user) === 'investor';
}

export function canUseCooperativeHub(user: AuthModel | null | undefined): boolean {
  const tier = getSubscriptionTier(user);
  return tier === 'farmer' || tier === 'investor';
}

export function canAccessInvestorAnalytics(user: AuthModel | null | undefined): boolean {
  return getSubscriptionTier(user) === 'investor';
}

/**
 * Accès aux coordonnées directes (WhatsApp / Téléphone) dans l'Annuaire :
 * Masquées aux visiteurs gratuits/anonymes pour empêcher le scraping et le broutage.
 * Débloquées dès le Pack Exploitant (farmer) et Pack Investisseur (investor).
 */
export function canAccessDirectDirectoryContacts(user: AuthModel | null | undefined): boolean {
  const tier = getSubscriptionTier(user);
  return tier === 'farmer' || tier === 'investor';
}

/**
 * Envoi d'une demande de devis B2B tracée à un partenaire de l'Annuaire :
 * Réservé aux abonnés authentifiés (dès Pass Campagne) pour éliminer le spam anonyme.
 */
export function canSubmitPartnerLead(user: AuthModel | null | undefined): boolean {
  return isPremium(user);
}

/**
 * Accès au Simulateur de Mécanisation / Froid & au Courtage Équipements (Hürlimann, Iseki, Purever) :
 * Strictement exclu du Gratuit et du Pass Campagne (2 000 FCFA) afin d'isoler les porteurs sérieux
 * et protéger la crédibilité du Desk Courtage auprès des constructeurs et institutions de leasing.
 */
export function canAccessMachineryBrokerage(user: AuthModel | null | undefined): boolean {
  const tier = getSubscriptionTier(user);
  return tier === 'farmer' || tier === 'investor';
}

export function getMaxParcels(user: AuthModel | null | undefined): number {
  return getSubscriptionTier(user) === 'free' ? 1 : Infinity;
}

export function canUsePatrimonialVault(user: AuthModel | null | undefined): boolean {
  const tier = getSubscriptionTier(user);
  return tier === 'farmer' || tier === 'investor';
}

export { isShowcaseCrop };
