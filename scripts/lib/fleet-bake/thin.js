// Last step of the two-wheeler bake: drops the faces nobody can see and merges what stays flat within a small error.
// Triangles before `from` (wheels, cowls, lamp lenses) are already cut for their level and stay as drawn.
import { BufferAttribute } from 'three';
import { outside, simplify } from './lighten.js';

const STEP = [.010, .006, .004], ERROR = [.055, .008, .0026], NORMAL = [.002, .007, .012]; // metres, for the far, plain and detailed level

export function thin(root) {
  const { from, level } = root.userData.thin, mesh = root.children[0], g = mesh.geometry, get = k => Array.from(g.attributes[k].array);
  const p = get('position'), n = get('normal'), c = get('color'), seen = outside(p, STEP[level]);
  const pick = a => a.filter((_, i) => i >= from * 9 && seen[i / 9 | 0]), q = { p: pick(p), n: pick(n), c: pick(c) }, ids = new Map();
  // Colours count as materials, so that a border between two of them only slides along itself.
  q.m = Uint8Array.from({ length: q.p.length / 9 }, (_, t) => { const k = q.c.slice(t * 9, t * 9 + 3).map(v => v.toFixed(3)).join(); if (!ids.has(k)) ids.set(k, ids.size); return ids.get(k); });
  const r = simplify(q, ERROR[level], { normal: NORMAL[level], keep: true, prune: level === 1 }), out = { p: p.slice(0, from * 9).concat(r.p), n: n.slice(0, from * 9).concat(r.n), c: c.slice(0, from * 9).concat(r.c) };
  hang(out, from);
  for (const [k, v] of [['position', out.p], ['normal', out.n], ['color', out.c]]) g.setAttribute(k, new BufferAttribute(new Float32Array(v), 3));
  g.computeBoundingBox(); g.computeBoundingSphere();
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
