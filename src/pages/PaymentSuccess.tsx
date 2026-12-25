import React, { useEffect, useState } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { CheckCircle, XCircle, Loader2, ArrowRight, Home } from 'lucide-react';
import { paymentService, PLANS, PlanId } from '../services/paymentService';
import { useAuth } from '../context/AuthContext';
import { pb, isPocketBaseConfigured } from '../lib/pocketbase';

type Status = 'processing' | 'success' | 'error';

const PaymentSuccess: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<Status>('processing');
  const [error, setError] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();

  const orderId = searchParams.get('order');
  const planId = searchParams.get('plan') as PlanId | null;

  // Détecter mode développement/simulation (strictement bloqué en production avec backend réel)
  const isDevParam = searchParams.get('dev') === 'true';
  const isMockOrder = Boolean(orderId && (orderId.startsWith('MOCK-') || orderId.startsWith('POC-')));
  const isLocalSimulationAllowed = !import.meta.env.PROD || !isPocketBaseConfigured;
  const isDev = isDevParam && isLocalSimulationAllowed;

  useEffect(() => {
    const activate = async () => {
      const effectiveUser = user || pb.authStore.model;
      if (!orderId || !planId || !effectiveUser) {
        setError('Paramètres de paiement invalides.');
        setStatus('error');
        return;
      }

      // Protection anti-fraude : empêche le contournement ?order=POC-...&dev=true en production réelle
      if (isMockOrder && !isLocalSimulationAllowed) {
        setError('Référence de paiement non autorisée en production. Veuillez passer par le règlement officiel.');
        setStatus('error');
        return;
      }

      try {
        // Mode simulation / POC autonome
        if (isDev && isMockOrder) {
          await paymentService.activateSubscription(orderId, planId);
          setStatus('success');
          setTimeout(() => navigate('/simulator'), 3500);
          return;
        }

        // Mode production - activation réelle vérifiée
        await paymentService.activateSubscription(orderId, planId);
        setStatus('success');
        setTimeout(() => navigate('/simulator'), 3000);
      } catch (err: unknown) {
        console.error('Activation error:', err);
        setError(err instanceof Error ? err.message : "Une erreur s'est produite lors de l'activation.");
        setStatus('error');
      }
    };

    activate();
  }, [orderId, planId, user, navigate, isDev, isMockOrder, isLocalSimulationAllowed]);

  const plan = planId ? PLANS[planId] : null;

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-slate-50 dark:bg-slate-950">
      <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-[2.5rem] p-10 shadow-2xl border border-slate-100 dark:border-slate-800 text-center space-y-8">

        {status === 'processing' && (
          <>
            <div className="w-20 h-20 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mx-auto animate-pulse">
              <Loader2 className="h-10 w-10 text-emerald-600 animate-spin" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">
                Activation en cours…
              </h1>
              <p className="text-slate-500 dark:text-slate-400 font-medium">
                Nous activons votre accès {plan?.name}. Cela ne prendra que quelques secondes.
              </p>
            </div>
          </>
        )}

        {status === 'success' && (
          <>
            {/* Badge Mode Test */}
            {isDev && isMockOrder && (
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-amber-100 dark:bg-amber-900/30 border border-amber-300 dark:border-amber-700 rounded-full text-amber-700 dark:text-amber-400 text-xs font-bold uppercase tracking-wider">
                <span className="w-2 h-2 bg-amber-500 rounded-full animate-pulse"></span>
                Mode Test - Simulation
              </div>
            )}
            
            <div className="w-20 h-20 rounded-full bg-emerald-500 flex items-center justify-center mx-auto shadow-xl shadow-emerald-200 dark:shadow-none">
              <CheckCircle className="h-10 w-10 text-white" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">
                {isDev && isMockOrder ? '✅ Paiement Simulé !' : `Bienvenue, ${plan?.name} !`}
              </h1>
              <p className="text-slate-500 dark:text-slate-400 font-medium">
                {isDev && isMockOrder 
                  ? 'En mode test, aucun vrai paiement n\'a été effectué. L\'accès est activé pour les essais.'
                  : 'Votre accès est activé. Vous avez maintenant accès à tous les dossiers experts.'
                }
              </p>
            </div>
            <div className="p-6 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl text-sm font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-3">
              <CheckCircle className="h-5 w-5 shrink-0" />
              Redirection automatique vers le Knowledge Hub…
            </div>
            <Link
              to="/articles"
              className="flex items-center justify-center gap-3 w-full py-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm uppercase tracking-widest rounded-2xl transition-all shadow-lg shadow-emerald-200/50 dark:shadow-none"
            >
              Explorer le Hub maintenant <ArrowRight className="h-4 w-4" />
            </Link>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="w-20 h-20 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mx-auto">
              <XCircle className="h-10 w-10 text-red-500" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">
                Problème d'activation
              </h1>
              <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">
                {error}
              </p>
              <p className="text-slate-400 text-xs">
                Votre paiement a bien été reçu. Contactez-nous si le problème persiste.
              </p>
            </div>
            <div className="flex gap-4">
              <Link
                to="/"
                className="flex-1 flex items-center justify-center gap-2 py-3 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-white font-bold text-sm rounded-2xl transition-all hover:bg-slate-200"
              >
                <Home className="h-4 w-4" /> Accueil
              </Link>
              <Link
                to="/profile"
                className="flex-1 flex items-center justify-center gap-2 py-3 bg-emerald-600 text-white font-bold text-sm rounded-2xl transition-all hover:bg-emerald-500"
              >
                Mon profil
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default PaymentSuccess;
