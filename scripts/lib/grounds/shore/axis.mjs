// The middle lines of an outline that is longer than wide, with its two shores: a mole as one run of stations, a pier with arms as several.
//   A station is [lx, lz, rx, rz]: the edge on the left and on the right of whoever walks along the run, in metres.
import { area, inside, lengthOf } from '../shapes.mjs';
import { triangulate } from './triangles.mjs';

export const STEP = 3;      // metres between two sections
const STRAY = .4;    // metres a shore may move when needless stations go
const LONGEST = 24;  // metres between two stations
const ARM = 1.05;    // an arm sticks out by more than this share of its own foot, anything less is a corner
const POINTS = 2400; // of an outline

const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
const gap = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);

/** Mean width of an outline: that of the rectangle with its area and its length round */
export function meanWidth(ring) {
  const [a, half] = [Math.abs(area(ring)), lengthOf([...ring, ring[0]]) / 2];
  return (half - Math.sqrt(Math.max(0, half * half - 4 * a))) / 2;
}

function dense(ring, step) {
  return ring.flatMap((p, i) => {
    const q = ring[(i + 1) % ring.length];
    const n = Math.max(1, Math.round(gap(p, q) / step));
    return Array.from({ length: n }, (_, k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]);
  });
}

/** Takes the corners off the tree of triangles, and tells for what is left who is next to whom */
function prune(P, { tris, next }) {
  const links = next.map(list => new Map(list.map(([o, a, b]) => [o, [a, b]])));
  const gone = new Set();
  /** An end and all that hangs on it as far as the next fork: { cells, fork, side } */
  const branch = end => {
    const cells = [end];
    let [last, at] = [-1, end];
    for (;;) {
      const on = [...links[at].keys()].find(o => o !== last);
      if (on === undefined) return null; // no fork: the whole is one run
      if (links[on].size > 2) return { cells, fork: on, side: links[at].get(on) };
      [last, at] = [at, on];
      cells.push(at);
    }
  };
  for (;;) {
    // all corners at one fork go at once, so that the run ends straight on and not in one of them
    const forks = new Map();
    let least = null;
    for (let t = 0; t < tris.length; t++) {
      if (gone.has(t) || links[t].size !== 1) continue;
      const b = branch(t);
      if (!b) continue;
      const [p, q] = b.side.map(i => P[i]);
      const foot = gap(p, q) || 1e-6;
      const out = Math.max(...b.cells.flatMap(c => tris[c]).map(i => Math.abs((q[0] - p[0]) * (P[i][1] - p[1]) - (q[1] - p[1]) * (P[i][0] - p[0])) / foot));
      if (out / foot >= ARM) continue;
      forks.set(b.fork, [...forks.get(b.fork) || [], b]);
      if (!least || out < least.out) least = { out, fork: b.fork };
    }
    if (!least) return { links, gone };
    for (const { cells } of forks.get(least.fork).slice(0, links[least.fork].size - 1)) {
      for (const c of cells) gone.add(c);
      links[least.fork].delete(cells.at(-1));
    }
  }
}

/** Runs of triangles: the longest way through the tree, then what is left of the arms */
function ways(P, { links, gone }, tris) {
  const middle = t => tris[t].reduce((s, i) => [s[0] + P[i][0] / 3, s[1] + P[i][1] / 3], [0, 0]);
  const used = new Set(gone);
  const far = from => {
    const seen = new Map([[from, [0, -1]]]);
    let best = from;
    const list = [from];
    for (const t of list) {
      for (const o of links[t].keys()) {
        if (seen.has(o) || used.has(o)) continue;
        seen.set(o, [seen.get(t)[0] + gap(middle(t), middle(o)), t]);
        if (seen.get(o)[0] > seen.get(best)[0]) best = o;
        list.push(o);
      }
    }
    const way = [best];
    while (seen.get(way.at(-1))[1] >= 0) way.push(seen.get(way.at(-1))[1]);
    return way;
  };
  const first = tris.findIndex((_, t) => !gone.has(t));
  if (first < 0) return [];
  const out = [{ way: far(far(first)[0]), foot: null }];
  out[0].way.forEach(t => used.add(t));
  for (const { way } of out) { // grows while it is gone through
    for (const t of way) {
      for (const [o, side] of links[t]) {
        if (used.has(o)) continue;
        const arm = far(o).reverse();
        arm.forEach(q => used.add(q));
        out.push({ way: arm, foot: side });
      }
    }
  }
  return out;
}

