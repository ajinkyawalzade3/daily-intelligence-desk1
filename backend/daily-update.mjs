import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATEGORIES, DATA_DIR, EDITIONS_DIR } from './config.mjs';
import { enrichCategoryWithAi, isAiConfigured } from './ai-enricher.mjs';
import { fetchAllCategories } from './fetch-news.mjs';
import { getNextLearningTopic, recordLearningTopic } from './learning-curriculum.mjs';
import { buildEditionOutputs } from './render-edition.mjs';

function formatDisplayDate(dateStr) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

function formatDayOfWeek(dateStr) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  return d.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
}

function getTodayIST() {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

function toBriefStory(item, categoryId, categoryLabel, isFeatured) {
  const summary = item.summary && item.summary.length > 40
    ? item.summary.slice(0, 260)
    : `${item.title}. Reported by ${item.source}. Open the verified source link for complete reporting.`;

  return {
    id: `${categoryId}-${Buffer.from(item.link).toString('base64url').slice(0, 10)}`,
    category: categoryId,
    categoryLabel,
    featured: isFeatured,
    headline: item.title,
    summary,
    whatHappened: summary,
    whyItMatters: `Selected from ${item.source} for today's ${categoryLabel} briefing. Check original reporting for full policy or market implications.`,
    backgroundContext: 'Automated RSS curation without an external LLM API key configured; structured directly from verified publisher feed metadata.',
    peopleOrgs: item.source,
    eventDate: item.pubDate ? item.pubDate.slice(0, 16) : 'Recent',
    publishedAt: item.pubDate || 'Verified feed timestamp',
    source: item.source,
    url: item.link,
    image: item.imageUrl || '',
    imageCaption: item.imageUrl ? `Image via ${item.source}` : '',
    epistemic: {
      confirmed: `Headline, publication timestamp, and summary sourced directly from ${item.source} RSS feed.`,
      analysis: 'Full multi-source editorial synthesis enriches this card when server-side GEMINI_API_KEY is enabled.'
    }
  };
}

export async function runDailyUpdate({ dateStr = getTodayIST(), force = false } = {}) {
  const editionJsonPath = path.join(DATA_DIR, 'editions', `${dateStr}.json`);
  const editionHtmlPath = path.join(EDITIONS_DIR, `${dateStr}.html`);
  const editionsMetaPath = path.join(DATA_DIR, 'editions.json');
  const editionsMeta = JSON.parse(await fs.readFile(editionsMetaPath, 'utf8'));

  // Never overwrite historical editions unless explicitly requested
  if (!force) {
    try {
      await fs.access(editionHtmlPath);
      console.log(`Edition ${dateStr} already exists and will not be overwritten.`);
      return { skipped: true, dateStr };
    } catch {
      // proceed
    }
  }

  const fetched = await fetchAllCategories();
  const totalStoriesFetched = Object.values(fetched.categories).reduce((acc, arr) => acc + arr.length, 0);

  if (totalStoriesFetched === 0) {
    editionsMeta.updateStatus = 'unavailable';
    editionsMeta.statusMessage = 'All configured RSS sources were unreachable during automated fetch.';
    await fs.writeFile(editionsMetaPath, JSON.stringify(editionsMeta, null, 2), 'utf8');
    console.warn('No stories fetched; preserved previous edition and marked latest update unavailable.');
    return { ok: false, preservedPrevious: true, dateStr };
  }

  const profilesData = JSON.parse(
    await fs.readFile(path.join(DATA_DIR, 'maharashtra-profiles.json'), 'utf8')
  );
  const aiEnabled = isAiConfigured();

  const sections = [];
  for (const cat of CATEGORIES) {
    const rawCandidates = fetched.categories[cat.id] || [];
    let stories = null;

    if (aiEnabled && rawCandidates.length > 0) {
      try {
        stories = await enrichCategoryWithAi({
          categoryId: cat.id,
          categoryLabel: cat.label,
          candidates: rawCandidates,
          profiles: profilesData.profiles || []
        });
      } catch (err) {
        console.warn(`AI enrichment failed for ${cat.id}, falling back to RSS:`, err.message);
      }
    }

    if (!stories) {
      const items = rawCandidates.slice(0, cat.maxItems);
      stories = items.map((it, idx) => toBriefStory(it, cat.id, cat.label, idx === 0));
    }

    sections.push({
      id: cat.id,
      title: cat.label,
      kicker: cat.label,
      stories
    });
  }

  const learningTopic = await getNextLearningTopic(dateStr);
  const storyCount = sections.reduce((sum, s) => sum + s.stories.length, 0);
  const leadHeadline = sections[0]?.stories[0]?.headline || `Daily Briefing — ${formatDisplayDate(dateStr)}`;

  const edition = {
    date: dateStr,
    displayDate: formatDisplayDate(dateStr),
    dayOfWeek: formatDayOfWeek(dateStr),
    editionNumber: (editionsMeta.editions?.length || 0) + 1,
    readingMinutes: '10–15 min',
    introHeadline: leadHeadline,
    introMessage: `Automated morning intelligence briefing for ${formatDisplayDate(dateStr)} compiled from verified RSS feeds.`,
    highlights: sections
      .filter((s) => s.stories.length > 0)
      .slice(0, 4)
      .map((s) => ({ tag: s.title, text: s.stories[0].headline })),
    sections,
    learningModule: learningTopic
  };

  await fs.mkdir(path.dirname(editionJsonPath), { recursive: true });
  await fs.writeFile(editionJsonPath, JSON.stringify(edition, null, 2), 'utf8');
  await recordLearningTopic(learningTopic);

  editionsMeta.lastSuccessfulUpdate = new Date().toISOString();
  editionsMeta.updateStatus = 'ok';
  editionsMeta.statusMessage = `Published ${storyCount} verified items and Day ${learningTopic.dayNumber} lesson.`;
  editionsMeta.latestDate = dateStr;
  editionsMeta.editions = [
    {
      date: dateStr,
      displayDate: edition.displayDate,
      dayOfWeek: edition.dayOfWeek,
      file: `editions/${dateStr}.html`,
      headline: leadHeadline,
      learningCategory: learningTopic.category,
      learningTopic: learningTopic.title,
      storyCount
    },
    ...(editionsMeta.editions || []).filter((e) => e.date !== dateStr)
  ];

  await fs.writeFile(editionsMetaPath, JSON.stringify(editionsMeta, null, 2), 'utf8');
  const rendered = await buildEditionOutputs(dateStr);

  return { ok: true, dateStr, storyCount, rendered };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const dateArg = args.find((a) => /^\d{4}-\d{2}-\d{2}$/.test(a));
  runDailyUpdate({ dateStr: dateArg || getTodayIST(), force })
    .then((res) => console.log(JSON.stringify(res, null, 2)))
    .catch((err) => {
      console.error('Daily update error:', err);
      process.exitCode = 1;
    });
}
