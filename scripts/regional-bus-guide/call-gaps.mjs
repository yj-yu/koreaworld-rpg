// Some official routes leave the shelter catalogue on the very next call.
// Only an exact stop pin can identify the issuing operator. Never turn a
// nearby name, a timetable endpoint or a reversed trip into a new link.
import { REGIONS } from '../../public/app-ext/regional/access/local-cells.js';

const safe = text => typeof text === 'string' && text.trim() && text.length <= 100 &&
  !/[<>\p{Cc}\p{Cf}\u00b7\u2013\u2014]/u.test(text);

export function callGaps() {
  const candidates = new Map();
  function observe(region, route, calls) {
    const operator = REGIONS.indexOf(region);
    if (operator < 0) throw Error('Unknown bus operator ' + region);
    for (let i = 0; i + 1 < calls.length; i++) {
      const source = calls[i], a = route.stops[i], b = route.stops[i + 1];
      if (!source || source[0] !== a.name || source[1] !== Math.round(a.x) ||
          source[2] !== Math.round(a.z) || b.i !== a.i + 1) continue;
      let entry = candidates.get(source);
      if (!entry) {
        entry = { operator, targets: new Map() };
        candidates.set(source, entry);
      }
      if (entry.operator !== operator) entry.operator = -1;
      // null represents a tie in the shelter search. Only undefined means
      // that no shelter with this label was found within the search radius.
      if (calls[i + 1] !== undefined || route.est & 1 ||
          !safe(route.no) || !safe(b.name) || a.name === b.name) continue;
      const x = Math.round(b.x), z = Math.round(b.z);
      // Rounding at a tile edge cannot prove which onboard page to request.
      if (!(x % 8000) || !(z % 8000)) continue;
      const dx = x - source[1], dz = z - source[2];
      if (Math.hypot(dx, dz) < 40) continue;
      const key = JSON.stringify([b.name, dx, dz]);
      const { targets } = entry;
      if (!targets.has(key)) targets.set(key, [b.name, dx, dz, new Set()]);
      targets.get(key)[3].add(route.no);
    }
  }

  function append(rows, boards) {
    for (const [source, { operator, targets }] of candidates) {
      if (operator < 0 || !targets.size) continue;
      const old = boards.get(source);
      const used = new Set();
      for (const link of old?.[3] || []) {
        for (const list of [link[3], link[4]]) for (const line of list) used.add(line);
      }
      const extra = [];
      for (const [name, dx, dz, numbers] of targets.values()) {
        const fresh = Array.from(numbers).filter(n => !used.has(n));
        if (fresh.length) extra.push([name, dx, dz, fresh, []]);
      }
      if (!extra.length) continue;
      // Leave the legacy columns untouched, including road fallback for
      // a pin reached via a local ride rather than ordinary stop search.
      if (old) old.push([operator, extra]);
      else rows.push([...source.slice(0, 3), [], [operator, extra]]);
    }
  }
  return { observe, append };
}
