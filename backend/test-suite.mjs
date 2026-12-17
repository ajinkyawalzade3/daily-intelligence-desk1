import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { DATA_DIR, EDITIONS_DIR, ROOT_DIR } from './config.mjs';
import { deduplicateItems, parseRssItems } from './fetch-news.mjs';
import { createAppServer } from './server.mjs';

const results = [];
async function test(name, fn) {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log(`PASS: ${name}`);
  } catch (err) {
    results.push({ name, ok: false, error: err.message });
    console.error(`FAIL: ${name} -> ${err.message}`);
    process.exitCode = 1;
  }
}

await test('Required core files and directories exist', async () => {
  const required = [
    'index.html',
    'archive.html',
    'manifest.json',
    'sw.js',
    'README.md',
    'css/styles.css',
    'js/config.js',
    'js/app.js',
    'js/archive.js',
    'js/suggestions.js',
    'editions/2026-12-10.html',
    'data/editions.json',
    'data/learning-history.json',
    'data/maharashtra-profiles.json',
    'data/whos-who.json'
  ];
  for (const rel of required) {
    await fs.access(path.join(ROOT_DIR, rel));
  }
});

await test('Homepage and sample edition contain all 6 news sections + Learning + Archive + Suggestion Box', async () => {
  const indexHtml = await fs.readFile(path.join(ROOT_DIR, 'index.html'), 'utf8');
  const editionHtml = await fs.readFile(path.join(EDITIONS_DIR, '2026-12-10.html'), 'utf8');

  for (const html of [indexHtml, editionHtml]) {
    for (const id of ['headlines', 'india', 'world', 'maharashtra', 'sports', 'entertainment', 'other', 'learn-today', 'whos-who', 'sources', 'previous-editions', 'suggestion-box']) {
      assert.match(html, new RegExp(`id="${id}"`), `Missing section #${id}`);
    }
    assert.match(html, /class="key-points-box"/, 'Stories must display highlighted key takeaways');
    assert.match(html, /class="headline-link"/, 'Headlines must link directly to source articles');
    assert.doesNotMatch(html, /Read Full Brief/, 'Must not render Read Full Brief button');
    assert.doesNotMatch(html, />Source ↗<\/a>/, 'Must not render Source button under stories');
    assert.doesNotMatch(html, /<mark class="hl">(?:19|20)\d{2}<\/mark>/, 'Must not highlight years/dates');
    assert.doesNotMatch(html, /class="promo-card whoswho-promo"/, 'Headlines tab must not show Who is Who promo');
    assert.match(html, /class="who-avatar"/, 'Who is Who must include leader portraits');
    assert.doesNotMatch(html, /id="fashion"/i, 'Must not include Fashion section');
    assert.doesNotMatch(html, /id="science"/i, 'Must not include Science section');
    assert.doesNotMatch(html, /vertexaisearch\.cloud\.google\.com/, 'Must not expose search redirect links');
    assert.match(html, /Devendra Fadnavis/);
    assert.match(html, /Sunetra Pawar/);
    assert.match(html, /Narendra Modi/);
    assert.match(html, /Mark Carney/);
  }
});

