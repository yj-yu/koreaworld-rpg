// Where one can walk on piers and breakwaters, and what stops boats, swimmers and walkers at them
import { NOTE } from './format.js';
import { PARAPET, crownOf, parapetAt } from './body.js';
import { RAIL } from './deck.js';

const JOIN = .35;  // metres that strips go on over a joint, so that no gap opens in a bend
const STEP = .35;  // metres below the top up to which a mole stops who comes from the side
const THIN = .12;

/** An outline of the world that stops everything between two heights */
function stop(out, site, P, low, top) {
  const pts = new Float32Array(P.flatMap(([x, , z]) => [x + site.x, z + site.z]));
  const [xs, zs] = [0, 1].map(k => pts.filter((_, i) => i % 2 === k));
  out.coll.push({ pts, x0: Math.min(...xs), z0: Math.min(...zs), x1: Math.max(...xs), z1: Math.max(...zs), low, top });
}

const mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);
const add = (p, v, t) => [p[0] + v[0] * t, p[1], p[2] + v[2] * t];

const RAILED = new Set(['deck', 'trestle']);
const MASS = new Set(['units', 'stone', 'groyne', 'detached', 'caisson', 'quay']);

export function walk(site, out) {
  const crown = crownOf(site);
  const bare = site.notes & NOTE.bare;
  for (let i = 1; i < crown.length; i++) {
    const [a, b] = [crown[i - 1], crown[i]];
    const [p, q] = [mid(a.left, a.right), mid(b.left, b.right)];
    const long = Math.hypot(q[0] - p[0], q[2] - p[2]);
    if (long < .05) continue;
    const way = [(q[0] - p[0]) / long, 0, (q[2] - p[2]) / long];
    const half = Math.min(...[a, b].map(s => Math.hypot(s.left[0] - s.right[0], s.left[2] - s.right[2]))) / 2;
    if (!bare && half > .2) {
      const slope = (q[1] - p[1]) / long;
      const s = add(p, way, -JOIN);
      out.path(site.x + s[0], site.z + s[2], p[1], Math.atan2(-way[2], way[0]), [[0, -slope * JOIN], [long + 2 * JOIN, slope * (long + JOIN)]], half);
    }
    const low = site.water - 1.5;
    if (MASS.has(site.kind) && !bare) stop(out, site, [a.left, b.left, b.right, a.right], low, Math.min(a.y, b.y) - STEP);
    if (RAILED.has(site.kind)) {
      [['left', 1], ['right', 2]].forEach(([side, bit]) => {
        if (site.open[i - 1] & bit) return;
        const e = bit === 1 ? -1 : 1;
        stop(out, site, [a[side], b[side], add(b[side], b.n, THIN * e), add(a[side], a.n, THIN * e)], Math.min(a.y, b.y) - .4, Math.max(a.y, b.y) + RAIL);
      });
    }
  }
  if (PARAPET[site.kind]) {
    [NOTE.left, NOTE.right].forEach((bit, side) => {
      if (!(site.notes & bit)) return;
      const P = crown.map(s => parapetAt(site, s, side));
      for (let i = 1; i < P.length; i++) {
        const [p, q] = [P[i - 1], P[i]];
        stop(out, site, [p.outer, q.outer, q.inner, p.inner], Math.min(p.outer[1], q.outer[1]) - .4, Math.max(p.outer[1], q.outer[1]) + p.high);
      }
    });
  }
  if (RAILED.has(site.kind)) {
    for (const [s, o, bit] of [[crown[0], crown[1], NOTE.tail], [crown.at(-1), crown.at(-2), NOTE.head]]) {
      if (!(site.notes & bit)) continue;
      const d = [o.left[0] - s.left[0], 0, o.left[2] - s.left[2]];
      const l = Math.hypot(...d) || 1;
      const inn = d.map(v => v / l);
      stop(out, site, [s.left, s.right, add(s.right, inn, THIN), add(s.left, inn, THIN)], s.y - .4, s.y + RAIL);
    }
  }
}

