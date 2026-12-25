import React, { useMemo, useState } from 'react';
import {
  Check,
  Star,
  Zap,
  Leaf,
  Loader2,
  AlertCircle,
  Crown,
  Shield,
  TrendingUp,
  X,
  User,
  Mail,
  Lock,
  Phone,
  Gift,
  Minus,
  KeyRound,
  FileSpreadsheet,
  ArrowRight,
} from 'lucide-react';
import { paymentService, PLANS, PlanId } from '../services/paymentService';
import { useAuth } from '../context/AuthContext';
import { useCountryPack } from '../context/CountryPackContext';
import { pb } from '../lib/pocketbase';
import { Link } from 'react-router-dom';
import { SHOWCASE_CROPS_META } from '../data/freeCrops';
import { pathCrop } from '../utils/paths';

const COMPARISON_ROWS: Array<{
  feature: string;
  free: string | boolean;
  seasonal: string | boolean;
  farmer: string | boolean;
  investor: string | boolean;
}> = [
  {
    feature: 'Catalogue agronomique & Agroécologie (3 Sœurs, intercalaires, parcellage)',
    free: '79 filières',
    seasonal: '79 filières',
    farmer: '79 filières',
    investor: '79 filières',
  },
  {
    feature: 'Analyse CAPEX & Projections 5 ans sur fiches filières',
    free: '5 cultures vitrines',
    seasonal: 'Toutes (79)',
    farmer: 'Toutes (79)',
    investor: 'Toutes (79)',
  },
  {
    feature: 'Audits Experts Agro-Financiers',
    free: '2 / mois (+5 vitrines)',
    seasonal: '10 / campagne (3 mois)',
    farmer: 'Illimités',
    investor: 'Illimités',
  },
  {
    feature: 'Parcelles enregistrées (Espace Terres)',
    free: '1 parcelle',
    seasonal: 'Illimitées',
    farmer: 'Illimitées',
    investor: 'Illimitées',
  },
  {
    feature: 'Export Rapport PDF Bancable (9 sections) & Passeport FNDA / MIFA / DER',
    free: false,
    seasonal: true,
    farmer: true,
    investor: true,
  },
  {
    feature: 'Annuaire B2B : Demandes de devis tracées & Contacts directs (anti-broutage)',
    free: 'Lecture seule',
    seasonal: 'Devis tracés (3/m)',
    farmer: 'Devis + Directs',
    investor: 'Prioritaire',
  },
  {
    feature: 'Simulateur Mécanisation / Froid & Courtage Matériel (Hürlimann, Iseki, Purever)',
    free: false,
    seasonal: false,
    farmer: 'Inclus (qualifié)',
    investor: 'Prioritaire + Proforma',
  },
  {
    feature: 'Coffre Patrimonial (PIN 6 chiffres) & Protocole Notaire / Transmission',
    free: false,
    seasonal: false,
    farmer: true,
    investor: true,
  },
  {
    feature: 'Hub Coopératives & Groupements de producteurs',
    free: false,
    seasonal: false,
    farmer: true,
    investor: true,
  },
  {
    feature: 'Export Classeur Excel Financier dynamique (7 onglets)',
    free: false,
    seasonal: false,
    farmer: false,
    investor: true,
  },
  {
    feature: 'Stress-tests avancés (VaR 95%) & Gouvernance Diaspora',
    free: false,
    seasonal: false,
    farmer: false,
    investor: true,
  },
];

const renderCell = (val: string | boolean) => {
  if (val === true) {
    return (
      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300">
        <Check className="h-3.5 w-3.5" />
      </span>
    );
  }
  if (val === false) {
    return (
      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400">
        <Minus className="h-3.5 w-3.5" />
      </span>
    );
  }
  return <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{val}</span>;
};

