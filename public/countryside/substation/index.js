// Electric substations outside Seoul, at places that OpenStreetMap maps or that the overhead lines show (scripts/bake-substations.mjs, public/data/country/substations.json).
// A theme of public/countryside/index.js: all of it goes into the one shared mesh there, so it costs no draw call. The wires of the last span belong to public/props-ext/power-yards.js.
//   plan.js sizes, records, level   layout.js what stands where   steel.js gantries   apparatus.js switchgear in the open   transformer.js   halls.js   enclosure.js ground, fence, gate
// Every unit of a yard has its own level by distance: 0 outline, 1 whole shape, 2 details; the mesh of the fence exists only close by.
// ESTIMATED: see plan.js and layout.js. A yard whose ground falls more than RELIEF gets nothing, and its lines keep their pylons.
import { EDGE, decode, equipment, levelOf, sizeOf, world } from './plan.js';
import { layout } from './layout.js';
import { bay, bus, BUS } from './apparatus.js';
import { mast, portal } from './steel.js';
import { leads, transformer } from './transformer.js';
import * as halls from './halls.js';
import { fence, gate, ground, solids } from './enclosure.js';

export const id = 'substation';
export const R = 1900;
export const follows = 's'; // every key: a unit that changed its level, or a yard whose ground arrived late, is taken away
export const NEAR = { bay: [240, 16], bus: [240, 12], transformer: [260, 26], control: [420, 30], switchgear: [420, 30], indoor: [420, 30], ground: [380, -1e9], gate: [200, 30], mast: [500, 40] }; // metres to the edge of a unit for levels 1 and 2
export const MESH = 26; // metres: mesh of the fence
// Most triangles of a unit at each level (tests/substations.mjs counts them), by voltage where that matters. The shared mesh holds 10,000 for everything in the
// countryside, 5,000 on low settings: the nearest units of all yards get their levels first and the others stay outlines when BUDGET is spent.
export const COST = {
  ground: { 154: [110, 570, 570], 345: [110, 730, 730], 765: [110, 910, 910] },
  bay: { 154: [40, 840, 3350], 345: [40, 840, 3350], 765: [40, 480, 1660] },
  transformer: { 154: [50, 190, 840], 345: [50, 190, 840], 765: [50, 180, 820] },
  control: { 154: [10, 230, 390], 345: [10, 420, 780], 765: [10, 520, 970] },
  switchgear: { 345: [10, 330, 730], 765: [10, 960, 2410] },
  mast: [10, 40, 50],
  fence: { 154: [0, 0, 490], 345: [0, 0, 480], 765: [0, 0, 480] },
  gate: [130, 240, 420],
  bus: { 154: [50, 220, 590], 345: [50, 260, 710] },
  indoor: [10, 490, 1380],
};
export const BUDGET = 8000;
export const WHOLE = 5600; // of these for level 1, the rest is kept for the details next to the player
const SLACK = 1.15; // a level is kept until this much farther away

// Keep only the packed survey and sight radius until a station is in view.
// Radius is the same half-diagonal used by decode() and the ground unit.
export async function load(env) {
  const data = await env.json('country/substations.json');
  return data.sites.map((row, i) => {
    const [x, z, , kv, type, bays, sides] = row;
    const [w, d] = sizeOf(kv, type, bays, sides);
    return { row, i, x, z, r: Math.hypot(w, d) / 2, current: null, history: null };
  });
}

// Survey tools need every unit, regardless of player distance.
export function prepare(data) {
  return data.sites.map((row, i) => equip(decode(row, i)));
}

function equip(s) {
  const units = layout(s), k = s.c.s;
  const house = units.find(q => q.id === 'h');
  s.gate = units.find(q => q.id === 'e').v;
  s.road = s.type === 2 ? [2.2, 5.8] : [house.u + house.l / 2 + s.w / 2 + 1, s.c.strip - 13 * k + (s.kv === 154 ? 0 : 1)];
  const hall = units.find(q => q.kind === 'switchgear');
  if (hall) s.duct = s.d / 2 - EDGE * k - Math.abs(hall.v) - hall.b / 2 + .2; // from a gantry to the wall of the hall
  for (const q of units) {
    [q.x, q.z] = world(s, q.u, q.v);
    q.lod = -1;
  }
  s.units = units;
  return s;
}

// Keep the hysteresis and replacement keys across long journeys. Don't
// mutate the retiring layout: an unfinished build may still need its buses.
function retire(slot) {
  const s = slot.current;
  const state = new Array(s.units.length * 3);
  let i = 0;
  for (const q of s.units) {
    state[i++] = q.lod;
    state[i++] = q.k;
    state[i++] = q.was;
  }
  slot.history = { state, looks: s.looks, level: s.level };
  slot.current = null;
}

function enter(slot) {
  const s = equip(equipment(slot.row, slot.i));
  if (slot.history) {
    const { state, looks, level } = slot.history;
    s.looks = looks;
    s.level = level;
    let i = 0;
    for (const q of s.units) {
      q.lod = state[i++];
      q.k = state[i++];
      q.was = state[i++];
    }
    slot.history = null;
  }
  return s;
}

/** Level of a unit d metres away that has level now */
export function levelAt(q, d, now) {
  if (q.near) return d < MESH * (now === 2 ? SLACK : 1) ? 2 : -1;
  const [a, b] = NEAR[q.kind];
  return d < b * (now === 2 ? SLACK : 1) ? 2 : d < a * (now >= 1 ? SLACK : 1) ? 1 : 0;
}

