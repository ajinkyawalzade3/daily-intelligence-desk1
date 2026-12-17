import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const ROOT_DIR = path.resolve(__dirname, '..');
export const DATA_DIR = path.join(ROOT_DIR, 'data');
export const CACHE_DIR = path.join(DATA_DIR, 'cache');
export const EDITIONS_DIR = path.join(ROOT_DIR, 'editions');

// Expanded holistic coverage (32 curated stories across 6 core categories)
export const CATEGORIES = [
  { id: 'world', label: 'World', maxItems: 6 },
  { id: 'maharashtra', label: 'Maharashtra Politics', maxItems: 6 },
  { id: 'india', label: 'India & Finance', maxItems: 6 },
  { id: 'sports', label: 'Sports', maxItems: 5 },
  { id: 'entertainment', label: 'Movies & Entertainment', maxItems: 4 },
  { id: 'other', label: 'Other Interesting Developments', maxItems: 5 }
];

// Verified 100% FREE, no-subscription RSS/Atom sources (plus optional tier-2 verification feeds)
export const RSS_FEEDS = {
  india: [
    { name: 'NDTV India', url: 'https://feeds.feedburner.com/ndtvnews-india-news', siteUrl: 'https://www.ndtv.com/india', freeAccess: 'Free (No Paywall)', focus: 'National politics, governance, courts & breaking news', tier: 1 },
    { name: 'Hindustan Times (India)', url: 'https://www.hindustantimes.com/feeds/rss/india-news/rssfeed.xml', siteUrl: 'https://www.hindustantimes.com/india-news', freeAccess: 'Free (No Paywall)', focus: 'Parliament, policy, judiciary & national affairs', tier: 1 },
    { name: 'Economic Times (Economy)', url: 'https://economictimes.indiatimes.com/news/economy/rssfeeds/1373380680.cms', siteUrl: 'https://economictimes.indiatimes.com/news/economy', freeAccess: 'Free (Most Articles)', focus: 'Macroeconomy, inflation, GST, trade & fiscal policy', tier: 1 },
    { name: 'Economic Times (Markets)', url: 'https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms', siteUrl: 'https://economictimes.indiatimes.com/markets', freeAccess: 'Free (Most Articles)', focus: 'Nifty/Sensex, corporate earnings, IPOs & banking', tier: 1 },
    { name: 'Business Standard (Policy)', url: 'https://www.business-standard.com/rss/economy-policy-102.rss', siteUrl: 'https://www.business-standard.com/economy', freeAccess: 'Free (No Paywall)', focus: 'Economic policy, infrastructure & corporate finance', tier: 1 },
    { name: 'RBI Official Press Releases', url: 'https://www.rbi.org.in/pressreleases_rss.xml', siteUrl: 'https://www.rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx', freeAccess: '100% Free Official Primary Source', focus: 'Monetary policy, banking circulars & forex data', tier: 1 },
    { name: 'The Indian Express (India)', url: 'https://indianexpress.com/section/india/feed/', siteUrl: 'https://indianexpress.com/section/india/', freeAccess: 'Free (Open Majority)', focus: 'Deep policy reporting & constitutional coverage', tier: 2 },
    { name: 'The Hindu (National)', url: 'https://www.thehindu.com/news/national/feeder/default.rss', siteUrl: 'https://www.thehindu.com/news/national/', freeAccess: 'Headline & Summary Free', focus: 'National affairs & Parliament verification', tier: 2 }
  ],
  world: [
    { name: 'BBC News (World)', url: 'https://feeds.bbci.co.uk/news/world/rss.xml', siteUrl: 'https://www.bbc.com/news/world', freeAccess: '100% Free (No Paywall)', focus: 'Global breaking news, Europe, Middle East & Asia', tier: 1 },
    { name: 'Al Jazeera', url: 'https://www.aljazeera.com/xml/rss/all.xml', siteUrl: 'https://www.aljazeera.com/', freeAccess: '100% Free (No Paywall)', focus: 'Middle East, Global South & international conflicts', tier: 1 },
    { name: 'The Guardian (World)', url: 'https://www.theguardian.com/world/rss', siteUrl: 'https://www.theguardian.com/world', freeAccess: '100% Free (Reader-Supported)', focus: 'Geopolitics, climate, US/Europe & global affairs', tier: 1 },
    { name: 'Deutsche Welle (DW World)', url: 'https://rss.dw.com/rdf/rss-en-world', siteUrl: 'https://www.dw.com/en/top-stories/world/s-1429', freeAccess: '100% Free (Public Broadcaster)', focus: 'European Union, NATO, trade & diplomacy', tier: 1 },
    { name: 'NPR World', url: 'https://feeds.npr.org/1004/rss.xml', siteUrl: 'https://www.npr.org/sections/world/', freeAccess: '100% Free (Public Media)', focus: 'US foreign policy & explanatory international journalism', tier: 1 },
    { name: 'The Hindu (International)', url: 'https://www.thehindu.com/news/international/feeder/default.rss', siteUrl: 'https://www.thehindu.com/news/international/', freeAccess: 'Headline & Summary Free', focus: 'Global developments with Indian diplomatic lens', tier: 2 }
  ],
  maharashtra: [
    { name: 'Hindustan Times (Mumbai)', url: 'https://www.hindustantimes.com/feeds/rss/cities/mumbai-news/rssfeed.xml', siteUrl: 'https://www.hindustantimes.com/cities/mumbai-news', freeAccess: '100% Free (No Paywall)', focus: 'Mantralaya, BMC, MMR infra & Maharashtra politics', tier: 1 },
    { name: 'Hindustan Times (Pune)', url: 'https://www.hindustantimes.com/feeds/rss/cities/pune-news/rssfeed.xml', siteUrl: 'https://www.hindustantimes.com/cities/pune-news', freeAccess: '100% Free (No Paywall)', focus: 'Pune, Western Maharashtra & Vidarbha/Marathwada links', tier: 1 },
    { name: 'Mid-Day (Mumbai)', url: 'https://www.mid-day.com/Resources/midday/rss/mumbai-news.xml', siteUrl: 'https://www.mid-day.com/mumbai/mumbai-news', freeAccess: '100% Free (No Paywall)', focus: 'Mumbai civic politics, BMC & state administration', tier: 1 },
    { name: 'NDTV Cities', url: 'https://feeds.feedburner.com/ndtvnews-cities-news', siteUrl: 'https://www.ndtv.com/cities', freeAccess: '100% Free (No Paywall)', focus: 'Major state policy & urban political developments', tier: 1 },
    { name: 'The Indian Express (Mumbai)', url: 'https://indianexpress.com/section/cities/mumbai/feed/', siteUrl: 'https://indianexpress.com/section/cities/mumbai/', freeAccess: 'Free (Open Majority)', focus: 'State Assembly, Nagpur session & investigative civic data', tier: 2 },
    { name: 'The Indian Express (Pune)', url: 'https://indianexpress.com/section/cities/pune/feed/', siteUrl: 'https://indianexpress.com/section/cities/pune/', freeAccess: 'Free (Open Majority)', focus: 'Rural Maharashtra, agrarian politics & Pune civic updates', tier: 2 },
    { name: 'The Hindu (Mumbai)', url: 'https://www.thehindu.com/news/cities/mumbai/feeder/default.rss', siteUrl: 'https://www.thehindu.com/news/cities/mumbai/', freeAccess: 'Headline & Summary Free', focus: 'Coalition politics & legislative debates', tier: 2 }
  ],
  sports: [
    { name: 'ESPNcricinfo', url: 'https://www.espncricinfo.com/rss/content/story/feeds/0.xml', siteUrl: 'https://www.espncricinfo.com/', freeAccess: '100% Free (No Paywall)', focus: 'Indian & global cricket scores, series & analysis', tier: 1 },
    { name: 'BBC Sport', url: 'https://feeds.bbci.co.uk/sport/rss.xml', siteUrl: 'https://www.bbc.com/sport', freeAccess: '100% Free (No Paywall)', focus: 'Football (EPL, UCL), tennis, F1 & Olympics', tier: 1 },
    { name: 'NDTV Sports', url: 'https://feeds.feedburner.com/ndtvsports-latest', siteUrl: 'https://sports.ndtv.com/', freeAccess: '100% Free (No Paywall)', focus: 'Cricket, badminton, chess & Indian athletes', tier: 1 },
    { name: 'The Hindu (Sport)', url: 'https://www.thehindu.com/sport/feeder/default.rss', siteUrl: 'https://www.thehindu.com/sport/', freeAccess: 'Headline & Summary Free', focus: 'Domestic Indian sport & Olympic federations', tier: 2 }
  ],
  entertainment: [
    { name: 'NDTV Movies', url: 'https://feeds.feedburner.com/ndtvmovies-latest', siteUrl: 'https://www.ndtv.com/entertainment', freeAccess: '100% Free (No Paywall)', focus: 'Bollywood, regional cinema, OTT & box office', tier: 1 },
    { name: 'The Hindu (Entertainment)', url: 'https://www.thehindu.com/entertainment/feeder/default.rss', siteUrl: 'https://www.thehindu.com/entertainment/', freeAccess: 'Headline & Summary Free', focus: 'Indian & international cinema, festivals & reviews', tier: 1 },
    { name: 'The Indian Express (Entertainment)', url: 'https://indianexpress.com/section/entertainment/feed/', siteUrl: 'https://indianexpress.com/section/entertainment/', freeAccess: 'Free (Open Majority)', focus: 'Bollywood, Marathi & regional cinema industry coverage', tier: 2 }
  ],
  other: [
    { name: 'Economic Times (Tech)', url: 'https://economictimes.indiatimes.com/tech/rssfeeds/13357270.cms', siteUrl: 'https://economictimes.indiatimes.com/tech', freeAccess: '100% Free (No Paywall)', focus: 'Indian startups, AI, fintech, telecom & IT sector', tier: 1 },
    { name: 'The Guardian (Tech)', url: 'https://www.theguardian.com/uk/technology/rss', siteUrl: 'https://www.theguardian.com/uk/technology', freeAccess: '100% Free (No Paywall)', focus: 'Global AI regulation, cybersecurity & Big Tech', tier: 1 },
    { name: 'Ars Technica', url: 'https://feeds.arstechnica.com/arstechnica/index', siteUrl: 'https://arstechnica.com/', freeAccess: '100% Free (No Paywall)', focus: 'Deep technology, semiconductors, spaceflight & security', tier: 1 },
    { name: 'BBC News (Technology)', url: 'https://feeds.bbci.co.uk/news/technology/rss.xml', siteUrl: 'https://www.bbc.com/news/technology', freeAccess: '100% Free (No Paywall)', focus: 'Consumer tech, cyber breaches & digital policy', tier: 1 },
    { name: 'LiveMint (Technology)', url: 'https://www.livemint.com/rss/technology', siteUrl: 'https://www.livemint.com/technology', freeAccess: 'Headline & Summary Free', focus: 'Enterprise tech & India digital infra', tier: 2 }
  ]
};

export const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour cache to respect source rate limits
export const FETCH_TIMEOUT_MS = 12000;
