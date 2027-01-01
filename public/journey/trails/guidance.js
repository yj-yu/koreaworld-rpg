import { distance } from './line.js';

// A recovery target is always on the already walked prefix. The nearest
// point on the *whole* route could be the opposite end of a hairpin.
export function recovery(line, at, pos) {
  if (!pos || !Number.isFinite(pos.lat + pos.lon)) return null;
  const checkpoint = line.point(at);
  const direct = distance(pos, checkpoint);
  let nearest = checkpoint;
  let gap = direct;
  if (at > 0 && direct > 18) {
    // Use the cell index while nearby. A more distant location only needs
    // a full projection when the player explicitly opens the return tool.
    const local = line.match(pos, 0, at, at);
    if (local && local.d < 100 && local.d < gap) {
      nearest = local;
      gap = local.d;
    } else if (!local || local.d >= 100) {
      const cos = Math.cos(pos.lat * Math.PI / 180);
      // Decoded points lie between 32 and 39 degrees north. Within that
      // range one degree spans at least 110 km north and 86 km east.
      // Keep the full search for fixes outside that latitude range.
      const east = pos.lat >= 32 && pos.lat <= 39 ? 85000 : 0;
      const p = {};
      for (let i = 1; i < line.points.length; ++i) {
        const a = line.points[i - 1], b = line.points[i];
        if (a.at >= at) break;
        // Skip only when the whole edge is outside the best distance.
        // The strict comparison preserves ties on returning sections.
        if ((Math.min(a.lat, b.lat) - pos.lat) * 110000 > gap ||
            (pos.lat - Math.max(a.lat, b.lat)) * 110000 > gap ||
            (Math.min(a.lon, b.lon) - pos.lon) * east > gap ||
            (pos.lon - Math.max(a.lon, b.lon)) * east > gap) continue;
        const x = (b.lon - a.lon) * cos, y = b.lat - a.lat;
        const u = ((pos.lon - a.lon) * cos * x + (pos.lat - a.lat) * y) / (x*x + y*y);
        const target = Math.min(at, a.at + Math.max(0, Math.min(u, 1)) * (b.at - a.at));
        p.lat = a.lat + y * (target - a.at) / (b.at - a.at);
        p.lon = a.lon + (b.lon - a.lon) * (target - a.at) / (b.at - a.at);
        const d = distance(pos, p);
        if (d < gap || d === gap && target > nearest.at) {
          nearest = { lat: p.lat, lon: p.lon, at: target };
          gap = d;
        }
      }
    }
  }
  return { checkpoint, nearest, direct, gap, retrace: Math.max(0, at - nearest.at) };
}

export function nextTarget(line, state) {
  if (state.reason === 'retrace') return line.point(Math.min(state.at, state.backAt + 45));
  return line.point(state.at + (state.last ? 50 : 0));
}

export const rest = spot => spot.kind === 'bench' || spot.kind === 'shelter';

// Offer one of each type so a chain of benches cannot hide the next lookout.
// Prefer undiscovered lookouts and retain just-passed stops during detours.
export function suggestions(line, state) {
  const choices = new Map();
  const start = state.reason === 'retrace' ? state.backAt : state.at;
  for (const spot of line.stops) {
    if (spot.at < start - 75 || state.seen.includes(spot.id)) continue;
    const old = choices.get(spot.kind);
    if (!old || Math.abs(spot.at - start) < Math.abs(old.at - start)) choices.set(spot.kind, spot);
  }
  return [...choices.values()].sort((a,b) => Math.abs(a.at - start) - Math.abs(b.at - start));
}

export function discover(line, at, seen, pos) {
  let found = seen;
  for (const s of line.stops) {
    if (s.kind === 'viewpoint' && Math.abs(at - s.at) < 38 &&
        !found.includes(s.id) && distance(pos, s) <= 25) found = [...found, s.id];
  }
  return found;
}
