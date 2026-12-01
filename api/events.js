// "On stage" list for the website, read from the team's event spreadsheet.
// Runs on Vercel as a serverless function at /api/events.
//
// HOW IT STAYS UP TO DATE
// The team works in the speaking tracker (Google Sheet, confidential). Ticking
// "Show on website = Yes" there copies ONLY that row's public fields (date, event,
// speaker, city, link) into the public sheet below via IMPORTRANGE. This function
// reads the public sheet. Fees, contacts, travel and notes never reach the website.
//
// SET-UP (already done; only needed if the public sheet is ever replaced):
// 1. In the Google Sheet: File › Share › Publish to web › choose the events tab
//    › format "Comma-separated values (.csv)" › Publish. Copy the link.
// 2. Paste that link between the quotes below (or set EVENTS_CSV_URL in
//    Vercel › Project › Settings › Environment Variables).
//
// The sheet needs a header row. Column names are matched loosely:
//   Date      e.g. 14 Mar 2027, 14–16 Mar 2027, 30 Nov – 1 Dec 2026 or Mar 2027 (required)
//   Event     event or talk name (required)
//   Speaker   who from LiveBeyond is speaking, and their role
//   Link      event page
//   Location  optional
//   Show on website   "Yes" to show the row; anything else keeps it off the site
// Upcoming events show first; past ones go to the archive automatically.

// Public sheet: "LiveBeyond website – On Stage (public)" in Shared drive › 10. Website.
// It must be viewable by anyone with the link (or use its "Publish to web" CSV link instead).
const EVENTS_CSV_URL = process.env.EVENTS_CSV_URL ||
  'https://docs.google.com/spreadsheets/d/1wa8Mv2vxe3M08N1JhrgBHRWrMTWD893RxTmXm76LVmE/export?format=csv';

// Initials used in the internal tracker, expanded for the website.
const SPEAKER_NAMES = { BK: 'Brian Kennedy', 'Dr Chong': 'Chong He', Chong: 'Chong He', Julie: 'Julie Ying Baron' };
const expandSpeakers = v => v.split(/\s*(?:,|&|\band\b|·)\s*/).filter(Boolean)
  .map(n => SPEAKER_NAMES[n] || (/^Julie\b/.test(n) && !/Baron/.test(n) ? 'Julie Ying Baron' : n)).join(' · ');

function parseCSV(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(v => v.trim()));
}

const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };

// Returns { start, end } as UTC dates, or null. Understands free-text ranges such as
// "24-26 Sept 2026", "30 Nov - 1 Dec 2026", "15/16/17 Dec 2026", "7-Mar-2026", "Sep 2026".
function parseDates(v) {
  v = (v || '').trim();
  if (!v) return null;
  let m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) { const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); return { start: d, end: d }; }
  m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) { // numeric dates: read as day/month unless that is impossible
    let [dd, mm] = [+m[1], +m[2]]; if (mm > 12) [dd, mm] = [mm, dd];
    const d = new Date(Date.UTC(+m[3], mm - 1, dd)); return { start: d, end: d };
  }
  const tokens = v.toLowerCase().match(/[a-z]+|\d+/g) || [];
  const years = tokens.filter(t => /^\d{4}$/.test(t)).map(Number);
  const months = tokens.map(t => MONTHS[t.slice(0, 3)]).filter(x => x !== undefined && x !== null);
  const days = tokens.filter(t => /^\d{1,2}$/.test(t)).map(Number).filter(d => d >= 1 && d <= 31);
  if (!years.length || !months.length) { const d = new Date(v); return isNaN(d) ? null : { start: d, end: d }; }
  const y = years[years.length - 1];
  const sm = months[0], em = months[months.length - 1];
  const sd = days.length ? days[0] : 1;
  const ed = days.length ? days[days.length - 1] : new Date(Date.UTC(y, em + 1, 0)).getUTCDate();
  const start = new Date(Date.UTC(sm > em ? y - 1 : y, sm, sd));
  const end = new Date(Date.UTC(y, em, ed));
  return { start, end };
}

module.exports = async (req, res) => {
  if (!EVENTS_CSV_URL) {
    res.status(200).json({ configured: false, upcoming: [], past: [] });
    return;
  }
  try {
    const r = await fetch(EVENTS_CSV_URL);
    const rows = parseCSV(await r.text());
    const head = rows.shift().map(h => h.trim().toLowerCase());
    const col = (...names) => head.findIndex(h => names.some(n => h.includes(n)));
    const ci = {
      date: col('date'), event: col('event', 'conference', 'talk', 'name'),
      speaker: col('speaker', 'who'), link: col('link', 'url'),
      location: col('location', 'city', 'venue'), show: col('website', 'show', 'publish'),
    };
    const today = new Date(); today.setUTCHours(0, 0, 0, 0);
    const iso = d => d.toISOString().slice(0, 10);
    const events = rows.map(r => {
      const label = (r[ci.date] || '').trim();
      const when = parseDates(label);
      return {
        when, label,
        title: (r[ci.event] || '').trim(),
        speaker: ci.speaker >= 0 ? expandSpeakers((r[ci.speaker] || '').trim()) : '',
        link: ci.link >= 0 ? (r[ci.link] || '').trim() : '',
        location: ci.location >= 0 ? (r[ci.location] || '').trim() : '',
        hidden: ci.show >= 0 && !/^(yes|y|true|show|✓|x)$/i.test((r[ci.show] || '').trim()),
      };
    }).filter(e => e.title && e.when && !e.hidden)
      .map(({ when, hidden, ...e }) => ({ ...e, date: iso(when.start), end: iso(when.end) }));
    const todayIso = iso(today);
    const upcoming = events.filter(e => e.end >= todayIso).sort((a, b) => a.date.localeCompare(b.date));
    const past = events.filter(e => e.end < todayIso).sort((a, b) => b.date.localeCompare(a.date));
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
    res.status(200).json({ configured: true, upcoming, past });
  } catch (e) {
    res.status(200).json({ configured: true, error: 'sheet unavailable', upcoming: [], past: [] });
  }
};
