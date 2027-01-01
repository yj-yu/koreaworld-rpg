#!/usr/bin/env node
// Dams, weirs and sluices outside Seoul for the game: data/grounds/dams.json.gz to public/data/grounds/dams_*.bin, one row for each (public/grounds/dams/format.js).
//   MEASURED: line of the crest or outline of the body, the lake beside it and its name (OpenStreetMap waterway=dam through Overture, ODbL), the heights of the ground
//   (data/grounds/dam-relief.json.gz). PUBLISHED: figures of the dams that are known by name (lib/grounds/dams/figures.mjs). ESTIMATED: the rest.
//   lib/grounds/dams/: axis.mjs crest line    side.mjs lake and valley    ways.mjs roads    body.mjs kind and measures    spill.mjs    drawn.mjs what others draw
//   land.mjs the ground of the running game, worked out offline
// Baked after all other groups. Run: node scripts/bake-grounds-dams.mjs [--check]     --check: only compare with what is written
import { fitOf } from '../public/grounds/dams/fit.js';
import { BANKS, KINDS, decodeDam, encodeDam } from '../public/grounds/dams/format.js';
import { createLine, edgeOf } from '../public/grounds/dams/line.js';
import { packPoints } from '../public/grounds/format.js';
import { hash } from '../public/nature/kit.js';
import { middleLine, shifted, smooth } from './lib/grounds/dams/axis.mjs';
import { ROCK, intakeOf, kindOf, measure } from './lib/grounds/dams/body.mjs';
import { NOT_HERE, NO_DAM, createWorks } from './lib/grounds/dams/drawn.mjs';
import { figuresOf } from './lib/grounds/dams/figures.mjs';
import { landOf } from './lib/grounds/dams/land.mjs';
import { sidesOf } from './lib/grounds/dams/side.mjs';
import { spillOf } from './lib/grounds/dams/spill.mjs';
import { freeOn, roadOn } from './lib/grounds/dams/ways.mjs';
import { writeGroup } from './lib/grounds/pack.mjs';
import { createTaken } from './lib/grounds/pits/taken.mjs';
import { area, fromSegment, lengthOf } from './lib/grounds/shapes.mjs';
import { readGrounds } from './lib/grounds/source.mjs';
import { O, cellOf } from './lib/korea-cells.mjs';

const REACH = 90;     // metres of a slope at most
const LAKE_REACH = 40;
const SHORE = 60;     // metres in which the shore is sought
const MOST_MOVE = 15; // metres a crest goes towards it
const DAY = 200;      // of the year in which the bake looks at a dam. Only grass depends on it
const LEAST_RISE = .8; // metres of an embankment over the valley, for there to be one

/** Tsushima and the islands of Nagasaki, which the box of the map data still has */
const japan = ([x, z]) => O.lon + x / O.kx > 128.95 && O.lat - z / O.kz < 34.75;
const hangul = name => (/^[가-힣0-9 ]{2,11}$/.test(name || '') ? name : '');

/** Whether half of a line lies on a dam that is there already: the map often has the crest and the outline of one dam */
const doubled = (P, half, before) => before.some(b => P.filter(p => b.P.some((q, i) => i && fromSegment(...p, b.P[i - 1], q) < Math.max(12, b.half + half))).length > P.length / 2);

const median = list => [...list].sort((a, b) => a - b)[list.length >> 1];

/** { dam } ready for a row, or { why } it is left out */
export function lay({ id, tags, points }, { works, taken, before }) {
  if (points.length < 2) return { why: 'only a point' };
  if (NO_DAM[id.slice(0, 8)]) return { why: NO_DAM[id.slice(0, 8)] };
  if (japan(points[0])) return { why: 'in Japan' };
  const figures = figuresOf(id);
  const land = landOf(id);
  let found = middleLine(points, land?.area ?? false);
  if (!found) return { why: 'too small' };
  if (works(found.mid)) return { why: 'in waterworks' };
  if (!land) return { why: 'too long' };
  const other = NOT_HERE.find(([name]) => name.test(land.name || ''));
  if (other) return { why: other[1] };
  const m = found.mid[found.mid.length >> 1];
  if (cellOf(Math.floor(m[0] / 500), Math.floor(m[1] / 500)).seoul) return { why: 'in tiles of Seoul' };
  const flat = median(found.half);
  if (doubled(found.mid, flat, before)) return { why: 'mapped twice' };

  let { left, right, turn } = sidesOf(found.mid, found.half, land);
  if (turn) {
    found = { mid: found.mid.reverse(), half: found.half.reverse() };
    [left, right] = [right, left];
  }
  if (left.body && left.body === right.body && left.lake > .6 && right.lake > .6) return { why: 'under water' };
  const wet = found.mid.filter(p => land.cover(...p) === 3).length / found.mid.length;
  let kind = kindOf({ left, right, wet, name: land.name, tags, figures });
  if (!kind) return { why: 'no water beside it' };

  const sizes = () => measure({ kind, line: createLine(found.mid), half: flat, land, left, figures, tags });
  let size = sizes();
  if (kind === 'fill' && !figures.type && size.level + size.freeboard - size.floor > ROCK) {
    kind = 'rock';
    size = sizes();
  }
  if (!Number.isFinite(size.level + size.floor)) return { why: 'no water beside it' };
  const { P, road } = crestLine(found, kind, size, land);
  const line = createLine(P);
  const [x, z] = line.at(line.last / 2);
  const dam = {
    kind, x, z, ...size, line, road, look: Math.floor(hash(Math.round(x), Math.round(z), 31) * 64),
    name: kind === 'weir' || kind === 'sluice' ? '' : figures.name || hangul(land.name) || hangul(left.body?.name),
    spill: 0, wide: 0, mouth: 0, run: 0, bays: 0, bay: 0, gate: 0,
  };
  dam.intake = intakeOf(dam);
  const edge = edgeOf(dam);
  dam.valley = freeOn(P, 1, edge + 1, REACH, road).map((v, i) => (taken(...P[i]) ? 0 : v));
  dam.lake = freeOn(P, -1, edge + 1, LAKE_REACH, road);
  dam.valley = dam.valley.map((v, i) => (dam.lake[i] ? v : 0));
  const env = { H: land.H, cover: land.cover, day: DAY };
  if (kind !== 'weir' && kind !== 'sluice') {
    const fit = fitOf(dam, env);
    for (let i = 0; i <= line.last; i++) if (!fit.stands(i)) dam.valley[i] = 0;
    const rises = P.some((_, i) => dam.valley[i] && fit.top(i) - fit.ground(i, Math.min(dam.valley[i], edge + 25)) > LEAST_RISE);
    if (!rises) return { why: 'no height in the ground of the game' };
    if (!road && kind === 'fill') dam.lake = dam.lake.map(v => Math.max(v, edge + 1));
  }
  if (!dam.valley.some((v, i) => v && dam.valley[i + 1])) return { why: 'roads or houses on it' };
  if (kind !== 'weir' && kind !== 'sluice') Object.assign(dam, spillOf(dam, env, figures));
  before.push({ P, half: Math.max(flat, edge) });
  return { dam, id, land, figures };
}