await test('All local asset and edition links in index.html, archive.html, and editions resolve', async () => {
  const checkFileLinks = async (htmlRel, baseDir) => {
    const html = await fs.readFile(path.join(ROOT_DIR, htmlRel), 'utf8');
    const attrs = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
    for (const ref of attrs) {
      if (/^(https?:|mailto:|#)/.test(ref)) continue;
      const target = path.resolve(baseDir, ref.split('#')[0]);
      await fs.access(target);
    }
  };

  const editionsMeta = JSON.parse(await fs.readFile(path.join(DATA_DIR, 'editions.json'), 'utf8'));
  await checkFileLinks('index.html', ROOT_DIR);
  await checkFileLinks('archive.html', ROOT_DIR);
  for (const ed of editionsMeta.editions) {
    await checkFileLinks(ed.file, EDITIONS_DIR);
  }
});

await test('Archive registry and learning history alternation are valid', async () => {
  const editionsMeta = JSON.parse(await fs.readFile(path.join(DATA_DIR, 'editions.json'), 'utf8'));
  const history = JSON.parse(await fs.readFile(path.join(DATA_DIR, 'learning-history.json'), 'utf8'));
  const latestEdition = JSON.parse(
    await fs.readFile(path.join(DATA_DIR, 'editions', `${editionsMeta.latestDate}.json`), 'utf8')
  );

  assert.ok(editionsMeta.editions.length >= 1);
  for (const ed of editionsMeta.editions) {
    await fs.access(path.join(ROOT_DIR, ed.file));
  }

  // Verify strict alternation across all recorded days
  const topics = history.coveredTopics || [];
  assert.ok(topics.length >= 1);
  for (let i = 0; i < topics.length; i++) {
    const expectedCat = i % 2 === 0 ? 'FINANCE' : 'THEORIES_AND_CASE_STUDIES';
    assert.equal(topics[i].category, expectedCat, `Day ${i + 1} category mismatch`);
  }
  const latestTopic = topics[topics.length - 1];
  assert.equal(history.lastCategory, latestTopic.category);
  assert.equal(
    history.nextCategory,
    latestTopic.category === 'FINANCE' ? 'THEORIES_AND_CASE_STUDIES' : 'FINANCE'
  );

  // Verify stories in latest edition have valid URLs and required fields
  let totalStories = 0;
  for (const sec of latestEdition.sections) {
    for (const s of sec.stories) {
      totalStories++;
      assert.match(s.url, /^https?:\/\//, `Story ${s.id} must have HTTP(S) source URL`);
      assert.ok(s.headline && s.summary && s.whatHappened && s.whyItMatters && s.publishedAt && s.source);
    }
  }
  assert.ok(totalStories > 0, 'Latest edition must contain at least one verified story');
});

await test('Daily updater refuses to overwrite existing historical edition by default', async () => {
  const { runDailyUpdate } = await import('./daily-update.mjs');
  const res = await runDailyUpdate({ dateStr: '2026-12-10', force: false });
  assert.equal(res.skipped, true);
});

await test('Learning curriculum selects next alternating topic without repeating', async () => {
  const history = JSON.parse(await fs.readFile(path.join(DATA_DIR, 'learning-history.json'), 'utf8'));
  const { getNextLearningTopic } = await import('./learning-curriculum.mjs');
  const next = await getNextLearningTopic('2099-01-01');
  assert.equal(next.category, history.nextCategory);
  assert.equal(next.dayNumber, (history.coveredTopics || []).length + 1);
  assert.ok(!(history.coveredTopics || []).some((t) => t.slug === next.slug), 'Topic slug must not repeat');
  assert.ok(next.visualSvg.startsWith('<svg'));
  assert.equal(next.takeaways.length, 3);
});

await test('RSS parser and deduplicator remove duplicate stories cleanly', async () => {
  const xml = `
    <rss><channel>
      <item><title>India Economy Grows 7.5% in FY27</title><link>https://example.com/a</link><pubDate>Thu, 10 Dec 2026 10:00:00 GMT</pubDate><description>Test 1</description></item>
      <item><title>India Economy Grows 7.5% in FY27 Update</title><link>https://example.com/b</link><pubDate>Thu, 10 Dec 2026 11:00:00 GMT</pubDate><description>Test 2</description></item>
      <item><title>SIM binding mandatory for WhatsApp messaging apps from Jan 1</title><link>https://example.com/c</link><pubDate>Sat, 12 Dec 2026 22:00:00 GMT</pubDate><description>Government mandates SIM binding for messaging app accounts from January 1.</description></item>
      <item><title>Messaging apps to enforce SIM binding for accounts from January 1</title><link>https://example.com/d</link><pubDate>Sat, 12 Dec 2026 18:00:00 GMT</pubDate><description>New and existing accounts on messaging apps must comply with SIM-binding from January 1.</description></item>
      <item><title>Champions League Real Madrid Beats Arsenal</title><link>https://example.com/e</link><pubDate>Thu, 10 Dec 2026 12:00:00 GMT</pubDate><description>Test 3</description></item>
    </channel></rss>`;
  const parsed = parseRssItems(xml, 'Test Feed');
  assert.equal(parsed.length, 5);
  const deduped = deduplicateItems(parsed);
  assert.equal(deduped.length, 3);
});

await test('Maharashtra ranking prioritizes governance stories over generic crime blotter', async () => {
  const { rankCandidatesForCategory } = await import('./daily-update.mjs');
  const ranked = rankCandidatesForCategory([
    { title: 'Two killed, two injured as man opens fire', summary: 'Police investigate altercation', pubDate: new Date().toUTCString() },
    { title: 'CM Devendra Fadnavis reviews Nagpur Winter Session BMC fund plan', summary: 'Assembly debates cabinet proposals and municipal allocations', pubDate: new Date().toUTCString() }
  ], 'maharashtra');
  assert.match(ranked[0].title, /Fadnavis/);
});

await test('No API keys or secrets exposed in frontend code', async () => {
  const files = ['index.html', 'archive.html', 'js/app.js', 'js/archive.js', 'js/suggestions.js', 'sw.js'];
  for (const f of files) {
    const text = await fs.readFile(path.join(ROOT_DIR, f), 'utf8');
    assert.doesNotMatch(text, /AIza[0-9A-Za-z\-_]{20,}/);
    assert.doesNotMatch(text, /sk-[0-9A-Za-z]{20,}/);
    assert.doesNotMatch(text, /GEMINI_API_KEY/);
  }
});

await test('HTTP Server routes, privacy boundaries, and Suggestion Box persistence work end-to-end', async () => {
  const suggestionsFile = path.join(DATA_DIR, 'suggestions.json');
  const backup = await fs.readFile(suggestionsFile, 'utf8');
  const server = createAppServer();

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    const homeRes = await fetch(`${base}/`);
    assert.equal(homeRes.status, 200);
    const homeHtml = await homeRes.text();
    assert.match(homeHtml, /The Daily Intelligence Desk/);

    const edRes = await fetch(`${base}/editions/2026-12-10.html`);
    assert.equal(edRes.status, 200);

    const statusRes = await fetch(`${base}/api/status`);
    assert.equal(statusRes.status, 200);
    const statusJson = await statusRes.json();
    assert.equal(statusJson.updateStatus, 'ok');

    // Private files must not be exposed via HTTP
    const priv1 = await fetch(`${base}/backend/server.mjs`);
    assert.equal(priv1.status, 404);
    const priv2 = await fetch(`${base}/data/suggestions.json`);
    assert.equal(priv2.status, 404);

    // Invalid suggestion rejected
    const badRes = await fetch(`${base}/api/suggestions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category: 'General', message: 'hi' })
    });
    assert.equal(badRes.status, 400);

    // Valid suggestion saved persistently
    const postRes = await fetch(`${base}/api/suggestions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: 'Maharashtra Politics depth',
        message: 'Automated verification test: include municipal budget breakdowns.'
      })
    });
    assert.equal(postRes.status, 201);
    const postJson = await postRes.json();
    assert.equal(postJson.ok, true);

    const stored = JSON.parse(await fs.readFile(suggestionsFile, 'utf8'));
    assert.ok(stored.some((s) => s.id === postJson.id && s.message.includes('municipal budget breakdowns')));
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await fs.writeFile(suggestionsFile, backup, 'utf8');
  }
});

const failed = results.filter((r) => !r.ok);
console.log(`\nSummary: ${results.length - failed.length}/${results.length} tests passed.`);
