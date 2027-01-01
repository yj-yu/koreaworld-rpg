// Which pieces a playground gets and where: the free space of every piece (public/grounds/playgrounds/equipment.js) lies on the surface, clear of what the
// game has there and of the free space of the others. ESTIMATED: the choice by the size of the ground, as catalogues and rules of thumb have it.
import { hash } from '../../../../public/nature/kit.js';
import { PIECES, roomOf, turnedBox } from '../../../../public/grounds/playgrounds/equipment.js';
import { area } from '../shapes.mjs';
import { from2 } from './place.mjs';

const STEP = .5;    // metres of the raster on which spaces are laid out
const EDGE = .6;    // metres from the middle of a square to the outline
const HALF = .36;   // from there to its corners
const GAP = .3;     // metres from a piece's space to a building

const apart = (u, v) => Math.sqrt(u * u + v * v);

/** Squares of half a metre over a ring in its own frame. free[k]: the square lies inside and nothing of blocks { lines: { a, b, reach }, buildings } is there */
function raster(ring, { lines, buildings }) {
  const [us, vs] = [0, 1].map(k => ring.map(p => p[k]));
  const [u0, v0] = [Math.min(...us), Math.min(...vs)];
  const [n, m] = [Math.ceil((Math.max(...us) - u0) / STEP), Math.ceil((Math.max(...vs) - v0) / STEP)];
  const free = new Uint8Array(n * m);
  // the squares whose middles lie in a polygon, row by row
  const fill = (P, value) => {
    for (let i = 0; i < n; i++) {
      const u = u0 + (i + .5) * STEP;
      const cuts = [];
      P.forEach(([a, b], k) => {
        const [c, d] = P[(k + 1) % P.length];
        if ((a > u) !== (c > u)) cuts.push(b + (d - b) * (u - a) / (c - a));
      });
      cuts.sort((a, b) => a - b);
      for (let k = 0; k + 1 < cuts.length; k += 2) {
        const [from, to] = [Math.max(0, Math.ceil((cuts[k] - v0) / STEP - .5)), Math.min(m, Math.ceil((cuts[k + 1] - v0) / STEP - .5))];
        if (to > from) free.fill(value, i * m + from, i * m + to);
      }
    }
  };
  const along = (a, b, reach) => {
    const span = (k, o, most) => [Math.max(0, Math.floor((Math.min(a[k], b[k]) - reach - o) / STEP)), Math.min(most, Math.ceil((Math.max(a[k], b[k]) + reach - o) / STEP))];
    const [[i0, i1], [j0, j1]] = [span(0, u0, n), span(1, v0, m)];
    for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) if (from2(u0 + (i + .5) * STEP, v0 + (j + .5) * STEP, a, b) < reach * reach) free[i * m + j] = 0;
  };
  fill(ring, 1);
  ring.forEach((p, k) => along(p, ring[(k + 1) % ring.length], EDGE));
  for (const { a, b, reach } of lines) along(a, b, reach + HALF);
  for (const P of buildings) {
    fill(P, 0);
    P.forEach((p, k) => along(p, P[(k + 1) % P.length], GAP + HALF));
  }
  return { u0, v0, n, m, free };
}

/** Number of taken squares left of and above each corner */
function sums({ n, m, free }) {
  const S = new Int32Array((n + 1) * (m + 1));
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) S[(i + 1) * (m + 1) + j + 1] = S[i * (m + 1) + j + 1] + S[(i + 1) * (m + 1) + j] - S[i * (m + 1) + j] + 1 - free[i * m + j];
  return S;
}

/** The free place of a space { room } with the lowest cost(u, v, q), and it is taken */
function put(R, room, cost, turns = [0, 1, 2, 3]) {
  const S = sums(R);
  const w = R.m + 1;
  let best = null;
  for (const q of turns) {
    const [a, b, c, d] = turnedBox(room, q);
    const [p, r] = [Math.ceil((b - a) / STEP - 1e-6), Math.ceil((d - c) / STEP - 1e-6)];
    for (let i = 0; i + p <= R.n; i++) {
      for (let j = 0; j + r <= R.m; j++) {
        if (S[(i + p) * w + j + r] - S[i * w + j + r] - S[(i + p) * w + j] + S[i * w + j]) continue;
        const u = R.u0 + i * STEP + (p * STEP - b + a) / 2 - a;
        const v = R.v0 + j * STEP + (r * STEP - d + c) / 2 - c;
        const k = cost(u, v, q);
        if (!best || k < best.k - 1e-9) best = { k, u, v, q, i, j, p, r };
      }
    }
  }
  if (!best) return null;
  for (let i = best.i; i < best.i + best.p; i++) R.free.fill(0, i * R.m + best.j, i * R.m + best.j + best.r);
  return { u: best.u, v: best.v, q: best.q };
}

