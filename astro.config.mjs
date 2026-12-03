// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import icon from 'astro-icon';
import { satteri } from '@astrojs/markdown-satteri';
import { tableScroll } from './src/utils/table-scroll.ts';
import { math } from './src/utils/math.ts';
import { site, media } from './src/config.ts';
import { mediaFallback } from './src/integrations/media-fallback.mjs';

const emptyCategories = ['home-hacks', 'short-story', 'uncategorized'];
/** @param {string} path */
const isExcluded = (path) =>
  /^\/\d{4}\//.test(path) ||
  path === '/search/' ||
  emptyCategories.some((slug) => path === `/category/${slug}/`);

// GFM task-list checkboxes have no accessible name and fail Lighthouse's 'label' audit. Wrap the item in a <label>
const taskListLabels = {
  name: 'pilcrow-task-list-labels',
  element: {
    filter: ['li'],
    /** @param {any} node hast Element */
    visit(node) {
      const [first] = node.children;
      if (first?.type !== 'element' || first.tagName !== 'input') return;
      return {
        ...node,
        children: [{ type: 'element', tagName: 'label', properties: {}, children: node.children }],
      };
    },
  },
};

// https://astro.build/config
export default defineConfig({
  // SITE_URL overrides config.ts at build time (used by the demo deploys)
  site: process.env.SITE_URL ?? site.url,
  markdown: {
    processor: satteri({
      features: { math: true },
      mdastPlugins: [math],
      hastPlugins: [taskListLabels, tableScroll],
    }),
    // Emit light and dark themes as CSS variables. Colors are applied at the end of global.css
    shikiConfig: { themes: { light: 'github-light', dark: 'github-dark' }, defaultColor: false },
  },
  integrations: [
    mdx(),
    // Date archives, search and empty categories stay out of the sitemap
    sitemap({ filter: (page) => !isExcluded(new URL(page).pathname) }),
    icon(),
    mediaFallback(media.fallbackOrigin),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
