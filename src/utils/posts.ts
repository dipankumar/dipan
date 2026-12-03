// Everything about URLs and listings. The shapes below are WordPress's: change them and old links break.
import { getCollection, type CollectionEntry } from 'astro:content';
import { blog, site } from '../config';
import taxonomy from '../data/taxonomy.json';

export type Post = CollectionEntry<'blog'>;
export type Term = 'categories' | 'tags' | 'authors';

/** Published posts, newest first. Drafts show up only in dev. */
export async function getPosts() {
  const posts = await getCollection('blog', (post) => import.meta.env.DEV || !post.data.draft);
  return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

export const postHref = (post: Post) => `/${post.id}/`;
export const categoryHref = (slug: string) => `/category/${slug}/`;
export const tagHref = (slug: string) => `/tag/${slug}/`;
export const authorHref = (slug: string) => `/author/${slug}/`;

/** Display name for a slug. New terms need no entry: the slug is turned into a title. */
export function termName(kind: Term, slug: string) {
  const names: Record<string, string> = taxonomy[kind];
  return names[slug] ?? slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export const formatDate = (date: Date, locale: string = site.locale) =>
  date.toLocaleDateString(locale, { dateStyle: 'long', timeZone: 'UTC' });

export const readingMinutes = (html: string) =>
  Math.max(1, Math.round(html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length / 220));

/** Posts sharing the most tags and categories ("blog" is on every post, so it doesn't count). */
export function relatedPosts(post: Post, all: Post[]) {
  const terms = (p: Post) => [...p.data.tags, ...p.data.categories.filter((c) => c !== 'blog')];
  const mine = new Set(terms(post));
  return all
    .filter((p) => p.id !== post.id)
    .map((p) => ({ p, score: terms(p).filter((t) => mine.has(t)).length }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || b.p.data.pubDate.valueOf() - a.p.data.pubDate.valueOf())
    .slice(0, blog.relatedPosts)
    .map(({ p }) => p);
}

export interface ListPage {
  posts: Post[];
  currentPage: number;
  lastPage: number;
  url: { prev?: string; next?: string };
}

/** WordPress-style pagination: base, base + page/2/, base + page/3/ … `base` starts and ends with "/". */
export function paginateWP(base: string, posts: Post[]): ListPage[] {
  const size = blog.postsPerPage;
  const lastPage = Math.max(1, Math.ceil(posts.length / size));
  const href = (n: number) => (n === 1 ? base : `${base}page/${n}/`);
  return Array.from({ length: lastPage }, (_, i) => ({
    posts: posts.slice(i * size, (i + 1) * size),
    currentPage: i + 1,
    lastPage,
    url: {
      prev: i > 0 ? href(i) : undefined,
      next: i + 1 < lastPage ? href(i + 2) : undefined,
    },
  }));
}

/** Turns a page's address into the value of a [...path] route parameter */
export const routeParam = (base: string, page: number, strip: string) =>
  `${base}${page > 1 ? `page/${page}/` : ''}`.slice(strip.length).replace(/\/$/, '');
