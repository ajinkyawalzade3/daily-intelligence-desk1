import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATEGORIES, DATA_DIR, EDITIONS_DIR, RSS_FEEDS } from './config.mjs';
import { enrichCategoryWithAi, isAiConfigured } from './ai-enricher.mjs';
import { fetchAllCategories, normalizeHeadline } from './fetch-news.mjs';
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

const CATEGORY_SCORING_RULES = {
  india: {
    boost: /\b(rbi|supreme court|high court|parliament|cabinet|bill|economy|gdp|inflation|repo|policy|budget|ministry|tax|trade|cyber|election|isro|centre|rupee|bank|export)\b/i,
    penalize: /\b(tiger|leopard|dog|snake|horoscope|crossword|bridge|stabbed|suicide|accident|missing|booked for|effigy)\b/i
  },
  world: {
    boost: /\b(summit|treaty|trade|sanctions|election|parliament|prime minister|president|ceasefire|tariff|nuclear|missile|g20|nato|un|fed|central bank|oil|china|russia|ukraine|israel|iran|india)\b/i,
    penalize: /\b(hoax|celebrity|horoscope|lottery|pet|viral video)\b/i
  },
  maharashtra: {
    boost: /\b(fadnavis|shinde|pawar|bawankule|thackeray|assembly|council|nagpur|winter session|cabinet|bmc|mantralaya|mahayuti|mva|congress|bjp|shiv sena|ncp|drought|tanker|metro|budget|bill|municipal|farm|loan|policy|minister)\b/i,
    penalize: /\b(open fire|killed|murder|stabbed|arrested|rape|suicide|theft|robbery|intruder|showered|body found|rat in|meteor)\b/i
  },
  sports: {
    boost: /\b(cricket|india|bcci|ipl|test|odi|t20|bbl|football|champions league|premier league|arsenal|liverpool|real madrid|city|tennis|badminton|chess|gukesh|olympic|wfi|wrestling|athletics)\b/i,
    penalize: /\b(racing|horse|turf|darts|snooker)\b/i
  },
  entertainment: {
    boost: /\b(box office|film|cinema|movie|marathi|bollywood|ott|netflix|prime video|iffk|cbfc|censor|release|trailer|director|national award|oscar)\b/i,
    penalize: /\b(crossword|goren|bridge|bigg boss|dating|rumour|airport look|wedding|outfit|divorce)\b/i
  },
  other: {
    boost: /\b(ai|artificial intelligence|cyber|data|semiconductor|chip|quantum|telecom|upi|fintech|infrastructure|space|energy|startup|cloud|regulation|privacy|hack|encryption)\b/i,
    penalize: /\b(horoscope|deals|discount|sale price)\b/i
  }
};

export function rankCandidatesForCategory(items, categoryId) {
  const rules = CATEGORY_SCORING_RULES[categoryId] || { boost: /$^/, penalize: /$^/ };
  const now = Date.now();
  const tier1Sources = new Set((RSS_FEEDS[categoryId] || []).filter((f) => f.tier === 1).map((f) => f.name));

  return items
    .map((item) => {
      const text = `${item.title} ${item.summary || ''}`;
      let score = 0;
      const boostMatches = text.match(new RegExp(rules.boost.source, 'gi')) || [];
      const penalizeMatches = text.match(new RegExp(rules.penalize.source, 'gi')) || [];
      score += Math.min(boostMatches.length, 4) * 15;
      score -= penalizeMatches.length * 30;

      if (tier1Sources.has(item.source)) score += 10;
      if (item.summary && item.summary.trim().length >= 60) score += 12;
      if (item.imageUrl) score += 8;

      if (item.pubDate) {
        const ageHours = Math.max(0, (now - new Date(item.pubDate).getTime()) / 3600000);
        if (!Number.isNaN(ageHours)) {
          score += Math.max(0, 28 - Math.min(ageHours, 72) * 0.45);
        }
      }
      return { item, score };
    })
    .sort((a, b) => b.score - a.score)
    .map((x) => x.item);
}

export function selectDiverseTopItems(rankedItems, maxItems) {
  const selected = [];
  const sourceCounts = new Map();
  // Pass 1: cap at 2 items per source for multi-outlet breadth
  for (const item of rankedItems) {
    if (selected.length >= maxItems) break;
    const count = sourceCounts.get(item.source) || 0;
    if (count < 2) {
      selected.push(item);
      sourceCounts.set(item.source, count + 1);
    }
  }
  // Pass 2: fill any remaining slots if total sources were narrow
  if (selected.length < maxItems) {
    const usedLinks = new Set(selected.map((s) => s.link));
    for (const item of rankedItems) {
      if (selected.length >= maxItems) break;
      if (!usedLinks.has(item.link)) selected.push(item);
    }
  }
  return selected;
}

async function getRecentPublishedFilters(editionsMeta, currentDateStr) {
  const recentUrls = new Set();
  const recentTitleWords = [];
  const previousEditions = (editionsMeta.editions || [])
    .filter((e) => e.date !== currentDateStr)
    .slice(0, 3);

  for (const ed of previousEditions) {
    try {
      const json = JSON.parse(
        await fs.readFile(path.join(DATA_DIR, 'editions', `${ed.date}.json`), 'utf8')
      );
      for (const sec of json.sections || []) {
        for (const s of sec.stories || []) {
          if (s.url) recentUrls.add(s.url.split('?')[0].replace(/\/+$/, ''));
          const words = new Set(normalizeHeadline(s.headline).split(' ').filter((w) => w.length > 2));
          if (words.size > 0) recentTitleWords.push(words);
        }
      }
    } catch {
      // ignore missing historical JSON
    }
  }
  return { recentUrls, recentTitleWords };
}