/** Metres from a station to the shore of the lake on its left, or null */
function shoreFrom(line, i, land) {
  for (let d = 0; d < SHORE; d++) if (land.lakes.some(w => w.has(...line.at(i, -d)))) return d;
  return null;
}

/** The line that the crest follows: the road of the game on it, or a line near the lake side of the outline, or the mapped line itself */
function crestLine({ mid, half }, kind, size, land) {
  if (kind === 'weir' || kind === 'sluice') return { P: mid, road: 0 };
  const flat = median(half);
  const on = roadOn(mid, half.map(h => Math.max(9, h + 3)));
  if (on && kind !== 'wall') return { P: smooth(shifted(mid, on.off)), road: on.half };
  if (flat < 3) return { P: mid, road: 0 };
  const dry = size.freeboard * size.inward + size.crest / 2; // metres from the line to the water on the slope
  const back = Math.max(0, flat - dry);
  const P = back > 1 ? smooth(shifted(mid, mid.map(() => -back))) : mid;
  // outline and lake of the map often leave a gap: then the dam goes some way towards the lake
  const line = createLine(P);
  const shore = P.map((_, i) => shoreFrom(line, i, land)).filter(d => d !== null);
  const gap = shore.length > P.length / 3 ? Math.min(MOST_MOVE, median(shore) - dry) : 0;
  return { P: gap > 2 ? smooth(shifted(P, P.map(() => -gap))) : P, road: 0 };
}

const rowOf = dam => {
  const [x, z] = [Math.round(dam.x * 10) / 10, Math.round(dam.z * 10) / 10];
  return { x, z, row: encodeDam(dam, packPoints(dam.line.P, x, z)) };
};

export function plan() {
  const { items, source, release } = readGrounds('dams');
  const tools = { works: createWorks(), taken: createTaken(), before: [] };
  const count = {};
  const kept = [];
  // outlines first: they tell more than a line on the same dam
  const size = i => Math.abs(area(i.points));
  const outline = i => (landOf(i.id)?.area ? 1 : 0);
  for (const item of [...items].sort((a, b) => outline(b) - outline(a) || size(b) - size(a) || lengthOf(b.points) - lengthOf(a.points) || (a.id < b.id ? -1 : 1))) {
    const made = lay(item, tools);
    const word = made.why || made.dam.kind;
    count[word] = (count[word] || 0) + 1;
    if (made.dam) kept.push(made);
  }
  return { kept, count, source, release };
}

export function bake({ check = false } = {}) {
  const { kept, count, source, release } = plan();
  const rows = kept.map(k => rowOf(k.dam));
  return { ...writeGroup('dams', rows, { source, release }, { check }), rows, kept, count };
}

if (process.argv[1] === import.meta.filename) {
  const check = process.argv.includes('--check');
  const { rows, count, tiles, bytes, differ } = bake({ check });
  const dams = rows.map(({ x, z, row }) => decodeDam([Math.round(x * 10), Math.round(z * 10), ...row], x, z));
  console.log('kept   ', KINDS.map(k => `${k} ${count[k] || 0}`).join(', '));
  console.log('left out', Object.entries(count).filter(([k]) => !KINDS.includes(k)).map(([k, n]) => `${k} ${n}`).join(', '));
  const banks = dams.filter(d => BANKS.has(d.kind));
  console.log(`${banks.filter(d => d.road).length} embankments under a road, ${dams.filter(d => d.wide).length} spillways (${dams.filter(d => d.mouth).length} out of a tunnel), ${dams.filter(d => d.bays).length} with gates, intakes ${[1, 2].map(n => dams.filter(d => d.intake === n).length)}, ${dams.filter(d => d.name).length} named`);
  console.log(`${dams.length} dams of ${dams.reduce((s, d) => s + d.parts.length, 0)} parts in ${tiles} tiles, ${bytes} bytes`);
  if (check && differ.length) {
    console.error('differ:', differ.join(' '));
    process.exit(1);
  }
}
