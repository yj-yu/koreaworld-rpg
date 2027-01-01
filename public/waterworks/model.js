// Puts one work together from its figures and the ground of the map: which body, which spillway, what stands beside it, and what can be walked on or not.
//   build() is a generator that works in small steps; it touches neither the page nor the scene.
import { maker } from '../industry/kit.js';
import { tint } from '../nature/kit.js';
import { chute } from './chute.js';
import { crestTop, walkway } from './crest.js';
import { HALF as ROCK, embankment, rockFace, slopeBlocks } from './embankment.js';
import { flowOf } from './flow.js';
import { leaf } from './gates.js';
import { HALF as WALL, gravity, wallFace } from './gravity.js';
import { hallPlace, hallSize, intakeTower, powerHouse, switchyard } from './house.js';
import { CONC, STEEL } from './palette.js';
import { booth } from './stamps.js';
import { waterLevel } from './fit.js';
import { weir } from './weir.js';

const { max, min, ceil, atan2, abs } = Math;
const RIVER = { weir: 1, barrage: 1 };
const concrete = { gravity: 1, arch: 1 };

/** Outlets of a dam whose model already stands: equal bays over the floor of its spillway */
function bays({ fit, axis, work }) {
  const rows = work.chute.map(([d, a, b]) => [d, a + work.len / 2, b + work.len / 2]);
  const [[, a, b]] = rows;
  const sill = work.sill ? fit.level(work.sill) : fit.down + 2.5;
  const path = [];
  let y = sill;
  const add = (d, p, q) => {
    y = min(y, max(fit.ground((p + q) / 2, d) + 1.1, y - 6));
    path.push([d, y, (p + q - a - b) / 2, (q - p) / (b - a)]);
  };
  for (let i = 0; i + 1 < rows.length; i++) {
    const [r, next] = [rows[i], rows[i + 1]];
    const steps = ceil((next[0] - r[0]) / 14);
    for (let k = 0; k < steps; k++) add(...r.map((v, j) => v + (next[j] - v) * k / steps));
  }
  add(...rows.at(-1));
  const [{ h = 8 }] = work.gates;
  const n = work.gates.reduce((sum, g) => sum + g.n, 0);
  const w = (b - a) / n;
  return { outlets: Array.from({ length: n }, (_, i) => ({ s: a + (i + .5) * w, w: w - 2, full: h, h, sill, d: 0, path, kind: null })) };
}

function* dam(S, ctx) {
  const { fit, axis, work } = ctx;
  if (work.body) return bays(ctx);
  ctx.rock = concrete[work.type] ? null : rockFace(fit, axis, work.type);
  ctx.body = concrete[work.type] || work.type === 'composite' ? wallFace(fit, axis) : null;
  if (concrete[work.type]) return { outlets: yield* gravity(S, ctx) };
  if (work.type === 'composite') {
    ctx.from = axis.L * .45;
    yield* embankment(S, { ...ctx, from: 0, to: ctx.from });
    return { outlets: yield* gravity(S, ctx), stretch: [0, ctx.from] };
  }
  yield* embankment(S, ctx);
  if (work.spill === 'none') return { outlets: [], stretch: [0, axis.L] };
  return { outlets: yield* chute(S, ctx), stretch: [0, axis.L] };
}

/** The power house with its yard and the intake tower of a dam. Returns footprints and the mouth of the tailrace */
function* surroundings(S, { fit, axis, work, rock, body }, outlets) {
  const blocks = [];
  let tail = null;
  if (work.mw >= 1) {
    const [w, l, h] = hallSize(work.mw);
    const taken = outlets.length ? [[outlets[0].s - outlets[0].w - 6, outlets.at(-1).s + outlets.at(-1).w + 6]] : [];
    const at = hallPlace(fit, axis, w, l, taken, (body || rock).toe);
    if (at) {
      powerHouse(S, axis, at, w, l, h);
      if (work.mw > 10) switchyard(S, axis, at, w, work.mw > 100 ? 3 : 2);
      const { s, d } = at;
      blocks.push({ pts: [[-w / 2, 0], [w / 2, 0], [w / 2, l], [-w / 2, l]].map(([a, b]) => axis.world(s + a, d + b)), top: at.y + h });
      tail = { s, d: d + l, w: w * .7 };
    }
    yield;
  }
  if (work.use !== 'run' && work.use !== 'flood') {
    const taken = outlets.length ? (outlets[0].s + outlets.at(-1).s) / 2 : axis.L;
    intakeTower(S, axis, fit, axis.L * (taken > axis.L / 2 ? .22 : .78), concrete[work.type] ? 16 : 30);
  }
  return { blocks, tail };
}

/** Footprint of a concrete body for walkers: strips along the crest */
function wallBlocks(fit, axis, body, from = 0) {
  const n = ceil((axis.L - from) / 40);
  return Array.from({ length: n }, (_, i) => {
    const [a, b] = [from + (axis.L - from) * i / n, from + (axis.L - from) * (i + 1) / n];
    const deep = max(WALL + 1, min(body.toe(a), body.toe(b)));
    return { pts: [axis.world(a, WALL), axis.world(b, WALL), axis.world(b, deep), axis.world(a, deep)], top: fit.crest - 4 };
  });
}

