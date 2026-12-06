import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calculator, ArrowRight, Zap, CheckCircle2, Sparkles, Layers } from 'lucide-react';
import FreeSimulator from '../components/simulator/FreeSimulator';
import PremiumSimulator from '../components/simulator/PremiumSimulator';
import MultiCropWizard from '../components/simulator/MultiCropWizard';

const Simulator = () => {
  const [searchParams] = useSearchParams();
  const cropParam = searchParams.get('crop') || '';
  const landIdParam = searchParams.get('land_id') || '';
  const modeParam = searchParams.get('mode') as 'free' | 'premium' | 'multicrop' | null;

  const [mode, setMode] = useState<'selection' | 'free' | 'premium' | 'multicrop'>(() => {
    if (modeParam === 'free' || modeParam === 'premium' || modeParam === 'multicrop') return modeParam;
    if (cropParam) return 'free';
    return 'selection';
  });

  const [initialData, setInitialData] = useState<Record<string, unknown> | null>(() =>
    cropParam || landIdParam ? { cropId: cropParam, landId: landIdParam } : null
  );

  useEffect(() => {
    if (cropParam || landIdParam) {
      setInitialData((prev) => ({
        ...(prev || {}),
        ...(cropParam ? { cropId: cropParam } : {}),
        ...(landIdParam ? { landId: landIdParam } : {}),
      }));
      if (modeParam === 'premium' || modeParam === 'multicrop') setMode(modeParam);
      else if (modeParam === 'free' || cropParam) setMode((curr) => (curr === 'selection' || modeParam === 'free' ? 'free' : curr));
    }
  }, [cropParam, landIdParam, modeParam]);

  const handleUpgrade = (data?: Record<string, unknown>) => {
    if (data) {
      setInitialData(data);
    }
    setMode('premium');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToSelection = () => {
    setMode('selection');
    setInitialData(null);
  };

  if (mode === 'free') {
    return (
      <div className="max-w-6xl mx-auto pb-20 space-y-6">
        <button
          type="button"
          onClick={handleBackToSelection}
          className="text-sm font-bold text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center gap-2"
        >
          ← Retour au choix du simulateur
        </button>
        <FreeSimulator onUpgrade={handleUpgrade} initialData={initialData} />
      </div>
    );
  }

  if (mode === 'premium') {
    return (
      <div className="max-w-6xl mx-auto pb-20 space-y-6">
        <button
          type="button"
          onClick={handleBackToSelection}
          className="text-sm font-bold text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center gap-2"
        >
          ← Retour au choix du simulateur
        </button>
        <PremiumSimulator initialData={initialData} />
      </div>
    );
  }

  if (mode === 'multicrop') {
    return (
      <div className="max-w-6xl mx-auto pb-20 space-y-6">
        <button
          type="button"
          onClick={handleBackToSelection}
          className="text-sm font-bold text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center gap-2"
        >
          ← Retour au choix du simulateur
        </button>
        <MultiCropWizard
          initialLandId={landIdParam || undefined}
          onSwitchToMono={() => setMode('premium')}
        />
      </div>
    );
  }

  // Landing / Selection Mode (Full Dark Mode support + honest feature descriptions)
  return (
    <div className="max-w-6xl mx-auto pb-20">
      <header className="space-y-4 text-center mb-14">
        <h1 className="text-4xl lg:text-5xl font-black text-slate-900 dark:text-white tracking-tight">
          Choisissez votre <span className="text-emerald-600 dark:text-emerald-400">Niveau d'Analyse</span>
        </h1>
        <p className="text-slate-600 dark:text-slate-400 max-w-2xl text-lg mx-auto font-medium">
          Testez rapidement la faisabilité d'une filière (culture, élevage ou pisciculture) ou générez un dossier d'Audit Expert bancable sur 5 ans.
        </p>
      </header>

      <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto px-2 sm:px-4">
        {/* Free Option */}
        <div className="group bg-white dark:bg-slate-900 rounded-[2rem] p-8 border border-slate-200 dark:border-slate-800 shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
            <Calculator className="w-32 h-32 text-slate-900 dark:text-white" />
          </div>

          <div className="relative z-10 flex flex-col h-full">
            <div className="w-14 h-14 bg-slate-100 dark:bg-slate-800 rounded-2xl flex items-center justify-center mb-6">
              <Zap className="w-7 h-7 text-slate-900 dark:text-emerald-400" />
            </div>

            <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-2">Diagnostic Rapide</h3>
            <p className="text-slate-500 dark:text-slate-400 font-medium mb-8">
              Évaluez la viabilité d'un projet en 2 minutes avec un premier ordre de grandeur de rentabilité.
            </p>

            <ul className="space-y-3 mb-8 flex-grow">
              <li className="flex items-center gap-3 text-sm font-bold text-slate-700 dark:text-slate-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                Localisation GPS & profil zonal estimé
              </li>
              <li className="flex items-center gap-3 text-sm font-bold text-slate-700 dark:text-slate-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                Score de faisabilité (Végétal, Élevage, Pisciculture)
              </li>
              <li className="flex items-center gap-3 text-sm font-bold text-slate-700 dark:text-slate-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                Ordre de grandeur CA & Profit An 1
              </li>
            </ul>

            <button
              type="button"
              onClick={() => setMode('free')}
              className="w-full py-4 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white font-black uppercase tracking-widest text-xs hover:bg-emerald-600 dark:hover:bg-emerald-500 transition-colors flex items-center justify-center gap-2"
            >
              Lancer Gratuitement <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Premium Option */}
        <div className="group bg-emerald-900 rounded-[2rem] p-8 border border-emerald-800 shadow-2xl shadow-emerald-900/20 relative overflow-hidden">
          <div className="absolute -top-12 -right-12 w-64 h-64 bg-emerald-500/20 rounded-full blur-3xl group-hover:bg-emerald-500/30 transition-colors" />

          <div className="relative z-10 flex flex-col h-full">
            <div className="flex justify-between items-start mb-6">
              <div className="w-14 h-14 bg-emerald-500/20 rounded-2xl flex items-center justify-center">
                <Sparkles className="w-7 h-7 text-emerald-400" />
              </div>
              <span className="bg-emerald-500 text-white text-xs font-black uppercase px-3 py-1 rounded-full tracking-widest">
                Recommandé
              </span>
            </div>

            <h3 className="text-2xl font-black text-white mb-2">Audit Expert & Business Plan</h3>
            <p className="text-emerald-100/80 font-medium mb-8">
              Modélisation agro-financière complète sur 5 ans avec ratios bancaires, stress-tests et rapport PDF/Excel téléchargeable.
            </p>

            <ul className="space-y-3 mb-8 flex-grow">
              <li className="flex items-center gap-3 text-sm font-bold text-emerald-50">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                Compte de résultat, amortissements & trésorerie 5 ans
              </li>
              <li className="flex items-center gap-3 text-sm font-bold text-emerald-50">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                TRI, VAN, point mort & stress-tests de sensibilité
              </li>
              <li className="flex items-center gap-3 text-sm font-bold text-emerald-50">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                Rapport PDF Bancable (9 sections) & Export Excel
              </li>
            </ul>

            <button
              type="button"
              onClick={() => setMode('premium')}
              className="w-full py-4 rounded-xl bg-emerald-500 text-white font-black uppercase tracking-widest text-xs hover:bg-emerald-400 transition-colors flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25"
            >
              Démarrer l'Audit Expert <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Multi-Crop & Market Recommendation Option (Open to all) */}
        <div className="group bg-gradient-to-br from-slate-900 to-teal-950 rounded-[2rem] p-8 border border-teal-800 shadow-2xl relative overflow-hidden">
          <div className="relative z-10 flex flex-col h-full">
            <div className="flex justify-between items-start mb-6">
              <div className="w-14 h-14 bg-teal-500/20 rounded-2xl flex items-center justify-center">
                <Layers className="w-7 h-7 text-teal-300" />
              </div>
              <span className="bg-teal-500 text-white text-[11px] font-black uppercase px-3 py-1 rounded-full tracking-widest">
                Ouvert à tous
              </span>
            </div>

            <h3 className="text-2xl font-black text-white mb-2">Multi-Cultures & Marchés</h3>
            <p className="text-teal-100/80 font-medium mb-8">
              Compartimentez votre parcelle en plusieurs lots (végétal, élevage, pisciculture) ou laissez-vous guider par les marchés de votre pays.
            </p>

            <ul className="space-y-3 mb-8 flex-grow">
              <li className="flex items-center gap-3 text-sm font-bold text-teal-50">
                <CheckCircle2 className="w-5 h-5 text-teal-400 shrink-0" />
                3 portefeuilles recommandés selon les marchés live (PAM / FAO)
              </li>
              <li className="flex items-center gap-3 text-sm font-bold text-teal-50">
                <CheckCircle2 className="w-5 h-5 text-teal-400 shrink-0" />
                Rotations, cultures intercalaires & mutualisation des équipements
              </li>
              <li className="flex items-center gap-3 text-sm font-bold text-teal-50">
                <CheckCircle2 className="w-5 h-5 text-teal-400 shrink-0" />
                Calendrier Gantt & trésorerie mensuelle consolidée
              </li>
            </ul>

            <button
              type="button"
              onClick={() => setMode('multicrop')}
              className="w-full py-4 rounded-xl bg-teal-500 text-white font-black uppercase tracking-widest text-xs hover:bg-teal-400 transition-colors flex items-center justify-center gap-2 shadow-lg shadow-teal-500/25"
            >
              Compartimenter ma parcelle <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Simulator;
