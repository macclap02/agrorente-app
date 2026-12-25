/**
 * PublicFinancingCard.tsx
 * Comparateur interactif "Crédit Bancaire Classique vs Dispositif Public / Subvention".
 * - Mode Pack National (ex. FNDA Bénin, MIFA Togo, FIRCA CI, DER Sénégal) : paramètres officiels + Passeport PDF.
 * - Mode Universel Pan-Africain (tous les autres pays) : simulateur paramétrable dans la devise du pays
 *   permettant de chiffrer n'importe quelle subvention équipement, crédit agricole bonifié ou exonération douanière.
 */

import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Building2,
  CheckCircle2,
  FileDown,
  Globe2,
  Landmark,
  Lock,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
} from 'lucide-react';
import type { BusinessPlan } from '../../services/businessPlanService';
import { formatCurrency } from '../../utils/currencyUtils';
import { exportNationalFinancingPassportPDF } from '../../utils/fndaPassportPDF';
import { customsExemptionService } from '../../services/customsExemptionService';
import { getCountryBrokerageChannel } from '../../services/brokerageNetworkService';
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

  // Paramètres personnalisables pour le mode Universel Pan-Africain (pays sans pack pré-paramétré)
  const [customRatePct, setCustomRatePct] = useState<number>(5);
  const [customGrantPct, setCustomGrantPct] = useState<number>(15);
  const [customGuaranteePct, setCustomGuaranteePct] = useState<number>(50);

  const cmp = businessPlan.publicFinancingComparison;
  const ctx = businessPlan.countryPolicyContext;
  const cur = businessPlan.currency;
  const countryName = businessPlan.countryRegime?.country || location || 'Afrique';
  const brokerageChannel = useMemo(() => getCountryBrokerageChannel(countryName), [countryName]);

  const universalComparison = useMemo(() => {
    if (cmp && ctx) return null;

    const totalNeed = Math.max(1, businessPlan.executiveSummary.investmentRequired || 0);
    const years = 5;
    const avgEbitda =
      businessPlan.financialStatements.incomeStatement.years.reduce((s, y) => s + y.ebitda, 0) /
      Math.max(1, businessPlan.financialStatements.incomeStatement.years.length);

    // Scénario Bancaire Classique (12 %, apport 30 %)
    const stdRate = 0.12;
    const stdOwn = Math.round(totalNeed * 0.3);
    const stdLoan = Math.max(0, totalNeed - stdOwn);
    const stdPrincipal = stdLoan / years;
    let stdInterest = 0;
    for (let i = 0; i < years; i++) {
      stdInterest += Math.max(0, stdLoan - stdPrincipal * i) * stdRate;
    }
    const stdDebtService = Math.round(stdPrincipal + stdInterest / years);
    const dscrStd = stdDebtService > 0 ? Number((avgEbitda / stdDebtService).toFixed(2)) : 0;

    // Scénario Financement Bonifié / Subvention Locale
    const equipmentValue = businessPlan.financialStatements.depreciationTable.reduce(
      (s, d) => s + d.purchaseValue,
      0
    );
    const customsEx = customsExemptionService.calculateExemption(equipmentValue, countryName);
    const grantAmount = Math.round((equipmentValue > 0 ? equipmentValue : totalNeed * 0.5) * (customGrantPct / 100));
    const netNeed = Math.max(0, totalNeed - grantAmount);
    const subOwn = Math.round(netNeed * 0.15);
    const subLoan = Math.max(0, netNeed - subOwn);
    const subRate = customRatePct / 100;
    const subPrincipal = subLoan / years;
    let subInterest = 0;
    for (let i = 0; i < years; i++) {
      subInterest += Math.max(0, subLoan - subPrincipal * i) * subRate;
    }
    const subDebtService = Math.round(subPrincipal + subInterest / years);
    const dscrSub = subDebtService > 0 ? Number((avgEbitda / subDebtService).toFixed(2)) : 0;

    return {
      stdOwn,
      stdLoan,
      stdInterest: Math.round(stdInterest),
      dscrStd,
      subOwn,
      subLoan,
      grantAmount,
      guaranteeAmount: Math.round(subLoan * (customGuaranteePct / 100)),
      customsSavings: customsEx.taxSavingsFcfa,
      interestSavings: Math.max(0, Math.round(stdInterest - subInterest)),
      dscrSub,
      dscrGain: Number((dscrSub - dscrStd).toFixed(2)),
      customsHighlight: customsEx.highlight,
    };
  }, [cmp, ctx, businessPlan, countryName, customRatePct, customGrantPct, customGuaranteePct]);

  // ── MODE UNIVERSEL PAN-AFRICAIN (pays sans pack pré-paramétré) ────────────
  if (!cmp || !ctx) {
    if (!universalComparison) return null;
    return (
      <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 shadow-xl border-2 border-teal-500/30 space-y-6 animate-fadeIn">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-100 dark:bg-teal-900/40 text-teal-800 dark:text-teal-300 text-xs font-black uppercase tracking-wider">
                <Globe2 className="h-3.5 w-3.5" />
                Simulateur Universel · {countryName}
              </span>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold">
                {brokerageChannel.badge}
              </span>
            </div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <Landmark className="h-6 w-6 text-teal-600 shrink-0" />
              Financement Agricole &amp; Subvention Nationale ({countryName})
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Ajustez le taux de votre banque agricole, la subvention d’équipement ou la garantie publique disponible dans votre pays pour mesurer l’impact sur votre bancabilité (DSCR).
            </p>
          </div>
        </div>

        {/* Curseurs de paramétrage local */}
        <div className="grid sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-slate-600 dark:text-slate-300 flex items-center gap-1">
                <Sliders className="h-3.5 w-3.5 text-teal-600" /> Taux crédit bonifié
              </span>
              <span className="text-teal-700 dark:text-teal-300 font-black">{customRatePct} % / an</span>
            </div>
            <input
              type="range"
              min={1}
              max={11}
              step={0.5}
              value={customRatePct}
              onChange={(e) => setCustomRatePct(parseFloat(e.target.value))}
              className="w-full accent-teal-600 cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-slate-600 dark:text-slate-300">Subvention équipements</span>
              <span className="text-teal-700 dark:text-teal-300 font-black">{customGrantPct} %</span>
            </div>
            <input
              type="range"
              min={0}
              max={50}
              step={5}
              value={customGrantPct}
              onChange={(e) => setCustomGrantPct(parseInt(e.target.value, 10))}
              className="w-full accent-teal-600 cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-slate-600 dark:text-slate-300">Fonds de garantie public</span>
              <span className="text-teal-700 dark:text-teal-300 font-black">{customGuaranteePct} %</span>
            </div>
            <input
              type="range"
              min={0}
              max={80}
              step={5}
              value={customGuaranteePct}
              onChange={(e) => setCustomGuaranteePct(parseInt(e.target.value, 10))}
              className="w-full accent-teal-600 cursor-pointer"
            />
          </div>
        </div>

        {/* Comparatif Côte à Côte */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-slate-50 dark:bg-slate-800/60 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-sm uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Crédit Bancaire Classique
              </h3>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                Taux 12 % / an
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-[11px] uppercase font-bold text-slate-400">Apport (30 %)</p>
                <p className="font-black text-slate-800 dark:text-white">
                  {formatCurrency(universalComparison.stdOwn, cur)}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase font-bold text-slate-400">Prêt bancaire</p>
                <p className="font-black text-slate-800 dark:text-white">
                  {formatCurrency(universalComparison.stdLoan, cur)}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase font-bold text-slate-400">Intérêts (5 ans)</p>
                <p className="font-bold text-red-600 dark:text-red-400">
                  {formatCurrency(universalComparison.stdInterest, cur)}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase font-bold text-slate-400">Ratio DSCR</p>
                <p className="text-lg font-black text-slate-900 dark:text-white">
                  {universalComparison.dscrStd.toFixed(2)}x
                </p>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-teal-50 to-emerald-50 dark:from-teal-950/40 dark:to-emerald-950/30 rounded-2xl p-5 border-2 border-teal-500/50 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-sm uppercase tracking-wider text-teal-800 dark:text-teal-300">
                Montage Bonifié · {countryName}
              </h3>
              <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-teal-600 text-white">
                Taux {customRatePct} % / an
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-[11px] uppercase font-bold text-teal-700/70 dark:text-teal-400/70">
                  Apport réduit (15 %)
                </p>
                <p className="font-black text-teal-950 dark:text-white">
                  {formatCurrency(universalComparison.subOwn, cur)}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase font-bold text-teal-700/70 dark:text-teal-400/70">
                  Garantie ({customGuaranteePct} %)
                </p>
                <p className="font-black text-teal-700 dark:text-teal-300">
                  {formatCurrency(universalComparison.guaranteeAmount, cur)}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase font-bold text-teal-700/70 dark:text-teal-400/70">
                  Économie d’intérêts (5 ans)
                </p>
                <p className="font-black text-teal-700 dark:text-teal-300">
                  +{formatCurrency(universalComparison.interestSavings, cur)}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase font-bold text-teal-700/70 dark:text-teal-400/70">
                  DSCR Optimisé
                </p>
                <p className="text-lg font-black text-teal-700 dark:text-teal-300">
                  {universalComparison.dscrSub.toFixed(2)}x{' '}
                  {universalComparison.dscrGain > 0 && (
                    <span className="text-xs font-bold">(+{universalComparison.dscrGain.toFixed(2)}x)</span>
                  )}
                </p>
              </div>
            </div>
            <div className="pt-2 border-t border-teal-200 dark:border-teal-800/50 flex flex-wrap gap-3 text-xs font-bold text-teal-800 dark:text-teal-300">
              {universalComparison.grantAmount > 0 && (
                <span>
                  Subvention équipements ({customGrantPct} %) : {formatCurrency(universalComparison.grantAmount, cur)}
                </span>
              )}
              {universalComparison.customsSavings > 0 && (
                <span>
                  Exonération Douane/TVA estimée : {formatCurrency(universalComparison.customsSavings, cur)}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>
            <strong>{brokerageChannel.headline} :</strong> {brokerageChannel.customsNote}
          </span>
          <Link
            to="/equipment-investment"
            className="text-emerald-700 dark:text-emerald-400 font-black hover:underline shrink-0"
          >
            Voir équipements &amp; courtage →
          </Link>
        </div>
      </section>
    );
  }

  // ── MODE PACK NATIONAL PRÉ-PARAMÉTRÉ (Bénin FNDA, Togo MIFA, CI FIRCA, Sénégal DER) ──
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
              Règles Marché &amp; Incitations ({ctx.countryName})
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
            Recevabilité &amp; Guichets Partenaires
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
