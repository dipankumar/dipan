import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Images are public paths (/wp-content/uploads/…) so they keep their WordPress URLs
const common = {
  title: z.string(),
  description: z.string().max(160),
  pubDate: z.coerce.date(),
  updatedDate: z.coerce.date().optional(),
  heroImage: z.string().optional(),
  heroAlt: z.string().optional(),
  heroWidth: z.number().optional(),
  heroHeight: z.number().optional(),
  heroInBody: z.boolean().default(false), // the body already shows this picture
  socialImage: z.string().optional(),
  hasTweet: z.boolean().default(false),
  draft: z.boolean().default(false),
  wpId: z.number().optional(),
};

const blog = defineCollection({
  loader: glob({ base: './src/content/blog', pattern: '**/*.{md,mdx}' }),
  schema: z.object({
    ...common,
    categories: z.array(z.string()).default(['uncategorized']),
    tags: z.array(z.string()).default([]),
    author: z.string().default('one_2_ka_4'),
  }),
});

const pages = defineCollection({
  loader: glob({ base: './src/content/pages', pattern: '**/*.{md,mdx}' }),
  schema: z.object(common),
});

export const collections = { blog, pages };
