// src/services/flutterwaveService.ts
// Intégration Flutterwave côté client SÉCURISÉE.
// IMPORTANT : Aucune clé secrète (FLWSECK_*) ne doit JAMAIS résider dans le bundle navigateur.
// Toutes les opérations signées (charge Mobile Money, vérification transaction, remboursement, webhook)
// doivent passer par un endpoint backend sécurisé configuré via VITE_PAYMENT_API_URL.

export interface FlutterwavePublicConfig {
  publicKey: string;
  paymentApiUrl: string;
  sandbox: boolean;
}

const FLUTTERWAVE_CONFIG: FlutterwavePublicConfig = {
  publicKey: import.meta.env.VITE_FLUTTERWAVE_PUBLIC_KEY || '',
  paymentApiUrl: (import.meta.env.VITE_PAYMENT_API_URL || '').replace(/\/$/, ''),
  sandbox: import.meta.env.VITE_FLUTTERWAVE_SANDBOX !== 'false',
};

export type MobileMoneyProvider =
  | 'mpesa'
  | 'mtn'
  | 'orange'
  | 'airtel'
  | 'wave'
  | 'moov'
  | 'tmoney'
  | 'free'
  | 'vodafone'
  | 'tigo'
  | 'bank_transfer';

export interface CountryConfig {
  countryCode: string;
  countryName: string;
  currency: string;
  phoneCode: string;
  providers: MobileMoneyProvider[];
  isActive: boolean;
}

export const FLUTTERWAVE_COUNTRIES: CountryConfig[] = [
  { countryCode: 'BJ', countryName: 'Bénin', currency: 'XOF', phoneCode: '+229', providers: ['mtn', 'moov'], isActive: true },
  { countryCode: 'BF', countryName: 'Burkina Faso', currency: 'XOF', phoneCode: '+226', providers: ['orange', 'moov', 'airtel'], isActive: true },
  { countryCode: 'CI', countryName: "Côte d'Ivoire", currency: 'XOF', phoneCode: '+225', providers: ['orange', 'moov', 'mtn', 'wave'], isActive: true },
  { countryCode: 'ML', countryName: 'Mali', currency: 'XOF', phoneCode: '+223', providers: ['orange', 'moov', 'mtn'], isActive: true },
  { countryCode: 'NE', countryName: 'Niger', currency: 'XOF', phoneCode: '+227', providers: ['airtel', 'moov', 'mtn'], isActive: true },
  { countryCode: 'SN', countryName: 'Sénégal', currency: 'XOF', phoneCode: '+221', providers: ['orange', 'free', 'wave', 'airtel'], isActive: true },
  { countryCode: 'TG', countryName: 'Togo', currency: 'XOF', phoneCode: '+228', providers: ['moov', 'tmoney'], isActive: true },
  { countryCode: 'CM', countryName: 'Cameroun', currency: 'XAF', phoneCode: '+237', providers: ['mtn', 'orange'], isActive: true },
  { countryCode: 'GA', countryName: 'Gabon', currency: 'XAF', phoneCode: '+241', providers: ['airtel', 'moov'], isActive: true },
  { countryCode: 'CG', countryName: 'Congo-Brazzaville', currency: 'XAF', phoneCode: '+242', providers: ['mtn', 'airtel'], isActive: true },
  { countryCode: 'NG', countryName: 'Nigeria', currency: 'NGN', phoneCode: '+234', providers: ['bank_transfer'], isActive: true },
  { countryCode: 'GH', countryName: 'Ghana', currency: 'GHS', phoneCode: '+233', providers: ['mtn', 'vodafone', 'airtel', 'tigo'], isActive: true },
  { countryCode: 'KE', countryName: 'Kenya', currency: 'KES', phoneCode: '+254', providers: ['mpesa', 'airtel'], isActive: true },
  { countryCode: 'TZ', countryName: 'Tanzanie', currency: 'TZS', phoneCode: '+255', providers: ['mpesa', 'tigo', 'airtel'], isActive: true },
  { countryCode: 'UG', countryName: 'Ouganda', currency: 'UGX', phoneCode: '+256', providers: ['mtn', 'airtel'], isActive: true },
  { countryCode: 'ZM', countryName: 'Zambie', currency: 'ZMW', phoneCode: '+260', providers: ['mtn', 'airtel'], isActive: true },
  { countryCode: 'RW', countryName: 'Rwanda', currency: 'RWF', phoneCode: '+250', providers: ['mtn', 'airtel'], isActive: true },
];

export interface FlutterwavePaymentRequest {
  phone_number: string;
  amount: number;
  currency: string;
  email: string;
  tx_ref: string;
  fullname?: string;
  network?: MobileMoneyProvider;
  meta?: Record<string, unknown>;
}

export interface FlutterwavePaymentResponse {
  status: string;
  message: string;
  data?: {
    id: number;
    tx_ref: string;
    flw_ref: string;
    amount: number;
    currency: string;
    charged_amount: number;
    status: string;
    payment_type: string;
    customer: {
      email: string;
      phone_number: string;
      name: string;
    };
    transaction_id?: number;
  };
}

