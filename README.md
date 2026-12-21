# Flex Media

Portfolio site and private client galleries. Next.js (App Router, TypeScript), Tailwind CSS, Supabase (database, photo storage, admin sign-in).

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run lint
npm run build && npm start
```

`.env.local` holds the settings listed in `.env.example`: `GALLERY_ACCESS_SECRET` (signs the cookie that keeps a gallery unlocked), the three Supabase keys, and `ADMIN_EMAIL` (the only account that can sign in to /admin). It is not committed. On a host such as Vercel, add the same variables in the project settings.

Supabase setup, once: run `supabase/schema.sql` in the SQL Editor, turn off sign-ups, and add the admin user under Authentication → Users. (`supabase/fix-*.sql` patch databases made from older versions of the schema.)

## Pages

| URL | What |
| --- | --- |
| `/` | Home |
| `/work/weddings-events` (and the other three categories) | Photo grid with lightbox |
| `/g/<link>` | A client gallery (made in the dashboard), locked by its PIN |
| `/admin` | Dashboard: galleries, portfolio, reviews, booking requests. Sign in with the ADMIN_EMAIL account |
| anything else | 404 |

## Where things live

- `app/tokens.css`: every colour, font, type size, radius, shadow and motion value. Change the brand here. Palette: soft greys (the logo is black and white). Fonts: Archivo, bold and stretched wide, for headings; Geist, light, for text.
- `app/globals.css`: the drifting grey background, gradient text, pills, rounded panels, scroll-reveal states and the view-transition (card → hero) rules.
- `components/motion/`: animation plumbing. GSAP (`load-gsap.ts`) loads after the page appears and never for visitors who prefer reduced motion. `scroll-effects.tsx` handles reveals, panel corners, parallax and magnetic pills via `data-*` attributes. Motion (`motion/react`) handles the Pay/Book pill → modal morphs, the lightbox and the booking steps.
- `components/site/logo-intro.tsx`: the opening animation (the logo draws itself, then the dark screen lifts). Plays once per visit on the public site, skips on a tap or key, never with reduced motion. CSS in `app/globals.css` ("Logo intro"); the logo outlines come from `scripts/trace-logo.mjs`.
- `components/site/`: top bar, intro, category cards, reviews, closing call to action and footer, Pay panel, booking modal (`booking/`).
- `components/gallery/`: category photo grid with Load more, lightbox, and the client gallery screens.
- `public/brand/`: the original logo plus transparent cut-outs (`logo-*` full logo, `mark-*` FM monogram; `-dark` for light backgrounds, `-light` for dark ones). `app/icon.png` and `app/apple-icon.png` are the favicons.
- `lib/site.ts`: business details, welcome text, closing headline, payment details, projects delivered.
- `lib/types.ts`: `Photo`, `Gallery`, `Category`, `Review`.
- `lib/data.ts`: the only way public pages get data, from Supabase. A category with no uploaded photos shows the sample photos; with no published reviews, the placeholder reviews show.
- `lib/mock/`: those sample photos and placeholder reviews.
- `app/admin/`, `components/admin/`, `lib/admin/`: the dashboard. Every page and action checks the signed-in admin on the server (`requireAdmin`); `proxy.ts` keeps the sign-in fresh. Photos are resized in the browser (thumb ~800px, web ~2048px, blur) and uploaded straight to Supabase Storage with one-time links.
- `components/gallery/download-all.tsx`: "Download all". The client's browser builds the zip (client-zip): one file streamed to disk on desktop Chrome/Edge, parts of up to 400 MB elsewhere.
- `lib/notify.ts`: emails you each booking request through Resend, if `RESEND_API_KEY` is set (see `.env.example`).
- `lib/supabase/`: the server-only client (secret key) and the sign-in client.
- `lib/gallery-access.ts` and `app/g/[slug]/actions.ts`: PIN check (scrypt hash, on the server) and the signed unlock cookie.

## Placeholders still to replace

- `lib/site.ts`: domain, bank details for the Pay panel.
- Photos, cover and hover photos, prices, what each service includes, and reviews: add them in /admin.

## Later

- Page the category grid from the server with `getPortfolioPhotos(slug, { offset, limit })` instead of sending every photo up front.
