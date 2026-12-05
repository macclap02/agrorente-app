// src/services/paymentService.ts
import { pb, isPocketBaseConfigured } from '../lib/pocketbase';
import { flutterwaveService, FlutterwavePaymentRequest } from './flutterwaveService';

export type PlanId = 'seasonal' | 'farmer' | 'investor';
export type PaymentProvider = 'cinetpay' | 'flutterwave' | 'auto';

export interface Plan {
  id: PlanId;
  name: string;
  amount: number; // FCFA
  currency: 'XOF';
  description: string;
  durationDays: number;
}

export const PLANS: Record<PlanId, Plan> = {
  seasonal: {
    id: 'seasonal',
    name: 'Pass Campagne',
    amount: 2000,
    currency: 'XOF',
    description: 'Accès 3 mois — idéal pour préparer un cycle de culture',
    durationDays: 90,
  },
  farmer: {
    id: 'farmer',
    name: 'Pack Exploitant',
    amount: 9900,
    currency: 'XOF',
    description: 'Accès annuel — simulations illimitées et exports bancables',
    durationDays: 365,
  },
  investor: {
    id: 'investor',
    name: 'Pack Investisseur',
    amount: 49000,
    currency: 'XOF',
    description: 'Accès annuel complet avec dossiers approfondis et exports Excel/PDF',
    durationDays: 365,
  },
};

const CINETPAY_CONFIG = {
  apikey: import.meta.env.VITE_CINETPAY_APIKEY || '',
  site_id: import.meta.env.VITE_CINETPAY_SITE_ID || '',
  mode: import.meta.env.VITE_CINETPAY_MODE || 'SANDBOX',
  notify_url: import.meta.env.VITE_CINETPAY_NOTIFY_URL || '',
};

let cinetPayLoadPromise: Promise<void> | null = null;

export function loadCinetPaySdk(): Promise<void> {
  if (typeof window !== 'undefined' && (window as any).CinetPay) {
    return Promise.resolve();
  }
  if (cinetPayLoadPromise) return cinetPayLoadPromise;

  cinetPayLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.cinetpay.com/seamless/main.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      cinetPayLoadPromise = null;
      reject(new Error("Impossible de charger le SDK CinetPay (vérifiez votre connexion Internet)."));
    };
    document.body.appendChild(script);
  });

  return cinetPayLoadPromise;
}

