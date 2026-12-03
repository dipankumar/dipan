# dipanrout.com

The WordPress blog, rebuilt on Astro with the Pilcrow theme (MIT, free edition).
24 posts and 11 pages, at the same addresses.

## Deploy to staging

Replace the contents of your GitHub repo with this folder (delete the old files first, so the demo
pages go away; keep the `.git` folder), then commit and push.

Cloudflare Pages: build command `pnpm build`, output directory `dist`. Do not set `SITE_URL`.

Locally: `pnpm install`, then `pnpm dev` or `pnpm build && pnpm preview`.

## Images (do this BEFORE moving the domain)

Posts point at the original `/wp-content/uploads/…` addresses. Until a file is in
`public/wp-content/uploads/`, the built site loads it from the live WordPress site. That stops working
the moment dipanrout.com points to Cloudflare.

Either run this on your computer while WordPress is still live:

    npm run fetch-media

or download `wp-content/uploads` from Hostinger's File Manager into `public/wp-content/uploads`
(the safer option: it also keeps images that Google indexed but no current post uses).

Then commit the files and set `media.fallbackOrigin` to `''` in `src/config.ts`.
The build log must show no "media files are not in public" warning. Cloudflare Pages rejects any
single file over 25 MB.

## URLs

| Address | What it is |
| --- | --- |
| `/` | About Me introduction and recent posts |
| `/<slug>/` | Posts and pages |
| `/blog/`, `/blog/page/2/` | All posts |
| `/category/<slug>/`, `/tag/<slug>/`, `/author/<slug>/` | Archives |
| `/2026/`, `/2026/05/`, `/2026/05/14/` | Date archives |
| `/feed/`, `/wp-sitemap.xml`, attachment pages | Redirected (`public/_redirects`) |
| `/?p=123`, `/?s=word` | Sent on to the post or to search |
| `/search/` | New: search |

Renaming a file in `src/content/` changes its address. Add a line to `public/_redirects` if you do.

## Writing a new post

Create `src/content/blog/my-new-post.md` (the file name is the address):

    ---
    title: My new post
    description: One sentence, up to 160 characters.
    pubDate: 2026-12-10
    categories: [blog, point-of-view]
    tags: [odia]
    heroImage: /wp-content/uploads/2026/12/picture.jpg   # optional
    heroAlt: What the picture shows
    ---

    Write in Markdown. Imported posts are HTML, which is also fine to edit.
    A dollar sign in Markdown should be written \$.

Names for new categories and tags can be set in `src/data/taxonomy.json`.

## Settings (`src/config.ts`)

- Navigation, footer links, social links
- `blog.postsPerPage` (10; match WordPress so `/blog/page/N/` lines up)
- `forms.web3formsKey`: shows a contact form on `/contact-us/`
- `forms.newsletter.action`: shows a newsletter box on the home page
- `analytics`: Google Analytics 4, Plausible or Umami

## Moving dipanrout.com

1. Take a full Hostinger backup (files and database).
2. If you published anything after the export, export again and run `scripts/wp-import.py`
   (it replaces hand edits in `src/content/`).
3. Copy the images in (above) and check staging.
4. Add dipanrout.com to Cloudflare. **Check that the MX, SPF and DKIM records were copied**, so
   dipan@dipanrout.com keeps working.
5. In the Pages project, add the custom domains `dipanrout.com` and `www.dipanrout.com`, and redirect
   www to the bare domain with a Redirect Rule.
6. Spot-check old links, then submit `https://dipanrout.com/sitemap-index.xml` in Search Console.

The `*.pages.dev` address is set to `noindex` in `public/_headers`.

## Not imported

Drafts (64) are left out on purpose. The export held no comments. Theme templates and global styles
from WordPress are replaced by this theme.
