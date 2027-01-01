// From the outlines and lines of the map to runs that stand free in the game, each with its form, its heights and its shores
import { hash } from '../../../../public/nature/kit.js';
import { NOTE, SLOPE, SLOPED } from '../../../../public/grounds/shore/format.js';
import { inside } from '../shapes.mjs';
import { STEP, meanWidth, middleOf, runAlong, runsOf } from './axis.mjs';
import { WIDEST, formOf, sidesOf, topOf, wavesOf } from './kinds.mjs';
import { marksOf, tops } from './levels.mjs';
import { createOpen } from './open.mjs';
import { createPlaced } from './placed.mjs';
import { afloat, burdened, free, highest, survey, waterOf, widened } from './ground.mjs';

const HALF = { pier: 1.25, quay: 3, breakwater: 5.5 }; // metres to either side of a line of the map, which has no width
const SHORTEST = { pier: 6, quay: 6, breakwater: 12 };
const SLIP = { share: 5, long: 24, wide: 5.5, down: 18, low: .1 }; // every so many quays of this length and width dip into the water at their end, for the ferries of the islands
const HILL = 2.6;  // metres of land over the top of a run that are not part of it any more
const DRY = new Set(['deck', 'trestle', 'float']); // they stand or lie in water and end where the land begins
const JOIN = .8;   // metres from a shore within which another run closes it
const SAND = 8;    // cover of a beach
const PORT = 220;  // metres to a moored boat
const ROWS = { many: 6, near: 60 }; // so many narrow piers so near to each other are the berths of a marina
const ORDER = { breakwater: 0, quay: 1, pier: 2 };

/** The last metres go down into the water, as far as it lies there */
function slipway(top, facts) {
  for (let i = top.length - 1, d = 0; i > 0 && d < SLIP.down && afloat(facts[i]); i--, d += STEP) top[i] = Math.min(top[i], facts[i].water + SLIP.low + d * (top[i] - SLIP.low) / SLIP.down);
}

/** All runs of the map, in the order in which they take their ground */
export function mapped(items) {
  const out = [];
  const left = {};
  for (const item of items) {
    const { kind, tags, points } = item;
    const wide = tags.shape ? meanWidth(points) : 2 * HALF[kind];
    if (tags.shape && wide > WIDEST) {
      left['made ground'] = (left['made ground'] || 0) + 1;
      continue;
    }
    const runs = tags.shape ? runsOf(points) : [{ run: runAlong(points, HALF[kind]) }];
    runs.forEach(({ run }, arm) => out.push({ item, run, arm, wide }));
  }
  const length = r => r.run.length;
  out.sort((a, b) => ORDER[a.item.kind] - ORDER[b.item.kind] || !!b.item.tags.shape - !!a.item.tags.shape || (a.item.id === b.item.id ? a.arm - b.arm : 0) || length(b) - length(a) || (a.item.id < b.item.id ? -1 : 1));
  return { runs: out, left };
}

const median = list => [...list].sort((a, b) => a - b)[list.length >> 1];

/** Parts of a run whose stations all pass: [[from, to] ...] */
function stretches(ok) {
  const out = [];
  ok.forEach((v, i) => {
    if (v && !ok[i - 1]) out.push([i, i]);
    else if (v) out.at(-1)[1] = i;
  });
  return out;
}

/** Whether a run lies in a marina of the map or among other narrow ones */
function berthsOf(runs, marinas) {
  const narrow = runs.filter(r => r.item.kind === 'pier' && r.wide < 4).map(r => [r, middleOf(r.run[r.run.length >> 1])]);
  return new Set(narrow.filter(([, [x, z]]) => marinas.some(P => inside(x, z, P)) || narrow.filter(([, [a, b]]) => Math.hypot(a - x, b - z) < ROWS.near).length >= ROWS.many).map(([r]) => r));
}

