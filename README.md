# R2Y Global website

Multilingual (English / Français / العربية) website for **R2Y Global**, a Shenzhen-based company for
sourcing, quality control, import-export and door-to-door shipping from China.

- Static pages + Vercel serverless functions in `/api`. Vercel runs no build: the finished pages are committed
- Every page exists in 3 languages with its text already in the HTML, so Google and AI tools can read it
- Arabic switches the whole layout to right-to-left
- Blog with 6 articles in 3 languages
- "Send us a message" form → private admin inbox at `/admin`

## Pages

English is at the addresses below, French under `/fr` and Arabic under `/ar` (for example `/fr/services`).

| URL | Template |
| --- | --- |
| `/` | `templates/index.html` — scroll-played film and services |
| `/services` | `templates/services.html` |
| `/about` | `templates/about.html` |
| `/blog` | `templates/blog.html` |
| `/blog/<article>` | `templates/article.html` |
| `/contact` | `templates/contact.html` — contact details, map and message form |
| `/admin` | `admin.html` — message inbox (password protected, not generated) |

## Edit the content

After any change below, rebuild the pages, then commit everything:

```bash
node tools/build.mjs
```

This writes `index.html`, `services.html`, …, `blog/`, `fr/`, `ar/`, `404.html`, `sitemap.xml` and `llms.txt`.
Do not edit those files by hand: the next build replaces them.

- **All page text, Google titles and descriptions, in 3 languages:** `js/i18n.js` (home page extras: `js/i18n-v2.js`)
- **Blog posts:** `js/blog-data.js` (copy an existing post object to add one)
- **Email, phone, WhatsApp, map:** the `SITE` object at the top of `tools/site.mjs` (header and footer are there too)
- **Colours and fonts:** the `:root` tokens at the top of `css/style.css`
- **Picture descriptions (alt text):** `tools/alts.mjs`; every picture needs one
- Photos come from Unsplash. Put your own photos in `assets/` and use `data-img="/assets/your-photo.jpg"`.

## Deploy on Vercel (via GitHub)

1. Push this folder to a new GitHub repository.
2. In Vercel: **Add New → Project → Import** the repository.
   Framework preset: **Other**. Leave the build command and output directory empty.
3. **Settings → Environment Variables:** add `ADMIN_PASSWORD` (a long password for `/admin`).
   Optionally add `SESSION_SECRET` (any long random string).
4. **Storage → Create / Connect → Upstash for Redis** (from the Marketplace) and connect it to this project.
   This adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` automatically. Without it, messages are not saved
   (the admin page shows a warning).
5. **Redeploy** so the new variables are used.
6. Optional: get an email copy of every message with [Resend](https://resend.com): add `RESEND_API_KEY`
   (and `NOTIFY_FROM` once your domain is verified there).
7. Add your domain (for example `r2yglobal.com`) under **Settings → Domains**.

See `.env.example` for every variable.

## Preview locally

No Node.js needed to look at the site (only to rebuild pages):

```bash
python3 dev_server.py
```

Open http://127.0.0.1:3000. The local admin password is `admin123` unless you set `ADMIN_PASSWORD`.
Local messages are saved in `.data/messages.json` (ignored by git).
