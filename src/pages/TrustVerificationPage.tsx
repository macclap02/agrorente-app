import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  ShieldAlert,
  Search,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Flag,
  ArrowLeft,
  Send,
} from 'lucide-react';
import {
  ANTI_SCAM_CHARTER,
  checkActionRateLimit,
  submitAbuseReport,
  verifyOfficialReference,
  type ReferenceVerificationResult,
} from '../utils/antiScamService';

const TrustVerificationPage: React.FC = () => {
  const [refInput, setRefInput] = useState('');
  const [result, setResult] = useState<ReferenceVerificationResult | null>(null);

  const [reportTargetType, setReportTargetType] = useState<
    'person_impersonation' | 'organization' | 'fake_document' | 'other'
  >('person_impersonation');
  const [reportTargetName, setReportTargetName] = useState('');
  const [reportReason, setReportReason] = useState('');
  const [reporterContact, setReporterContact] = useState('');
  const [reportSent, setReportSent] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setResult(verifyOfficialReference(refInput));
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReportError(null);
    const limit = checkActionRateLimit('abuse_report', 5);
    if (!limit.allowed) {
      setReportError('Limite de signalements atteinte pour 24h.');
      return;
    }
    await submitAbuseReport({
      target_type: reportTargetType,
      target_name: reportTargetName.trim(),
      reason: reportReason.trim(),
      reporter_contact: reporterContact.trim() || undefined,
    });
    setReportSent(true);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-10 pb-20 animate-fadeIn">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 dark:text-slate-400 hover:text-emerald-600 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" /> Retour à l’accueil
      </Link>

      {/* En-tête Sécurité & Anti-Broutage */}
      <header className="rounded-3xl bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 text-white p-8 md:p-10 shadow-2xl border border-emerald-500/30 space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-black uppercase tracking-wider border border-emerald-400/30">
          <ShieldCheck className="h-4 w-4" /> Centre Confiance &amp; Anti-Fraude
        </div>
        <h1 className="text-3xl md:text-4xl font-black tracking-tight">
          Vérifier une référence ou signaler une tentative d’arnaque
        </h1>
        <p className="text-sm md:text-base text-slate-300 leading-relaxed max-w-2xl">
          {ANTI_SCAM_CHARTER.headline}
        </p>
      </header>

      {/* 1. Vérificateur de Référence */}
      <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-8 border border-slate-200 dark:border-slate-800 shadow-lg space-y-5">
        <div className="space-y-1">
          <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Search className="h-5 w-5 text-emerald-600" />
            Contrôler un code référence AgroRente
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Exemples : <code className="font-mono font-bold">AGRO-DOC26-XXXXX</code> (PDF Bancable),{' '}
            <code className="font-mono font-bold">AGRO-PASS26-XXXXX</code> (Passeport),{' '}
            <code className="font-mono font-bold">AGRO-SP26-XXXXX</code> (Partenaire Senior),{' '}
            <code className="font-mono font-bold">AGR-2026-XXXXX</code> (Courtage Matériel).
          </p>
        </div>

        <form onSubmit={handleVerify} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={refInput}
            onChange={(e) => setRefInput(e.target.value)}
            placeholder="Saisissez le code imprimé sur le document ou transmis par un interlocuteur…"
            className="flex-1 px-4 py-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-sm font-bold text-slate-900 dark:text-white uppercase outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            className="px-6 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider shrink-0 transition-colors"
          >
            Vérifier le code
          </button>
        </form>

        {result && (
          <div
            className={`p-5 rounded-2xl border space-y-3 ${
              result.status === 'verified_local'
                ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800'
                : result.status === 'valid_format_unregistered'
                  ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800'
                  : 'bg-rose-50 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800'
            }`}
          >
            <div className="flex items-start gap-3">
              {result.status === 'verified_local' ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : result.status === 'valid_format_unregistered' ? (
                <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1 text-sm">
                {result.category && (
                  <p className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Type : {result.category}
                  </p>
                )}
                <p className="font-bold text-slate-900 dark:text-white">{result.summary}</p>
              </div>
            </div>

            {result.details && (
              <div className="grid sm:grid-cols-2 gap-2 pt-2 border-t border-black/5 dark:border-white/10 text-xs">
                {Object.entries(result.details).map(([k, v]) => (
                  <div key={k} className="flex justify-between bg-white/70 dark:bg-slate-900/60 px-3 py-2 rounded-xl">
                    <span className="font-bold text-slate-500">{k}</span>
                    <span className="font-black text-slate-900 dark:text-white">{v}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 2. Les 3 Règles d'Or Anti-Broutage */}
      <section className="bg-amber-50/70 dark:bg-amber-950/25 rounded-3xl p-6 md:p-8 border border-amber-200 dark:border-amber-800/60 space-y-4">
        <h2 className="text-lg font-black text-amber-950 dark:text-amber-200 flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-amber-600" />
          Les 3 règles absolues pour éviter le broutage agricole
        </h2>
        <ul className="space-y-3">
          {ANTI_SCAM_CHARTER.rules.map((rule, idx) => (
            <li key={idx} className="flex items-start gap-3 text-sm text-amber-950/90 dark:text-amber-100">
              <span className="w-6 h-6 rounded-full bg-amber-600 text-white text-xs font-black flex items-center justify-center shrink-0 mt-0.5">
                {idx + 1}
              </span>
              <span className="leading-relaxed font-medium">{rule}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* 3. Signaler une fraude / usurpation */}
      <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-8 border border-slate-200 dark:border-slate-800 shadow-lg space-y-5">
        <div className="space-y-1">
          <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Flag className="h-5 w-5 text-rose-600" />
            Signaler une usurpation ou une tentative d’arnaque
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Quelqu’un se fait passer pour AgroRente, un partenaire senior ou vous réclame de l’argent sur WhatsApp ? Signalez-le immédiatement.
          </p>
        </div>

        {reportSent ? (
          <div className="p-6 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-center space-y-2">
            <CheckCircle2 className="h-8 w-8 text-emerald-600 mx-auto" />
            <p className="font-black text-slate-900 dark:text-white">Signalement transmis à notre cellule sécurité</p>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Merci pour votre vigilance. Ce signalement contribue à protéger l’ensemble de la communauté agricole.
            </p>
          </div>
        ) : (
          <form onSubmit={handleReportSubmit} className="space-y-4">
            {reportError && (
              <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold">{reportError}</div>
            )}
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-black uppercase text-slate-500">Nature du signalement *</label>
                <select
                  value={reportTargetType}
                  onChange={(e) =>
                    setReportTargetType(
                      e.target.value as 'person_impersonation' | 'organization' | 'fake_document' | 'other'
                    )
                  }
                  className="input-field !py-2.5 text-sm"
                >
                  <option value="person_impersonation">Usurpation d’identité (faux agent / partenaire)</option>
                  <option value="organization">Fiche suspecte dans l’Annuaire</option>
                  <option value="fake_document">Faux document / Business Plan falsifié</option>
                  <option value="other">Autre tentative d’arnaque</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-black uppercase text-slate-500">
                  Nom, numéro ou référence concerné(e) *
                </label>
                <input
                  type="text"
                  required
                  value={reportTargetName}
                  onChange={(e) => setReportTargetName(e.target.value)}
                  placeholder="Ex: +229 XX XX XX XX / Faux agent..."
                  className="input-field !py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-black uppercase text-slate-500">Description des faits *</label>
              <textarea
                required
                rows={3}
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Décrivez ce qui vous a été demandé (montant, canal WhatsApp, faux justificatif...)"
                className="input-field !py-2.5 text-sm"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="flex-1 space-y-1">
                <label className="text-xs font-black uppercase text-slate-500">
                  Votre contact pour suivi (optionnel)
                </label>
                <input
                  type="text"
                  value={reporterContact}
                  onChange={(e) => setReporterContact(e.target.value)}
                  placeholder="Email ou WhatsApp"
                  className="input-field !py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 shrink-0"
              >
                <Send className="h-4 w-4" /> Envoyer le signalement
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
};

export default TrustVerificationPage;
