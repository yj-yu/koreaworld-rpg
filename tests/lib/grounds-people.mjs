// For the tests of the people in the grounds outside Seoul: the real tiles of public/data/grounds behind the stores of the game, all plans of a crew over the whole
// country, and what everybody has to keep to: feet, seats, nobody inside a thing.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sunAt } from '../../public/countryside/animals/calendar.js';
import { clockOf } from '../../public/countryside/people/calendar.js';
import { TILE } from '../../public/grounds/format.js';
import { landOn } from './country-people.mjs';
import { buildSite } from './countryside.mjs';

const DATA = new URL('../../public/data/grounds/', import.meta.url);
globalThis.fetch = async url => {
  const file = new URL(String(url).split('/').at(-1), DATA);
  if (!fs.existsSync(file)) return { ok: false, status: 404 };
  const bytes = fs.readFileSync(file);
  return { ok: true, json: async () => JSON.parse(bytes), arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length) };
};

const groups = JSON.parse(fs.readFileSync(new URL('index.json', DATA))).groups;
/** Middles of all tiles of a group */
export const tilesOf = group => Array.from({ length: groups[group].length / 2 }, (_, i) => [0, 1].map(k => (groups[group][2 * i + k] + .5) * TILE));

/** Gently rolling land without any building */
export const rolling = { H: (x, z) => 30 + .8 * Math.sin(x / 70) + .6 * Math.cos(z / 80), cover: () => 2, free: () => true, road: () => null };

/** The clock of the game at a moment. weather: { mode, liveData } */
export const clockAt = (when, hour, weather = { mode: 'clear' }) => clockOf({ hour, weather }, Date.parse(when + 'T12:00:00+09:00'));
export const sunOf = c => sunAt(100000, 200000, c.day);
/** What a rule answers at a moment */
export const rule = (f, when, hour, weather) => { const c = clockAt(when, hour, weather); return f(c, sunOf(c)); };

/** Puts the people of a plan on the ground at once */
export function settle(plan, env, clock) {
  const members = [];
  for (const _ of plan.place(a => members.push(a), env, clock)) { /* small steps */ }
  return members;
}

/** Walks through all tiles of a group: visit(plans, [x, z]) with what near(x, z, r) answers in each */
export async function everywhere(group, store, near, visit) {
  for (const [x, z] of tilesOf(group)) {
    for (let i = 0; i < 400 && !store.ready(x, z); i++) await new Promise(r => setTimeout(r, 1));
    assert(store.ready(x, z), `${group}: a tile does not come`);
    await visit(near(x, z, TILE), [x, z]);
  }
  store.clear();
}

/** An env and a clock for a day on which the crews are out */
export async function dayOut(when, hour, over = {}, weather = { mode: 'clear' }) {
  const env = await landOn(when, hour, { ...rolling, ...over });
  globalThis.__game = { hour, weather };
  return { env, clock: clockAt(when, hour, weather) };
}

/** Whether a place lies in the outline of a solid */
function inOutline(pts, x, z) {
  let inside = false;
  for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
    if ((pts[j + 1] > z) !== (pts[i + 1] > z) && x < (pts[j] - pts[i]) * (z - pts[i + 1]) / (pts[j + 1] - pts[i + 1]) + pts[i]) inside = !inside;
  }
  return inside;
}

/** What one runs into at the things of a module: [{ hit(x, z), low, top }] */
export function solidsOf(module, sites, env) {
  return sites.flatMap(s => {
    const out = { coll: [] };
    const made = buildSite({ ...module, build: (site, e, o) => module.build(site, e, Object.assign(o, { coll: out.coll })) }, s, env);
    return [
      ...made.solids.map(([x, z, r, top]) => ({ s, low: -Infinity, top, hit: (a, b) => Math.hypot(a - x, b - z) < r })),
      ...out.coll.map(({ pts, low = -Infinity, top }) => ({ s, low, top, hit: (a, b) => inOutline(pts, a, b) })),
    ];
  });
}

/** Nobody stands or sits inside a thing: what is higher than their knees or their seat is not where they are. knees: metres over a.y */
export function outside(members, solids, { knees = .5 } = {}) {
  for (const a of members) for (const q of solids) {
    if (q.top > a.y + knees && q.low < a.y + 1 && q.hit(a.x, a.z)) assert.fail(`${a.role} stands in ${q.s.kind} ${q.s.k}: its top is ${(q.top - a.y).toFixed(2)} m over their feet`);
  }
}

/** Two people keep a distance */
export function apart(members, least = .45) {
  members.forEach((a, i) => members.slice(i + 1).forEach(b => {
    assert(Math.hypot(a.x - b.x, a.z - b.z) > least || Math.abs(a.y - b.y) > 1, `${a.role} and ${b.role} in one place, ${Math.hypot(a.x - b.x, a.z - b.z).toFixed(2)} m`);
  }));
}