function filterFreshItems(items, { recentUrls, recentTitleWords }) {
  return items.filter((item) => {
    const cleanUrl = (item.link || '').split('?')[0].replace(/\/+$/, '');
    if (recentUrls.has(cleanUrl)) return false;
    const words = new Set(normalizeHeadline(item.title).split(' ').filter((w) => w.length > 2));
    if (words.size === 0) return true;
    return !recentTitleWords.some((prev) => {
      let overlap = 0;
      for (const w of words) if (prev.has(w)) overlap++;
      return overlap / Math.min(words.size, prev.size) >= 0.55;
    });
  });
}

function findMatchedMaharashtraProfiles(text, profiles) {
  const lower = text.toLowerCase();
  return profiles.filter((p) => {
    const parts = p.name.toLowerCase().split(' ');
    const lastName = parts[parts.length - 1];
    return lower.includes(p.name.toLowerCase()) || (lastName.length >= 5 && lower.includes(lastName));
  });
}

function toBriefStory(item, categoryId, categoryLabel, isFeatured, profiles = []) {
  const summary = item.summary && item.summary.length > 40
    ? item.summary.slice(0, 260)
    : `${item.title}. Reported by ${item.source}. Open the verified source link for complete reporting.`;

  const matchedProfiles = categoryId === 'maharashtra'
    ? findMatchedMaharashtraProfiles(`${item.title} ${summary}`, profiles)
    : [];

  const profileNote = matchedProfiles.length > 0
    ? matchedProfiles.map((p) => `${p.name} (${p.currentPosition}, ${p.party}): ${p.currentRelevance}`).join(' ')
    : 'Structured directly from verified publisher RSS metadata; open the source link for full background reporting.';

  const peopleList = matchedProfiles.length > 0
    ? matchedProfiles.map((p) => `${p.name} (${p.currentPosition})`).join(', ')
    : item.source;

  const keyPoints = [];
  const firstSentence = summary.split(/(?<=[.!?])\s+/)[0];
  if (firstSentence) keyPoints.push(firstSentence.slice(0, 140));
  if (matchedProfiles.length > 0) {
    keyPoints.push(`Key figure: ${matchedProfiles[0].name} (${matchedProfiles[0].currentPosition})`);
  } else {
    keyPoints.push(`Reported by ${item.source} (${item.pubDate ? item.pubDate.slice(0, 16) : 'Latest'})`);
  }

  return {
    id: `${categoryId}-${Buffer.from(item.link).toString('base64url').slice(0, 10)}`,
    category: categoryId,
    categoryLabel,
    featured: isFeatured,
    headline: item.title,
    keyPoints,
    summary,
    whatHappened: summary,
    whyItMatters: `Selected from ${item.source} for today's ${categoryLabel} briefing. Check original reporting for full policy or market implications.`,
    backgroundContext: profileNote,
    peopleOrgs: peopleList,
    eventDate: item.pubDate ? item.pubDate.slice(0, 16) : 'Recent',
    publishedAt: item.pubDate || 'Verified feed timestamp',
    source: item.source,
    url: item.link,
    image: item.imageUrl || '',
    imageCaption: item.imageUrl ? `Image via ${item.source}` : '',
    epistemic: {
      confirmed: `Headline, publication timestamp, and summary sourced directly from ${item.source} RSS feed.`,
      analysis: 'Structured from verified RSS metadata; consult the original publisher link for full multi-source analysis.'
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
  const recentFilters = await getRecentPublishedFilters(editionsMeta, dateStr);
  const aiEnabled = isAiConfigured();

  const sections = [];
  for (const cat of CATEGORIES) {
    const freshPool = filterFreshItems(fetched.categories[cat.id] || [], recentFilters);
    const pool = freshPool.length >= cat.maxItems ? freshPool : (fetched.categories[cat.id] || []);
    const rawCandidates = rankCandidatesForCategory(pool, cat.id);
    let stories = null;

    if (aiEnabled && rawCandidates.length > 0) {
      try {
        stories = await enrichCategoryWithAi({
          categoryId: cat.id,
          categoryLabel: cat.label,
          maxItems: cat.maxItems,
          candidates: rawCandidates,
          profiles: profilesData.profiles || []
        });
      } catch (err) {
        console.warn(`AI enrichment failed for ${cat.id}, falling back to RSS:`, err.message);
      }
    }

    if (!stories) {
      const items = selectDiverseTopItems(rawCandidates, cat.maxItems);
      stories = items.map((it, idx) => toBriefStory(it, cat.id, cat.label, idx === 0, profilesData.profiles || []));
    }

    sections.push({
      id: cat.id,
      title: cat.label,
      kicker: cat.label,
      stories
    });
  }

  let existingLearningModule = null;
  if (force) {
    try {
      const prev = JSON.parse(await fs.readFile(editionJsonPath, 'utf8'));
      existingLearningModule = prev.learningModule || null;
    } catch {
      // ignore
    }
  }

  const learningTopic = existingLearningModule || await getNextLearningTopic(dateStr);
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
