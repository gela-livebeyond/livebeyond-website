// Media & Coverage feed for the website.
// Runs on Vercel as a serverless function at /api/media.
// It searches Google News for each person below, keeps recent items that
// actually mention them, and returns the newest few. Vercel caches the
// result for 6 hours, so the site refreshes itself with no manual updates.
//
// To add or remove someone, edit PEOPLE. `query` is what Google News searches
// (names in quotes, so every result mentions that person).
// `strict: true` is for common names (e.g. Brian Kennedy): the headline or summary
// must also mention a longevity/ageing word, so stories about other people with
// the same name are dropped. Distinctive names need no extra filter.

const TOPIC_STRICT = /longevity|ageing|aging|lifespan|healthspan|biolog|geroscien|biomarker|NUS|National University of Singapore|Buck Institute|BeyondClock|LiveBeyond|rapamycin|alpha-ketoglutarate|healthy age/i;

const PEOPLE = [
  { name: 'Brian Kennedy', query: '"Brian Kennedy" longevity OR ageing OR aging', strict: true },
  { name: 'Julie Ying Baron', query: '"Julie Ying Baron"' },
  { name: 'Chong He', query: '"Chong He" LiveBeyond OR BeyondClock' },
  { name: 'LiveBeyond', query: '"LiveBeyond" longevity OR "BeyondClock"', strict: true },
  { name: 'Matt Kaeberlein', query: '"Matt Kaeberlein"' },
  { name: 'Vera Gorbunova', query: '"Vera Gorbunova"' },
  { name: 'Morten Scheibye-Knudsen', query: '"Scheibye-Knudsen"' },
  { name: 'Jan Gruber', query: '"Jan Gruber" ageing OR aging', strict: true },
];

const MAX_ITEMS = 8;        // items shown on the site
const MAX_PER_PERSON = 2;   // keeps one person from filling the list
const MAX_AGE_DAYS = 540;   // ignore anything older than ~18 months

const decode = (s = '') =>
  s.replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ').trim();

const tag = (block, name) => {
  const m = block.match(new RegExp('<' + name + '[^>]*>([\\s\\S]*?)</' + name + '>'));
  return m ? decode(m[1]) : '';
};

async function search(person) {
  const url = 'https://news.google.com/rss/search?q=' + encodeURIComponent(person.query) + '&hl=en-US&gl=US&ceid=US:en';
  const res = await fetch(url, { headers: { 'User-Agent': 'LiveBeyond website media feed' } });
  if (!res.ok) return [];
  const xml = await res.text();
  const items = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const b = m[1];
    const source = tag(b, 'source');
    let title = tag(b, 'title');
    if (source && title.endsWith(' - ' + source)) title = title.slice(0, -(source.length + 3));
    if (person.strict && !TOPIC_STRICT.test(title + ' ' + tag(b, 'description'))) continue;
    const date = new Date(tag(b, 'pubDate'));
    if (isNaN(date)) continue;
    items.push({ who: person.name, title, source, link: tag(b, 'link'), date: date.toISOString().slice(0, 10) });
  }
  return items;
}

module.exports = async (req, res) => {
  try {
    const cutoff = new Date(Date.now() - MAX_AGE_DAYS * 864e5).toISOString().slice(0, 10);
    const all = (await Promise.all(PEOPLE.map(p => search(p).catch(() => [])))).flat()
      .filter(i => i.date >= cutoff)
      .sort((a, b) => b.date.localeCompare(a.date));
    const seen = new Set();
    const count = {};
    const items = [];
    for (const i of all) {
      const key = i.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').slice(0, 50);
      const sameStory = i.who + '|' + i.date; // same person, same day = same news from another outlet
      if (seen.has(key) || seen.has(sameStory)) continue;
      seen.add(sameStory);
      if ((count[i.who] || 0) >= MAX_PER_PERSON) continue;
      seen.add(key);
      count[i.who] = (count[i.who] || 0) + 1;
      items.push(i);
      if (items.length >= MAX_ITEMS) break;
    }
    res.setHeader('Cache-Control', 's-maxage=21600, stale-while-revalidate=86400');
    res.status(200).json({ updated: new Date().toISOString().slice(0, 10), items });
  } catch (e) {
    res.status(200).json({ updated: null, items: [], error: 'feed unavailable' });
  }
};
