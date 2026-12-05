import React, { useState } from 'react';
import { Check, Star, Zap, Leaf, Loader2, AlertCircle, Crown, Shield, TrendingUp, X, User, Mail, Lock, Phone } from 'lucide-react';
import { paymentService, PLANS, PlanId } from '../services/paymentService';
import { useAuth } from '../context/AuthContext';
import { pb } from '../lib/pocketbase';
import { Link } from 'react-router-dom';

const PremiumPage = () => {
  const { user, createQuickAccount, signInWithPassword, signUpWithPassword } = useAuth();
  // Hook navigation non utilisé actuellement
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

  const plans = [
    {
      id: 'seasonal' as PlanId,
      name: 'Pass Campagne',
      price: '2 000 FCFA',
      period: '/ 3 mois',
      description: 'Idéal pour suivre un cycle de culture court (maraîchage).',
      features: [
        'Toutes les fiches cultures & élevages',
        '10 Audits Experts complets sur 3 mois',
        'Diagnostics de compatibilité sol-climat',
        'Guides techniques débloqués',
        'Support standard',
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
      description: 'La solution recommandée pour les producteurs sérieux.',
      isPopular: true,
      features: [
        'Tout du Pass Campagne',
        'Audits Experts illimités (Végétal, Élevage, Pisciculture)',
        'Business Plan prévisionnel 5 ans & ratios bancaires',
        'Tous les dossiers techniques débloqués',
        'Analyse chaîne du froid & équipements',
        'Export Rapport PDF Bancable (9 sections)',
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
      description: 'Pour les porteurs de projets et analystes financiers.',
      features: [
        'Tout du Pack Exploitant',
        'Export Excel financier détaillé (5 onglets)',
        'Stress-tests & scénarios de sensibilité avancés',
        'Zonage parcellaire ferme intégrée',
        'Modèles de gouvernance & gérance diaspora',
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
      // Afficher le modal de connexion rapide au lieu de rediriger
      setSelectedPlan(planId);
      setShowAuthModal(true);
      setAuthMode('choice');
      return;
    }

    if (currentTier === planId && isActive) return; // already on this plan

    setLoadingPlan(planId);
    try {
      await paymentService.initiatePayment(planId, user.id);
    } catch (err: any) {
      setPaymentError(err.message || 'Le paiement a échoué. Veuillez réessayer.');
    } finally {
      setLoadingPlan(null);
    }
  };

  // Connexion rapide sans email
  const handleQuickStart = async () => {
    setAuthLoading(true);
    setAuthError('');
    
    try {
      const result = await createQuickAccount();
      
      if (result.success && selectedPlan) {
        // Fermer le modal et continuer avec le paiement
        setShowAuthModal(false);
        setLoadingPlan(selectedPlan);
        
        try {
          if (result.user?.id) {
            await paymentService.initiatePayment(selectedPlan, result.user.id, {
              phoneNumber: phoneNumber || undefined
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

  // Connexion avec email existant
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

  // Inscription nouvel utilisateur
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

  // Paiement après authentification réussie (lit pb.authStore.model pour éviter toute stale closure React)
  const handleChoosePlanAfterAuth = async (planId: PlanId) => {
    setLoadingPlan(planId);
    try {
      const currentUser = pb.authStore.model || user;
      if (currentUser?.id) {
        await paymentService.initiatePayment(planId, currentUser.id);
      } else {
        setPaymentError('Connexion requise pour finaliser le paiement.');
      }
    } catch (err: any) {
      setPaymentError(err.message || 'Le paiement a échoué. Veuillez réessayer.');
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-12 md:py-20 space-y-16 animate-fadeIn">

      {/* Header */}
      <div className="text-center space-y-6 max-w-3xl mx-auto">
        <span className="bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 text-xs font-black uppercase tracking-[0.2em] px-6 py-2 rounded-full inline-block border border-emerald-200 dark:border-emerald-800">
          Abonnements
        </span>
        <h1 className="text-4xl md:text-6xl font-black text-slate-900 dark:text-white tracking-tighter">
          Passez à la vitesse <span className="text-emerald-600">Supérieure</span>
        </h1>
        <p className="text-xl text-slate-600 dark:text-slate-400 font-medium">
          Débloquez la puissance des données satellites et agro-économiques pour sécuriser vos investissements.
        </p>

        {/* Current plan badge */}
        {user && isActive && (
          <div className="inline-flex items-center gap-2 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 px-5 py-2.5 rounded-full text-sm font-bold">
            <Crown className="h-4 w-4" />
            Votre plan actuel : <span className="uppercase">{PLANS[currentTier as PlanId]?.name || currentTier}</span>
          </div>
        )}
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
                  ? 'bg-slate-900 dark:bg-slate-900 text-white shadow-2xl shadow-emerald-500/20 ring-4 ring-emerald-500/20'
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
                  <h3 className={`text-lg font-black uppercase tracking-widest ${plan.isPopular ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                    {plan.name}
                  </h3>
                  <p className={`text-sm mt-2 ${plan.isPopular ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'}`}>
                    {plan.description}
                  </p>
                </div>
              </div>

              <div className="flex items-baseline gap-1">
                <span className={`text-4xl font-black ${plan.isPopular ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                  {plan.price}
                </span>
                <span className={`text-sm font-bold ${plan.isPopular ? 'text-slate-500' : 'text-slate-400 dark:text-slate-500'}`}>
                  {plan.period}
                </span>
              </div>

              <ul className="space-y-4">
                {plan.features.map((feature, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm font-medium">
                    <div className={`mt-0.5 h-4 w-4 rounded-full flex items-center justify-center shrink-0 ${plan.isPopular ? 'bg-emerald-500/20' : 'bg-slate-100 dark:bg-slate-700'}`}>
                      <Check className={`h-2.5 w-2.5 ${plan.isPopular ? 'text-emerald-400' : 'text-slate-600 dark:text-slate-300'}`} />
                    </div>
                    <span className={plan.isPopular ? 'text-slate-300' : 'text-slate-600 dark:text-slate-400'}>
                      {feature}
                    </span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => handleChoosePlan(plan.id)}
                disabled={isLoading || isCurrentPlan}
                className={`w-full py-4 rounded-xl font-black text-xs uppercase tracking-widest transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed text-white ${plan.button}`}
              >
                {isLoading ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Ouverture du paiement…</>
                ) : isCurrentPlan ? (
                  <><Check className="h-4 w-4" /> Plan actif</>
                ) : !user ? (
                  'Se connecter pour payer'
                ) : (
                  `Payer via MTN / Orange / Wave`
                )}
              </button>

              {/* Payment methods row */}
              <div className={`flex items-center justify-center gap-3 text-xs font-bold uppercase tracking-wider ${plan.isPopular ? 'text-slate-600' : 'text-slate-400 dark:text-slate-600'}`}>
                <span>MTN</span><span>•</span><span>Orange</span><span>•</span>
                <span>Wave</span><span>•</span><span>Carte</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Trust signals */}
      <div className="grid md:grid-cols-3 gap-6">
        {[
          { icon: Shield, title: 'Paiement 100% Sécurisé', desc: "Transactions chiffrées via CinetPay, agrégateur certifié PCI-DSS." },
          { icon: TrendingUp, title: 'ROI Garanti', desc: "Une seule erreur évitée couvre largement le coût de l'abonnement annuel." },
          { icon: Crown, title: 'Accès Immédiat', desc: "Votre accès est activé dans les 30 secondes suivant la confirmation." },
        ].map((item, i) => (
          <div key={i} className="flex gap-4 p-6 bg-white dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-800">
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
      <div className="text-center text-sm text-slate-500 dark:text-slate-500">
        Pas encore prêt ?{' '}
        <Link to="/articles" className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline">
          Explorez nos articles gratuits
        </Link>{' '}
        sans abonnement.
      </div>

      {/* Modal de connexion rapide */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl overflow-hidden animate-fadeIn">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                {authMode === 'choice' && 'Finaliser votre abonnement'}
                {authMode === 'quick' && 'Continuer rapidement'}
                {authMode === 'login' && 'Se connecter'}
                {authMode === 'register' && 'Créer un compte'}
              </h3>
              <button
                onClick={() => setShowAuthModal(false)}
                aria-label="Fermer la fenêtre"
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
              >
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              {authError && (
                <div className="p-3 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-400 text-sm">
                  {authError}
                </div>
              )}

              {/* Mode CHOICE - Options initiales */}
              {authMode === 'choice' && (
                <div className="space-y-4">
                  <p className="text-slate-600 dark:text-slate-400 text-center">
                    Choisissez comment continuer avec votre achat
                  </p>

                  {/* Option 1: Connexion rapide */}
                  <button
                    onClick={() => setAuthMode('quick')}
                    className="w-full p-4 bg-emerald-50 dark:bg-emerald-900/20 border-2 border-emerald-200 dark:border-emerald-800 rounded-2xl hover:border-emerald-500 transition-all text-left"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center">
                        <Zap className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">Continuer sans compte</p>
                        <p className="text-xs text-slate-500">Paiement rapide sans inscription</p>
                      </div>
                    </div>
                  </button>

                  {/* Option 2: Se connecter */}
                  <button
                    onClick={() => setAuthMode('login')}
                    className="w-full p-4 bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-2xl hover:border-slate-400 transition-all text-left"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-slate-600 rounded-xl flex items-center justify-center">
                        <User className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">J'ai déjà un compte</p>
                        <p className="text-xs text-slate-500">Me connecter avec mon email</p>
                      </div>
                    </div>
                  </button>

                  {/* Option 3: S'inscrire */}
                  <button
                    onClick={() => setAuthMode('register')}
                    className="w-full p-4 bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-2xl hover:border-slate-400 transition-all text-left"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-slate-600 rounded-xl flex items-center justify-center">
                        <Mail className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">Créer un compte</p>
                        <p className="text-xs text-slate-500">Nouveau sur AgroRente</p>
                      </div>
                    </div>
                  </button>
                </div>
              )}

              {/* Mode QUICK - Téléphone uniquement */}
              {authMode === 'quick' && (
                <form onSubmit={(e) => { e.preventDefault(); handleQuickStart(); }} className="space-y-4">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Entrez votre numéro pour recevoir le reçu (optionnel)
                  </p>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="07 XX XX XX XX"
                      className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-800 border-2 border-transparent rounded-2xl focus:border-emerald-500 transition-all font-bold text-sm"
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

              {/* Mode LOGIN */}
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
                      className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-800 border-2 border-transparent rounded-2xl focus:border-emerald-500 transition-all font-bold text-sm"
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
                      className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-800 border-2 border-transparent rounded-2xl focus:border-emerald-500 transition-all font-bold text-sm"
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

              {/* Mode REGISTER */}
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
                      className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-800 border-2 border-transparent rounded-2xl focus:border-emerald-500 transition-all font-bold text-sm"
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
                      className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-800 border-2 border-transparent rounded-2xl focus:border-emerald-500 transition-all font-bold text-sm"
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

            {/* Footer info */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 text-center text-xs text-slate-500">
              🔒 Paiement sécurisé via CinetPay / Flutterwave
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PremiumPage;