/**
 * vaultService.ts
 * Sécurité du Coffre Patrimonial (Code PIN 6 chiffres hashé SHA-256),
 * Protocole Notaire / Transmission (code révocable + accès lecture seule + journal d'accès),
 * et génération du Dossier de Transmission Notarial (PDF).
 */

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { pb, isPocketBaseConfigured } from '../lib/pocketbase';
import type {
  LandParcel,
  PatrimonialVaultConfig,
  SavedProjection,
  TransmissionAccessLog,
} from '../types/workspace';

const VAULT_STORAGE_PREFIX = 'agrorente_vault_v1_';
const VAULT_EMAIL_INDEX_KEY = 'agrorente_vault_email_index_v1';

async function sha256Hex(text: string): Promise<string> {
  const encoded = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function randomHex(bytes = 12): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Génère un Code de Récupération lisible (ex. AGRO-7K4M-9P2X-3Q8N),
 * sans caractères ambigus (0/O, 1/I/L).
 */
export function generateReadableRecoveryCode(): string {
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const randBytes = new Uint8Array(12);
  crypto.getRandomValues(randBytes);
  const chars = Array.from(randBytes, (b) => alphabet[b % alphabet.length]);
  return `AGRO-${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}-${chars.slice(8, 12).join('')}`;
}

function readLocalVault(userId: string): PatrimonialVaultConfig | null {
  try {
    const raw = localStorage.getItem(VAULT_STORAGE_PREFIX + userId);
    return raw ? (JSON.parse(raw) as PatrimonialVaultConfig) : null;
  } catch {
    return null;
  }
}

function writeLocalVault(config: PatrimonialVaultConfig): void {
  try {
    localStorage.setItem(VAULT_STORAGE_PREFIX + config.userId, JSON.stringify(config));
    const indexRaw = localStorage.getItem(VAULT_EMAIL_INDEX_KEY);
    const index: Record<string, string> = indexRaw ? JSON.parse(indexRaw) : {};
    if (config.ownerEmail) {
      index[config.ownerEmail.trim().toLowerCase()] = config.userId;
      localStorage.setItem(VAULT_EMAIL_INDEX_KEY, JSON.stringify(index));
    }
  } catch {
    // ignore storage errors
  }
}

export async function loadVaultConfig(
  userId: string,
  ownerEmail: string,
  ownerName: string
): Promise<PatrimonialVaultConfig> {
  const fallback: PatrimonialVaultConfig = {
    userId,
    ownerEmail,
    ownerName,
    accessLogs: [],
    updatedAt: new Date().toISOString(),
  };

  if (isPocketBaseConfigured) {
    try {
      const rec = await pb.collection('patrimonial_vaults').getFirstListItem(`user="${userId}"`);
      if (rec) {
        const cfg: PatrimonialVaultConfig = {
          userId,
          ownerEmail: rec.owner_email || ownerEmail,
          ownerName: rec.owner_name || ownerName,
          pinHash: rec.pin_hash || undefined,
          pinSalt: rec.pin_salt || undefined,
          recoveryCodeHash: rec.recovery_code_hash || undefined,
          recoveryCodeSalt: rec.recovery_code_salt || undefined,
          recoveryGeneratedAt: rec.recovery_generated_at || undefined,
          accessLogs: Array.isArray(rec.access_logs) ? rec.access_logs : [],
          updatedAt: rec.updated || new Date().toISOString(),
        };
        writeLocalVault(cfg);
        return cfg;
      }
    } catch {
      // Fallback local
    }
  }

  return readLocalVault(userId) || fallback;
}

async function saveVaultConfig(
  config: PatrimonialVaultConfig,
  parcelsSnapshot?: LandParcel[]
): Promise<PatrimonialVaultConfig> {
  const next = { ...config, updatedAt: new Date().toISOString() };
  writeLocalVault(next);

  if (isPocketBaseConfigured) {
    try {
      const payload = {
        user: next.userId,
        owner_email: next.ownerEmail.trim().toLowerCase(),
        owner_name: next.ownerName,
        pin_hash: next.pinHash || '',
        pin_salt: next.pinSalt || '',
        recovery_code_hash: next.recoveryCodeHash || '',
        recovery_code_salt: next.recoveryCodeSalt || '',
        recovery_generated_at: next.recoveryGeneratedAt || '',
        access_logs: next.accessLogs,
        ...(parcelsSnapshot ? { snapshot_json: parcelsSnapshot } : {}),
      };
      try {
        const existing = await pb.collection('patrimonial_vaults').getFirstListItem(`user="${next.userId}"`);
        await pb.collection('patrimonial_vaults').update(existing.id, payload);
      } catch {
        await pb.collection('patrimonial_vaults').create(payload);
      }
    } catch {
      // Conservation locale active
    }
  }
  return next;
}

export async function setVaultPin(
  config: PatrimonialVaultConfig,
  pin6Digits: string,
  parcelsSnapshot?: LandParcel[]
): Promise<PatrimonialVaultConfig> {
  if (!/^\d{6}$/.test(pin6Digits)) {
    throw new Error('Le code PIN doit contenir exactement 6 chiffres.');
  }
  const salt = randomHex(12);
  const hash = await sha256Hex(`${salt}:${pin6Digits}`);
  return saveVaultConfig({ ...config, pinSalt: salt, pinHash: hash }, parcelsSnapshot);
}

export async function verifyVaultPin(config: PatrimonialVaultConfig, pin6Digits: string): Promise<boolean> {
  if (!config.pinHash || !config.pinSalt) return false;
  const candidate = await sha256Hex(`${config.pinSalt}:${pin6Digits}`);
  return candidate === config.pinHash;
}

export async function issueNewRecoveryCode(
  config: PatrimonialVaultConfig,
  parcelsSnapshot: LandParcel[]
): Promise<{ config: PatrimonialVaultConfig; plainCode: string }> {
  const plainCode = generateReadableRecoveryCode();
  const salt = randomHex(12);
  const normalized = plainCode.replace(/[^A-Z0-9]/gi, '').toUpperCase();
  const hash = await sha256Hex(`${salt}:${normalized}`);
  const updated = await saveVaultConfig(
    {
      ...config,
      recoveryCodeSalt: salt,
      recoveryCodeHash: hash,
      recoveryGeneratedAt: new Date().toISOString(),
    },
    parcelsSnapshot
  );
  return { config: updated, plainCode };
}

export async function revokeRecoveryCode(config: PatrimonialVaultConfig): Promise<PatrimonialVaultConfig> {
  return saveVaultConfig({
    ...config,
    recoveryCodeHash: undefined,
    recoveryCodeSalt: undefined,
    recoveryGeneratedAt: undefined,
  });
}

/**
 * Vérifie un accès Notaire / Succession en lecture seule et journalise la consultation.
 */
export async function verifyNotaryTransmissionAccess(params: {
  ownerEmail: string;
  recoveryCode: string;
  notaryOffice: string;
  requesterName: string;
}): Promise<{
  granted: boolean;
  ownerName?: string;
  parcels?: LandParcel[];
  error?: string;
}> {
  const email = params.ownerEmail.trim().toLowerCase();
  const normalizedCode = params.recoveryCode.replace(/[^A-Z0-9]/gi, '').toUpperCase();
  if (!email || normalizedCode.length < 12) {
    return { granted: false, error: 'Veuillez renseigner l’e-mail du titulaire et le code complet du pli scellé.' };
  }

  let cfg: PatrimonialVaultConfig | null = null;
  let parcels: LandParcel[] = [];
  let pbRecordId: string | null = null;

  if (isPocketBaseConfigured) {
    try {
      const rec = await pb.collection('patrimonial_vaults').getFirstListItem(`owner_email="${email}"`);
      if (rec) {
        pbRecordId = rec.id;
        cfg = {
          userId: rec.user,
          ownerEmail: rec.owner_email,
          ownerName: rec.owner_name || email,
          recoveryCodeHash: rec.recovery_code_hash,
          recoveryCodeSalt: rec.recovery_code_salt,
          recoveryGeneratedAt: rec.recovery_generated_at,
          accessLogs: Array.isArray(rec.access_logs) ? rec.access_logs : [],
          updatedAt: rec.updated,
        };
        if (Array.isArray(rec.snapshot_json)) {
          parcels = rec.snapshot_json as LandParcel[];
        }
      }
    } catch {
      // Fallback local ci-dessous
    }
  }

  if (!cfg) {
    try {
      const indexRaw = localStorage.getItem(VAULT_EMAIL_INDEX_KEY);
      const index: Record<string, string> = indexRaw ? JSON.parse(indexRaw) : {};
      const userId = index[email];
      if (userId) {
        cfg = readLocalVault(userId);
        const parcelsRaw = localStorage.getItem(`agrorente_parcels_v2_${userId}`);
        if (parcelsRaw) parcels = JSON.parse(parcelsRaw) as LandParcel[];
      }
    } catch {
      // ignore
    }
  }

  if (!cfg || !cfg.recoveryCodeHash || !cfg.recoveryCodeSalt) {
    return {
      granted: false,
      error: 'Aucun kit de transmission actif trouvé pour cet e-mail (ou code révoqué).',
    };
  }

  const candidateHash = await sha256Hex(`${cfg.recoveryCodeSalt}:${normalizedCode}`);
  const isMatch = candidateHash === cfg.recoveryCodeHash;

  const logEntry: TransmissionAccessLog = {
    id: `log-${Date.now()}`,
    accessedAt: new Date().toISOString(),
    notaryOffice: params.notaryOffice.trim() || 'Étude non précisée',
    requesterName: params.requesterName.trim() || 'Mandataire',
    status: isMatch ? 'granted' : 'denied',
  };

  const nextLogs = [logEntry, ...(cfg.accessLogs || [])].slice(0, 30);
  cfg.accessLogs = nextLogs;
  writeLocalVault(cfg);

  if (isPocketBaseConfigured && pbRecordId) {
    try {
      await pb.collection('patrimonial_vaults').update(pbRecordId, { access_logs: nextLogs });
    } catch {
      // ignore
    }
  }

  if (!isMatch) {
    return { granted: false, error: 'Code de récupération invalide. Cette tentative a été journalisée.' };
  }

  return {
    granted: true,
    ownerName: cfg.ownerName,
    parcels,
  };
}

const LEGAL_STATUS_LABELS: Record<string, string> = {
  titre_foncier: 'Titre foncier',
  permis_habiter: "Permis d'habiter",
  convention_vente: 'Convention de vente',
  bail: 'Bail / Location',
  coutumier: 'Droit coutumier',
  autre: 'Autre',
};

/**
 * Génère le Dossier de Transmission Notarial (PDF propre, horodaté, prêt pour pli scellé).
 */
export function exportNotaryTransmissionPDF(params: {
  ownerName: string;
  ownerEmail: string;
  parcels: LandParcel[];
  projections?: SavedProjection[];
}): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const nowStr = new Date().toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  // En-tête sobre
  doc.setFillColor(6, 78, 59);
  doc.rect(0, 0, 210, 32, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(17);
  doc.setFont('helvetica', 'bold');
  doc.text('DOSSIER DE TRANSMISSION PATRIMONIALE', 14, 15);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`AgroRente Africa — Inventaire foncier privé · Édité le ${nowStr}`, 14, 23);

  doc.setTextColor(30, 41, 59);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(`Titulaire : ${params.ownerName || 'Non renseigné'} (${params.ownerEmail})`, 14, 42);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  const totalHa = params.parcels.reduce((s, p) => s + (Number(p.areaHa) || 0), 0);
  doc.text(
    `Nombre de parcelles inventoriées : ${params.parcels.length}   |   Surface cumulée : ${totalHa.toFixed(2)} ha`,
    14,
    48
  );

  // Tableau récapitulatif
  const rows = params.parcels.map((p) => {
    const pat = p.patrimonial;
    return [
      p.name,
      `${p.country}${p.region ? ` (${p.region})` : ''}\n${p.areaHa} ha`,
      p.gpsCoordinates || 'Non renseigné',
      pat
        ? `${LEGAL_STATUS_LABELS[pat.legalStatus] || pat.legalStatus}\nRéf : ${pat.legalReference || '—'}`
        : 'Non complété',
      pat
        ? `Gérant : ${pat.caretakerName || '—'} (${pat.caretakerPhone || '—'})\nNotaire : ${pat.notaryName || '—'} (${pat.notaryCity || '—'})`
        : '—',
      pat?.originalsLocation || '—',
    ];
  });

  autoTable(doc, {
    startY: 55,
    head: [['Parcelle', 'Lieu & Surface', 'GPS', 'Statut & Réf.', 'Contacts clés', 'Originaux']],
    body: rows.length > 0 ? rows : [['Aucune parcelle enregistrée', '', '', '', '', '']],
    styles: { fontSize: 8, cellPadding: 3, valign: 'top' },
    headStyles: { fillColor: [6, 95, 70], textColor: 255, fontStyle: 'bold' },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 120;

  // Mention légale honnête
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(14, Math.min(finalY + 10, 250), 182, 26, 3, 3, 'FD');
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('AVERTISSEMENT IMPORTANT', 18, Math.min(finalY + 16, 256));
  doc.setFont('helvetica', 'normal');
  doc.text(
    "Ce document constitue un inventaire déclaratif de traçabilité destiné à faciliter l'identification des biens par la famille et l'étude notariale. Il ne remplace en aucun cas un titre foncier officiel, un acte authentique ou un testament.",
    18,
    Math.min(finalY + 21, 261),
    { maxWidth: 174 }
  );

  doc.save(`Dossier_Transmission_AgroRente_${new Date().toISOString().slice(0, 10)}.pdf`);
}
