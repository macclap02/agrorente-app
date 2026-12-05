// Taux de conversion de référence depuis le FCFA (XOF)
const FCFA_TO_EUR_RATE = 655.957;

export type SupportedCurrency = 'FCFA' | 'XOF' | 'XAF' | 'EUR' | 'GHS' | 'GNF' | 'NGN' | 'USD';

interface CurrencyConfig {
  isoCode: string;
  label: string;
  /** Nombre d'unités de cette devise pour 1 FCFA (XOF) */
  rateFromXof: number;
}

const CURRENCY_CONFIGS: Record<SupportedCurrency, CurrencyConfig> = {
  FCFA: { isoCode: 'XOF', label: 'FCFA', rateFromXof: 1 },
  XOF: { isoCode: 'XOF', label: 'FCFA', rateFromXof: 1 },
  XAF: { isoCode: 'XAF', label: 'FCFA (CEMAC)', rateFromXof: 1 },
  EUR: { isoCode: 'EUR', label: 'EUR', rateFromXof: 1 / FCFA_TO_EUR_RATE },
  USD: { isoCode: 'USD', label: 'USD', rateFromXof: 1 / 605 },
  GHS: { isoCode: 'GHS', label: 'GHS', rateFromXof: 1 / 42 },
  GNF: { isoCode: 'GNF', label: 'GNF', rateFromXof: 14.2 },
  NGN: { isoCode: 'NGN', label: 'NGN', rateFromXof: 2.55 },
};

const COUNTRY_CURRENCY_MAP: Record<string, SupportedCurrency> = {
  'bénin': 'XOF',
  'benin': 'XOF',
  'burkina faso': 'XOF',
  "côte d'ivoire": 'XOF',
  "cote d'ivoire": 'XOF',
  'mali': 'XOF',
  'niger': 'XOF',
  'sénégal': 'XOF',
  'senegal': 'XOF',
  'togo': 'XOF',
  'guinée-bissau': 'XOF',
  'guinee-bissau': 'XOF',
  'cameroun': 'XAF',
  'cameroon': 'XAF',
  'gabon': 'XAF',
  'congo': 'XAF',
  'congo-brazzaville': 'XAF',
  'ghana': 'GHS',
  'guinée': 'GNF',
  'guinee': 'GNF',
  'nigeria': 'NGN',
  'nigéria': 'NGN',
};

export function getCurrencyForCountry(country?: string): SupportedCurrency {
  if (!country) return 'XOF';
  const normalized = country.trim().toLowerCase();
  return COUNTRY_CURRENCY_MAP[normalized] || 'XOF';
}

export function convertFromXof(amountXof: number, targetCurrency: SupportedCurrency = 'XOF'): number {
  const safeAmount = Number.isFinite(amountXof) ? amountXof : 0;
  const cfg = CURRENCY_CONFIGS[targetCurrency] || CURRENCY_CONFIGS.XOF;
  return Math.round(safeAmount * cfg.rateFromXof);
}

/**
 * Formate un montant de manière sûre (jamais de RangeError "Invalid currency code : FCFA").
 * Accepte un code devise ('FCFA', 'XOF', 'XAF', 'EUR', 'GHS', 'GNF', 'NGN') ou même un nom de pays.
 */
export const formatCurrency = (
  amount: number,
  currencyOrCountry: SupportedCurrency | string = 'FCFA'
): string => {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const upper = (currencyOrCountry || 'FCFA').toString().trim().toUpperCase() as SupportedCurrency;

  let resolved: SupportedCurrency = 'XOF';
  if (upper in CURRENCY_CONFIGS) {
    resolved = upper;
  } else {
    resolved = getCurrencyForCountry(currencyOrCountry);
  }

  const cfg = CURRENCY_CONFIGS[resolved] || CURRENCY_CONFIGS.XOF;
  const displayAmount = resolved === 'FCFA' || resolved === 'XOF' || resolved === 'XAF'
    ? safeAmount
    : resolved === 'EUR'
      ? safeAmount
      : convertFromXof(safeAmount, resolved);

  try {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: cfg.isoCode,
      maximumFractionDigits: 0,
    }).format(Math.round(displayAmount));
  } catch {
    return `${Math.round(displayAmount).toLocaleString('fr-FR')} ${cfg.label}`;
  }
};

export const convertFcfaToEur = (amountFcfa: number): number => {
  const safeAmount = Number.isFinite(amountFcfa) ? amountFcfa : 0;
  return Math.round(safeAmount / FCFA_TO_EUR_RATE);
};

export const formatAmount = (amountFcfa: number): string => {
  const amountEur = convertFcfaToEur(amountFcfa);
  return `${formatCurrency(amountFcfa, 'XOF')} (${formatCurrency(amountEur, 'EUR')})`;
};

export const extractInvestmentValue = (investment: {
  min: number;
  max: number;
  unit: string;
  currency: string;
}): number => {
  return (investment.min + investment.max) / 2;
};

export const formatYield = (yieldValue: {
  min: number;
  max: number;
  unit: string;
  offSeason?: boolean;
}): string => {
  const average = (yieldValue.min + yieldValue.max) / 2;
  return `${average.toFixed(1)} ${yieldValue.unit}${yieldValue.offSeason ? ' (contre-saison)' : ''}`;
};
