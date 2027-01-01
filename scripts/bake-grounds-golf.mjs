// Golf courses and driving ranges outside Seoul: data/grounds/golf.json.gz -> public/data/grounds/golf_*.bin (rows: public/grounds/golf/format.js).
// MEASURED (OpenStreetMap through Overture, ODbL): every outline. ESTIMATED: pins, direction and colours of tees, stakes, nets and halls, see scripts/lib/grounds/golf.
// Fairways and rough are painted into the ground by scripts/paint-golf-ground.mjs. Cart paths are not in the source and not drawn.
// Usage: node scripts/bake-grounds-golf.mjs [--check]
import { fileURLToPath } from 'node:url';
import { KINDS, toSteps } from '../public/grounds/golf/format.js';
import { packPoints } from '../public/grounds/format.js';
import { isFree } from './lib/grounds/clear.mjs';
import { colours, link, markersAt, pinOf, stakesOf } from './lib/grounds/golf/holes.mjs';
import { gapTo, over, reach, simple } from './lib/grounds/golf/outline.mjs';
import { rangeOf } from './lib/grounds/golf/range.mjs';
import { writeGroup } from './lib/grounds/pack.mjs';
import { area, centroid } from './lib/grounds/shapes.mjs';
import { readGrounds } from './lib/grounds/source.mjs';

// square metres a shape of each kind has, metres its outline may move, corners it keeps. Anything else is a mapping of something larger, or too small to see
export const SIZE = {
  green: { least: 40, most: 2600, loose: .5, corners: 18 },
  tee: { least: 6, most: 2000, loose: .3, corners: 10 },
  bunker: { least: 12, most: 2500, loose: .5, corners: 12 },
  water: { least: 40, most: 16000, loose: .8, corners: 28 },
};
const FAR = 90; // metres from the middle of a shape to its farthest corner
const dm = v => Math.round(v * 10);

/** Shapes of the source by kind, with their middle. The same shape mapped twice counts once */
export function shapes() {
  const { items, source, release } = readGrounds('golf');
  const by = { fairway: [], green: [], tee: [], bunker: [], rough: [], water: [], driving_range: [] };
  const seen = new Set();
  let twice = 0;
  for (const s of items) {
    const middle = centroid(s.points);
    const kind = s.kind === 'water_hazard' ? 'water' : s.kind;
    const k = kind + middle.map(v => Math.round(v / 2));
    if (seen.has(k)) {
      twice++;
      continue;
    }
    seen.add(k);
    by[kind].push({ ...s, kind, middle });
  }
  return { by, twice, source, release };
}

const holeOf = ref => (/^\d{1,2}$/.test(ref || '') && +ref > 0 && +ref <= 36 ? +ref : 0);

const EXTRA = {
  green: (s, P, [x, z]) => pinOf(P).map((v, i) => dm(v) - dm([x, z][i])),
  tee(s, P, at) {
    if (!s.aim) return [0, 0, 1, 0];
    const dir = Math.atan2(s.aim[0] - at[0], s.aim[1] - at[1]);
    return [toSteps(dir), dm(markersAt(P, at, dir)), s.colour, holeOf(s.tags.ref)];
  },
  bunker: () => [],
  water: () => [],
};

export function bake() {
  const { by, twice, source, release } = shapes();
  link(by);
  colours(by.tee);
  const items = [];
  const counts = Object.fromEntries(KINDS.map(k => [k, 0]));
  const left = { 'mapped twice': twice };
  const miss = why => { left[why] = (left[why] || 0) + 1; };
  const put = (kind, x, z, ...row) => {
    items.push({ x, z, row: [KINDS.indexOf(kind), ...row] });
    counts[kind]++;
  };
  for (const [kind, { least, most, loose, corners }] of Object.entries(SIZE)) {
    for (const s of by[kind]) {
      const size = Math.abs(area(s.points));
      const P = simple(s.points, loose, corners);
      const at = centroid(P).map(v => dm(v) / 10);
      if (size < least || P.length < 3 || area(P) < least / 2) miss(kind + ' too small');
      else if (size > most || reach(P, at) > FAR) miss(kind + ' too large');
      else if (![...over(P, 4)].every(p => isFree(...p, kind === 'bunker' ? 1 : .7))) miss(kind + ' on a building, road or rail');
      else put(kind, ...at, ...EXTRA[kind](s, P, at), ...packPoints(P, ...at));
    }
  }
  const hazards = [...by.bunker, ...by.water, ...by.green, ...by.tee];
  for (const f of by.fairway) {
    const stakes = stakesOf(f);
    const close = stakes.length ? hazards.filter(s => Math.hypot(s.middle[0] - f.middle[0], s.middle[1] - f.middle[1]) < 700) : [];
    for (const { x, z, metres, dir } of stakes) {
      if (close.some(s => gapTo(x, z, s.points) < 1.5)) miss('stake in a bunker, pond, green or tee');
      else if (isFree(x, z, .5)) put('stake', x, z, metres, toSteps(dir));
      else miss('stake on a building, road or rail');
    }
  }
  for (const s of by.driving_range) {
    const { nets, bays, blocked } = rangeOf(s.points);
    for (const n of nets) put('net', n.x, n.z, dm(n.du), dm(n.dv), dm(n.tall));
    for (const b of bays) put('bays', b.x, b.z, toSteps(b.yaw), dm(b.long));
    for (let i = 0; i < blocked; i++) miss('span of net or hall on a building, road or rail');
    if (!nets.length && !bays.length) miss('range without room');
  }
  const linked = {
    'fairways with a green': by.fairway.filter(f => f.green).length,
    'tees with a direction': by.tee.filter(t => t.aim).length,
    'tees without one': by.tee.filter(t => !t.aim).length,
  };
  return { items, meta: { source, release }, counts, left, linked };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const { items, meta, counts, left, linked } = bake();
  const { differ, tiles, bytes } = writeGroup('golf', items, meta, { check });
  console.log('[golf] kept', counts, 'left out', left, linked, `${tiles} tiles, ${bytes} bytes, ${differ.length} files ${check ? 'differ' : 'written'}`);
  if (check && differ.length) throw Error('run node scripts/bake-grounds-golf.mjs');
}