/** boats: near(x, z, r) of the moored boats. count: why stations are left out, in metres */
export function plan(items, { terrain, others, boats, marinas, count }) {
  const { runs, left } = mapped(items);
  Object.assign(count, left);
  const moles = runs.filter(r => r.item.kind === 'breakwater').map(r => r.run);
  const open = createOpen(moles);
  const berths = berthsOf(runs, marinas);
  const placed = createPlaced();
  const out = [];
  const miss = (why, n = 1) => { count[why] = (count[why] || 0) + n * STEP; };
  runs.forEach(mole => {
    const { item, run, wide } = mole;
    const facts = survey(run, terrain);
    const water = waterOf(facts);
    const river = water > 0;
    const middle = run[run.length >> 1];
    const [mx, mz] = middleOf(middle);
    const look = Math.floor(hash(Math.round(mx), Math.round(mz), 31) * 256);
    const long = (run.length - 1) * STEP;
    // open water to either side, read at three places
    const reach = river ? [0, 0] : [1, -1].map(e => median([.3, .55, .85].map(t => {
      const i = Math.round(t * (run.length - 1));
      const [n, m] = [facts[i].n, facts[i].mid];
      return open(m[0] + n[0] * e * wide / 2, m[1] + n[1] * e * wide / 2, n[0] * e, n[1] * e, moles.indexOf(run));
    })));
    const wet = facts.filter(f => f.wet).length / facts.length;
    const shoreAt = [facts[0], facts.at(-1)].map(f => !f.wet || !free(terrain, run, f === facts.at(-1)));
    const sand = [facts[0], facts.at(-1)].some(({ mid: [x, z] }) => [[0, 0], [20, 0], [-20, 0], [0, 20], [0, -20]].some(([a, b]) => terrain.cover(x + a, z + b) === SAND));
    const port = [0, .5, 1].some(t => boats(...middleOf(run[Math.round(t * (run.length - 1))]), PORT));
    const facing = { long, wide, sea: wet, river, sand, afloat: !shoreAt.some(Boolean), open: reach, port, look, berths: berths.has(mole) };
    const form = formOf(item, facing);
    const want = water + topOf(form, facing);
    const dry = DRY.has(form);
    const shaped = dry ? run : widened(run, facts);
    // what the game has on it. On land the run keeps its edges there, in the water the place is taken
    const load = shaped.map(s => burdened(s, others.busy));
    const ok = run.map((_, i) => {
      const f = facts[i];
      const why = others.taken(...f.mid) || (f.sides.every(d => d === Infinity) || (dry && !f.wet && !facts[i - 1]?.wet && !facts[i + 1]?.wet) ? 'on land' : f.high > want + HILL ? 'under a hill' : placed.at(...f.mid, null) !== null ? 'double' : load[i] && (dry || afloat(f)) ? 'built over' : null);
      if (why) miss(why);
      return !why;
    });
    const number = out.length;
    const sides = sidesOf(form, { ...facing, wide });
    for (let [from, to] of stretches(ok)) {
      if ((to - from) * STEP < SHORTEST[item.kind] - 1.5) {
        miss('short', to - from + 1);
        continue;
      }
      const ends = [from === 0 && free(terrain, run, false), to === run.length - 1 && free(terrain, run, true)];
      // the outline ends at the water, and from there the slope goes up to the crown
      const slope = sides.faces.some(f => SLOPED.has(f)) ? Math.round(SLOPE * (want - water) / STEP) : 0;
      if (to - from > 5 * slope) [from, to] = [from + (ends[0] ? slope : 0), to - (ends[1] ? slope : 0)];
      const S = shaped.slice(from, to + 1);
      const own = facts.slice(from, to + 1).map((f, i) => (dry ? f : { ...f, high: Math.min(want + HILL, highest(S[i], terrain)) }));
      const land = [from ? facts[from - 1] : facts[0], to < run.length - 1 ? facts[to + 1] : facts.at(-1)].map((f, k) => (ends[k] || form === 'float' || afloat(f) ? null : f.high));
      const top = tops(own, want, ...land);
      if (form === 'quay' && !river && ends[1] && wide > SLIP.wide && (to - from) * STEP > SLIP.long && look % SLIP.share === 0) slipway(top, own);
      const bare = load.map((v, i) => v || load[i - 1] || load[i + 1] || false).slice(from, to + 1);
      out.push({
        item, form, water, river, look: look + 256 * wavesOf(facing), wide: median(own.map(f => f.wide)), long: (to - from) * STEP, open: reach, port, berths: facing.berths, ends, facts: own, bare, want,
        stations: S.map((s, i) => [...s, top[i]]), ...sides, notes: (item.tags.shape ? 0 : NOTE.width) | (river ? NOTE.river : 0),
      });
    }
    for (let q = number; q < out.length; q++) placed.put(out[q].stations, q);
  });
  // where runs touch, or land lies beside them, no face is built
  out.forEach((r, q) => {
    r.marks = r.stations.map(([a, b, c, d], i) => {
      const n = r.facts[i].n;
      const shut = [[a, b, 1], [c, d, -1]].map(([x, z, e], k) => r.facts[i].sides[k] === Infinity || placed.at(x + n[0] * JOIN * e, z + n[1] * JOIN * e, q) !== null);
      return marksOf(...shut);
    });
    r.ends = r.ends.map((v, k) => {
      const line = r.stations.map(middleOf);
      const [p, o] = k ? [line.at(-1), line.at(-2)] : [line[0], line[1]];
      const l = Math.hypot(p[0] - o[0], p[1] - o[1]) || 1;
      return v && placed.at(p[0] + (p[0] - o[0]) / l * JOIN, p[1] + (p[1] - o[1]) / l * JOIN, q) === null;
    });
  });
  return { runs: out, placed };
}
