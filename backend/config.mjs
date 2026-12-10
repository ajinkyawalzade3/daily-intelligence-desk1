import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const ROOT_DIR = path.resolve(__dirname, '..');
export const DATA_DIR = path.join(ROOT_DIR, 'data');
export const CACHE_DIR = path.join(DATA_DIR, 'cache');
export const EDITIONS_DIR = path.join(ROOT_DIR, 'editions');

export const CATEGORIES = [
  { id: 'india', label: 'India', maxItems: 3 },
  { id: 'world', label: 'World', maxItems: 3 },
  { id: 'maharashtra', label: 'Maharashtra Politics', maxItems: 3 },
  { id: 'sports', label: 'Sports', maxItems: 3 },
  { id: 'entertainment', label: 'Movies & Entertainment', maxItems: 3 },
  { id: 'other', label: 'Other Interesting Developments', maxItems: 3 }
];

// Curated, free, credible RSS/Atom sources (never expose API keys in frontend; none needed for RSS)
export const RSS_FEEDS = {
  india: [
    { name: 'The Hindu (National)', url: 'https://www.thehindu.com/news/national/feeder/default.rss', tier: 1 },
    { name: 'Indian Express (India)', url: 'https://indianexpress.com/section/india/feed/', tier: 1 },
    { name: 'PIB Press Releases', url: 'https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3', tier: 1 },
    { name: 'LiveMint (Economy)', url: 'https://www.livemint.com/rss/economy', tier: 2 }
  ],
  world: [
    { name: 'BBC News (World)', url: 'https://feeds.bbci.co.uk/news/world/rss.xml', tier: 1 },
    { name: 'Al Jazeera (All News)', url: 'https://www.aljazeera.com/xml/rss/all.xml', tier: 1 },
    { name: 'The Hindu (International)', url: 'https://www.thehindu.com/news/international/feeder/default.rss', tier: 1 }
  ],
  maharashtra: [
    { name: 'Indian Express (Mumbai)', url: 'https://indianexpress.com/section/cities/mumbai/feed/', tier: 1 },
    { name: 'Indian Express (Pune)', url: 'https://indianexpress.com/section/cities/pune/feed/', tier: 1 },
    { name: 'The Hindu (Mumbai)', url: 'https://www.thehindu.com/news/cities/mumbai/feeder/default.rss', tier: 1 }
  ],
  sports: [
    { name: 'BBC Sport', url: 'https://feeds.bbci.co.uk/sport/rss.xml', tier: 1 },
    { name: 'The Hindu (Sport)', url: 'https://www.thehindu.com/sport/feeder/default.rss', tier: 1 },
    { name: 'Indian Express (Sports)', url: 'https://indianexpress.com/section/sports/feed/', tier: 1 }
  ],
  entertainment: [
    { name: 'The Hindu (Entertainment)', url: 'https://www.thehindu.com/entertainment/feeder/default.rss', tier: 1 },
    { name: 'Indian Express (Entertainment)', url: 'https://indianexpress.com/section/entertainment/feed/', tier: 1 }
  ],
  other: [
    { name: 'LiveMint (Technology)', url: 'https://www.livemint.com/rss/technology', tier: 1 },
    { name: 'LiveMint (Companies)', url: 'https://www.livemint.com/rss/companies', tier: 1 },
    { name: 'BBC News (Technology)', url: 'https://feeds.bbci.co.uk/news/technology/rss.xml', tier: 2 }
  ]
};

export const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour cache to respect source rate limits
export const FETCH_TIMEOUT_MS = 12000;
