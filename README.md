# XPYLORA PRODUCTION — Website & Studio Admin System

**Tagline:** *Where Creativity Meets the Lens*  
**Live Target:** `https://xpyloraproduction.pages.dev/` (Cloudflare Pages + GitHub + Supabase)

---

## Included Real Assets
- Official transparent white & gold XPYLORA camera logos (`public/brand/`)
- Favicon & Open Graph preview image (`public/brand/favicon.png`, `public/brand/og-image.jpg`)
- All 9 wedding portfolio photos (`public/portfolio/s1.jpg` – `s9.jpg`)
- Cultural fire performer (`cultural-fire.jpg`), Religious Katina (`religious-katina.jpg`), Drone (`drone-aerial.jpg`), BTS shots (`bts-photo.jpg`, `bts-video.jpg`)
- Crew profiles & photos: **Matheesha Mihiranga** & **Thinula Nethsuka** (`public/crew/`)
- Latest 2027 PDF catalogues: `public/catalogues/wedding.pdf` and `public/catalogues/events.pdf`

---

## Deployment Guide (GitHub → Cloudflare Pages → Supabase)

### 1. Upload to GitHub
1. Extract this ZIP.
2. Upload **all files inside** the `xpylora-production/` folder to the root of your GitHub repository.
3. Never commit `.env` files or Supabase secret keys.

### 2. Deploy on Cloudflare Pages
1. Open **Cloudflare Dashboard → Workers & Pages → `xpyloraproduction`**.
2. Go to **Settings → Builds & deployments**:
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
3. Go to **Settings → Environment variables** and add:
   - `VITE_SUPABASE_URL` (your Supabase Project URL)
   - `VITE_SUPABASE_ANON_KEY` (your Supabase public `anon` / publishable key)
   - *(Server-side secrets ONLY for Pages Functions)*: `SUPABASE_SERVICE_ROLE_KEY`, `TURNSTILE_SECRET_KEY`, `ALBUM_SESSION_SECRET`

### 3. Setup Supabase (Free Plan)
1. Open your Supabase project → **SQL Editor**.
2. Review and run `supabase/migrations/001_initial_schema.sql`.
3. Create Storage buckets:
   - `portfolio-public` (**Public**)
   - `inquiry-files` (**Private**)
   - `client-albums` (**Private**)
4. Under **Authentication → URL Configuration**, set your Site URL to `https://xpyloraproduction.pages.dev/`.
5. Bootstrap owner account (`thirubaba67hi@gmail.com`) in `public.team_access` after first verified sign-in.

---

## Local Development
```bash
npm install
cp .env.example .env
npm run dev
```

*(Without `.env`, the Admin Studio runs in clearly labeled Local Preview Mode using browser `localStorage` so you can test Add / View / Edit / Delete for every module immediately.)*
