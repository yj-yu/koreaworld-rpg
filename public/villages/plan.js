// Where the things of a village stand. Pure rules over a world { free(x, z, r), cover(x, z), H(x, z), road(x, z, r), houses(x, z, r), shops(x, z, r) }, the streamer in the game
// (hamlets.js) and the map files in the tests (scripts/lib/village-world.mjs), so both decide the same.
// A village is a lone bus stop with a certain name (names.js) and FEW to CROWDED small houses round it, among fields (rural). At the road stands its name stone, a little inside the
// village a pavilion or a shade tree, with a low wooden platform (pyeongsang) beside it. Nothing stands on a road, in a building, in a field or in water.
// ESTIMATED: that a village has these things, which of them, and every spot. The name and the houses are those of the map.
import { hash } from '../nature/kit.js';
import { villageName } from './names.js';
import { hung, woodShare } from './season.js';

const { atan2, cos, hypot, max, min, round, sin, PI } = Math;
const REACH = 200; // metres round the stop in which houses count
const FEW = 6; // and so many of them at least, at most CROWDED
const CROWDED = 45;
const FIELD = 11; // class of farmland in the land cover
const SAME = 700; // stops of one name within this are one village
const YARDS = 130; // houses up to here hang things and burn wood
const BARRED = new Set([3, 9, 10, 11]); // water, tidal flat, marsh, farmland
const TALL = 13; // a building of four storeys: no village
const SHOPS = 3; // named shops within 160 m: more make a high street
const HALL = 1400; // square metres: a factory or a large shop, no village

/** Stops that stand for a village, one each: [{ x, z, tx, tz, name }]. stops: scene.userData.xs of the game, v marks the lone ones */
export function villagesOf(stops) {
  const out = [];
  for (const s of stops) {
    const name = s.v && villageName(s.name);
    if (!name) continue;
    const twin = out.find(o => o.name === name && hypot(o.x - s.x, o.z - s.z) < SAME);
    if (!twin) out.push({ x: s.x, z: s.z, tx: s.tx, tz: s.tz, name });
    // the same one of a pair wherever the player comes from
    else if (s.x - s.z < twin.x - twin.z) Object.assign(twin, { x: s.x, z: s.z, tx: s.tx, tz: s.tz });
  }
  return out;
}

/** A round place of radius r is free, off the fields and nearly level */
export function clear(world, x, z, r) {
  if (!world.free(x, z, r)) return false;
  let lo = Infinity;
  let hi = -Infinity;
  for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) {
    if (BARRED.has(world.cover(x + a, z + b))) return false;
    const y = world.H(x + a, z + b);
    lo = min(lo, y);
    hi = max(hi, y);
  }
  return hi - lo < .25 + r * .16;
}

/** The longest wall of a house on its sunny or its shady side with free ground in front, `off` metres from it and 2 * half long: { x, z, yaw } or null */
export function wallOf(world, house, sunny, off, half) {
  const P = house.pts;
  let turn = 0;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) turn += P[j] * P[i + 1] - P[i] * P[j + 1];
  const s = turn > 0 ? 1 : -1;
  let best = null;
  let most = half * 2 + .6;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const dx = P[i] - P[j];
    const dz = P[i + 1] - P[j + 1];
    const long = hypot(dx, dz);
    const nx = s * dz / long;
    const nz = -s * dx / long; // +z is south
    if (long < most || (sunny ? nz < .25 : nz > .25)) continue;
    const x = (P[i] + P[j]) / 2 + nx * off;
    const z = (P[i + 1] + P[j + 1]) / 2 + nz * off;
    if (![-half, 0, half].every(t => clear(world, x + dx / long * t, z + dz / long * t, .35))) continue;
    most = long;
    best = { x, z, yaw: atan2(nx, nz) };
  }
  return best;
}

/** Whether the houses round a stop are a village in the fields and not a quarter of a town: fields or woods on most sides, few and small buildings */
export function rural(world, x, z, all, homes) {
  if (homes.length < FEW || homes.length > CROWDED || all.length - homes.length > homes.length * .35) return false;
  if (all.some(h => h.tall > TALL || h.area > HALL) || world.shops(x, z, 160) > SHOPS) return false;
  let field = 0;
  let green = 0;
  for (let i = 0; i < 36; i++) {
    const q = [130, 220, 320][i % 3];
    const c = world.cover(x + cos(i * PI / 6) * q, z + sin(i * PI / 6) * q);
    if (c === FIELD) field++;
    if (c === FIELD || c === 1 || c === 2) green++;
  }
  return field >= 9 && green >= 23;
}

