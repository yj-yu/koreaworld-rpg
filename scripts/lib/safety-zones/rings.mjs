// Closed safety zones from the painted lines of B2 531 (안전지대). The survey stores each side of a zone as a line of its own,
// in any order and direction. Follow the ends that meet, close what is left open by less than its own width, and drop what
// is no area: lone lines, slivers and shapes that cross themselves.
import { cellMap } from '../regional-decks/road-net.mjs';
const { hypot, abs, min, max } = Math;
const MEET = .35;

export const area = P => { let s = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) s += (P[j][0] - P[0][0]) * (P[i][1] - P[0][1]) - (P[i][0] - P[0][0]) * (P[j][1] - P[0][1]); return s / 2; };
export const length = P => { let s = 0; for (let i = 1; i < P.length; i++) s += hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return s; };
export const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
export const box = P => P.reduce((b, [x, z]) => [min(b[0], x), min(b[1], z), max(b[2], x), max(b[3], z)], [Infinity, Infinity, -Infinity, -Infinity]);

// lines: [{ P, type }]. Gives { P, type, gap }: an open list of corners (the last one joins the first).
export function chainLines(lines) {
  const ends = cellMap(1), used = new Set(), out = [];
  lines.forEach((l, i) => { ends.add(...l.P[0], [i, 0]); ends.add(...l.P.at(-1), [i, 1]); });
  const at = (i, e) => e ? lines[i].P.at(-1) : lines[i].P[0];
  const follow = (i, e) => { // the one other end that meets this one
    const [x, z] = at(i, e); let hit = null;
    for (const [j, f] of ends.near(x, z, MEET)) { if (j === i || used.has(j)) continue; const [X, Z] = at(j, f); if (hypot(X - x, Z - z) > MEET) continue; if (hit) return null; hit = [j, f]; }
    return hit;
  };
  for (let i = 0; i < lines.length; i++) {
    if (used.has(i)) continue;
    let a = [i, 0]; const back = new Set([i]);
    for (let n = follow(...a); n && !back.has(n[0]); n = follow(...a)) { back.add(n[0]); a = [n[0], 1 - n[1]]; }
    const P = [], kinds = new Map();
    for (let [j, e] = a, n; ; [j, e] = n) { // e: the end where this line is entered
      used.add(j); const q = e ? lines[j].P.toReversed() : lines[j].P;
      P.push(...(P.length && hypot(P.at(-1)[0] - q[0][0], P.at(-1)[1] - q[0][1]) < MEET ? q.slice(1) : q));
      kinds.set(lines[j].type, (kinds.get(lines[j].type) || 0) + length(q));
      n = follow(j, 1 - e); if (!n) break;
    }
    const gap = hypot(P[0][0] - P.at(-1)[0], P[0][1] - P.at(-1)[1]);
    out.push({ P, gap, type: [...kinds].sort((p, q) => q[1] - p[1])[0][0] });
  }
  return out;
}

// Corners that matter: within 6 cm of the surveyed line.
export function simplify(P, e = .06) {
  const keep = new Uint8Array(P.length), run = (a, b) => {
    const [ax, az] = P[a], dx = P[b][0] - ax, dz = P[b][1] - az, l = hypot(dx, dz); let k = 0, m = e;
    for (let i = a + 1; i < b; i++) { const x = P[i][0] - ax, z = P[i][1] - az, d = l > .01 ? abs(x * dz - z * dx) / l : hypot(x, z); if (d > m) { m = d; k = i; } }
    if (k) { keep[k] = 1; run(a, k); run(k, b); }
  };
  keep[0] = keep[P.length - 1] = 1; run(0, P.length - 1); return P.filter((_, i) => keep[i]);
}

const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
export function simple(P) {
  const n = P.length;
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (!i && j === n - 1) continue;
    const a = P[i], b = P[i + 1], c = P[j], d = P[(j + 1) % n];
    if (cross(a, b, c) * cross(a, b, d) < -1e-9 && cross(c, d, a) * cross(c, d, b) < -1e-9) return false; // touching is not crossing
  }
  return true;
}

export function closeZones(lines, count = {}) {
  const drop = why => { count[why] = (count[why] || 0) + 1; }, zones = [], seen = cellMap(4);
  for (const { P, gap, type } of chainLines(lines)) {
    const l = length(P);
    if (P.length < 3 || gap > min(12, .34 * l)) { drop('open'); continue; }
    let Q = simplify(gap < .5 ? [...P.slice(0, -1), P[0]] : [...P, P[0]]).slice(0, -1).map(q => q.map(v => Math.round(v * 50) / 50)); // the grid of the packs
    Q = Q.filter((p, i) => hypot(p[0] - Q.at(i - 1)[0], p[1] - Q.at(i - 1)[1]) > .08);
    const A = Q.length < 3 ? 0 : area(Q), S = l + gap;
    // Thinner than a third of a metre there is no room between the two lines.
    if (abs(A) < 1.2 || 2 * abs(A) / S < .3) { drop('sliver'); continue; }
    if (Q.length > 200 || !simple(Q)) { drop('crossed'); continue; }
    if (A < 0) Q.reverse();
    const [x0, z0, x1, z1] = box(Q), x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    let twin = false; for (const o of seen.near(x, z, 1)) if (hypot(o.x - x, o.z - z) < .6 && abs(o.area / abs(A) - 1) < .1) twin = true;
    if (twin) { drop('twice'); continue; }
    const zone = { P: Q, x, z, area: abs(A), yellow: type[0] === '1', closed: gap < .5 };
    seen.add(x, z, zone); zones.push(zone);
  }
  return zones;
}
