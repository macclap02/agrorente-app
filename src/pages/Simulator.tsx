import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Calculator, ArrowRight, Zap, CheckCircle2, Sparkles, Layers } from 'lucide-react';
import FreeSimulator from '../components/simulator/FreeSimulator';
import PremiumSimulator from '../components/simulator/PremiumSimulator';
import MultiCropWizard from '../components/simulator/MultiCropWizard';
import type { SoilType } from '../services/cropSoilClimateMatcher';
import type { WaterAccessType } from '../types/multiCrop';

interface SimulatorProps {
  forcedMode?: 'free' | 'premium' | 'multicrop';
}

const VALID_SOILS: SoilType[] = ['sableux', 'argileux', 'limoneux', 'franco-sableux', 'latéritique'];
const VALID_WATERS: WaterAccessType[] = ['none', 'rain', 'well', 'borehole', 'river'];

const Simulator: React.FC<SimulatorProps> = ({ forcedMode }) => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const cropParam = searchParams.get('crop') || '';
  const landIdParam = searchParams.get('land_id') || '';
  const areaParam = parseFloat(searchParams.get('area') || '');
  const countryParam = searchParams.get('country') || '';
  const soilParamRaw = searchParams.get('soil') || '';
  const soilParam = VALID_SOILS.includes(soilParamRaw as SoilType) ? (soilParamRaw as SoilType) : undefined;
  const waterParamRaw = searchParams.get('water') || '';
  const waterParam = VALID_WATERS.includes(waterParamRaw as WaterAccessType) ? (waterParamRaw as WaterAccessType) : undefined;
  const presetParamRaw = searchParams.get('preset');
  const presetParam =
    presetParamRaw === '3sisters' || presetParamRaw === 'agroforestry' ? presetParamRaw : undefined;
  const modeParam = (forcedMode || searchParams.get('mode')) as 'free' | 'premium' | 'multicrop' | null;

  const [mode, setMode] = useState<'selection' | 'free' | 'premium' | 'multicrop'>(() => {
    if (modeParam === 'free' || modeParam === 'premium' || modeParam === 'multicrop') return modeParam;
    if (cropParam) return 'free';
    return 'selection';
  });

  const [initialData, setInitialData] = useState<Record<string, unknown> | null>(() =>
    cropParam || landIdParam ? { cropId: cropParam, landId: landIdParam } : null
  );

  useEffect(() => {
    if (forcedMode) {
      setMode(forcedMode);
      return;
    }
    if (cropParam || landIdParam || modeParam) {
      setInitialData((prev) => ({
        ...(prev || {}),
        ...(cropParam ? { cropId: cropParam } : {}),
        ...(landIdParam ? { landId: landIdParam } : {}),
      }));
      if (modeParam === 'premium' || modeParam === 'multicrop') setMode(modeParam);
      else if (modeParam === 'free' || cropParam) setMode((curr) => (curr === 'selection' || modeParam === 'free' ? 'free' : curr));
    }
  }, [cropParam, landIdParam, modeParam, forcedMode]);

  const handleUpgrade = (data?: Record<string, unknown>) => {
    if (data) {
      setInitialData(data);
    }
    setMode('premium');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToSelection = () => {
    if (forcedMode) {
      navigate('/simulator');
      return;
    }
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
          ← Tous les modes du simulateur
        </button>
        <MultiCropWizard
          initialLandId={landIdParam || undefined}
          initialCropId={cropParam || undefined}
          initialAreaHa={Number.isFinite(areaParam) && areaParam > 0 ? areaParam : undefined}
          initialCountry={countryParam || undefined}
          initialSoilTexture={soilParam}
          initialWaterSource={waterParam}
          initialPreset={presetParam}
          onSwitchToMono={() => navigate('/simulator?mode=premium')}
        />
      </div>
    );
  }

  // Landing / Selection Mode (Full Dark Mode support + Parcellage mis en avant dès l'entrée)
  return (
    <div className="max-w-6xl mx-auto pb-20 space-y-10">
      <header className="space-y-4 text-center">
        <h1 className="text-4xl lg:text-5xl font-black text-slate-900 dark:text-white tracking-tight">
          Concevez votre <span className="text-emerald-600 dark:text-emerald-400">Exploitation Agricole</span>
        </h1>
        <p className="text-slate-600 dark:text-slate-400 max-w-2xl text-lg mx-auto font-medium">
          Architectez votre exploitation selon votre profil de projet (maraîchage, verger, vivrier, ferme intégrée ou export) ou lancez directement un audit sur une filière.
        </p>
      </header>

      {/* Mise en avant UX du Studio de Parcellage Adaptatif dès le premier choix */}
      <div className="bg-gradient-to-br from-slate-900 via-teal-950 to-emerald-950 rounded-[2rem] p-7 sm:p-9 border-2 border-teal-500/50 shadow-2xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-teal-500 text-slate-950 text-[11px] font-black uppercase px-3 py-1 rounded-full tracking-widest">
                Recommandé dès 0,5 ha · Adapté à votre profil
              </span>
              <span className="text-xs font-bold text-teal-200">
                🥬 Maraîchage · 🌳 Verger · 🌾 Vivrier · 🐟 Ferme Intégrée · 🚢 Export
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Studio d’Architecture &amp; Parcellage d’Exploitation
            </h2>
            <p className="text-sm sm:text-base text-teal-100/85 leading-relaxed">
              Choisissez votre modèle de projet ou composez vos lots librement : le copilote calcule votre bilan hydrique, équilibre votre trésorerie, détecte les conflits de cultures et n’active que les synergies réellement adaptées à votre exploitation.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/parcellage')}
              className="px-7 py-4 rounded-2xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-black uppercase tracking-widest text-xs transition-colors flex items-center justify-center gap-2 shadow-xl"
            >
              <Layers className="w-4 h-4" /> Ouvrir le Studio Parcellage <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setMode('free')}
              className="px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs flex items-center justify-center gap-2 transition-colors"
            >
              Diagnostic rapide 1 filière
            </button>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6 max-w-5xl mx-auto px-2 sm:px-0">
        {/* Free Option */}
        <div className="group bg-white dark:bg-slate-900 rounded-[2rem] p-8 border border-slate-200 dark:border-slate-800 shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
            <Calculator className="w-32 h-32 text-slate-900 dark:text-white" />
          </div>

          <div className="relative z-10 flex flex-col h-full">
            <div className="w-14 h-14 bg-slate-100 dark:bg-slate-800 rounded-2xl flex items-center justify-center mb-6">
              <Zap className="w-7 h-7 text-slate-900 dark:text-emerald-400" />
            </div>

            <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-2">Diagnostic Rapide (1 filière)</h3>
            <p className="text-slate-500 dark:text-slate-400 font-medium mb-8">
              Évaluez la viabilité d'une culture, d'un élevage ou d'une pisciculture en 2 minutes avec suggestions compagnes & parcellage.
            </p>

            <ul className="space-y-3 mb-8 flex-grow">
              <li className="flex items-center gap-3 text-sm font-bold text-slate-700 dark:text-slate-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                Localisation GPS & profil pédologique estimé
              </li>
              <li className="flex items-center gap-3 text-sm font-bold text-slate-700 dark:text-slate-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                Plantes compagnes, concurrentes & piste de parcellage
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
                Bancable 5 ans
              </span>
            </div>

            <h3 className="text-2xl font-black text-white mb-2">Audit Expert & Business Plan</h3>
            <p className="text-emerald-100/80 font-medium mb-8">
              Modélisation agro-financière complète sur 5 ans avec valorisation des coproduits (dont eau-de-vie), ratios bancaires et rapport PDF/Excel.
            </p>

            <ul className="space-y-3 mb-8 flex-grow">
              <li className="flex items-center gap-3 text-sm font-bold text-emerald-50">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                Diagnostic sol + intercalaires légumineuses & aperçu parcellage
              </li>
              <li className="flex items-center gap-3 text-sm font-bold text-emerald-50">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                Compte de résultat 5 ans, TRI, VAN & valorisation coproduits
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
      </div>
    </div>
  );
};

export default Simulator;
