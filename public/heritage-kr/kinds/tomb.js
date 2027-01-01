// Graves (myo). Documented: name and place. Typical of Joseon graves of officials: one round grass mound (or one for each of a couple), a low
// curved bank behind it, a stone table with an incense stone, a headstone, a pair of watching pillars, a pair of officials and at times a
// lantern. Read from the name: a family ground (several mounds), a couple, generals, the square kerbed graves of Goryeo and of Jeju, the
// basalt field wall of Jeju, stone cairns and cists. Which stones a grave has, and all sizes, are estimates by seed.
// Names in "myo" that are shrines (of Confucius' disciples, Guan Yu, ancestors) get no mound: only the notice board stands there.
import { hash } from '../../nature/kit.js';
import { BASALT, GRANITE, DARK, PALE, worn } from '../stone.js';
import { arc, bank, grass, mound, soil } from '../parts/mound.js';
import { drum, kerb, rubble } from '../parts/masonry.js';
import { headstone, lantern, official, pillar, table } from '../parts/grave-stones.js';
import { fieldWall, tiledWall } from '../parts/low-wall.js';
import { block, home, put } from '../parts/lay.js';
const { PI, max, min, round } = Math;

const SHRINE = /부조묘|별묘|관왕묘|관성묘|문성공묘|상현묘|경천묘|태사묘|착량묘|도동묘/;
const JEJU = /방묘|김만일|고조기|탐라왕자/;

/** What the name says about a grave: its form, the number of mounds and who lies there. */
export function read(name = '', seed = 0) {
  const pick = k => hash(seed, k);
  const o = { form: 'grave', mounds: 1, jeju: JEJU.test(name), square: /방묘|탐라왕자|고조기|조민수|전왕온|고려석실|팔각형/.test(name), soldier: /장군|장절공/.test(name), old: /김인문|설총|견훤/.test(name), royal: /대원군묘|광해군묘|성묘$|준경묘|안빈묘|영빈묘|명빈묘|인빈/.test(name) };
  if (SHRINE.test(name)) return { ...o, form: 'none', mounds: 0 };
  if (/돌무지/.test(name)) return { ...o, form: 'cairn' };
  if (/석곽묘|선사무덤/.test(name)) return { ...o, form: 'cist' };
  if (/독립유공자|한용운/.test(name)) return { ...o, form: 'modern' };
  if (/칠의사/.test(name)) o.mounds = 7;
  else if (/순절묘역|분묘군/.test(name)) o.mounds = 5;
  else if (/종중|대종중|공파묘역|씨묘역|방묘/.test(name)) o.mounds = 3;
  else if (/부부|[,․]|공주묘|준경묘 영경묘|김반 김익겸/.test(name)) o.mounds = 2;
  else if (/묘역/.test(name) ? pick(1) < .5 : pick(1) < .22) o.mounds = 2;
  return o;
}

export const foot = ({ name, seed }) => ({ none: [1, 1], cairn: [9, 9], cist: [6, 4], modern: [5, 5] })[read(name, seed).form] || [10, 10];

// Places of the mounds: side by side, larger family grounds in rows up the slope.
function plots(n, r) {
  if (n === 1) return [[0, -1.6]];
  if (n === 2) return [[-r * 1.08, -1.6], [r * 1.08, -1.6]];
  if (n === 3) return [[0, -2.9], [-r * 1.5, .5], [r * 1.5, .5]];
  const front = Math.ceil(n / 2), row = (k, v) => Array.from({ length: k }, (_, i) => [(i - (k - 1) / 2) * r * 2.3, v]);
  return [...row(n - front, -3), ...row(front, .2)];
}

