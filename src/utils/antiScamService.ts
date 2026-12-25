/**
 * antiScamService.ts
 * Bouclier Anti-Broutage & Sécurité Confiance AgroRente Africa :
 * 1. Détection heuristique de textes/annonces frauduleux (arnaques aux frais d'avance / faux crédits).
 * 2. Rate-limiting anti-spam sur devis B2B, demandes courtage, candidatures & signalements.
 * 3. Registre d'intégrité des documents & références officielles (AGRO-BRK, AGRO-SP, AGRO-DOC, AGRO-PASS).
 * 4. Signalement d'abus / usurpation d'identité.
 */

import { pb, isPocketBaseConfigured, pocStorage } from '../lib/pocketbase';

export const ANTI_SCAM_CHARTER = {
  title: 'Protection Anti-Arnaque AgroRente Africa',
  headline:
    'AgroRente ne demande JAMAIS de frais de dossier, d’avance ou de déblocage de subvention sur un numéro Mobile Money personnel.',
  rules: [
    'Ne versez jamais d’argent à un intermédiaire sur WhatsApp pour « accélérer » un crédit FNDA, MIFA, DER ou une livraison de tracteur.',
    'Toute proforma officielle de matériel agricole est émise exclusivement après vérification d’identité (KYC) par le Desk Courtage AgroRente.',
    'Vérifiez toujours une référence dossier (AGRO-BRK / AGRO-SP / AGRO-DOC) sur notre page officielle de vérification avant tout virement.',
  ],
};

const SCAM_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  {
    pattern: /(frais\s+de\s+dossier|frais\s+de\s+deblocage|deblocage\s+immediat)/i,
    reason: 'Mention de frais de dossier / déblocage typique des arnaques aux frais d’avance',
  },
  {
    pattern: /(credit\s+express|pret\s+100\s*%|sans\s+garantie.*24h|subvention\s+garantie)/i,
    reason: 'Promesse financière irréaliste (crédit express ou subvention garantie)',
  },
  {
    pattern: /(western\s*union|money\s*gram|ria\s+transfer|envoyer\s+sur\s+mon\s+momo|depot\s+sur\s+mon\s+numero)/i,
    reason: 'Demande de transfert sur canal personnel non traçable',
  },
  {
    pattern: /(tracteur.*-(60|70|80|90)\s*%|vente\s+urgente.*moitie\s+prix)/i,
    reason: 'Offre de matériel agricole à prix anormalement bas',
  },
];

function normalizeForScan(text: string): string {
  return (text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export interface ScamScanResult {
  flagged: boolean;
  reasons: string[];
}

export function detectSuspiciousContent(text: string): ScamScanResult {
  const norm = normalizeForScan(text);
  const reasons: string[] = [];
  for (const rule of SCAM_PATTERNS) {
    if (rule.pattern.test(norm)) {
      reasons.push(rule.reason);
    }
  }
  return { flagged: reasons.length > 0, reasons };
}

export type RateLimitBucket = 'partner_lead' | 'brokerage' | 'senior_partner' | 'abuse_report' | 'org_register';

interface RateLimitCheck {
  allowed: boolean;
  remaining: number;
  retryAfterMinutes: number;
}

export function checkActionRateLimit(
  bucket: RateLimitBucket,
  maxPerWindow: number,
  windowMs = 24 * 60 * 60 * 1000
): RateLimitCheck {
  const key = `ratelimit_${bucket}`;
  const now = Date.now();
  const timestamps = pocStorage
    .get<number[]>(key, [])
    .filter((ts) => typeof ts === 'number' && now - ts < windowMs);

  if (timestamps.length >= maxPerWindow) {
    const oldest = Math.min(...timestamps);
    const retryAfterMinutes = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 60000));
    return { allowed: false, remaining: 0, retryAfterMinutes };
  }

  return {
    allowed: true,
    remaining: Math.max(0, maxPerWindow - timestamps.length),
    retryAfterMinutes: 0,
  };
}

export function recordRateLimitedAction(
  bucket: RateLimitBucket,
  windowMs = 24 * 60 * 60 * 1000
): void {
  const key = `ratelimit_${bucket}`;
  const now = Date.now();
  const timestamps = pocStorage
    .get<number[]>(key, [])
    .filter((ts) => typeof ts === 'number' && now - ts < windowMs);
  pocStorage.set(key, [...timestamps, now]);
}

export interface DocumentIntegrityRecord {
  code: string;
  kind: 'BUSINESS_PLAN_PDF' | 'NATIONAL_PASSPORT_PDF';
  cropName: string;
  country: string;
  areaHa: number;
  issuedAt: string;
}

/**
 * Génère une empreinte horodatée unique pour chaque PDF bancable / Passeport exporté
 * afin d'empêcher la falsification de documents et de permettre leur contrôle sur /verify.
 */
export function registerExportedDocumentCode(
  kind: DocumentIntegrityRecord['kind'],
  meta: { cropName: string; country: string; areaHa: number }
): string {
  const prefix = kind === 'NATIONAL_PASSPORT_PDF' ? 'PASS' : 'DOC';
  const yr = new Date().getFullYear().toString().slice(-2);
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  const code = `AGRO-${prefix}${yr}-${rand}`;

  const rec: DocumentIntegrityRecord = {
    code,
    kind,
    cropName: meta.cropName,
    country: meta.country,
    areaHa: meta.areaHa,
    issuedAt: new Date().toISOString(),
  };

  const prev = pocStorage.get<DocumentIntegrityRecord[]>('doc_integrity_registry', []);
  pocStorage.set('doc_integrity_registry', [rec, ...prev].slice(0, 100));
  return code;
}

