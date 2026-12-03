// After the build, points any /wp-content/uploads/ file that is not in dist/ at the old WordPress site,
// so images show on staging before they have been copied over.
import { existsSync } from 'node:fs';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** @param {string} origin @returns {import('astro').AstroIntegration} */
export function mediaFallback(origin) {
  return {
    name: 'media-fallback',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const missing = new Set();
        const files = await readdir(root, { recursive: true });
        for (const file of files.filter((f) => f.endsWith('.html'))) {
          const path = join(root, file);
          const html = await readFile(path, 'utf8');
          const out = html.replace(
            /\b(src|href|data)="(\/wp-content\/uploads\/[^"?#]+)/g,
            (match, attr, url) => {
              if (existsSync(join(root, decodeURIComponent(url)))) return match;
              missing.add(url);
              return origin ? `${attr}="${origin}${url}` : match;
            },
          );
          if (out !== html) await writeFile(path, out);
        }
        if (missing.size)
          logger.warn(
            `${missing.size} media files are not in public/wp-content/uploads/. ` +
              (origin
                ? `They load from ${origin} for now. Copy them in BEFORE moving the domain.`
                : 'They will show as broken.'),
          );
      },
    },
  };
}
