// Provincial urban rail times, the reading side (no DOM, no three; node tests import it).
// Table: public/data/metro-times/<city>.json, baked by scripts/bake-kr-metro-times.mjs from the national urban
// rail standard data (KOGL Type 1) through iseohyun/transit. Layout: scripts/kr-metro-times/schema.mjs.
// Real: first and last train of each station each way, trains a day, running time of each link, by day type.
// Not in the source: headways by time of day. headway() is the mean over the service day (last minus first,
// over trains minus one), so the peak is a little denser and the late evening thinner than it says.

// Same folding as scripts/bake-metro-collector.mjs: brackets, a closing 역 and punctuation do not count.
export const normName = s => String(s ?? '').replace(/\(.*?\)/g, '').replace(/역$/, '').replace(/[^0-9A-Za-z\uac00-\ud7a3]/g, '');

// lib/shop-hours.js dayType says 'rest' for Sundays and holidays. A line with two day types upstream runs its
// holiday table on Saturdays as well.
const rowsOf = (line, day) => line[day === 'rest' ? 'hol' : day] || (day === 'sat' ? line.hol : null);

export function openMetroTimes(json) {
  const lines = Object.entries(json.lines).map(([id, l]) => {
    const at = new Map(l.st.map((n, i) => [normName(n), i]));
    for (const [other, name] of Object.entries(l.aka || {})) at.set(normName(other), l.st.indexOf(name));
    return { id, at, ...l };
  });
  const stops = (name, keys) => {
    const key = normName(name), out = [];
    for (const l of lines) { const i = l.at.get(key); if (i !== undefined && (!keys || keys.includes(l.key))) out.push([l, i]); }
    return out;
  };
  // [first, last, trains] for every way a train leaves this station that day
  const ways = (name, day) => stops(name).flatMap(([l, i]) => {
    const a = rowsOf(l, day) || [], o = i * 6;
    return [a.slice(o, o + 3), a.slice(o + 3, o + 6)].filter(r => r[0] >= 0);
  });
  /** Earliest first and latest last departure at the station, minutes from midnight (last can pass 1440). */
  function hours(name, day, keys, towards) {
    // A gate serves the station's playable lines. A platform only serves
    // departures in the direction of its next stop. Compare indices, not
    // adjacency: some stations have no mapped entrance in the game.
    const here = normName(name), next = towards && normName(towards);
    let first = Infinity, last = -Infinity;
    for (const l of lines) {
      if (keys && !keys.includes(l.key)) continue;
      const i = l.at.get(here), rows = rowsOf(l, day);
      if (i === undefined || !rows) continue;
      const j = next ? l.at.get(next) : undefined;
      if (next && (j === undefined || j === i)) continue;
      // The standard data gives the increasing-index direction first.
      for (let k = 0; k <= 1; k++) {
        if (next && k !== +(j < i)) continue;
        const o = 6 * i + 3 * k;
        if (rows[o] < 0) continue;
        first = Math.min(first, rows[o]);
        last = Math.max(last, rows[o + 1]);
      }
    }
    return first < Infinity ? { first, last } : null;
  }
  /** Mean minutes between trains on the busiest way out of the station. */
  function headway(name, day) {
    const v = ways(name, day).filter(r => r[2] > 1).map(r => (r[1] - r[0]) / (r[2] - 1));
    return v.length ? Math.min(...v) : null;
  }
  /** Timetabled minutes from station a to station b on one line (keys: line names to keep to). */
  function minutes(a, b, keys) {
    let best = null;
    for (const [l, i] of stops(a, keys)) {
      const j = l.at.get(normName(b)); if (j === undefined || j === i) continue;
      // Upstream has no time for a few links one way (mostly the last link into a terminus): the same link the
      // other way stands in for it.
      const lo = Math.min(i, j), hi = Math.max(i, j), [way, back] = j > i ? l.run : [l.run[1], l.run[0]];
      const part = way.slice(lo, hi).map((v, k) => (v < 0 ? back[lo + k] : v));
      if (part.includes(-1)) continue;
      const sum = part.reduce((s, v) => s + v, 0) / 10;
      if (best === null || sum < best) best = sum;
    }
    return best;
  }
  return { city: json.city, release: json.release, lines: lines.map(l => l.id), hours, headway, minutes };
}

/** Is the station shut at hour h (0 to 24)? The service day runs from the first train to the last, past midnight. */
export const gateShut = (h, first, last) => (h * 60 >= first ? h * 60 : h * 60 + 1440) > last;

// The entrances of a station (npc/regional-crowd.js METRO_HOURS has the same margins on its estimated hours):
// people go down from a quarter of an hour before the first train until the last one leaves, and come up from a
// few minutes after the first until three quarters of an hour after the last. The margins are estimates.
export const flowHours = ({ first, last }) => ({ down: [first / 60 - .25, last / 60], up: [first / 60 + .1, last / 60 + .75] });
