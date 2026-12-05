import React, { useState, useEffect, useMemo } from 'react';
import DOMPurify from 'dompurify';
import { Helmet } from 'react-helmet-async';
import {
  BookOpen,
  Clock,
  ChevronDown,
  ChevronUp,
  Lock as LockIcon,
  Crown,
  X,
  Loader2,
  Calculator,
  Sprout,
  Share2,
  Check,
} from 'lucide-react';
import { articleService, Article } from '../services/articleService';
import { useAuth } from '../context/AuthContext';
import { getSubscriptionTier } from '../utils/premium';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import WatermarkedContent from '../components/articles/WatermarkedContent';

const Articles: React.FC = () => {
  const { id: routeArticleId } = useParams<{ id?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const articleIdFromUrl = routeArticleId || searchParams.get('id');

  const [articles, setArticles] = useState<Omit<Article, 'content'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedArticle, setExpandedArticle] = useState<string | null>(null);
  const [fullContent, setFullContent] = useState<Record<string, string>>({});
  const [loadingContent, setLoadingContent] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState('Tous');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    let active = true;
    const fetchArticles = async () => {
      try {
        const data = await articleService.getArticles();
        if (active) setArticles(data);
      } catch (err) {
        console.error('Error fetching articles:', err);
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchArticles();
    return () => {
      active = false;
    };
  }, []);

  const hasAccess = (article: Omit<Article, 'content'>): boolean => {
    if (article.access_level === 'free') return true;
    const tier = getSubscriptionTier(user);
    if (article.access_level === 'standard') {
      return tier === 'seasonal' || tier === 'farmer' || tier === 'investor';
    }
    if (article.access_level === 'premium') {
      return tier === 'farmer' || tier === 'investor';
    }
    return false;
  };

  const handleToggleArticle = async (id: string, syncUrl = true) => {
    if (expandedArticle === id) {
      setExpandedArticle(null);
      if (syncUrl) setSearchParams({}, { replace: true });
      return;
    }

    setExpandedArticle(id);
    if (syncUrl) setSearchParams({ id }, { replace: true });

    const article = articles.find((a) => a.id === id);
    if (article && !fullContent[id] && hasAccess(article)) {
      setLoadingContent(id);
      try {
        const detail = await articleService.getArticleById(id);
        const sanitized = DOMPurify.sanitize(detail.content || '', {
          USE_PROFILES: { html: true },
        });
        setFullContent((prev) => ({ ...prev, [id]: sanitized }));
      } catch (err) {
        console.error('Error fetching article detail:', err);
      } finally {
        setLoadingContent(null);
      }
    }
  };

  useEffect(() => {
    if (articleIdFromUrl && !loading && articles.length > 0 && expandedArticle !== articleIdFromUrl) {
      const exists = articles.some((a) => a.id === articleIdFromUrl);
      if (exists) {
        handleToggleArticle(articleIdFromUrl, false);
        setTimeout(() => {
          const el = document.getElementById(articleIdFromUrl);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 300);
      }
    }
  }, [articleIdFromUrl, loading, articles]);

  const categories = useMemo(() => {
    return ['Tous', ...Array.from(new Set(articles.flatMap((a) => a.categories)))];
  }, [articles]);

  const filteredArticles = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    return articles.filter((a) => {
      const matchesCat = activeCategory === 'Tous' || a.categories.includes(activeCategory);
      const matchesQuery =
        !needle ||
        a.title.toLowerCase().includes(needle) ||
        a.excerpt.toLowerCase().includes(needle) ||
        a.categories.some((c) => c.toLowerCase().includes(needle)) ||
        a.author.toLowerCase().includes(needle);
      return matchesCat && matchesQuery;
    });
  }, [articles, activeCategory, searchQuery]);

  const activeArticleObj = useMemo(
    () => articles.find((a) => a.id === expandedArticle) || null,
    [articles, expandedArticle]
  );

  const handleCopyLink = (id: string) => {
    const shareUrl = `${window.location.origin}/articles/${id}`;
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  const featuredArticle = filteredArticles[0];
  const otherArticles = filteredArticles.slice(1);

  return (
    <div className="max-w-7xl mx-auto space-y-12 pb-32 animate-fadeIn">
      <Helmet>
        <title>
          {activeArticleObj
            ? `${activeArticleObj.title} | Hub Knowledge AgroRente Africa`
            : 'Hub Knowledge — Guides Techniques & Agronomie | AgroRente Africa'}
        </title>
        <meta
          name="description"
          content={
            activeArticleObj
              ? activeArticleObj.excerpt
              : "Guides culturaux, agroécologie, biocontrôle et analyses de rentabilité pour l'agriculture en Afrique de l'Ouest."
          }
        />
      </Helmet>

      {/* Header & Hero */}
      <section className="relative pt-6 md:pt-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <header className="space-y-3 max-w-2xl">
            <span className="bg-emerald-600 text-white text-xs font-black uppercase tracking-[0.2em] px-4 py-1.5 rounded-full inline-block">
              Hub Knowledge
            </span>
            <h1 className="text-4xl md:text-6xl font-black text-slate-900 dark:text-slate-50 tracking-tighter leading-none">
              Guides & <span className="text-emerald-600">Dossiers</span>
            </h1>
            <p className="text-slate-600 dark:text-slate-400 text-lg font-medium leading-relaxed">
              Itinéraires techniques, protection intégrée et analyses de filières pour sécuriser vos campagnes agricoles.
            </p>
          </header>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-80 group">
              <input
                type="text"
                aria-label="Rechercher un dossier technique"
                placeholder="Rechercher un guide, thème..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-11 pr-10 py-3.5 bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 rounded-2xl focus:border-emerald-500 transition-all font-semibold text-sm outline-none dark:text-white"
              />
              <BookOpen className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-emerald-500 transition-colors" />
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
        </div>

        {/* All Categories (no silent .slice(0,8) truncation) */}
        <div className="flex items-center gap-2.5 overflow-x-auto pb-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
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

      {/* Empty state */}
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
              setActiveCategory('Tous');
            }}
            className="btn-secondary !py-2.5 !px-5 text-sm"
          >
            Afficher tous les dossiers
          </button>
        </div>
      )}

      {/* Featured Article */}
      {featuredArticle && searchQuery === '' && activeCategory === 'Tous' && (
        <section className="space-y-6">
          <div className="flex items-center gap-4">
            <h2 className="text-xs font-black text-slate-400 uppercase tracking-[0.25em]">À la une</h2>
            <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          </div>

          <article
            id={featuredArticle.id}
            className="premium-card group overflow-hidden border-none shadow-2xl relative min-h-[420px] flex flex-col justify-end p-6 md:p-12 dark:bg-slate-900"
          >
            <div className="absolute inset-0">
              <img
                src={featuredArticle.image_url}
                alt={featuredArticle.title}
                loading="eager"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/50 to-transparent" />
            </div>

            <div className="relative z-10 max-w-3xl space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                {featuredArticle.access_level !== 'free' && (
                  <span className="bg-amber-500 text-white text-xs font-black px-3 py-1 rounded-full uppercase flex items-center gap-1.5">
                    <Crown className="h-3 w-3" />
                    {featuredArticle.access_level === 'standard' ? 'Pass Campagne+' : 'Pack Exploitant+'}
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

              <h3 className="text-3xl md:text-5xl font-black text-white leading-tight tracking-tight">
                {featuredArticle.title}
              </h3>

              <p className="text-slate-200 text-base md:text-lg font-medium leading-relaxed line-clamp-2">
                {featuredArticle.excerpt}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <div className="text-xs text-white/90">
                  <p className="font-black">{featuredArticle.author}</p>
                  <p className="opacity-75">
                    {featuredArticle.date} • {featuredArticle.read_time}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleArticle(featuredArticle.id)}
                  className="bg-white text-slate-900 px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-emerald-500 hover:text-white transition-all shadow-lg"
                >
                  {expandedArticle === featuredArticle.id ? 'Fermer le dossier' : 'Lire le dossier'}
                </button>
              </div>
            </div>
          </article>

          {expandedArticle === featuredArticle.id && (
            <ArticleReader
              article={featuredArticle}
              hasAccess={hasAccess(featuredArticle)}
              isLoading={loadingContent === featuredArticle.id}
              html={fullContent[featuredArticle.id]}
              copied={copiedId === featuredArticle.id}
              onCopyLink={() => handleCopyLink(featuredArticle.id)}
              onClose={() => handleToggleArticle(featuredArticle.id)}
            />
          )}
        </section>
      )}

      {/* Articles Grid */}
      {filteredArticles.length > 0 && (
        <section className="space-y-8">
          <div className="flex items-center gap-4">
            <h2 className="text-xs font-black text-slate-400 uppercase tracking-[0.25em]">
              {searchQuery || activeCategory !== 'Tous' ? 'Dossiers filtrés' : 'Tous les dossiers'}
            </h2>
            <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(searchQuery || activeCategory !== 'Tous' ? filteredArticles : otherArticles).map((article) => {
              const isOpen = expandedArticle === article.id;
              return (
                <article
                  key={article.id}
                  id={article.id}
                  className={`flex flex-col bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border border-slate-200/80 dark:border-slate-800 hover:border-emerald-500 transition-all shadow-lg dark:shadow-none ${
                    isOpen ? 'col-span-full' : ''
                  }`}
                >
                  <div className={`flex flex-col ${isOpen ? 'md:flex-row' : ''}`}>
                    <div className={`relative overflow-hidden ${isOpen ? 'md:w-1/3 h-64 md:h-auto' : 'h-52'}`}>
                      <img
                        src={article.image_url}
                        alt={article.title}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 to-transparent" />
                      {article.access_level !== 'free' && (
                        <span className="absolute top-3 left-3 bg-slate-900/85 backdrop-blur-md text-amber-300 text-[11px] font-black uppercase px-2.5 py-1 rounded-lg flex items-center gap-1">
                          <Crown className="h-3 w-3" />
                          {article.access_level === 'standard' ? 'Pass Campagne+' : 'Exploitant+'}
                        </span>
                      )}
                    </div>

                    <div className="p-6 flex flex-col flex-1">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-3">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" /> {article.read_time}
                        </span>
                        <span>•</span>
                        <span>{article.categories[0]}</span>
                      </div>

                      <h3 className="text-xl font-black text-slate-900 dark:text-white leading-snug mb-3">
                        <button
                          type="button"
                          onClick={() => handleToggleArticle(article.id)}
                          className="text-left hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                        >
                          {article.title}
                        </button>
                      </h3>

                      <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed mb-6 line-clamp-3">
                        {article.excerpt}
                      </p>

                      <div className="mt-auto flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
                        <span className="text-xs font-semibold text-slate-400">{article.date}</span>
                        <button
                          type="button"
                          onClick={() => handleToggleArticle(article.id)}
                          aria-expanded={isOpen}
                          aria-label={isOpen ? `Fermer ${article.title}` : `Lire ${article.title}`}
                          className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 hover:underline"
                        >
                          {isOpen ? 'Réduire' : 'Lire'}
                          {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {isOpen && (
                    <ArticleReader
                      article={article}
                      hasAccess={hasAccess(article)}
                      isLoading={loadingContent === article.id}
                      html={fullContent[article.id]}
                      copied={copiedId === article.id}
                      onCopyLink={() => handleCopyLink(article.id)}
                      onClose={() => handleToggleArticle(article.id)}
                    />
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};

interface ArticleReaderProps {
  article: Omit<Article, 'content'>;
  hasAccess: boolean;
  isLoading: boolean;
  html?: string;
  copied: boolean;
  onCopyLink: () => void;
  onClose: () => void;
}

const ArticleReader: React.FC<ArticleReaderProps> = ({
  article,
  hasAccess,
  isLoading,
  html,
  copied,
  onCopyLink,
  onClose,
}) => (
  <div className="p-5 md:p-10 border-t border-slate-100 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/80 animate-slideUp">
    {hasAccess ? (
      <>
        {isLoading || !html ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
            <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
            <span className="text-sm font-medium">Chargement du dossier technique...</span>
          </div>
        ) : (
          <WatermarkedContent isSensitive={article.access_level === 'premium'}>
            <div
              className="prose prose-slate md:prose-lg dark:prose-invert prose-headings:font-black prose-a:text-emerald-600 dark:prose-a:text-emerald-400 max-w-none"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          </WatermarkedContent>
        )}

        {/* Maillage interne vers Fiche Culture & Simulateur */}
        <div className="mt-10 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-3">
            {article.relatedCropId && (
              <Link
                to={`/cultures/${article.relatedCropId}`}
                className="btn-secondary !py-2.5 !px-4 text-xs inline-flex items-center gap-2"
              >
                <Sprout className="h-4 w-4" />
                Voir la fiche technique
              </Link>
            )}
            <Link
              to={article.relatedCropId ? `/simulator?crop=${encodeURIComponent(article.relatedCropId)}` : '/simulator'}
              className="btn-primary !py-2.5 !px-4 text-xs inline-flex items-center gap-2"
            >
              <Calculator className="h-4 w-4" />
              Simuler la rentabilité
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:border-emerald-500"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Share2 className="h-3.5 w-3.5" />}
              {copied ? 'Lien copié' : 'Partager'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-200/70 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-700"
            >
              Fermer <ChevronUp className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </>
    ) : (
      <PaywallOverlay article={article} />
    )}
  </div>
);

const PaywallOverlay = ({ article }: { article: Omit<Article, 'content'> }) => (
  <div className="relative py-16 px-4">
    <div className="blur-md select-none opacity-20 pointer-events-none" aria-hidden="true">
      <p>
        Ce dossier technique détaillé présente les itinéraires culturaux, dosages et analyses économiques dédiés aux abonnés AgroRente Africa.
      </p>
    </div>
    <div className="absolute inset-0 flex flex-col items-center justify-center">
      <div className="bg-white/95 dark:bg-slate-800/95 backdrop-blur-xl p-8 rounded-3xl shadow-2xl text-center max-w-sm border border-emerald-500/20">
        <div className="w-14 h-14 bg-amber-100 dark:bg-amber-900/40 rounded-2xl flex items-center justify-center mx-auto mb-5">
          <LockIcon className="h-7 w-7 text-amber-600 dark:text-amber-400" />
        </div>
        <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">Dossier réservé aux abonnés</h3>
        <p className="text-sm text-slate-600 dark:text-slate-300 mb-6 leading-relaxed">
          {article.access_level === 'standard'
            ? 'Débloquez ce dossier dès le Pass Campagne (2 000 FCFA / 3 mois).'
            : 'Ce dossier expert est inclus dès le Pack Exploitant (9 900 FCFA / an).'}
        </p>
        <Link to="/premium" className="btn-primary !py-3 block w-full text-center text-sm">
          Découvrir les abonnements
        </Link>
      </div>
    </div>
  </div>
);

export default Articles;
