# The Daily Intelligence Desk

A personal daily news, context, Maharashtra politics, and alternating daily learning Progressive Web App (PWA).

## Project Structure
- `index.html` — Homepage synced to the latest verified edition.
- `archive.html` — Date-based edition archive and learning curriculum ledger.
- `editions/YYYY-MM-DD.html` — Immutable daily HTML editions (never overwritten).
- `css/styles.css` — Responsive editorial typography & layout.
- `js/app.js`, `js/archive.js`, `js/suggestions.js` — Progressive UI, story briefing drawer, PWA offline caching, and suggestion submission.
- `backend/` — RSS fetcher (`fetch-news.mjs`), daily generator (`daily-update.mjs`), HTML renderer (`render-edition.mjs`), HTTP server (`server.mjs`), suggestion store (`suggestions-store.mjs`), and automated tests (`test-suite.mjs`).
- `data/` — Edition metadata (`editions.json`), alternating learning ledger (`learning-history.json`), Maharashtra politician context (`maharashtra-profiles.json`), and local suggestion persistence (`suggestions.json`).

## Running Locally
Requires **Node.js >= 20**.

```powershell
# 1. Start the local server & Suggestion Box API
npm start
# Open http://localhost:3000

# 2. Run automated tests
npm test

# 3. Fetch live RSS feeds (requires internet)
npm run fetch

# 4. Generate today's edition (never overwrites existing date unless --force is passed)
npm run daily
```

## Accessing From Your Phone (Android & iOS)
1. **Local Wi-Fi Testing**: Run `npm start`, find your PC's local IP (`ipconfig`), and open `http://<PC-IP>:3000` on your phone's browser.
2. **Public HTTPS Deployment (Recommended for Daily Mobile Use & PWA Install)**:
   - Push this folder to a GitHub repository.
   - Connect the repository to **Vercel** (zero-config static + `/api/suggestions` serverless function) or **Cloudflare Pages**.
   - GitHub Actions (`.github/workflows/daily-briefing.yml`) runs daily at **06:00 AM IST**, commits `editions/YYYY-MM-DD.html` + updated `index.html` + `archive.html`, and triggers an automatic deploy.
   - On Android Chrome / iOS Safari, open the HTTPS URL and tap **Add to Home Screen** (or **Install App**) to install as a standalone app with offline access to cached editions.

## Suggestion Box Persistence (Google Sheets + Local Log)
- Locally (`npm start`), `POST /api/suggestions` writes persistently to `data/suggestions.json`.
- For cloud/static hosting + Google Sheets:
  1. Create a Google Sheet and attach `backend/apps-script/Code.gs` via **Extensions → Apps Script**, deploying it as a Web App.
  2. Set `SUGGESTIONS_WEBHOOK_URL` as a server-side environment variable (in Vercel/Node — never in frontend files).
  3. Or run `npm run sync:suggestions` with `SUGGESTIONS_SHEET_ID` set to append pending suggestions using the `gsheets` CLI.

## Daily Learning Alternation
`data/learning-history.json` tracks covered topics and strictly alternates:
- **Day 1**: Finance
- **Day 2**: Interesting Theories & Case Studies

No topic is repeated across editions.