export const costOf = (s, q, lod) => (COST[q.kind][s.kv] || COST[q.kind])[lod];

/** Levels for units [{ s, q, d }] within the budget */
export function choose(L, budget = 1) {
  const near = o => o.d * (o.q.lod > 0 ? .9 : 1); // what is drawn finely stays so for a little longer
  L.sort((a, b) => near(a) - near(b));
  let left = BUDGET * budget;
  const rise = (o, to, floor) => { const more = costOf(o.s, o.q, to) - (o.lod < 0 ? 0 : costOf(o.s, o.q, o.lod)); if (left - more < floor) return; left -= more; o.lod = to; };
  for (const o of L) { o.want = levelAt(o.q, o.d, o.q.lod); o.lod = o.q.near ? -1 : 0; if (o.lod === 0) left -= costOf(o.s, o.q, 0); }
  for (const o of L) if (o.want > 0 && !o.q.near) rise(o, 1, (BUDGET - WHOLE) * budget);
  for (const o of L) if (o.want === 2 && (o.lod === 1 || o.q.near)) rise(o, 2, 0);
  return L;
}

export function sites(yards, x, z, r, env) {
  const L = [], out = [];
  for (const slot of yards) {
    const dx = Math.abs(slot.x - x), dz = Math.abs(slot.z - z), reach = r + slot.r;
    if (dx > reach || dz > reach || Math.hypot(dx, dz) > reach) {
      // Keep a margin beyond visibility to avoid churn at the boundary.
      if (slot.current && (dx > reach + 500 || dz > reach + 500)) retire(slot);
      continue;
    }
    const s = slot.units ? slot : (slot.current ??= enter(slot));
    if (!(s.looks = ((s.looks || 0) + 1) % 4) || !s.level) s.level = levelOf(s, env.H); // the ground arrives in steps
    if (s.level) for (const q of s.units) {
      const d = Math.hypot(q.x - x, q.z - z) - q.r;
      // Fence panels have no outline. Beyond the hysteresis band they
      // cannot consume any budget or affect the order of visible units.
      if (q.near && levelAt(q, d, q.lod) < 0) {
        if (q.k !== null) { q.was = q.k; q.k = null; q.lod = -1; }
        continue;
      }
      L.push({ s, q, d });
    }
  }
  for (const { s, q, lod } of choose(L, env.low ? .5 : 1)) {
    const k = lod < 0 ? null : `s${s.i}${q.id},${lod},${Math.round(s.level.y * 5)}`;
    if (k !== q.k) { q.was = q.k; q.k = k; q.lod = lod; }
    if (k) out.push({ k, was: q.was || undefined, x: q.x, z: q.z, r: q.r, s, q, lod, level: s.level });
  }
  return out;
}

const turned = (s, a) => s.yaw + (s.flip ? -a : a);
export const SHAPES = {
  ground: (S, s, q, lod, level) => ground(S, s, level.y - level.low, lod),
  bay: (S, s, q, lod) => { portal(S, s.c, s.kv, lod); if (lod) bay(S, s, lod); },
  bus: (S, s, q, lod) => bus(S, -(q.u1 - q.u0) / 2, (q.u1 - q.u0) / 2, s.c, lod),
  transformer(S, s, q, lod) {
    transformer(S, s.c.s, q.wall, lod);
    const to = lod && s.units.filter(b => b.kind === 'bus').sort((a, b) => Math.abs(a.v - q.v) - Math.abs(b.v - q.v))[0];
    if (to) leads(S, s.c.s, [(s.flip ? 1 : -1) * (to.v - q.v), BUS * s.c.s, to.u0 - q.u + .5]);
  },
  mast: (S, s, q, lod) => mast(S, q.h, lod),
  control: (S, s, q, lod) => halls.control(S, q, lod),
  switchgear: (S, s, q, lod) => halls.switchgear(S, q, lod),
  indoor: (S, s, q, lod) => halls.indoor(S, q, lod),
  gate: (S, s, q, lod) => gate(S, s, lod),
  fence: (S, s, q) => fence(S, q.l, q.sign),
};
/** Heading of a unit: +z of a bay leaves the yard, +z of a transformer looks at the buses, houses turn their door to the gate */
export function heading(s, q) {
  if (q.kind === 'bay') return s.yaw + (q.out < 0 ? Math.PI : 0);
  if (q.kind === 'transformer') return turned(s, Math.PI / 2);
  if (q.a !== undefined) return turned(s, q.a);
  return s.yaw + (q.l && s.flip ? Math.PI : 0);
}

export function* build({ s, q, lod, level }, env, out) {
  const y = level.y, a = heading(s, q), S = out.far.at(q.x, y, q.z, a);
  const words = SHAPES[q.kind](S, s, q, lod, level);
  yield;
  if (Array.isArray(words)) for (const [text, x, foot, half, high, col, front] of words) out.text(text, q.x + Math.cos(a) * x + Math.sin(a) * front, q.z - Math.sin(a) * x + Math.cos(a) * front, Math.sin(a), Math.cos(a), half, y + foot, high, col);
  if (q.kind === 'ground' && lod) for (const { P, top } of solids(s, s.units)) {
    const X = P.map(p => p[0]), Z = P.map(p => p[1]);
    out.coll.push({ pts: new Float32Array(P.flat()), x0: Math.min(...X), z0: Math.min(...Z), x1: Math.max(...X), z1: Math.max(...Z), top: y + top });
  }
}
