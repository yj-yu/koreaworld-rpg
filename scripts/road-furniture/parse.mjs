// Overpass elements -> points by kind. Pure: no files, no network.
// Left out, with the reason: height bars without a readable maxheight (nothing to write on the plate), parking entrances with
// access=no, and every traffic_calming value but hump and bump: tables and cushions have another shape, rumble strips are paint,
// islands and chokers are kerbs, and the game draws only the round topped hump.
import { KINDS } from '../../public/props-ext/road-furniture-core.js';

// metres of a maxheight tag, null when it is not a plain number of metres that a bar can have
export function metres(tag) {
  const m = /^\s*(\d+(?:\.\d+)?)\s*m?\s*$/.exec(String(tag ?? '')), h = m ? +m[1] : NaN;
  return h >= 1.5 && h <= 6 ? h : null;
}

// 0 both or unknown, 1 way in, 2 way out: the rule of scripts/fetch-overture-parking-entrances.py
export function doorOf(name) {
  const n = String(name ?? '').replace(/\s/g, '');
  return n.includes('출입구') ? 0 : n.includes('입구') ? 1 : n.includes('출구') ? 2 : 0;
}

// [kind, value] of an element's tags, or null
export function kindOf(t = {}) {
  if (t.highway === 'stop') return ['stop', 0];
  if (t.highway === 'give_way') return ['stop', 1];
  if (t.barrier === 'height_restrictor') { const h = metres(t.maxheight); return h === null ? null : ['bar', Math.round(h * 10)]; }
  if (t.amenity === 'parking_entrance') return t.access === 'no' ? null : ['entrance', doorOf(t.name)];
  if (/^(hump|bump)$/.test(t.traffic_calming)) return ['hump', 0];
  return null;
}

// elements of all boxes (one may come twice, at a box edge) -> [{ kind, value, lat, lon }] in a stable order
export function parse(elements) {
  const seen = new Set(), out = [];
  for (const e of elements) {
    const id = e.type + e.id, k = kindOf(e.tags), lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon;
    if (seen.has(id) || !k || lat == null) continue;
    seen.add(id);
    out.push({ kind: k[0], value: k[1], lat, lon });
  }
  return out.sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || a.lon - b.lon || a.lat - b.lat);
}
