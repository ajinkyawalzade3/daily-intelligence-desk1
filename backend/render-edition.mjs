import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DATA_DIR, EDITIONS_DIR, ROOT_DIR } from './config.mjs';

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderStoryCard(story) {
  const catClass = `cat-${story.category || 'india'}`;
  const featuredClass = story.featured ? 'featured' : '';
  const ep = story.epistemic || {};

  const imageHtml = story.image
    ? `<img src="${escapeHtml(story.image)}" alt="${escapeHtml(story.headline)}" loading="lazy" data-category="${escapeHtml(story.category)}" />`
    : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" role="img" aria-label="${escapeHtml(story.categoryLabel)}">
        <rect width="800" height="500" fill="#F3EFE6"/>
        <text x="400" y="240" text-anchor="middle" font-family="Georgia, serif" font-size="30" font-weight="700" fill="#1E4D7B">${escapeHtml(story.categoryLabel)}</text>
        <text x="400" y="280" text-anchor="middle" font-family="monospace" font-size="16" fill="#64707D">SOURCE VERIFIED BRIEFING</text>
      </svg>`;

  return `
    <article class="story-card ${featuredClass}" id="${escapeHtml(story.id)}">
      <div class="story-media">
        ${imageHtml}
        ${story.imageCaption ? `<div class="media-caption">${escapeHtml(story.imageCaption)}</div>` : ''}
      </div>
      <div class="story-body">
        <div class="story-top-meta">
          <span class="cat-badge ${catClass}">${escapeHtml(story.categoryLabel)}</span>
          <span class="story-date">Published: ${escapeHtml(story.publishedAt)}</span>
        </div>
        <h3 class="story-headline">${escapeHtml(story.headline)}</h3>
        <p class="story-summary">${escapeHtml(story.summary)}</p>

        <details class="story-dossier-inline">
          <summary>Context, People &amp; Verification Breakdown ▾</summary>
          <div class="dossier-blocks">
            <div class="dossier-block">
              <span class="dossier-label">What Actually Happened (Event Date: ${escapeHtml(story.eventDate)})</span>
              ${escapeHtml(story.whatHappened)}
            </div>
            <div class="dossier-block">
              <span class="dossier-label">Why It Matters</span>
              ${escapeHtml(story.whyItMatters)}
            </div>
            <div class="dossier-block context">
              <span class="dossier-label">Background &amp; Key People / Organizations</span>
              <strong>Involved:</strong> ${escapeHtml(story.peopleOrgs)}<br/>
              ${escapeHtml(story.backgroundContext)}
            </div>
            ${ep.confirmed ? `<div class="dossier-block fact"><span class="dossier-label">Confirmed Fact</span>${escapeHtml(ep.confirmed)}</div>` : ''}
            ${ep.background ? `<div class="dossier-block context"><span class="dossier-label">Background Context</span>${escapeHtml(ep.background)}</div>` : ''}
            ${ep.analysis ? `<div class="dossier-block analysis"><span class="dossier-label">Editorial Analysis</span>${escapeHtml(ep.analysis)}</div>` : ''}
            ${ep.unconfirmed ? `<div class="dossier-block unconfirmed"><span class="dossier-label">Developing / Pending Verification</span>${escapeHtml(ep.unconfirmed)}</div>` : ''}
          </div>
        </details>

        <div class="story-footer">
          <span class="source-attr">${escapeHtml(story.source)}</span>
          <div class="story-actions">
            <button type="button" class="btn-brief">Read Full Brief</button>
            <a class="source-link" href="${escapeHtml(story.url)}" target="_blank" rel="noopener noreferrer">Source ↗</a>
          </div>
        </div>
      </div>
    </article>
  `;
}

function renderMaharashtraProfiles(profiles) {
  return `
    <div class="profiles-panel" id="maharashtra-profiles">
      <div class="profiles-panel-head">
        <h3>Who's Who in Maharashtra Politics — Neutral Context Dossier</h3>
        <span class="section-kicker">Verified Leadership Roles • Updated Dec 2026</span>
      </div>
      <div class="profiles-grid">
        ${profiles
          .map(
            (p) => `
          <div class="profile-card">
            <h4 class="profile-name">${escapeHtml(p.name)}</h4>
            <span class="profile-role">${escapeHtml(p.currentPosition)} • ${escapeHtml(p.party)}</span>
            <p><strong>Background:</strong> ${escapeHtml(p.background)}</p>
            <p style="margin-top:6px;"><strong>Current Relevance:</strong> ${escapeHtml(p.currentRelevance)}</p>
          </div>
        `
          )
          .join('')}
      </div>
    </div>
  `;
}

export function renderEditionHtml(edition, { profiles, editionsMeta, basePrefix = './' }) {
  const isArchivePage = basePrefix !== './';
  const lm = edition.learningModule;

  const sectionsHtml = edition.sections
    .map((sec) => {
      const isMh = sec.id === 'maharashtra';
      const stories = sec.stories || [];
      return `
        <section class="desk-section ${isMh ? 'maharashtra-desk' : ''}" id="${escapeHtml(sec.id)}">
          <div class="container">
            <div class="section-header">
              <h2 class="section-title">${escapeHtml(sec.title)}</h2>
              <span class="section-kicker">${escapeHtml(sec.kicker)}</span>
            </div>
            ${
              stories.length === 0
                ? `<p style="color:var(--ink-muted);">No verified major developments recorded in this category for ${escapeHtml(edition.displayDate)}.</p>`
                : `<div class="story-grid">${stories.map(renderStoryCard).join('')}</div>`
            }
            ${isMh ? renderMaharashtraProfiles(profiles) : ''}
          </div>
        </section>
      `;
    })
    .join('\n');

  const archiveCardsHtml = (editionsMeta.editions || [])
    .slice(0, 8)
    .map((ed) => {
      const isCurrent = ed.date === edition.date;
      return `
        <a class="edition-pill-card ${isCurrent ? 'current' : ''}" href="${basePrefix}${escapeHtml(ed.file)}">
          <span class="edition-tag">${ed.learningCategory === 'FINANCE' ? 'Day Finance' : 'Day Theory'} • ${ed.storyCount || 18} Stories</span>
          <span class="edition-date-label">${escapeHtml(ed.displayDate)}</span>
          <span class="edition-sub">${escapeHtml(ed.headline)}</span>
        </a>
      `;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>The Daily Intelligence Desk — ${escapeHtml(edition.displayDate)}</title>
  <meta name="description" content="Daily personal intelligence briefing for ${escapeHtml(edition.displayDate)}: India, World, Maharashtra Politics, Sports, Cinema, and Daily Learning." />
  <meta name="theme-color" content="#131B26" />
  <link rel="manifest" href="${basePrefix}manifest.json" />
  <link rel="icon" type="image/svg+xml" href="${basePrefix}assets/icons/icon-192.svg" />
  <link rel="apple-touch-icon" href="${basePrefix}assets/icons/icon-192.svg" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700&family=Newsreader:ital,opsz,wght@0,6..72,500;0,6..72,700;1,6..72,500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="${basePrefix}css/styles.css" />
</head>
<body>
  <div class="utility-bar">
    <div class="container utility-inner">
      <div class="utility-status">
        <span class="status-dot" id="status-dot"></span>
        <span>Last Updated: <strong id="last-updated-text">${escapeHtml(editionsMeta.lastSuccessfulUpdate || edition.date)}</strong></span>
        <span>•</span>
        <span>Edition #${edition.editionNumber}</span>
      </div>
      <div class="utility-actions">
        <button type="button" class="install-btn" id="install-app-btn" hidden>Install App</button>
        <a href="${basePrefix}archive.html">All Editions Archive</a>
        ${isArchivePage ? `<a href="${basePrefix}index.html">Latest Homepage</a>` : ''}
      </div>
    </div>
  </div>

  <header class="masthead">
    <div class="container">
      <div class="masthead-grid">
        <div class="masthead-meta-left">
          ${escapeHtml(edition.dayOfWeek)}, ${escapeHtml(edition.displayDate)}<br/>
          Mumbai • New Delhi • Global Desk
        </div>
        <div>
          <h1 class="masthead-title"><a href="${basePrefix}index.html">The Daily Intelligence Desk</a></h1>
          <p class="masthead-tagline">Curated Context, Grounded Reporting &amp; Daily Intellectual Compounding</p>
        </div>
        <div class="masthead-meta-right">
          Reading Time: ${escapeHtml(edition.readingMinutes)}<br/>
          18 Verified Briefs + 1 Deep Lesson
        </div>
      </div>
    </div>
  </header>

  <nav class="section-nav-wrap" aria-label="Briefing sections">
    <div class="container">
      <div class="section-nav">
        <a class="nav-pill active" href="#highlights">Highlights</a>
        <a class="nav-pill" href="#india">India</a>
        <a class="nav-pill" href="#world">World</a>
        <a class="nav-pill" href="#maharashtra">Maharashtra Politics</a>
        <a class="nav-pill" href="#sports">Sports</a>
        <a class="nav-pill" href="#entertainment">Movies &amp; Entertainment</a>
        <a class="nav-pill" href="#other">Other Developments</a>
        <a class="nav-pill nav-learn" href="#learn-today">Learn Something New</a>
        <a class="nav-pill" href="#previous-editions">Archive</a>
        <a class="nav-pill" href="#suggestion-box">Suggestions</a>
      </div>
    </div>
  </nav>

  <main>
    <div class="container">
      <div class="edition-alert" id="edition-alert" role="status"></div>
    </div>

    <section class="edition-intro" id="highlights">
      <div class="container intro-layout">
        <div>
          <div class="intro-eyebrow">Morning Briefing • ${escapeHtml(edition.displayDate)}</div>
          <h2 class="intro-lead">${escapeHtml(edition.introHeadline)}</h2>
          <p class="intro-note">${escapeHtml(edition.introMessage)}</p>
          <div class="reading-badges">
            <span class="meta-chip">⏱ ${escapeHtml(edition.readingMinutes)} total read</span>
            <span class="meta-chip">✓ Multi-source verified</span>
            <span class="meta-chip">⚖ Epistemic labels: Fact / Context / Analysis</span>
          </div>
        </div>
        <aside class="highlights-box" aria-label="Today's Highlights">
          <h3 class="highlights-title">Today's Briefing Highlights</h3>
          <ul class="highlights-list">
            ${edition.highlights
              .map((h) => `<li><strong>${escapeHtml(h.tag)}:</strong> ${escapeHtml(h.text)}</li>`)
              .join('')}
          </ul>
        </aside>
      </div>
    </section>

    ${sectionsHtml}

    <section class="desk-section learn-section" id="learn-today">
      <div class="container">
        <div class="section-header">
          <h2 class="section-title">Learn Something New Today</h2>
          <span class="section-kicker">Alternating Daily Curriculum: Finance ↔ Theories &amp; Case Studies</span>
        </div>

        <article class="learn-card">
          <div class="learn-meta-bar">
            <span class="learn-badge">${escapeHtml(lm.categoryLabel)}</span>
            <span class="meta-chip">Topic #${lm.dayNumber} • Saved to Learning History</span>
          </div>

          <h3 class="learn-title">${escapeHtml(lm.title)}</h3>
          <div class="learn-hook">${escapeHtml(lm.hook)}</div>

          <div class="learn-columns">
            <div class="learn-prose">
              <h4>Simple Explanation</h4>
              <p>${escapeHtml(lm.simpleExplanation)}</p>

              <h4>How It Works</h4>
              <p>${escapeHtml(lm.howItWorks)}</p>

              <h4>Real-World Example</h4>
              <p>${escapeHtml(lm.realWorldExample)}</p>

              <h4>Why It Is Relevant</h4>
              <p>${escapeHtml(lm.whyRelevant)}</p>
            </div>

            <div class="learn-visual-box">
              ${lm.visualSvg}
              <p class="learn-visual-caption">${escapeHtml(lm.visualCaption)}</p>
            </div>
          </div>

          <div class="takeaways-box">
            <div>
              <h4>Three Key Takeaways</h4>
              <ol>
                ${lm.takeaways.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}
              </ol>
            </div>
            <div class="think-question">
              <span>One Question To Make You Think</span>
              <p>${escapeHtml(lm.thoughtQuestion)}</p>
            </div>
          </div>
        </article>
      </div>
    </section>

    <section class="desk-section" id="previous-editions">
      <div class="container">
        <div class="section-header">
          <h2 class="section-title">Previous Editions</h2>
          <a class="section-kicker" href="${basePrefix}archive.html">Browse Full Date Archive →</a>
        </div>
        <div class="archive-strip" id="archive-strip">
          ${archiveCardsHtml}
        </div>
      </div>
    </section>

    <section class="desk-section suggestion-section" id="suggestion-box">
      <div class="container">
        <div class="section-header">
          <h2 class="section-title">Make This Briefing Better</h2>
          <span class="section-kicker">Persistent Reader Feedback • Reviewed Every Improvement Cycle</span>
        </div>

        <div class="suggestion-layout">
          <div>
            <h3 style="font-family:var(--font-serif);margin-top:0;">Shape Tomorrow's Intelligence Desk</h3>
            <p style="color:var(--ink-secondary);">
              Tell me what you want more of, topics to drop, Maharashtra leaders or local issues that need deeper context, finance or theory topics to learn next, or mobile reading tweaks.
            </p>
            <p style="font-size:0.86rem;color:var(--ink-muted);">
              Every submission is saved persistently to the editorial feedback store (and synced with Google Sheets when configured) for review during improvement cycles—never auto-published or executed as code.
            </p>
          </div>

          <form class="suggestion-form" id="suggestion-form">
            <div class="form-field">
              <label for="suggestion-category">Feedback Category (Optional)</label>
              <select id="suggestion-category" name="category">
                <option value="News categories">News categories</option>
                <option value="Topics I want covered">Topics I want covered</option>
                <option value="Topics I want removed">Topics I want removed</option>
                <option value="Maharashtra Politics depth">Maharashtra Politics depth</option>
                <option value="Learning module">Learning module</option>
                <option value="Website design & reading experience">Website design &amp; reading experience</option>
                <option value="Missing developments">Missing developments</option>
                <option value="General improvements" selected>General improvements</option>
              </select>
            </div>

            <div class="form-field">
              <label for="suggestion-text">Your Suggestion</label>
              <textarea id="suggestion-text" name="message" placeholder="e.g., Add a weekly breakdown of RBI liquidity tools, or cover Pune metro updates..." required></textarea>
            </div>

            <button type="submit" class="btn-submit" id="suggestion-submit">Submit Feedback</button>
            <div class="form-status" id="suggestion-status" role="status" aria-live="polite"></div>
          </form>
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container footer-grid">
      <div>
        <h3 class="footer-title">The Daily Intelligence Desk</h3>
        <p>A personal, grounded daily intelligence briefing designed for clarity, political neutrality, historical preservation, and continuous learning.</p>
      </div>
      <div>
        <h4 style="color:#fff;margin:0 0 8px;">Editions &amp; Navigation</h4>
        <ul class="footer-links">
          <li><a href="${basePrefix}index.html">Latest Daily Briefing</a></li>
          <li><a href="${basePrefix}archive.html">Date-Based Archive</a></li>
          <li><a href="#maharashtra">Maharashtra Politics Dossier</a></li>
          <li><a href="#learn-today">Learn Something New Today</a></li>
        </ul>
      </div>
      <div>
        <h4 style="color:#fff;margin:0 0 8px;">Editorial Standards</h4>
        <ul class="footer-links">
          <li>Multi-source verification</li>
          <li>Direct original publisher links</li>
          <li>Confirmed Fact vs. Analysis labels</li>
          <li>Historical HTML editions preserved</li>
        </ul>
      </div>
    </div>
  </footer>

  <div class="brief-modal" id="brief-modal" aria-hidden="true" role="dialog" aria-modal="true" aria-label="Full Intelligence Brief">
    <div class="brief-dialog">
      <button type="button" class="modal-close" id="modal-close-btn" aria-label="Close brief">✕</button>
      <div class="modal-content-body" id="modal-content-body"></div>
    </div>
  </div>

  <script src="${basePrefix}js/config.js"></script>
  <script src="${basePrefix}js/app.js"></script>
  <script src="${basePrefix}js/suggestions.js"></script>
</body>
</html>
`;
}

