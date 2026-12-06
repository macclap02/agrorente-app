import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Crown, FlaskConical, Lock as LockIcon } from 'lucide-react';
import type { Article } from '../../services/articleService';
import { accessBadgeLabel, getEvidenceMeta } from '../../utils/articleAccess';

interface ArticleCardProps {
  article: Omit<Article, 'content'>;
  locked?: boolean;
}

/**
 * Carte de dossier à hauteur uniforme : image 16/9, titre sur 2 lignes, extrait sur 3 lignes.
 * Toute la carte est un lien vers la page de lecture dédiée.
 */
const ArticleCard: React.FC<ArticleCardProps> = ({ article, locked = false }) => {
  const badge = accessBadgeLabel(article.access_level);
  const evidence = getEvidenceMeta(article);

  return (
    <Link
      to={`/articles/${article.id}`}
      className="group flex flex-col h-full bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-xl hover:-translate-y-1 hover:border-emerald-400 dark:hover:border-emerald-600 transition-all duration-300 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-500/30"
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-slate-100 dark:bg-slate-800">
        <img
          src={article.image_url}
          alt=""
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
        />
        {badge && (
          <span className="absolute top-3 left-3 bg-slate-900/85 backdrop-blur-md text-amber-300 text-[11px] font-black uppercase px-2.5 py-1 rounded-lg flex items-center gap-1">
            <Crown className="h-3 w-3" />
            {badge}
          </span>
        )}
        {evidence && (
          <span
            className={`absolute top-3 right-3 backdrop-blur-md text-[11px] font-black uppercase px-2.5 py-1 rounded-lg flex items-center gap-1 ${evidence.pillClass}`}
          >
            <FlaskConical className="h-3 w-3" />
            {evidence.label}
          </span>
        )}
      </div>

      <div className="p-6 flex flex-col flex-1">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-3">
          <span className="truncate">{article.categories[0]}</span>
          <span aria-hidden="true">•</span>
          <span className="flex items-center gap-1 shrink-0">
            <Clock className="h-3.5 w-3.5" /> {article.read_time}
          </span>
        </div>

        <h3 className="text-lg font-black text-slate-900 dark:text-white leading-snug line-clamp-2 min-h-[3.5rem] group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
          {article.title}
        </h3>

        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3">
          {article.excerpt}
        </p>

        <div className="mt-auto pt-5 flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-400 truncate">{article.date}</span>
          <span className="inline-flex items-center gap-1.5 font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            {locked && <LockIcon className="h-3.5 w-3.5 text-amber-500" />}
            Lire
            <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
          </span>
        </div>
      </div>
    </Link>
  );
};

export default ArticleCard;
