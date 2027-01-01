// What lies in a water park: the pools of the map where it has them, others of the usual shapes on level free ground, slides from a tower into a pool of their own,
// loungers along the pools. All but the mapped outlines is ESTIMATED.
import { POOLS } from '../../../../public/grounds/rides/format.js';
import { BORE } from '../../../../public/grounds/rides/water/slide.js';
import { isFree } from '../clear.mjs';
import { gateOf, spots } from '../pits/plot.mjs';
import { area, centroid, placer, smallestRect } from '../shapes.mjs';
import { soften } from '../../../../public/grounds/golf/surface.js';
import { thing } from './park.mjs';

const TURN = 2 * Math.PI;
const FALL = 4.6;      // metres that the ground of the game may fall under a mapped pool: it stands on a terrace as high as that
const COVERED = .2;    // share of it that buildings of the game may stand on: its edge goes back before them
const NAMES = [[/파도|웨이브|서핑/, 'wave'], [/리버/, 'river'], [/키즈|패밀리|플렉스/, 'paddling']]; // words in the names of mapped pools
const POINTS = 26;
const ROW = 16.8;      // metres of loungers side by side

const what = name => POOLS.indexOf(NAMES.find(([word]) => word.test(name || ''))?.[1] || 'pool');

/** An outline drawn back to where no building, road or rail of the game stands, or null where they have too much of it */
function drawnBack(P, isFree) {
  const [x, z] = centroid(P);
  const at = (p, t) => [x + (p[0] - x) * t, z + (p[1] - z) * t];
  const inner = P.flatMap(p => [.3, .6, .9].map(t => at(p, t)));
  if (inner.filter(p => !isFree(...p)).length > COVERED * inner.length) return null;
  let share = P.map(() => 1);
  for (let step = 0; step < 14; step++) {
    const Q = P.map((p, i) => at(p, share[i]));
    const bad = Q.map((p, i) => {
      const q = Q[(i + 1) % Q.length];
      const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2));
      return Array.from({ length: n + 1 }, (_, k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]).some(o => !isFree(...o));
    });
    if (!bad.some(Boolean)) return Q;
    share = share.map((t, i) => (bad[i] || bad.at(i - 1) ? t * .93 : t));
  }
  return null;
}

const pool = (P, kind, look, deep) => {
  const [x, z] = centroid(P).map(v => Math.round(v * 10) / 10);
  return { kind: 'pool', x, z, what: kind, look, deep: deep ? 1 : 0, points: P.map(p => ({ x: p[0], z: p[1] })) };
};

/** Highest and lowest ground on an outline and halfway to its middle */
function groundOf(P, relief) {
  const [x, z] = centroid(P);
  const h = P.flatMap(p => [relief.at(...p), relief.at((p[0] + x) / 2, (p[1] + z) / 2)]);
  return [Math.min(...h), Math.max(...h)];
}

// outlines of pools that are not in the map, in metres round the middle
const SHAPES = {
  // a fan: waves run from the narrow end to the beach
  wave: (l, w) => [[-l / 2, -w * .32], [-l / 2, w * .32], [l * .15, w * .5], [l * .42, w * .48], [l / 2, w * .2], [l / 2, -w * .2], [l * .42, -w * .48], [l * .15, -w * .5]],
  pool: (l, w) => soften([[-l / 2, -w * .3], [-l * .2, -w / 2], [l * .2, -w * .4], [l / 2, -w * .1], [l * .45, w * .4], [0, w / 2], [-l * .4, w * .35]], 14),
  paddling: (l, w) => Array.from({ length: 14 }, (_, i) => [l / 2 * Math.cos(i / 14 * TURN), w / 2 * Math.sin(i / 14 * TURN)]),
  landing: (l, w) => [[-l / 2, -w / 2], [l / 2, -w / 2], [l / 2, w / 2], [-l / 2, w / 2]],
};
// [shape, long, wide, metres of fall], by the size of the park
const POOLS_OF = [
  [['paddling', 16, 12, 1], ['paddling', 10, 8, 1], ['paddling', 7, 5, 1.2]], // the first one that fits
  [['pool', 26, 15, 1.4], ['paddling', 14, 11, 1]],
  [['wave', 44, 26, 1.8], ['pool', 24, 14, 1.4], ['paddling', 15, 12, 1.1]],
  [['wave', 62, 36, 2.2], ['pool', 28, 16, 1.5], ['paddling', 18, 14, 1.2], ['pool', 22, 13, 1.3]],
];
const TOWERS = [[], [8], [8, 11], [9, 12, 14]]; // metres of height

