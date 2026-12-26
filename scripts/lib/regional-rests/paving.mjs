// Where a rest area is paved. The outline and the lanes are measured. That the ground is asphalt within a bay's depth of a lane is
// an estimate for service areas, whose outlines also hold lawns and buildings. A rest stop is paved all over.
import { segD } from '../korea-cells.mjs';
import { inside } from './sites.mjs';
import { lookup } from './surroundings.mjs';

const { abs, ceil, floor, hypot, max, min } = Math;
export const STEP = 4, BESIDE = 9.5, LONGEST = 14, RAMP = 3.8;
const FINE = .5, FAR = 10;

// Metres from a point to the lanes of some roles, FAR at most.
export function toPaths(paths, roles) {
  const S = []; for (const p of paths) if (roles.includes(p.role)) for (let i = 1; i < p.P.length; i++) S.push([...p.P[i - 1], ...p.P[i]]);
  const at = lookup(S.map(s => [min(s[0], s[2]), min(s[1], s[3]), max(s[0], s[2]), max(s[1], s[3]), s]), FAR);
  return (x, z) => { let d = FAR; for (const s of at(x, z)) d = min(d, segD(x, z, ...s)); return d; };
}

// Strips across the site every STEP metres along its road: [{ k (step number), n0, n1 }], clear of buildings and drawn roads.
export function strips(site, f, near, stop) {
  const R = site.ring.map(p => f.to(...p)), u0 = floor(min(...R.map(p => p[0])) / STEP), u1 = ceil(max(...R.map(p => p[0])) / STEP), n0 = min(...R.map(p => p[1])), n1 = max(...R.map(p => p[1])), lane = toPaths(site.paths, ['through', 'in', 'out']), out = [];
  for (let k = u0; k < u1; k++) {
    const u = (k + .5) * STEP; let from = null;
    for (let n = floor(n0 / FINE) * FINE; n <= n1 + FINE; n += FINE) {
      const [x, z] = f.from(u, n), ok = inside(x, z, site.ring) && (stop || lane(x, z) < BESIDE) && near.offRoad(x, z) > -.2 && !near.built(x, z, .3);
      if (ok && from === null) from = n;
      if (!ok && from !== null) { cut(out, k, from - FINE / 2, n - FINE / 2); from = null; }
    }
  }
  return joined(out);
}
// Strips of the same reach that follow each other become one of up to three steps: { k, m (steps), n0, n1 }.
function joined(S) {
  const out = [], open = [];
  for (const s of S) {
    const i = open.findIndex(q => q.k + q.m === s.k && q.m < 3 && abs(q.n0 - s.n0) < .55 && abs(q.n1 - s.n1) < .55);
    if (i >= 0) open[i].m++; else { const q = { ...s, m: 1 }; out.push(q); open.push(q); }
    while (open.length && open[0].k + 3 < s.k) open.shift();
  }
  return out;
}
// Long strips are cut so that each can lie flat on ground that bends.
function cut(out, k, a, b) { if (b - a < 1) return; const n = ceil((b - a) / LONGEST); for (let i = 0; i < n; i++) out.push({ k, n0: a + (b - a) * i / n, n1: a + (b - a) * (i + 1) / n }); }

// The parts of the ways in and out that the game draws no road for: [{ P }], polylines to be paved RAMP wide.
export function ramps(site, near) {
  const out = [];
  for (const { role, P } of site.paths) if (role !== 'through') {
    let run = [];
    const end = () => { if (run.length > 1 && hypot(run.at(-1)[0] - run[0][0], run.at(-1)[1] - run[0][1]) > 6) out.push(run); run = []; };
    for (let i = 1; i < P.length; i++) {
      const l = hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]), m = max(1, ceil(l / 2));
      for (let k = i > 1 ? 1 : 0; k <= m; k++) { const x = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k / m, z = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k / m; if (near.offRoad(x, z) > -1.2 && !inside(x, z, site.ring) && !near.built(x, z, 1.5)) run.push([x, z]); else end(); }
    }
    end();
  }
  return out;
}
