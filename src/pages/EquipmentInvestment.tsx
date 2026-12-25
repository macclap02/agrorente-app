import React, { useState } from 'react';
import {
  ArrowLeft,
  ThermometerSnowflake,
  Tractor,
  Info,
  Calculator,
  Zap,
  ShieldCheck,
  CheckCircle,
  Briefcase,
  Globe2,
  ArrowRight,
  Lock,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { crops } from '../data/crops';
import { calculateColdRoomSizing } from '../services/coldChainService';
import { MachineryBrokerageModal } from '../components/brokerage/MachineryBrokerageModal';
import { SeniorPartnerModal } from '../components/brokerage/SeniorPartnerModal';
import AntiScamBanner from '../components/common/AntiScamBanner';
import { useCountryPack } from '../context/CountryPackContext';
import { useAuth } from '../context/AuthContext';
import { canAccessMachineryBrokerage } from '../utils/premium';

const EquipmentInvestment = () => {
  const { user } = useAuth();
  const { activePack } = useCountryPack();
  const hasBrokerageAccess = canAccessMachineryBrokerage(user);
  const [area, setArea] = useState('2');
  const [selectedCrop, setSelectedCrop] = useState('');
  const [isBrokerageOpen, setIsBrokerageOpen] = useState(false);
  const [isSeniorPartnerOpen, setIsSeniorPartnerOpen] = useState(false);

  // 1. Calcul Automatique de la Taille
  const getSizingResult = () => {
    if (!area || !selectedCrop) return null;
    
    const numArea = parseFloat(area);
    const cropData = crops.find(c => c.id === selectedCrop);
    
    if (!cropData) return null;

    return calculateColdRoomSizing(numArea, cropData.id, cropData.keyPoints?.yield as any, cropData.name);
  };

  const sizingResult = getSizingResult();

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl animate-fadeIn">
      <Link to="/" className="inline-flex items-center text-slate-500 hover:text-emerald-600 mb-6 transition-colors font-semibold">
        <ArrowLeft className="w-5 h-5 mr-2" />
        Retour à l'accueil
      </Link>

      <div className="text-center mb-16">
        <h1 className="text-4xl md:text-5xl font-black text-slate-900 dark:text-white mb-6">
          Sécurisez vos récoltes, <br />
          <span className="text-emerald-600">multipliez vos marges.</span>
        </h1>
        <p className="text-lg text-slate-600 dark:text-slate-400 max-w-3xl mx-auto">
          En Afrique, l'absence de mécanisation et de chaîne du froid entraîne jusqu'à 40 % de pertes post-récolte.
          AgroRente Africa et son Desk de Courtage (Bénin &amp; Partenaires Agréés) vous donnent accès aux meilleurs équipements avec accompagnement exonération douanière et financement.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-8 mb-16">
        {/* Mécanisation */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 shadow-xl border border-slate-100 dark:border-slate-800 flex flex-col">
          <div className="w-14 h-14 bg-amber-100 dark:bg-amber-900/30 rounded-2xl flex items-center justify-center mb-6">
            <Tractor className="w-7 h-7 text-amber-600" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">Machinisme Agricole</h2>
          <p className="text-slate-600 dark:text-slate-400 mb-6 flex-grow">
            Tracteurs Hürlimann, Iseki et implements Galucho. Travaillez plus vite, plus profond, et optimisez la structure de votre sol pour des rendements exceptionnels.
          </p>
          <ul className="space-y-3 mb-8">
            <li className="flex items-center gap-3 text-sm font-medium text-slate-700 dark:text-slate-300">
              <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0" />
              Gain de temps (jusqu'à 10x plus rapide que le manuel)
            </li>
            <li className="flex items-center gap-3 text-sm font-medium text-slate-700 dark:text-slate-300">
              <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0" />
              Gestion télématique IoT (sécurité vol & carburant)
            </li>
            <li className="flex items-center gap-3 text-sm font-medium text-slate-700 dark:text-slate-300">
              <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0" />
              Exonération Douanière (Code des investissements)
            </li>
          </ul>
          <div className="mt-auto flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() => setIsBrokerageOpen(true)}
              className="flex-1 py-3 px-5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-sm transition-colors"
            >
              Demander un devis courtage
            </button>
            <Link to="/simulator" className="py-3 px-5 bg-slate-900 dark:bg-slate-800 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-colors text-center">
              Simuler ROI
            </Link>
          </div>
        </div>

        {/* Chaîne du froid */}
        <div className="bg-emerald-600 rounded-3xl p-8 shadow-xl text-white flex flex-col relative overflow-hidden">
          <div className="absolute -right-10 -top-10 opacity-10">
            <ThermometerSnowflake className="w-64 h-64" />
          </div>
          <div className="relative z-10">
            <div className="w-14 h-14 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center mb-6">
              <ThermometerSnowflake className="w-7 h-7 text-white" />
            </div>
            <h2 className="text-2xl font-bold mb-2">Chambres Froides Purever Group</h2>
            <div className="flex gap-2 mb-4">
              <span className="bg-white/20 text-xs px-2.5 py-1 rounded-full font-bold">Gamme OPTIMA</span>
              <span className="bg-white/20 text-xs px-2.5 py-1 rounded-full font-bold">Gamme MATRIX</span>
            </div>
            <p className="text-emerald-50 text-sm mb-6 leading-relaxed">
              Conservez tomates, mangues, légumes et viandes sans brader vos prix. Purever conçoit des enceintes isothermes haute densité PIR certifiées pour le climat tropical africain.
            </p>
            <ul className="space-y-3 mb-8">
              <li className="flex items-center gap-3 text-sm font-medium text-emerald-50">
                <CheckCircle className="w-5 h-5 shrink-0" />
                Purever OPTIMA : Modulaire cam-lock rapide pour maraîchers (6 à 30 m³)
              </li>
              <li className="flex items-center gap-3 text-sm font-medium text-emerald-50">
                <CheckCircle className="w-5 h-5 shrink-0" />
                Purever MATRIX : Modulaire industriel passage palette pour coopératives (40 à 100+ m³)
              </li>
              <li className="flex items-center gap-3 text-sm font-medium text-emerald-50">
                <ShieldCheck className="w-5 h-5 shrink-0" />
                Groupes frigorifiques tropicalisés certifiés +43°C ambiant
              </li>
              <li className="flex items-center gap-3 text-xs text-emerald-100 bg-emerald-700/50 p-2.5 rounded-xl border border-emerald-500/40">
                <Info className="w-4 h-4 shrink-0 mr-1.5 inline" />
                Alimentation standard Réseau ou Groupe électrogène (Purever ne fournit pas d'énergie solaire).
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Sizing Engine & Scenarios */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-slate-100 dark:border-slate-800 overflow-hidden">
        <div className="p-8 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
          <div className="flex items-center gap-3 mb-2">
            <Calculator className="w-6 h-6 text-blue-600" />
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">Dimensionnement Dynamique : Purever OPTIMA ou MATRIX ?</h3>
          </div>
          <p className="text-slate-600 dark:text-slate-400 text-sm">
            Agrorente Africa analyse votre flux entrant de récolte pour vous recommander la taille exacte de chambre froide parmi les gammes du groupe Purever, sans surdimensionnement inutile.
          </p>
        </div>

        <div className="p-8 grid lg:grid-cols-12 gap-8 relative">
          {!hasBrokerageAccess && (
            <div className="lg:col-span-12 rounded-2xl bg-slate-900 text-white p-6 border border-emerald-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5 max-w-2xl">
                <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-300 shrink-0">
                  <Lock className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-black uppercase tracking-wider text-amber-300">
                    Accès Qualifié · Packs Exploitant &amp; Investisseur
                  </p>
                  <p className="text-sm font-bold text-white">
                    Le dimensionnement froid industriel et le courtage matériel (Hürlimann, Iseki, Purever) sont réservés aux exploitants sérieux et investisseurs.
                  </p>
                  <p className="text-xs text-slate-300">
                    Exclu du compte Gratuit et du Pass Campagne (2 000 FCFA) afin de réserver notre Desk Courtage aux projets disposant d’une assise foncière ou d’investissement réelle.
                  </p>
                </div>
              </div>
              <Link
                to="/premium"
                className="shrink-0 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider text-center transition-colors"
              >
                Activer Pack Exploitant
              </Link>
            </div>
          )}

          {/* Formulaire */}
          <div className={`lg:col-span-4 space-y-6 ${!hasBrokerageAccess ? 'opacity-50 pointer-events-none select-none' : ''}`}>
            <div>
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">
                Type de culture (Périssable)
              </label>
              <select 
                value={selectedCrop} 
                onChange={(e) => setSelectedCrop(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
              >
                <option value="">Sélectionnez une culture...</option>
                {crops.filter(c => c.category === 'alternative' || c.name.toLowerCase().includes('tomate') || c.name.toLowerCase().includes('mara')).map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">
                Surface exploitée (Hectares)
              </label>
              <input 
                type="number" 
                value={area} 
                onChange={(e) => setArea(e.target.value)}
                min="0.5" step="0.5"
                className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
              />
            </div>

            {sizingResult && (
              <div className="bg-blue-50 dark:bg-blue-900/20 p-5 rounded-2xl border border-blue-100 dark:border-blue-800 animate-slideUp">
                <p className="text-xs font-bold uppercase tracking-widest text-blue-600 dark:text-blue-400 mb-2">Flux de Récolte Estimé</p>
                <p className="text-sm text-slate-700 dark:text-slate-300 mb-1">
                  Volume total récolte : <strong>~{sizingResult.totalYieldTonnes.toFixed(1)} Tonnes</strong>
                </p>
                <p className="text-sm text-slate-700 dark:text-slate-300 mb-1">
                  Flux entrant quotidien : <strong>~{sizingResult.dailyInflowKg.toFixed(0)} Kg/jour</strong> (étalement sur {sizingResult.harvestWeeks} sem)
                </p>
                <p className="text-xs text-blue-700 dark:text-blue-300 mt-2 font-medium">
                  → Dimensionnement recommandé : <strong>{sizingResult.moduleRec.volumeM3} m³</strong>
                </p>
              </div>
            )}
          </div>

          {/* Recommandations */}
          <div className="lg:col-span-8 space-y-6">
            {sizingResult ? (
              <div className="animate-fadeIn">
                <div className="bg-emerald-50 dark:bg-emerald-900/20 border-2 border-emerald-500 p-6 rounded-2xl mb-8 flex flex-col sm:flex-row items-start gap-4">
                  <div className="w-12 h-12 bg-emerald-500 text-white rounded-xl flex items-center justify-center shrink-0">
                    <CheckCircle className="w-6 h-6" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="bg-emerald-600 text-white text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full">
                        Série {sizingResult.moduleRec.series}
                      </span>
                      <span className="text-xs text-slate-500 font-bold">
                        {sizingResult.moduleRec.modelCode}
                      </span>
                    </div>
                    <h4 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
                      {sizingResult.moduleRec.name}
                    </h4>
                    <p className="text-emerald-700 dark:text-emerald-400 font-semibold text-sm mb-2">
                      Capacité utile : {sizingResult.moduleRec.capacity} (~{sizingResult.moduleRec.volumeM3} m³)
                    </p>
                    <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed mb-3">
                      {sizingResult.moduleRec.desc}
                    </p>
                    <div className="bg-white/80 dark:bg-slate-800/80 p-3 rounded-xl border border-emerald-200 dark:border-emerald-800/50 text-xs text-slate-700 dark:text-slate-300 space-y-1">
                      <div>⚡ <strong>Alimentation requise :</strong> {sizingResult.moduleRec.powerSupply}</div>
                      <div>💰 <strong>Budget équipement estimé :</strong> ~{sizingResult.moduleRec.priceFcfa.toLocaleString('fr-FR')} FCFA</div>
                    </div>
                  </div>
                </div>

                <h4 className="text-lg font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                  <Zap className="w-5 h-5 text-amber-500" />
                  Scénarios Énergétiques Réalistes
                </h4>
                <p className="text-xs text-slate-500 mb-4">
                  Note constructeur : Le groupe Purever fabrique les chambres froides et groupes frigorifiques certifiés (230V/400V) mais ne commercialise pas de panneaux solaires. Voici les 2 options d'alimentation terrain en Afrique de l'Ouest :
                </p>
                
                <div className="grid sm:grid-cols-2 gap-4">
                  {/* Scénario 1 : Réseau + Secours */}
                  <div className="bg-slate-50 dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 relative overflow-hidden group">
                    <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500"></div>
                    <h5 className="font-bold text-slate-800 dark:text-slate-200 mb-4 uppercase text-xs tracking-wider">
                      Option A : Réseau Électrique + Groupe Secours
                    </h5>
                    <div className="space-y-3 relative z-10">
                      <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-700 pb-2">
                        <span className="text-sm text-slate-500">Raccordement / Inverseur</span>
                        <span className="font-bold text-slate-900 dark:text-white">~ 2 000 000 FCFA</span>
                      </div>
                      <div className="flex justify-between items-center pb-2">
                        <span className="text-sm text-slate-500">Coût Mensuel Électricité</span>
                        <span className="font-bold text-emerald-600">~ 140 000 FCFA</span>
                      </div>
                      <div className="pt-2">
                        <p className="text-xs text-slate-500 italic flex items-start gap-1.5 leading-tight">
                          <CheckCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-500" />
                          Solution la plus économique à l'exploitation si la zone dispose d'un réseau électrique stable.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Scénario 2 : Groupe continu */}
                  <div className="bg-amber-50 dark:bg-amber-900/10 rounded-2xl p-5 border border-amber-200 dark:border-amber-800 relative overflow-hidden shadow-sm">
                    <div className="absolute top-0 left-0 w-1 h-full bg-amber-500"></div>
                    <div className="absolute -right-4 -bottom-4 opacity-10">
                      <Zap className="w-24 h-24 text-amber-500" />
                    </div>
                    <h5 className="font-bold text-amber-800 dark:text-amber-400 mb-4 uppercase text-xs tracking-wider">
                      Option B : Groupe Électrogène Continu (Zone Isolée)
                    </h5>
                    <div className="space-y-3 relative z-10">
                      <div className="flex justify-between items-center border-b border-amber-200/50 dark:border-amber-800/50 pb-2">
                        <span className="text-sm text-slate-600 dark:text-slate-400">Investissement Groupe Diesel</span>
                        <span className="font-bold text-slate-900 dark:text-white">~ 8 000 000 FCFA</span>
                      </div>
                      <div className="flex justify-between items-center pb-2">
                        <span className="text-sm text-slate-600 dark:text-slate-400">Carburant Gasoil Station</span>
                        <span className="font-bold text-red-600">~ 350 000 FCFA / mois</span>
                      </div>
                      <div className="pt-2">
                        <p className="text-xs text-amber-700 dark:text-amber-500 font-medium flex items-start gap-1.5 leading-tight">
                          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          Indispensable en zone rurale reculée. À coupler avec un entretien périodique rigoureux du groupe.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-full bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center p-8 text-center min-h-[300px]">
                <Calculator className="w-12 h-12 text-slate-400 mb-4 opacity-50" />
                <p className="text-slate-500 font-medium">
                  Sélectionnez une culture et une surface pour générer le rapport de dimensionnement et les comparatifs énergétiques.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bloc Sobre Desk Courtage Bénin & Réseau Partenaires Seniors Pays */}
      <AntiScamBanner className="mt-8" />

      <div className="mt-6 rounded-3xl bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 text-white p-8 border border-emerald-500/30 shadow-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2.5 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-black uppercase tracking-wider border border-emerald-400/30">
            <Globe2 className="h-3.5 w-3.5" /> Accompagnement Desk Bénin &amp; Partenaires Agréés
          </div>
          <h3 className="text-2xl font-black text-white">
            Importation de matériel agricole, exonérations douanières &amp; réseau pays
          </h3>
          <p className="text-sm text-slate-300 leading-relaxed">
            Notre Desk Courtage basé au Bénin coordonne les commandes constructeurs et s’appuie sur des partenaires seniors locaux pour l’interface administrative, le financement et le suivi terrain dans chaque pays.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setIsBrokerageOpen(true)}
            className="px-6 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all"
          >
            Lancer une demande de courtage <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsSeniorPartnerOpen(true)}
            className="px-6 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-black text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all"
          >
            <Briefcase className="h-4 w-4 text-emerald-300" />
            Devenir Partenaire Senior Pays
          </button>
        </div>
      </div>

      <MachineryBrokerageModal
        isOpen={isBrokerageOpen}
        onClose={() => setIsBrokerageOpen(false)}
        preselectedAreaHa={parseFloat(area) || 2}
        cropId={selectedCrop || undefined}
        country={activePack?.countryName || 'Bénin'}
      />

      <SeniorPartnerModal
        isOpen={isSeniorPartnerOpen}
        onClose={() => setIsSeniorPartnerOpen(false)}
        defaultCountry={activePack?.countryName || 'Bénin'}
      />
    </div>
  );
};

export default EquipmentInvestment;
