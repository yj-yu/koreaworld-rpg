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
    // Names and aliases are now represented by the station lookup.
    const { key, run, wd, sat, hol } = l;
    return { id, at, key, run, wd, sat, hol };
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
    const key = normName(name);
    let best = Infinity;
    for (const l of lines) {
      const i = l.at.get(key), rows = rowsOf(l, day);
      if (i === undefined || !rows) continue;
      // Two adjacent triples of first, last and count. Avoid copying them on a station change.
      for (let o = i * 6; o < (i + 1) * 6; o += 3) {
        const count = rows[o + 2];
        if (rows[o] >= 0 && count > 1) best = Math.min(best, (rows[o + 1] - rows[o]) / (count - 1));
      }
    }
    return best < Infinity ? best : null;
  }
  /** Timetabled minutes from station a to station b on one line (keys: line names to keep to). */
  function minutes(a, b, keys) {
    const from = normName(a), to = normName(b);
    let best = Infinity;
    line: for (const l of lines) {
      if (keys && !keys.includes(l.key)) continue;
      const i = l.at.get(from), j = l.at.get(to);
      if (i === undefined || j === undefined || j === i) continue;
      // No temporary link lists per ride. Prefer the requested direction,
      // borrowing only individual links without a reported time.
      const dir = +(j < i), way = l.run[dir], back = l.run[1 - dir];
      let sum = 0;
      for (let k = Math.min(i, j), end = Math.max(i, j); k < end; k++) {
        const v = way[k] < 0 ? back[k] : way[k];
        if (v < 0) continue line;
        sum += v;
      }
      best = Math.min(best, sum);
    }
    return best === Infinity ? null : best / 10;
  }
  return { city: json.city, release: json.release, lines: lines.map(l => l.id), hours, headway, minutes };
}

/** Is the station shut at hour h (0 to 24)? The service day runs from the first train to the last, past midnight. */
export const gateShut = (h, first, last) => (h * 60 >= first ? h * 60 : h * 60 + 1440) > last;

// The entrances of a station (npc/regional-crowd.js METRO_HOURS has the same margins on its estimated hours):
// people go down from a quarter of an hour before the first train until the last one leaves, and come up from a
// few minutes after the first until three quarters of an hour after the last. The margins are estimates.
export const flowHours = ({ first, last }) => ({ down: [first / 60 - .25, last / 60], up: [first / 60 + .1, last / 60 + .75] });