export interface FlutterwaveWebhookPayload {
  event: string;
  data: {
    id: number;
    tx_ref: string;
    flw_ref: string;
    amount: number;
    currency: string;
    charged_amount: number;
    status: 'successful' | 'failed' | 'pending';
    payment_type: string;
    created_at: string;
    customer: {
      email: string;
      phone_number: string;
      name: string;
    };
  };
}

export const flutterwaveService = {
  isBackendProxyConfigured(): boolean {
    return Boolean(FLUTTERWAVE_CONFIG.paymentApiUrl);
  },

  /**
   * Initialise un paiement Mobile Money via le proxy backend sécurisé (jamais directement avec une clé secrète client).
   */
  async initiateMobileMoneyPayment(
    request: FlutterwavePaymentRequest
  ): Promise<FlutterwavePaymentResponse> {
    if (!FLUTTERWAVE_CONFIG.paymentApiUrl) {
      throw new Error(
        "Le proxy backend de paiement (VITE_PAYMENT_API_URL) n'est pas configuré. Les paiements Flutterwave nécessitent un serveur backend sécurisé."
      );
    }

    const {
      phone_number,
      amount,
      currency,
      email,
      tx_ref,
      fullname = email.split('@')[0],
      network,
      meta = {},
    } = request;

    const detectedNetwork = network || this.detectNetworkFromPhone(phone_number);

    const response = await fetch(`${FLUTTERWAVE_CONFIG.paymentApiUrl}/payments/flutterwave/charge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tx_ref,
        amount,
        currency,
        email,
        phone_number,
        fullname,
        network: detectedNetwork,
        payment_type: 'mobilemoney',
        meta: { ...meta, source: 'agrorente_africa', network: detectedNetwork },
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || `Erreur proxy paiement Flutterwave (${response.status})`);
    }

    return response.json();
  },

  detectNetworkFromPhone(phoneNumber: string): MobileMoneyProvider {
    const cleanPhone = phoneNumber.replace(/\s+/g, '').replace(/^\+/, '');
    const prefixes: Record<string, MobileMoneyProvider> = {
      '22997': 'mtn', '22996': 'mtn', '22998': 'mtn',
      '22990': 'moov', '22991': 'moov', '22994': 'moov', '22995': 'moov',
      '22890': 'moov', '22891': 'moov', '22896': 'moov', '22897': 'moov',
      '22870': 'tmoney', '22871': 'tmoney', '22872': 'tmoney', '22879': 'tmoney',
      '22507': 'orange', '22508': 'orange', '22509': 'orange',
      '22501': 'moov', '22502': 'moov', '22503': 'moov',
      '22505': 'mtn', '22506': 'mtn',
      '22177': 'orange', '22178': 'orange',
      '22176': 'free', '22175': 'free',
      '22170': 'wave', '22171': 'wave',
      '2547': 'mpesa', '2541': 'mpesa',
      '25473': 'airtel', '25478': 'airtel',
      '23324': 'mtn', '23325': 'mtn', '23354': 'mtn', '23355': 'mtn',
      '23320': 'vodafone', '23350': 'vodafone',
    };

    for (let len = 5; len >= 3; len--) {
      const prefix = cleanPhone.substring(0, len);
      if (prefixes[prefix]) return prefixes[prefix];
    }
    return 'mtn';
  },

  async verifyTransaction(txRef: string): Promise<FlutterwavePaymentResponse> {
    if (!FLUTTERWAVE_CONFIG.paymentApiUrl) {
      throw new Error("Vérification Flutterwave indisponible sans proxy backend (VITE_PAYMENT_API_URL).");
    }
    const response = await fetch(
      `${FLUTTERWAVE_CONFIG.paymentApiUrl}/payments/flutterwave/verify?tx_ref=${encodeURIComponent(txRef)}`
    );
    if (!response.ok) {
      throw new Error(`Échec de vérification de transaction (${response.status})`);
    }
    return response.json();
  },

  async refundTransaction(transactionId: string, amount?: number): Promise<FlutterwavePaymentResponse> {
    if (!FLUTTERWAVE_CONFIG.paymentApiUrl) {
      throw new Error("Remboursement indisponible côté client : utilisez le backend sécurisé.");
    }
    const response = await fetch(
      `${FLUTTERWAVE_CONFIG.paymentApiUrl}/payments/flutterwave/refund`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactionId, ...(amount ? { amount } : {}) }),
      }
    );
    if (!response.ok) {
      throw new Error(`Échec de remboursement (${response.status})`);
    }
    return response.json();
  },

  getActiveCountries(): CountryConfig[] {
    return FLUTTERWAVE_COUNTRIES.filter((c) => c.isActive);
  },

  getCountryConfig(countryCode: string): CountryConfig | undefined {
    return FLUTTERWAVE_COUNTRIES.find((c) => c.countryCode === countryCode.toUpperCase());
  },

  isProviderSupported(countryCode: string, provider: MobileMoneyProvider): boolean {
    const country = this.getCountryConfig(countryCode);
    return country ? country.providers.includes(provider) : false;
  },

  /**
   * La vérification de signature webhook DOIT être exécutée côté serveur uniquement.
   * Retourne toujours false côté navigateur pour empêcher toute validation factice.
   */
  verifyWebhookSignature(_payload: string, _signature: string): boolean {
    return false;
  },
};

export default flutterwaveService;