function* grave({ far, near, out, at, env, seed }, o) {
  const pick = k => hash(seed, k), turf = grass(env, seed), stone = o.jeju ? BASALT : pick(2) < .25 ? PALE : GRANITE;
  const r = o.old ? 3.6 : o.mounds > 3 ? 1.25 : o.mounds === 3 ? 1.6 : o.mounds === 2 ? 1.85 : 2.1 + .5 * pick(3), h = r * (.84 + .12 * pick(4));
  const eight = o.octagon, sides = eight ? 8 : 4;
  const ring = o.royal || o.old || pick(5) < .22, spots = plots(o.mounds, r);
  for (const [i, [cx, cz]] of spots.entries()) {
    home(far, at);
      if (o.square) {
      kerb(far, at, { cx, cz, r: r * (eight ? 1.12 : 1.36), h: .5, n: sides, turn: PI / sides, col: stone, seed: seed + i, posts: 1 });
      mound(far, at, { cx, cz, rx: r * .92, h: h * .95, lift: .42, col: turf, sides: 16, full: .75, plan: eight ? undefined : squarish });
    } else {
      if (ring) kerb(far, at, { cx, cz, r: r * 1.04, h: .42, n: 14, col: stone, seed: seed + i });
      mound(far, at, { cx, cz, rx: r, h, lift: ring ? .32 : 0, col: turf, full: .56, sides: 18 });
    }
    block(out, at, cx, cz, r * .8, h);
    yield;
  }
  const wide = max(...spots.map(p => p[0])) + r, back = min(...spots.map(p => p[1]));
  if (!o.old) yield* enclosure({ far, at, seed }, o, wide, back, turf);
  yield* furniture({ near, out, at, seed }, o, spots, r, stone);
}

const squarish = a => min(1.28, 1 / max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))));

// Behind the mound: the curved grass bank, for the royal house a tiled wall, on Jeju the field wall all the way round.
function* enclosure({ far, at, seed }, o, wide, back, turf) {
  home(far, at);
  if (o.jeju) {
    const x = wide + 1.5, z0 = back - 3, corners = [[.6, 4.6], [x, 4.4], [x * .82, z0], [-x * .82, z0], [-x, 4.4], [-.6, 4.6]], line = [];
    for (let i = 0; i + 1 < corners.length; i++) {
      const [a, b] = [corners[i], corners[i + 1]], n = max(1, round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.1));
      for (let k = 0; k < n; k++) line.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
    }
    fieldWall(far, at, [...line, corners.at(-1)], .95, seed);
    return;
  }
  const r = wide + 1.35;
  if (o.royal) tiledWall(far, at, arc(0, back + .5, r + .2, PI * .52, PI * 1.48, 14), 1.05, seed);
  else {
    const n = 16, points = arc(0, back + .6, r, PI * .56, PI * 1.44, n), high = .5 + .4 * hash(seed, 6);
    bank(far, at, points, [[1, 0], [.35, .85], [-.3, 1], [-1.4, 0]], i => high * Math.sin(Math.min(1, i / 5, (n - i) / 5) * PI / 2), turf);
  }
  yield;
}

function* furniture({ near, out, at, seed }, o, spots, r, stone) {
  const pick = k => hash(seed, k), shared = o.mounds === 2, [cx, cz] = shared ? [0, spots[0][1]] : spots[0], front = cz + r;
  const tables = o.mounds > 2 ? spots : [[cx, cz]];
  for (const [i, [u, v]] of tables.entries()) {
    put(near, at, u, v + r + .75);
    table(near, stone, seed + i, o.mounds > 2 ? .75 : 1);
    if (o.mounds > 2 && i && pick(20 + i) < .7) { put(near, at, u + r * .75, v + r + .35); headstone(near, stone, seed + i, { h: 1 }); }
  }
  block(out, at, cx, front + .75, .5, .5);
  yield;
  const side = pick(7) < .5 ? -1 : 1;
  put(near, at, cx + side * (shared ? 0 : 1.45), front + (shared ? .1 : .55));
  headstone(near, stone, seed, { h: 1.2 + .5 * pick(8), roof: pick(9) < .45, face: pick(10) < .4 ? PALE : stone });
  if (o.old) return;
  const z = max(front + 1.7, 2.1), x = max(2.5, r + .7);
  if (o.mounds < 3 && (o.royal || pick(11) < .8)) for (const e of [-1, 1]) { put(near, at, e * x, z - .5); pillar(near, stone, seed + e); }
  yield;
  if (o.mounds < 3 && (o.royal || pick(12) < .68)) for (const e of [-1, 1]) {
    put(near, at, e * (x - .15), z + .9, -e * PI / 2);
    official(near, stone, seed + e, { h: 1.5 + .35 * pick(13), soldier: o.soldier && pick(14) < .6 });
    block(out, at, e * (x - .15), z + .9, .3, 1.7);
  }
  yield;
  if (o.royal || o.mounds < 3 && pick(15) < .3) { put(near, at, 0, z + 1.2); lantern(near, stone, seed); block(out, at, 0, z + 1.2, .4, 1.8); }
}

