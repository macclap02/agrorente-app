/**
 * brokerageNetworkService.ts
 * Modèle de couverture "Hub Courtage Bénin & Réseau Partenaires Seniors Agréés".
 * Formule sobre : aucune sur-promesse locale, routage clair selon le pays de livraison,
 * et gestion des candidatures Partenaires Seniors par pays.
 */

import { pb, isPocketBaseConfigured, pocStorage } from '../lib/pocketbase';

export type BrokerageChannelMode = 'direct_hub' | 'partner_network' | 'pan_african_desk';

export interface CountryBrokerageChannel {
  mode: BrokerageChannelMode;
  badge: string;
  headline: string;
  executionSummary: string;
  customsNote: string;
}

export interface SeniorPartnerApplication {
  id?: string;
  reference: string;
  full_name: string;
  country: string;
  city: string;
  profile_role: string;
  years_experience: number;
  phone: string;
  email: string;
  network_summary: string;
  created_at: string;
}

const PARTNER_NETWORK_COUNTRIES = new Set([
  'togo',
  "cote d'ivoire",
  'senegal',
  'burkina faso',
  'mali',
  'niger',
  'cameroun',
  'ghana',
  'gabon',
  'guinee',
  'rd congo',
]);

function normCountry(country?: string): string {
  return (country || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

export function getCountryBrokerageChannel(country?: string): CountryBrokerageChannel {
  const c = normCountry(country);

  if (c === 'benin') {
    return {
      mode: 'direct_hub',
      badge: 'Desk Direct · Bénin',
      headline: 'Accompagnement Desk Bénin (Cabinet AgroRente)',
      executionSummary:
        'Prise en charge directe de l’importation, du dossier d’exonération douanière/TVA (0 %) et de la coordination livraison sur l’ensemble du territoire.',
      customsNote: 'Hub opérationnel Port de Cotonou & accompagnement guichets FNDA / banques locales.',
    };
  }

  if (PARTNER_NETWORK_COUNTRIES.has(c)) {
    return {
      mode: 'partner_network',
      badge: 'Desk Bénin & Partenaires Agréés',
      headline: `Accompagnement Desk Bénin & Partenaires Agréés (${country || 'Afrique'})`,
      executionSummary:
        'Centrale d’achat constructeurs pilotée par le Desk Bénin et coordination locale avec nos partenaires agréés (exonérations douanières, financement local & réception).',
      customsNote:
        'Montage de dossier bancable compatible avec les dispositifs d’exonération machinisme et fonds agricoles nationaux.',
    };
  }

  return {
    mode: 'pan_african_desk',
    badge: 'Desk Pan-Africain',
    headline: `Accompagnement Desk Bénin & Partenaires Agréés (${country || 'Afrique'})`,
    executionSummary:
      'Devis constructeurs FOB/CAF, structuration financière bancable dans votre devise et coordination logistique avec notre réseau panafricain.',
    customsNote:
      'Dossier technique exportable pour solliciter l’exonération fiscale agricole et votre banque locale.',
  };
}

export function generateSeniorPartnerReference(): string {
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  const yr = new Date().getFullYear().toString().slice(-2);
  return `AGRO-SP${yr}-${rand}`;
}

export async function submitSeniorPartnerApplication(
  input: Omit<SeniorPartnerApplication, 'id' | 'reference' | 'created_at'>
): Promise<SeniorPartnerApplication> {
  const record: SeniorPartnerApplication = {
    ...input,
    id: `sp-${Date.now()}`,
    reference: generateSeniorPartnerReference(),
    created_at: new Date().toISOString(),
  };

  const existing = pocStorage.get<SeniorPartnerApplication[]>('senior_partner_applications', []);
  pocStorage.set('senior_partner_applications', [record, ...existing].slice(0, 50));

  if (isPocketBaseConfigured) {
    try {
      await pb.collection('senior_partner_applications').create(record);
    } catch {
      // Déjà sauvegardé localement si la collection n'est pas encore créée côté PocketBase
    }
  }

  return record;
}

export function getSeniorPartnerApplications(): SeniorPartnerApplication[] {
  return pocStorage.get<SeniorPartnerApplication[]>('senior_partner_applications', []);
}
