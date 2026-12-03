// The index the search page filters in the browser
import { getCollection } from 'astro:content';
import { getPosts, postHref } from '../utils/posts';

const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#10;|&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export async function GET() {
  const posts = await getPosts();
  const pages = await getCollection('pages', (p) => !p.data.draft);
  return Response.json([
    ...posts.map((p) => ({ title: p.data.title, url: postHref(p), text: text(p.body ?? '') })),
    ...pages.map((p) => ({
      title: p.data.title,
      url: p.id === 'about-me' ? '/' : `/${p.id}/`,
      text: text(p.body ?? ''),
    })),
  ]);
}
