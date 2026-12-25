import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Sprout,
  Calculator,
  Users,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Landmark,
  Sparkles,
  Layers,
  Globe2,
} from 'lucide-react';
import { resolveAssetUrl } from '../utils/assetsUrl';
import { useCountryPack } from '../context/CountryPackContext';
import { crops as allCrops } from '../data/crops';

const EQUIPMENT_SLIDES = [
  {
    src: '/images/equipment/hurlimann-xe100.webp',
    alt: 'Hürlimann XE 100',
    brand: 'Hürlimann',
    model: 'XE 100',
    label: 'Tracteur Haute Puissance',
  },
  {
    src: '/images/equipment/hurlimann-xe80.webp',
    alt: 'Hürlimann XE 80',
    brand: 'Hürlimann',
    model: 'XE 80',
    label: 'Tracteur Haute Puissance',
  },
  {
    src: '/images/equipment/iseki-tle4550.webp',
    alt: 'Iseki TLE 4550',
    brand: 'Iseki',
    model: 'TLE 4550',
    label: 'Tracteur Compact',
  },
  {
    src: '/images/equipment/iseki-tle3410.webp',
    alt: 'Iseki TLE 3410',
    brand: 'Iseki',
    model: 'TLE 3410',
    label: 'Tracteur Compact',
  },
  {
    src: '/images/equipment/galucho-charrue-ar.webp',
    alt: 'Galucho Charrue AR',
    brand: 'Galucho',
    model: 'Charrue Réversible AR',
    label: 'Outil du Sol',
  },
  {
    src: '/images/equipment/galucho-pulveriseur-gl.webp',
    alt: 'Galucho Pulvériseur GL',
    brand: 'Galucho',
    model: 'Pulvériseur GL',
    label: 'Travail du Sol',
  },
  {
    src: '/images/equipment/galucho-remorque-rb.webp',
    alt: 'Galucho Remorque RB',
    brand: 'Galucho',
    model: 'Remorque RB Basculante',
    label: 'Transport Agricole',
  },
];