/** Post of the notice board and, where a cycle route passes, the stamp booth. spot: { x, z, y, yaw } relative to the middle */
function furniture(S, { sign, stamp }) {
  if (sign) {
    S.at(sign.x, sign.y, sign.z, sign.yaw);
    for (const e of [-1.05, 1.05]) S.box(e, -.5, -.05, .12, 2.9, .12, STEEL);
    S.box(0, .75, -.06, 2.2, 1.6, .08, tint(CONC, .6), { bottom: true });
  }
  if (stamp) booth(S.at(stamp.x, stamp.y, stamp.z, stamp.yaw));
}

/** ctx: { work, axis, fit, seed, low, spots, env: { H, cover } }. Returns everything the scene needs */
export function* build(ctx) {
  const { work, axis, fit, low, spots, env } = ctx;
  const S = maker();
  const river = !!RIVER[work.type];
  const half = concrete[work.type] ? WALL : ROCK;
  let made;
  let y = 0;
  let ways = [];
  let blocks = [];
  let tail = null;
  if (river) {
    y = waterLevel(axis, env.H, env.cover, -1, 0, 260) ?? fit.up;
    made = yield* weir(S, { ...ctx, y });
    const { deck, plan } = made;
    if (deck) ways = walkway(fit, axis, deck.width / 2, deck.y, { ramp: 40 });
    blocks = made.outlets.map(g => pierBlock(axis, g.s - g.w / 2 - plan.pier / 2, plan.pier / 2, y + 6));
    if (plan.hall) blocks.push(pierBlock(axis, plan.hall.s, plan.hall.w / 2, y + 4.5));
  } else {
    made = yield* dam(S, ctx);
    if (!work.body) {
      yield* crestTop(S, { ...ctx, half, from: 0 });
      if (fit.road === null) ways = walkway(fit, axis, half);
      blocks = made.stretch ? slopeBlocks(fit, axis, ctx.rock, ...made.stretch) : [];
      if (concrete[work.type] || work.type === 'composite') blocks.push(...wallBlocks(fit, axis, ctx.body, ctx.from));
      const more = yield* surroundings(S, ctx, made.outlets);
      blocks.push(...more.blocks);
      ({ tail } = more);
    }
  }
  furniture(S, spots);
  yield;
  const { outlets } = made;
  const flow = flowOf(axis, {
    outlets, river, y, down: river ? y : fit.down,
    pool: (x, z) => max(river ? y : -Infinity, env.H(x + axis.mid[0], z + axis.mid[1])) + .12,
    steady: river && !work.open ? made.plan.fixed : [],
  });
  if (tail && outlets.length < 24) flow.foam(axis, (x, z) => env.H(x + axis.mid[0], z + axis.mid[1]) + .12, { ...tail, down: 40, slot: outlets.length });
  if (spots.sign) { const b = spots.sign; flow.board(b.x + Math.sin(b.yaw) * .02, b.y + .79, b.z + Math.cos(b.yaw) * .02, b.yaw, 2.02, 1.515); }
  const shapes = new Map();
  const leaves = [];
  for (const o of outlets) {
    if (!o.kind) continue;
    const key = [o.kind, o.w.toFixed(1), o.h.toFixed(1)].join();
    if (!shapes.has(key)) { shapes.set(key, leaf(o.kind, o.w, o.h, low)); yield; }
    const [x, z] = axis.world(o.s, o.d);
    leaves.push({ g: shapes.get(key), x, y: o.sill, z, yaw: axis.yaw(o.s), kind: o.kind, h: o.h });
  }
  return { body: S.end(), leaves, outlets, flow, ways, blocks, tail: !!tail };
}
function pierBlock(axis, s, w, top) {
  return { pts: [axis.world(s - w, -9), axis.world(s + w, -9), axis.world(s + w, 9), axis.world(s - w, 9)], top };
}

/** Looks for level free ground near an end of the crest: { x, y, z, yaw } relative to the middle, or null. The face of what stands there looks away from the work */
export function findSpot(axis, H, free, { from = 7, to = 90, avoid = null, first = 0 } = {}) {
  const ends = first ? [axis.L, 0] : [0, axis.L];
  for (let r = from; r < to; r += 4) for (const s of ends) for (let k = 0; k < 9; k++) {
    const a = (k - 4) / 4 * 1.5;
    const p = axis.world(s + (s ? 1 : -1) * r * Math.cos(a), r * Math.sin(a));
    const y = H(...p);
    const [x, z] = [p[0] - axis.mid[0], p[1] - axis.mid[1]];
    if (avoid && Math.hypot(avoid.x - x, avoid.z - z) < 4) continue;
    if ([[2, 0], [-2, 0], [0, 2], [0, -2]].some(([i, j]) => abs(H(p[0] + i, p[1] + j) - y) > .7) || !free(...p)) continue;
    return { x, y, z, yaw: atan2(x, z) };
  }
  return null;
}
/** Where the hills leave no level ground: on the crest itself, against the wave wall, looking across it. k: places from the end */
export function crestSpot(work, axis, fit, k = 0) {
  if (RIVER[work.type] || work.body || fit.road !== null) return null;
  const s = 14 + k * 5;
  const [x, z] = axis.local(s, -(concrete[work.type] ? WALL : ROCK) + 1.4);
  return { x, y: fit.crest, z, yaw: axis.yaw(s) };
}
