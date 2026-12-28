import { createHash } from 'node:crypto';
import { identityPoint } from './identity.mjs';
import { metres } from './districts.mjs';
import { englishLabel, title } from './labels.mjs';

const priority = ['post', 'county', 'city', 'town', 'pier', 'cooperative', 'clinic',
  'library', 'welfare', 'market', 'hall', 'safety', 'depot'];
const pointOrder = (a, b) => a.lat - b.lat || a.lon - b.lon || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);

// Identity depends on the itinerary, never its array position, nearby route
// count, or the current English spelling. A changed itinerary gets a new ID.
export function routeId(area, stops) {
  const fingerprint = createHash('sha256').update(JSON.stringify(stops.map(stop => identityPoint(area.id,stop)))).digest('hex');
  return 'rel-' + area.id + '-' + fingerprint.slice(0, 12);
}

export function usablePair(a, b) {
  if (a.base === b.base) return false;
  if (a.stem && a.stem === b.stem && a.role === b.role) return false;
  const gameDistance = Math.hypot((a.lon - b.lon) * 88237.38, (a.lat - b.lat) * 110950);
  return gameDistance > 225 && metres(a, b) > 225;
}

function candidates(pool) {
  const options = [];
  for (const hub of pool) {
    const rank = priority.indexOf(hub.role);
    if (rank < 0) continue;
    const neighbours = pool.filter(p => usablePair(hub, p) && metres(hub, p) <= 7600)
      .sort((a, b) => metres(hub, a) - metres(hub, b) || pointOrder(a, b)).slice(0, 26);
    for (const via of neighbours) {
      const leg = metres(hub, via);
      if (leg > 4800) break;
      for (const dest of neighbours) {
        if (!usablePair(via, dest)) continue;
        const end = metres(via, dest);
        const distance = leg + end;
        if (end > 4800 || distance > 7600) continue;
        const chord = metres(hub, dest);
        if (distance > chord * 1.9) continue; // avoid doubling back
        const stops = [hub, via, dest];
        const diversity = new Set(stops.map(s => s.role)).size;
        if (diversity < 2) continue;
        // Prefer postal starts and civic stops. Favour short, varied runs
        // with a named final handoff. Preserve rural recipients as endpoints.
        const score = rank * 290 + distance / 3 + (distance - chord) / 4
          + (3 - diversity) * 300 + (dest.stem ? 0 : 320)
          - (dest.role === 'village' ? 350 : 0) - (hub.role === 'post' ? 1200 : 0);
        options.push({ stops, score });
      }
    }
  }
  return options.sort((a, b) => a.score - b.score);
}

export function select(area, pool, occupied, maximum) {
  const circuits = [];
  const already = new Set();
  const titles = new Set();
  const origins = [];
  const limit = maximum ?? (area.region === 'jj' ? 10 : area.name.endsWith('군') ? 6 : area.region === 'gg' ? 2 : 4);
  // Keep a representative for each directional pair. Opposite stops can
  // otherwise crowd out less common schools and clinics in the shortlist.
  const compact = [];
  for (const p of [...pool].sort(pointOrder)) {
    if (!compact.some(q => q.base === p.base && metres(p, q) < 180)) compact.push(p);
  }
  const options = candidates(compact);
  for (const independent of [true, false]) {
    for (const { stops } of options) {
      if (circuits.length >= limit) return circuits;
      if (stops.some(p => already.has(p.base))) continue;
      if (independent && origins.some(origin => metres(origin, stops[0]) < 2600)) continue;
      if (stops.some(p => occupied.some(q => Math.abs(p.lat - q.lat) < 0.003 &&
        Math.abs(p.lon - q.lon) < 0.003 && !usablePair(p, q)))) continue;
      const labels = stops.map(p => englishLabel(p, area));
      const names = title(area, stops);
      if (new Set(labels).size !== stops.length || titles.has(names.en)) continue;
      circuits.push({
        id: routeId(area, stops), ...names, district: area.id,
        stops: stops.map(({ name, lat, lon }, i) => [name, labels[i], lat, lon]),
      });
      origins.push(stops[0]);
      titles.add(names.en);
      occupied.push(...stops);
      for (const stop of stops) already.add(stop.base);
    }
  }
  return circuits;
}
