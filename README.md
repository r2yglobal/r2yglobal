# R2Y Global website

Multilingual (English / Français / العربية) website for **R2Y Global**, a Shenzhen-based company for
sourcing, quality control, import-export and door-to-door shipping from China.

- Static pages (no build step) + Vercel serverless functions in `/api`
- Arabic switches the whole layout to right-to-left
- Blog with 6 articles in 3 languages
- "Send us a message" form → private admin inbox at `/admin`

## Pages

| URL | File |
| --- | --- |
| `/` | `index.html` — hero globe, services, order journey, freight modes, FAQ |
| `/services` | `services.html` |
| `/about` | `about.html` |
| `/blog` | `blog.html` (list) and `/article?p=slug` (`article.html`) |
| `/contact` | `contact.html` — contact details, map and message form |
| `/admin` | `admin.html` — message inbox (password protected) |

## Edit the content

- **All page text, in 3 languages:** `js/i18n.js`
- **Blog posts:** `js/blog-data.js` (copy an existing post object to add one)
- **Email, phone, WhatsApp, map:** the `SITE` object at the top of `js/main.js`
- **Colours and fonts:** the `:root` tokens at the top of `css/style.css`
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

No Node.js needed:

```bash
python3 dev_server.py
```

Open http://127.0.0.1:3000. The local admin password is `admin123` unless you set `ADMIN_PASSWORD`.
Local messages are saved in `.data/messages.json` (ignored by git).
