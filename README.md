# Singularity Hub

[Open the full application](https://singularity-hub.vercel.app/) · [Explore on GitHub Pages](https://anthonyjohn17.github.io/singularity-hub/) · [Forecast tracker](https://singularity-hub.vercel.app/forecasts)

Singularity Hub connects AI research, people, ideas, interviews and dated forecasts. The Next.js application uses a searchable editorial snapshot through December 27, 2026 and a dedicated Supabase backend.

[Project HQ](https://app.notion.com/p/4446d16635bc81ce9808c76ade31af5b) · [Specifications](docs/00-project-index.md) · [Design workspace](https://www.figma.com/design/I4yoLkbaQsq5NTWHlGrBUh) · [Acceptance report](docs/09-preview.md)

## Run locally

Use Node.js 22 or 24 and npm. From a fresh clone run the following commands.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Without service configuration the site uses the bundled catalog and browser storage. The local Studio preview can save revisions on the same device. It has no access to the hosted database. A published preview must set both browser variables in the hosting environment.

To use the dedicated project, copy .env.example to .env.local, set the project URL and publishable key and restart Next.js. Keep administrator credentials outside the application. The main application uses Supabase Auth, public reads and per-user row policies. An administrator must assign an existing verified user in hub_editors before that account can publish. User registration alone grants no editorial rights.

## Verify

```sh
npm run assets:verify
npm run typecheck
npm run build
npx playwright install chromium
npm run test:e2e
```

The browser suite starts a production server on loopback. BASE_URL selects an existing server instead. PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH selects an existing Chromium executable. The tests intercept service requests and block external writes. Live database access and editorial verification are separate checks.

## Architecture

- App Router serves the homepage, named routes and 2,549 preserved deep links. Fragment navigation keeps shared record links working. Try /people/sam-altman, /predictions/36 and /library.
- Typed React modules in components cover research, interviews, people, the forecast tracker, reading history and editorial tools. Global visual rules live in public/design/editorial.css and app/hub.css. Most large catalogs load with their respective route.
- Public editorial snapshots in data preserve attribution and original source URLs. Search ranks exact titles before title and body matches. Source records link to their publishers. Hosted editions, forecast changes, submitted evidence and user preferences are separate from the snapshot.
- Editors can review nominations in Studio. Only approved names and aggregate totals are public. Guests can save a choice on their device. Signed-in readers can change or withdraw a private ballot.
- Six versioned migrations under supabase/migrations describe the hosted schema. To reproduce on an empty isolated database, apply them in timestamp order, then run `node supabase/seed-catalog.mjs ./build/seed` and apply the generated SQL files in numerical order. Compare catalog-manifest.json with the versioned manifest. Never import a seed into a database with unreviewed editorial changes.
- Local media and data are inventoried in [asset-manifest.json](docs/asset-manifest.json). Run `npm run assets` only after reviewing a deliberate change to authorized input files.

## Publishing

Vercel runs the full server application. The hosted build checks for a project URL and a Supabase publishable client key. Set both in the production and preview environments. Keep preview authentication enabled. Configure the production site URL and allow the account recovery path `/?auth=account` in Supabase Auth. Confirm new accounts with a real email address before granting editorial roles.

The GitHub Pages workflow runs on main. After `npm ci`, use `node scripts/build-pages.mjs` to reproduce the static export in `dist/pages`. This version stores reader interactions in the browser. Account, moderation and submission links open the primary application. The build excludes Supabase credentials and personal sessions.

The editorial catalog is a dated snapshot. Subscriptions record preferences only. Newsletter delivery, continuous ingestion and paid model workflows remain off. The [acceptance report](docs/09-preview.md) documents the earlier private build. The public release supersedes the preview-only restrictions described in that record.

## Rights and attribution

Original publications, quotations, logos and images retain their respective rights. Follow the source links for attribution. Hosting this repository publicly does not grant a license to redistribute third-party material.