/** Everything of one village: [{ kind, x, z, yaw, ... }], empty where there is none. A generator: it yields between small steps */
export function* planVillage(world, stop, season) {
  const roll = k => hash(round(stop.x), round(stop.z), k);
  const all = world.houses(stop.x, stop.z, REACH);
  const homes = all.filter(h => h.area > 35 && h.area < 260 && h.tall < 9);
  if (!rural(world, stop.x, stop.z, all, homes)) return [];
  yield;
  const items = [];
  const taken = [];
  const put = (item, r) => {
    taken.push([item.x, item.z, r]);
    items.push(item);
  };
  const open = (x, z, r) => taken.every(([a, b, q]) => hypot(a - x, b - z) > q + r) && clear(world, x, z, r);

  // the stone on the verge, its face to the road. (-tz, tx) points from the road to the stop
  const l = hypot(stop.tx, stop.tz) || 1;
  const [ux, uz] = [stop.tx / l, stop.tz / l];
  search: for (const off of [.6, 1.6, 2.8, 4.2]) {
    for (let s = 8; s <= 44; s += 4) {
      for (const e of roll(1) < .5 ? [1, -1] : [-1, 1]) {
        const x = stop.x + ux * s * e - uz * off;
        const z = stop.z + uz * s * e + ux * off;
        if (!open(x, z, 1.15)) continue;
        put({ kind: 'stone', x, z, yaw: atan2(uz, -ux), name: stop.name, r: 1.15 }, 1.15);
        break search;
      }
    }
    yield;
  }

  // the resting place, on the way from the stop to the middle of the houses, beside a lane
  const mx = homes.reduce((s, h) => s + h.x, 0) / homes.length;
  const mz = homes.reduce((s, h) => s + h.z, 0) / homes.length;
  const px = stop.x + (mx - stop.x) * .45;
  const pz = stop.z + (mz - stop.z) * .45;
  const shade = roll(2) < .45; // a tree instead of a pavilion
  const room = shade ? 3.4 : 2.9;
  // on grass or bare soil if there is any, or else in a yard of concrete
  rest: for (const soft of [true, false]) for (let q = 0; q <= 76; q += 4) {
    const n = max(1, round(q * PI / 6));
    for (let i = 0; i < n; i++) {
      const a = i / n * 2 * PI + roll(3) * 6;
      const x = px + cos(a) * q;
      const z = pz + sin(a) * q;
      if (soft && world.cover(x, z) !== 2 && world.cover(x, z) !== 12) continue;
      if (!open(x, z, room)) continue;
      const way = world.road(x, z, 16);
      if (!way) continue;
      const yaw = atan2(way.x - x, way.z - z);
      put({ kind: shade ? 'shade' : roll(4) < .5 ? 'hexagon' : 'square', x, z, yaw, r: room }, room);
      break rest;
    }
    yield;
  }
  const rest = items.find(o => o.kind !== 'stone');
  if (rest) {
    // under the crown of the tree, or a step from the pavilion
    for (let i = 0; i < 10; i++) {
      const a = rest.yaw + (i & 1 ? 1 : -1) * (1.2 + (i >> 1) * .35);
      const q = shade ? 2.4 : 5;
      const x = rest.x + sin(a) * q;
      const z = rest.z + cos(a) * q;
      if (!(shade ? clear(world, x, z, 1.45) : open(x, z, 1.45))) continue;
      put({ kind: 'platform', x, z, yaw: a + PI / 2, r: 1.45 }, 1.45);
      break;
    }
  }
  yield;

  for (const h of homes) {
    if (hypot(h.x - stop.x, h.z - stop.z) > YARDS) continue;
    const draw = k => hash(round(h.x), round(h.z), k);
    const what = hung(draw(5), season.shares);
    if (what) {
      const w = wallOf(world, h, true, .85, 1.5);
      if (w && open(w.x, w.z, .4)) put({ kind: what, ...w, r: 1.6 }, 1.6);
    }
    yield;
    if (draw(6) < woodShare(season.county)) {
      const w = wallOf(world, h, false, .85, 1.3);
      if (w && open(w.x, w.z, .4)) put({ kind: 'stove', ...w, top: h.tall, r: 1.5 }, 1.5);
    }
    yield;
  }
  return items;
}
