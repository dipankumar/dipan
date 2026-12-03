// src/config.ts — single entry point for site settings. Every site-specific value lives here; never hardcode them in components.
import defaultOgImage from './assets/og-default.png';

export const site = {
  name: 'Dipan Kumar Rout',
  tagline: 'Living life between backspaces.',
  description: 'Living life between backspaces. The personal blog of Dipan Kumar Rout.',
  url: 'https://dipanrout.com',
  locale: 'en',
  author: 'Dipan Kumar Rout',
  defaultOgImage, // 1200×630. A post's featured image takes precedence
} as const;

export const nav = {
  header: [
    { label: 'Blog', href: '/blog/' },
    { label: 'Contact', href: '/contact-us/' },
  ],
  footer: [
    {
      title: 'Shelves',
      links: [
        { label: 'Books', href: '/books/' },
        { label: 'Read This', href: '/read-this/' },
        { label: 'Seen This', href: '/seen-this/' },
        { label: 'Uses This', href: '/uses-this/' },
      ],
    },
    {
      title: 'More',
      links: [
        { label: 'Career', href: '/career/' },
        { label: 'AI', href: '/ai/' },
        { label: 'Apps', href: '/apps/' },
      ],
    },
  ],
  social: [
    // Icons are Lucide names (https://lucide.dev/icons)
    { label: 'X (Twitter)', href: 'https://twitter.com/dipankumar', icon: 'lucide:at-sign' },
    { label: 'Email', href: 'mailto:dipan@dipanrout.com', icon: 'lucide:mail' },
  ],
} as const;

export const seo = {
  titleTemplate: '%s – Dipan Kumar Rout',
  twitterHandle: '@dipankumar',
  jsonLd: { type: 'Person' as 'Person' | 'Organization', name: site.author },
};

export const blog = {
  postsPerPage: 10, // match WordPress → Settings → Reading, so /blog/page/N/ URLs line up
  dropCap: true, // Drop the first letter of a post two lines, in the accent color
  relatedPosts: 3,
};

// Images and files keep their WordPress addresses (/wp-content/uploads/…). While a file is not yet
// in public/wp-content/uploads/, the built pages load it from this origin instead.
// IMPORTANT: copy the files in before dipanrout.com points to this site, then set this to ''.
export const media = {
  fallbackOrigin: 'https://dipanrout.com',
};

export const features = {
  darkMode: true,
};

// Forms post to static-friendly services. With an empty value the form still renders but won't submit.
export const forms = {
  web3formsKey: '', // /contact — access key from https://web3forms.com
  newsletter: {
    action: '', // subscribe URL that accepts a single `email` field
  },
};

export const analytics = {
  provider: null as null | 'plausible' | 'ga4' | 'umami',
  id: '',
  // Self-hosted Plausible or Umami: the origin serving the script, no trailing slash.
  // Empty means the hosted service. GA4 ignores it.
  host: '',
};
