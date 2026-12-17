const DEFAULT_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

function getApiKey() {
  return (process.env.GEMINI_API_KEY || '').trim();
}

export function isAiConfigured() {
  return getApiKey().length > 10;
}

async function callGeminiJson(prompt, { temperature = 0.3, timeoutMs = 30000 } = {}) {
  const apiKey = getApiKey();
  if (!apiKey) return null;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(DEFAULT_MODEL)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature,
          responseMimeType: 'application/json'
        }
      })
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Gemini API HTTP ${res.status}: ${errText.slice(0, 200)}`);
    }

    const payload = await res.json();
    const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    if (!rawText) throw new Error('Empty Gemini response');
    return JSON.parse(rawText);
  } finally {
    clearTimeout(timer);
  }
}

export async function enrichCategoryWithAi({ categoryId, categoryLabel, maxItems = 5, candidates, profiles = [] }) {
  if (!isAiConfigured() || !Array.isArray(candidates) || candidates.length === 0) {
    return null;
  }

  const topCandidates = candidates.slice(0, 18).map((c, idx) => ({
    index: idx,
    title: c.title,
    source: c.source,
    pubDate: c.pubDate,
    summary: c.summary,
    link: c.link,
    imageUrl: c.imageUrl
  }));

  const maharashtraContext = categoryId === 'maharashtra'
    ? `\nMAHARASHTRA POLITICIAN REFERENCE (inject neutral context if any of these leaders appear, or briefly profile other leaders mentioned):\n${JSON.stringify(profiles)}\n`
    : '';

  const prompt = `You are the editor of "The Daily Intelligence Desk", a neutral, grounded morning briefing for an Indian reader.
Select up to ${maxItems} most significant, diverse, non-duplicate stories from the verified RSS candidates below for the category "${categoryLabel}".
${maharashtraContext}
STRICT GROUNDING RULES:
1. NEVER invent facts, quotes, statistics, or URLs. Use ONLY information supported by the candidate items (or clearly labelled background context).
2. Keep each "summary" conversational, insightful, and 50-90 words.
3. Preserve each selected item's exact "index" so we retain its verified source URL, imageUrl, and pubDate.
4. Maintain strict political neutrality, especially for Maharashtra Politics.
5. Distinguish confirmed facts from background context, analysis, and any unconfirmed/developing details.
6. Cover distinct sub-topics and multiple sources rather than repeating the same story. If fewer than ${maxItems} meaningful stories exist, select fewer rather than padding.

CANDIDATES:
${JSON.stringify(topCandidates, null, 2)}

Return a JSON object with exact shape:
{
  "stories": [
    {
      "index": 0,
      "categoryLabel": "Short label e.g. India • Economy",
      "headline": "Clear, compelling editorial headline",
      "keyPoints": [
        "Sharp 8-14 word highlight of the main action/number",
        "Sharp 8-14 word highlight of why it matters"
      ],
      "summary": "50-90 word conversational summary",
      "whatHappened": "Concise factual statement of what happened",
      "whyItMatters": "Why this matters to India / the reader",
      "backgroundContext": "Helpful background context (include short neutral politician profile if Maharashtra leader is involved)",
      "peopleOrgs": "Comma-separated key people and organizations",
      "eventDate": "Date or date range of the event",
      "epistemic": {
        "confirmed": "What is directly confirmed by the source(s)",
        "background": "Relevant historical or policy context",
        "analysis": "Measured editorial analysis clearly framed as interpretation",
        "unconfirmed": "Optional string only if anything is developing/unverified, otherwise empty string"
      }
    }
  ]
}`;

  const parsed = await callGeminiJson(prompt, { temperature: 0.25 });
  if (!parsed || !Array.isArray(parsed.stories)) return null;

  const enriched = [];
  for (const s of parsed.stories) {
    const src = topCandidates[s.index];
    if (!src) continue;
    enriched.push({
      id: `${categoryId}-${Buffer.from(src.link).toString('base64url').slice(0, 10)}`,
      category: categoryId,
      categoryLabel: String(s.categoryLabel || categoryLabel),
      featured: enriched.length === 0,
      headline: String(s.headline || src.title),
      keyPoints: Array.isArray(s.keyPoints) ? s.keyPoints.slice(0, 3).map(String) : [],
      summary: String(s.summary || src.summary || src.title),
      whatHappened: String(s.whatHappened || src.summary || src.title),
      whyItMatters: String(s.whyItMatters || ''),
      backgroundContext: String(s.backgroundContext || ''),
      peopleOrgs: String(s.peopleOrgs || src.source),
      eventDate: String(s.eventDate || (src.pubDate ? src.pubDate.slice(0, 16) : 'Recent')),
      publishedAt: src.pubDate || 'Verified feed timestamp',
      source: src.source,
      url: src.link,
      image: src.imageUrl || '',
      imageCaption: src.imageUrl ? `Image via ${src.source}` : '',
      epistemic: {
        confirmed: String(s.epistemic?.confirmed || `Reported by ${src.source}.`),
        background: String(s.epistemic?.background || ''),
        analysis: String(s.epistemic?.analysis || ''),
        ...(s.epistemic?.unconfirmed ? { unconfirmed: String(s.epistemic.unconfirmed) } : {})
      }
    });
  }

  return enriched.length > 0 ? enriched : null;
}

export async function generateLearningModuleWithAi({ dayNumber, targetCategory, coveredTopics = [], dateStr }) {
  if (!isAiConfigured()) return null;

  const categoryDesc = targetCategory === 'FINANCE'
    ? 'FINANCE (corporate finance, valuation, banking, market structure, financial crises, M&A, macroeconomics, or famous business case studies)'
    : 'INTERESTING THEORIES AND CASE STUDIES (game theory, behavioural economics, psychology, philosophy, decision frameworks, historical mysteries, or counterintuitive strategic concepts)';

  const coveredTitles = coveredTopics.map((t) => t.title);

  const prompt = `You are creating Day ${dayNumber} of "LEARN SOMETHING NEW TODAY" for The Daily Intelligence Desk (${dateStr}).