/** A river 4 m wide round an island. It is one outline, open where a footbridge leads over it */
function river(l, w) {
  const n = 22;
  const ring = off => Array.from({ length: n + 1 }, (_, i) => {
    const t = (.012 + .976 * i / n) * TURN;
    const k = 1 + .07 * Math.cos(3 * t);
    return [(l / 2 - off) * Math.cos(t) * k, (w / 2 - off) * Math.sin(t) * k];
  });
  return [...ring(0), ...ring(4).reverse()];
}

/** The ways of slides from the platform at the tower to the landing pool. u from the tower to the pool. Each: { open, look, points: [{ u, v, y, down }] } */
export function waysDown(high, count, seed) {
  const out = [];
  for (let k = 0; k < count; k++) {
    const e = k - (count - 1) / 2;
    const reach = high * 1.9 + 7;            // metres from the platform to the water, straight on
    const swing = k % 2 ? 5.5 : 3.4;         // metres to the side that the bends go
    const turns = k % 2 ? 2 : 3;
    const P = [];
    const n = 20;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const v = e * 3 + Math.sin(t * turns * TURN / 2) * swing * Math.sin(Math.PI * Math.min(1, t * 1.15)) * (e < 0 || (!e && seed % 2) ? -1 : 1);
      // steeper at first, level at the end
      const y = (high + BORE + .15) * (1 - t) ** 1.25 * (1 - .12 * Math.sin(Math.PI * t)) + BORE + .3;
      P.push({ u: reach * t, v, y, down: t });
    }
    out.push({ open: (seed + k) % 3 ? 1 : 0, look: (seed + 2 * k) % 16, points: P });
  }
  return out;
}

/** Tower, slides and landing pool as one group round a place; u runs down from the tower */
function slides(x, z, yaw, high, seed) {
  const at = placer({ x, z, yaw });
  const count = high > 10 ? 3 : 2;
  const reach = high * 1.9 + 7;
  const long = reach + 16; // the whole group
  const base = -long / 2 + 5;
  const place = (u, v) => at(base + u, v);
  const [tx, tz] = place(-3.6, 0);
  const landing = SHAPES.landing(9, count * 3 + 4).map(([u, v]) => place(reach + 3.2 + u, v));
  const ways = waysDown(high, count, seed).map(w => ({ ...w, points: w.points.map(p => ({ ...p, at: place(p.u, p.v) })) }));
  return {
    room: { x, z, yaw, w: long, d: count * 3 + 14 },
    // the platform looks along u: the frame of the tower has its front at +v
    tower: thing('tower', Math.round(tx * 10) / 10, Math.round(tz * 10) / 10, (yaw + TURN / 4) % TURN, { high, look: seed % 16 }),
    landing, ways,
  };
}