export function renderArchiveHtml({ editionsMeta, learningHistory }) {
  const editions = editionsMeta.editions || [];
  const topics = (learningHistory.coveredTopics || []).slice().reverse();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Archive — The Daily Intelligence Desk</title>
  <meta name="description" content="Complete date-based archive of The Daily Intelligence Desk editions and daily learning history." />
  <meta name="theme-color" content="#131B26" />
  <link rel="manifest" href="./manifest.json" />
  <link rel="icon" type="image/svg+xml" href="./assets/icons/icon-192.svg" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700&family=Newsreader:ital,opsz,wght@0,6..72,500;0,6..72,700;1,6..72,500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="./css/styles.css" />
</head>
<body>
  <div class="utility-bar">
    <div class="container utility-inner">
      <div class="utility-status">
        <span class="status-dot"></span>
        <span>Preserved Editions: <strong>${editions.length}</strong></span>
      </div>
      <div class="utility-actions">
        <a href="./index.html">← Back to Latest Briefing</a>
      </div>
    </div>
  </div>

  <header class="masthead">
    <div class="container">
      <h1 class="masthead-title"><a href="./index.html">The Daily Intelligence Desk</a></h1>
      <p class="masthead-tagline">Permanent Date-Based Edition Archive &amp; Learning Curriculum Ledger</p>
    </div>
  </header>

  <main>
    <section class="desk-section">
      <div class="container">
        <div class="section-header">
          <h2 class="section-title">Daily Editions by Date</h2>
          <span class="section-kicker">Immutable Historical HTML Files</span>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:12px;margin-bottom:22px;">
          <input id="archive-search" type="search" placeholder="Search by date, headline, or learning topic..." style="flex:1;min-width:240px;padding:11px 14px;border:1px solid var(--border-strong);border-radius:var(--radius-sm);font-size:0.95rem;" />
          <select id="archive-filter" style="padding:11px 14px;border:1px solid var(--border-strong);border-radius:var(--radius-sm);font-size:0.95rem;background:#fff;">
            <option value="all">All Learning Categories</option>
            <option value="FINANCE">Day Finance</option>
            <option value="THEORIES_AND_CASE_STUDIES">Day Theories &amp; Case Studies</option>
          </select>
        </div>

        <div class="archive-strip" id="archive-list">
          ${editions
            .map(
              (ed) => `
            <a class="edition-pill-card" href="./${escapeHtml(ed.file)}">
              <span class="edition-tag">${ed.learningCategory === 'FINANCE' ? 'Day Finance' : 'Day Theory & Case Studies'} • ${escapeHtml(ed.dayOfWeek || '')}</span>
              <span class="edition-date-label">${escapeHtml(ed.displayDate)}</span>
              <span class="edition-sub"><strong>Briefing:</strong> ${escapeHtml(ed.headline)}</span>
              <span class="edition-sub" style="color:var(--accent-brass);"><strong>Lesson:</strong> ${escapeHtml(ed.learningTopic)}</span>
            </a>
          `
            )
            .join('')}
        </div>
      </div>
    </section>

    <section class="desk-section learn-section">
      <div class="container">
        <div class="section-header">
          <h2 class="section-title">Learning History</h2>
          <span class="section-kicker">Next Scheduled Topic: ${learningHistory.nextCategory === 'FINANCE' ? 'Day Finance' : 'Day Theories & Case Studies'}</span>
        </div>
        <div class="profiles-grid" id="learning-history-list">
          ${topics
            .map(
              (item) => `
            <div class="profile-card">
              <span class="profile-role">Day ${item.dayNumber} • ${item.category === 'FINANCE' ? 'Finance' : 'Theories & Case Studies'} • ${escapeHtml(item.date)}</span>
              <h4 class="profile-name">${escapeHtml(item.title)}</h4>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container">
      <p style="margin:0;">Every edition is archived as an immutable static HTML file under <code>editions/YYYY-MM-DD.html</code>.</p>
    </div>
  </footer>

  <script src="./js/archive.js"></script>
</body>
</html>
`;
}

export async function buildEditionOutputs(dateStr) {
  const editionJsonPath = path.join(DATA_DIR, 'editions', `${dateStr}.json`);
  const edition = JSON.parse(await fs.readFile(editionJsonPath, 'utf8'));
  const profilesData = JSON.parse(await fs.readFile(path.join(DATA_DIR, 'maharashtra-profiles.json'), 'utf8'));
  const editionsMeta = JSON.parse(await fs.readFile(path.join(DATA_DIR, 'editions.json'), 'utf8'));
  const learningHistory = JSON.parse(await fs.readFile(path.join(DATA_DIR, 'learning-history.json'), 'utf8'));

  await fs.mkdir(EDITIONS_DIR, { recursive: true });

  const editionHtml = renderEditionHtml(edition, {
    profiles: profilesData.profiles,
    editionsMeta,
    basePrefix: '../'
  });
  const editionOutPath = path.join(EDITIONS_DIR, `${dateStr}.html`);
  await fs.writeFile(editionOutPath, editionHtml, 'utf8');

  if (editionsMeta.latestDate === dateStr) {
    const homeHtml = renderEditionHtml(edition, {
      profiles: profilesData.profiles,
      editionsMeta,
      basePrefix: './'
    });
    await fs.writeFile(path.join(ROOT_DIR, 'index.html'), homeHtml, 'utf8');
  }

  const archiveHtml = renderArchiveHtml({ editionsMeta, learningHistory });
  await fs.writeFile(path.join(ROOT_DIR, 'archive.html'), archiveHtml, 'utf8');

  return {
    editionOutPath,
    indexUpdated: editionsMeta.latestDate === dateStr,
    archivePath: path.join(ROOT_DIR, 'archive.html')
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const dateArg = process.argv[2] || '2026-12-10';
  buildEditionOutputs(dateArg)
    .then((res) => console.log('Rendered:', JSON.stringify(res)))
    .catch((err) => {
      console.error(err);
      process.exitCode = 1;
    });
}
