// The markets of public/data/country/fivedays.json: which stand near a place, who has come today and what the stalls look like now.
import { dayOf, isGreat, isMarketDay } from './calendar.js';
import { unpackPitches } from './format.js';
import { stateOf, tradersOf } from './plan.js';

/** Metres from the middle of a market to its last stall, at most */
export const WIDE = 230;
const QUARTER = 4;

function decode([name, place, days, x, z, stalls, known, streets], no) {
  const [sido, county, town] = place.split('|');
  const closed = new Array(Math.ceil(streets.length / 4));
  for (let i = 0; i < streets.length; i += 4) closed[i / 4] = streets.slice(i, i + 4);
  return { no, name, sido, county, town, days, x, z, stalls, known: !!known, closed, pitches: null, lorries: null, today: '', traders: [], stamp: '', states: [] };
}

/** index: the parsed file, ground(): resolves to the parsed list of pitches, asked for once when the first market comes near */
export function createMarkets(index, ground, clock = () => performance.now()) {
  const list = index.markets.map(decode);
  // Keep catalogue order and pitch row numbers intact. Narrow local searches
  // to a strip of the country using a second array of references.
  const westToEast = list.slice().sort((a, b) => a.x - b.x);
  function startOfStrip(west) {
    let lo = 0, hi = westToEast.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (westToEast[mid].x < west) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }

  // The shared response contains packed numbers. Expand only nearby rows and let go of
  // the stalls, sellers and cached geometry descriptions when the player leaves.
  let nearby = [];
  let rows = null;
  let pending = null, retryAt = 0;
  let failed = 0;

  // Validate only the town we are about to expand. A bad row must not
  // take the functioning markets offline while a replacement is in flight.
  function valid(p) {
    return Array.isArray(p) && p.length % 3 === 0 && p.every((v, i) =>
      Number.isInteger(v) && (i % 3 === 2 ? v >= 0 && v < 256 : Math.abs(v) <= WIDE * 10));
  }

  function unpack() {
    let missing = false;
    for (const m of nearby) {
      if (m.pitches) continue;
      const row = rows?.[m.no];
      if (!Array.isArray(row) || row.length !== 2 || !valid(row[0]) || !row[0].length || !valid(row[1])) {
        missing = true;
        continue;
      }
      [m.pitches, m.lorries] = row.map(p => unpackPitches(m.x, m.z, p));
    }
    return !missing;
  }

  function miss() {
    // Allow the first two quick retries, then wait up to two minutes.
    if (++failed >= 3) retryAt = clock() + Math.min(120000, 5000 * 2 ** (failed - 3));
  }

  function cancel() {
    const old = pending;
    pending = null;
    old?.controller.abort();
  }

  async function request(job) {
    let data;
    try { data = await ground(job.controller.signal); }
    catch {
      if (pending === job) { pending = null; miss(); }
      return;
    }
    if (pending !== job) return;
    pending = null;
    if (Array.isArray(data?.pitches) && data.pitches.length === list.length) {
      rows = data.pitches;
      if (unpack()) { failed = retryAt = 0; return; }
    }
    miss();
    if (failed === 1) globalThis.dispatchEvent?.(new Event('koop:skew'));
  }

  function settle() {
    const now = clock();
    if (pending && now - pending.start >= 30000) { cancel(); miss(); }
    if (unpack() || pending || now < retryAt) return;
    pending = { controller: new AbortController(), start: now };
    request(pending);
  }

  function focus(next) {
    for (const m of nearby) {
      if (next.includes(m) || !m.pitches) continue;
      m.pitches = m.lorries = m.sites = m.now = null;
      m.traders = [];
      m.states = [];
      m.stamp = m.today = '';
    }
    nearby = next;
    if (nearby.length) settle();
    else cancel();
  }

  return {
    list,
    away() { focus([]); },
    near(x, z, r, date) {
      const span = Math.abs(r + WIDE);
      const limit = span * span;
      const out = [];
      for (let i = startOfStrip(x - span); i < westToEast.length; i++) {
        const m = westToEast[i];
        if (m.x > x + span) break;
        if ((m.x - x) ** 2 + (m.z - z) ** 2 < limit &&
            (date == null || isMarketDay(m.days, date))) out.push(m);
      }
      // Scene assembly depends on catalogue order.
      if (out.length > 1) out.sort((a, b) => a.no - b.no);
      focus(out);
      return out;
    },
    // Read only pitches already loaded for this scene. A journey query
    // must not shift focus, unpack more pitches or wake sleeping markets.
    tradingAt(x, z, radius) {
      let best = null, limit = radius * radius;
      for (const m of nearby) {
        if (!m.pitches || !m.traders.length) continue;
        for (let i = 0; i < m.traders.length; i++) {
          if (m.states[i]?.phase !== 'open') continue;
          const pitch = m.pitches[m.traders[i].no];
          const d = (pitch.x - x) ** 2 + (pitch.z - z) ** 2;
          if (d < limit) { limit = d; best = m; }
        }
      }
      return best;
    },
    /** The next market that is held on this date within r metres, or null */
    onDate(x, z, date, r) {
      let best = null;
      let least = r;
      for (let i = startOfStrip(x - r); i < westToEast.length; i++) {
        const m = westToEast[i];
        if (m.x > x + least) break;
        if (!isMarketDay(m.days, date)) continue;
        const d = Math.hypot(m.x - x, m.z - z);
        if (d < least || (d === least && best && m.no < best.no)) { least = d; best = m; }
      }
      return best;
    },
  };
}

/**
 * Brings market.traders and market.states up to the moment: every trader of today with { phase, goods } or null. The same objects as long as nothing changes, so that
 * market.version tells whether there is something new
 */
export function wake(market, ms, weather) {
  if (!market.pitches) return market;
  const now = dayOf(ms);
  const wet = weather === 'rain' || weather === 'snow' || weather === 'storm' ? weather : '';
  const today = `${now.number}${wet}`;
  const stamp = `${today},${Math.floor(now.hour * QUARTER)}`;
  if (market.stamp === stamp) return market;
  if (market.today !== today) {
    market.today = today;
    market.traders = tradersOf(market, market.pitches.length, now, wet);
    market.great = market.traders.length > 0 && isGreat(now);
  }
  market.stamp = stamp;
  market.now = now;
  market.states = market.traders.map(t => stateOf(t, now.hour));
  market.version = (market.version || 0) + 1;
  return market;
}