/** Names of the pieces for a ground of so many free square metres, the most wanted first. Lists stand for the first that fits */
export function wishes(size, { setting, sand, seed }) {
  const by = (k, list) => list[Math.floor(hash(seed, k, 11) * list.length)];
  const out = [size > 650 ? ['fort', 'castle', 'tower'] : size > 230 ? ['castle', 'tower'] : ['tower', 'dome', 'ladder']];
  if (size > 110) out.push(['swings', 'seesaw']);
  out.push(['rider']);
  if (size > 170) out.push(['seesaw', 'rider']);
  if (size > 260) out.push(['rider'], [by(1, ['roundabout', 'dome', 'ladder']), 'rider']);
  if (size > 420) out.push([by(2, ['bars', 'ladder', 'logs'])], [by(3, sand ? ['logs', 'dome'] : ['sandpit', 'logs'])]);
  if (size > 700) out.push(['swings'], [by(4, ['dome', 'roundabout'])], ['bars']);
  if (size > 1200) out.push(['castle', 'tower'], ['seesaw'], ['logs']);
  // people of a school have the bars of the school yard
  return setting === 'school' ? out.filter(w => w[0] !== 'bars') : out;
}

/**
 * ring: [[u, v] ...] in the frame of the playground. blocks: what the game has there in the same frame, footpaths too. entrance: [u, v] on the ring.
 * machines: how many exercise machines may stand at its edge
 */
export function layOut(ring, { setting, sand, seed, entrance, machines, blocks }) {
  const base = raster(ring, blocks);
  const [eu, ev] = entrance;
  // a way in of two by two metres stays free
  for (let i = 0; i < base.n; i++) for (let j = 0; j < base.m; j++) if (apart(base.u0 + (i + .5) * STEP - eu, base.v0 + (j + .5) * STEP - ev) < 2) base.free[i * base.m + j] = 0;
  const size = base.free.reduce((s, v) => s + v, 0) * STEP * STEP;
  const edge = (u, v) => {
    let least = Infinity;
    for (let k = 0; k < ring.length; k++) least = Math.min(least, from2(u, v, ring[k], ring[(k + 1) % ring.length]));
    return Math.sqrt(least);
  };
  const middle = [0, 1].map(k => ring.reduce((s, p) => s + p[k], 0) / ring.length);
  const long = Math.max(...ring.map(p => p[0]));

  const tryFrom = first => {
    const R = { ...base, free: base.free.slice() };
    const out = [];
    for (const names of wishes(size, { setting, sand, seed })) {
      const near = out[0];
      const cost = near ? (u, v) => apart(u - near.u, v - near.v) : first;
      for (const name of names) {
        const at = put(R, roomOf(name, sand), cost, PIECES[name].turns);
        if (!at) continue;
        out.push({ name, ...at });
        break;
      }
    }
    return { R, out };
  };
  // in the middle, or at one end where that leaves room for more
  const [a, b] = [(u, v) => apart(u - middle[0], v - middle[1]), (u, v) => apart(u + long, v - middle[1])].map(tryFrom);
  const { R, out } = b.out.length > a.out.length ? b : a;

  const add = (name, cost, turns = PIECES[name].turns) => {
    const at = put(R, roomOf(name, sand), cost, turns);
    if (at) out.push({ name, ...at });
    return at;
  };
  // the sign is read by those who come in: its front looks out through the entrance
  const facing = Math.atan2(eu - middle[0], ev - middle[1]);
  add('notice', (u, v) => apart(u - eu, v - ev), [(Math.round(facing / (Math.PI / 2)) % 4 + 4) % 4]);
  if (size > 240 && hash(seed, 5, 11) < .7) add('pergola', edge);
  for (let i = 0; i < Math.min(4, 1 + Math.floor(size / 160)); i++) {
    const seats = out.filter(p => p.name === 'seat');
    add('seat', (u, v) => edge(u, v) - .04 * Math.min(12, ...seats.map(p => apart(p.u - u, p.v - v))));
  }
  for (let i = 0, last = null; i < machines; i++) last = add('machine', last ? (u, v) => apart(u - last.u, v - last.v) + edge(u, v) : (u, v) => 2 * edge(u, v) - .2 * apart(u - eu, v - ev)) || last;
  return { pieces: out, size };
}

/** Whether ears of a ring fill it: a simple outline without folds */
export const fills = (ring, triangles) => Math.abs(triangles.reduce((s, t) => s + Math.abs(area(t.map(i => ring[i]))), 0) - Math.abs(area(ring))) < .02 * Math.abs(area(ring));
