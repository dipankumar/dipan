// Full-text feed, like WordPress. /feed/ redirects here (public/_redirects).
import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { site } from '../config';
import { getPosts, postHref, termName } from '../utils/posts';

export async function GET(context: APIContext) {
  const posts = await getPosts();
  const absolute = (html: string) =>
    html.replace(/\b(src|href|data)="\/(?!\/)/g, `$1="${context.site!.origin}/`);
  return rss({
    title: site.name,
    description: site.description,
    site: context.site!,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      content: absolute(post.rendered?.html ?? post.body ?? ''),
      pubDate: post.data.pubDate,
      categories: [
        ...post.data.categories.map((c) => termName('categories', c)),
        ...post.data.tags.map((tag) => termName('tags', tag)),
      ],
      link: postHref(post),
    })),
    customData: `<language>${site.locale}</language>`,
  });
}
