// OpenStreetMap turn restrictions (Overpass replies of scripts/fetch-osm-turns.mjs) -> forbidden movements in game metres.
//
// A movement is { x, z, in, out, kind, id }: at point (x, z) a car arriving heading `in` may not leave heading `out` (codec.js steps).
//   no_*    the one movement the relation names.
//   only_*  every other movement out of the junction: the ways OSM joins at the same point, in the directions a car may drive
//           them, except the one the sign allows. A way OSM does not have there is not forbidden.
// Headings are taken over HEAD m of way, so a kink at the junction does not turn them. Where a way runs through the point, both
// halves are tried and those that make the named turn count.
// Left out and counted by reason: rules by the hour or the kind of vehicle, rules through a way instead of a point, relations
// with a member missing or a member that is no street (car park lanes, tracks), and relations whose ways do not make the turn they name.
import { headingOf } from '../../../public/traffic-ext/turn-rules/codec.js';

const HEAD = 15, SAME = Math.cos(25 * Math.PI / 180);
export const KINDS = Object.freeze(['no_left_turn', 'no_right_turn', 'no_straight_on', 'no_u_turn', 'only_straight_on', 'only_left_turn', 'only_right_turn']);
const DRIVEN = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street',
  'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link']);
const LIMITED = /^(day_on|day_off|hour_on|hour_off|restriction:conditional)$/, CAR = /\b(motorcar|motor_vehicle|vehicle)\b/;

// Degrees from heading a to heading b, right positive (z runs south): -180 .. 180
export const turnBetween = (a, b) => Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]) * 180 / Math.PI;
const makes = (kind, deg) => /left/.test(kind) ? deg < -15 && deg > -170 : /right/.test(kind) ? deg > 15 && deg < 170 : /straight/.test(kind) ? Math.abs(deg) < 60 : Math.abs(deg) > 120;

// The unit vector from point i of a line to the point HEAD m along it towards `step` (1 or -1), null past the end
function away(P, i, step) {
  if (!P[i + step]) return null;
  let j = i + step;
  while (P[j + step] && Math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]) < HEAD) j += step;
  const dx = P[j][0] - P[i][0], dz = P[j][1] - P[i][1], l = Math.hypot(dx, dz);
  return l ? [dx / l, dz / l] : null;
}
const oneway = t => t?.oneway === '-1' ? -1 : t?.oneway === 'yes' || t?.oneway === '1' || t?.oneway === 'true' || /^(motorway|motorway_link)$/.test(t?.highway) || /^(roundabout|circular)$/.test(t?.junction) ? 1 : 0;
// Headings of a way at a point: out of it (dir 1) or into it (dir -1), where its direction of travel allows
function headings(way, at, dir) {
  const i = way.P.findIndex(p => p[0] === at[0] && p[1] === at[1]), out = [];
  if (i < 0) return out;
  for (const step of [1, -1]) {
    const ow = oneway(way.tags), v = ow && ow !== step * dir ? null : away(way.P, i, step);
    if (v) out.push(dir > 0 ? v : [-v[0], -v[1]]);
  }
  return out;
}

// elements: relations and ways of all replies. xz(lon, lat) projects to game metres. Returns { rules, relations, used, skipped }
export function readTurns(elements, xz) {
  const line = g => g?.length > 1 && g.every(Boolean) ? g.map(p => xz(p.lon, p.lat)) : null;
  const ways = new Map(), joined = new Map(), relations = new Map(), rules = [], skipped = {};
  for (const el of elements) {
    if (el.type === 'relation') relations.set(el.id, el);
    else if (el.type === 'way' && DRIVEN.has(el.tags?.highway) && !ways.has(el.id)) {
      const P = line(el.geometry); if (!P) continue;
      const way = { id: el.id, P, tags: el.tags }; ways.set(el.id, way);
      for (const k of new Set(P.map(String))) { const a = joined.get(k); a ? a.push(way) : joined.set(k, [way]); }
    }
  }
  const skip = why => { skipped[why] = (skipped[why] || 0) + 1; };
  let used = 0;
  for (const el of [...relations.values()].sort((a, b) => a.id - b.id)) {
    const t = el.tags || {}, kind = t.restriction, role = r => el.members.filter(m => m.role === r), [F, T, V] = ['from', 'to', 'via'].map(role);
    if (!KINDS.includes(kind)) { skip('other kind'); continue; }
    if (Object.keys(t).some(k => LIMITED.test(k)) || CAR.test(t.except || '')) { skip('by hour or vehicle'); continue; }
    if (V.length !== 1 || V[0].type !== 'node') { skip(V.some(m => m.type === 'way') ? 'through a way' : 'member missing or no street'); continue; }
    const from = ways.get(F[0]?.ref), to = ways.get(T[0]?.ref);
    if (F.length !== 1 || T.length !== 1 || !from || !to || !Number.isFinite(V[0].lat)) { skip('member missing or no street'); continue; }
    const at = xz(V[0].lon, V[0].lat), pairs = [];
    for (const a of headings(from, at, -1)) for (const b of headings(to, at, 1)) if (makes(kind, turnBetween(a, b))) pairs.push([a, b]);
    if (!pairs.length) { skip('ways do not make the turn'); continue; }
    const put = (a, b) => rules.push({ x: at[0], z: at[1], in: headingOf(...a), out: headingOf(...b), kind, id: el.id });
    const before = rules.length;
    if (kind.startsWith('no_')) for (const [a, b] of pairs) put(a, b);
    else if (new Set(pairs.map(p => String(p[0]))).size > 1) { skip('unclear approach'); continue; } // from runs through the point both ways
    else {
      const a = pairs[0][0], exits = (joined.get(String(at)) || []).flatMap(w => headings(w, at, 1));
      for (const b of exits) if (!pairs.some(p => p[1][0] * b[0] + p[1][1] * b[1] > SAME)) put(a, b);
    }
    rules.length > before ? used++ : skip('nothing else to forbid');
  }
  return { rules, relations: relations.size, used, skipped };
}