export const paymentService = {
  detectBestProvider(countryCode?: string): PaymentProvider {
    if (!countryCode) return 'cinetpay';
    const code = countryCode.toUpperCase();
    const flutterwavePreferred = ['NG', 'GH', 'KE', 'TZ', 'UG', 'ZM', 'RW', 'TG'];
    return flutterwavePreferred.includes(code) ? 'flutterwave' : 'cinetpay';
  },

  /**
   * Initialise le paiement.
   * En mode POC autonome (sans PocketBase configuré ou en DEV local), active une simulation de démonstration.
   */
  async initiatePayment(
    planId: PlanId,
    userId: string,
    options?: {
      provider?: PaymentProvider;
      countryCode?: string;
      phoneNumber?: string;
    }
  ): Promise<void> {
    const plan = PLANS[planId];
    if (!plan) throw new Error(`Plan inconnu : ${planId}`);

    const isPocOrDev =
      import.meta.env.DEV ||
      !isPocketBaseConfigured ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';

    const provider = options?.provider || this.detectBestProvider(options?.countryCode);

    // Mode Démo / POC autonome sans backend PocketBase
    if (isPocOrDev) {
      const mockOrderId = `POC-${Date.now()}`;
      await this.activateSubscription(mockOrderId, planId);
      window.location.href = `${window.location.origin}/payment-success?order=${mockOrderId}&plan=${planId}&provider=${provider}&dev=true&amount=${plan.amount}`;
      return;
    }

    // Mode Production avec PocketBase
    const order = await pb.collection('orders').create({
      user: userId,
      plan_id: planId,
      amount: plan.amount,
      status: 'pending',
      payment_provider: provider,
    });

    const transactionId = `ARF-${order.id.slice(0, 12).toUpperCase()}`;

    await pb.collection('orders').update(order.id, {
      transaction_id: transactionId,
    });

    if (provider === 'flutterwave') {
      return this.initiateFlutterwavePayment(plan, order.id, transactionId, options?.phoneNumber);
    }
    return this.initiateCinetPayPayment(plan, order.id, transactionId);
  },

  async initiateCinetPayPayment(plan: Plan, orderId: string, transactionId: string): Promise<void> {
    if (!CINETPAY_CONFIG.apikey || !CINETPAY_CONFIG.site_id) {
      throw new Error("CinetPay n'est pas encore configuré (VITE_CINETPAY_APIKEY / VITE_CINETPAY_SITE_ID manquants).");
    }

    await loadCinetPaySdk();

    return new Promise((resolve, reject) => {
      if (!(window as any).CinetPay) {
        reject(new Error("Le SDK CinetPay n'est pas disponible."));
        return;
      }

      (window as any).CinetPay.checkout(
        {
          apikey: CINETPAY_CONFIG.apikey,
          site_id: CINETPAY_CONFIG.site_id,
          mode: CINETPAY_CONFIG.mode,
          transaction_id: transactionId,
          amount: plan.amount,
          currency: plan.currency,
          description: plan.description,
          notify_url: CINETPAY_CONFIG.notify_url,
          return_url: `${window.location.origin}/payment-success?order=${orderId}&plan=${plan.id}`,
          close_after_response: true,
          customer_id: orderId,
          customer_email: pb.authStore.model?.email || '',
          customer_name: pb.authStore.model?.name || '',
          channels: 'ALL',
          lang: 'fr',
        },
        {
          onClose: () => resolve(),
          onError: () => reject(new Error('Paiement CinetPay échoué ou annulé.')),
          onSuccess: () => resolve(),
        }
      );
    });
  },

  async initiateFlutterwavePayment(
    plan: Plan,
    orderId: string,
    transactionId: string,
    phoneNumber?: string
  ): Promise<void> {
    const userEmail = pb.authStore.model?.email || '';
    const userName = pb.authStore.model?.name || userEmail.split('@')[0];
    const network = phoneNumber ? flutterwaveService.detectNetworkFromPhone(phoneNumber) : undefined;

    const paymentRequest: FlutterwavePaymentRequest = {
      tx_ref: transactionId,
      amount: plan.amount,
      currency: plan.currency,
      email: userEmail,
      phone_number: phoneNumber || '',
      fullname: userName,
      network,
      meta: {
        order_id: orderId,
        plan_id: plan.id,
        plan_name: plan.name,
        customer_id: pb.authStore.model?.id,
      },
    };

    const response = await flutterwaveService.initiateMobileMoneyPayment(paymentRequest);

    if (response.status === 'success') {
      window.location.href = `${window.location.origin}/payment-success?order=${orderId}&plan=${plan.id}&provider=flutterwave&tx_ref=${transactionId}`;
    } else {
      throw new Error(response.message || 'Échec du paiement Flutterwave');
    }
  },

  /**
   * Active l'abonnement après confirmation.
   * - En mode POC autonome : met à jour le profil local en session (`pb.authStore`).
   * - En mode Production : doit idéalement être confirmé par webhook backend ;
   *   ici on ne tente l'update PocketBase que si un backend réel est configuré et qu'il ne s'agit pas d'un compte local TEMP/POC.
   */
  async activateSubscription(orderId: string, planId: PlanId): Promise<void> {
    const plan = PLANS[planId];
    if (!plan) throw new Error(`Plan invalide : ${planId}`);

    const currentModel = pb.authStore.model;
    if (!currentModel?.id) throw new Error('Non connecté');

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + plan.durationDays);

    const isLocalAccount =
      !isPocketBaseConfigured ||
      String(currentModel.id).startsWith('POC-') ||
      String(currentModel.id).startsWith('TEMP-') ||
      String(currentModel.id).startsWith('GUEST-');

    if (isLocalAccount) {
      const updatedLocal = {
        ...currentModel,
        subscription_tier: planId,
        subscription_expires: expiresAt.toISOString(),
      };
      pb.authStore.save(pb.authStore.token || `poc-token-${Date.now()}`, updatedLocal as any);
      return;
    }

    // Mode PocketBase réel : si un endpoint de vérification backend existe, l'utiliser en priorité
    const paymentApiUrl = (import.meta.env.VITE_PAYMENT_API_URL || '').replace(/\/$/, '');
    if (paymentApiUrl) {
      const res = await fetch(`${paymentApiUrl}/payments/confirm`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${pb.authStore.token}`,
        },
        body: JSON.stringify({ orderId, planId }),
      });
      if (!res.ok) {
        throw new Error("Impossible de confirmer l'abonnement auprès du serveur de paiement.");
      }
      await pb.collection('users').authRefresh();
      return;
    }

    // Fallback PocketBase (uniquement tant que les règles serveur autorisent le webhook/admin)
    await pb.collection('orders').update(orderId, { status: 'completed' });
    await pb.collection('users').authRefresh();
  },

  isSubscriptionActive(user: any): boolean {
    if (!user) return false;
    const tier = (user.subscription_tier || '').toLowerCase();
    if (!tier || tier === 'free') return false;
    if (!user.subscription_expires) return true;
    return new Date(user.subscription_expires) > new Date();
  },

  getPaymentMethodsForCountry(countryCode: string): {
    country: string;
    currency: string;
    providers: { id: PaymentProvider; name: string; networks: string[] }[];
  } {
    const code = countryCode.toUpperCase();
    const flutterwaveCountry = flutterwaveService.getCountryConfig(code);
    const providers: { id: PaymentProvider; name: string; networks: string[] }[] = [];

    const mapNetworkLabel = (p: string) =>
      p === 'mtn'
        ? 'MTN Mobile Money'
        : p === 'orange'
        ? 'Orange Money'
        : p === 'moov'
        ? 'Moov Money'
        : p === 'wave'
        ? 'Wave'
        : p === 'airtel'
        ? 'Airtel Money'
        : p === 'mpesa'
        ? 'M-Pesa'
        : p === 'tmoney'
        ? 'TMoney'
        : p === 'vodafone'
        ? 'Vodafone Cash'
        : p === 'bank_transfer'
        ? 'Virement Bancaire'
        : p;

    const uemoaCountries = ['BJ', 'BF', 'CI', 'ML', 'NE', 'SN', 'TG'];
    if (uemoaCountries.includes(code)) {
      providers.push({
        id: 'cinetpay',
        name: 'CinetPay (Mobile Money)',
        networks: flutterwaveCountry?.providers?.map(mapNetworkLabel) || ['Mobile Money'],
      });
    }

    if (flutterwaveCountry?.isActive) {
      providers.push({
        id: 'flutterwave',
        name: 'Flutterwave (Mobile Money / Carte)',
        networks: flutterwaveCountry.providers.map(mapNetworkLabel),
      });
    }

    return {
      country: flutterwaveCountry?.countryName || code,
      currency: flutterwaveCountry?.currency || 'XOF',
      providers,
    };
  },

  getFlutterwaveService() {
    return flutterwaveService;
  },
};
