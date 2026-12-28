// What rolls or slides down on its own way, one after the other: carts on a luge track, sledges of the alpine coaster, riders on the open slides of a water park. Nothing of
// them stands still anywhere, so nothing has to be taken from the still mesh. They come out of the roof at the top and are gone under the one at the foot.
//   MEASURED: the ways of luge tracks. ESTIMATED: speeds (a cart some 20 km/h on the straight, 13 in a sharp bend), how many are on the way.
import { TYPES } from '../../rides/format.js';
import { framesOfTrack } from '../../rides/coaster/track.js';
import { cart } from '../../rides/luge/shed.js';
import { laid } from '../../rides/luge/chute.js';
import { PAINT, pick } from '../../rides/paint.js';
import { store } from '../../rides/real.js';
import { poolState } from '../../rides/season.js';
import { slideFrames } from '../../rides/water/slide.js';
import { drive, mapped, placesAt, stepsOf } from '../clock.js';
import { planOf } from '../plan.js';
import { gone, ofFrame, on, pose } from '../poses.js';
import { rider, taken } from '../riders.js';
import { even, rowsOf, shifted } from '../way.js';
import { seedOf, whenOpen } from './rides.js';

const { PI, ceil, hypot, max, min, sqrt } = Math;
const LONGEST = 1100;  // metres of a way that is gone down
const ends = s => [s.points[1], s.points.at(-2)];

/** Speeds by the bends: across: m/s2 that one feels at most, most and least in m/s. pulled: m/s with which a chain takes it up where the way rises */
function pace(frames, step, { most, least, across, pulled = 0 }) {
  return frames.map((_, i) => {
    const [a, b] = [frames[max(0, i - 2)], frames[min(frames.length - 1, i + 2)]];
    if (pulled && b.p[1] - a.p[1] > .04 * 4 * step) return pulled;
    const turn = hypot(...a.along.map((v, k) => v - b.along[k])) / (4 * step);
    return max(least, min(most, sqrt(across / max(turn, 1e-4))));
  });
}

/**
 * Many that go down one way: their plan. every: seconds from one to the next; the way is drawn from frames that are counted from origin.
 * open(i): whether step i of the way is there to be seen
 */
export function* descent({ origin, frames, step, every, limit, draws, reach, open = () => true }) {
  const way = yield* even(frames, step);
  yield;
  const { times, all } = drive({ step: way.step, limit: pace(way.frames, way.step, limit), gain: 1.4, brake: 1.6 });
  const count = max(1, ceil(all / every));
  const cycle = count * every;
  const n = way.frames.length;
  const path = yield* mapped(way.frames, 60, (f, i) => {
    const p = ofFrame(f);
    return i < 1 || i > n - 2 || !open(i / (n - 1)) ? gone(p) : p;
  });
  return planOf({
    ...origin, y: 0, yaw: 0, cycle, reach,
    tracks: [{ path, clock: placesAt({ times }, cycle, stepsOf(cycle, .7)) }],
    parts: Array.from({ length: count }, (_, i) => ({ draw: draws[i % draws.length], shift: i / count })),
  });
}

// ---- luge ----

/** Ways down a luge track from its open ends: rows of pieces, each going on into the one that begins where it ends. H: height of the ground */
export function waysDown(list, H) {
  const rows = rowsOf(list, ends).filter(r => !r.closed).map(({ pieces }) => {
    const [a, b] = [ends(pieces[0])[0], ends(pieces.at(-1))[1]];
    const back = H(a.x, a.z) < H(b.x, b.z);
    return { pieces: back ? [...pieces].reverse() : pieces, back, top: back ? b : a, foot: back ? a : b };
  });
  const near = (p, q) => hypot(p.x - q.x, p.z - q.z) < 3;
  const tops = rows.filter(r => !rows.some(o => o !== r && near(o.foot, r.top)));
  return tops.map(first => {
    const way = [];
    let long = 0;
    for (let r = first; r && !way.includes(r) && long < LONGEST;) {
      way.push(r);
      long += r.pieces.reduce((n, p) => n + 2 * p.r, 0);
      const { foot } = r;
      r = rows.find(o => !way.includes(o) && near(foot, o.top));
    }
    return way;
  });
}

const flipped = F => [...F].reverse().map(f => ({ ...f, right: f.right.map(v => -v), along: f.along.map(v => -v) }));

function lugeCart(seed) {
  return (far, near) => {
    for (const S of [far, near]) S.at(0, -.14, 0, -PI / 2);
    cart(far, near, 0, 0, pick(PAINT, seed)[0]);
    for (const S of [far, near]) S.at(0, 0, 0, 0);
    rider(far, near, 0, .34, -.28, seed, { helmet: true, back: .12 });
  };
}

const ways = new WeakMap(); // piece -> machines of the ways that it belongs to
const RING = 1500;

function lugesOf(site, env) {
  const all = store.near(site.x, site.z, RING).filter(s => s.kind === 'chute');
  if (!all.every(s => Number.isFinite(env.H(s.x, s.z)))) return [];
  return waysDown(all, env.H).map(way => {
    const pieces = way.flatMap(r => r.pieces.map(p => ({ p, back: r.back })));
    return { ...along(pieces.map(q => q.p)), key: `luge ${pieces[0].p.k}`, pieces };
  }).filter(w => w.pieces.length > 3);
}

function along(pieces) {
  const [xs, zs] = ['x', 'z'].map(k => pieces.map(p => p[k]));
  const [x, z] = [xs, zs].map(v => Math.round((min(...v) + max(...v)) / 2));
  return { x, z, r: max(...pieces.map(p => hypot(p.x - x, p.z - z) + p.r)) };
}