Category for today: ${categoryDesc}.

Previously covered topics (DO NOT repeat or closely duplicate any of these):
${JSON.stringify(coveredTitles)}

Requirements:
- Engaging, 5-8 minute depth (not a dictionary definition — make the reader genuinely understand the mechanism).
- Include a clean, valid inline SVG diagram (<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 680 340'>...</svg>) using warm off-white (#FAF8F4), deep navy (#131B26 / #1E4D7B), and warm brass (#A65E18) colours with readable text and zero overlapping boxes.
- Do not fabricate real-world statistics; use well-established historical/conceptual examples accurately.

Return JSON with exact keys:
{
  "slug": "kebab-case-slug",
  "title": "Compelling lesson title",
  "hook": "Interesting opening hook (2-3 sentences)",
  "simpleExplanation": "Clear intuitive explanation",
  "howItWorks": "Step-by-step mechanics",
  "realWorldExample": "Concrete real-world example (India or global)",
  "whyRelevant": "Why this mental model matters today",
  "visualCaption": "One-sentence caption for the diagram",
  "visualSvg": "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 680 340'>...</svg>",
  "takeaways": ["Takeaway 1", "Takeaway 2", "Takeaway 3"],
  "thoughtQuestion": "One sharp question to make the reader think"
}`;

  const parsed = await callGeminiJson(prompt, { temperature: 0.45 });
  if (!parsed || !parsed.title || !parsed.hook || !Array.isArray(parsed.takeaways) || parsed.takeaways.length < 3) {
    return null;
  }

  const safeSvg = typeof parsed.visualSvg === 'string' && parsed.visualSvg.trim().startsWith('<svg')
    ? parsed.visualSvg.replace(/<script[\s\S]*?<\/script>/gi, '')
    : `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 680 260'><rect width='680' height='260' rx='14' fill='#FAF8F4'/><text x='340' y='125' text-anchor='middle' font-family='Georgia, serif' font-size='20' font-weight='700' fill='#131B26'>${String(parsed.title).replace(/[<>&]/g, '')}</text></svg>`;

  return {
    dayNumber,
    category: targetCategory,
    categoryLabel: `DAY ${dayNumber} • ${targetCategory === 'FINANCE' ? 'FINANCE' : 'THEORIES & CASE STUDIES'} • 6 MIN READ`,
    slug: String(parsed.slug || `day-${dayNumber}-lesson`).toLowerCase().replace(/[^a-z0-9-]/g, '-'),
    title: String(parsed.title),
    hook: String(parsed.hook),
    simpleExplanation: String(parsed.simpleExplanation || ''),
    howItWorks: String(parsed.howItWorks || ''),
    realWorldExample: String(parsed.realWorldExample || ''),
    whyRelevant: String(parsed.whyRelevant || ''),
    visualCaption: String(parsed.visualCaption || 'Visual concept summary'),
    visualSvg: safeSvg,
    takeaways: parsed.takeaways.slice(0, 3).map(String),
    thoughtQuestion: String(parsed.thoughtQuestion || ''),
    date: dateStr
  };
}