export interface ReferenceVerificationResult {
  status: 'verified_local' | 'valid_format_unregistered' | 'invalid';
  category?: 'Courtage Matériel' | 'Partenaire Senior' | 'Business Plan PDF' | 'Passeport Financement PDF';
  summary: string;
  details?: Record<string, string>;
}

export function verifyOfficialReference(rawCode: string): ReferenceVerificationResult {
  const code = (rawCode || '').trim().toUpperCase();
  if (!code) {
    return { status: 'invalid', summary: 'Veuillez saisir un code de référence AgroRente.' };
  }

  // 1. Vérifier dans les documents PDF émis
  const docs = pocStorage.get<DocumentIntegrityRecord[]>('doc_integrity_registry', []);
  const foundDoc = docs.find((d) => d.code.toUpperCase() === code);
  if (foundDoc) {
    return {
      status: 'verified_local',
      category: foundDoc.kind === 'NATIONAL_PASSPORT_PDF' ? 'Passeport Financement PDF' : 'Business Plan PDF',
      summary: 'Document authentifié (simulation déclarative générée sur AgroRente Africa).',
      details: {
        Filière: foundDoc.cropName,
        Pays: foundDoc.country,
        Surface: `${foundDoc.areaHa} ha`,
        'Émis le': new Date(foundDoc.issuedAt).toLocaleDateString('fr-FR'),
      },
    };
  }

  // 2. Vérifier dans les dossiers de courtage matériel
  const brokerage = pocStorage.get<Array<{ reference?: string; equipment_name?: string; delivery_country?: string; created_at?: string }>>('brokerage_requests', []);
  const foundBrk = brokerage.find((b) => (b.reference || '').toUpperCase() === code);
  if (foundBrk) {
    return {
      status: 'verified_local',
      category: 'Courtage Matériel',
      summary: 'Dossier de courtage matériel reconnu dans votre historique AgroRente.',
      details: {
        Équipement: foundBrk.equipment_name || 'Matériel agricole',
        Destination: foundBrk.delivery_country || 'Afrique',
        'Créé le': foundBrk.created_at ? new Date(foundBrk.created_at).toLocaleDateString('fr-FR') : 'Récent',
      },
    };
  }

  // 3. Vérifier dans les candidatures Partenaires Seniors
  const seniors = pocStorage.get<Array<{ reference?: string; full_name?: string; country?: string; created_at?: string }>>('senior_partner_applications', []);
  const foundSp = seniors.find((s) => (s.reference || '').toUpperCase() === code);
  if (foundSp) {
    return {
      status: 'verified_local',
      category: 'Partenaire Senior',
      summary: 'Référence de dossier Partenaire Senior enregistrée (en cours de qualification KYC).',
      details: {
        Candidat: foundSp.full_name || 'Partenaire',
        Pays: foundSp.country || 'Afrique',
        'Déposé le': foundSp.created_at ? new Date(foundSp.created_at).toLocaleDateString('fr-FR') : 'Récent',
      },
    };
  }

  // 4. Contrôle de format officiel (dossiers créés sur un autre appareil ou serveur central)
  if (/^AGRO-(BRK|BR)\d{2}-[A-Z0-9]{4,8}$/.test(code) || /^AGR-\d{4}-[A-Z0-9]{4,8}$/.test(code)) {
    return {
      status: 'valid_format_unregistered',
      category: 'Courtage Matériel',
      summary:
        'Format de référence Courtage valide mais non trouvé sur cet appareil. Exigez toujours un appel de confirmation du Desk Officiel AgroRente avant tout versement.',
    };
  }
  if (/^AGRO-SP\d{2}-[A-Z0-9]{4,8}$/.test(code)) {
    return {
      status: 'valid_format_unregistered',
      category: 'Partenaire Senior',
      summary:
        'Format de candidature Partenaire Senior valide. Une candidature ne vaut PAS mandat : aucun partenaire n’est autorisé à encaisser sur compte personnel.',
    };
  }
  if (/^AGRO-(DOC|PASS)\d{2}-[A-Z0-9]{4,8}$/.test(code)) {
    return {
      status: 'valid_format_unregistered',
      category: code.includes('PASS') ? 'Passeport Financement PDF' : 'Business Plan PDF',
      summary:
        'Format d’empreinte document AgroRente valide. Rappel : un Business Plan AgroRente est une simulation déclarative et ne constitue jamais une garantie d’investissement ni un appel de fonds.',
    };
  }

  return {
    status: 'invalid',
    summary:
      'Code non reconnu par AgroRente Africa. Méfiez-vous si un tiers utilise cette référence pour vous réclamer de l’argent.',
  };
}

export interface AbuseReportPayload {
  id?: string;
  target_type: 'organization' | 'person_impersonation' | 'fake_document' | 'other';
  target_name: string;
  target_id?: string;
  reason: string;
  reporter_contact?: string;
  created_at?: string;
}

export async function submitAbuseReport(payload: AbuseReportPayload): Promise<AbuseReportPayload> {
  const saved: AbuseReportPayload = {
    ...payload,
    id: `rep-${Date.now()}`,
    created_at: new Date().toISOString(),
  };

  const prev = pocStorage.get<AbuseReportPayload[]>('abuse_reports', []);
  pocStorage.set('abuse_reports', [saved, ...prev].slice(0, 50));
  recordRateLimitedAction('abuse_report');

  if (isPocketBaseConfigured) {
    try {
      await pb.collection('abuse_reports').create(saved);
    } catch {
      // Déjà consigné localement
    }
  }

  return saved;
}