/** Carts are seen on the pieces of the way that the still mesh has laid: they lie on that very surface */
function luge(w, env) {
  const { pieces, x, z, r } = w;
  const seed = seedOf(pieces[0].p);
  const there = () => pieces.reduce((s, { p }, i) => (p.laid ? s + (i + 1) * 31 % 1009 : s), 0);
  return {
    key: w.key, x, z, r, reach: 150, fine: 24, idle: 'open:0', hush: false, cost: { corners: 1400, parts: 14, texels: 1300 },
    seen: drawn => pieces.some(({ p }) => drawn.has(`rides:${p.k}`)),
    mode: clock => (whenOpen(null, clock) && clock.hour < 18 ? `open:${there()}` : null),
    /** Only other pieces lie there: carts go on as they are */
    alike: () => true,
    * plan() {
      const frames = [];
      const from = [];
      for (const { p, back } of pieces) {
        const F = shifted(p.laid || laid(p, env), p, { x, z });
        (back ? flipped(F) : F).forEach(f => {
          frames.push(f);
          from.push(!!p.laid);
        });
        yield;
      }
      return yield* descent({
        origin: { x, z }, frames, step: 2.8, every: 13, reach: r + 5,
        limit: { most: 5.8, least: 3.4, across: 3 },
        draws: [0, 1, 2, 3].map(k => lugeCart(seed + k)),
        open: t => from[Math.round(t * (from.length - 1))],
      });
    },
  };
}

export function lugesNear(sites, env) {
  const out = new Map();
  for (const s of sites) {
    if (s.kind !== 'chute') continue;
    if (!ways.has(s)) {
      const found = lugesOf(s, env).map(w => luge(w, env));
      if (!found.length) continue;
      for (const s2 of store.near(s.x, s.z, RING)) if (s2.kind === 'chute') ways.set(s2, found);
    }
    for (const m of ways.get(s)) out.set(m.key, m);
  }
  return [...out.values()];
}

// ---- alpine coaster: a sledge for one or two on two tubes. ESTIMATED: which way round it goes ----

function sledge(seed) {
  return (far, near) => {
    far.box(0, .1, 0, .62, .14, 1.3, pick(PAINT, seed)[0], { bottom: true });
    near.box(0, .24, -.5, .5, .4, .08, pick(PAINT, seed)[1]);
    for (const e of [-1, 1]) near.bar([e * .3, .2, .1], [e * .36, .5, .2], .02, .02, 4, [.2, .2, .22]);
    rider(far, near, 0, .24, -.25, seed, { back: .12 });
    if (taken(seed, 9, .3)) rider(far, near, 0, .24, .2, seed + 31, { size: .7, back: .1 });
  };
}

const slopes = new WeakMap();
export function sledgesNear(sites) {
  const out = new Set();
  for (const s of sites) {
    if (s.kind !== 'track' || TYPES[s.type] !== 'alpine') continue;
    if (!slopes.has(s)) {
      const all = store.near(s.x, s.z, 900).filter(o => o.kind === 'track' && o.type === s.type && o.look === s.look);
      const row = rowsOf(all, ends).find(r => r.pieces.includes(s));
      const m = alpine(row.pieces);
      for (const p of row.pieces) slopes.set(p, m);
    }
    out.add(slopes.get(s));
  }
  return [...out];
}

function alpine(pieces) {
  const { x, z, r } = along(pieces);
  const seed = seedOf(pieces[0]);
  // it comes back to where it starts: first straight up on a chain, then the long way down
  const heights = pieces.map(p => p.points[1].y);
  const back = heights.indexOf(max(...heights)) > heights.length / 2;
  return {
    key: `alpine ${pieces[0].k} ${pieces.length}`, x, z, r, reach: 220, fine: 28, idle: 'open', cost: { corners: 1500, parts: 12, texels: 1200 },
    seen: drawn => pieces.some(p => drawn.has(`rides-skyline:${p.k}`)),
    mode: clock => whenOpen(null, clock),
    * plan() {
      const F = [];
      for (const p of pieces) {
        F.push(...shifted(framesOfTrack(p), p, { x, z }).slice(F.length ? 1 : 0));
        yield;
      }
      yield;
      return yield* descent({
        origin: { x, z }, frames: back ? flipped(F) : F, step: 2.6, every: 24, reach: r + 5,
        limit: { most: 8, least: 4, across: 7, pulled: 2 }, draws: [0, 1, 2].map(k => sledge(seed + k)),
      });
    },
  };
}

// ---- water slides ----

/** One lies on the back, feet ahead, over the water that runs down */
const LIES = pose([0, -.44, 0]);

export const slide = {
  reach: 160, fine: 28, idle: 'open', cost: { corners: 130, parts: 2, texels: 110 },
  seen: (site, drawn) => drawn.has(`rides-skyline:${site.k}`),
  mode: (site, clock) => (site.open && poolState(clock.day) === 'open' && whenOpen(null, clock) && clock.hour < 18 ? 'open' : null),
  * plan(site, mode, place, env) {
    const seed = seedOf(site);
    const F = slideFrames(site, env);
    const plan = yield* descent({
      origin: { x: site.x, z: site.z }, frames: F, step: 1.6, every: 11, reach: site.r + 3,
      limit: { most: 6, least: 3, across: 9 },
      draws: [0, 1, 2].map(k => (far, near) => rider(far, near, 0, 0, 0, seed + k, { back: .38 })),
    });
    for (const t of plan.tracks) t.path = t.path.map(p => on(p, { ...LIES, s: p.s }));
    return plan;
  },
};
