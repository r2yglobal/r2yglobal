# R2Y Global website

Multilingual (English / Français / العربية) website for **R2Y Global**, a Shenzhen-based company for
sourcing, quality control, import-export and door-to-door shipping from China.

- Static pages + Vercel serverless functions in `/api`. Vercel runs no build: the finished pages are committed
- Every page exists in 3 languages with its text already in the HTML, so Google and AI tools can read it
- Arabic switches the whole layout to right-to-left
- Blog with 6 articles in 3 languages
- "Send us a message" form → private admin inbox at `/admin`
- Client accounts at `/account`: orders, tracking from processing to delivered, invoices
- Admin panel at `/admin`: clients, orders, invoices that fill themselves in, bank details, messages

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
| `/account` | `templates/account.html` — client sign-in and dashboard (`js/portal.js`, text in `js/portal-i18n.js`) |
| `/invoice?id=…` | `invoice.html` — one invoice as an A4 page, for its client and the admin (not generated) |
| `/admin` | `admin.html` — orders, invoices, clients, messages, settings (password protected, not generated) |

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

Never name a script `build` in `package.json`: Vercel would run it, and `/tools` is not uploaded.

1. Push this folder to a new GitHub repository.
2. In Vercel: **Add New → Project → Import** the repository.
   Framework preset: **Other**. Leave the build command and output directory empty.
3. **Settings → Environment Variables:** add `ADMIN_PASSWORD` (a long password for `/admin`).
   Optionally add `SESSION_SECRET` (any long random string).
4. **Storage → Create / Connect → Upstash for Redis** (from the Marketplace) and connect it to this project.
   This adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` automatically. Without it, messages are not saved
   (the admin page shows a warning).
5. **Redeploy** so the new variables are used.
6. Emails (invoice ready, order updated, new order, new message) go through [Resend](https://resend.com): verify
   r2yglobal.com there, add `RESEND_API_KEY` in Vercel, redeploy, then press Send a test email in Admin → Settings.
   The texts are in `api/_mail.js`.
7. Add your domain (for example `r2yglobal.com`) under **Settings → Domains**.

See `.env.example` for every variable.

## Accounts, orders and invoices

- Records live in the same Upstash Redis database as the messages. Without it, nobody can sign up.
- **First step on the live site:** `/admin` → Settings → add the bank details. Invoices can't be sent without them
  (or without an online payment link on the invoice).
- Clients can send an order from their account (name, description, quantity, up to 3 pictures, sea or air). It waits
  in the admin as "New from client" until you press Start this order. Pictures are made small in the browser, kept in
  the database, and open only for that client and the admin (`/api/picture`).
- A sent invoice is locked and keeps the bank details it was sent with. Move it back to draft to change it.
- Clients get an email when an invoice is sent, and when you change an order with "Email the client" ticked.
  Password links are still sent by you, on WhatsApp or by email.
- Still to do: Airwallex online payment. Until then, "Online payment link" on an invoice accepts any https link.

## Preview locally

```bash
node tools/dev.mjs           # the whole site with the real /api code, on http://localhost:3000
node tools/demo.mjs          # adds a sample client, orders and invoices (sign-in details are in that file)
node tools/test-shop.mjs     # checks accounts, privacy between clients, orders, invoices and payments
```

The local admin password is `admin123` unless you set `ADMIN_PASSWORD`.
Local records are saved in `.data/db.json` (ignored by git; delete the file to start again).
