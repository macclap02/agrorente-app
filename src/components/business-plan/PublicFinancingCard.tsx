/**
 * PublicFinancingCard.tsx
 * Comparateur interactif "Crédit Bancaire Classique vs Dispositif Public National"
 * (ex. FNDA Bénin Guichets 1 & 3 — AgriConnect 2033, MIFA Togo, FIRCA CI, DER Sénégal)
 * + export 1-clic du "Passeport Bancable Programme National (PDF)".
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Building2,
  CheckCircle2,
  FileDown,
  Landmark,
  Lock,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { BusinessPlan } from '../../services/businessPlanService';
import { formatCurrency } from '../../utils/currencyUtils';
import { exportNationalFinancingPassportPDF } from '../../utils/fndaPassportPDF';
import { useAuth } from '../../context/AuthContext';
import { canExportNationalPassport } from '../../utils/premium';

interface PublicFinancingCardProps {
  businessPlan: BusinessPlan;
  location: string;
}

export const PublicFinancingCard: React.FC<PublicFinancingCardProps> = ({
  businessPlan,
  location,
}) => {
  const { user } = useAuth();
  const hasPassportAccess = canExportNationalPassport(user);
  const [exporting, setExporting] = useState(false);
  const [showUpgradeNotice, setShowUpgradeNotice] = useState(false);
  const cmp = businessPlan.publicFinancingComparison;
  const ctx = businessPlan.countryPolicyContext;

  if (!cmp || !ctx) return null;

  const cur = businessPlan.currency;

  const handleExportPassport = () => {
    if (!hasPassportAccess) {
      setShowUpgradeNotice(true);
      return;
    }
    setShowUpgradeNotice(false);
    setExporting(true);
    try {
      exportNationalFinancingPassportPDF(businessPlan, location);
    } finally {
      setExporting(false);
    }
  };

  return (
    <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 shadow-xl border-2 border-emerald-500/30 space-y-6 animate-fadeIn">
      {/* En-tête Programme */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300 text-xs font-black uppercase tracking-wider">
              <Sparkles className="h-3.5 w-3.5" />
              {ctx.programShortBadge}
            </span>
            {ctx.priorityCropPolicy && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 text-xs font-black uppercase tracking-wider">
                <Award className="h-3.5 w-3.5" />
                {ctx.priorityCropPolicy.badgeLabel}
              </span>
            )}
            {ctx.territorialPole && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-sky-100 dark:bg-sky-900/30 text-sky-800 dark:text-sky-300 text-xs font-bold">
                <MapPin className="h-3.5 w-3.5" />
                {ctx.territorialPole.agencyName} ({ctx.territorialPole.code})
              </span>
            )}
          </div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Landmark className="h-6 w-6 text-emerald-600 shrink-0" />
            Bancabilité {cmp.institution} ({cmp.windowCode})
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Comparaison directe entre un financement commercial standard et le montage bonifié du programme national.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportPassport}
          disabled={exporting}
          className={`px-5 py-3.5 rounded-2xl font-black text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 shadow-lg transition-all shrink-0 disabled:opacity-60 ${
            hasPassportAccess
              ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/20'
              : 'bg-slate-900 hover:bg-slate-800 text-amber-300 border border-amber-400/40'
          }`}
        >
          {hasPassportAccess ? <FileDown className="h-4 w-4" /> : <Lock className="h-4 w-4 text-amber-300" />}
          {exporting
            ? 'Export en cours...'
            : hasPassportAccess
              ? `Passeport ${cmp.windowCode} (PDF)`
              : `Passeport ${cmp.windowCode} (Premium)`}
        </button>
      </div>

      {showUpgradeNotice && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs font-bold text-amber-900 dark:text-amber-200">
            Le Passeport Bancable {cmp.institution} ({cmp.windowCode}) prêt à déposer au guichet est débloqué dès le Pass Campagne (2 000 FCFA) et en illimité dans le Pack Exploitant.
          </p>
          <Link
            to="/premium"
            className="shrink-0 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider text-center"
          >
            Voir les offres
          </Link>
        </div>
      )}

      {/* Comparatif Côte à Côte */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Scénario Classique */}
        <div className="bg-slate-50 dark:bg-slate-800/60 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-sm uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Crédit Bancaire Classique
            </h3>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
              Taux {cmp.standardScenario.interestRatePercent} % / an
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-[11px] uppercase font-bold text-slate-400">Apport exigé</p>
              <p className="font-black text-slate-800 dark:text-white">
                {formatCurrency(cmp.standardScenario.ownContributionFcfa, cur)}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase font-bold text-slate-400">Prêt bancaire</p>
              <p className="font-black text-slate-800 dark:text-white">
                {formatCurrency(cmp.standardScenario.loanAmountFcfa, cur)}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase font-bold text-slate-400">Intérêts (5 ans)</p>
              <p className="font-bold text-red-600 dark:text-red-400">
                {formatCurrency(cmp.standardScenario.totalInterest5YearsFcfa, cur)}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase font-bold text-slate-400">Ratio DSCR</p>
              <p className="text-lg font-black text-slate-900 dark:text-white">
                {cmp.standardScenario.dscr.toFixed(2)}x
              </p>
            </div>
          </div>
        </div>

        {/* Scénario Programme Public */}
        <div className="bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-teal-950/30 rounded-2xl p-5 border-2 border-emerald-500/50 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-sm uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
              Montage {cmp.windowCode} · {ctx.countryName}
            </h3>
            <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-emerald-600 text-white">
              Taux bonifié {cmp.subsidizedScenario.interestRatePercent} % / an
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-[11px] uppercase font-bold text-emerald-700/70 dark:text-emerald-400/70">
                Apport réduit
              </p>
              <p className="font-black text-emerald-950 dark:text-white">
                {formatCurrency(cmp.subsidizedScenario.ownContributionFcfa, cur)}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase font-bold text-emerald-700/70 dark:text-emerald-400/70">
                Garantie ({cmp.subsidizedScenario.guaranteeCoveragePercent} %)
              </p>
              <p className="font-black text-emerald-700 dark:text-emerald-300">
                {formatCurrency(cmp.subsidizedScenario.guaranteeAmountFcfa, cur)}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase font-bold text-emerald-700/70 dark:text-emerald-400/70">
                Économie d’intérêts (5 ans)
              </p>
              <p className="font-black text-emerald-700 dark:text-emerald-300">
                +{formatCurrency(cmp.interestSavings5YearsFcfa, cur)}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase font-bold text-emerald-700/70 dark:text-emerald-400/70">
                DSCR Optimisé
              </p>
              <p className="text-lg font-black text-emerald-700 dark:text-emerald-300">
                {cmp.subsidizedScenario.dscr.toFixed(2)}x{' '}
                {cmp.dscrGain > 0 && (
                  <span className="text-xs font-bold">(+{cmp.dscrGain.toFixed(2)}x)</span>
                )}
              </p>
            </div>
          </div>
          {(cmp.subsidizedScenario.grantSubsidyFcfa > 0 || cmp.subsidizedScenario.customsTaxSavingsFcfa > 0) && (
            <div className="pt-2 border-t border-emerald-200 dark:border-emerald-800/50 flex flex-wrap gap-3 text-xs font-bold text-emerald-800 dark:text-emerald-300">
              {cmp.subsidizedScenario.grantSubsidyFcfa > 0 && (
                <span>
                  Subvention équipements estimée :{' '}
                  {formatCurrency(cmp.subsidizedScenario.grantSubsidyFcfa, cur)}
                </span>
              )}
              {cmp.subsidizedScenario.customsTaxSavingsFcfa > 0 && (
                <span>
                  Exonération Douane/TVA équipements :{' '}
                  {formatCurrency(cmp.subsidizedScenario.customsTaxSavingsFcfa, cur)}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Règles réglementaires & Débouchés + Check-list */}
      <div className="grid lg:grid-cols-2 gap-6 pt-2">
        {ctx.applicableRules.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
              <ShieldAlert className="h-4 w-4 text-amber-500" />
              Règles Marché & Incitations ({ctx.countryName})
            </h4>
            <div className="space-y-2.5">
              {ctx.applicableRules.map((rule) => (
                <div
                  key={rule.id}
                  className={`p-3.5 rounded-xl border text-xs space-y-1 ${
                    rule.severity === 'mandatory'
                      ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/50'
                      : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <p className="font-black text-slate-900 dark:text-white">{rule.title}</p>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{rule.summary}</p>
                  <p className="text-emerald-700 dark:text-emerald-400 font-semibold">
                    → {rule.actionableAdvice}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-3">
          <h4 className="text-xs font-black uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Recevabilité & Guichets Partenaires
          </h4>
          <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
            {cmp.eligibilityChecklist.slice(0, 5).map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <div className="pt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-black uppercase text-slate-400 mr-1 inline-flex items-center gap-1">
              <Building2 className="h-3.5 w-3.5" /> Partenaires :
            </span>
            {cmp.partnerFinancialInstitutions.map((bank) => (
              <span
                key={bank}
                className="px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-bold"
              >
                {bank}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
