import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CACHE_DIR, CACHE_TTL_MS, FETCH_TIMEOUT_MS, RSS_FEEDS } from './config.mjs';

function decodeXmlEntities(str = '') {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block, tagName) {
  const re = new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = block.match(re);
  return match ? decodeXmlEntities(match[1]) : '';
}

function extractAttr(block, tagPattern, attrName) {
  const re = new RegExp(`<${tagPattern}[^>]*\\s${attrName}=["']([^"']+)["'][^>]*>`, 'i');
  const match = block.match(re);
  return match ? match[1].trim() : '';
}

export function parseRssItems(xml, sourceName) {
  const items = [];
  const itemMatches = xml.match(/<(item|entry)\b[\s\S]*?<\/\1>/gi) || [];

  for (const raw of itemMatches) {
    const title = extractTag(raw, 'title');
    let link = extractTag(raw, 'link');
    if (!link) {
      link = extractAttr(raw, 'link', 'href');
    }
    const pubDate = extractTag(raw, 'pubDate') || extractTag(raw, 'updated') || extractTag(raw, 'published');
    const description =
      extractTag(raw, 'description') ||
      extractTag(raw, 'summary') ||
      extractTag(raw, 'content');

    const imageUrl =
      extractAttr(raw, 'media:content', 'url') ||
      extractAttr(raw, 'media:thumbnail', 'url') ||
      extractAttr(raw, 'enclosure', 'url') ||
      '';

    if (title && link && /^https?:\/\//i.test(link)) {
      items.push({
        title,
        link,
        pubDate: pubDate || null,
        summary: description.slice(0, 420),
        imageUrl: /^https?:\/\//i.test(imageUrl) ? imageUrl : '',
        source: sourceName
      });
    }
  }
  return items;
}

export function normalizeHeadline(title = '') {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\b(the|a|an|in|on|at|to|for|of|with|by|as|from|over|after|amid|into|says|report|reports|live|updates|update|how|why|what|when|will|new|after|for|and|are|was|were|has|have|had)\b/g, ' ')
    .replace(/\b([a-z]{4,}?)(?:ing|ed|es|ian|s)\b/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function deduplicateItems(items) {
  const seenUrls = new Set();
  const seenDocs = [];
  const unique = [];

  for (const item of items) {
    const cleanUrl = item.link.split('?')[0].replace(/\/+$/, '');
    if (seenUrls.has(cleanUrl)) continue;

    const titleNorm = normalizeHeadline(item.title);
    const titleWords = new Set(titleNorm.split(' ').filter((w) => w.length > 2));
    const combinedNorm = normalizeHeadline(`${item.title} ${(item.summary || '').slice(0, 140)}`);
    const combinedWords = new Set(combinedNorm.split(' ').filter((w) => w.length > 3));

    const isDuplicate = seenDocs.some((prev) => {
      if (titleWords.size > 0 && prev.titleWords.size > 0) {
        let titleOverlap = 0;
        for (const w of titleWords) if (prev.titleWords.has(w)) titleOverlap++;
        if (titleOverlap / Math.min(titleWords.size, prev.titleWords.size) >= 0.5) return true;
      }
      if (combinedWords.size >= 4 && prev.combinedWords.size >= 4) {
        let combinedOverlap = 0;
        for (const w of combinedWords) if (prev.combinedWords.has(w)) combinedOverlap++;
        if (combinedOverlap / Math.min(combinedWords.size, prev.combinedWords.size) >= 0.45) return true;
      }
      return false;
    });

    if (isDuplicate) continue;
    seenUrls.add(cleanUrl);
    seenDocs.push({ titleWords, combinedWords });
    unique.push(item);
  }
  return unique;
}

async function fetchFeedWithCache(feed) {
  await fs.mkdir(CACHE_DIR, { recursive: true });
  const cacheKey = feed.url.replace(/[^a-z0-9]/gi, '_').slice(0, 80) + '.json';
  const cachePath = path.join(CACHE_DIR, cacheKey);

  try {
    const stat = await fs.stat(cachePath);
    if (Date.now() - stat.mtimeMs < CACHE_TTL_MS) {
      const cached = JSON.parse(await fs.readFile(cachePath, 'utf8'));
      return { items: cached.items, fromCache: true, ok: true, source: feed.name };
    }
  } catch {
    // cache miss
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(feed.url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'TheDailyIntelligenceDesk/1.0 (+personal-briefing-reader)',
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml'
      }
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const xml = await res.text();
    const items = parseRssItems(xml, feed.name);
    await fs.writeFile(cachePath, JSON.stringify({ fetchedAt: new Date().toISOString(), items }, null, 2));
    return { items, fromCache: false, ok: true, source: feed.name };
  } catch (err) {
    return { items: [], fromCache: false, ok: false, source: feed.name, error: err.message };
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchAllCategories() {
  const results = {};
  const feedHealth = [];

  for (const [category, feeds] of Object.entries(RSS_FEEDS)) {
    const settled = await Promise.all(feeds.map((f) => fetchFeedWithCache(f)));
    const combined = [];
    for (const s of settled) {
      feedHealth.push({
        category,
        source: s.source,
        ok: s.ok,
        count: s.items.length,
        fromCache: s.fromCache,
        error: s.error || null
      });
      if (s.ok) combined.push(...s.items);
    }
    results[category] = deduplicateItems(combined);
  }

  return {
    fetchedAt: new Date().toISOString(),
    categories: results,
    feedHealth
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  fetchAllCategories()
    .then((out) => {
      const summary = Object.fromEntries(
        Object.entries(out.categories).map(([k, v]) => [k, v.length])
      );
      console.log(JSON.stringify({ fetchedAt: out.fetchedAt, counts: summary, feedHealth: out.feedHealth }, null, 2));
    })
    .catch((err) => {
      console.error('Fetch failed:', err);
      process.exitCode = 1;
    });
}
