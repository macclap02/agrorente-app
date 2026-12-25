import React, { useState } from 'react';
import {
  X,
  Briefcase,
  CheckCircle2,
  Globe2,
  Send,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { africanCountries } from '../../data/countries';
import {
  submitSeniorPartnerApplication,
  type SeniorPartnerApplication,
} from '../../services/brokerageNetworkService';
import {
  checkActionRateLimit,
  detectSuspiciousContent,
  recordRateLimitedAction,
} from '../../utils/antiScamService';
import AntiScamBanner from '../common/AntiScamBanner';
import { useAuth } from '../../context/AuthContext';

interface SeniorPartnerModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultCountry?: string;
}

const SENIOR_PROFILES = [
  'Ancien cadre / Directeur d’agence agricole ou bancaire',
  'Courtier en financement rural & dossiers bancables',
  'Concessionnaire / Distributeur & SAV machinisme agricole',
  'Transitaire / Commissionnaire en douane agréé',
  'Cabinet conseil / Ingénieur agronome senior',
  'Représentant coopératives / Interprofession filière',
];

export const SeniorPartnerModal: React.FC<SeniorPartnerModalProps> = ({
  isOpen,
  onClose,
  defaultCountry = 'Bénin',
}) => {
  const { user } = useAuth();
  const [fullName, setFullName] = useState((user as { name?: string } | null)?.name || '');
  const [country, setCountry] = useState(defaultCountry);
  const [city, setCity] = useState('');
  const [profileRole, setProfileRole] = useState(SENIOR_PROFILES[0]);
  const [yearsExp, setYearsExp] = useState('8');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState(user?.email || '');
  const [networkSummary, setNetworkSummary] = useState('');
  const [acceptedEthics, setAcceptedEthics] = useState(false);
  const [guardError, setGuardError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<SeniorPartnerApplication | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuardError(null);

    if (!acceptedEthics) {
      setGuardError('Veuillez accepter la charte déontologique anti-fraude avant de soumettre.');
      return;
    }

    const rate = checkActionRateLimit('senior_partner', 2);
    if (!rate.allowed) {
      setGuardError('Vous avez déjà soumis une candidature récemment. Notre Desk vous recontactera.');
      return;
    }

    const scan = detectSuspiciousContent(`${fullName} ${networkSummary}`);
    if (scan.flagged) {
      setGuardError(`Candidature bloquée par le filtre sécurité : ${scan.reasons[0]}.`);
      return;
    }

    setSubmitting(true);
    try {
      const saved = await submitSeniorPartnerApplication({
        full_name: fullName.trim(),
        country,
        city: city.trim(),
        profile_role: profileRole,
        years_experience: Math.max(0, parseInt(yearsExp, 10) || 0),
        phone: phone.trim(),
        email: email.trim(),
        network_summary: networkSummary.trim(),
      });
      recordRateLimitedAction('senior_partner');
      setSubmittedRecord(saved);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetAndClose = () => {
    setSubmittedRecord(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-label="Devenir Partenaire Senior Pays"
    >
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-2xl bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 shrink-0">
              <Briefcase className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-black uppercase tracking-widest text-emerald-300">
                Réseau Pan-Africain · Co-Courtage
              </p>
              <h3 className="text-lg font-black text-white leading-tight mt-0.5">
                Devenir Partenaire Senior Pays
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                Collaborez avec le Desk Courtage AgroRente (Bénin &amp; Afrique) pour l’accompagnement matériel, exonérations douanières et financements agricoles locaux.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            aria-label="Fermer"
            className="p-2 rounded-full hover:bg-white/10 text-slate-300 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {submittedRecord ? (
            <div className="py-6 text-center space-y-5">
              <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <div className="space-y-2">
                <span className="inline-block px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-mono text-xs font-black">
                  Réf. {submittedRecord.reference}
                </span>
                <h4 className="text-xl font-black text-slate-900 dark:text-white">
                  Candidature Partenaire Senior enregistrée
                </h4>
                <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                  Merci <strong>{submittedRecord.full_name}</strong>. Votre profil pour{' '}
                  <strong>{submittedRecord.country}</strong> a été transmis au Desk Central AgroRente pour un échange de qualification sur le mandat de collaboration pays.
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetAndClose}
                className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider"
              >
                Fermer
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <AntiScamBanner compact />

              {guardError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300">
                  {guardError}
                </div>
              )}

              <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 flex items-start gap-2.5 text-xs text-emerald-950 dark:text-emerald-200">
                <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  <strong>Modèle de collaboration :</strong> AgroRente assure la centrale d’achat constructeurs, le scoring et les dossiers bancables ; le Partenaire Senior pilote la relation client locale, les démarches d’exonération/guichets nationaux et le suivi terrain sous mandat de co-courtage.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Nom complet / Cabinet *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ex: Koffi A. · Cabinet AgroConseil"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white focus:border-emerald-500 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Pays d’intervention *
                  </label>
                  <div className="relative">
                    <Globe2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-600" />
                    <select
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-900 dark:text-white focus:border-emerald-500 outline-none"
                    >
                      {africanCountries.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Ville / Zone couverte *
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Ex: Cotonou, Douala, Abidjan, Dakar..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white focus:border-emerald-500 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Années d’expérience *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    required
                    value={yearsExp}
                    onChange={(e) => setYearsExp(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-900 dark:text-white focus:border-emerald-500 outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Profil &amp; Expertise principale *
                </label>
                <select
                  value={profileRole}
                  onChange={(e) => setProfileRole(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white focus:border-emerald-500 outline-none"
                >
                  {SENIOR_PROFILES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Téléphone / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+229 / +237 / +225..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white focus:border-emerald-500 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Email professionnel *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="prenom.nom@cabinet.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white focus:border-emerald-500 outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Votre réseau &amp; valeur ajoutée locale *
                </label>
                <textarea
                  required
                  rows={3}
                  value={networkSummary}
                  onChange={(e) => setNetworkSummary(e.target.value)}
                  placeholder="Ex: relations coopératives/banques agricoles, expérience dédouanement machinisme, capacité SAV..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-white focus:border-emerald-500 outline-none"
                />
              </div>

              <label className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  required
                  checked={acceptedEthics}
                  onChange={(e) => setAcceptedEthics(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded accent-emerald-600 shrink-0"
                />
                <span className="leading-relaxed">
                  <strong>Charte Anti-Fraude :</strong> je m’engage à ne jamais solliciter ni encaisser de frais de dossier ou d’avance client sur un compte Mobile Money personnel, et j’accepte la vérification KYC/références avant tout mandat écrit.
                </span>
              </label>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="px-5 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-xs uppercase tracking-wider"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider inline-flex items-center gap-2 shadow-lg shadow-emerald-600/20 disabled:opacity-60"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {submitting ? 'Envoi...' : 'Soumettre ma candidature'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default SeniorPartnerModal;