// A plain grave of the 20th century: a small mound and a dark headstone, as in Manguri.
function modern({ far, near, out, at, env, seed }) {
  home(far, at);
  mound(far, at, { cz: -.8, rx: 1.35, h: 1.05, col: grass(env, seed), full: .56, sides: 16 });
  block(out, at, 0, -.8, 1.1, 1);
  put(near, at, 0, 1.1);
  table(near, GRANITE, seed, .7);
  put(near, at, 1.35, .9);
  headstone(near, GRANITE, seed, { h: 1.6, w: .55, face: hash(seed, 2) < .5 ? [.24, .24, .25] : GRANITE });
}

// Cairn of river stones with flat steps, low and long, as on the Imjin and Han.
function* cairn({ far, near, out, at, seed }) {
  home(far, at);
  let y = at.ground(0, 0) - 1.2;
  for (const [i, r] of [4.3, 3.2, 2].entries()) {
    const top = at.ground(0, 0) + .55 + i * .62;
    drum(far, { y0: y, y1: top, r0: r + .25, r1: r, sides: 14, rise: .42, col: DARK, seed: seed + i, sz: .8 });
    kerbTop(far, r, top, .8);
    y = top;
    yield;
  }
  home(near, at);
  rubble(near, at, 0, 3.6, 12, 4, DARK, seed);
  block(out, at, 0, 0, 3, 1.8);
}
const kerbTop = (S, r, y, sz) => { for (let i = 0; i < 14; i++) { const p = k => [Math.sin(k / 7 * PI) * r, y, Math.cos(k / 7 * PI) * r * sz]; S.tri([0, y + .05, 0], p(i), p(i + 1), worn(DARK, i, 3)); } };

// Stone cists: slabs set on edge round a floor, some with their lid still on.
function cists({ far, near, at, env, seed }) {
  home(far, at);
  for (let i = 0; i < 3; i++) {
    const u = (i - 1) * 1.9, v = (hash(seed, i, 3) - .5) * 1.2, turn = (hash(seed, i, 4) - .5) * .5, lid = hash(seed, i, 5) < .4;
    put(far, at, u, v, turn);
    for (const e of [-1, 1]) {
      far.box(e * .42, -.4, 0, .12, .72, 2, worn(GRANITE, seed, i * 4 + e));
      far.box(0, -.4, e * 1, .8, .68, .12, worn(GRANITE, seed, i * 4 + e + 9));
    }
    far.box(0, -.4, 0, .74, .46, 1.9, soil(env, seed));
    if (lid) far.box(.05, .32, .35, 1.15, .16, 1.2, worn(DARK, seed, i), { bottom: true });
  }
  home(near, at);
  rubble(near, at, 0, 1.6, 6, 2.4, GRANITE, seed, .2);
}

export function* make(site) {
  const o = { ...read(site.name, site.seed), octagon: /팔각형/.test(site.name || '') };
  if (o.form === 'none') return;
  if (o.form === 'cairn') yield* cairn(site);
  else if (o.form === 'cist') cists(site);
  else if (o.form === 'modern') modern(site);
  else yield* grave(site, o);
}
