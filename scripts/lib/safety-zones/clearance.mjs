// Which surveyed zones can lie in the game. The survey itself keeps lanes and crossings off a zone, but the game's roads come
// from another map: a zone must touch their asphalt, on the ground, and no car of the game may be sent across it.
import { inside, box } from './rings.mjs';
import { stays } from '../../../public/structs/roundabouts/cut.js';
const { hypot, min, max, floor, ceil, abs, sqrt } = Math;

const span = (ax, az, bx, bz, x, z) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = l ? max(0, min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0; return [hypot(x - ax - dx * t, z - az - dz * t), dx, dz, t]; };
export const edgeDistance = (P, x, z) => { let d = Infinity; for (let i = 0, j = P.length - 1; i < P.length; j = i++) d = min(d, span(...P[j], ...P[i], x, z)[0]); return d; };

// Points of the area on a grid of up to 160 cells.
export function samples(zone) {
  const [x0, z0, x1, z1] = box(zone.P), s = max(.5, sqrt((x1 - x0) * (z1 - z0) / 160)), out = [];
  for (let x = x0 + s / 2; x < x1; x += s) for (let z = z0 + s / 2; z < z1; z += s) if (inside(zone.P, x, z)) out.push([x, z]);
  return out.length ? out : [[zone.x, zone.z]];
}

// Survey against survey: the level of the lanes around, a lane or a crossing through the zone.
export function surveyReason(zone, { links, walks }) {
  let near = Infinity, ground = null, through = 0;
  const seen = new Set(), [x0, z0, x1, z1] = box(zone.P), reach = hypot(x1 - x0, z1 - z0) / 2 + 14;
  for (const s of links.near(zone.x, zone.z, reach)) {
    if (seen.has(s)) continue; seen.add(s);
    const x = (s[0] + s[2]) / 2, z = (s[1] + s[3]) / 2, d = edgeDistance(zone.P, x, z);
    if (d < near) { near = d; ground = s[4]; }
    if (s[4] && d > .5 && inside(zone.P, x, z)) through += hypot(s[2] - s[0], s[3] - s[1]);
  }
  if (near > 12) return 'no lane';
  if (!ground) return 'level';
  if (through > 3) return 'lane';
  const pts = samples(zone); let on = 0;
  for (const p of pts) for (const w of walks.near(zone.x, zone.z, reach + 20)) if (inside(w, ...p)) { on++; break; }
  return on > .12 * pts.length ? 'crossing' : null;
}

// Where cars of the game drive on a road: on the surveyed lanes that lie along it (hd-traffic.js centres), else on evenly
// spaced lanes of the drawn width. Only the second kind can cross a zone.
const LANE = 3.2, ROOM = .4; // a car may brush the border with its side, no more
export function estimatedLanes(road, links) {
  const out = [], { pts: p } = road, w = road.w10 / 10, one = !!(road.fl & 2);
  for (let i = 2; i < p.length; i += 2) {
    const [ax, az, bx, bz] = p.slice(i - 2, i + 2), l = hypot(bx - ax, bz - az), n = ceil(l / 3); if (!l) continue;
    const ux = (bx - ax) / l, uz = (bz - az) / l;
    for (let k = 0; k < n; k++) for (const way of one ? [1] : [1, -1]) {
      const t = l * (k + .5) / n, x = ax + ux * t, z = az + uz * t, dx = way * ux, dz = way * uz, off = one ? 0 : w / 4, cx = x - dz * off, cz = z + dx * off;
      const reach = min(7, w * (one ? .5 : .25) + 1); let known = false;
      for (const s of links.near(cx, cz, 14)) { if (!s[4]) continue; const lx = s[2] - s[0], lz = s[3] - s[1], q = hypot(lx, lz); if (q && (lx * dx + lz * dz) / q > .94 && span(...s.slice(0, 4), cx, cz)[0] < reach) { known = true; break; } }
      if (known) continue;
      const room = one ? w : w / 2, lanes = max(1, floor(room / LANE + .35)), first = one ? -w / 2 : 0;
      for (let j = 0; j < lanes; j++) { const o = first + room * (j + .5) / lanes; out.push([x - dz * o, z + dx * o]); }
    }
  }
  return out;
}

// Survey against the game's roads. cover: share of the area on drawn asphalt, touch: share of its edge within 2 m of it.
export function roadFit(zone, roads, links) {
  const ground = [], [x0, z0, x1, z1] = box(zone.P);
  for (const r of roads) {
    if (r.c > 4) continue; const h = r.w10 / 20, p = r.pts; let hit = false;
    for (let i = 2; i < p.length && !hit; i += 2) hit = min(p[i - 2], p[i]) < x1 + h + 3 && max(p[i - 2], p[i]) > x0 - h - 3 && min(p[i - 1], p[i + 1]) < z1 + h + 3 && max(p[i - 1], p[i + 1]) > z0 - h - 3;
    if (hit) ground.push(r);
  }
  const off = (x, z, list) => { let d = Infinity; for (const { pts: p, w10 } of list) for (let i = 2; i < p.length; i += 2) d = min(d, span(p[i - 2], p[i - 1], p[i], p[i + 1], x, z)[0] - w10 / 20); return d; };
  const flat = ground.filter(r => !stays(r.fl)), low = ground.filter(r => stays(r.fl) && !(r.fl & 1)), pts = samples(zone);
  const cover = pts.filter(q => off(...q, flat) < 0).length / pts.length, rim = [];
  zone.P.forEach(([ax, az], i) => { const [bx, bz] = zone.P[(i + 1) % zone.P.length], n = ceil(hypot(bx - ax, bz - az) / 2); for (let k = 0; k < n; k++) rim.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]); });
  const touch = rim.filter(q => off(...q, flat) < 2).length / rim.length;
  let why = null;
  if (cover < .3 && touch < .6) why = 'off the roads';
  else if (pts.some(q => off(...q, low) < 0)) why = 'level';
  else if (flat.some(r => estimatedLanes(r, links).filter(([x, z]) => x > x0 - ROOM && x < x1 + ROOM && z > z0 - ROOM && z < z1 + ROOM && (inside(zone.P, x, z) || edgeDistance(zone.P, x, z) < ROOM)).length > 1)) why = 'driven';
  return { cover, touch, why };
}
