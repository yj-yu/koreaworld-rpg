// Last step of the two-wheeler bake: drops the faces nobody can see and merges what stays flat within a small error.
// Triangles before `from` (wheels, cowls, lamp lenses) are already cut for their level and stay as drawn.
import { BufferAttribute } from 'three';
import { outside, simplify } from './lighten.js';

const STEP = [.010, .006, .004], ERROR = [.055, .008, .0026], NORMAL = [.002, .007, .012]; // metres, for the far, plain and detailed level

export function thin(root) {
  const { from, level, made, colors, wheels } = root.userData.thin, mesh = root.children[0], g = mesh.geometry, get = k => Array.from(g.attributes[k].array);
  // A bike with materials gets its plain colours back: the shaded ones of models.js paintNormals stood in for the light the shader now has.
  const p = get('position'), n = get('normal'), c = colors ? Array.from(colors) : get('color'), seen = outside(p, STEP[level]);
  const pick = a => a.filter((_, i) => i >= from * 9 && seen[i / 9 | 0]), q = { p: pick(p), n: pick(n), c: pick(c) }, ids = new Map(), kinds = made?.filter((_, t) => t >= from && seen[t]);
  // Colours count as materials, so that a border between two of them only slides along itself.
  q.m = Uint8Array.from({ length: q.p.length / 9 }, (_, t) => { const k = [...q.c.slice(t * 9, t * 9 + 3).map(v => v.toFixed(3)), kinds?.[t]].join(); if (!ids.has(k)) ids.set(k, ids.size); return ids.get(k); });
  const kindOf = []; if (made) q.m.forEach((m, t) => { kindOf[m] = kinds[t]; });
  const r = simplify(q, ERROR[level], { normal: NORMAL[level], keep: true, prune: level === 1 }), out = { p: p.slice(0, from * 9).concat(r.p), n: n.slice(0, from * 9).concat(r.n), c: c.slice(0, from * 9).concat(r.c) };
  if (made) { const kind = made.slice(0, from).concat(r.m.map(m => kindOf[m])); shade(out, kind, wheels, [.02, .012, .008][level]); sign(out.c, kind); }
  hang(out, from);
  for (const [k, v] of [['position', out.p], ['normal', out.n], ['color', out.c]]) g.setAttribute(k, new BufferAttribute(new Float32Array(v), 3));
  g.computeBoundingBox(); g.computeBoundingSphere();
  if (made) delete root.userData.thin;
}

// Material number (scooter.js MADE) in the low three bits of the stored blue byte. packer.js stores value ** (1 / 2.2) * 255.
function sign(c, kind) {
  for (let i = 0; i < c.length; i += 3) {
    const k = kind[i / 9 | 0], byte = Math.round(Math.min(1, Math.max(0, c[i + 2])) ** (1 / 2.2) * 255);
    let b = byte - (byte & 7) + k; if (b - byte > 4) b -= 8; else if (byte - b > 4) b += 8;
    if (b > 255) b -= 8; if (b < 0) b += 8;
    c[i + 2] = (b / 255) ** 2.2;
  }
}

