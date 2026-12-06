import React, { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, BookOpen, Clock, Crown, FlaskConical, Lock as LockIcon, Search, X } from 'lucide-react';
import { articleService, Article } from '../services/articleService';
import { useAuth } from '../context/AuthContext';
import ArticleCard from '../components/articles/ArticleCard';
import { accessBadgeLabel, hasArticleAccess, isExploratoryArticle } from '../utils/articleAccess';

type ArticleMeta = Omit<Article, 'content'>;

const LAB_CATEGORY = 'Labo & Pistes';

const Articles: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const legacyId = searchParams.get('id');
  const activeCategory = searchParams.get('cat') || 'Tous';

  const [articles, setArticles] = useState<ArticleMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const { user } = useAuth();

  useEffect(() => {
    let active = true;
    articleService
      .getArticles()
      .then((data) => {
        if (active) setArticles(data);
      })
      .catch((err) => console.error('Error fetching articles:', err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const base = Array.from(new Set(articles.flatMap((a) => a.categories)));
    const hasLab = articles.some((a) => isExploratoryArticle(a));
    return ['Tous', ...base, ...(hasLab ? [LAB_CATEGORY] : [])];
  }, [articles]);

  const handleSelectCategory = (cat: string) => {
    if (cat === 'Tous') {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ cat }, { replace: true });
    }
  };

  const filteredArticles = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    return articles.filter((a) => {
      const matchesCat =
        activeCategory === 'Tous'
          ? true
          : activeCategory === LAB_CATEGORY
            ? isExploratoryArticle(a)
            : a.categories.includes(activeCategory);
      const matchesQuery =
        !needle ||
        a.title.toLowerCase().includes(needle) ||
        a.excerpt.toLowerCase().includes(needle) ||
        a.categories.some((c) => c.toLowerCase().includes(needle)) ||
        a.author.toLowerCase().includes(needle);
      return matchesCat && matchesQuery;
    });
  }, [articles, activeCategory, searchQuery]);

  // Séparation des dossiers validés vs pistes exploratoires pour la vue Hub non filtrée
  const validatedArticles = useMemo(
    () => filteredArticles.filter((a) => !isExploratoryArticle(a)),
    [filteredArticles]
  );
  const exploratoryArticles = useMemo(
    () => filteredArticles.filter((a) => isExploratoryArticle(a)),
    [filteredArticles]
  );

  // Regroupement par thème principal (sans doublon) pour la vue Hub non filtrée
  const themedSections = useMemo(() => {
    const map = new Map<string, ArticleMeta[]>();
    validatedArticles.slice(1).forEach((article) => {
      const theme = article.categories[0] || 'Autres dossiers';
      const list = map.get(theme) || [];
      list.push(article);
      map.set(theme, list);
    });
    return Array.from(map.entries());
  }, [validatedArticles]);

  // Redirection douce des anciens liens ?id=xxx vers la page dédiée /articles/xxx
  if (legacyId) {
    return <Navigate to={`/articles/${encodeURIComponent(legacyId)}`} replace />;
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto py-12 space-y-8 animate-pulse">
        <div className="h-12 w-72 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
        <div className="h-72 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-80 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
          ))}
        </div>
      </div>
    );
  }

  const isFiltered = searchQuery.trim() !== '' || activeCategory !== 'Tous';
  const featuredArticle = !isFiltered ? validatedArticles[0] || filteredArticles[0] : null;
  const featuredBadge = featuredArticle ? accessBadgeLabel(featuredArticle.access_level) : null;
  const featuredLocked = featuredArticle ? !hasArticleAccess(featuredArticle, user) : false;

  return (
    <div className="max-w-7xl mx-auto space-y-12 pb-32 animate-fadeIn">
      <Helmet>
        <title>Hub Knowledge — Guides Techniques & Agronomie | AgroRente Africa</title>
        <meta
          name="description"
          content="Guides culturaux, agroécologie, biocontrôle et analyses de rentabilité pour l'agriculture en Afrique de l'Ouest."
        />
      </Helmet>

      {/* En-tête + Recherche + Filtres */}
      <section className="pt-4 md:pt-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <header className="space-y-3 max-w-2xl">
            <span className="bg-emerald-600 text-white text-xs font-black uppercase tracking-[0.2em] px-4 py-1.5 rounded-full inline-block">
              Hub Knowledge
            </span>
            <h1 className="text-4xl md:text-6xl font-black text-slate-900 dark:text-slate-50 tracking-tighter leading-none">
              Guides & <span className="text-emerald-600">Dossiers</span>
            </h1>
            <p className="text-slate-600 dark:text-slate-400 text-base md:text-lg font-medium leading-relaxed">
              Itinéraires techniques, protection intégrée et analyses de filières. Chaque dossier s'ouvre dans une vue
              de lecture dédiée.
            </p>
          </header>

          <div className="relative w-full md:w-80 group">
            <input
              type="text"
              aria-label="Rechercher un dossier technique"
              placeholder="Rechercher un guide, thème..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-10 py-3.5 bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 rounded-2xl focus:border-emerald-500 transition-all font-semibold text-sm outline-none dark:text-white"
            />
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-emerald-500 transition-colors" />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Effacer la recherche"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => handleSelectCategory(cat)}
              className={`whitespace-nowrap px-4 py-2 rounded-xl font-bold text-xs uppercase tracking-wider transition-all border ${
                activeCategory === cat
                  ? 'bg-emerald-600 border-emerald-600 text-white shadow-md'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-emerald-400'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* État vide */}
      {filteredArticles.length === 0 && (
        <div className="premium-card p-12 text-center space-y-4">
          <BookOpen className="h-10 w-10 text-slate-300 mx-auto" />
          <p className="text-lg font-bold text-slate-700 dark:text-slate-200">
            Aucun dossier ne correspond à votre recherche.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              handleSelectCategory('Tous');
            }}
            className="btn-secondary !py-2.5 !px-5 text-sm"
          >
            Afficher tous les dossiers
          </button>
        </div>
      )}

      {/* À la une (carte isolée qui ouvre la page dédiée) */}
      {featuredArticle && (
        <section className="space-y-5">
          <div className="flex items-center gap-4">
            <h2 className="text-xs font-black text-slate-400 uppercase tracking-[0.25em]">À la une</h2>
            <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          </div>

          <Link
            to={`/articles/${featuredArticle.id}`}
            className="group block relative rounded-3xl overflow-hidden shadow-xl min-h-[360px] md:min-h-[420px] flex flex-col justify-end p-6 md:p-12 bg-slate-900 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-500/40"
          >
            <div className="absolute inset-0">
              <img
                src={featuredArticle.image_url}
                alt={featuredArticle.title}
                loading="eager"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/60 to-transparent" />
            </div>

            <div className="relative z-10 max-w-3xl space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {featuredBadge && (
                  <span className="bg-amber-500 text-white text-xs font-black px-3 py-1 rounded-full uppercase flex items-center gap-1.5">
                    <Crown className="h-3 w-3" /> {featuredBadge}
                  </span>
                )}
                {featuredArticle.categories.map((c) => (
                  <span
                    key={c}
                    className="bg-white/20 backdrop-blur-md text-white text-xs font-bold px-3 py-1 rounded-full border border-white/20"
                  >
                    {c}
                  </span>
                ))}
              </div>

              <h3 className="text-2xl md:text-5xl font-black text-white leading-tight tracking-tight group-hover:text-emerald-300 transition-colors">
                {featuredArticle.title}
              </h3>

              <p className="text-slate-200 text-sm md:text-lg font-medium leading-relaxed line-clamp-2">
                {featuredArticle.excerpt}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <div className="text-xs text-white/90">
                  <p className="font-black">{featuredArticle.author}</p>
                  <p className="opacity-75 inline-flex items-center gap-1.5">
                    {featuredArticle.date} • <Clock className="h-3 w-3" /> {featuredArticle.read_time}
                  </p>
                </div>

                <span className="inline-flex items-center gap-2 bg-white text-slate-900 px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest group-hover:bg-emerald-500 group-hover:text-white transition-all shadow-lg">
                  {featuredLocked && <LockIcon className="h-3.5 w-3.5 text-amber-500 group-hover:text-white" />}
                  Lire le dossier
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </span>
              </div>
            </div>
          </Link>
        </section>
      )}

      {/* Vue filtrée (recherche ou catégorie) */}
      {isFiltered && filteredArticles.length > 0 && (
        <section className="space-y-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xs font-black text-slate-400 uppercase tracking-[0.25em]">
              {activeCategory !== 'Tous' ? activeCategory : 'Résultats'} ({filteredArticles.length})
            </h2>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                handleSelectCategory('Tous');
              }}
              className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              Réinitialiser
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredArticles.map((article) => (
              <ArticleCard key={article.id} article={article} locked={!hasArticleAccess(article, user)} />
            ))}
          </div>
        </section>
      )}

      {/* Vue Hub non filtrée : rayons thématiques aérés */}
      {!isFiltered &&
        themedSections.map(([theme, items]) => (
          <section key={theme} className="space-y-6">
            <div className="flex items-center gap-4">
              <h2 className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-[0.25em]">
                {theme}
              </h2>
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
              <button
                type="button"
                onClick={() => handleSelectCategory(theme)}
                className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 shrink-0"
              >
                Voir le thème <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {items.map((article) => (
                <ArticleCard key={article.id} article={article} locked={!hasArticleAccess(article, user)} />
              ))}
            </div>
          </section>
        ))}

      {/* Rayon séparé : Labo & Pistes à creuser */}
      {!isFiltered && exploratoryArticles.length > 0 && (
        <section className="space-y-5 pt-4">
          <div className="flex items-center gap-4">
            <h2 className="text-xs font-black text-purple-600 dark:text-purple-400 uppercase tracking-[0.25em] inline-flex items-center gap-2">
              <FlaskConical className="h-4 w-4" />
              Labo & Pistes à creuser
            </h2>
            <div className="h-px flex-1 bg-purple-200/70 dark:bg-purple-900/50" />
            <button
              type="button"
              onClick={() => handleSelectCategory(LAB_CATEGORY)}
              className="text-xs font-bold text-purple-600 dark:text-purple-400 hover:underline inline-flex items-center gap-1 shrink-0"
            >
              Tout voir <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
            Veille scientifique, précautions toxicologiques et pratiques alternatives en cours d'évaluation. Distincts
            des itinéraires techniques validés sur le terrain.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {exploratoryArticles.map((article) => (
              <ArticleCard key={article.id} article={article} locked={!hasArticleAccess(article, user)} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default Articles;