/** Things of a water park, or of a paddling place (size 0) */
export function waterPark({ plot, size, seed, mapped = [], wide = true }) {
  const out = [];
  const taken = []; // outlines
  const count = { mapped: 0, steep: 0, 'on a building': 0 };
  const ring = plot.ring;
  const gate = gateOf(ring);
  const [mx, mz] = centroid(ring);
  for (const { points, name } of mapped) {
    const P = drawnBack(points.length > POINTS ? thinRing(points, POINTS) : points, (x, z) => isFree(x, z, 1.3));
    if (!P) {
      count['on a building']++;
      continue;
    }
    const [low, high] = groundOf(P, plot.relief);
    if (!(high - low <= FALL)) {
      count.steep++;
      continue;
    }
    count.mapped++;
    taken.push(P);
    out.push(pool(P, what(name), seed % 16, high - low > 1));
  }
  for (const P of taken) {
    const r = smallestRect(P);
    plot.take({ x: r.x, z: r.z, yaw: r.yaw, w: r.long + 2.6, d: r.wide + 2.6 });
  }
  const from = taken.length ? { x: centroid(taken[0])[0], z: centroid(taken[0])[1] } : gate || { x: mx, z: mz };
  const list = spots(ring, from, { step: 6, most: 900 });
  const base = smallestRect(ring).yaw;
  const yaws = [0, 1, 2, 3].map(k => (base + k * TURN / 4) % TURN);
  const find = (w, d, level) => {
    for (const p of list) for (const yaw of yaws) if (plot.fits([{ x: p.x, z: p.z, yaw, w, d }], { level })) return { x: p.x, z: p.z, yaw, w, d };
    return null;
  };
  if (!taken.length) {
    POOLS_OF[size].forEach(([shape, l, w, fall], k) => {
      const b = find(l + 5, w + 5, fall);
      if (!b || (!size && taken.length)) return;
      plot.take(b);
      const P = SHAPES[shape](l, w).map(p => placer(b)(...p));
      taken.push(P);
      out.push(pool(P, POOLS.indexOf(shape), (seed + k) % 16, plot.fall(b) > 1));
      if (shape === 'paddling' && l > 12 && wide) {
        const p = thing('play', Math.round(b.x * 10) / 10, Math.round(b.z * 10) / 10, b.yaw, { look: (seed + 5) % 16 });
        out.push(p);
      }
    });
    if (size === 3) {
      const b = find(58, 34, 2);
      if (b) {
        plot.take(b);
        out.push(pool(river(52, 28).map(p => placer(b)(...p)), POOLS.indexOf('river'), seed % 16, plot.fall(b) > 1));
      }
    }
  }
  for (const [k, high] of TOWERS[size].entries()) {
    for (const p of list) {
      const group = yaws.map(yaw => slides(p.x, p.z, yaw, high, seed + k)).find(g => plot.fits([g.room], { level: 3.4 }));
      if (!group) continue;
      plot.take(group.room);
      out.push(group.tower, pool(group.landing, 0, seed % 16, false));
      for (const w of group.ways) {
        const points = w.points.map(q => ({ x: q.at[0], z: q.at[1], y: q.y, down: q.down }));
        const [xs, zs] = ['x', 'z'].map(a => points.map(q => q[a]));
        out.push({ kind: 'slide', look: w.look, open: w.open, points, x: Math.round((Math.min(...xs) + Math.max(...xs)) * 5) / 10, z: Math.round((Math.min(...zs) + Math.max(...zs)) * 5) / 10 });
      }
      break;
    }
  }
  // loungers along the long sides of the pools
  let rows = 0;
  for (const P of taken) {
    const r = smallestRect(P);
    const long = Math.min(ROW, Math.floor(r.long * .8 / 2.8) * 2.8);
    for (const [e, side] of r.long > 2.4 * ROW ? [[1, -.6], [-1, -.6], [1, .6], [-1, .6]] : [[1, 0], [-1, 0]]) {
      const [x, z] = placer(r)(side * ROW, e * (r.wide / 2 + 4));
      const t = thing('shades', Math.round(x * 10) / 10, Math.round(z * 10) / 10, (r.yaw + (e > 0 ? TURN / 2 : 0)) % TURN, { long, look: (seed + rows) % 16 });
      if (long < 5 || rows >= 2 + 2 * size || !plot.fits([t], { level: 2 })) continue;
      plot.take(t);
      out.push(t);
      rows++;
    }
  }
  return { things: out, count };
}

/** An outline with fewer points: those that change it least go */
function thinRing(P, most) {
  const out = [...P];
  while (out.length > most) {
    let [least, at] = [Infinity, 0];
    out.forEach((p, i) => {
      const [a, b] = [out.at(i - 1), out[(i + 1) % out.length]];
      const t = Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));
      if (t < least) [least, at] = [t, i];
    });
    out.splice(at, 1);
  }
  return out;
}
