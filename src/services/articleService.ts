import { pb, getFileUrl, isPocketBaseConfigured } from '../lib/pocketbase';
import { articles as localArticles } from '../data/articles';
import { resolveAssetUrl, rewriteHtmlAssetUrls } from '../utils/assetsUrl';

export interface Article {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  image_url: string;
  categories: string[];
  read_time: string;
  author: string;
  date: string;
  access_level: 'free' | 'standard' | 'premium';
  is_experimental: boolean;
  evidence_level: 'validated' | 'ongoing_study' | 'experimental';
  relatedCropId?: string;
  created_at?: string;
}

const resolveEvidenceLevel = (
  level?: string,
  isExperimental?: boolean
): Article['evidence_level'] => {
  if (level === 'ongoing_study' || level === 'experimental' || level === 'validated') {
    return level;
  }
  return isExperimental ? 'experimental' : 'validated';
};

const mapLocalArticle = (a: (typeof localArticles)[number]): Omit<Article, 'content'> => ({
  id: a.id,
  title: a.title,
  excerpt: a.excerpt,
  image_url: resolveAssetUrl(a.imageUrl),
  categories: a.categories,
  read_time: a.readTime,
  author: a.author,
  date: a.date,
  access_level: a.accessLevel || (a.isPremium ? 'premium' : 'free'),
  is_experimental: Boolean(a.isExperimental),
  evidence_level: resolveEvidenceLevel(a.evidenceLevel, a.isExperimental),
  relatedCropId: a.relatedCropId,
});

export const articleService = {
  async getArticles(): Promise<Omit<Article, 'content'>[]> {
    const localFormatted = localArticles.map(mapLocalArticle);

    if (!isPocketBaseConfigured) {
      return localFormatted;
    }

    try {
      const records = await pb
        .collection('articles')
        .getFullList({ sort: '-created_at' })
        .catch(() => []);

      const dbArticles: Omit<Article, 'content'>[] = records.map((record) => ({
        id: record.id,
        title: record.title,
        excerpt: record.excerpt,
        image_url:
          record.image && (record.image.startsWith('http') || record.image.startsWith('/') || record.image.startsWith('./'))
            ? resolveAssetUrl(record.image)
            : getFileUrl(record, record.image),
        categories: Array.isArray(record.categories) ? record.categories : [],
        read_time: record.read_time || '4 min',
        author: record.author || 'AgroRente Africa',
        date: record.date || '',
        access_level: record.access_level || 'free',
        is_experimental: Boolean(record.is_experimental),
        evidence_level: resolveEvidenceLevel(record.evidence_level, Boolean(record.is_experimental)),
      }));

      const merged = [...localFormatted];
      const existingIds = new Set(merged.map((a) => a.id));
      dbArticles.forEach((a) => {
        if (!existingIds.has(a.id)) {
          merged.push(a);
        }
      });

      return merged;
    } catch {
      return localFormatted;
    }
  },

  async getArticleById(id: string): Promise<Article> {
    const contentModules = import.meta.glob('../data/articles-content/*.html', {
      query: '?raw',
      import: 'default',
    });
    const path = `../data/articles-content/${id}.html`;

    const meta = localArticles.find((a) => a.id === id);
    if (contentModules[path] && meta) {
      const rawHtml = (await contentModules[path]()) as string;
      return {
        ...mapLocalArticle(meta),
        content: rewriteHtmlAssetUrls(rawHtml),
      };
    }

    if (meta) {
      return {
        ...mapLocalArticle(meta),
        content: meta.content,
      };
    }

    if (isPocketBaseConfigured) {
      const record = await pb.collection('articles').getOne(id);
      return {
        id: record.id,
        title: record.title,
        excerpt: record.excerpt,
        content: rewriteHtmlAssetUrls(record.content || ''),
        image_url: getFileUrl(record, record.image),
        categories: Array.isArray(record.categories) ? record.categories : [],
        read_time: record.read_time || '4 min',
        author: record.author || 'AgroRente Africa',
        date: record.date || '',
        access_level: record.access_level || 'free',
        is_experimental: Boolean(record.is_experimental),
        evidence_level: resolveEvidenceLevel(record.evidence_level, Boolean(record.is_experimental)),
      };
    }

    throw new Error(`Article introuvable : ${id}`);
  },
};