// How much of the sky a corner sees past the rest of the bike, from depth images of 40 directions. Wheels turn and lamps glow: left alone.
function shade(o, kind, wheels, step) {
  const { p, n, c } = o, T = p.length / 9, all = p.length / 3, open = new Float32Array(all), back = new Float32Array(all), sum = new Float32Array(all), sumB = new Float32Array(all);
  for (let d = 0; d < 40; d++) {
    const y = -.25 + 1.23 * (d + .5) / 40, a = d * 2.39996, w = Math.sqrt(1 - y * y), D = [w * Math.cos(a), y, w * Math.sin(a)], h = Math.hypot(D[0], D[2]), U = [-D[2] / h, 0, D[0] / h], V = [D[1] * U[2], D[2] * U[0] - D[0] * U[2], -D[1] * U[0]];
    const N = Math.ceil(3.2 / step), z = new Float32Array(N * N).fill(-9), q = new Float32Array(all * 3), dot = (A, i) => A[0] * p[i] + A[1] * p[i + 1] + A[2] * p[i + 2];
    for (let i = 0; i < all; i++) { q[i * 3] = dot(U, i * 3) / step + N / 2; q[i * 3 + 1] = dot(V, i * 3) / step + N / 2; q[i * 3 + 2] = dot(D, i * 3); }
    for (let t = 0; t < T; t++) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = q.subarray(t * 9, t * 9 + 9), E = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(E) < 1e-6) continue;
      for (let Y = Math.ceil(Math.min(ay, by, cy)); Y <= Math.max(ay, by, cy); Y++) for (let X = Math.ceil(Math.min(ax, bx, cx)); X <= Math.max(ax, bx, cx); X++) {
        const s = ((X - ax) * (cy - ay) - (cx - ax) * (Y - ay)) / E, r = ((bx - ax) * (Y - ay) - (X - ax) * (by - ay)) / E; if (s < 0 || r < 0 || s + r > 1) continue;
        const v = az + s * (bz - az) + r * (cz - az); if (v > z[Y * N + X]) z[Y * N + X] = v;
      }
    }
    for (let i = 0; i < all; i++) {
      const f = D[0] * n[i * 3] + D[1] * n[i * 3 + 1] + D[2] * n[i * 3 + 2], g = Math.abs(f); if (g < .05) continue;
      // Look from 1.5 cm off the surface, on the side that faces this direction.
      const s = Math.sign(f) * .015, X = Math.round(q[i * 3] + s * (U[0] * n[i * 3] + U[2] * n[i * 3 + 2]) / step), Y = Math.round(q[i * 3 + 1] + s * (V[0] * n[i * 3] + V[1] * n[i * 3 + 1] + V[2] * n[i * 3 + 2]) / step), free = z[Y * N + X] < q[i * 3 + 2] + g * .015 + step * 1.5 ? g : 0;
      if (f > 0) { sum[i] += g; open[i] += free; } else { sumB[i] += g; back[i] += free; }
    }
  }
  for (let i = 0; i < all; i++) {
    const t = i / 3 | 0; if (t < wheels || kind[t] === 5 || kind[t] === 7) continue;
    // Faces are drawn on both sides, and some are wound inwards: the lighter side counts. Five steps keep the corners shared.
    const v = Math.max(sum[i] ? open[i] / sum[i] : 0, sumB[i] ? back[i] / sumB[i] : 0), k = Math.round(Math.min(1, v * 1.15) * 4) / 4 * .68 + .32;
    for (let j = 0; j < 3; j++) c[i * 3 + j] *= k;
  }
}

// The street renderer turns every loose piece inside a wheel's outline with that wheel (sign-wheel.js wheelAxes). Fixed pieces there, the
// calliper or an axle nut, are tied to the body by one flat triangle that reaches out of the outline.
function hang(o, from) {
  const at = i => o.p.slice(i * 3, i * 3 + 3), key = i => at(i).map(v => Math.round(v * 500)).join(), par = new Map(), find = k => { while (par.get(k) !== k) k = par.get(k); return k; };
  const a = from * 3, b = o.p.length / 3;
  for (let i = a; i < b; i++) if (!par.has(key(i))) par.set(key(i), key(i));
  for (let i = a; i < b; i += 3) for (const j of [1, 2]) par.set(find(key(i)), find(key(i + j)));
  const tops = new Map(); // highest vertex of every piece
  for (let i = a; i < b; i++) { const k = find(key(i)), t = tops.get(k); if (t === undefined || o.p[i * 3 + 1] > o.p[t * 3 + 1]) tops.set(k, i); }
  let hook = a; for (let i = a; i < b; i++) if (o.p[i * 3 + 1] > o.p[hook * 3 + 1]) hook = i;
  for (const t of tops.values()) if (o.p[t * 3 + 1] < .62) for (const k of ['p', 'n', 'c']) { const from = k === 'p' ? [t, hook, hook] : [t, t, t]; for (const i of from) o[k].push(...o[k].slice(i * 3, i * 3 + 3)); }
}
