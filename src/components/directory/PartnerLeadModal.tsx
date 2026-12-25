import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  Send,
  CheckCircle2,
  MessageCircle,
  Mail,
  MapPin,
  Sprout,
  Building2,
  Loader2,
  Lock,
  AlertTriangle,
} from 'lucide-react';
import type { Organization } from '../../types/directory';
import type { LandParcel } from '../../types/workspace';
import { directoryService } from '../../services/directoryService';
import { listUserParcels } from '../../services/landWorkspaceService';
import { useAuth } from '../../context/AuthContext';
import { getWhatsAppUrl } from '../../utils/directoryUtils';
import { canAccessDirectDirectoryContacts, canSubmitPartnerLead } from '../../utils/premium';
import {
  checkActionRateLimit,
  detectSuspiciousContent,
  recordRateLimitedAction,
} from '../../utils/antiScamService';
import AntiScamBanner from '../common/AntiScamBanner';

interface PartnerLeadModalProps {
  organization: Organization | null;
  onClose: () => void;
}

const NEED_OPTIONS = [
  'Demande de devis intrants / plants / semences',
  'Contrat d’achat / Offtake (commercialisation récolte)',
  'Devis irrigation, forage solaire ou machinisme',
  'Montage dossier de financement / subvention',
  'Analyse de sol, audit ou conseil agronomique',
  'Autre partenariat B2B',
];