/** Where the line through p across the way d meets the outline first, to the left (-1) or right (1); at most `most` metres off */
function shoreAt(ring, p, d, side, most) {
  const [nx, nz] = [-d[1] * side, d[0] * side];
  let best = most;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = [ring[j][0] - p[0], ring[j][1] - p[1]];
    const [ex, ez] = [ring[i][0] - ring[j][0], ring[i][1] - ring[j][1]];
    const det = ex * nz - ez * nx;
    if (Math.abs(det) < 1e-9) continue;
    const t = (ex * az - ez * ax) / det;
    const s = (nx * az - nz * ax) / det;
    if (s >= 0 && s <= 1 && t > 0 && t < best) best = t;
  }
  return best;
}

function smooth(line, times) {
  let L = line;
  for (let k = 0; k < times; k++) L = L.map((p, i) => (i && i < L.length - 1 ? [(L[i - 1][0] + 2 * p[0] + L[i + 1][0]) / 4, (L[i - 1][1] + 2 * p[1] + L[i + 1][1]) / 4] : p));
  return L;
}

function resample(line, step) {
  const total = lengthOf(line);
  const n = Math.max(1, Math.round(total / step));
  const out = [line[0]];
  let [i, run] = [1, 0];
  for (let k = 1; k < n; k++) {
    const want = total * k / n;
    while (run + gap(line[i - 1], line[i]) < want) run += gap(line[i - 1], line[i++]);
    const t = (want - run) / gap(line[i - 1], line[i]);
    out.push(line[i].map((v, q) => line[i - 1][q] + (v - line[i - 1][q]) * t));
  }
  return [...out, line.at(-1)];
}

/** Ways of a line at each of its points, as unit vectors. From two points off on either side, so that a kink turns softly */
export const headings = (line, reach = 1) => line.map((_, i) => {
  const [a, b] = [line[Math.max(0, i - reach)], line[Math.min(line.length - 1, i + reach)]];
  const l = gap(a, b) || 1;
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
});

/**
 * Fewer stations: those stay without which a shore would move, or the height that may stand behind its four numbers, and no two lie too far apart.
 * keep(i): one that has to stay. Answers their places in the run
 */
export function thin(run, keep = () => false, { stray = STRAY, longest = LONGEST } = {}) {
  const middle = i => middleOf(run[i]);
  const out = new Set([0, run.length - 1]);
  const split = (a, b) => {
    let [most, at] = [0, -1];
    for (let i = a + 1; i < b; i++) {
      const t = (i - a) / (b - a);
      const off = k => run[a][k] + (run[b][k] - run[a][k]) * t - run[i][k];
      // the stations lie evenly, so where one lies along the run does not matter
      const d = Math.max(Math.hypot(off(0), off(1)), Math.hypot(off(2), off(3)), run[i].length > 4 ? 4 * Math.abs(off(4)) : 0) + (keep(i) ? 1e3 : 0);
      if (d > most) [most, at] = [d, i];
    }
    if (most <= stray) {
      if (b - a < 2 || gap(middle(a), middle(b)) <= longest) return;
      at = Math.floor((a + b) / 2);
    }
    out.add(at);
    split(a, at);
    split(at, b);
  };
  split(0, run.length - 1);
  return [...out].sort((a, b) => a - b);
}

