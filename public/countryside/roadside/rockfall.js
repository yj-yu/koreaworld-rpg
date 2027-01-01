// Fences under cut slopes (낙석방지울타리): a low concrete wall, steel posts and ropes with netting between them, stones that came down behind it, a warning sign.
// ESTIMATED: that every slope of the ground model steeper than about 24 degrees beside a road is a cut with a fence; height of 2.6 m, posts 3 m apart, seven ropes.
import { hash, tint } from '../../nature/kit.js';
import { STEP, along, beside } from './lines.js';
import { bank } from './survey.js';
import { beam, grounded } from './beams.js';
import { signPlace, triangle } from './warning.js';

const REACH = 2; // stations either way
const RISE = 3.2; // metres from the verge to a place 8 m from the road
const GAP = 3;
const OFF = 1.7;
const WALL = .5;
const TOP = 2.6;
const ROPES = [.8, 1.1, 1.4, 1.7, 2, 2.3, 2.52];
const CONCRETE = [.62, .61, .58];
const POST = [.42, .47, .44];
const WIRE = [.52, .54, .54];
const ROCK = [.5, .47, .43];

export function find(env, s) {
  for (const road of s.roads) {
    for (const i of road.at) {
      for (const side of [1, -1]) {
        if (bank(env, road, road.S[i], side) < RISE) continue;
        const line = road.S.slice(Math.max(0, i - REACH), i + REACH + 1);
        if (line.length < REACH * 2 + 1) continue;
        const free = line.filter(p => { const q = beside(p, road.half + OFF, side); return env.free(q.x, q.z, .5); });
        if (free.length < line.length) continue;
        const before = Math.max(0, Math.min(road.S.length - 1, i - side * (REACH + 1))); // where drivers on this side come from
        const { x, z } = road.S[i];
        return { x, z, r: (REACH + 1) * STEP + road.half + 2, half: road.half, side, line, sign: signPlace(env, road, before, side) };
      }
    }
  }
  return null;
}

export function* build(site, env, out) {
  const { far, near } = out;
  const n = Math.round((site.line.length - 1) * STEP / GAP);
  const places = Array.from({ length: n + 1 }, (_, k) => beside(along(site.line, (k - n / 2) * GAP), site.half + OFF, site.side));
  const P = grounded(env, places, .4);
  yield;
  const span = k => P[k]?.[3] && P[k + 1]?.[3];
  for (let k = 0; k < n; k++) {
    if (!span(k)) continue;
    far.at(0, 0, 0);
    near.at(0, 0, 0);
    beam(far, P[k], P[k + 1], { low: -.35, high: WALL, thick: .35 }, tint(CONCRETE, .94 + .1 * hash(k, Math.round(site.x), 3)), [!span(k - 1), !span(k + 1)]);
    const rope = (S, h0, h1) => S.bar([P[k][0], P[k][1] + h0, P[k][2]], [P[k + 1][0], P[k + 1][1] + h1, P[k + 1][2]], .025, .025, 3, WIRE);
    ROPES.forEach((h, i) => rope(i % 3 ? near : far, h, h));
    rope(near, WALL, TOP - .1); // the netting shows as its diagonals
    rope(near, TOP - .1, WALL);
    out.solid((P[k][0] + P[k + 1][0]) / 2, (P[k][2] + P[k + 1][2]) / 2, .5, Math.max(P[k][1], P[k + 1][1]) + TOP);
    yield;
  }
  for (const [k, q] of places.entries()) {
    if (!span(k) && !span(k - 1)) continue;
    far.at(q.x, P[k][1], q.z, q.yaw).box(0, WALL - .05, 0, .13, TOP - WALL + .05, .16, POST);
    const back = beside(along(site.line, (k - n / 2) * GAP + 1.2), site.half + OFF + .7 + hash(k, 5) * .4, site.side);
    const size = .12 + .16 * hash(k, Math.round(site.z), 8);
    near.at(back.x, env.H(back.x, back.z), back.z).rock(0, 0, 0, size * 1.3, size, size, ROCK, { seed: k + 1, sides: 5, rows: 1 });
  }
  if (site.sign && env.free(site.sign.x, site.sign.z, .4)) triangle(env, out, site.sign, 'stones');
}