export const PartnerLeadModal: React.FC<PartnerLeadModalProps> = ({
  organization,
  onClose,
}) => {
  const { user } = useAuth();
  const canLead = canSubmitPartnerLead(user);
  const canSeeDirectContacts = canAccessDirectDirectoryContacts(user);
  const [parcels, setParcels] = useState<LandParcel[]>([]);
  const [selectedParcelId, setSelectedParcelId] = useState('');
  const [requesterName, setRequesterName] = useState((user as { name?: string } | null)?.name || '');
  const [requesterEmail, setRequesterEmail] = useState(user?.email || '');
  const [requesterPhone, setRequesterPhone] = useState('');
  const [country, setCountry] = useState(organization?.country || 'Bénin');
  const [needType, setNeedType] = useState(NEED_OPTIONS[0]);
  const [cropOrActivity, setCropOrActivity] = useState('');
  const [areaHa, setAreaHa] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [guardError, setGuardError] = useState<string | null>(null);

  useEffect(() => {
    if (!organization) return;
    setCountry(organization.country === 'Régional' ? 'Bénin' : organization.country || 'Bénin');
    setSubmitted(false);

    const uid = user?.id || 'poc-guest';
    listUserParcels(uid)
      .then((list) => setParcels(list))
      .catch(() => setParcels([]));
  }, [organization, user?.id]);

  if (!organization) return null;

  const handleSelectParcel = (parcelId: string) => {
    setSelectedParcelId(parcelId);
    const found = parcels.find((p) => p.id === parcelId);
    if (found) {
      setCountry(found.country || country);
      setAreaHa(String(found.areaHa || ''));
    }
  };

  const formattedBrief = [
    `Bonjour ${organization.name},`,
    `Je vous contacte via AgroRente Africa (${needType}).`,
    cropOrActivity ? `Filière : ${cropOrActivity}` : null,
    areaHa ? `Surface : ${areaHa} ha (${country})` : `Pays : ${country}`,
    message ? `Détails : ${message}` : null,
    requesterName ? `Contact : ${requesterName}${requesterPhone ? ` (${requesterPhone})` : ''}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  const waUrl = getWhatsAppUrl(organization, formattedBrief);
  const mailUrl = organization.contact_email
    ? `mailto:${organization.contact_email}?subject=${encodeURIComponent(
        `[AgroRente Africa] ${needType} — ${cropOrActivity || country}`
      )}&body=${encodeURIComponent(formattedBrief)}`
    : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuardError(null);

    if (!canLead) {
      setGuardError('Un abonnement actif est requis pour envoyer une demande de devis tracée.');
      return;
    }

    const rate = checkActionRateLimit('partner_lead', 3);
    if (!rate.allowed) {
      setGuardError(
        `Limite anti-spam atteinte (3 demandes / 24h). Merci de réessayer dans ~${Math.ceil(rate.retryAfterMinutes / 60)}h.`
      );
      return;
    }

    const scan = detectSuspiciousContent(`${requesterName} ${message}`);
    if (scan.flagged) {
      setGuardError(`Message bloqué par notre filtre anti-arnaque : ${scan.reasons[0]}.`);
      return;
    }

    setSubmitting(true);
    try {
      await directoryService.submitPartnerLead({
        organization_id: organization.id,
        organization_name: organization.name,
        requester_name: requesterName.trim() || 'Porteur de projet AgroRente',
        requester_email: requesterEmail.trim() || undefined,
        requester_phone: requesterPhone.trim() || undefined,
        country,
        need_type: needType,
        crop_or_activity: cropOrActivity.trim() || undefined,
        area_ha: areaHa ? Number(areaHa) : undefined,
        message: message.trim(),
      });
      recordRateLimitedAction('partner_lead');
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-label={`Demander un devis à ${organization.name}`}
    >
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-4 bg-gradient-to-r from-emerald-50/80 to-teal-50/40 dark:from-emerald-950/40 dark:to-slate-900">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-2xl bg-emerald-600 text-white shrink-0">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-black uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
                Mise en relation B2B · Devis gratuit
              </p>
              <h3 className="text-lg font-black text-slate-900 dark:text-white leading-tight mt-0.5">
                {organization.name}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-1">
                <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                {organization.location} · {organization.country}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre de devis"
            className="p-2 rounded-full hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          <AntiScamBanner compact />

          {!canLead ? (
            <div className="py-6 text-center space-y-5">
              <div className="w-16 h-16 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
                <Lock className="h-8 w-8" />
              </div>
              <div className="space-y-2 max-w-md mx-auto">
                <h4 className="text-xl font-black text-slate-900 dark:text-white">
                  Mise en relation protégée anti-spam
                </h4>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Pour protéger nos partenaires vérifiés contre le démarchage frauduleux et le broutage, l’envoi de demandes de devis tracées est réservé aux membres abonnés (dès le Pass Campagne à 2 000 FCFA, et contacts directs dès le Pack Exploitant).
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-3">
                <Link
                  to="/premium"
                  onClick={onClose}
                  className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider"
                >
                  Activer un abonnement
                </Link>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs uppercase tracking-wider"
                >
                  Fermer
                </button>
              </div>
            </div>
          ) : submitted ? (
            <div className="py-6 text-center space-y-5">
              <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <div className="space-y-2">
                <h4 className="text-xl font-black text-slate-900 dark:text-white">
                  Demande enregistrée !
                </h4>
                <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                  Votre fiche projet a été sauvegardée pour <strong>{organization.name}</strong>.
                  {canSeeDirectContacts && organization.is_verified
                    ? ' Vous pouvez aussi transmettre votre brief directement :'
                    : ' Notre dispositif de mise en relation transmettra votre demande qualifiée.'}
                </p>
              </div>

              <div className="flex flex-wrap justify-center gap-3 pt-2">
                {canSeeDirectContacts && organization.is_verified && waUrl && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black uppercase tracking-wider shadow-lg"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Envoyer sur WhatsApp
                  </a>
                )}
                {canSeeDirectContacts && organization.is_verified && mailUrl && (
                  <a
                    href={mailUrl}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white text-xs font-black uppercase tracking-wider"
                  >
                    <Mail className="h-4 w-4" />
                    Envoyer par Email
                  </a>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-black uppercase tracking-wider hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  Fermer
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {guardError && (
                <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300 flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{guardError}</span>
                </div>
              )}
              {parcels.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                    <Sprout className="h-3.5 w-3.5" /> Pré-remplir depuis une de mes parcelles
                  </label>
                  <select
                    value={selectedParcelId}
                    onChange={(e) => handleSelectParcel(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-slate-800 dark:text-white"
                  >
                    <option value="">Saisie libre (sans parcelle liée)</option>
                    {parcels.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {p.areaHa} ha ({p.country})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Votre nom / structure *
                  </label>
                  <input
                    type="text"
                    required
                    value={requesterName}
                    onChange={(e) => setRequesterName(e.target.value)}
                    placeholder="Ex: Ferme Sègbèya / Koffi M."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white focus:border-emerald-500 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Téléphone / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    value={requesterPhone}
                    onChange={(e) => setRequesterPhone(e.target.value)}
                    placeholder="+229 01 XX XX XX XX"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white focus:border-emerald-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Email (optionnel)
                  </label>
                  <input
                    type="email"
                    value={requesterEmail}
                    onChange={(e) => setRequesterEmail(e.target.value)}
                    placeholder="vous@domaine.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white focus:border-emerald-500 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Type de besoin *
                  </label>
                  <select
                    value={needType}
                    onChange={(e) => setNeedType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white focus:border-emerald-500 outline-none"
                  >
                    {NEED_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Culture / Filière ciblée
                  </label>
                  <input
                    type="text"
                    value={cropOrActivity}
                    onChange={(e) => setCropOrActivity(e.target.value)}
                    placeholder="Ex: Ananas, Anacarde, Tomate, Clarias"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white focus:border-emerald-500 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Surface / Volume (ha)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={areaHa}
                    onChange={(e) => setAreaHa(e.target.value)}
                    placeholder="Ex: 5"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white focus:border-emerald-500 outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Précisez votre demande *
                </label>
                <textarea
                  required
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Quantité souhaitée, calendrier de campagne, localisation exacte de livraison..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-white focus:border-emerald-500 outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-xs uppercase tracking-wider hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-emerald-600/20 disabled:opacity-60"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {submitting ? 'Envoi...' : 'Envoyer la demande'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default PartnerLeadModal;
