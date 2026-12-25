import React, { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crown,
  FlaskConical,
  LayoutGrid,
  List,
  Lock as LockIcon,
  Search,
  X,
} from 'lucide-react';
import { articleService, Article } from '../services/articleService';
import { useAuth } from '../context/AuthContext';
import ArticleCard from '../components/articles/ArticleCard';
import { accessBadgeLabel, getEvidenceMeta, hasArticleAccess, isExploratoryArticle } from '../utils/articleAccess';

type ArticleMeta = Omit<Article, 'content'>;
type AccessFilter = 'all' | 'free' | 'paid' | 'lab';
type ViewMode = 'list' | 'grid';

const LAB_CATEGORY = 'Labo & Pistes';
const PAGE_SIZE = 6;

const Articles: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const legacyId = searchParams.get('id');
  const activeCategory = searchParams.get('cat') || 'Tous';
  const pageParam = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);

  const [articles, setArticles] = useState<ArticleMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [accessFilter, setAccessFilter] = useState<AccessFilter>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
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

  const updateParams = (nextCat: string, nextPage: number) => {
    const params: Record<string, string> = {};
    if (nextCat && nextCat !== 'Tous') params.cat = nextCat;
    if (nextPage > 1) params.page = String(nextPage);
    setSearchParams(params, { replace: true });
  };

  const handleSelectCategory = (cat: string) => {
    updateParams(cat, 1);
  };

  const handlePageChange = (nextPage: number) => {
    updateParams(activeCategory, nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

      const matchesAccess =
        accessFilter === 'all'
          ? true
          : accessFilter === 'free'
            ? a.access_level === 'free'
            : accessFilter === 'paid'
              ? a.access_level !== 'free'
              : isExploratoryArticle(a);

      const matchesQuery =
        !needle ||
        a.title.toLowerCase().includes(needle) ||
        a.excerpt.toLowerCase().includes(needle) ||
        a.categories.some((c) => c.toLowerCase().includes(needle)) ||
        a.author.toLowerCase().includes(needle);

      return matchesCat && matchesAccess && matchesQuery;
    });
  }, [articles, activeCategory, accessFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredArticles.length / PAGE_SIZE));
  const safePage = Math.min(pageParam, totalPages);
  const paginatedArticles = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredArticles.slice(start, start + PAGE_SIZE);
  }, [filteredArticles, safePage]);

  // Redirection douce des anciens liens ?id=xxx vers la consultation individuelle /articles/xxx
  if (legacyId) {
    return <Navigate to={`/articles/${encodeURIComponent(legacyId)}`} replace />;
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto py-12 space-y-6 animate-pulse">
        <div className="h-12 w-72 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
        <div className="space-y-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-32 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-32 animate-fadeIn">
      <Helmet>
        <title>Hub Knowledge — Guides Techniques & Agronomie | AgroRente Africa</title>
        <meta
          name="description"
          content="Bibliothèque de guides agronomiques et dossiers techniques ouverts en lecture individuelle fluide."
        />
      </Helmet>

      {/* En-tête sobre & fonctionnel */}
      <section className="pt-2 md:pt-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <header className="space-y-2 max-w-2xl">
            <span className="bg-emerald-600 text-white text-[11px] font-black uppercase tracking-[0.2em] px-3.5 py-1 rounded-full inline-block">
              Hub Knowledge · {articles.length} dossiers
            </span>
            <h1 className="text-3xl md:text-5xl font-black text-slate-900 dark:text-slate-50 tracking-tight leading-none">
              Guides & <span className="text-emerald-600">Dossiers</span>
            </h1>
            <p className="text-slate-600 dark:text-slate-400 text-sm md:text-base font-medium">
              Sélectionnez un guide pour l'ouvrir en <strong>consultation individuelle dédiée</strong> (sommaire interactif et lecture sans distraction).
            </p>
          </header>

          <div className="relative w-full md:w-72 group">
            <input
              type="text"
              aria-label="Rechercher un dossier technique"
              placeholder="Rechercher un guide, thème..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (safePage !== 1) updateParams(activeCategory, 1);
              }}
              className="w-full pl-10 pr-9 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl focus:border-emerald-500 transition-all font-semibold text-sm outline-none dark:text-white"
            />
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-emerald-500 transition-colors" />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Effacer la recherche"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Barre de filtres compacts + sélecteur Liste / Grille */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm">
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => handleSelectCategory(cat)}
                className={`whitespace-nowrap px-3.5 py-1.5 rounded-xl font-bold text-xs transition-all border ${
                  activeCategory === cat
                    ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-400'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {(
                [
                  { id: 'all', label: 'Tous' },
                  { id: 'free', label: 'Accès libre' },
                  { id: 'paid', label: 'Abonnés' },
                  { id: 'lab', label: 'Labo & Veille' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setAccessFilter(opt.id);
                    if (safePage !== 1) updateParams(activeCategory, 1);
                  }}
                  className={`px-3 py-1 rounded-lg font-bold transition-colors ${
                    accessFilter === opt.id
                      ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                      : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {filteredArticles.length} dossier{filteredArticles.length > 1 ? 's' : ''} · Page {safePage}/{totalPages}
              </span>
              <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-label="Vue liste de lecture"
                  className={`p-1.5 rounded-lg transition-colors ${
                    viewMode === 'list'
                      ? 'bg-white dark:bg-slate-900 text-emerald-600 shadow-sm'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <List className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Vue grille"
                  className={`p-1.5 rounded-lg transition-colors ${
                    viewMode === 'grid'
                      ? 'bg-white dark:bg-slate-900 text-emerald-600 shadow-sm'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* État vide */}
      {filteredArticles.length === 0 ? (
        <div className="premium-card p-12 text-center space-y-4">
          <BookOpen className="h-10 w-10 text-slate-300 mx-auto" />
          <p className="text-lg font-bold text-slate-700 dark:text-slate-200">
            Aucun dossier ne correspond à votre sélection.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setAccessFilter('all');
              handleSelectCategory('Tous');
            }}
            className="btn-secondary !py-2.5 !px-5 text-sm"
          >
            Réinitialiser les filtres
          </button>
        </div>
      ) : viewMode === 'list' ? (
        /* Vue Liste éditoriale fluide : 1 ligne scannable par dossier -> ouvre l'article individuellement */
        <div className="space-y-3">
          {paginatedArticles.map((article) => {
            const locked = !hasArticleAccess(article, user);
            const badge = accessBadgeLabel(article.access_level);
            const evidence = getEvidenceMeta(article);

            return (
              <Link
                key={article.id}
                to={`/articles/${article.id}`}
                className="group flex flex-col sm:flex-row items-stretch bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200/90 dark:border-slate-800 hover:border-emerald-500 dark:hover:border-emerald-500 hover:shadow-lg transition-all duration-200"
              >
                <div className="sm:w-48 md:w-56 aspect-[16/9] sm:aspect-auto shrink-0 relative overflow-hidden bg-slate-100 dark:bg-slate-800">
                  <img
                    src={article.image_url}
                    alt={article.title}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  {badge && (
                    <span className="absolute top-2.5 left-2.5 bg-slate-900/85 text-amber-300 text-[10px] font-black uppercase px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                      <Crown className="h-3 w-3" /> {badge}
                    </span>
                  )}
                </div>

                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-2.5 min-w-0">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                      <span className="text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
                        {article.categories[0]}
                      </span>
                      <span className="text-slate-300 dark:text-slate-700">•</span>
                      <span className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {article.read_time}
                      </span>
                      {evidence && (
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black inline-flex items-center gap-1 ${evidence.pillClass}`}>
                          <FlaskConical className="h-3 w-3" /> {evidence.label}
                        </span>
                      )}
                    </div>

                    <h2 className="text-lg font-black text-slate-900 dark:text-white leading-snug group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                      {article.title}
                    </h2>

                    <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {article.excerpt}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs">
                    <span className="text-slate-400 font-semibold truncate">
                      {article.author} · {article.date}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 shrink-0">
                      {locked && <LockIcon className="h-3.5 w-3.5 text-amber-500" />}
                      Ouvrir l'article
                      <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        /* Vue Grille paginée compacte (pas d'empilement infini par paquets) */
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {paginatedArticles.map((article) => (
            <ArticleCard key={article.id} article={article} locked={!hasArticleAccess(article, user)} />
          ))}
        </div>
      )}

      {/* Pagination nette */}
      {totalPages > 1 && (
        <nav
          aria-label="Pagination des guides"
          className="flex items-center justify-between gap-4 pt-4 border-t border-slate-200 dark:border-slate-800"
        >
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => handlePageChange(safePage - 1)}
            className="btn-secondary !py-2.5 !px-4 text-xs inline-flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="h-4 w-4" /> Page précédente
          </button>

          <div className="flex items-center gap-1.5">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => handlePageChange(p)}
                className={`w-9 h-9 rounded-xl text-xs font-black transition-all ${
                  p === safePage
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-emerald-400'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => handlePageChange(safePage + 1)}
            className="btn-secondary !py-2.5 !px-4 text-xs inline-flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Page suivante <ChevronRight className="h-4 w-4" />
          </button>
        </nav>
      )}
    </div>
  );
};

export default Articles;