const PremiumPage = () => {
  const { user, createQuickAccount, signInWithPassword, signUpWithPassword } = useAuth();
  const { activePack } = useCountryPack();
  const [loadingPlan, setLoadingPlan] = useState<PlanId | null>(null);
  const [paymentError, setPaymentError] = useState('');

  // États pour le modal de connexion rapide
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<PlanId | null>(null);
  const [authMode, setAuthMode] = useState<'choice' | 'login' | 'register' | 'quick'>('choice');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // Champs de formulaire
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');

  const currentTier = (user as { subscription_tier?: string })?.subscription_tier || 'free';
  const isActive = user ? paymentService.isSubscriptionActive(user) : false;

  const countryCode = activePack?.countryCode || 'BJ';
  const paymentMethods = useMemo(
    () => paymentService.getPaymentMethodsForCountry(countryCode),
    [countryCode]
  );

  const primaryNetworks = useMemo(() => {
    const set = new Set<string>();
    paymentMethods.providers.forEach((p) => p.networks.forEach((n) => set.add(n)));
    return Array.from(set).slice(0, 4);
  }, [paymentMethods]);

  const plans = [
    {
      id: 'seasonal' as PlanId,
      name: 'Pass Campagne',
      price: '2 000 FCFA',
      period: '/ 3 mois',
      description: 'Idéal pour monter un dossier de financement ou sécuriser une campagne.',
      features: [
        'Analyse financière & projections 5 ans sur les 79 filières',
        '10 Audits Experts complets sur 3 mois (90 jours)',
        'Parcelles illimitées dans l’Espace Terres',
        'Export Rapport PDF Bancable (9 sections)',
        'Export Passeport Programme National (FNDA / MIFA / DER)',
      ],
      icon: Leaf,
      accent: 'text-blue-600 dark:text-blue-400',
      badge: 'bg-blue-100 dark:bg-blue-900/40',
      button: 'bg-slate-900 dark:bg-slate-700 hover:bg-slate-800',
    },
    {
      id: 'farmer' as PlanId,
      name: 'Pack Exploitant',
      price: '9 900 FCFA',
      period: '/ an',
      description: 'La solution complète pour les producteurs, vergers et propriétaires fonciers.',
      isPopular: true,
      features: [
        'Tout du Pass Campagne — toute l’année',
        'Audits Experts illimités (Végétal, Élevage, Pisciculture)',
        'Coffre Patrimonial (PIN 6 chiffres) & Protocole Notaire',
        'Simulateur Mécanisation / Froid & Courtage matériel qualifié',
        'Contacts directs Annuaire & Hub Coopératives',
        'Exports PDF Bancables & Passeports nationaux illimités',
      ],
      icon: Zap,
      accent: 'text-emerald-400',
      badge: 'bg-white/10',
      button: 'bg-emerald-500 hover:bg-emerald-400 shadow-lg shadow-emerald-500/25',
    },
    {
      id: 'investor' as PlanId,
      name: 'Pack Investisseur',
      price: '49 000 FCFA',
      period: '/ an',
      description: 'Pour les porteurs de projets structurés, bureaux d’études et diaspora.',
      features: [
        'Tout du Pack Exploitant + Coffre Patrimonial',
        'Export Classeur Excel Financier dynamique (7 onglets)',
        'Stress-tests avancés (Monte-Carlo VaR 95%, climat)',
        'Modèles de gouvernance & gérance à distance (Diaspora)',
        'Multi-filières, fiscalité agricole & courtage équipements',
        'Accompagnement prioritaire par email',
      ],
      icon: Star,
      accent: 'text-purple-600 dark:text-purple-400',
      badge: 'bg-purple-100 dark:bg-purple-900/40',
      button: 'bg-purple-600 hover:bg-purple-500',
    },
  ];

  const handleChoosePlan = async (planId: PlanId) => {
    setPaymentError('');

    if (!user) {
      setSelectedPlan(planId);
      setShowAuthModal(true);
      setAuthMode('choice');
      return;
    }

    if (currentTier === planId && isActive) return;

    setLoadingPlan(planId);
    try {
      await paymentService.initiatePayment(planId, user.id, { countryCode });
    } catch (err: unknown) {
      setPaymentError(err instanceof Error ? err.message : 'Le paiement a échoué. Veuillez réessayer.');
    } finally {
      setLoadingPlan(null);
    }
  };

  const handleQuickStart = async () => {
    setAuthLoading(true);
    setAuthError('');

    try {
      const result = await createQuickAccount();

      if (result.success && selectedPlan) {
        setShowAuthModal(false);
        setLoadingPlan(selectedPlan);

        try {
          if (result.user?.id) {
            await paymentService.initiatePayment(selectedPlan, result.user.id, {
              countryCode,
              phoneNumber: phoneNumber || undefined,
            });
          }
        } catch (err: unknown) {
          const errorMessage = err instanceof Error ? err.message : 'Le paiement a échoué.';
          setPaymentError(errorMessage);
        } finally {
          setLoadingPlan(null);
        }
      } else {
        setAuthError(result.error || 'Échec de la connexion rapide');
      }
    } catch {
      setAuthError('Une erreur est survenue');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');

    const { error } = await signInWithPassword(email, password);

    if (error) {
      setAuthError(error);
      setAuthLoading(false);
    } else {
      setAuthLoading(false);
      setShowAuthModal(false);
      if (selectedPlan) {
        await handleChoosePlanAfterAuth(selectedPlan);
      }
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');

    const { error } = await signUpWithPassword(email, password);

    if (error) {
      setAuthError(error);
      setAuthLoading(false);
    } else {
      setAuthLoading(false);
      setShowAuthModal(false);
      if (selectedPlan) {
        await handleChoosePlanAfterAuth(selectedPlan);
      }
    }
  };

  const handleChoosePlanAfterAuth = async (planId: PlanId) => {
    setLoadingPlan(planId);
    try {
      const currentUser = pb.authStore.model || user;
      if (currentUser?.id) {
        await paymentService.initiatePayment(planId, currentUser.id, { countryCode });
      } else {
        setPaymentError('Connexion requise pour finaliser le paiement.');
      }
    } catch (err: unknown) {
      setPaymentError(err instanceof Error ? err.message : 'Le paiement a échoué. Veuillez réessayer.');
    } finally {
      setLoadingPlan(null);
    }
  };

  const showcaseList = Object.values(SHOWCASE_CROPS_META);

  return (
    <div className="max-w-7xl mx-auto px-4 py-12 md:py-16 space-y-16 animate-fadeIn">
      {/* Header */}
      <div className="text-center space-y-5 max-w-3xl mx-auto">
        <span className="bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 text-xs font-black uppercase tracking-[0.2em] px-6 py-2 rounded-full inline-block border border-emerald-200 dark:border-emerald-800">
          Offres & Abonnements AgroRente
        </span>
        <h1 className="text-4xl md:text-6xl font-black text-slate-900 dark:text-white tracking-tighter">
          Du Terrain au <span className="text-emerald-600">Dossier Bancable</span>
        </h1>
        <p className="text-lg md:text-xl text-slate-600 dark:text-slate-400 font-medium">
          Testez librement nos 5 cultures vitrines complètes, puis débloquez les 79 filières, les exports PDF/Excel bancables et votre Coffre Patrimonial foncier.
        </p>

        {/* Current plan badge */}
        {user && isActive && (
          <div className="inline-flex items-center gap-2 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 px-5 py-2.5 rounded-full text-sm font-bold">
            <Crown className="h-4 w-4" />
            Votre plan actuel :{' '}
            <span className="uppercase">{PLANS[currentTier as PlanId]?.name || currentTier}</span>
          </div>
        )}
      </div>

      {/* Bandeau Découverte Gratuite : 5 Cultures Vitrines */}
      <div className="rounded-3xl bg-gradient-to-br from-teal-50 via-emerald-50 to-white dark:from-teal-950/40 dark:via-emerald-950/20 dark:to-slate-900 border border-teal-200 dark:border-teal-800/60 p-6 md:p-8 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-md">
              <Gift className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base md:text-lg font-black text-slate-900 dark:text-white">
                Accès Gratuit : 5 Cultures Vitrines en Démo Complète
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                Explorez gratuitement l’analyse CAPEX, la projection 5 ans et le simulateur sur 5 filières phares avant de vous abonner :
              </p>
            </div>
          </div>
          <Link
            to="/cultures"
            className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-teal-700 dark:text-teal-300 hover:underline shrink-0"
          >
            Voir les 79 filières <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {showcaseList.map((crop) => (
            <Link
              key={crop.id}
              to={pathCrop(crop.id)}
              className="group p-3.5 rounded-2xl bg-white dark:bg-slate-900/90 border border-teal-200/70 dark:border-teal-800/50 hover:border-teal-500 transition-all shadow-sm"
            >
              <span className="inline-block text-[10px] font-black uppercase tracking-wider text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 rounded-full mb-1.5">
                {crop.badge}
              </span>
              <p className="text-sm font-black text-slate-900 dark:text-white group-hover:text-teal-600 dark:group-hover:text-teal-400">
                {crop.label}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                {crop.angle}
              </p>
            </Link>
          ))}
        </div>
      </div>

      {/* Error message */}
      {paymentError && (
        <div className="max-w-2xl mx-auto flex items-center gap-3 p-4 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-2xl text-red-700 dark:text-red-400 text-sm font-medium">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {paymentError}
        </div>
      )}

      {/* Plans Grid */}
      <div className="grid md:grid-cols-3 gap-8 items-start">
        {plans.map((plan) => {
          const isCurrentPlan = currentTier === plan.id && isActive;
          const isLoading = loadingPlan === plan.id;

          return (
            <div
              key={plan.id}
              className={`relative rounded-[2.5rem] p-8 space-y-8 transition-all duration-500 hover:-translate-y-2 ${
                plan.isPopular
                  ? 'bg-slate-900 dark:bg-slate-900 text-white shadow-2xl shadow-emerald-500/20 ring-4 ring-emerald-500/25'
                  : 'bg-white dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700 shadow-xl'
              }`}
            >
              {plan.isPopular && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-emerald-500 text-white px-5 py-1.5 rounded-full text-xs font-black uppercase tracking-widest shadow-lg shadow-emerald-500/30">
                  Recommandé
                </div>
              )}

              <div className="space-y-4">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${plan.badge}`}>
                  <plan.icon className={`h-6 w-6 ${plan.accent}`} />
                </div>
                <div>
                  <h3
                    className={`text-lg font-black uppercase tracking-widest ${
                      plan.isPopular ? 'text-white' : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {plan.name}
                  </h3>
                  <p
                    className={`text-sm mt-2 ${
                      plan.isPopular ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {plan.description}
                  </p>
                </div>
              </div>

              <div className="flex items-baseline gap-1">
                <span
                  className={`text-4xl font-black ${
                    plan.isPopular ? 'text-white' : 'text-slate-900 dark:text-white'
                  }`}
                >
                  {plan.price}
                </span>
                <span
                  className={`text-sm font-bold ${
                    plan.isPopular ? 'text-slate-400' : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {plan.period}
                </span>
              </div>

              <ul className="space-y-3.5">
                {plan.features.map((feature, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm font-medium">
                    <div
                      className={`mt-0.5 h-4 w-4 rounded-full flex items-center justify-center shrink-0 ${
                        plan.isPopular ? 'bg-emerald-500/20' : 'bg-emerald-100 dark:bg-emerald-900/40'
                      }`}
                    >
                      <Check
                        className={`h-2.5 w-2.5 ${
                          plan.isPopular ? 'text-emerald-400' : 'text-emerald-700 dark:text-emerald-300'
                        }`}
                      />
                    </div>
                    <span
                      className={
                        plan.isPopular ? 'text-slate-200' : 'text-slate-600 dark:text-slate-300'
                      }
                    >
                      {feature}
                    </span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => handleChoosePlan(plan.id)}
                disabled={isLoading || isCurrentPlan}
                className={`w-full py-4 rounded-xl font-black text-xs uppercase tracking-widest transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed text-white ${plan.button}`}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Ouverture du paiement…
                  </>
                ) : isCurrentPlan ? (
                  <>
                    <Check className="h-4 w-4" /> Plan actif
                  </>
                ) : !user ? (
                  'Choisir ce plan'
                ) : (
                  'Activer via Mobile Money / Carte'
                )}
              </button>

              {/* Payment methods row adapted to country pack */}
              <div
                className={`flex flex-wrap items-center justify-center gap-2 text-[11px] font-bold ${
                  plan.isPopular ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {(primaryNetworks.length > 0
                  ? primaryNetworks
                  : ['MTN MoMo', 'Moov Money', 'Celtiis / Orange', 'Wave / Carte']
                ).map((net, idx) => (
                  <React.Fragment key={net}>
                    {idx > 0 && <span>•</span>}
                    <span>{net}</span>
                  </React.Fragment>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Tableau comparatif transparent 4 niveaux */}
      <section className="space-y-4">
        <div className="text-center space-y-2">
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Comparatif détaillé des accès
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Chaque fonctionnalité affichée correspond exactement aux modules actifs de votre espace.
          </p>
        </div>

        <div className="overflow-x-auto rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
                <th className="py-4 px-5 text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Fonctionnalité
                </th>
                <th className="py-4 px-4 text-center text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Gratuit
                  <span className="block text-[10px] font-semibold text-slate-400 mt-0.5">0 FCFA</span>
                </th>
                <th className="py-4 px-4 text-center text-xs font-black uppercase tracking-wider text-blue-700 dark:text-blue-400">
                  Pass Campagne
                  <span className="block text-[10px] font-semibold text-slate-400 mt-0.5">2 000 F / 3m</span>
                </th>
                <th className="py-4 px-4 text-center text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/30">
                  Pack Exploitant
                  <span className="block text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">9 900 F / an</span>
                </th>
                <th className="py-4 px-4 text-center text-xs font-black uppercase tracking-wider text-purple-700 dark:text-purple-400">
                  Investisseur
                  <span className="block text-[10px] font-semibold text-slate-400 mt-0.5">49 000 F / an</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.feature} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors">
                  <td className="py-3.5 px-5 text-sm font-semibold text-slate-800 dark:text-slate-200">
                    {row.feature}
                  </td>
                  <td className="py-3.5 px-4 text-center">{renderCell(row.free)}</td>
                  <td className="py-3.5 px-4 text-center">{renderCell(row.seasonal)}</td>
                  <td className="py-3.5 px-4 text-center bg-emerald-50/40 dark:bg-emerald-950/15">
                    {renderCell(row.farmer)}
                  </td>
                  <td className="py-3.5 px-4 text-center">{renderCell(row.investor)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Mise en avant Coffre Patrimonial & Excel 7 onglets */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl bg-slate-900 text-white border border-slate-800 flex gap-4 items-start">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
            <KeyRound className="h-5 w-5" />
          </div>
          <div className="space-y-1.5">
            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">
              Inclus dès le Pack Exploitant (9 900 FCFA/an)
            </span>
            <h3 className="font-black text-lg text-white">Coffre Patrimonial PIN & Protocole Notaire</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Protégez vos titres fonciers, plans topographiques et limites GPS par code PIN 6 chiffres avec code de recouvrement notarial révocable pour sécuriser la transmission familiale.
            </p>
          </div>
        </div>

        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-purple-200/70 dark:border-purple-900/50 flex gap-4 items-start">
          <div className="w-11 h-11 rounded-2xl bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div className="space-y-1.5">
            <span className="text-[10px] font-black uppercase tracking-widest text-purple-600 dark:text-purple-400">
              Exclusif Pack Investisseur (49 000 FCFA/an)
            </span>
            <h3 className="font-black text-lg text-slate-900 dark:text-white">Classeur Excel 7 Onglets & Stress-Tests</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Exportez vos simulations en classeur Excel éditable (Synthèse, Hypothèses, CAPEX, Amortissements, Compte de résultat, Trésorerie, Scénarios) pour vos comités de crédit et partenaires.
            </p>
          </div>
        </div>
      </div>

      {/* Trust signals */}
      <div className="grid md:grid-cols-3 gap-6">
        {[
          {
            icon: Shield,
            title: 'Paiement Africain Multi-Passerelles',
            desc: 'FedaPay, KKiaPay, CinetPay & Flutterwave : MTN MoMo, Moov Money, Celtiis Cash, Orange Money, Wave et Visa/Mastercard.',
          },
          {
            icon: TrendingUp,
            title: 'ROI Immédiat',
            desc: "Une seule erreur de variété, de sol ou de montage financier évitée couvre largement le coût de l'abonnement annuel.",
          },
          {
            icon: Crown,
            title: 'Activation Instantanée',
            desc: 'Votre accès aux 79 filières, exports PDF/Excel et au Coffre Patrimonial est activé dès la confirmation du paiement.',
          },
        ].map((item, i) => (
          <div
            key={i}
            className="flex gap-4 p-6 bg-white dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-800"
          >
            <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center shrink-0">
              <item.icon className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white mb-1">{item.title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">{item.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Free tier reminder */}
      <div className="text-center text-sm text-slate-500 dark:text-slate-400">
        Pas encore prêt ?{' '}
        <Link to="/parcellage" className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline">
          Testez le Parcellage Agroécologique
        </Link>{' '}
        ou{' '}
        <Link to="/articles" className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline">
          explorez nos guides gratuits
        </Link>{' '}
        sans abonnement.
      </div>

      {/* Modal de connexion rapide */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl overflow-hidden animate-fadeIn">
            <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                {authMode === 'choice' && 'Finaliser votre abonnement'}
                {authMode === 'quick' && 'Continuer rapidement'}
                {authMode === 'login' && 'Se connecter'}
                {authMode === 'register' && 'Créer un compte'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAuthModal(false)}
                aria-label="Fermer la fenêtre"
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
              >
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {authError && (
                <div className="p-3 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-400 text-sm">
                  {authError}
                </div>
              )}

              {authMode === 'choice' && (
                <div className="space-y-4">
                  <p className="text-slate-600 dark:text-slate-400 text-center text-sm">
                    Choisissez comment activer votre {selectedPlan ? PLANS[selectedPlan]?.name : 'offre'}
                  </p>

                  <button
                    type="button"
                    onClick={() => setAuthMode('quick')}
                    className="w-full p-4 bg-emerald-50 dark:bg-emerald-900/20 border-2 border-emerald-200 dark:border-emerald-800 rounded-2xl hover:border-emerald-500 transition-all text-left"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center">
                        <Zap className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">Continuer sans compte</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Paiement rapide sans inscription préalable
                        </p>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAuthMode('login')}
                    className="w-full p-4 bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-2xl hover:border-slate-400 transition-all text-left"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-slate-600 rounded-xl flex items-center justify-center">
                        <User className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">J'ai déjà un compte</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Me connecter avec mon email</p>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAuthMode('register')}
                    className="w-full p-4 bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-2xl hover:border-slate-400 transition-all text-left"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-slate-600 rounded-xl flex items-center justify-center">
                        <Mail className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">Créer un compte</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Synchroniser mes parcelles et mon Coffre Patrimonial
                        </p>
                      </div>
                    </div>
                  </button>
                </div>
              )}

              {authMode === 'quick' && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleQuickStart();
                  }}
                  className="space-y-4"
                >
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Entrez votre numéro Mobile Money pour recevoir le reçu (optionnel)
                  </p>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="+229 01 XX XX XX XX"
                      className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-800 dark:text-white border-2 border-transparent rounded-2xl focus:border-emerald-500 transition-all font-bold text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl font-black text-sm uppercase tracking-widest transition-all disabled:opacity-50"
                  >
                    {authLoading ? 'Chargement...' : 'Continuer au paiement'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthMode('choice')}
                    className="w-full text-center text-sm text-slate-500 hover:text-slate-700"
                  >
                    ← Retour
                  </button>
                </form>
              )}

              {authMode === 'login' && (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="votre@email.com"
                      required
                      className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-800 dark:text-white border-2 border-transparent rounded-2xl focus:border-emerald-500 transition-all font-bold text-sm"
                    />
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mot de passe"
                      required
                      className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-800 dark:text-white border-2 border-transparent rounded-2xl focus:border-emerald-500 transition-all font-bold text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-4 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-black text-sm uppercase tracking-widest transition-all disabled:opacity-50"
                  >
                    {authLoading ? 'Connexion...' : 'Se connecter et payer'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthMode('choice')}
                    className="w-full text-center text-sm text-slate-500 hover:text-slate-700"
                  >
                    ← Retour
                  </button>
                </form>
              )}

              {authMode === 'register' && (
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="votre@email.com"
                      required
                      className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-800 dark:text-white border-2 border-transparent rounded-2xl focus:border-emerald-500 transition-all font-bold text-sm"
                    />
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Créer un mot de passe"
                      required
                      minLength={6}
                      className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-800 dark:text-white border-2 border-transparent rounded-2xl focus:border-emerald-500 transition-all font-bold text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl font-black text-sm uppercase tracking-widest transition-all disabled:opacity-50"
                  >
                    {authLoading ? 'Création...' : 'Créer mon compte et payer'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthMode('choice')}
                    className="w-full text-center text-sm text-slate-500 hover:text-slate-700"
                  >
                    ← Retour
                  </button>
                </form>
              )}
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 text-center text-xs text-slate-500 dark:text-slate-400">
              🔒 Paiement sécurisé via FedaPay · KKiaPay · CinetPay · Flutterwave
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PremiumPage;
