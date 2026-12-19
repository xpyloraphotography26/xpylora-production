# XPYLORA PRODUCTION

A Cloudflare Pages-ready editorial portfolio, using supplied photographs. No prices are displayed on the website itself. The two PDF catalogues are copies from the existing XPYLORA Netlify website and **contain prices and terms**: confirm that they are current and approved or replace them before publishing. No time-limited offer is shown.

## Publish via GitHub + Cloudflare Pages

1. Create a GitHub repository and push the contents of this folder to its root. In Cloudflare Workers & Pages choose **Create application → Pages → Connect to Git**, and select the repository.
2. Framework preset: **None**. Build command: leave blank. Build output directory: `/` (repository root). Deploy. Cloudflare Pages discovers the `functions/` directory automatically. Custom domain is optional.
3. Create a D1 database named `xpylora` in Cloudflare. Execute `db/schema.sql` once using the D1 console or Wrangler: `npx wrangler d1 execute xpylora --remote --file=./db/schema.sql`. In Pages project **Settings → Bindings**, add a D1 binding named `DB` to that database. Apply the binding to the relevant production/preview environments and redeploy.
4. Create an R2 bucket, then add an R2 binding named `MEDIA` to the Pages project. Redeploy. Uploaded images are served through the included `/api/media/` function; no public R2 bucket URL is required. Uploads are limited to 5 MB.
5. In Cloudflare Zero Trust → Access → Applications, add a **Self-hosted** application protecting both `your-domain/admin.html` and `your-domain/api/admin/*` (use separate Access apps/policies as necessary; use the same application for both paths where supported). Restrict access to the owner's email addresses. Configure an identity provider / one-time PIN. Copy the Access application audience (AUD) tag and team domain. In Pages settings add `CF_ACCESS_AUD` and `CF_ACCESS_TEAM_DOMAIN` (e.g. `myteam.cloudflareaccess.com`, no scheme); redeploy. The API independently validates the Access JWT and fails closed without these values. If using separate Access applications, configure the API application's AUD in `CF_ACCESS_AUD`. Test login and denied access in a private browser.
6. Visit `/admin.html`. Add, edit, hide, reorder, or delete portfolio entries; image uploads require the R2 binding. Without D1, the public website uses its built-in portfolio. Admin is not a localStorage demo: it needs the Cloudflare resources and Access configuration above.

## Important operational notes

- The enquiry form opens WhatsApp for the visitor to review and send. It does not store enquiries in D1 or guarantee delivery.
- Portfolio entries can use uploaded images, `/assets/` paths, or HTTPS URLs; use only images you have permission to publish. Removing a portfolio entry does not delete its R2 object. Back up D1 and R2 regularly.
- The supplied catalogues were found on the existing Netlify site, not among the uploaded files. They may be outdated and contain pricing. Replace `assets/wedding-catalogue.pdf` and `assets/events-catalogue.pdf` with approved versions before launch if needed.
- Verify business contact details, rights/consent for images, and catalogue content before launch. Drone services remain subject to permissions and weather. Site loads Google Fonts when available and falls back to system fonts.
- The admin manages portfolio only; service copy, contact details and catalogues are maintained in repository files. There is no client booking database, email sending, analytics dashboard or automatic quote engine.
- Deploying and configuring Cloudflare/GitHub requires the site owner's accounts. Do not expose an unprotected admin API or disable JWT validation. Access must cover preview domains too, or disable previews for production data.