/** Stations along a middle line whose shores are those of the outline. feet: [[p, q] ...] where arms begin, whose shores are not its own. foot: its own, if it is an arm */
function sections(line, ring, half, feet, foot) {
  const L = resample(line, STEP);
  const D = headings(L, 2);
  const halves = L.map((p, i) => [-1, 1].map(s => shoreAt(ring, p, D[i], s, 4 * half)));
  // beside the foot of an arm the shore is as far off as before and behind it, and an arm is as wide as its foot until it has left the other run
  const usual = [0, 1].map(k => [...halves.map(h => h[k])].sort((a, b) => a - b)[L.length >> 1]);
  const run = L.map((p, i) => {
    const [dx, dz] = D[i];
    const [a, b] = halves[i].map((h, k) => {
      const beside = feet.some(([q, r]) => {
        const m = mid(q, r);
        return gap(m, p) < h && ((m[0] - p[0]) * -dz + (m[1] - p[1]) * dx) * (k ? 1 : -1) > 0 && Math.abs((m[0] - p[0]) * dx + (m[1] - p[1]) * dz) < gap(q, r) / 2 + 2;
      });
      const most = foot && gap(p, mid(...foot)) < gap(...foot) ? gap(...foot) / 2 : beside ? usual[k] * 1.1 : Infinity;
      return Math.max(.3, Math.min(h, most));
    });
    return [p[0] + dz * a, p[1] - dx * a, p[0] - dz * b, p[1] + dx * b];
  });
  // at a sharp bend the inner shore does not run backwards
  for (let i = 1; i < run.length; i++) {
    for (const k of [0, 2]) if ((run[i][k] - run[i - 1][k]) * D[i][0] + (run[i][k + 1] - run[i - 1][k + 1]) * D[i][1] < 0) run[i].splice(k, 2, run[i - 1][k], run[i - 1][k + 1]);
  }
  return run;
}

/** Runs of an outline, the longest first, a station every STEP metres: [{ run: [[lx, lz, rx, rz] ...], arm }]. arm: it begins at the shore of another run */
export function runsOf(ring) {
  const width = meanWidth(ring);
  const round = lengthOf([...ring, ring[0]]);
  const P = dense(ring, Math.max(Math.min(Math.max(width / 2.5, .8), 5), round / POINTS));
  const T = triangulate(P);
  const tree = prune(P, T);
  const all = ways(P, tree, T.tris);
  const feet = all.filter(w => w.foot).map(w => w.foot.map(i => P[i]));
  return all.map(({ way, foot }) => {
    const line = foot ? [mid(...foot.map(i => P[i]))] : [];
    for (let i = 1; i < way.length; i++) line.push(mid(...tree.links[way[i - 1]].get(way[i]).map(k => P[k])));
    if (line.length < 2) {
      const c = way.map(t => T.tris[t].reduce((s, i) => [s[0] + P[i][0] / 3, s[1] + P[i][1] / 3], [0, 0]));
      line.push(...c);
    }
    const soft = smooth(line, 6).filter((p, i, all) => !i || gap(p, all[i - 1]) > .05);
    if (soft.length < 2) return null;
    // on to the end of the outline
    const on = (a, b) => {
      const l = gap(a, b);
      const d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      const free = shoreAt(ring, b, [d[1], -d[0]], 1, 3 * width + 4);
      return inside(b[0], b[1], ring) && free < 3 * width + 4 ? [b[0] + d[0] * (free - .05), b[1] + d[1] * (free - .05)] : null;
    };
    const back = Math.min(soft.length - 1, 4);
    const head = on(soft.at(-1 - back), soft.at(-1));
    const tail = foot ? null : on(soft[back], soft[0]);
    const whole = [...(tail ? [tail] : []), ...soft, ...(head ? [head] : [])];
    return { run: sections(whole, ring, width, feet, foot && foot.map(i => P[i])), arm: !!foot };
  }).filter(Boolean);
}

/** A run of the given half width along a mapped line */
export function runAlong(line, half) {
  const L = resample(line, STEP);
  const D = headings(L, 1);
  return L.map(([x, z], i) => [x + D[i][1] * half, z - D[i][0] * half, x - D[i][1] * half, z + D[i][0] * half]);
}

export const middleOf = ([a, b, c, d]) => [(a + c) / 2, (b + d) / 2];
export const widthOf = ([a, b, c, d]) => Math.hypot(a - c, b - d);
