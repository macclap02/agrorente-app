import React, { useEffect, useMemo, useRef, useState } from 'react';
import DOMPurify from 'dompurify';
import { Helmet } from 'react-helmet-async';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calculator,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Crown,
  FlaskConical,
  List,
  Loader2,
  Lock as LockIcon,
  Share2,
  Sprout,
  Type,
} from 'lucide-react';
import { articleService, Article } from '../services/articleService';
import { useAuth } from '../context/AuthContext';
import WatermarkedContent from '../components/articles/WatermarkedContent';
import { accessBadgeLabel, getEvidenceMeta, hasArticleAccess } from '../utils/articleAccess';

type ArticleMeta = Omit<Article, 'content'>;

interface TocItem {
  id: string;
  text: string;
  depth: number; // 0 = niveau principal, 1 = sous-section
}

const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

const ArticleDetail: React.FC = () => {
  const { id = '' } = useParams<{ id: string }>();
  const { user } = useAuth();

  const [articles, setArticles] = useState<ArticleMeta[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [html, setHtml] = useState<string | null>(null);
  const [contentError, setContentError] = useState(false);
  const [toc, setToc] = useState<TocItem[]>([]);
  const [activeHeading, setActiveHeading] = useState<string | null>(null);
  const [mobileTocOpen, setMobileTocOpen] = useState(false);
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState(false);
  const [fontSize, setFontSize] = useState<'normal' | 'large'>('normal');
  const bodyRef = useRef<HTMLDivElement>(null);

  // 1. Catalogue (métadonnées) : nécessaire pour l'en-tête, les liens précédent/suivant et les articles liés
  useEffect(() => {
    let active = true;
    articleService
      .getArticles()
      .then((data) => {
        if (active) setArticles(data);
      })
      .catch((err) => console.error('Error fetching articles:', err))
      .finally(() => {
        if (active) setListLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const article = useMemo(() => articles.find((a) => a.id === id) || null, [articles, id]);
  const canRead = article ? hasArticleAccess(article, user) : false;

  // 2. Contenu complet (uniquement si l'accès est autorisé)
  useEffect(() => {
    if (!article || !canRead) return;
    let active = true;
    setHtml(null);
    setContentError(false);
    setToc([]);
    setMobileTocOpen(false);
    articleService
      .getArticleById(article.id)
      .then((detail) => {
        if (!active) return;
        setHtml(DOMPurify.sanitize(detail.content || '', { USE_PROFILES: { html: true } }));
      })
      .catch((err) => {
        console.error('Error fetching article detail:', err);
        if (active) setContentError(true);
      });
    return () => {
      active = false;
    };
  }, [article, canRead]);

  // 3. Sommaire généré à partir des titres du contenu
  useEffect(() => {
    const root = bodyRef.current;
    if (!root || !html) return;
    const used = new Set<string>();
    const raw: { id: string; text: string; level: number }[] = [];

    root.querySelectorAll<HTMLHeadingElement>('h2, h3').forEach((heading, index) => {
      // L'en-tête « magazine » interne est masqué : le titre est déjà dans le bandeau de la page
      if (heading.closest('.article-magazine > header')) return;
      const text = (heading.textContent || '').replace(/\s+/g, ' ').trim();
      if (!text) return;
      let slug = heading.id || slugify(text) || `section-${index}`;
      while (used.has(slug)) slug = `${slug}-${index}`;
      used.add(slug);
      heading.id = slug;
      heading.classList.add('scroll-mt-28');
      raw.push({ id: slug, text, level: heading.tagName === 'H2' ? 2 : 3 });
    });

    const minLevel = raw.length ? Math.min(...raw.map((r) => r.level)) : 2;
    setToc(raw.map((r) => ({ id: r.id, text: r.text, depth: r.level - minLevel })));
  }, [html]);

  // 4. Section active dans le sommaire
  useEffect(() => {
    if (toc.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length > 0) setActiveHeading(visible[0].target.id);
      },
      { rootMargin: '-15% 0px -70% 0px' }
    );
    toc.forEach((item) => {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [toc]);

  // 5. Barre de progression de lecture
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = bodyRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = rect.height - window.innerHeight * 0.6;
      const scrolled = Math.min(Math.max(-rect.top + window.innerHeight * 0.2, 0), Math.max(total, 1));
      setProgress(total > 0 ? (scrolled / total) * 100 : 0);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    update();
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [html]);

  const { prev, next, currentIndex } = useMemo(() => {
    const index = articles.findIndex((a) => a.id === id);
    return {
      currentIndex: index,
      prev: index > 0 ? articles[index - 1] : null,
      next: index >= 0 && index < articles.length - 1 ? articles[index + 1] : null,
    };
  }, [articles, id]);

  const related = useMemo(() => {
    if (!article) return [];
    return articles
      .filter((a) => a.id !== article.id)
      .map((a) => ({
        a,
        score:
          (article.relatedCropId && a.relatedCropId === article.relatedCropId ? 3 : 0) +
          a.categories.filter((c) => article.categories.includes(c)).length,
      }))
      .sort((x, y) => y.score - x.score)
      .slice(0, 3)
      .map((x) => x.a);
  }, [articles, article]);

  const handleCopyLink = () => {
    const shareUrl = `${window.location.origin}/articles/${id}`;
    if (navigator.share) {
      navigator.share({ title: article?.title, url: shareUrl }).catch(() => {});
      return;
    }
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const scrollToHeading = (headingId: string) => {
    const el = document.getElementById(headingId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setMobileTocOpen(false);
  };

  if (listLoading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (!article) {
    return (
      <div className="max-w-xl mx-auto py-24 text-center space-y-5">
        <BookOpen className="h-12 w-12 text-slate-300 mx-auto" />
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Dossier introuvable</h1>
        <p className="text-slate-600 dark:text-slate-400">Ce dossier a peut-être été déplacé ou renommé.</p>
        <Link to="/articles" className="btn-primary !py-3 !px-6 inline-flex items-center gap-2 text-sm">
          <ArrowLeft className="h-4 w-4" /> Retour au Hub
        </Link>
      </div>
    );
  }

  const badge = accessBadgeLabel(article.access_level);
  const evidence = getEvidenceMeta(article);

  const tocList = (
    <ul className="space-y-1">
      {toc.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            onClick={() => scrollToHeading(item.id)}
            className={`w-full text-left text-sm leading-snug py-1.5 pr-2 border-l-2 transition-colors ${
              item.depth > 0 ? 'pl-6' : 'pl-3'
            } ${
              activeHeading === item.id
                ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400 font-bold'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:border-slate-300'
            }`}
          >
            {item.text}
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="pb-32 animate-fadeIn">
      <Helmet>
        <title>{`${article.title} | Hub Knowledge AgroRente Africa`}</title>
        <meta name="description" content={article.excerpt} />
        <meta property="og:title" content={article.title} />
        <meta property="og:description" content={article.excerpt} />
        <meta property="og:image" content={article.image_url} />
        <meta property="og:type" content="article" />
      </Helmet>

      {/* Barre de progression */}
      {canRead && html && (
        <div className="fixed top-0 left-0 right-0 h-1 z-[60] bg-transparent" aria-hidden="true">
          <div className="h-full bg-emerald-500 transition-[width] duration-150" style={{ width: `${progress}%` }} />
        </div>
      )}

      {/* Barre de lecture individuelle sticky (sans distraction) */}
      <div className="sticky top-[72px] z-30 mb-6 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md border-y border-slate-200/80 dark:border-slate-800 -mx-4 px-4 py-2.5">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/articles"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 text-xs font-black text-slate-700 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Guides
            </Link>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400 truncate hidden sm:block">
              {currentIndex >= 0 ? `Dossier ${currentIndex + 1}/${articles.length} · ` : ''}
              {article.title}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setFontSize((f) => (f === 'normal' ? 'large' : 'normal'))}
              title="Ajuster la taille du texte"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:border-emerald-500 transition-colors"
            >
              <Type className="h-3.5 w-3.5" />
              {fontSize === 'normal' ? 'A+' : 'A-'}
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:border-emerald-500 transition-colors"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Share2 className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{copied ? 'Copié' : 'Partager'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto">
        {/* Fil d'Ariane */}
        <nav aria-label="Fil d'Ariane" className="flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 mb-5">
          <Link to="/articles" className="inline-flex items-center gap-1.5 hover:text-emerald-600 transition-colors">
            Hub Knowledge
          </Link>
          <ChevronRight className="h-3.5 w-3.5 opacity-50" />
          <span className="truncate text-slate-400">{article.categories[0]}</span>
        </nav>

        {/* En-tête */}
        <header className="max-w-3xl space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {badge && (
              <span className="bg-amber-500 text-white text-[11px] font-black px-3 py-1 rounded-full uppercase flex items-center gap-1.5">
                <Crown className="h-3 w-3" /> {badge}
              </span>
            )}
            {evidence && (
              <span
                className={`text-[11px] font-black px-3 py-1 rounded-full uppercase flex items-center gap-1.5 ${evidence.pillClass}`}
              >
                <FlaskConical className="h-3 w-3" /> {evidence.label}
              </span>
            )}
            {article.categories.map((c) => (
              <Link
                key={c}
                to={`/articles?cat=${encodeURIComponent(c)}`}
                className="bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold px-3 py-1 rounded-full border border-emerald-100 dark:border-emerald-800 hover:bg-emerald-100 transition-colors"
              >
                {c}
              </Link>
            ))}
          </div>

          <h1 className="text-3xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-[1.1]">
            {article.title}
          </h1>

          <p className="text-lg md:text-xl text-slate-600 dark:text-slate-300 leading-relaxed">{article.excerpt}</p>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="text-sm text-slate-500 dark:text-slate-400">
              <span className="font-black text-slate-800 dark:text-slate-200">{article.author}</span>
              <span className="mx-2">•</span>
              {article.date}
              <span className="mx-2">•</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" /> {article.read_time}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:border-emerald-500 transition-colors"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Share2 className="h-3.5 w-3.5" />}
              {copied ? 'Lien copié' : 'Partager'}
            </button>
          </div>
        </header>

        {/* Encadré de transparence pour les dossiers exploratoires / études en cours */}
        {evidence && (
          <div
            role="note"
            className={`mt-6 max-w-3xl rounded-2xl border p-4 md:p-5 flex items-start gap-3.5 text-sm leading-relaxed ${evidence.bannerClass}`}
          >
            <FlaskConical className="h-5 w-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-black uppercase text-xs tracking-wider mb-1">{evidence.label}</p>
              <p className="opacity-90">{evidence.notice}</p>
            </div>
          </div>
        )}

        {/* Visuel */}
        <div className="mt-8 rounded-3xl overflow-hidden aspect-[16/9] md:aspect-[21/9] bg-slate-100 dark:bg-slate-800 shadow-lg">
          <img src={article.image_url} alt={article.title} loading="eager" className="w-full h-full object-cover" />
        </div>

        {/* Corps : sommaire + colonne de lecture */}
        <div className="mt-10 lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-12">
          <aside className="hidden lg:block">
            {toc.length > 1 && (
              <div className="sticky top-28 max-h-[calc(100vh-8rem)] overflow-y-auto">
                <p className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-400 mb-3 flex items-center gap-2">
                  <List className="h-3.5 w-3.5" /> Sommaire
                </p>
                {tocList}
              </div>
            )}
          </aside>

          <main className="min-w-0 max-w-3xl">
            {/* Sommaire mobile */}
            {toc.length > 1 && (
              <div className="lg:hidden mb-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => setMobileTocOpen((o) => !o)}
                  aria-expanded={mobileTocOpen}
                  className="w-full flex items-center justify-between px-4 py-3 text-sm font-black text-slate-700 dark:text-slate-200"
                >
                  <span className="flex items-center gap-2">
                    <List className="h-4 w-4" /> Sommaire ({toc.length})
                  </span>
                  <ChevronDown className={`h-4 w-4 transition-transform ${mobileTocOpen ? 'rotate-180' : ''}`} />
                </button>
                {mobileTocOpen && <div className="px-2 pb-3">{tocList}</div>}
              </div>
            )}

            {canRead ? (
              contentError ? (
                <div className="py-16 text-center text-slate-500">
                  Impossible de charger ce dossier pour le moment. Vérifiez votre connexion puis réessayez.
                </div>
              ) : !html ? (
                <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
                  <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
                  <span className="text-sm font-medium">Chargement du dossier technique...</span>
                </div>
              ) : (
                <WatermarkedContent isSensitive={article.access_level === 'premium'}>
                  <div
                    ref={bodyRef}
                    className={`article-body prose prose-slate ${fontSize === 'large' ? 'prose-lg md:prose-xl' : 'md:prose-lg'} dark:prose-invert prose-headings:font-black prose-a:text-emerald-600 dark:prose-a:text-emerald-400 max-w-none`}
                    dangerouslySetInnerHTML={{ __html: html }}
                  />
                </WatermarkedContent>
              )
            ) : (
              <PaywallBlock article={article} />
            )}

            {/* Passerelles vers la fiche culture et le simulateur */}
            <div className="mt-12 rounded-3xl bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-slate-900 border border-emerald-100 dark:border-emerald-900 p-6 md:p-8">
              <p className="text-xs font-black uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-400 mb-2">
                Passer à l'action
              </p>
              <p className="text-lg font-black text-slate-900 dark:text-white mb-5">
                Évaluez la rentabilité de ce projet sur votre propre parcelle.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  to={article.relatedCropId ? `/simulator?crop=${encodeURIComponent(article.relatedCropId)}` : '/simulator'}
                  className="btn-primary !py-3 !px-5 text-xs inline-flex items-center gap-2"
                >
                  <Calculator className="h-4 w-4" /> Simuler la rentabilité
                </Link>
                {article.relatedCropId && (
                  <Link
                    to={`/cultures/${article.relatedCropId}`}
                    className="btn-secondary !py-3 !px-5 text-xs inline-flex items-center gap-2"
                  >
                    <Sprout className="h-4 w-4" /> Voir la fiche technique
                  </Link>
                )}
              </div>
            </div>
          </main>
        </div>

        {/* Navigation individuelle sobre : Précédent · Bibliothèque · Suivant */}
        <nav aria-label="Navigation des dossiers" className="mt-14 pt-8 border-t border-slate-200 dark:border-slate-800 grid sm:grid-cols-3 gap-4 items-stretch">
          {prev ? (
            <Link
              to={`/articles/${prev.id}`}
              className="group p-4 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500 transition-colors"
            >
              <span className="text-[11px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1">
                <ArrowLeft className="h-3.5 w-3.5" /> Dossier précédent
              </span>
              <span className="mt-1 block text-sm font-bold text-slate-800 dark:text-slate-100 line-clamp-2 group-hover:text-emerald-700 dark:group-hover:text-emerald-400">
                {prev.title}
              </span>
            </Link>
          ) : (
            <span />
          )}

          <Link
            to="/articles"
            className="flex flex-col items-center justify-center p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors"
          >
            <BookOpen className="h-5 w-5 mb-1.5 text-emerald-600" />
            Retour à la bibliothèque
          </Link>

          {next ? (
            <Link
              to={`/articles/${next.id}`}
              className="group p-4 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500 transition-colors text-right"
            >
              <span className="text-[11px] font-black uppercase tracking-widest text-slate-400 flex items-center justify-end gap-1">
                Dossier suivant <ArrowRight className="h-3.5 w-3.5" />
              </span>
              <span className="mt-1 block text-sm font-bold text-slate-800 dark:text-slate-100 line-clamp-2 group-hover:text-emerald-700 dark:group-hover:text-emerald-400">
                {next.title}
              </span>
            </Link>
          ) : (
            <span />
          )}
        </nav>

        {/* Suggestions compactes 1 ligne (sans empilement de grosses cartes) */}
        {related.length > 0 && (
          <section className="mt-10 bg-slate-50 dark:bg-slate-900/60 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 space-y-3">
            <h2 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">
              Poursuivre sur le même thème
            </h2>
            <div className="divide-y divide-slate-200/70 dark:divide-slate-800">
              {related.map((a) => (
                <Link
                  key={a.id}
                  to={`/articles/${a.id}`}
                  className="py-2.5 flex items-center justify-between gap-3 group"
                >
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-200 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors truncate">
                    {a.title}
                  </span>
                  <span className="text-xs text-slate-400 font-semibold shrink-0 inline-flex items-center gap-1.5">
                    {!hasArticleAccess(a, user) && <LockIcon className="h-3 w-3 text-amber-500" />}
                    {a.read_time}
                    <ArrowRight className="h-3.5 w-3.5 text-emerald-500 group-hover:translate-x-1 transition-transform" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

const PaywallBlock: React.FC<{ article: ArticleMeta }> = ({ article }) => (
  <div className="relative">
    <div className="prose prose-slate md:prose-lg dark:prose-invert max-w-none select-none" aria-hidden="true">
      <p>{article.excerpt}</p>
      <p className="opacity-60">
        Ce dossier technique détaillé présente les itinéraires culturaux, les dosages et les analyses économiques
        réservés aux abonnés AgroRente Africa.
      </p>
    </div>
    <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-white dark:from-slate-950 to-transparent pointer-events-none" />
    <div className="relative mt-6 bg-white dark:bg-slate-800 p-8 rounded-3xl shadow-2xl text-center max-w-md mx-auto border border-emerald-500/20">
      <div className="w-14 h-14 bg-amber-100 dark:bg-amber-900/40 rounded-2xl flex items-center justify-center mx-auto mb-5">
        <LockIcon className="h-7 w-7 text-amber-600 dark:text-amber-400" />
      </div>
      <h2 className="text-xl font-black text-slate-900 dark:text-white mb-2">Dossier réservé aux abonnés</h2>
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
);

export default ArticleDetail;
