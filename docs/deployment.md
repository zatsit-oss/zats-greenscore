# Deployment

## Production — Clever Cloud Cellar

The web app is hosted on a **Clever Cloud Cellar** bucket (S3-compatible object
storage, French sovereign host). The bucket is named after the domain:
`greenscore.zatsit.fr`.

### Automatic deployment

The GitHub Actions workflow `.github/workflows/cellar-deploy.yml` deploys on each
`push` to `main` (lint + unit tests, then `npm run deploy:cellar`).

Required GitHub secrets (Settings → Secrets and variables → Actions):

| Secret | Source |
|--------|--------|
| `CELLAR_ADDON_KEY_ID` | Clever console → Cellar add-on → Configuration |
| `CELLAR_ADDON_KEY_SECRET` | same |

### Manual deployment

```bash
# Requires a configured ~/.s3cfg (s3cmd --configure) with the Cellar keys and
# host_base = host_bucket = cellar-c2.services.clever-cloud.com
npm run deploy:cellar
```

Instead of `~/.s3cfg`, the credentials can be passed as environment variables
(`CELLAR_ADDON_KEY_ID` and `CELLAR_ADDON_KEY_SECRET`). The script then puts the
keys on the `s3cmd` command line, which is why CI writes `~/.s3cfg` from the
secrets instead. The
target bucket defaults to `greenscore.zatsit.fr` and can be changed with
`CELLAR_BUCKET`.

The `scripts/deploy-cellar.sh` script:

1. runs a standard Astro build;
2. uploads incrementally (zero downtime);
3. creates **extensionless aliases** for each route (`about`, `projects/view`,
   …) served as `text/html` — Cellar serves the exact key without appending
   `.html`, so the app's bare-path links (`/about`) must map to an `about`
   object;
4. prunes orphan objects (stale assets);
5. sets `Cache-Control` headers (hashed `/_astro/*` assets immutable for 1 year,
   HTML/aliases `must-revalidate`).

The application stays **100% standard Astro**: all Cellar-specific logic lives in
the deploy script.

### Previous hosting (GCP, deprecated)

`.github/workflows/gcp-deploy.yml` is the former Google Cloud deployment. It is
deprecated and kept for rollback only: its push trigger is disabled, so it runs
only when dispatched manually.

### HTTPS on the custom domain

The first TLS certificate must be **generated manually by Clever Cloud support**
(one ticket per domain); it then auto-renews. The domain must already point to
Cellar (CNAME to `cellar-c2.services.clever-cloud.com`) for validation to
succeed.

## Pull request previews — Firebase Hosting

PR previews are still handled by Firebase Hosting
(`.github/workflows/firebase-hosting-deploy.yml`), which generates an ephemeral
URL per PR. Cellar is not suitable for previews (a per-subdomain certificate
would require a manual generation every time).

The workflow builds with the `.github/actions/astro` composite action and needs
the `GH_PAT` and `FIREBASE_SERVICE_ACCOUNT_ZATSIT_GREENSCORE_STAGING` secrets.
Preview URLs expire after 30 days.

## Desktop

The desktop app (Tauri) is built separately
(`.github/workflows/release-desktop.yml`).

## Self-hosting with Docker

For anyone who wants to run their own instance (no Clever Cloud account needed),
the repository ships a `Dockerfile` and an `nginx.conf`. They are not used by the
official deployment.

```bash
docker build -t zats-greenscore .
docker run -d -p 8080:80 zats-greenscore
# then open http://localhost:8080
```

`docker-compose.yml` does the same on port 80 (`docker compose up -d`) and mounts
`nginx.conf` read-only, so the nginx configuration can be changed without
rebuilding the image.

The image builds the site with Node 22, then serves `./dist/` with nginx. The
nginx configuration:

- serves each page at its bare path without redirecting (`/doc` serves
  `doc/index.html`), like the Cellar aliases; any other redirect stays relative,
  so it works behind a reverse proxy or a mapped port;
- compresses HTML, CSS, JS, JSON and SVG with gzip;
- applies the same cache policy as Cellar: hashed `/_astro/*` assets immutable
  for 1 year, everything else revalidated;
- sends security headers (`Content-Security-Policy`, `X-Content-Type-Options`,
  `Referrer-Policy`). The CSP only allows resources from the site itself.
  Inline scripts and styles are allowed (`'unsafe-inline'`) because Astro inlines
  small scripts and the pages use `style` attributes;
- serves `index.html` for unknown paths (there is no dedicated 404 page).

Data stays in each user's browser (LocalStorage), so the container is stateless:
no volume or database is needed. Put TLS in front of it (reverse proxy or load
balancer) for a public instance.
