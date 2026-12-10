# Architecture — The Daily Intelligence Desk

## 1. System Overview
The Daily Intelligence Desk is a modular, zero-dependency Node.js + static-first HTML5 Progressive Web App (PWA) designed for a 10–15 minute morning intelligence briefing on desktop and mobile.

```
[RSS / Primary Sources] ──► backend/fetch-news.mjs (dedupe, cache, fallback, health)
                                   │
                                   ▼
[Edition Generator] ─────► backend/generate-edition.mjs
  • Alternating Day 1 (Finance) / Day 2 (Theories & Case Studies) from data/learning-history.json
  • Writes editions/YYYY-MM-DD.html (immutable archive, never overwritten)
  • Syncs index.html (latest edition) & archive.html & data/editions.json
                                   │
                                   ▼
[Server / Hosting] ──────► backend/server.mjs (Node HTTP server) OR Static Host + Serverless API
  • Serves HTML/CSS/JS + PWA manifest + sw.js (offline edition caching)
  • POST /api/suggestions ──► data/suggestions.json + optional Google Sheets webhook / gsheets sync
  • GET  /api/status      ──► last successful update timestamp & feed health
```

## 2. Six Governing Parameters
1. **GOAL**: 10–15 minute editorial morning briefing with deep context, Maharashtra political profiles, and daily alternating learning.
2. **DEFINITION OF DONE**: All 6 categories (India, World, Maharashtra Politics, Sports, Movies & Entertainment, Other Interesting Developments), Learning Module, Date Archive, Working Suggestion Box, Mobile PWA, Verified Sources.
3. **TASK**: Modular static-first HTML editions + automated backend pipeline + persistent suggestion storage.
4. **UNCERTAINTY**: Explicit `CONFIRMED FACT`, `BACKGROUND CONTEXT`, `ANALYSIS`, and `UNCONFIRMED / DEVELOPING` tags; preserves previous edition if automation fails and surfaces an honest unavailability banner.
5. **GROUNDING**: Multi-source verification (The Hindu, Indian Express, PIB, Mint, Economic Times, Reuters/AP/BBC, official sports/cinema announcements); direct clickable URLs; publication date separated from event date.
6. **CONSTRAINTS**: No Fashion/Science sections, no exposed API keys, no fabricated news/images, immutable historical HTML editions, mobile-first responsive layout.

## 3. News Sources & RSS Pipeline Evaluation
Evaluated free, no-key, reliable RSS/Atom feeds with rate-limit-friendly caching (`data/cache/`):
- **India**: The Hindu National (`thehindu.com/news/national/feeder/default.rss`), Indian Express India (`indianexpress.com/section/india/feed/`), PIB Press Releases (`pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3`), LiveMint Economy/Companies.
- **World**: BBC World (`feeds.bbci.co.uk/news/world/rss.xml`), Reuters/AP/Al Jazeera (`aljazeera.com/xml/rss/all.xml`), The Hindu International.
- **Maharashtra Politics**: Indian Express Mumbai/Maharashtra, The Hindu Maharashtra, Lokmat/Maharashtra Times (with strict multi-source verification and neutral politician context registry in `data/maharashtra-profiles.json`).
- **Sports**: ESPNcricinfo / BBC Sport / The Hindu Sport / Indian Express Sports.
- **Movies & Entertainment**: Indian Express Entertainment, The Hindu Entertainment, Cinema Express.
- **Other Interesting Developments**: LiveMint Tech/Industry, Economic Times Tech, PIB Infrastructure/Tech.
- **Optional AI Enrichment**: Uses server-side `GEMINI_API_KEY` or `OPENAI_API_KEY` via environment variables (never in frontend code) when configured; falls back cleanly to structured RSS extraction + editorial template review when absent.

## 4. Suggestion Box Persistence
1. Primary local/server persistence: `POST /api/suggestions` writes validated feedback (sanitized, never auto-executed or auto-published) to `data/suggestions.json`.
2. Google Sheets persistence: Connected via Google Sheets spreadsheet (`"The Daily Intelligence Desk — Suggestions"`) using either:
   - Server-side Google Apps Script Web App URL (`SUGGESTIONS_WEBHOOK_URL` env var), OR
   - `npm run sync:suggestions` / `gsheets` CLI sync for agent review in improvement cycles.

## 5. Deployment & Mobile Access
- **Mobile PWA**: `manifest.json`, SVG/PNG app icons, `sw.js` service worker caching previously read editions for offline reading, responsive editorial grid, touch-friendly controls (`>=44px`), zero horizontal scroll.
- **Public HTTPS Hosting Options**:
  - **Vercel / Cloudflare Pages** (recommended): Static files + serverless `/api/suggestions` function + GitHub Actions daily cron `.github/workflows/daily-briefing.yml` committing new `editions/YYYY-MM-DD.html` and triggering deploy.
  - **Local / Self-hosted Node**: `npm start` runs `backend/server.mjs` behind HTTPS reverse proxy or tunnel (e.g., Cloudflare Tunnel / Tailscale).