const Home = () => {
  const { activePack, availablePacks, setActivePackId } = useCountryPack();
  const [currentSlide, setCurrentSlide] = useState(0);

  // Auto-advance slide every 3.5 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % EQUIPMENT_SLIDES.length);
    }, 3500);
    return () => clearInterval(timer);
  }, []);

  const prevSlide = () => setCurrentSlide(prev => (prev - 1 + EQUIPMENT_SLIDES.length) % EQUIPMENT_SLIDES.length);
  const nextSlide = () => setCurrentSlide(prev => (prev + 1) % EQUIPMENT_SLIDES.length);

  const features = [
    {
      icon: Layers,
      title: 'Parcellage & Architecture Ferme',
      description:
        'Concevez votre découpage parcellaire selon votre profil (maraîchage, verger, vivrier, ferme intégrée ou export) avec copilote agroécologique.',
      link: '/parcellage',
      color: 'text-teal-600 dark:text-teal-400',
    },
    {
      icon: Sprout,
      title: 'Cultures & Valorisations',
      description:
        'Découvrez 79 filières adaptées aux sols africains et leurs débouchés haute valeur (dont distillation / eau-de-vie).',
      link: '/cultures',
      color: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      icon: Calculator,
      title: 'Simulateur & Audit 5 Ans',
      description:
        'Estimation de rendements et Business Plan bancable basés sur les données pédologiques et FAOSTAT.',
      link: '/simulator',
      color: 'text-amber-600 dark:text-amber-400',
    },
    {
      icon: Users,
      title: 'Réseau & Guides',
      description:
        'Accédez à l’annuaire certifié de fournisseurs, coopératives et guides techniques pratiques.',
      link: '/directory',
      color: 'text-blue-600 dark:text-blue-400',
    },
  ];

  const slide = EQUIPMENT_SLIDES[currentSlide];

  return (
    <div className="space-y-20 pb-20">
      {/* Section Héro */}
      <section className="relative h-[500px] flex items-center justify-center rounded-3xl overflow-hidden shadow-2xl animate-fade-in">
        <div className="absolute inset-0 bg-gradient-to-r from-green-900/90 to-emerald-800/80 z-10"></div>
        <img
          src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&q=80&w=1600"
          alt="African Agriculture"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="relative z-20 text-center px-6 max-w-4xl">
          <h1 className="text-4xl md:text-6xl font-extrabold text-white mb-6 leading-tight animate-slideUp">
            Propulsez votre <span className="text-emerald-400">Révolution Agricole</span>
          </h1>
          <p className="text-lg md:text-xl text-emerald-50 mb-10 opacity-90 animate-slideUp delay-200">
            L'intelligence agro-économique au service des exploitants et investisseurs africains.
            Parcelez, simulez et équipez votre projet en toute sérénité.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center animate-slideUp delay-300">
            <Link to="/parcellage" className="btn-primary inline-flex items-center justify-center gap-2">
              <Layers className="h-4 w-4" />
              Parceller mon Terrain
            </Link>
            <Link to="/simulator" className="btn-secondary">
              Lancer un Audit
            </Link>
            <Link to="/cultures" className="px-6 py-3 rounded-xl font-semibold text-white bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 transition-all text-center">
              Explorer les Cultures
            </Link>
          </div>
        </div>
      </section>

      {/* Bandeau Pan-Africain neutre par défaut OU Programme National si activé */}
      {!activePack ? (
        <section className="rounded-3xl bg-white dark:bg-slate-900 p-6 md:p-8 shadow-xl border border-slate-200/80 dark:border-slate-800 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-black uppercase tracking-wider border border-emerald-200 dark:border-emerald-800">
                <Globe2 className="h-3.5 w-3.5" />
                Plateforme Pan-Africaine · Accompagnement Desk Bénin &amp; Partenaires Agréés
              </span>
              <h2 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                Adaptez vos simulations aux dispositifs fiscaux &amp; agricoles de votre pays
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Tous les pays africains sont pris en charge avec leur devise et un simulateur de crédit bonifié / subvention personnalisable. Activez un programme national pré-paramétré en un clic si besoin :
              </p>
            </div>
            <Link
              to="/equipment-investment"
              className="shrink-0 px-5 py-3 rounded-2xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all"
            >
              <Landmark className="h-4 w-4" />
              Desk Courtage &amp; Équipements
            </Link>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {availablePacks.map((pack) => (
              <button
                key={pack.id}
                type="button"
                onClick={() => setActivePackId(pack.id)}
                className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 border border-slate-200 dark:border-slate-700 hover:border-emerald-400 text-xs font-bold text-slate-800 dark:text-slate-200 transition-all inline-flex items-center gap-1.5"
              >
                <span>{pack.flagEmoji}</span>
                <span>{pack.programShortBadge}</span>
              </button>
            ))}
          </div>
        </section>
      ) : (
        <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-emerald-950 to-teal-950 text-white p-6 md:p-10 shadow-2xl border border-emerald-500/30 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-2 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-black uppercase tracking-widest">
                  <Sparkles className="h-3.5 w-3.5" />
                  {activePack.flagEmoji} {activePack.programShortBadge}
                </span>
                <span className="text-xs font-semibold text-emerald-200/80">
                  {activePack.visionReference}
                </span>
              </div>
              <h2 className="text-2xl md:text-3xl font-black tracking-tight">
                {activePack.programName}
              </h2>
              <p className="text-emerald-100/85 text-sm md:text-base leading-relaxed">
                {activePack.programTagline}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to="/simulator"
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-wider inline-flex items-center gap-2 shadow-lg transition-all"
              >
                <Landmark className="h-4 w-4" />
                Simuler avec Financement Public
              </Link>
              <Link
                to="/directory"
                className="bg-white/10 hover:bg-white/20 text-white px-5 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider inline-flex items-center gap-2 border border-white/20 transition-all"
              >
                Pôles & Guichets ({activePack.territorialPoles.length})
              </Link>
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 space-y-3">
            <p className="text-[11px] font-black uppercase tracking-widest text-emerald-300">
              Filières Prioritaires Subventionnées ({activePack.countryName} · Horizon {activePack.horizonYear})
            </p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {activePack.priorityCrops.map((policy) => {
                const crop = allCrops.find((c) => c.id === policy.cropId);
                return (
                  <Link
                    key={policy.cropId}
                    to={`/cultures/${policy.cropId}`}
                    className="bg-white/10 hover:bg-white/15 border border-white/15 rounded-2xl p-3.5 transition-all group"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-black text-sm text-white group-hover:text-emerald-300 transition-colors">
                        {crop?.name || policy.cropId}
                      </span>
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-500/30 text-emerald-200">
                        #{policy.rank}
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-100/80 line-clamp-2">
                      {policy.nationalTarget || policy.subsidyHighlight}
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Section Fonctionnalités */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 px-2">
        {features.map(({ icon: Icon, title, description, link, color }, index) => (
          <Link
            key={index}
            to={link}
            className="premium-card p-8 group transition-all hover:-translate-y-2 border border-slate-100 dark:border-slate-800/50 hover:border-emerald-500/30 dark:hover:border-emerald-500/30"
          >
            <div className={`p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80 w-fit mb-6 group-hover:scale-110 transition-transform ${color}`}>
              <Icon className="h-8 w-8" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3">
              {title}
            </h3>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed mb-6">
              {description}
            </p>
            <div className="flex items-center text-emerald-600 dark:text-emerald-400 font-bold text-sm uppercase tracking-wider">
              En savoir plus <ArrowRight className="h-4 w-4 ml-2 group-hover:translate-x-2 transition-transform" />
            </div>
          </Link>
        ))}
      </div>

      {/* Section Partenaires Équipement — Slideshow */}
      <section className="premium-card p-1 items-center overflow-hidden">
        <div className="grid lg:grid-cols-2">
          {/* Texte gauche */}
          <div className="p-12 space-y-6">
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white leading-tight">
              Nos partenaires <span className="text-emerald-600">Équipement</span>
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-lg">
              Travaillez avec nos fournisseurs agréés en matériel agricole et infrastructures de froid, spécialement adaptés aux conditions et aux sols africains.
            </p>
            <ul className="space-y-4">
              {[
                'Hürlimann (Tracteurs Haute Puissance)',
                'Iseki (Tracteurs Compacts)',
                'Galucho (Outils du Sol & Remorques)',
                'Ardmac / Purever (Chambres Froides OPTIMA & MATRIX)',
              ].map((item, i) => (
                <li key={i} className="flex items-center text-slate-700 dark:text-slate-300">
                  <div className="h-2 w-2 rounded-full bg-emerald-500 mr-3 shrink-0"></div>
                  <span className="font-semibold">{item}</span>
                </li>
              ))}
            </ul>
            <Link to="/equipment-investment" className="inline-block mt-4 text-emerald-700 dark:text-emerald-400 font-bold hover:underline">
              Découvrir nos recommandations de mécanisation et froid →
            </Link>
          </div>

          {/* Slideshow droite */}
          <div className="relative bg-slate-900 min-h-[400px] flex items-center justify-center overflow-hidden">
            {/* Image */}
            <img
              key={currentSlide}
              src={resolveAssetUrl(slide.src)}
              alt={slide.alt}
              loading="lazy"
              className="w-full h-full object-cover absolute inset-0 transition-opacity duration-700 opacity-90"
            />

            {/* Overlay gradient bottom */}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent z-10" />

            {/* Badge brand/model */}
            <div className="absolute bottom-8 left-8 z-20">
              <span className="block text-[10px] uppercase tracking-widest text-emerald-400 font-bold mb-1">
                {slide.brand} · {slide.label}
              </span>
              <span className="text-2xl font-black text-white">{slide.model}</span>
            </div>

            {/* Contrôles navigation */}
            <button
              onClick={prevSlide}
              aria-label="Précédent"
              className="absolute left-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 bg-white/20 backdrop-blur-md hover:bg-white/40 text-white rounded-full flex items-center justify-center transition-all"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={nextSlide}
              aria-label="Suivant"
              className="absolute right-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 bg-white/20 backdrop-blur-md hover:bg-white/40 text-white rounded-full flex items-center justify-center transition-all"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            {/* Indicateurs dots */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex gap-1.5">
              {EQUIPMENT_SLIDES.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentSlide(i)}
                  aria-label={`Slide ${i + 1}`}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i === currentSlide ? 'bg-emerald-400 w-6' : 'bg-white/40 w-1.5'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Call to Action Premium */}
      <section className="bg-slate-900 rounded-[2.5rem] p-16 pb-32 text-center relative overflow-hidden mb-8">
        <div className="absolute -top-24 -left-24 w-64 h-64 bg-emerald-600/20 blur-[100px] rounded-full"></div>
        <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-amber-600/10 blur-[100px] rounded-full"></div>

        <div className="relative z-10 max-w-2xl mx-auto">
          <span className="text-emerald-400 font-bold tracking-widest text-sm uppercase mb-4 block">Abonnement Professionnel</span>
          <h2 className="text-4xl font-bold text-white mb-6">Passez à la vitesse supérieure</h2>
          <p className="text-slate-400 text-lg mb-10">
            Business Plans bancables PDF et Excel, audits agro-économiques multi-filières illimités et analyses de risques.
          </p>
          <Link to="/premium" className="inline-block bg-premium-gold text-white px-10 py-4 rounded-2xl font-bold text-lg hover:shadow-xl hover:shadow-amber-600/20 transition-all active:scale-95">
            Débloquer mon accès Premium
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;