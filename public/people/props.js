// Things people wear and hold: glasses, masks, hats, beards, scarves, bags, straps, umbrellas, phones, cups and tools.
// All of it is built here from numbers, in metres, and fitted to the person: worn things are laid over this body and these
// clothes in the modelled pose and then move with the same joints. What is worn becomes one mesh, each thing in a hand another.
import { jointsOf, measurePerson } from './poser.js';
import { mulQ, conj, turn } from './shape.js';
import { NEARER } from './materials.js';
import { costumeProps } from './costume-props.js';
import { GOODS, goodOf } from './goods.js';

const { sin, cos, PI, min, max, abs, hypot, floor, sqrt } = Math, TAU = 2 * PI;
const clamp = (x, a, b) => min(b, max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = hypot(...a) || 1; return a.map(x => x / l); }, lerp = (a, b, k) => a.map((x, i) => mix(x, b[i], k));
const lin = c => { const n = typeof c === 'number' ? c : parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(x => (x / 255 <= .04045 ? x / 255 / 12.92 : ((x / 255 + .055) / 1.055) ** 2.4)); };
const arc = (a, b) => { const c = cross(a, b), w = 1 + dot(a, b), l = hypot(...c, w) || 1; return w < 1e-6 ? [1, 0, 0, 0] : [...c.map(x => x / l), w / l]; };
const basis = (x, y, z) => { // rotation with these columns
  const t = x[0] + y[1] + z[2]; let s; if (t > 0) { s = sqrt(t + 1) * 2; return [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; }
  if (x[0] > y[1] && x[0] > z[2]) { s = sqrt(1 + x[0] - y[1] - z[2]) * 2; return [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
  if (y[1] > z[2]) { s = sqrt(1 + y[1] - x[0] - z[2]) * 2; return [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
  s = sqrt(1 + z[2] - x[0] - y[1]) * 2; return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s];
};
const facing = (y, z0) => { y = unit(y); const z = unit(plus(z0, y, -dot(z0, y))); return basis(cross(y, z), y, z); };

// ---- a small mesh builder
// stuff: [roughness, metal, grain]; grain 0 none, 1 woven, 2 knit, 3 leather, 4 reflective vest, 5 straw, 6 glows
const PLASTIC = [.45, 0, 0], GLOSS = [.12, 0, 0], METAL = [.28, 1, 0], WOVEN = [.86, 0, 1], KNIT = [.95, 0, 2], LEATHER = [.5, 0, 3], STRAW = [.8, 0, 5], WOOD = [.55, 0, 0], RUBBER = [.8, 0, 0], PAPER = [.85, 0, 0], VEST = [.8, 0, 4], GLOW = [.4, 0, 6];
// coarse: the same thing for people far away, with a tenth of the triangles; bars get a little thicker so that they stay visible
function builder(coarse = false) {
  const v = [], col = [], fin = [], uv = [], edge = [], idx = [], rig = []; let C = [.5, .5, .5], F = PLASTIC, Q = null, O = null, R = 'follow';
  const put = (p, u = 0, w = 0, e = 1, c = C, f = F) => { if (Q) p = turn(Q, p); if (O) p = plus(p, O); v.push(p[0], p[1], p[2]); col.push(c[0], c[1], c[2]); fin.push(f[0], f[1], f[2]); uv.push(u, w); edge.push(e); rig.push(R); return v.length / 3 - 1; };
  const B = {
    v, col, fin, uv, edge, idx, rig, put, ink(c, f) { if (c) C = Array.isArray(c) ? c : lin(c); if (f) F = f; return B; }, shade(k) { C = C.map(x => x * k); return B; }, at(o, q) { O = o || null; Q = q || null; return B; }, on(r) { R = r; return B; }, tri(...a) { idx.push(...a); },
    // f(u, w) for u, w in 0..1; round: the ends of u meet; flip turns the outside
    sheet(nu, nw, f, { round = false, flip = false } = {}) {
      if (coarse && f.length < 3) { nu = min(nu, max(round ? 6 : 2, round && nu > 20 ? 16 : Math.ceil(nu * .3))); nw = min(nw, max(2, Math.ceil(nw * .34))); }
      const at = v.length / 3; for (let j = 0; j <= nw; j++) for (let i = 0; i <= nu; i++) { const u = round && i === nu ? 0 : i / nu, r = f(u, j / nw, i, j); put(r.p || r, r.u ?? u, r.w ?? j / nw, r.e ?? 1, r.c || C, r.f || F); }
      for (let j = 0; j < nw; j++) for (let i = 0; i < nu; i++) { const a = at + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; flip ? idx.push(a, b, c, b, d, c) : idx.push(a, c, b, b, c, d); } return B;
    },
    // round bar through points; r a number or r(k)
    tube(path, r, sides = 7, { closed = false, cap = true, flat = 1 } = {}) {
      if (coarse) { if (r < .002) return B; sides = 3; cap = false; if (!closed && path.length > 6) path = path.filter((_, i) => i % 3 === 0 || i === path.length - 1); }
      const n = path.length, m = closed ? n + 1 : n; let N = null; const at = v.length / 3;
      for (let i = 0; i < m; i++) {
        const P = path[i % n], t = unit(sub(path[closed ? (i + 1) % n : min(n - 1, i + 1)], path[closed ? (i - 1 + n) % n : max(0, i - 1)])); if (!N) N = unit(cross(t, abs(t[1]) < .9 ? [0, 1, 0] : [1, 0, 0])); else N = unit(plus(N, t, -dot(N, t))); const M = cross(t, N), k = max(typeof r === 'function' ? r(i / (m - 1)) : r, coarse ? .007 : 0);
        for (let j = 0; j <= sides; j++) { const a = TAU * j / sides; put(plus(plus(P, N, cos(a) * k), M, sin(a) * k * flat), i / m, j / sides); }
      }
      for (let i = 0; i < m - 1; i++) for (let j = 0; j < sides; j++) { const a = at + i * (sides + 1) + j, b = a + sides + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
      if (cap && !closed) for (const [i, s] of [[0, 1], [m - 1, -1]]) { const c = put(path[i]), a = at + i * (sides + 1); for (let j = 0; j < sides; j++) s > 0 ? idx.push(c, a + j + 1, a + j) : idx.push(c, a + j, a + j + 1); }
      return B;
    },
    // turned about the y axis: [[radius, height], ...] from the bottom up; a doubled point makes a sharp edge
    lathe(profile, sides = 20) { if (coarse) sides = min(sides, 8); return B.sheet(sides, profile.length - 1, (u, w, i, j) => { const a = TAU * u, [r, y] = profile[j]; return [sin(a) * r, y, cos(a) * r]; }, { round: true, flip: true }); },
    // box with soft edges, centre o
    box(o, [x, y, z], r = .004, f = null) {
      const n = coarse ? 2 : 6; for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
        const d = [x / 2, y / 2, z / 2], a = (ax + 1) % 3, b = (ax + 2) % 3, cut = (k, h) => { if (coarse) return k ? h : -h; const t = [-1, -1 + r / h, -.33, .33, 1 - r / h, 1][k]; return (k === 1 || k === 4 ? t : k === 0 ? -1 : k === 5 ? 1 : t * (1 - r / h)) * h; };
        const at = v.length / 3; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const p = [0, 0, 0]; p[ax] = s * d[ax]; p[a] = cut(i, d[a]); p[b] = cut(j, d[b]); const c = p.map((q, k) => clamp(q, -d[k] + r, d[k] - r)), e = sub(p, c), l = hypot(...e); let q = l > r && !coarse ? plus(c, e, r / l) : p; if (f) q = f(q); put(plus(o, q), p[a], p[b]); }
        for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const g = at + j * n + i; s > 0 ? idx.push(g, g + 1, g + n, g + 1, g + n + 1, g + n) : idx.push(g, g + n, g + 1, g + 1, g + n, g + n + 1); }
      } return B;
    },
    ball(o, r, n = 12) { if (coarse) { if (max(...[].concat(r)) < .004) return B; n = 6; } const s = Array.isArray(r) ? r : [r, r, r]; return B.sheet(n, max(4, n >> 1), (u, w) => { const a = TAU * u, e = PI * w; return [o[0] + s[0] * sin(e) * sin(a), o[1] - s[1] * cos(e), o[2] + s[2] * sin(e) * cos(a)]; }, { round: true, flip: true }); },
  };
  return B;
}
function shading(v, idx) { // smooth over points in the same place unless the faces there turn sharply
  const n = v.length / 3, key = new Map(), group = new Uint32Array(n), out = new Float32Array(v.length), face = new Float32Array(v.length);
  for (let i = 0; i < n; i++) { const k = `${Math.round(v[i * 3] * 2e4)},${Math.round(v[i * 3 + 1] * 2e4)},${Math.round(v[i * 3 + 2] * 2e4)}`; if (!key.has(k)) key.set(k, key.size); group[i] = key.get(k); }
  for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [idx[i], idx[i + 1], idx[i + 2]], p = k => [v[k * 3], v[k * 3 + 1], v[k * 3 + 2]], m = cross(sub(p(b), p(a)), sub(p(c), p(a))); for (const k of [a, b, c]) for (let j = 0; j < 3; j++) face[k * 3 + j] += m[j]; }
  const members = Array.from({ length: key.size }, () => []); for (let i = 0; i < n; i++) members[group[i]].push(i);
  for (let i = 0; i < n; i++) { const me = unit([face[i * 3], face[i * 3 + 1], face[i * 3 + 2]]); let s = [0, 0, 0]; for (const k of members[group[i]]) { const f = [face[k * 3], face[k * 3 + 1], face[k * 3 + 2]]; if (dot(unit(f), me) > .55) s = plus(s, f); } out.set(unit(s), i * 3); }
  return out;
}

const directions = a => (a.itemSize > 3 ? Float32Array.from({ length: a.count * 3 }, (_, i) => a.array[(i / 3 | 0) * 4 + i % 3] / 32767) : a.array); // people.js keeps them in 16 bits
// ---- the person as points: skin, clothes and hair in the modelled pose
const ARM = /Arm|Wrist|Index|Middle|Ring|Pinky|Thumb/;
// What a fitting needs of a person, as plain arrays, so it can also run in a worker: names of the joints in order, J (joints
// in the modelled pose, see jointsOf), marks, and layers { skin, cloth, hair, eyes } of { name, p, up, j, w, n, no, ix, pt }.
// up: where the points lie on somebody upright. Clothes draped for a seat keep theirs in g.upright, because their front is laid
// out far ahead of the body there, and a strap or belt drawn round it would stand off the person by as much.
export function sourceOf(person) {
  const layers = {}; person.group.traverse(o => { if (!o.isSkinnedMesh) return; const g = o.geometry.attributes, kind = o.name === 'skin' ? 'skin' : /^cloth-/.test(o.name) ? 'cloth' : o.name === 'hair' ? 'hair' : o.name === 'eyes' ? 'eyes' : null; if (!kind) return; (layers[kind] ||= []).push({ mesh: o, name: o.name, p: g.position.array, up: o.geometry.upright || g.position.array, j: g.skinIndex.array, w: g.skinWeight.array, n: g.position.count, no: directions(g.normal), ix: o.geometry.index.array || o.geometry.index, pt: g.point ? Array.from({ length: g.point.count }, (_, i) => g.point.getX(i)) : null }); });
  return { names: person.skeleton.bones.map(b => b.name), J: jointsOf(person), marks: person.marks ||= measurePerson(person), layers };
}
function study({ names, J, marks, layers }) {
  const bodies = {}; // points of the trunk and thighs: upright, and as the clothes lie now
  const worn = [...(layers.skin || []), ...(layers.cloth || [])], lead = l => l.lead ||= Array.from({ length: l.n }, (_, i) => { let b = 0; for (let k = 1; k < 4; k++) if (l.w[i * 4 + k] > l.w[i * 4 + b]) b = k; return names[l.j[i * 4 + b]]; });
  const torso = (at = 'up') => { let body = bodies[at]; if (!body) { body = bodies[at] = []; for (const l of worn) { const b = lead(l); for (let i = 0; i < l.n; i++) if (!ARM.test(b[i]) && !/Head|Foot|Toe|LowerLeg/.test(b[i])) body.push([l[at][i * 3], l[at][i * 3 + 1], l[at][i * 3 + 2]]); } } return body; };
  const grid = new Map(), cell = .03, cube = (x, y, z) => ((x + 512) * 1024 + y + 512) * 1024 + z + 512; let filled = false; // nearest dressed point, for its joints
  const nearest = p => {
    if (!filled) { filled = true; for (const l of worn) { const b = lead(l); for (let i = 0; i < l.n; i++) { if (ARM.test(b[i])) continue; const k = cube(floor(l.up[i * 3] / cell), floor(l.up[i * 3 + 1] / cell), floor(l.up[i * 3 + 2] / cell)); grid.has(k) ? grid.get(k).push(l, i) : grid.set(k, [l, i]); } } }
    const c = p.map(x => floor(x / cell)); let best = null, d = 1e9; for (let r = 0; r < 6 && !(best && r > 1); r++) for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) for (let z = -r; z <= r; z++) { if (max(abs(x), abs(y), abs(z)) !== r) continue; const g = grid.get(cube(c[0] + x, c[1] + y, c[2] + z)); if (g) for (let k = 0; k < g.length; k += 2) { const l = g[k], i = g[k + 1], e = (l.up[i * 3] - p[0]) ** 2 + (l.up[i * 3 + 1] - p[1]) ** 2 + (l.up[i * 3 + 2] - p[2]) ** 2; if (e < d) { d = e; best = [l, i]; } } }
    return best;
  };
  const spot = n => { const m = marks[n], b = J[m.bone]; return plus(b.p, turn(b.q, m.p)); }, H = J.Head.p, k = marks.size, h = spot('crown')[1] - H[1];
  // distance from a point in the head to the skin (or hair) in every direction
  const heads = {}; const head = (kind = 'skin') => heads[kind] ||= (() => {
    const A = 40, E = 20, C = [0, H[1] + h * .30, H[2] + .004], r = new Float32Array(A * E); for (const l of layers[kind] || []) for (let i = 0; i < l.n; i++) { const x = l.p[i * 3] - C[0], y = l.p[i * 3 + 1] - C[1], z = l.p[i * 3 + 2] - C[2], d = hypot(x, y, z); if (y < -h * 1.0 || d > .4 || kind === 'skin' && d > .2 * k) continue; const a = floor((Math.atan2(x, z) / TAU + 1) % 1 * A) % A, e = min(E - 1, floor((Math.asin(y / d) / PI + .5) * E)); if (d > r[e * A + a]) r[e * A + a] = d; }
    for (let t = 0; t < 12; t++) for (let e = 0; e < E; e++) for (let a = 0; a < A; a++) if (!r[e * A + a]) { let s = 0, c = 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = r[clamp(e + j, 0, E - 1) * A + (a + i + A) % A]; if (q) { s += q; c++; } } if (c) r[e * A + a] = s / c; }
    const s = r.slice(); for (let e = 0; e < E; e++) for (let a = 0; a < A; a++) { let t = 0, w = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = (2 - abs(i)) * (2 - abs(j)); t += r[clamp(e + j, 0, E - 1) * A + (a + i + A) % A] * q; w += q; } s[e * A + a] = t / w; }
    const get = (az, el) => { const x = ((az / TAU + 1) % 1) * A - .5, y = clamp((el / PI + .5) * E - .5, 0, E - 1), a = floor(x), e = min(E - 2, floor(y)), u = x - a, w = y - e, q = (i, j) => s[(e + j) * A + (a + i + A) % A]; return mix(mix(q(0, 0), q(1, 0), u), mix(q(0, 1), q(1, 1), u), w); };
    return { C, get };
  })();
  // a taut band around the body where a plane cuts it: points of the outline, from the angle of `from` on
  function hull(o, n, up, { wide = .020, keep = () => true } = {}) {
    n = unit(n); const b = unit(plus(up, n, -dot(up, n))), a = cross(b, n), pts = []; for (const p of torso()) { const d = sub(p, o); if (abs(dot(d, n)) < wide && keep(p)) pts.push([dot(d, a), dot(d, b)]); }
    pts.sort((x, y) => x[0] - y[0] || x[1] - y[1]); const half = list => { const out = []; for (const p of list) { while (out.length > 1 && (out.at(-1)[0] - out.at(-2)[0]) * (p[1] - out.at(-2)[1]) - (out.at(-1)[1] - out.at(-2)[1]) * (p[0] - out.at(-2)[0]) <= 0) out.pop(); out.push(p); } out.pop(); return out; };
    const ring = [...half(pts), ...half(pts.reverse())], long = ring.map((p, i) => hypot(p[0] - ring[(i + 1) % ring.length][0], p[1] - ring[(i + 1) % ring.length][1])), all = long.reduce((x, y) => x + y, 0);
    const N = max(24, Math.round(all / .024)), out = []; let i = 0, run = 0; for (let k2 = 0; k2 < N; k2++) { const t = all * k2 / N; while (run + long[i] < t) run += long[i++]; const q = (t - run) / long[i], p = ring[i], z = ring[(i + 1) % ring.length], x = mix(p[0], z[0], q), y = mix(p[1], z[1], q); out.push(plus(plus(o, a, x), b, y)); }
    return { pts: out, n, a, b, c: o };
  }
  // height of the clothes in front (or at the back) of a spot of the chest; at 'p' as they lie on a lap
  const front = (x, y, s = 1, r = .022, at = 'up') => { let z = -9; for (const p of torso(at)) if (abs(p[0] - x) < r && abs(p[1] - y) < r && p[2] * s > z) z = p[2] * s; return z > -9 ? z * s : s * .11 * k; };
  return { names, J, marks, layers, worn, lead, nearest, spot, H, h, k, head, hull, front };
}

// ---- worn things -----------------------------------------------------------------------------------------------------
const band = (B, ring, w, thick = .003, { from = 0, to = 1, out = .0055, widen = null } = {}) => { // a strap laid on a hull
  const { pts, n, c } = ring, N = pts.length, a = Math.round(from * N), b = Math.round(to * N), rad = i => { const p = pts[(i % N + N) % N], q = pts[((i + 1) % N + N) % N], o = pts[((i - 1) % N + N) % N], t = unit(sub(q, o)), r = cross(t, n); return dot(r, sub(p, c)) < 0 ? r.map(x => -x) : r; };
  const path = i => pts[(i % N + N) % N]; for (const [s, flip] of [[1, 0], [-1, 1]]) B.sheet(b - a, 2, (u, v, i, j) => { const r = rad(a + i), W = widen ? widen(i / (b - a)) * w : w; return { p: plus(plus(path(a + i), r, out + (s > 0 ? thick : 0)), n, (j - 1) * W / 2), u: i * .024, w: (j - 1) * W / 2 }; }, { flip: !!flip });
};
const EYE = s => { const e = s.layers.eyes?.[0], c = { L: [0, 0, 0, 0], R: [0, 0, 0, 0] }; if (e) for (let i = 0; i < e.n; i++) { const q = c[e.p[i * 3] > 0 ? 'L' : 'R']; q[0] += e.p[i * 3]; q[1] += e.p[i * 3 + 1]; q[2] = max(q[2], e.p[i * 3 + 2]); q[3]++; } return Object.fromEntries(Object.entries(c).map(([k, q]) => [k, q[3] ? [q[0] / q[3], q[1] / q[3], q[2]] : [(k === 'L' ? 1 : -1) * .029 * s.k, s.H[1] + s.h * .27, s.H[2] + .09 * s.k]])); };

function spectacles(B, s, colour, { shape, wide, high, thick, top = 0, lens, tint }) { // top: a heavy upper rim over a thin wire
  const first = B.idx.length, wire = [];
  // Share the very same tube points with the distant walk. Join the two
  // sides of each rim in a strip, and three sides round the bridge and arms.
  function bar(path, radius, options) {
    // The six-sided tube repeats the first point at the seam. On the
    // counterclockwise rims, points 2 and 4 are the inner and outer front.
    const at = B.rig.length, closed = options?.closed;
    B.tube(path, radius, 6, options);
    const end = closed ? path.length : path.length - 1;
    for (let i = 0; i < end; i += 2) {
      const a = at + 7 * i, b = at + 7 * min(i + 2, end);
      if (closed) wire.push(a + 2, a + 4, b + 2, a + 4, b + 4, b + 2);
      else for (let j = 0; j < 6; j += 2) wire.push(a + j, a + j + 2, b + j, a + j + 2, b + j + 2, b + j);
    }
  }
  const eye = EYE(s), k = s.k, ear = s.spot('ear.L'), y = (eye.L[1] + eye.R[1]) / 2 - .002, W = wide * k / 2, x0 = max((eye.L[0] - eye.R[0]) / 2 + .0015, W + .0085 * k), H = high * k / 2, N = 28, tilt = .10, skin = s.layers.skin[0].p; let z = max(eye.L[2], eye.R[2]) + .0115 * k; B.on('Head');
  const at = (sx, a, r = 1) => { const c = cos(a), q = sin(a), e = { round: 1, oval: .92, square: .5, slim: .55, brow: .6, soft: .62 }[shape], X = Math.sign(c) * abs(c) ** e * W * r, Y = Math.sign(q) * abs(q) ** e * H * r * (shape !== 'round' && Y0(q) ? .92 : 1), x = sx * x0 + X; return [x, y + Y, z - .9 * x * x / k - (Y0(q) ? 1 : -1) * abs(Y) * tilt]; }, Y0 = q => q < 0;
  // The bridge rests on the nose, so a high nose carries the frame further from the eyes.
  const rest = at(1, PI - .5), y1 = rest[1] + .0025 * k; let nose = -9; for (let i = 0; i < skin.length; i += 3) if (abs(skin[i]) < .007 && abs(skin[i + 1] - y1) < .005) nose = max(nose, skin[i + 2]);
  z += min(.009 * k, max(0, nose + thick * k + .0008 - rest[2] - .0035 * k));
  for (const sx of [1, -1]) {
    B.ink(top ? '#8d8a84' : colour, thick > .0013 ? [.25, 0, 0] : METAL);
    bar(Array.from({ length: N }, (_, i) => at(sx, TAU * i / N)), thick * k, { closed: true });
    if (top) B.ink(colour, [.25, 0, 0]).tube(Array.from({ length: 13 }, (_, i) => plus(at(sx, .08 + (PI - .16) * i / 12), [0, .0006, .0004])), top * k, 6);
    const hinge = plus(at(sx, sx > 0 ? .25 : PI - .25), [sx * .002, 0, -.001]), over = [sx * (ear[0] + .002), ear[1] + .022 * k, ear[2] - .002];
    bar([hinge, plus(hinge, [sx * .003, 0, -.010]), lerp(hinge, over, .5), over, plus(over, [-sx * .002, -.010 * k, -.012 * k]), plus(over, [-sx * .005, -.030 * k, -.016 * k])], max(.0011, thick * .85) * k, { flat: thick > .0013 ? 1.6 : 1 });
    B.ink(METAL === 0 ? colour : '#c9c4bb', GLOSS).ball([sx * .0075 * k, y - H * .30, z - .006], [.0016, .004, .0026].map(q => q * k), 6);
    lens.on('Head').ink(tint, GLOSS); const c = lens.put([sx * x0, y, z - .9 * x0 * x0 / k]), ring = Array.from({ length: N }, (_, i) => lens.put(at(sx, TAU * i / N, .985))); for (let i = 0; i < N; i++) lens.tri(c, ring[i], ring[(i + 1) % N]);
  }
  const l = at(1, PI - .5), r = at(-1, .5), mid = plus(lerp(l, r, .5), [0, .0025 * k, .0035 * k]);
  B.ink(colour, thick > .0013 ? [.25, 0, 0] : METAL);
  bar([l, lerp(l, mid, .6), mid, lerp(r, mid, .6), r], thick * k);
  B.frame = { first, last: B.idx.length, wire };
}

// Hats: a shell over the skull. `edge` gives its height above the head joint by direction, in head heights (0 ahead, PI behind).
function shell(B, s, { edge, lift = .010, top = null, rows = 9, sides = 44, wave = null }) {
  const { C, get } = s.head(), E = a => Math.asin(clamp((s.H[1] + edge(a) * s.h - C[1]) / (get(a, .15) + lift), -.9, .9)); B.on('Head');
  const at = (a, t) => { const e0 = E(a), e = mix(e0, PI / 2, t), up = (s.H[1] + edge(a) * s.h - C[1]); let r = get(a, e) + lift; if (wave) r += wave(a, t, e); if (top) r += top(a, t, e); return [C[0] + sin(a) * cos(e) * r, t === 0 ? C[1] + up : C[1] + sin(e) * r, C[2] + cos(a) * cos(e) * r]; };
  B.sheet(sides, rows, (u, w) => ({ p: at(u * TAU, w), u: u * .56, w: w * .17 }), { round: true, flip: true }); return at;
}
function press(s, edge, { gap = .006, side = 0 } = {}) { // hair under a hat lies flat and comes out below the edge
  const skull = s.head(), { C } = skull; for (const l of s.layers.hair || []) { const p = l.p; for (let i = 0; i < p.length; i += 3) { const x = p[i] - C[0], y = p[i + 1] - C[1], z = p[i + 2] - C[2], d = hypot(x, y, z), a = Math.atan2(x, z), under = (p[i + 1] - s.H[1]) / s.h - edge(a), k = smooth(-.30, .02, under) * (d < .35 ? 1 : 0); if (!k) continue; const r = skull.get(a, Math.asin(y / d)), over = d - r; if (over <= gap * .5) continue; const f = mix(1, (r + gap * (1 - Math.exp(-over / gap))) / d, k); p[i] = C[0] + x * f; p[i + 1] = C[1] + y * f; p[i + 2] = C[2] + z * f; } }
}
const level = (f, b, sd = (f + b) / 2) => a => { const c = cos(a); return c > 0 ? mix(sd, f, c * c) : mix(sd, b, c * c); };
const brim = (B, at, a0, a1, len, drop, { rows = 4, n = 28, thick = .0025, round = false } = {}) => { for (const s of [1, -1]) B.sheet(n, rows, (u, w) => { const a = mix(a0, a1, u), p = at(a, 0), d = [sin(a), 0, cos(a)], L = len(a) * w; return { p: [p[0] + d[0] * L, p[1] + drop(a, w) + (s > 0 ? thick : 0), p[2] + d[2] * L], u: u * .5, w: w * .1 }; }, { flip: s > 0, round }); };
const HATS = {
  beanie(B, s, c) { const e = level(.44, -.02, .20); press(s, e); B.ink(c, KNIT); shell(B, s, { edge: e, lift: .009, rows: 12, sides: 72, top: (a, t) => .006 * smooth(.1, .5, t), wave: (a, t) => .0011 * abs(sin(a * 36)) * (1 - t) }); const at = shell(B, s, { edge: e, lift: .0135, rows: 2, sides: 72, wave: (a, t) => .0013 * abs(sin(a * 36)) - (t > .3 ? .02 : 0) }); }, 
  cap(B, s, c) { const e = level(.66, .22, .42); press(s, e); B.ink(c, WOVEN); const at = shell(B, s, { edge: e, lift: .010, rows: 10, sides: 48, top: (a, t) => .010 * smooth(0, .35, t) * (cos(a) > 0 ? 1.2 : .7), wave: a => -.0009 * (abs(((a / (PI / 3)) % 1) - .5) > .46 ? 1 : 0) }); brim(B, at, -.88, .88, a => .070 * s.k * sqrt(max(0, 1 - (a / .885) ** 2)) + .001, (a, w) => -.012 * s.k * w * w - .016 * s.k * (a / .88) ** 2 * w); B.ball([0, s.head().C[1] + s.head().get(0, PI / 2) + .019, s.head().C[2]], [.007, .004, .007], 8); },
  'bucket-hat'(B, s, c) { const e = level(.62, .24, .42); press(s, e); B.ink(c, WOVEN); const at = shell(B, s, { edge: e, lift: .012, rows: 9, top: (a, t) => .016 * smooth(.15, .6, t) }); brim(B, at, 0, TAU, () => .052 * s.k, (a, w) => -.038 * s.k * w, { round: true, n: 44 }); },
  beret(B, s, c) { const e = level(.62, .30, .46); press(s, e); B.ink(c, [.95, 0, 1]); shell(B, s, { edge: e, lift: .008, rows: 12, top: (a, t) => (.045 + .020 * cos(a - 1.9)) * s.k * sin(PI * clamp(t * 1.15, 0, 1)) ** .7 * (1 - .75 * t) + .004 * t }); const C = s.head(); B.tube([[.0, C.C[1] + C.get(0, PI / 2) + .009, C.C[2]], [.002, C.C[1] + C.get(0, PI / 2) + .024, C.C[2]]], .0022, 6); },
  straw(B, s, c) { const e = level(.62, .30, .46); press(s, e); B.ink(c, STRAW); const at = shell(B, s, { edge: e, lift: .013, rows: 10, top: (a, t) => .022 * smooth(.1, .5, t) }); brim(B, at, 0, TAU, () => .105 * s.k, (a, w) => -.020 * s.k * w * w + .010 * abs(sin(a)) * w, { round: true, n: 48, rows: 6 }); B.ink('#4a3a2e', WOVEN); shell(B, s, { edge: a => e(a) + .02, lift: .0155, rows: 1, wave: (a, t) => (t > .5 ? -.05 : 0) }); },
  helmet(B, s, c) { const e = level(.62, .24, .42); press(s, e); B.ink(c, [.3, 0, 0]); const at = shell(B, s, { edge: e, lift: .026, rows: 12, top: (a, t) => .010 * smooth(0, .4, t) + .005 * smooth(.35, .5, t) * smooth(.30, .16, abs(sin(a))) * smooth(1, .75, t) }); brim(B, at, 0, TAU, a => (.012 + .032 * max(0, cos(a)) ** 3) * s.k, (a, w) => -.007 * w * max(0, cos(a)), { round: true, n: 48, thick: .003 }); chinStrap(B, s, '#22252a'); },
  'duty-cap'(B, s, c) { const e = level(.64, .28, .46); press(s, e); B.ink(lerp(lin(c), [0, 0, 0], .35), WOVEN); const at = shell(B, s, { edge: e, lift: .012, rows: 10, top: (a, t) => (t > .22 ? (.036 + .012 * cos(a)) * s.k * smooth(.20, .34, t) * (1 - smooth(.5, 1, t) * .9) : 0) }); B.ink('#0c0d0f', GLOSS); brim(B, at, -.92, .92, a => .052 * s.k * sqrt(max(0, 1 - (a / .925) ** 2)) + .001, (a, w) => -.026 * s.k * w - .012 * (a / 1) ** 2 * w); const f = at(0, .13); B.ink('#d8b24a', METAL).ball(plus(f, [0, .004, .004]), [.013, .015, .004], 10); },
  crown(B, s, c) { const e = level(.66, .50, .58); press(s, e); B.ink(c, [.3, .6, 0]); const { C, get } = s.head(); B.on('Head'); for (const flip of [0, 1]) B.sheet(48, 2, (u, w) => { const a = u * TAU, r = get(a, .75) * .92 + (flip ? .002 : .005), y = s.H[1] + e(a) * s.h + (w ? (w < .6 ? .022 : .026 + .034 * abs(1 - ((u * 8) % 1) * 2)) : 0) * s.k; return [C[0] + sin(a) * r, y, C[2] + cos(a) * r]; }, { round: true, flip: !flip }); },
  pointed(B, s, c) { const e = level(.64, .34, .48); press(s, e); B.ink(c, WOVEN).on('Head'); const { C, get } = s.head(), ring = a => { const y = s.H[1] + e(a) * s.h - C[1], r = get(a, Math.asin(clamp(y / .1, -.9, .9))) * .97 + .010; return [sin(a) * r, y, cos(a) * r]; }, at = (a, t) => { const p = ring(a), q = (1 - t) ** 1.12, H = .33 * s.k; const y = p[1] * (1 - t) + H * t, r0 = hypot(p[0], p[2]) * q, el = Math.atan2(y, max(r0, .02)), r = y < .13 * s.k ? max(r0, get(a, el) * cos(el) + .010) : r0, m = r / (hypot(p[0], p[2]) || 1); return [C[0] + p[0] * m + .022 * t * t, C[1] + y, C[2] + p[2] * m - .075 * t ** 2.4 + .004 * sin(t * 22) * q]; }; B.sheet(44, 18, (u, w) => ({ p: at(u * TAU, w), u: u * .56, w: w * .33 }), { round: true, flip: true }); brim(B, at, 0, TAU, () => .115 * s.k, (a, w) => -.012 * w + .012 * w * sin(a * 2), { round: true, n: 48, rows: 5 }); },
  hood(B, s, c) { // up over the head, a little pointed behind, and lying on the shoulders
    const e = a => mix(-.62, .80, smooth(.18, .80, cos(a))); press(s, a => mix(-1.6, .80, smooth(.30, .85, cos(a))), { gap: .008 }); B.ink(c, WOVEN); let rim = null; for (const o of [-.004, 0]) rim = shell(B, s, { edge: e, lift: .020 + o, rows: 16, sides: 56, top: (a, t) => .012 + .030 * smooth(.4, -1, cos(a)) * sin(PI * clamp(t * 1.1, 0, 1)) + .0035 * sin(a * 9) * (1 - t) });
    const n = s.J.Neck.p, k = s.k, N = 44, M = 9, cell = .015, high = new Map(), Y = []; for (const l of s.worn) for (let i = 0; i < l.n; i++) { const y = l.p[i * 3 + 1]; if (y < n[1] - .17 * k || y > n[1] + .05 * k) continue; const q = `${Math.round(l.p[i * 3] / cell)},${Math.round(l.p[i * 3 + 2] / cell)}`; if (!(high.get(q) > y)) high.set(q, y); }
    const at = (a, w) => { const r = (.068 + w * (.092 + .038 * abs(sin(a)) - .012 * max(0, cos(a)))) * k; return [n[0] + sin(a) * r * 1.05, 0, n[2] + .012 * k + cos(a) * r]; };
    for (let j = 0; j <= M; j++) for (let i = 0; i < N; i++) { const p = at(TAU * i / N, j / M); let y = -9; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) y = max(y, high.get(`${Math.round(p[0] / cell) + dx},${Math.round(p[2] / cell) + dz}`) ?? -9); if (y < -8) y = j ? Y[(j - 1) * N + i] - .030 * k : n[1]; Y.push(j ? min(y, Y[(j - 1) * N + i] + .001) : n[1] + .045 * k); }
    for (let t = 0; t < 6; t++) for (let j = 1; j <= M; j++) for (let i = 0; i < N; i++) { const q = j * N; Y[q + i] = max(Y[q + i], (Y[q + (i + 1) % N] + Y[q + (i + N - 1) % N] + Y[q - N + i] + (Y[q + N + i] ?? Y[q + i])) / 4); }
    B.on('follow'); for (const f of [0, 1]) B.sheet(N, M + 2, (u, w, i, j) => { j -= 2; w = max(0, j / M); const a = TAU * u, p = at(a, w); if (j < 0) { const low = [p[0], Y[i % N] + (f ? .013 : .018), p[2]], up = plus(rim(a, 0), [0, .012, 0]); return { p: lerp(low, lerp(low, up, smooth(.75, .1, cos(a))), -j / 2), u: u * .7, w: j * .03 }; } return { p: [p[0], Y[j * N + i % N] + (f ? .013 : .018) + .004 * w * sin(a * 7), p[2]], u: u * .7, w: w * .13 }; }, { round: true, flip: !f });
  },
  'hair-bow'(B, s, c) { const at = plus(s.head('hair').C, [0, 0, 0]), el = .50, r = max(s.head('hair').get(PI, el), s.head().get(PI, el)) + .006, p = [0, at[1] + sin(el) * r, at[2] - cos(el) * r]; B.on('Head').ink(c, [.6, 0, 1]); for (const x of [1, -1]) B.sheet(14, 5, (u, w) => { const a = TAU * u, q = sin(PI * (.04 + .92 * w)); return plus(p, [x * (.006 + w * .052), .021 * q * cos(a) + .004 * w, -.004 + .010 * q * sin(a)]); }, { round: true, flip: x > 0 }); for (const x of [1, -1]) B.sheet(2, 6, (u, w) => plus(p, [x * (.004 + w * .022) + (u - .5) * .022, -.075 * w, -.004 - .006 * sin(w * 4)])); B.ball(p, [.009, .010, .008], 10); },
};
const chinStrap = (B, s, c) => { const chin = s.spot('chin'); for (const x of [1, -1]) { const ear = s.spot(x > 0 ? 'ear.L' : 'ear.R'); B.ink(c, WOVEN).on('Head').tube([plus(ear, [x * .004, .045 * s.k, .022]), plus(ear, [-x * .002, -.02 * s.k, .024]), plus(ear, [-x * .016, -.055 * s.k, .030]), plus(chin, [x * .018, -.010, -.020]), plus(chin, [0, -.013, -.018])], .0042, 5, { flat: .3 }); } };

const boxBag = (B, o, [w, h, d], colour, { flap = 0, trim = null, soft = .06, metal = '#b79a58', grain = LEATHER } = {}) => {
  const c = lin(colour); B.ink(c, grain).box(o, [w, h, d], min(w, h, d) * .22, q => [q[0] * (1 - soft * (q[1] / h + .5)), q[1] - soft * .12 * h * cos(q[0] / w * PI) * (q[1] > 0 ? 1 : 0), q[2] * (1 - soft * 1.6 * (q[1] / h + .5))]);
  if (flap) { B.ink(lerp(c, [0, 0, 0], .18), grain).box(plus(o, [0, h * (.5 - flap / 2) + .003, d * .02 + .002]), [w * (1 - soft) + .004, h * flap, d * (1 - soft) + .006], .010); B.ink(metal, METAL).box(plus(o, [0, h * (.5 - flap) + .012, d * .5 + .005]), [.022, .015, .004], .002); }
  if (trim) B.ink(trim, grain).box(plus(o, [0, -h * .43, 0]), [w + .003, h * .12, d + .003], .010);
};

// A canvas bag on the shoulder hangs as cloth, not as a box. The two sheets meet in a seam at either side and are pulled together
// at the mouth by the straps, what is inside rounds the lower third, the bottom sags in the middle, the top corners drop away from
// the straps, and the cloth lies in a few soft folds. As a box it was a board 7.5 cm thick from top to bottom and edge to edge.
// Depth of a loaded bag about 10 cm and a mouth 4 cm open: estimates (추정), no measured source. Same points, same triangles.
export const sack = (w, h, d, deep = .105) => q => {
  const X = clamp(q[0] / (w / 2), -1, 1), t = clamp(q[1] / h + .5, 0, 1), belly = t < .28 ? mix(.6, 1, smooth(0, 1, t / .28)) : mix(1, .42, ((t - .28) / .72) ** 1.3), lens = .18 + .82 * sqrt(max(0, 1 - X * X)), out = max(0, abs(X) - .45) / .55;
  return [q[0] * (1 - .07 * t), q[1] - .03 * t * out * out - .018 * (1 - t) * (1 - X * X), q[2] / d * deep * belly * lens + .004 * belly * sin(X * 5 + t * 3)];
};

const WORN = {
  'glasses-round': (B, s, c, L) => spectacles(B, s, c, { shape: 'round', wide: .046, high: .043, thick: .0010, lens: L, tint: [.85, .92, .95] }),
  'glasses-square': (B, s, c, L) => spectacles(B, s, c, { shape: 'square', wide: .051, high: .036, thick: .0017, lens: L, tint: [.85, .92, .95] }),
  'glasses-oval': (B, s, c, L) => spectacles(B, s, c, { shape: 'oval', wide: .049, high: .035, thick: .0011, lens: L, tint: [.85, .92, .95] }),
  'glasses-slim': (B, s, c, L) => spectacles(B, s, c, { shape: 'slim', wide: .051, high: .028, thick: .0013, lens: L, tint: [.85, .92, .95] }),
  'glasses-big': (B, s, c, L) => spectacles(B, s, c, { shape: 'soft', wide: .053, high: .045, thick: .0015, lens: L, tint: [.88, .93, .95] }),
  'glasses-brow': (B, s, c, L) => spectacles(B, s, c, { shape: 'brow', wide: .050, high: .039, thick: .0010, top: .0018, lens: L, tint: [.85, .92, .95] }),
  sunglasses: (B, s, c, L) => spectacles(B, s, c, { shape: 'soft', wide: .0535, high: .042, thick: .0022, lens: L, tint: [.012, .013, .016] }),
  mask(B, s, c) { // pulled tight from the bridge of the nose to below the chin, so it spans the hollows beside nose and mouth
    const skin = s.layers.skin[0].p, y1 = s.spot('nose')[1] + .17 * s.h, y0 = s.spot('chin')[1] - .035 * s.h, N = 25, M = 13, zc = s.H[2] - .012, tall = y1 - y0, b = new Map(), row = y => Math.round((y - y0) / tall * 18), col = a => Math.round(a * 12), wide = v => 1.0 - .34 * max(0, v - .55) - .85 * max(0, .45 - v);
    for (let i = 0; i < skin.length; i += 3) { const y = skin[i + 1]; if (y < y0 - .5 * tall || y > y1 + .01 || skin[i + 2] < zc) continue; const a = Math.atan2(skin[i], skin[i + 2] - zc); if (abs(a) > 1.35) continue; const k = `${row(y)},${col(a)}`, r = hypot(skin[i], skin[i + 2] - zc); if (!(b.get(k) > r)) b.set(k, r); }
    const Y = (i, j) => mix(y0, y1, j / (M - 1)) + tall * (i / (N - 1) * 2 - 1) ** 2 * (.20 - .46 * j / (M - 1)), A = (i, j) => (i / (N - 1) - .5) * 2 * wide(j / (M - 1)), R = [];
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { let r = 0; for (const [x, y] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) r = max(r, (b.get(`${row(Y(i, j)) + y},${col(A(i, j)) + x}`) || 0) - (x || y ? .0015 : 0)); R.push(r || .06 * s.k); }
    const low = R.slice(); for (let t = 0; t < 40; t++) for (let j = 0; j < M; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i, u = R[k - N] ?? R[k], d = R[k + N] ?? R[k]; R[k] = max(low[k], (R[k - 1] + R[k + 1] + u * .8 + d * .8) / 3.6); }
    // its rim lies on the skin: there the cloth goes in to where the cheek and the underside of the chin really are
    const face = s.layers.skin[0].ix, near = [], cell = .01 * s.k, low0 = y0 - .5 * tall; // triangles of the lower face, by height
    for (let t = 0; t < face.length; t += 3) { const v = [face[t] * 3, face[t + 1] * 3, face[t + 2] * 3], ys = v.map(q => skin[q + 1]), lo = Math.min(...ys), hi = Math.max(...ys); if (hi < low0 || lo > y1 + .05 * s.k || skin[v[0] + 2] < zc - .09 * s.k || abs(skin[v[0]]) > .12 * s.k) continue; for (let q = floor((lo - low0) / cell); q <= floor((hi - low0) / cell); q++) (near[q] ||= []).push(...v); }
    // how far the skin lies from the middle of the head, level and in the direction a
    const skinAt = (a, y) => { const l = near[floor((y - low0) / cell)] || [], dx = sin(a), dz = cos(a); let r = 0; for (let t = 0; t < l.length; t += 3) { const P = [l[t], l[t + 1], l[t + 2]].map(q => [skin[q] * dz - (skin[q + 2] - zc) * dx, skin[q + 1] - y, skin[q] * dx + (skin[q + 2] - zc) * dz]), [A, B, C] = P, d = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); if (abs(d) < 1e-12) continue; const u = -(A[0] * (C[1] - A[1]) - (C[0] - A[0]) * A[1]) / d, w = -((B[0] - A[0]) * A[1] - A[0] * (B[1] - A[1])) / d; if (u < -1e-4 || w < -1e-4 || u + w > 1.0001) continue; r = max(r, A[2] + (B[2] - A[2]) * u + (C[2] - A[2]) * w); } return r; };
    const room = R.map(() => 1); let into = R.map((R0, q) => { const i = q % N, j = floor(q / N), e = min(i, N - 1 - i), k = max(e > 2 ? 0 : 1 - e / 3, j ? 0 : .7), r = k && skinAt(A(i, j), Y(i, j)); if (k) room[q] = r ? max(0, R0 - r) : 0; return r ? min(.010 * s.k, max(0, R0 - r)) * k : 0; });
    for (let t = 0; t < 4; t++) into = into.map((x, q) => { const e = min(q % N, N - 1 - q % N); return e > 2 ? x : (x * 2 + (into[q - N] ?? x) + (into[q + N] ?? x)) / 4; });
    for (let q = 0; q < R.length; q++) R[q] -= min(into[q], room[q]); // never below the skin
    const at = (i, j, o) => { const a = A(i, j), r = R[j * N + i] + o * (i === 0 || i === N - 1 ? .7 : 1); return [sin(a) * r, Y(i, j), zc + cos(a) * r]; }; B.on('Head').ink(c, [.92, 0, 1]);
    for (const o of [.0055, .0040]) B.sheet(N - 1, M - 1, (u, w, i, j) => ({ p: at(i, j, o + (o > .005 && j > 2 && j < M - 2 && j % 3 === 0 ? .0012 : 0)), u: u * .16, w: w * .1 }), { flip: o < .005 });
    const over = p => { const a = Math.atan2(p[0], p[2] - zc), r = hypot(p[0], p[2] - zc), to = max(r, skinAt(a, p[1]) + .0035); return [sin(a) * to, p[1], zc + cos(a) * to]; };          // the lower loop goes round the jaw
    for (const x of [1, -1]) { const e = s.spot(x > 0 ? 'ear.L' : 'ear.R'), i = x > 0 ? N - 1 : 0, back = plus(e, [-x * .012, .006, -.022 * s.k]); const up = plus(e, [-x * .002, .022 * s.k, .010]), low = plus(e, [-x * .010, -.024 * s.k, -.010]), along = (a, b, l) => l.map(t => over(lerp(a, b, t)));
      B.ink('#f1f1ee', WOVEN).tube([at(i, M - 2, .005), ...along(at(i, M - 2, .005), up, [.2, .4, .6, .8]), up, plus(e, [-x * .004, .024 * s.k, -.010]), back, low, ...along(low, at(i, 2, .005), [.15, .3, .45, .6, .75, .9]), at(i, 2, .005)], .0013, 5); }
  },
  'ear-studs': (B, s, c) => { for (const x of 'LR') { const e = lobe(s, x); B.on('Head').ink(c, METAL).ball(plus(e, [x === 'L' ? .002 : -.002, 0, .001]), .0032, 8); } },
  'ear-hoops': (B, s, c) => { for (const x of 'LR') { const e = lobe(s, x), r = .013 * s.k; B.on('Head').ink(c, METAL).tube(Array.from({ length: 20 }, (_, i) => plus(e, [(x === 'L' ? 1 : -1) * .0015, -r + cos(TAU * i / 20) * r, sin(TAU * i / 20) * r])), .0011, 6, { closed: true }); } },
  headphones(B, s, c) {
    const hair = s.head('hair'), skin = s.head(), ears = { L: s.spot('ear.L'), R: s.spot('ear.R') }, r = el => max(hair.get(PI / 2, el) || 0, skin.get(PI / 2, el), hair.get(-PI / 2, el) || 0, skin.get(-PI / 2, el)) + .006, path = [], C = skin.C, zz = ears.L[2] - C[2]; let R = 0; for (let i = 3; i <= 12; i++) R = max(R, r(PI / 2 * i / 12) * (i > 8 ? 1 : .98)); const X = abs(ears.L[0]) + .019;
    for (let i = 0; i <= 24; i++) { const a = PI * i / 24; path.push([cos(a) * max(X, R * .82) * (1 - .0 * sin(a)), ears.L[1] + .012 + (C[1] + R - ears.L[1] - .012) * sin(a) ** .85, C[2] + zz]); }
    B.on('Head').ink(c, [.35, 0, 0]).tube(path, .0055, 8, { flat: 1.8 }); for (const x of 'LR') { const e = ears[x], k = x === 'L' ? 1 : -1, q = basis([0, 0, 1], [k, 0, 0], [0, k, 0]); B.at(plus(e, [-k * .004, 0, .001]), q).ink('#1b1c1f', [.7, 0, 3]).lathe([[.016, 0], [.033, .001], [.037, .008], [.034, .016]], 22).ink(c, [.35, 0, 0]).lathe([[.031, .014], [.033, .016], [.033, .026], [.028, .031], [0, .032]], 22).at(); }
  },
  // A knitted scarf wound twice round the neck. It is one cloth: it starts close to the throat, rolls over and comes to lie on the
  // collar and the shoulders, and the turns show as folds that climb slowly round it. The ends hang down in front.
  scarf(B, s, c) {
    const k = s.k, N = 40, [, y0, z0] = s.J.Neck.p, around = Array.from({ length: N }, () => []), slot = a => (floor((a / TAU + 1) % 1 * N) + N) % N;
    for (const l of s.worn) for (let i = 0; i < l.n; i++) { const x = l.up[i * 3], y = (l.up[i * 3 + 1] - y0) / k, z = l.up[i * 3 + 2] - z0, r = hypot(x, z) / k; if (y > -.10 && y < .08 && r < .17) around[slot(Math.atan2(x, z))].push([y, r, l.name === 'skin']); }
    const table = f => { const raw = around.map((_, i) => f([-1, 0, 1].flatMap(d => around[(i + d + N) % N]))), even = raw.map((_, i) => { let t = 0; for (let d = -3; d <= 3; d++) t += raw[(i + d + N) % N] * (4 - abs(d)); return t / 16; }); return a => { const q = ((a / TAU + 1) % 1) * N - .5, i = floor(q); return mix(even[(i + N) % N], even[(i + 1) % N], q - i); }; };
    const wide = (list, y, skin) => list.reduce((m, [h, r, bare]) => (abs(h - y) < .014 && r < .10 && (bare || !skin) ? max(m, r) : m), .050);
    const throat = table(l => wide(l, .040, true)), collar = table(l => min(wide(l, .012), wide(l, .040, true) + .020)), rest = table(l => clamp(l.reduce((m, [h, r]) => (abs(r - .100) < .012 && h < .015 ? max(m, h) : m), -.10), -.060, .004) - .012); // where it lies on the shoulders
    const roll = [[.001, .26], [.004, .06], [.012, -.01], [.021, .10], [.027, .30], [.031, .52], [.035, .74], [.034, .92], [.018, 1.02]], cut = w => { const q = w * (roll.length - 1), i = min(roll.length - 2, floor(q)); return [0, 1].map(n => mix(roll[i][n], roll[i + 1][n], q - i)); };
    B.on('neck').ink(c, KNIT).sheet(44, 18, (u, w) => {
      const a = TAU * u, front = max(0, cos(a)), [out, down] = cut(w), high = .056 - .014 * front + .004 * sin(a * 2 + 1), low = mix(rest(a), -.062, front ** 2), seen = smooth(.12, .3, w) * smooth(1, .9, w);
      const turnOf = w * 2.6 + u + .10 * sin(a * 2 + .6), fold = abs(sin(PI * turnOf)) ** .7, r = mix(throat(a), collar(a), smooth(0, .7, down)) + out + seen * (.013 * fold - .005 + .002 * sin(a * 5 + w * 6)) + .008 * front ** 3 * down;
      return { p: [sin(a) * r * k, y0 + mix(high, low, down) * k, z0 + cos(a) * r * k], u: u * .5, w: w * .16 };
    }, { round: true });
    B.on('follow'); for (const [x, lean, len, off] of [[.026, .012, .30, .010], [-.014, -.016, .23, .020]]) {
      const top = y0 - .046 * k, at = (u, w) => { const X = (x + lean * w + (u - .5) * mix(.052, .086, smooth(0, .5, w))) * k, Y = top - w * len * k; return [X, Y, envelope(s, X, Y) + off + .005 * sin(u * TAU * 1.5 + x * 90) * mix(1, .35, w) - .026 * smooth(.14, 0, w)]; }; // comes out from under the turns, gathered at the neck, flat at the end
      for (const f of [1, 0]) B.sheet(8, 10, (u, w) => ({ p: plus(at(u, w), [0, 0, f ? .007 : 0]), u: u * .08, w: w * len }), { flip: !!f });
      for (let i = 0; i < 9; i++) { const [X, Y, Z] = at(.03 + i / 8 * .94, 1); B.tube([[X, Y + .003, Z + .003], [X + .001, Y - .034, Z + .002]], .0021, 4); }
    }
  },
  backpack(B, s, c, lens, options = {}) {
    const y1 = s.J['UpperArm.L'].p[1] + .035 * s.k, w = .29 * s.k, h = .40 * s.k, d = .13 * s.k, top = y1, mid = top - h / 2; let z = 0; for (const [y, soft] of [[.2, 0], [.5, 0], [.8, .025 * s.k]]) z = min(z, s.front(0, top - h * y, -1, .06) + soft); // the foot of the pack presses the flare of a coat in
    const o = [0, mid, z - d / 2 - .004], col = lin(c); B.on('Chest');
    B.ink(col, WOVEN).box(o, [w, h, d], .038 * s.k, q => [q[0] * (1 - .10 * smooth(.2, .5, q[1] / h)), q[1], q[2] * (1 - .28 * smooth(-.1, .5, q[1] / h)) + .10 * d * smooth(-.1, .5, q[1] / h)]);
    B.ink(lerp(col, [0, 0, 0], .16), WOVEN).box(plus(o, [0, -h * .20, -d * .46]), [w * .82, h * .44, d * .34], .022 * s.k); B.ink('#8d9094', METAL).tube(Array.from({ length: 9 }, (_, i) => plus(o, [mix(-.36, .36, i / 8) * w, h * .035, -d * .625])), .0014, 5);
    B.ink(lerp(col, [0, 0, 0], .3), WOVEN).tube([plus(o, [-.025, h * .5 - .004, d * .30]), plus(o, [-.018, h * .5 + .025, d * .32]), plus(o, [.018, h * .5 + .025, d * .32]), plus(o, [.025, h * .5 - .004, d * .30])], .005, 6, { flat: .5 }); straps(B.on('follow'), s, lerp(col, [0, 0, 0], .25), top - h * .80, (options.narrow ? .032 : .046) * s.k, z, options.narrow);
  },
  // The bag lies on the front of the thigh and goes with it, so somebody who sits down has it on the lap and not under the seat.
  // A wide coat holds it away from the leg; the hips then hold it a little too, or it would float over the lap by as much.
  // The strap runs from the inner corner over the shoulder and down the back round the hip to the outer one. It goes with the
  // upper body ('trunk'), as the front of an open coat goes with the legs; its last hand's breadth changes over to the bag.
  crossbody(B, s, c, L, o = {}) {
    const k = o.side === 'R' ? 1 : -1, m = s.k, leg = `UpperLeg.${k > 0 ? 'R' : 'L'}`, a = plus(s.J[`Shoulder.${k > 0 ? 'L' : 'R'}`].p, [k * .055 * m, 0, 0]), hip = [-k * abs(s.J['UpperLeg.L'].p[0]) * 1.6, s.J.Hips.p[1] - .010 * m, s.J.Hips.p[2] + .02];
    const none = s.front(9, 9), cloth = (x, y, r0 = .022) => { for (const r of [r0, .050, .080]) { const z = s.front(x, y, 1, r, 'p'); if (z !== none) return z; } return s.J[leg].p[2] + .08 * m; };
    const [w, h, d] = [.21 * m, .15 * m, .062 * m], x = -k * .115 * m, y = s.J[leg].p[1] - .155 * m, z = cloth(x, y), fall = (dx, dy) => (cloth(x + dx, y + dy, .035) - cloth(x - dx, y - dy, .035)) / 2 / hypot(dx, dy); // how the cloth there slopes
    const n = unit([-k * clamp(-fall(-k * .06 * m, 0), .15, .6), clamp(-fall(0, .05 * m), -.35, .35), 1]), at = plus([x, y, z], n, d * .5 + .010 * m), q = facing([0, 1, 0], n), loop = f => plus(at, turn(q, [f * w * .42, h * .47, 0]));
    const flare = max(0, z - s.J[leg].p[2] - .10 * m) / m, held = min(.45, flare / (flare + .26)), tie = { [leg]: 1 - held, Hips: held }, W = .022 * m, low = hip[1] + .05 * m;
    B.on('trunk').ink(lerp(lin(c), [0, 0, 0], .2), LEATHER);
    for (const [ahead, end] of [[true, loop(k)], [false, loop(-k)]]) {
      const foot = ahead ? end : hip, along = unit(sub(a, foot)), ring = s.hull(lerp(a, foot, .5), unit(cross(along, [0, 0, 1])), [0, 1, 0], { wide: .022, keep: p => dot(sub(p, foot), along) > -.02 }), P = ring.pts, N = P.length;
      let i = P.reduce((b, p, i) => (p[1] > P[b][1] ? i : b), 0); const top = i, step = (P[(i + 1) % N][2] > P[i][2]) === ahead ? 1 : -1; while (P[(i + step + N) % N][1] > low && (i - top) * step < N) i += step; // from the shoulder down to the hip
      band(B, ring, W, .0026, { from: min(i, top) / N, to: max(i, top) / N });
      const last = plus(P[(i + N) % N], unit(sub(P[(i - step + N) % N], P[(i + N) % N])), W * .4), out0 = unit([last[0], 0, last[2] - hip[2]]), out1 = ahead ? n : unit([-k, 0, .3]), start = plus(last, out0, .008), rows = 6, line = t => lerp(start, end, t);
      let bulge = ahead ? 0 : .03 * m; if (ahead) for (const t of [.3, .5, .7]) { const p = line(t); bulge = max(bulge, min(.05 * m, cloth(p[0], p[1]) + .008 - p[2])); }
      const way = Array.from({ length: rows + 1 }, (_, j) => { const t = j / rows, out = unit(lerp(out0, out1, t)); return [plus(line(t), out, bulge * sin(PI * t)), out]; });
      B.sheet(4, rows, (u, v, g, j) => { const [p, out] = way[j], across = unit(cross(unit(sub(way[min(rows, j + 1)][0], way[max(0, j - 1)][0])), out)); B.on({ tie, k: smooth(.1, .9, j / rows) }); return { p: plus(plus(p, across, (g % 4 < 2 ? -.5 : .5) * W), out, g % 4 === 1 || g % 4 === 2 ? .003 : -.002), u: v * .15, w: u * W }; }, { round: true }); B.on('trunk');
    }
    B.on({ tie, k: 1 }).at(at, q); boxBag(B, [0, 0, 0], [w, h, d], c, { flap: .55 }); B.at().on('follow');
  },
  belt(B, s, c) { const y = s.J.Hips.p[1] + .055 * s.k, ring = s.hull([0, y, s.J.Hips.p[2]], [0, 1, 0], [0, 0, 1], { wide: .026 }); B.on('follow').ink(c, LEATHER); band(B, ring, .036 * s.k, .003); const p = ring.pts.reduce((m, q) => (q[2] - abs(q[0]) > m[2] - abs(m[0]) ? q : m)); B.on('follow').ink('#b9bbbd', METAL).box([0, y, p[2] + .007], [.046, .036, .004], .003); },
  'duty-belt'(B, s, c) { WORN.belt(B, s, c); for (const [x, h] of [[.13, .12], [-.13, .10], [-.09, .07]]) B.on('follow').ink('#17181b', LEATHER).box([x * s.k * 1.05, s.J.Hips.p[1] + .02, s.front(x * s.k * .8, s.J.Hips.p[1] + .05) + .006], [.045, h, .032], .008); },
  'guitar-strap': (B, s, c) => { const a = plus(s.J['Shoulder.L'].p, [.045 * s.k, 0, 0]), hip = [-.13 * s.k, s.J.Hips.p[1] + .10 * s.k, s.J.Hips.p[2]], ring = s.hull(lerp(a, hip, .5), cross(unit(sub(a, hip)), [0, 0, 1]), [0, 1, 0], { wide: .034, keep: p => p[1] > hip[1] - .02 }); B.on('follow').ink(c, WOVEN); band(B, ring, .048 * s.k, .003); },
  apron(B, s, c) { panel(B, s, c, { top: s.spot('chest')[1] + .030 * s.k, waist: s.J.Hips.p[1] + .09 * s.k, bottom: mix(s.J['UpperLeg.L'].p[1], s.J['LowerLeg.L'].p[1], .78), chest: .115, hip: .215 }); const ring = s.hull([0, s.J.Hips.p[1] + .09 * s.k, s.J.Hips.p[2]], [0, 1, 0], [0, 0, 1]); band(B.on('follow').ink(c, WOVEN).shade(.8), ring, .018, .002, { out: .0115 }); neckLoop(B, s, .090 * s.k, s.spot('chest')[1] + .030 * s.k); },
  'apron-rubber'(B, s, c) { const top = s.spot('chest')[1] + .060 * s.k, waist = s.J.Hips.p[1] + .09 * s.k; panel(B, s, c, { top, waist, bottom: mix(s.J['LowerLeg.L'].p[1], 0, .42), chest: .125, hip: .235, cloth: [.3, 0, 0] }); band(B.on('follow').ink(c, PLASTIC).shade(.7), s.hull([0, waist, s.J.Hips.p[2]], [0, 1, 0], [0, 0, 1]), .022 * s.k, .002, { out: .0115 }); neckLoop(B, s, .095 * s.k, top); }, // a fishmonger's, wet and to the shin
  bib(B, s, c) { const top = s.spot('chest')[1] + .025 * s.k, waist = s.J.Hips.p[1] + .085 * s.k; panel(B, s, c, { top, waist, bottom: waist - .05 * s.k, chest: .105, hip: .150, loose: 0 }); B.on('follow').ink(c, WOVEN); band(B, s.hull([0, waist - .02 * s.k, s.J.Hips.p[2]], [0, 1, 0], [0, 0, 1]), .070 * s.k, .003, { out: .0105 }); for (const x of [1, -1]) { const ring = s.hull([x * .080 * s.k, s.J.Chest.p[1] + .1 * s.k, s.J.Chest.p[2]], [1, 0, 0], [0, 1, 0], { keep: p => p[1] > waist }); keepArc(B.ink(c, WOVEN), ring, .034 * s.k, p => p[1] > (p[2] > s.J.Chest.p[2] ? top - .01 : waist)); B.on('follow').ink('#b99a55', METAL).ball([x * .080 * s.k, top - .018 * s.k, s.front(x * .080 * s.k, top - .018 * s.k) + .014], [.008, .008, .003], 8).on('follow'); } },
  'work-vest': (B, s, c) => overlay(B, s, c),
  badge: (B, s, c) => { const p = s.spot('breast.L'); B.on('Chest').at(plus(p, [0, 0, .004]), arc([0, 0, 1], unit([.18, .12, 1]))).ink(c, METAL).sheet(12, 3, (u, w) => { const a = TAU * u, r = .017 * (1 - w * .98) * (1 + .12 * cos(a * 5)); return [sin(a) * r, cos(a) * r * 1.15, .001 + .004 * sqrt(w)]; }, { round: true, flip: true }).at(); },
  'name-tag': (B, s, c) => { const p = s.spot('breast.R'); B.on('Chest').at(plus(p, [0, -.012, .003]), arc([0, 0, 1], unit([-.18, .12, 1]))).ink(c, [.4, 0, 0]).box([0, 0, 0], [.056, .018, .003], .001).ink('#26282c', PLASTIC); for (let i = 0; i < 3; i++) B.box([-.014 + i * .014, 0, .0017], [.009, .009, .0006], .0002); B.at(); },
  radio: (B, s, c) => { const p = s.spot('strap.L'); B.on('Chest').at(plus(p, [.012, -.028, .016]), arc([0, 0, 1], unit([.2, .15, 1]))).ink(c, PLASTIC).box([0, 0, 0], [.048, .072, .024], .006).tube([[.016, .034, 0], [.016, .10, 0]], .0042, 7).ink('#3a3d42', RUBBER); for (let i = 0; i < 4; i++) B.box([0, .018 - i * .007, .0125], [.032, .0025, .001], .0004); B.ink('#c2452d', GLOW).ball([-.014, .037, .002], .003, 6).at(); },
  'rescue-mark': (B, s, c) => lettered(B, s, c, '119', { up: .070, high: .075, wide: .072, off: .021, bold: .0065 }), // over a work vest
  'police-mark': (B, s, c) => policeMark(B, s, c, -1),
  // the special unit: white letters on the front and back plates of the vest, above the magazine pouches
  'swat-mark': (B, s, c) => { for (const side of [1, -1]) policeMark(B, s, c, side, { y: side > 0 ? .150 : .115, size: side > 0 ? .80 : 1.05, lift: .024 }); },
  // a carbine slung across the front, muzzle down to the person's left (only worn: nobody fires it)
  carbine(B, s, c) {
    const k = s.k, y = s.J.Hips.p[1] + .165 * k, X = unit([.80, -.56, .02]), Z = unit(plus([0, .03, 1], X, -dot([0, .03, 1], X))), Y = cross(Z, X);
    B.on('Chest').at([.015 * k, y, envelope(s, 0, y) + .050 * k], basis(X, Y, Z)).ink(c, RUBBER)
      .box([-.02, 0, 0], [.21, .052, .034], .006).box([.165, .004, 0], [.17, .040, .036], .008).box([-.215, -.006, 0], [.13, .066, .028], .010).box([-.13, .008, 0], [.09, .024, .022], .004)
      .box([-.055, -.052, 0], [.032, .076, .026], .007).box([.022, -.072, 0], [.048, .115, .022], .006).box([.01, .042, 0], [.075, .032, .028], .006)
      .ink('#24262a', METAL).tube([[.24, .006, 0], [.335, .006, 0]], .0085, 8).tube([[.325, .006, 0], [.365, .006, 0]], .0125, 8).at();
    neckLoop(B.ink('#1c1e21', WOVEN), s, .085 * k, y + .17 * k);
  },
  // A folded square. Fit the two rolled edges and unequal pointed ends
  // over the shirt before binding all four strips to the chest.
  neckerchief(B, s, c) {
    const k = s.k, y = s.J.Neck.p[1] - .071 * k;
    B.on('follow').ink(c, WOVEN);
    // The back sits beneath the collar. A curved roll joins the two tips.
    const nape = s.spot('nape');
    B.tube(Array.from({ length: 13 }, (_, i) => {
      const a = (i - 6) * PI / 8, x = .06 * k * sin(a);
      return [x, y + (.076 + .022 * cos(a)) * k, mix(nape[2], envelope(s, x, y + .063 * k), .55 - .55 * cos(a))];
    }), .006 * k, 6, { flat: .6 });
    for (const side of [-1, 1]) for (const tail of [false, true]) {
      B.sheet(4, 8, (u, w) => {
        const a = 2 * u - 1, r = tail ? .019 * (1 - .96 * w) : .011;
        const x = (side * (tail ? .009 + w * .042 : .057 - .051 * w) + a * r) * k;
        const h = y + (tail ? -w * (side > 0 ? .135 : .105) : .067 * (1 - w) - side * a * .009) * k;
        return [x, h, envelope(s, x, h) + (.007 + .005 * (1 - a * a)) * k];
      });
    }
    B.ball([0, y, envelope(s, 0, y) + .012 * k], [.022 * k, .018 * k, .013 * k], 10);
  },
  tie(B, s, c) { const y1 = s.J.Neck.p[1] + .008 * s.k, y0 = s.J.Hips.p[1] + .10 * s.k; B.on('follow').ink(c, [.6, 0, 1]); for (const f of [1, 0]) B.sheet(4, 16, (u, w) => { const y = mix(y1, y0, w), half = (w < .05 ? .014 : mix(.013, .036, smooth(.06, .85, w)) * (w > .93 ? (1.02 - w) / .09 : 1)) * s.k, x = (u - .5) * 2 * half; return { p: [x, y - (w > .93 ? 0 : 0), envelope(s, 0, y) + .0035 + (w < .06 ? .006 : 0) + (f ? .003 * (1 - (2 * u - 1) ** 2) : -.001)], u: u * .07, w: w * .5 }; }, { flip: !!f }); B.ball([0, y1 - .012, envelope(s, 0, y1 - .012) + .006], [.0150 * s.k, .0175, .0090], 12); },
  'beard-ceremonial': (B, s, c, L, o, F) => beard(F, s, c, 'ceremonial'),
  'beard-moustache': (B, s, c, L, o, F) => beard(F, s, c, 'moustache'), 'beard-chin': (B, s, c, L, o, F) => beard(F, s, c, 'chin'), 'beard-full': (B, s, c, L, o, F) => beard(F, s, c, 'full'),
};
for (const n in HATS) WORN[n] = HATS[n];
let dressing = null; // costumes are made with the tools above, once they are all there
const costume = n => (dressing ||= costumeProps({ clamp, smooth, mix, sub, plus, dot, cross, unit, lin, lerp, basis, facing, press, shell, level, brim, chinStrap, band, keepArc, METAL, GLOSS, WOVEN, RUBBER, PLASTIC, LEATHER, GLOW, envelope, neckLoop }))[n];
for (const n of ['plate-armour', 'space-rig', 'helmet-space', 'helmet-tactical', 'pouches', 'knee-pads', 'helmet-open', 'helmet-full', 'gloves', 'turnout-bands', 'air-tank', 'helmet-fire', 'helmet-miles', 'miles-harness']) WORN[n] = (...a) => costume(n)(...a);
WORN['helmet-ski'] = WORN['helmet-riot'] = WORN['helmet-open'];
// POLICE in strokes, bent round the chest (side 1) or the back (side -1)
const POLICE = { P: [[0, 0, 0, 1], [0, 1, .8, 1], [.8, 1, .8, .5], [.8, .5, 0, .5]], O: [[0, 0, 0, 1], [0, 1, .8, 1], [.8, 1, .8, 0], [.8, 0, 0, 0]], L: [[0, 1, 0, 0], [0, 0, .8, 0]], I: [[.4, 0, .4, 1]], C: [[.8, 1, 0, 1], [0, 1, 0, 0], [0, 0, .8, 0]], E: [[.8, 1, 0, 1], [0, 1, 0, 0], [0, 0, .8, 0], [0, .5, .65, .5]] };
function policeMark(B, s, c, side, { y: up = .085, size = 1, lift = .009 } = {}) {
  const y = s.J.Chest.p[1] + up * s.k, H = .046 * s.k * size, W = .040 * s.k * size, t = .0042 * s.k * size, X = (n, q) => (2.9 - n - q * .8) * W, Y = q => y + (q - .5) * H;
  B.on('follow').ink(c, [.35, 0, 0]);
  [...'POLICE'].forEach((ch, n) => { for (const [a, b, d, e] of POLICE[ch]) {
    const hz = abs(e - b) < .01, i = B.v.length / 3;
    for (const [q, r] of hz ? [[a, -t], [a, t], [d, -t], [d, t]] : [[a, 0], [a, 1], [d, 2], [d, 3]]) {
      const x = hz ? X(n, q) + (q === a ? t : -t) : X(n, a) + (r % 2 ? t : -t), yy = hz ? Y(b) + r : (r < 2 ? min(Y(b), Y(e)) - t : max(Y(b), Y(e)) + t), g = wrap(s, yy, -side * x, side);
      B.put(plus(g.p, g.n, lift));
    }
    for (const [p, q, r] of hz ? [[0, 2, 1], [1, 2, 3]] : [[1, 0, 2], [1, 2, 3]]) side < 0 ? B.tri(i + p, i + q, i + r) : B.tri(i + p, i + r, i + q);
  } });
}
const lobe = (s, x) => { const l = s.layers.skin[0].p, k = x === 'L' ? 1 : -1, ear = s.spot(`ear.${x}`); let best = null; for (let i = 0; i < l.length; i += 3) if (l[i] * k > abs(ear[0]) * .80 && l[i + 1] < ear[1] - .024 * s.k && l[i + 1] > ear[1] - .05 * s.k && abs(l[i + 2] - ear[2]) < .03 && (!best || l[i + 1] < best[1])) best = [l[i], l[i + 1], l[i + 2]]; return best || plus(ear, [-k * .008, -.034 * s.k, .008]); };
// a cloth in front of the body touches only what stands out most around it
const envelope = (s, x, y, side = 1) => { const key = `${Math.round(x * 100)},${Math.round(y * 100)},${side}`, m = s.env ||= new Map(); if (!m.has(key)) { let z = -9; for (const [dx, dy, d] of [[0, 0, 0], [.03, 0, .004], [-.03, 0, .004], [0, .03, .004], [0, -.03, .004]]) z = max(z, s.front(x + dx, y + dy, side, .018) * side - d); m.set(key, z * side); } return m.get(key); };
// a place on the outline at height y, `d` metres round from the middle of the front (or back) towards the person's left
// letters on the back of a garment, drawn as strokes [x0, y0, x1, y1] in a box one high and .8 wide
const GLYPHS = { P: [[0, 0, 0, 1], [0, 1, .8, 1], [.8, 1, .8, .5], [.8, .5, 0, .5]], O: [[0, 0, 0, 1], [0, 1, .8, 1], [.8, 1, .8, 0], [.8, 0, 0, 0]], L: [[0, 1, 0, 0], [0, 0, .8, 0]], I: [[.4, 0, .4, 1]], C: [[.8, 1, 0, 1], [0, 1, 0, 0], [0, 0, .8, 0]], E: [[.8, 1, 0, 1], [0, 1, 0, 0], [0, 0, .8, 0], [0, .5, .65, .5]], 1: [[.4, 0, .4, 1], [.15, 1, .42, 1]], 9: [[.8, 1, 0, 1], [0, 1, 0, .5], [0, .5, .8, .5], [.8, 1, .8, 0], [0, 0, .8, 0]] };
function lettered(B, s, c, text, { up, high, wide, off = .009, bold = .0042 }) { const y = s.J.Chest.p[1] + up * s.k, H = high * s.k, W = wide * s.k, mid = (text.length - .2) / 2; B.on('follow').ink(c, [.35, 0, 0]); [...text].forEach((ch, n) => { for (const [a, b, d, e] of GLYPHS[ch]) { const X = q => (mid - n - q * .8) * W, Y = q => y + (q - .5) * H, t = bold * s.k, hz = abs(e - b) < .01, i = B.v.length / 3; for (const [q, r] of hz ? [[a, -t], [a, t], [d, -t], [d, t]] : [[a, 0], [a, 1], [d, 2], [d, 3]]) { const x = hz ? X(q) + (q === a ? t : -t) : X(a) + (r % 2 ? t : -t), yy = hz ? Y(b) + r : (r < 2 ? min(Y(b), Y(e)) - t : max(Y(b), Y(e)) + t); { const g = wrap(s, yy, x, -1); B.put(plus(g.p, g.n, off)); }; } hz ? B.tri(i, i + 2, i + 1, i + 1, i + 2, i + 3) : B.tri(i + 1, i, i + 2, i + 1, i + 2, i + 3); } }); }
const wrap = (s, y, d, side = 1) => { const m = s.belts ||= new Map(), key = Math.round(y * 200); if (!m.has(key)) m.set(key, s.hull([0, y, s.J.Hips.p[2]], [0, 1, 0], [0, 0, 1], { wide: .022 }).pts); const P = m.get(key), N = P.length; let a = 0; for (let i = 0; i < N; i++) if (P[i][2] * side - abs(P[i][0]) * .5 > P[a][2] * side - abs(P[a][0]) * .5) a = i; const turnLeft = P[(a + 1) % N][0] > P[(a - 1 + N) % N][0] ? 1 : -1, step = hypot(...sub(P[1], P[0])), get = i => P[(i % N + N) % N], x = a + turnLeft * (d - P[a][0]) / step, i = floor(x), p = lerp(get(i), get(i + 1), x - i), t = sub(get(i + 2), get(i - 1)); let n = unit([t[2], 0, -t[0]]); if (dot(n, sub(p, [0, y, s.J.Hips.p[2]])) < 0) n = n.map(v => -v); return { p: [p[0], y, p[2]], n }; };
const neckLoop = (B, s, x, y) => { const z = [1, -1].map(k => [k * x, y, envelope(s, k * x, y) + .010]), nape = s.spot('nape'); B.tube([z[0], [x * .98, s.J.Neck.p[1] - .01, s.J.Neck.p[2] + .045 * s.k], [.060 * s.k, s.J.Neck.p[1] + .034 * s.k, s.J.Neck.p[2] - .012], [0, s.J.Neck.p[1] + .040 * s.k, nape[2] - .012], [-.060 * s.k, s.J.Neck.p[1] + .034 * s.k, s.J.Neck.p[2] - .012], [-x * .98, s.J.Neck.p[1] - .01, s.J.Neck.p[2] + .045 * s.k], z[1]], .006, 6, { flat: .4 }); };
const keepArc = (B, ring, w, ok) => { const N = ring.pts.length, on = ring.pts.map(ok); if (!on.includes(false)) return band(B, ring, w); let a = 0, n = 0; for (let i = 0; i < N; i++) if (on[i] && !on[(i - 1 + N) % N]) { let m = 0; while (on[(i + m) % N]) m++; if (m > n) { a = i; n = m; } } if (n < 2) return; band(B, ring, w, .003, { from: a / N, to: (a + n - 1) / N }); };
// The strap of a pack in one piece: over the shoulder and down the chest, then in a bend under the arm and back to the foot of the pack.
function carrier(B, s, ring, w, x, low, ends) {
  const { pts, n, c } = ring, N = pts.length, bend = low + .17 * s.k, on = pts.map(p => ends(p) && !(p[2] > c[2] && p[1] < bend)); let a = -1, many = 0;
  for (let i = 0; i < N; i++) if (on[i] && !on[(i - 1 + N) % N]) { let m = 0; while (on[(i + m) % N]) m++; if (m > many) { a = i; many = m; } } if (many < 3) return;
  let path = Array.from({ length: many }, (_, i) => pts[(a + i) % N]); if (path[0][2] > path.at(-1)[2]) path.reverse();          // from the pack to the chest
  const last = path.at(-1), belt = s.hull([0, low, s.J.Hips.p[2]], [0, 1, 0], [0, 0, 1], { wide: .022 }).pts, round = belt.reduce((t, p, i) => t + hypot(...sub(p, belt[(i + 1) % belt.length])), 0), from = abs(last[0]), to = round * .39, M = 16;
  for (let i = 1; i <= M; i++) { const t = i / M, u = 1 - t; path.push(wrap(s, u * u * last[1] + 2 * u * t * (low + .055 * s.k) + t * t * low, x * (u * u * from + 2 * u * t * (from + .01) + t * t * to)).p); }
  const straight = path.length - M; for (let r = 0; r < 3; r++) path = path.map((p, i) => (i < straight - 3 || !path[i + 1] ? p : lerp(p, lerp(path[i - 1], path[i + 1], .5), .5)));
  const mid = y => [0, y, c[2]]; let side = n; const frame = path.map((p, i) => { const t = unit(sub(path[i + 1] || p, path[i - 1] || p)); let r = i < straight ? cross(t, n) : cross(t, side); if (dot(r, sub(p, i < straight ? c : mid(p[1]))) < 0) r = r.map(v => -v); r = unit(r); let q = unit(cross(r, t)); if (dot(q, side) < 0) q = q.map(v => -v); side = q; return { r, q }; });
  const K = path.length - 1; for (const [f, flip] of [[1, 0], [-1, 1]]) B.sheet(K, 2, (u, v, i, j) => { const { r, q } = frame[i], half = (j - 1) * w / 2 * mix(1, .45, smooth(straight - 1, straight + 5, i)); return { p: plus(plus(path[i], r, .0055 + (f > 0 ? .003 : 0)), q, half), u: i * .024, w: half }; }, { flip: x < 0 === !flip });
}
function straps(B, s, c, low, w, back, narrow = false) {
  for (const x of [1, -1]) {
    // Keep the strap on the shoulder instead of picking up the raised
    // edge of a collar. Let the waist strap overlap a narrow one.
    const side = (narrow ? .108 : .114) * s.k;
    const ring = s.hull([x * side, s.J.Chest.p[1] + .08 * s.k, s.J.Chest.p[2]], [1, 0, x * .10], [0, 1, 0],
      { wide: (narrow ? .021 : .024) * s.k, keep: p => p[1] > low });
    const ends = p => p[1] > low + (narrow ? .004 : .012) && (p[2] > back + .05 || p[1] > low + .20);
    if (!narrow) { carrier(B.ink(c, WOVEN), s, ring, w, x, low, ends); continue; }
    keepArc(B.ink(c, WOVEN), ring, w, ends);
    const f = ring.pts.reduce((m, p) => (p[1] > low && p[1] < low + .05 && p[2] > m[2] ? p : m), [0, 0, -9]);
    if (f[2] <= -9) continue;
    const lace = s.hull([0, low + .016, f[2]], [0, 1, 0], [0, 0, 1], { wide: .016 });
    const start = abs(f[0]) - (narrow ? .014 * s.k : 0);
    keepArc(B, lace, .020 * s.k, p => p[0] * x > start && p[2] > back + .02);
  }
}
function panel(B, s, c, { top, waist, bottom, chest, hip, loose = 1, cloth = WOVEN }) { // the front of an apron, laid round the body; below the hips it goes with the trousers or skirt under it
  const crotch = s.J['UpperLeg.L'].p[1] - .02; B.ink(c, cloth);
  for (const f of [1, 0]) B.sheet(16, 24, (u, w) => { const y = mix(top, bottom, w), half = (y > waist ? mix(hip * .80, chest, smooth(waist, top, y) ** .6) : mix(hip * .80, hip, smooth(waist, waist - .03, y))) * s.k, d = (u - .5) * 2 * half, q = wrap(s, max(y, crotch - .02), d), low = smooth(waist, bottom, y), hang = .006 + (.010 + .006 * sin(u * 15 + 1)) * low * loose; const p = plus(q.p, q.n, hang + (f ? .003 : 0)); B.on(y < waist ? 'lap' : 'follow'); return { p: [p[0], y, p[2]], u: d, w: y }; }, { flip: !f }); B.on('follow');
}
// a sleeveless vest with reflective bands: the garment below, a little larger, cut by distance to the armholes, neck and hem
function overlay(B, s, c) {
  const l = s.layers.cloth.filter(x => /tee|shirt|sweater|hoodie|blouse|puffer|coat|fleece/.test(x.name)).at(-1); if (!l) return; const n = l.no, ix = l.ix, b = s.lead(l), hem = s.J.Hips.p[1] - .025 * s.k, neck = s.J.Neck.p, col = lin(c), map = new Map(); B.on('copy').ink(col, VEST);
  const reach = i => { const x = l.p[i * 3], y = l.p[i * 3 + 1], z = l.p[i * 3 + 2], ax = abs(x), arm = s.J['UpperArm.L'].p, cut = .135 * s.k + max(0, arm[1] - y) * .30; return min(cut - ax, y - hem, z > neck[2] ? (hypot(ax * 1.25, max(0, y - (neck[1] - .085 * s.k)) * 0 + .0) + (neck[1] - .10 * s.k - y) * .55) : .2, neck[1] + .012 * s.k - y, 1); };
  const add = i => { if (!map.has(i)) { const p = [0, 1, 2].map(k => l.p[i * 3 + k] + n[i * 3 + k] * .0085); B.on({ l, i }); map.set(i, B.put(p, p[0], p[1] - s.J.Hips.p[1], reach(i) * 40)); } return map.get(i); };
  for (let i = 0; i < ix.length; i += 3) { const t = [ix[i], ix[i + 1], ix[i + 2]]; if (t.every(k => reach(k) < -.012) || t.some(k => /LowerArm|Wrist|Index/.test(b[k]))) continue; B.tri(...t.map(add)); } B.on('follow').ink('#2a2c30', PLASTIC); B.sheet(1, 14, (u, w) => { const g = wrap(s, mix(hem + .030, neck[1] - .115 * s.k, w), (u - .5) * .009); return plus(g.p, g.n, .0125); });
}
// Where nose, mouth and chin of this very head are, read from its outline: the marks of poser.js lie at fixed shares of the head's
// height, which on these heads is below the lips and under the jaw. Hands were tuned to those, a beard has to fit the face.
export function lowerFace(s) {
  const l = s.layers.skin[0], nose = s.spot('nose'), k = s.k, step = .003 * k, front = y => { let z = -9; for (let i = 0; i < l.p.length; i += 3) if (abs(l.p[i]) < .010 * k && abs(l.p[i + 1] - y) < .005 * k) z = max(z, l.p[i + 2]); return z; };
  const under = nose[1] - .012 * k, lips = front(under - .010 * k); let end = under - .035 * k; while (end > nose[1] - .110 * k && front(end - step) > lips - .035 * k) end -= step; // the jaw turns back to the throat there
  const at = y => [0, y, front(y)]; return { nose, mouth: at(mix(under, end, .36)), chin: at(end + .010 * k), end };
}
// short hairs that grow out of the face and go wherever the skin goes
function beard(F, s, c, kind) {
  const l = s.layers.skin[0], { ix, pt, no } = l, { mouth, chin, nose } = lowerFace(s), k = s.k, col = lin(c).map(x => x * .8 + .006), H = s.H; let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const ceremonial = kind === 'ceremonial';
  const lip = (x, y) => hypot(x / (.0275 * k), (y - mouth[1]) / ((ceremonial ? .010 : .0125) * k)); // 1 at the edge of the lips
  const grows = (x, y, z) => { const ax = abs(x), plain = kind === 'moustache', under = nose[1] - (plain ? .006 : .013) * k; if (lip(x, y) < 1.12) return 0;
    if (plain) return y > mouth[1] && y < under && ax < .027 * k ? .62 * smooth(.027 * k, .009 * k, ax) * smooth(1.1, 1.5, lip(x, y)) * mix(.45, 1, smooth(0, .009 * k, under - y)) * smooth(0, .004 * k, under - y) * (.45 + .55 * smooth(0, .0035 * k, ax)) : 0;
    const up = y > mouth[1] && y < under && ax < .027 * k ? smooth(.026 * k, .015 * k, ax) * smooth(1.1, 1.4, lip(x, y)) * smooth(0, .003, under - y) * (ax < .0018 ? .6 : 1) : 0, low = y <= mouth[1] - .004 && ax < .021 * k && y > chin[1] - .030 * k ? smooth(1.1, 1.5, lip(x, y)) * smooth(.021 * k, .013 * k, ax) * smooth(chin[2] - .040 * k, chin[2] - .016 * k, z) : 0; if (kind === 'moustache') return up; if (kind === 'chin') return max(low, up * .0);
    const cheek = mouth[1] + .012 * k + (ax - .03 * k) * .75, jaw = y < cheek && y > chin[1] - .042 * k && z > H[2] - .010 && ax < .09 ? smooth(cheek, cheek - .014 * k, y) * smooth(H[2] - .010, H[2] + .022, z) * smooth(.028, .036, ax / k + (y < mouth[1] ? .02 : 0)) * smooth(chin[1] - .034 * k, chin[1] - .004 * k, y - max(0, chin[2] - z - .030 * k) * .55) * (ax < .02 * k ? smooth(chin[2] - .055 * k, chin[2] - .022 * k, z) : 1) : 0; return max(up * .8, low, jaw * .8); };
  // The skin is coarse under the chin: split it where the beard ends, or the edge of the beard would follow its triangles as spikes.
  const at3 = v => [l.p[v * 3], l.p[v * 3 + 1], l.p[v * 3 + 2]], n3 = v => [no[v * 3], no[v * 3 + 1], no[v * 3 + 2]], parts = [], half = (a, b) => ({ p: lerp(a.p, b.p, .5), n: unit(plus(a.n, b.n)), v: a.v, id: a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}` });
  const split = (a, b, c, deep) => { const long = max(hypot(...sub(a.p, b.p)), hypot(...sub(b.p, c.p)), hypot(...sub(c.p, a.p))); const g = [a, b, c].map(q => (q.g ??= grows(...q.p))), rough = long > .018 * k || max(...g) - min(...g) > .22; if (deep < 4 && long > .0055 * k && rough) { const x = half(a, b), y = half(b, c), z = half(c, a); split(a, x, z, deep + 1); split(x, b, y, deep + 1); split(z, y, c, deep + 1); split(x, y, z, deep + 1); } else if (g.some(q => q > 0)) parts.push([a, b, c]); };
  const corner = v => ({ p: at3(v), n: n3(v), v, id: String(v) });
  for (let i = 0; i < ix.length; i += 3) { const t = [ix[i], ix[i + 1], ix[i + 2]]; if (t.every(v => l.p[v * 3 + 1] < nose[1] && l.p[v * 3 + 1] > chin[1] - .09 && l.p[v * 3 + 2] > H[2] - .03) && !(pt && t.some(q => pt[q] === 65535 && abs(l.p[q * 3]) < .02 && l.p[q * 3 + 1] > chin[1] - .004 * k))) split(...t.map(corner), 0); }
  // first the shadow of the roots on the skin, then the hairs over it
  const base = new Map(), root = q => { if (!base.has(q.id)) { base.set(q.id, F.p.length / 3); F.p.push(...plus(q.p, q.n, .0005)); F.n.push(...q.n); F.c.push(...col, (kind === 'moustache' ? .5 : .62) * (q.g ?? grows(...q.p))); F.from.push(q.v); } return base.get(q.id); };
  for (const t of parts) F.i.push(...t.map(root)); F.roots = F.i.length;
  const many = parts.reduce((sum, [a, b, c]) => sum + hypot(...cross(sub(b.p, a.p), sub(c.p, a.p))) / 2 * (a.g + b.g + c.g) / 3, 0) * 1300000, dense = min(1, (ceremonial ? 1030 : 4600) / many), broad = dense ** -.4; // a full beard: fewer hairs, a little wider
  for (const t of parts) {
    const P = t.map(q => q.p), m = P[0].map((_, q) => (P[0][q] + P[1][q] + P[2][q]) / 3), w = grows(...m); if (!w) continue; const area = hypot(...cross(sub(P[1], P[0]), sub(P[2], P[0]))) / 2, count = area * 1300000 * dense, n = floor(count) + (r() < count % 1 ? 1 : 0);
    for (let q = 0; q < n; q++) {
      let a = r(), b = r(); if (a + b > 1) { a = 1 - a; b = 1 - b; } const p = P[0].map((x, j) => x + (P[1][j] - x) * a + (P[2][j] - x) * b); if (r() > grows(...p)) continue;
      const v = t[0].v, N = t[0].n, up = p[1] > mouth[1] && abs(p[0]) < .032 * k;
      if (ceremonial) {
        // Part the moustache over the lip, gather the jaw hair into a taper.
        // The same three rows and facial weights as the short beard let
        // the eyelash batch and its lower detail levels carry both.
        const x = p[0] / k, side = x < 0 ? -1 : 1, chinHair = smooth(.055, .018, abs(x)) * smooth(.060, .025, (p[1] - chin[1]) / k);
        // Shorter, broad locks beneath the fine hairs give the hanging
        // part volume even when viewed edge-on.
        const inner = !up && r() < .29;
        const length = up ? .015 : .007 + (inner ? .042 : .049) * chinHair;
        const reach = k * length * (.78 + .38 * r()), curl = (r() - .5) * .008 * k;
        const width = k * ((inner ? .0022 : up ? .0008 : .00034) + .00068 * r()), shade = .68 + 1.36 * r(), at = F.p.length / 3;
        for (const [f, w] of [[0, .85], [.52, 1], [1, inner ? .46 : .07]]) {
          const dx = up ? side * reach * f : -.61 * p[0] * chinHair * f * f + f * curl;
          const dy = -reach * f * (up ? .23 + .56 * f : 1);
          const dz = k * (.001 + f * (up ? .002 : (inner ? .007 : .016) * (1 - .53 * f))) - (up ? .19 * reach * f * f : 0);
          for (const sign of [-1, 1]) {
            F.p.push(p[0] + dx + sign * w * width, p[1] + dy + (up ? side * sign * width * w : 0), p[2] + dz + (inner ? sign * w * width * .65 : 0));
            F.n.push(...N); F.c.push(...col.map(x => x * shade * (.64 + .48 * f)), 1); F.from.push(v);
          }
        }
        F.i.push(at, at + 1, at + 2, at + 1, at + 3, at + 2, at + 2, at + 3, at + 4, at + 3, at + 5, at + 4);
        continue;
      }
      const dir = unit(plus(plus(up ? [Math.sign(p[0]) * .8, -.75, 0] : [p[0] * 4, -1, 0], [r() - .5, r() - .5, r() - .5], up ? .4 : .5), N, .14)), L = (up ? .0052 : kind === 'full' ? .0058 : .0080) * k * (.6 + .7 * r()), side = unit(cross(dir, N)), wd = .00014 * broad * (1 + r() * .5), tone = .6 + .9 * r(), at = F.p.length / 3;
      for (const [f, wk] of [[0, 1], [.55, .8], [1, .12]]) for (const sd of [1, -1]) { const z = plus(plus(plus(p, dir, L * f), N, .0003 + f * L * .18 * (1 - f * .6)), side, sd * wd * wk); F.p.push(...z); F.n.push(...N); F.c.push(...col.map(x => x * tone * (.6 + .5 * f)), 1); F.from.push(v); } F.i.push(at, at + 1, at + 2, at + 1, at + 3, at + 2, at + 2, at + 3, at + 4, at + 3, at + 5, at + 4);
    }
  }
}

// ---- held things: built around the grip, y along the hollow of the hand towards the thumb, z along the fingers ----------
const line = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n)), RIBS = 8;
const canopy = (B, c, apex, R, rise, open = 1) => { const col = lin(c), at = (a, w) => { const q = ((a / TAU * RIBS) % 1 + 1) % 1, sag = sin(PI * q), r = R * sin(w * 1.12) / sin(1.12) * (1 - .055 * sag * w * w), y = apex - rise * (1 - cos(w * 1.12)) / (1 - cos(1.12)) + .016 * sag * w * (1 - w) * -1; return [sin(a) * r, y, cos(a) * r]; }; for (const f of [1, 0]) B.ink(f ? col : col.map(x => x * .8), [.55, 0, 1]).sheet(RIBS * 6, 9, (u, w) => { const p = at(u * TAU, w); return { p: f ? p : plus(p, [0, -.0012, 0]), u: u * 3, w: w * .5 }; }, { round: true, flip: !f });
  B.ink('#8b8e92', METAL); for (let i = 0; i < RIBS; i++) { const a = TAU * i / RIBS; B.tube(line(6, w => plus(at(a, w), [0, -.004, 0])), .0011, 4); B.tube([[0, apex - .24, 0], plus(at(a, .52), [0, -.005, 0])], .0010, 4); B.ball(at(a, 1), .0028, 5); } };
const wheel = (B, o, r, w, axis = [1, 0, 0]) => { B.at(o, arc([0, 1, 0], unit(axis))).ink('#1c1d20', RUBBER).lathe([[r * .72, -w / 2], [r * .95, -w / 2], [r, -w / 4], [r, w / 4], [r * .95, w / 2], [r * .72, w / 2]], 18).ink('#9da1a6', PLASTIC).lathe([[0, -w * .4], [r * .74, -w * .36], [r * .74, w * .36], [0, w * .4]], 14).at(); };
const loop = (B, x, y, h, r, z = 0, flat = .5) => B.tube(line(12, u => { const a = PI * u; return [cos(a) * x * (1 - .25 * sin(a)), y + sin(a) * h, z]; }), r, 6, { flat });
// where: 'grip' turns with the hand; 'hang' hangs straight down from it; 'phone' lies in the palm; 'tip' sits between thumb and
// finger; 'both' between two hands; 'ground' reaches from the hand to the floor; 'chest', 'shoulder', 'crown' rest on the body
const STRAP = .42, RUB = 3, WITH_ARM = .3, TAKEN = 30, SLOW = 1.5, FORE = .3; // a shoulder bag: metres to its load, damping 1/s, share of the arm's swing, how hard the arm takes it 1/s^2, seconds over which the arm's rest is found, most radians
export const HELD = {
  phone: ['phone', (B, c) => { B.ink(c || '#1b1c20', [.3, 0, 0]).box([0, 0, 0], [.0735, .150, .0078], .0036); B.ink([.010, .012, .018], [.05, 0, 0]).box([0, 0, .0040], [.0675, .144, .0008], .0003); B.ink([.32, .40, .52], GLOW).box([0, .004, .0044], [.063, .120, .0003], .0001); B.ink('#101114', GLOSS).box([.020, .054, -.0048], [.024, .030, .0024], .001); for (const y of [.061, .047]) B.ink('#0a0c12', GLOSS).ball([.020, y, -.0060], [.0052, .0052, .0014], 8); }],
  umbrella: ['grip', (B, c) => { canopy(B, c || '#2b3a55', .62, .53, .17); B.ribs = B.v.length; B.ink('#a9acb0', METAL).tube([[0, -.06, 0], [0, .655, 0]], .0046, 8).ink('#2a211b', WOOD).tube([[0, .055, 0], [0, -.075, 0], [0, -.105, .004], [0, -.128, .020], [0, -.130, .042], [0, -.112, .058], [0, -.092, .060]], .0105, 9); }],
  'umbrella-clear': ['grip', (B, c, side, G) => { const M = builder(); canopy(M, '#dfe8ec', .62, .53, .19); G.push(M); B.ink('#e9edf0', METAL).tube([[0, -.06, 0], [0, .655, 0]], .0046, 8).ink(c || '#e8eaec', GLOSS).tube([[0, .055, 0], [0, -.075, 0], [0, -.105, .004], [0, -.128, .020], [0, -.130, .042], [0, -.112, .058], [0, -.092, .060]], .0100, 9); }],
  'umbrella-closed': ['hang', (B, c) => { B.ink('#2a211b', WOOD).tube([[0, -.055, .026], [0, -.012, .030], [0, .006, .018], [0, .006, -.006], [0, -.02, -.012], [0, -.14, -.012]], .0105, 9).ink(c || '#2b3a55', [.6, 0, 1]).tube([[0, -.13, -.012], [0, -.17, -.012], [0, -.42, -.012], [0, -.76, -.012], [0, -.80, -.012]], k => mix(.030, .010, k) * (1 + .10 * sin(k * 30)), 12).ink('#a9acb0', METAL).tube([[0, -.79, -.012], [0, -.86, -.012]], .0035, 6); }],
  cup: ['cup', (B, c) => { B.ink('#f3f1ec', PAPER).lathe([[0, -.055], [.0285, -.055], [.0290, -.054], [.0405, .050]], 26).ink(c || '#7a5a3f', PAPER).lathe([[.0312, -.036], [.0318, -.036], [.0382, .022], [.0375, .022]], 26).ink('#2a2726', [.35, 0, 0]).lathe([[.0415, .048], [.0425, .050], [.0425, .055], [.0385, .057], [.0370, .064], [.0350, .064], [.0340, .061], [0, .061]], 26); }],
  'cup-iced': ['cup', (B, c, side, G) => { const M = builder(); M.ink('#e9eef0', GLOSS).lathe([[0, -.062], [.0290, -.062], [.0425, .058], [.0440, .058], [.0440, .062], [.0400, .072], [.026, .084], [0, .088]], 26); G.push(M); B.ink([.075, .030, .012], [.15, 0, 0]).lathe([[0, -.060], [.0278, -.060], [.0390, .040], [0, .042]], 24).ink('#eef3f5', GLOSS); for (const [x, y, z] of [[.012, .042, .006], [-.014, .044, -.004], [.002, .040, -.016], [-.004, .045, .017]]) B.box([x, y, z], [.018, .016, .018], .004); B.ink(c || '#23312a', PLASTIC).tube([[.006, -.03, 0], [-.006, .135, .008]], .0036, 7); }],
  cigarette: ['tip', (B) => { B.ink('#f4f2ee', PAPER).tube([[0, .008, 0], [0, .058, 0]], .0038, 7).ink('#c98b4a', PAPER).tube([[0, -.020, 0], [0, .009, 0]], .0039, 7).ink([1.2, .30, .06], GLOW).tube([[0, .058, 0], [0, .062, 0]], .0036, 7); }],
  book: ['both', (B, c) => { const col = c || '#6a2f33'; for (const x of [1, -1]) { for (const f of [1, 0]) B.ink('#f0ebdf', PAPER).sheet(8, 1, (u, w) => [x * (.002 + u * .134), .010 * sin(PI * min(1, u * 1.15)) * (f ? 1 : .0) + u * .022 - (f ? 0 : .003), (w - .5) * .200], { flip: (x > 0) === !!f }); B.ink(col, WOVEN).box([x * .072, .004, 0], [.142, .003, .212], .001, q => [q[0], q[1] + (x * q[0] + .07) * .158 - .004, q[2]]); B.ink('#8f8a80', PAPER); for (let i = 0; i < 9; i++) for (const s of [0]) B.box([x * .070, .0128 + .0095 * sin(1.7), -.076 + i * .019], [.094, .0002, .0022], .0001, q => [q[0], q[1] + x * q[0] * .06, q[2]]); } }],
  flyer: ['tip', (B, c) => { B.ink('#f4f1e6', PAPER).box([0, .055, 0], [.105, .148, .0016], .0004).ink(c || '#d8552f', PAPER).box([0, .098, 0], [.090, .046, .0020], .0004).ink('#3a3a3c', PAPER); for (let i = 0; i < 3; i++) B.box([-.008, .056 - i * .020, 0], [.068, .006, .0020], .0004); }],
  spoon: ['tip', (B) => { B.ink('#c4c7ca', METAL).tube([[0, -.075, 0], [0, .0, .002], [0, .070, .0]], .0021, 6, { flat: 2.2 }).ball([0, .092, .001], [.0165, .024, .005], 12); }], 
  skewer: ['tip', (B, c) => { B.ink('#d6b987', WOOD).tube([[0, -.060, 0], [0, .165, 0]], .0016, 5); for (let i = 0; i < 4; i++) B.ink(i % 2 ? '#d9cdb4' : c || '#b4552a', [.35, 0, 0]).ball([.001 * (i - 1), .050 + i * .031, 0], [.0145, .0165, .012], 10); }],
  handbag: ['hang', (B, c) => { const col = c || '#7d5643'; B.ink(col, LEATHER).shade(.72); for (const z of [.030, -.030]) loop(B, .075, -.135, .140, .0052, z, 1); boxBag(B, [0, -.225, 0], [.28, .20, .115], col, { flap: 0, trim: null, soft: .16 }); B.ink('#b79a58', METAL).box([0, -.150, .050], [.030, .012, .004], .002); }],
  briefcase: ['hang', (B, c) => { const col = c || '#40332b'; B.ink(col, LEATHER).shade(.7); loop(B, .062, -.045, .045, .0068, 0, 1); boxBag(B, [0, -.180, 0], [.385, .270, .082], col, { flap: .42, soft: .02 }); }],
  'shopping-bag': ['hang', (B, c) => { const col = c || '#e9e4d8'; B.ink('#d8d2c4', WOVEN); for (const z of [.048, -.048]) loop(B, .060, -.150, .155, .0028, z, 1); B.ink(col, PAPER).box([0, -.300, 0], [.25, .30, .105], .003); B.ink(lerp(lin(col), [0, 0, 0], .55), PAPER).box([0, -.29, .0530], [.095, .050, .0006], .0002); }],
  'grocery-bag': ['hang', (B, c) => { B.ink(c || '#e8eceb', [.35, 0, 0]); for (const x of [.045, -.045]) B.tube(line(8, u => [x * mix(.25, 1, smooth(0, 1, u)), -.17 * u + .006, 0]), .010, 6, { flat: 1.6 }); B.box([0, -.270, 0], [.225, .22, .150], .060, q => [q[0] * (1 - .22 * (q[1] / .22 + .5)) + .006 * sin(q[1] * 60 + q[2] * 40), q[1] + .008 * sin(q[0] * 45), q[2] * (1 - .25 * (q[1] / .22 + .5)) + .005 * sin(q[0] * 70)]); }],
  tote: ['shoulder', (B, c) => { const col = c || '#ebe3d2'; B.ink(col, WOVEN).shade(.85); for (const z of [.021, -.021]) B.tube(line(16, u => { const a = PI * u; return [cos(a) * mix(.075, .055, sin(a)), -.30 + sin(a) ** .6 * .315, z * (1 - .6 * sin(a))]; }), .010, 6, { flat: .3 }); B.ink(lin(col), WOVEN).box([0, -.475, 0], [.33, .355, .075], .012, sack(.33, .355, .075)); }],
  'paper-bag': ['hug', (B, c) => { B.ink(c || '#b98f62', PAPER).box([0, 0, 0], [.235, .30, .145], .004, q => [q[0] + .004 * sin(q[1] * 40), q[1], q[2] + .004 * sin(q[0] * 50)]).ink('#5d7d3a', [.6, 0, 0]); for (let i = 0; i < 5; i++) B.tube([[-.05 + i * .018, .10, .01], [-.06 + i * .025, .23 + .02 * (i % 2), .01 + .01 * i]], k => .006 * (1 - k * .5), 5); B.ink('#d59a55', PAPER).tube([[.05, .10, -.02], [.075, .26, -.03]], .021, 9); }],
  'bag-roof': ['crown', (B, c) => { boxBag(B, [0, .055, .02], [.36, .075, .27], c || '#2b2f36', { soft: .03 }); }],
  tray: ['both', (B, c) => { B.ink(c || '#6b4a32', WOOD).box([0, .012, .10], [.40, .014, .29], .006); for (const [x, z, w, d] of [[0, -.04, .40, .010], [0, .24, .40, .010], [.195, .10, .010, .29], [-.195, .10, .010, .29]]) B.box([x, .028, z], [w, .024, d], .003); for (const [x, z, r, col] of [[-.085, .10, .070, '#f1ede4'], [.095, .13, .055, '#3a2a22'], [.09, .03, .038, '#f1ede4']]) B.at([x, .020, z]).ink(col, GLOSS).lathe([[r * .5, 0], [r * .55, .004], [r, r * .85], [r * .94, r * .85], [r * .5, .010], [0, .010]], 20).at(); }],
  cane: ['ground', (B, c, side, G, len) => { B.ink(c || '#593822', WOOD).tube([[0, -.004, .055], [0, .004, .030], [0, .004, 0], [0, -.004, -.018], [0, -.030, -.026]], .0110, 9).tube([[0, -.025, -.025], [0, -len + .03, -.012]], k => mix(.0105, .0085, k), 9).ink('#1e1c1c', RUBBER).tube([[0, -len + .035, -.012], [0, -len, -.012]], .0125, 9); }, { reach: .10 }],
  suitcase: ['ground', (B, c, side, G, len) => { const h = .55; B.ink('#8f9398', METAL); for (const x of [.075, -.075]) B.tube([[x, 0, 0], [x, -len + h, 0]], .0055, 7); B.ink('#1f2125', RUBBER).tube([[-.082, 0, 0], [.082, 0, 0]], .0125, 9); const col = c || '#2f4a5c'; B.ink(col, [.35, 0, 0]).box([0, -len + .05 + h / 2, -.105], [.38, h, .235], .035); B.ink(col, [.35, 0, 0]).shade(.75); for (let i = -3; i < 4; i++) B.box([i * .046, -len + .05 + h / 2, -.224], [.012, h * .86, .004], .002); B.ink('#17181b', RUBBER).box([0, -len + .05 + h / 2, -.105], [.383, .008, .238], .002); for (const x of [.15, -.15]) { wheel(B, [x, -len + .026, -.02], .026, .024); wheel(B, [x, -len + .026, -.19], .026, .024); } }, { reach: -.42 }],
  trolley: ['ground', (B, c, side, G, len) => { const col = c || '#5d3f63', h = .52; B.ink('#9a9da1', METAL); for (const x of [.13, -.13]) B.tube([[x, 0, 0], [x, -len + .07, 0]], .0065, 7); B.ink('#1f2125', RUBBER).tube([[-.135, 0, 0], [.135, 0, 0]], .0125, 9); boxBag(B, [0, -len + .10 + h / 2, -.105], [.32, h, .19], col, { flap: .24, soft: .04, grain: WOVEN }); for (const x of [.17, -.17]) wheel(B, [x, -len + .075, -.03], .075, .022); }, { reach: -.42 }],
  stroller: ['push', (B, c) => { const col = c || '#3a4656', M = '#a7abaf'; B.ink(M, METAL); for (const x of [.23, -.23]) { B.tube([[x, .98, -.02], [x, .80, .10], [x, .50, .38], [x, .10, .74]], .0095, 8); B.tube([[x, .62, .27], [x, .32, .22], [x, .11, .10]], .0085, 8); B.tube([[x, .34, .22], [x, .30, .55]], .0085, 8); } B.ink('#1f2125', RUBBER).tube([[-.23, .98, -.02], [.23, .98, -.02]], .0135, 9); B.ink(col, WOVEN).box([0, .40, .40], [.34, .045, .30], .015).box([0, .59, .235], [.34, .40, .045], .015, q => [q[0], q[1], q[2] - q[1] * .30]).box([0, .24, .62], [.28, .025, .16], .008); for (const f of [1, 0]) B.sheet(12, 8, (u, w) => { const a = mix(-.15, 1.75, u), x = (w - .5) * 2, r = .30 * (1 - .10 * x * x); return [x * .20, .74 + sin(a) * r * .62, .20 + cos(a) * r * 1.02 - .01 * (f ? 0 : 1)]; }, { flip: !!f }); B.ink(col, WOVEN).shade(.7).box([0, .20, .30], [.32, .10, .26], .03); for (const x of [.235, -.235]) { wheel(B, [x, .10, .10], .10, .032); wheel(B, [x, .085, .74], .085, .030); } B.ink('#1f2125', RUBBER).tube([[-.19, .52, .54], [0, .535, .60], [.19, .52, .54]], .012, 8); }],
  baton: ['grip', (B, c) => { B.ink('#1b1c1f', PLASTIC).tube([[0, -.065, 0], [0, .070, 0]], .0165, 12).ink([1.5, .10, .05], GLOW).tube([[0, .070, 0], [0, .40, 0], [0, .415, 0]], k => (k > .98 ? .010 : .0175), 12); }],
  // an extending steel baton, open: a rubber grip and two thinner tubes. About .6 m long (estimated)
  // a clear riot shield before the forearm: rounded corners, a dark rim, a blue band with POLICE. 0.56 by 1.0 m, an estimate.
  'riot-shield': ['grip', (B, c, side, G) => {
    const M = builder(), W = .28, up = .40, low = -.62, bend = x => .125 - .55 * x * x, at = (x, y, o = 0) => [x, y, bend(x) + o], mid = .20, round = (t, r = .07) => { const q = [[W - r, up - r, 0], [-W + r, up - r, 1], [-W + r, low + r, 2], [W - r, low + r, 3]][floor(t) % 4], a = PI / 2 * (q[2] + t % 1); return at(q[0] + r * cos(a), q[1] + r * sin(a)); };
    const pane = f => M.ink('#dfe8ec', GLOSS).sheet(10, 1, (u, w) => at(mix(-W, W, u), mix(low, up, w), f ? 0 : -.004), { flip: !f }); pane(true); pane(false); G.push(M);
    B.ink('#1a1c20', RUBBER).tube(Array.from({ length: 28 }, (_, i) => round((i / 7 | 0) + (i % 7) / 6 * .999)), .0075, 6, { closed: true });
    for (const f of [true, false]) B.ink(c || '#1f3a86', PLASTIC).sheet(10, 1, (u, w) => at(mix(-W + .012, W - .012, u), mid + (w - .5) * .115, f ? .002 : -.006), { flip: !f });
    const H = .062, X = .070; B.ink('#eef1f4', PLASTIC); [...'POLICE'].forEach((ch, n) => { for (const [a, b, d, e] of POLICE[ch]) { const p = q => (n + q * .8 - 2.9) * X * .9, x0 = p(a), x1 = p(d), y0 = mid + (b - .5) * H, y1 = mid + (e - .5) * H; B.box(at((x0 + x1) / 2, (y0 + y1) / 2, .005), [abs(x1 - x0) + .010, abs(y1 - y0) + .010, .003], .0005); } });
    B.ink('#26282c', RUBBER).tube([[0, -.075, .10], [0, -.06, .012], [0, 0, 0], [0, .06, .012], [0, .075, .10]], .0125, 8).tube([[.10, -.11, .10], [.10, -.10, -.02], [.10, .10, -.02], [.10, .11, .10]], .012, 6, { flat: .4 });
  }],
  'police-baton': ['grip', (B, c) => { B.ink(c || '#17181a', RUBBER).tube([[0, -.085, 0], [0, .100, 0]], .0150, 12).ink('#2a2c30', METAL).tube([[0, .100, 0], [0, .300, 0]], .0110, 10).tube([[0, .300, 0], [0, .500, 0]], .0085, 10).ball([0, .505, 0], [.0115, .0115, .0115], 8); }],
  // no maker's shape or mark: a yellow body, a black grip, two dark cartridges in front
  'stun-gun': ['grip', (B, c) => { B.ink('#1a1b1e', RUBBER).box([0, -.012, -.006], [.030, .104, .040], .009, q => [q[0], q[1], q[2] + q[1] * .16]); B.ink(c || '#d8b21c', PLASTIC).box([0, .062, .040], [.034, .044, .150], .010); B.ink('#1a1b1e', PLASTIC).box([0, .062, .118], [.030, .038, .022], .004).box([0, .036, .034], [.008, .006, .056], .002).box([0, .022, .060], [.008, .030, .006], .002).box([0, .088, .030], [.010, .008, .070], .002); }],
  broom: ['pole', (B, c) => { B.ink('#b08a55', WOOD).tube([[0, .42, 0], [0, -.80, 0]], .0125, 8); B.ink('#8d2f2f', PLASTIC).box([0, -.81, 0], [.12, .05, .035], .008); B.ink(c || '#c9a65a', STRAW); for (let i = 0; i < 26; i++) { const x = (i % 13 - 6) / 6, z = i < 13 ? .008 : -.008; B.tube([[x * .055, -.82, z], [x * .125, -1.10 + .012 * sin(i * 5), z * 2.4]], .0045, 4); } }],
  'fishing-rod': ['grip', (B, c) => { B.ink('#3a2c22', RUBBER).tube([[0, -.24, 0], [0, .16, 0]], .0135, 9).ink(c || '#24364a', GLOSS).tube(line(10, u => [0, .16 + u * 2.3, .10 * u * u]), k => mix(.0065, .0012, k), 7).ink('#a9acb0', METAL).tube([[0, .08, .014], [0, .08, .045]], .004, 6); B.at([0, .08, .062], basis([0, 0, 1], [1, 0, 0], [0, 1, 0])).lathe([[0, -.022], [.024, -.020], [.018, 0], [.024, .020], [0, .022]], 14).at(); for (const u of [.2, .4, .6, .8, 1]) B.tube(line(8, q => [.006 * sin(TAU * q), .16 + u * 2.3, .10 * u * u + .008 + .006 * cos(TAU * q)]), .0007, 4); }],
  guitar: ['chest', (B, c, side) => { const col = lin(c || '#b9772f'), half = y => .5 * (y < .20 ? .385 * sqrt(max(0, 1 - ((y - .165) / .165) ** 2)) ** .8 : 0), out = y => { const a = .190 * sqrt(max(0, 1 - ((y - .155) / .155) ** 2)), b = .140 * sqrt(max(0, 1 - ((y - .355) / .125) ** 2)), w = .118 * smooth(.02, .16, y) * smooth(.47, .34, y); return max(a, b, w); }, N = 34, D = .095; const X = s => Array.from({ length: N + 1 }, (_, i) => { const y = .48 * (.5 - .5 * cos(PI * i / N)); return [s * out(y), y]; }), ring = [...X(1), ...X(-1).reverse().slice(1, -1)], shape = (z, flip, ink) => { const c0 = B.ink(ink, [.22, 0, 0]).put([0, .2, z]), at = ring.map(p => B.put([p[0], p[1], z])); at.forEach((a, i) => { const b = at[(i + 1) % at.length]; flip ? B.tri(c0, b, a) : B.tri(c0, a, b); }); };
    B.at([0, -.235, 0]); shape(D / 2, false, col); shape(-D / 2, true, col.map(x => x * .35)); B.ink(col.map(x => x * .32), [.22, 0, 0]).sheet(ring.length, 1, (u, w, i) => { const p = ring[i % ring.length]; return [p[0], p[1], (w - .5) * D]; }, { round: true }); B.ink([.006, .004, .003], RUBBER).sheet(24, 1, (u, w) => [sin(TAU * u) * .050 * w, .315 + cos(TAU * u) * .050 * w, D / 2 + .0008], { round: true, flip: true }); B.ink('#e6d9bd', PLASTIC).tube(line(24, u => [sin(TAU * u) * .052, .315 + cos(TAU * u) * .052, D / 2 + .0008]), .0018, 4);
    B.ink('#2a1c14', WOOD).box([0, .665, D / 2 - .002], [.050, .56, .018], .006).box([0, .115, D / 2 + .004], [.150, .024, .008], .003); B.ink(col.map(x => x * .4), WOOD).box([0, 1.02, D / 2 - .010], [.068, .16, .014], .004, q => [q[0], q[1], q[2] - max(0, q[1] + .08) * .22]); B.ink('#c9ccd0', METAL); for (let i = 0; i < 12; i++) B.box([0, .43 + .52 * (1 - 2 ** (-i / 12)) * 1.0, D / 2 + .0076], [.047, .0014, .0014], .0004); for (let i = 0; i < 6; i++) { const x = (i - 2.5) * .0088; B.tube([[x * 1.15, .118, D / 2 + .010], [x * .82, .945, D / 2 + .0095]], .00055, 4); B.ball([(i < 3 ? 1 : -1) * .042, .975 + (i % 3) * .042, D / 2 - .020], [.008, .006, .006], 6); } B.at(); }],
  leash: ['line', (B, c) => { B.ink(c || '#b5402f', WOVEN).sheet(6, 16, (u, w) => [cos(TAU * u) * .0045, -w, 4 * w * (1 - w) + sin(TAU * u) * .035], { round: true }); }],
  // on the water (public/beach): a swimming ring about the origin, a surfboard along z with its deck at the origin, a long paddle. No maker's marks
  'swim-ring': ['both', (B, c) => { const a = lin(c || '#f2c437'), b = lin('#f3f1ea'); B.ink(c, GLOSS).sheet(14, 48, (u, v) => { const t = TAU * u, k = TAU * v, r = .36 + .105 * cos(t); return { p: [sin(k) * r, .098 * sin(t), cos(k) * r], c: floor(v * 7.999) % 2 ? b : a }; }, { round: true }); }],
  surfboard: ['both', (B, c) => { const wide = t => .285 * max(0, sin(PI * min(1, .05 + t * .94))) ** .55, rise = t => .11 * abs((t - .45) * 1.8) ** 2.4; B.ink(c || '#f3f1ea', GLOSS).sheet(14, 14, (u, t) => { const a = TAU * u; return [cos(a) * (wide(t) + .004), rise(t) - .035 + sin(a) * .035 * (.25 + .75 * sin(PI * min(1, .06 + t * .9))), (t - .5) * 2.4]; }, { round: true }); B.ink('#23262b', RUBBER).box([0, .001, -.78], [.26, .008, .24], .002); }],
  paddle: ['pole', (B, c) => { B.ink('#2a2d32', PLASTIC).tube([[0, .62, 0], [0, -.95, 0]], .0145, 8).tube([[-.05, .62, 0], [.05, .62, 0]], .014, 7); B.ink(c || '#e2572b', PLASTIC).box([0, -1.14, 0], [.19, .42, .018], .008, q => [q[0] * (1 - .35 * smooth(0, 1, (q[1] - .0) / .21)), q[1], q[2]]); }],
  ...GOODS,
};

// ---- putting it on a person ----------------------------------------------------------------------------------------
export const NAMES = [...Object.keys(WORN), ...Object.keys(HELD)];
// Use exactly the same item for the hands, the till and the dinner table.
export function productGeometry(THREE, item) {
  const { id, colour } = typeof item === 'string' ? goodOf(item) : item;
  const a = shapeOf(id, colour), geo = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a[k]), 3));
  geo.setIndex(a.index);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

// One held thing by itself, as plain arrays: a counter, a shelf (interact/till.js).
export function shapeOf(name, colour, side = 'R') { const B = builder(); HELD[name][1](B, colour, side, [], 0); return { position: B.v, normal: shading(B.v, B.idx), color: B.col, index: B.idx }; }
// What a prop hangs on: { name, worn, joint, grip }. Spots inside the hand come from the finger joints at run time.
export function prop(name) {
  if (WORN[name]) return { name, worn: true, joint: /glasses|mask|ear|head|hat|cap|beanie|beret|straw|helmet|crown|pointed|hood|bow|beard/.test(name) ? 'Head' : /belt/.test(name) ? 'Hips' : 'Chest', grip: null };
  if (HELD[name]) { const g = HELD[name][0]; return { name, worn: false, joint: g === 'chest' ? 'Chest' : g === 'crown' ? 'Head' : g === 'shoulder' ? 'Shoulder' : 'Wrist', grip: g }; } return null;
}
const GRAIN = `
  if (vFinish.z > .5) { vec2 q = vGrain; float fade = clamp(1.4 - length(vViewPosition) * .30, 0., 1.), g = 0.;
    if (vFinish.z < 1.5) { vec2 t = q * 900.; g = (sin(t.x + t.y) * .5 + sin(t.x - t.y) * .5) * .10; }
    else if (vFinish.z < 2.5) { vec2 t = q * vec2(1200., 1000.); g = (abs(sin(t.x * .5)) - .6) * .22 + sin(t.y + abs(sin(t.x * .5)) * 2.) * .10; }
    else if (vFinish.z < 3.5) { vec2 t = q * 420.; g = (sin(t.x + 2. * sin(t.y * .7)) * sin(t.y + 1.7 * sin(t.x * .8))) * .06; }
    else if (vFinish.z < 4.5) { float y = q.y, x = abs(q.x); float bandy = max(step(abs(y - .075), .025), max(step(abs(y - .205), .025), step(abs(x - .085), .022) * step(.205, y))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .64, .62), bandy); vec2 t = q * 700.; g = sin(t.x) * sin(t.y) * .05 * (1. - bandy); }
    else if (vFinish.z < 5.5) { vec2 t = q * 330.; g = sign(sin(t.x) * sin(t.y)) * .13; }
    diffuseColor.rgb *= 1. + g * fade; }`;

// ---- patterns dyed, woven or knitted into a garment. `at` is in metres on the cut cloth: across the panel and along its grain
// (round the body and down from the neck; on sleeves round the arm, 0 on the outer side, and along it).
// step(x) is the cloth x lighter to the eye (0 black, 1 white), or darker where the cloth is light. LINE is how much of a pixel
// a line of width w covers, so a thin one fades out by itself with distance.
const PATTERN = {
  stripe: 'k = LINE(at.y, .034, .011, aa.y) * step(.10, down); if (ground > .10) ink = vec3(.021, .042, .083); else { ink = STEP(.30); lit = 1.; }',
  pin: 'k = LINE(at.x, .016, .0013, aa.x); ink = STEP(.20); lit = 1.;',
  check: 'k = max(LINE(at.x, .052, .0030, aa.x), LINE(at.y, .060, .0030, aa.y)) + .16 * (LINE(at.x, .026, .0095, aa.x) + LINE(at.y, .030, .0095, aa.y)); ink = STEP(.14); lit = 1.;',
  argyle: 'vec2 q = vec2(at.x * 9., (down - .22) * 6.2), u = abs(fract(q) - .5); float d = u.x + u.y; k = (.85 * smoothstep(.47, .45, d) + .7 * smoothstep(.030, .018, abs(fract(q.x + q.y) - .5) )) * step(abs(q.y), 1.) * (1. - sleeve); ink = mix(vec3(.04, .086, .125), vec3(.94, .87, .73), step(0., q.y));',
  varsity: 'k = sleeve > .5 ? 1. : 0.; ink = vec3(.86, .79, .62); if (sleeve > .5 && at.y > uCuff - .035) { ink = mix(vec3(.86, .79, .62), diffuseColor.rgb, step(.5, fract(at.y * 80.))); } vec2 c = vec2(at.x - .078, down - .165); float b = abs(c.x) + abs(c.y) * .74; if (sleeve < .5 && b < .032) { k = 1.; ink = mix(vec3(.94, .86, .68), vec3(.55, .10, .04), step(b, .021)); }',
  track: 'k = max(step(abs(down - .165), .020), step(abs(down - .200), .005)) * (1. - sleeve); if (sleeve > .5) k = max(step(abs(at.x - .010), .006), step(abs(at.x + .010), .006)); ink = vec3(.90, .84, .74);',
  herringbone: 'float turn = abs(fract(at.x / .036) - .5) * .036; k = LINE(at.y + turn * 1.3, .0052, .0026, aa.y + aa.x); ink = STEP(.09); lit = 1.;',
  // blotches of small squares in four shades of the cloth's own colour: work clothes for the field. A generic print, no army's own. camo() below is the same with larger blotches: the points of a far body lie too far apart for these
  camo: 'vec2 g = floor(at / .008), q = g / 7., f = fract(q), i = floor(q); f = f * f * (3. - 2. * f); float v = mix(mix(DOT(i), DOT(i + vec2(1., 0.)), f.x), mix(DOT(i + vec2(0., 1.)), DOT(i + 1.), f.x), f.y) + (DOT(g + 91.) - .5) * .16 * smoothstep(.016, .005, max(aa.x, aa.y)); k = 1.; lit = 1.; ink = diffuseColor.rgb * (v < .32 ? vec3(.30, .30, .32) : v < .52 ? vec3(1.) : v < .70 ? vec3(1.9, 1.75, 1.6) : vec3(.95, .68, .52));',
  // vPat holds the print in the shirt's own rest pose, even while running.
  // A small chest number and the larger back number share one cut of type.
  jersey: `
    float shirt = floor(abs(vPat.w) * 100. + .5), front = step(0., vPat.w);
    vec2 xy = vec2(vPat.x * (front * 2. - 1.), vPat.y - mix(.26, .19, front));
    xy *= 1. + 1.6 * front;
    float digit = shirt;
    if (shirt >= 10.) {
      digit = xy.x < 0. ? floor(shirt / 10.) : mod(shirt, 10.);
      xy.x -= xy.x < 0. ? -.064 : .064;
    }
    vec2 p = xy / vec2(.055, .104), a = abs(p);
    float edge = max(max(a.x, a.y), a.x * .55 + a.y - .37);
    float hole = max(a.x - .49, abs(a.y - .44) - .27);
    if (digit == 0.) hole = max(a.x - .49, a.y - .72);
    if (digit == 1.) {
      edge = max(min(a.x - .27, max(abs(p.x + .41) - .23, abs(p.y + .82) - .16)), a.y - 1.) + 1.;
      hole = 1.;
    }
    if (digit == 7.) {
      edge = max(min(abs(p.x + p.y * .59 - .18) - .28, p.y + .72), max(a.x, a.y) - 1.) + 1.;
      hole = 1.;
    }
    if (digit == 4.) {
      edge = max(a.x, a.y);
      hole = min(max(.18 - p.y, p.x - .49), max(a.x - .49, p.y + .12));
    }
    if (digit == 2. || digit == 3.) hole = min(hole, max(p.x - .49, abs(p.y + .44) - .27));
    if (digit == 5. || digit == 6.) hole = min(hole, max(-.49 - p.x, abs(p.y + .44) - .27));
    if (digit == 2.) hole = min(hole, max(-.49 - p.x, abs(p.y - .44) - .27));
    if (digit == 3. || digit == 5. || digit == 9.) hole = min(hole, max(p.x - .49, abs(p.y - .44) - .27));
    float feather = clamp(aa.x * 10. + aa.y * 5., .01, .35);
    k = 1. - smoothstep(-feather, feather, max(edge - 1., -hole));
    if (sleeve > .5) k = 1. - smoothstep(.007, .012, abs(vPat.z - .145));
    ink = vec3(.98, .96, .91);`,
};
const camo = (x, y) => { const dot = (a, b) => { const h = sin(a * 12.9898 + b * 78.233) * 4375.5453; return h - floor(h); }, a = x / .14, b = y / .14, i = floor(a), j = floor(b), e = q => q * q * (3 - 2 * q), u = e(a - i), w = e(b - j), v = mix(mix(dot(i, j), dot(i + 1, j), u), mix(dot(i, j + 1), dot(i + 1, j + 1), u), w); return v < .32 ? [.30, .30, .32] : v < .52 ? [1, 1, 1] : v < .7 ? [1.9, 1.75, 1.6] : [.95, .68, .52]; };
export const PATTERNS = Object.keys(PATTERN);          // the crowd counts them from 1, so add new ones at the end

// Where every point of a garment lies in its pattern: four numbers for `at` (body, then sleeve), and `on`, above zero on the sleeves.
// The body only says roughly where a panel hangs. Inside the panel the flat cloth counts, so lines follow the weave, not the body.
// Rings are the exception over a few centimetres: there the simulated cloth is pulled unevenly, and they stay level instead.
export function patternPoints(s, position, uv = null, panels = null, index = null, number = 0) { // s: what sourceOf() or study() gives
  const n = position.length / 3, at = new Float32Array(n * 4), on = new Float32Array(n), neck = s.J.Neck.p, k = s.k ?? s.marks.size, cuff = hypot(...sub(s.J['Wrist.L'].p, s.J['UpperArm.L'].p)) / k;
  const wide = new Float32Array(n), ring = new Float32Array(n * 2), sideways = i => position[i * 3] > 0;
  for (let i = 0; i < n; i++) {
    const p = [position[i * 3], position[i * 3 + 1], position[i * 3 + 2]], S = p[0] > 0 ? 'L' : 'R', a = s.J[`UpperArm.${S}`].p, d = unit(sub(s.J[`Wrist.${S}`].p, a)), v = sub(p, a), out = dot(cross([0, 0, 1], d), v) * (S === 'L' ? 1 : -1), long = dot(v, d), side = hypot(...plus(v, d, -long));
    wide[i] = side / k; ring.set([(v[2] - d[2] * long) / k, out / k], i * 2); at.set([Math.atan2(p[0], p[2] - neck[2] + .02) * .155, (neck[1] - p[1]) / k, Math.atan2(v[2] - d[2] * long, out) * .055, long / k], i * 4); on[i] = min(long + .015 * k, (.098 + max(0, long) * .12) * k - side) * 40;
  }
  if (number) {
    // The back straddles the normal pattern seam. Project both sides in
    // rest space, preserving sleeve length across the underarm seam. The
    // sign of the number tells which way the digits face.
    for (let i = 0; i < n; i++) {
      at[i*4] = position[i*3] / k;
      at[i*4+2] = at[i*4+3];
      at[i*4+3] = (position[i*3+2] < neck[2] ? -number : number) / 100;
    }
    return { at, on, cuff };
  }
  if (!uv || !panels || !index) return { at, on, cuff };
  const ratio = []; for (let i = 0; i < index.length; i += 3) { const a = index[i], b = index[i + 1], f = hypot(uv[a * 2] - uv[b * 2], uv[a * 2 + 1] - uv[b * 2 + 1]); if (f > 1e-4) ratio.push(hypot(...[0, 1, 2].map(c => position[a * 3 + c] - position[b * 3 + c])) / f); }
  if (!ratio.length) return { at, on, cuff }; ratio.sort((a, b) => a - b); const metre = ratio[ratio.length >> 1] / k, groups = new Map(); // of cloth in one step of uv
  for (let i = 0; i < n; i++) { const g = groups.get(panels[i]); g ? g.push(i) : groups.set(panels[i], [i]); }
  const beside = new Array(n); for (let i = 0; i < index.length; i++) { const a = index[i], b = index[i % 3 < 2 ? i + 1 : i - 2]; (beside[a] ||= []).push(b); (beside[b] ||= []).push(a); }
  for (const left of [true, false]) { // a sleeve hangs beside the arm in it: angles are counted around the middle of the sleeve
    const arm = [...groups.values()].filter(g => g.length > 7 && g.reduce((a, i) => a + (on[i] > 0), 0) > g.length / 2 && sideways(g[0]) === left).flat(); if (arm.length < 50) continue;
    const m = f => arm.reduce((a, i) => a + f(i), 0) / arm.length, l0 = m(i => at[i * 4 + 3]), s2 = m(i => (at[i * 4 + 3] - l0) ** 2) || 1, line = [0, 1].map(c => { const a = m(i => ring[i * 2 + c]), b = m(i => (at[i * 4 + 3] - l0) * ring[i * 2 + c]) / s2; return l => a + b * (l - l0); });
    for (const i of arm) { const l = at[i * 4 + 3], a = ring[i * 2] - line[0](l), b = ring[i * 2 + 1] - line[1](l); at[i * 4 + 2] = Math.atan2(a, b) * .055; wide[i] = hypot(a, b); }
  }
  for (const g of groups.values()) {
    if (g.length < 8) continue; const share = g.reduce((a, i) => a + (on[i] > 0), 0) / g.length, sleeve = share > .5; if (share > .3 && share < .65 && g.length > 900) continue; // body and sleeve in one piece
    const o = sleeve ? 2 : 0, turn = sleeve ? TAU * .055 : TAU * .155, mean = f => g.reduce((a, i) => a + f(i), 0) / g.length;
    const near = (x, m) => x - Math.round((x - m) / turn) * turn, fits = m => { let a = 0, b = 0, c = 0, d = 0, e = 0; for (const i of g) { const x = uv[i * 2], y = near(at[i * 4 + o], m); a += x; b += y; c += x * y; d += x * x; e += y * y; } const q = g.length; return (c - a * b / q) ** 2 / ((d - a * a / q) * (e - b * b / q) + 1e-12); };
    let mid = 0, best = -1; for (let c = 0; c < 16; c++) { const f = fits(c / 16 * turn); if (f > best) { best = f; mid = c / 16 * turn; } } mid = near(mean(i => near(at[i * 4 + o], mid)), 0); // unrolled where the panel ends, which is where it lies flattest
    const grow = sleeve ? mean(i => wide[i]) / .055 : 1; // unrolled around the middle of the panel
    const lay = (c, real, weigh) => { // one direction of the flat cloth against the body: which way it runs, and where it starts
      const w = g.map(weigh), all = w.reduce((a, x) => a + x, 0) || 1, u0 = g.reduce((a, i, j) => a + uv[i * 2 + c] * w[j], 0) / all, r0 = g.reduce((a, i, j) => a + real(i) * w[j], 0) / all, way = g.reduce((a, i, j) => a + (uv[i * 2 + c] - u0) * (real(i) - r0) * w[j], 0) < 0 ? -1 : 1;
      return g.map(i => r0 + (uv[i * 2 + c] - u0) * way * metre);
    };
    const reach = max(1e-6, ...g.map(i => abs(near(at[i * 4 + o], mid) - mid))), across = lay(0, i => near(at[i * 4 + o], mid) * grow, () => 1), along = lay(1, i => at[i * 4 + o + 1], sleeve ? () => 1 : i => .001 + (abs(near(at[i * 4], mid) - mid) / reach) ** 4 * (at[i * 4 + 1] > .2 ? 1 : .01)); // rings meet at the side seams
    let drift = new Float32Array(n); const real = i => at[i * 4 + o + 1]; g.forEach((i, j) => { drift[i] = along[j] - real(i); });
    for (let pass = 0; pass < 14; pass++) { const next = drift.slice(); for (const i of g) { const a = beside[i]; if (a) { let q = drift[i] * 2; for (const b of a) q += drift[b]; next[i] = q / (a.length + 2); } } drift = next; }
    g.forEach((i, j) => { along[j] = real(i) + drift[i]; });
    if (!sleeve && mean(real) < .10) { const low = max(...along) - .09; if (low > 0) along.forEach((x, j) => { along[j] = x - low; }); } // a hood or a collar is no chest
    g.forEach((i, j) => { at[i * 4 + o] = across[j]; at[i * 4 + o + 1] = along[j]; on[i] = sleeve ? 1 : -1; });
  }
  return { at, on, cuff };
}
const inked = code => `
#define LINE(x, every, w, px) mix(clamp(((w) + (px)) * .5 - abs(fract((x) / (every)) - .5) * (every), 0., min(w, px)) / (px), (w) / (every), smoothstep(.35, .8, (px) / (every)))
#define DOT(c) fract(sin(dot(c, vec2(12.9898, 78.233))) * 4375.5453)
#define STEP(x) pow(max(sqrt(diffuseColor.rgb) + (ground > .20 ? -(x) : (x)), .02), vec3(2.))
{ float sleeve = step(0., vPatOn), down = vPat.y, k = 0., lit = mix(1., vColor.g, .8), ground = dot(uTint, vec3(.12, .42, .04)); vec2 at = sleeve > .5 ? vPat.zw : vPat.xy, aa = clamp(sleeve > .5 ? fwidth(vPat.zw) : fwidth(vPat.xy), vec2(1e-5), vec2(.1)); vec3 ink = vec3(0.); ${code} diffuseColor.rgb = mix(diffuseColor.rgb, ink * lit, clamp(k, 0., 1.)); }\n#include <normal_fragment_begin>`;
// For the crowd, where one material holds everybody: the pattern is a number among the settings of a person.
export const PATTERN_ANY = inked(PATTERNS.map((n, i) => `${i ? 'else ' : ''}if (uPattern < ${i + 1.5} && uPattern > .5) { ${PATTERN[n]} }`).join('\n'));
// The same colours for one point, as they look from far away: lines too thin to see become a tone. c: the colour of the cloth, linear
export function patternTone(name, [x, y, u, v], on, cuff, c, shade = 1) {
  const sleeve = on >= 0, fract = q => q - floor(q), ground = c[0] * .21 + c[1] * .72 + c[2] * .07, step = q => c.map(a => max(sqrt(a) + (ground > .2 ? -q : q), .02) ** 2); let k = 0, ink = c, lit = .2 + .8 * shade;
  if (name === 'stripe') { k = y > .1 ? .32 : 0; ink = [.021, .042, .083]; if (ground <= .1) { ink = step(.3); lit = 1; } } else if (name === 'pin') { k = .08; ink = step(.2); lit = 1; } else if (name === 'check') { k = .2; ink = step(.14); lit = 1; } else if (name === 'herringbone') { k = .5; ink = step(.09); lit = 1; }
  else if (name === 'argyle') { const a = x * 9, b = (y - .22) * 6.2; if (!sleeve && abs(b) < 1) { k = abs(fract(a) - .5) + abs(fract(b) - .5) < .46 ? .85 : 0; ink = b < 0 ? [.04, .086, .125] : [.94, .87, .73]; } }
  else if (name === 'varsity') { ink = [.86, .79, .62]; if (sleeve) k = v > cuff - .035 ? .5 : 1; else { const b = abs(x - .078) + abs(y - .165) * .74; if (b < .032) { k = 1; ink = b < .021 ? [.55, .10, .04] : [.94, .86, .68]; } } }
  else if (name === 'track') { ink = [.90, .84, .74]; k = sleeve ? (abs(u) < .024 ? .5 : 0) : abs(y - .165) < .02 || abs(y - .2) < .005 ? 1 : 0; }
  else if (name === 'camo') { const m = sleeve ? camo(u, v) : camo(x, y); return c.map((q, i) => q * m[i]); }
  return c.map((q, i) => q + (ink[i] * lit - q) * k);
}
function dye(THREE, s, mesh, {pattern:name, number}) {
  const code = PATTERN[name]; if (!code || mesh.userData.pattern === name) return null; const { at, on, cuff } = patternPoints(s, mesh.geometry.attributes.position.array, mesh.geometry.attributes.uv?.array, mesh.geometry.panels, mesh.geometry.index?.array, number);
  mesh.geometry.setAttribute('patternAt', new THREE.BufferAttribute(at, 4)); mesh.geometry.setAttribute('patternOn', new THREE.BufferAttribute(on, 1)); mesh.userData.pattern = name;
  const m = mesh.material, compile = m.onBeforeCompile, key = m.customProgramCacheKey; m.customProgramCacheKey = () => key.call(m) + '-' + name;
  m.onBeforeCompile = (sh, r) => { compile.call(m, sh, r); sh.uniforms.uCuff = { value: cuff }; sh.vertexShader = 'attribute vec4 patternAt; attribute float patternOn; varying vec4 vPat; varying float vPatOn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPat = patternAt; vPatOn = patternOn;');
    sh.fragmentShader = 'varying vec4 vPat; varying float vPatOn; uniform float uCuff;\n' + sh.fragmentShader.replace('#include <normal_fragment_begin>', inked(code)); }; m.needsUpdate = true;
}

// ---- numbers for the graphics card. attributes: { name: [array, size, normalized] }
const packed = (B, lift) => {
  const n = B.rig.length, finish = new Float32Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) finish[i * 4 + k] = B.fin[i * 3 + k]; finish[i * 4 + 3] = lift ? lift(B.rig[i]) : 0; }
  return { index: n > 65535 ? new Uint32Array(B.idx) : new Uint16Array(B.idx), attributes: { position: [new Float32Array(B.v), 3], normal: [shading(B.v, B.idx), 3], color: [new Float32Array(B.col), 3], finish: [finish, 4], uv: [new Float32Array(B.uv), 2], edge: [new Float32Array(B.edge), 1] } };
};
// Fits everything in `list` ([{ name, colour, side }]) to one person: { solid, lens, beard } or null each, with joints and
// weights. A hat presses the hair flat: the positions of the hair layers of `source` are changed in place.
export function fit(source, list) {
  const s = study(source), B = builder(), lens = builder(), F = { p: [], n: [], c: [], i: [], from: [] }, at = Object.fromEntries(s.names.map((n, i) => [n, i])); list = list.filter(x => WORN[x.name]);
  for (const x of list) { B.at().on('follow').ink('#808080', PLASTIC); WORN[x.name](B, s, x.colour || '#30343a', lens, x, F); }
  const whole = l => l.whole ||= l.w[0] + l.w[1] + l.w[2] + l.w[3] > 4 ? 1 : 255;
  const tied = b => {
    if (!b.idx.length) return null; const n = b.rig.length, j = new Uint16Array(n * 4), w = new Uint8Array(n * 4), a = packed(b, r => (r === 'follow' || r === 'trunk' || r === 'lap' || r === 'neck' || r.k < 1 ? .034 : r.l ? .026 : 0));
    for (let i = 0; i < n; i++) {
      const r = b.rig[i], p = [b.v[i * 3], b.v[i * 3 + 1], b.v[i * 3 + 2]], o = i * 4;
      if (typeof r === 'string' && at[r] != null) { j[o] = at[r]; w[o] = 255; continue; }
      if (r === 'neck') { const k = smooth(-.01, .05, p[1] - s.J.Neck.p[1]); j[o] = at.Chest; j[o + 1] = at.Neck; w[o + 1] = Math.round(k * 200); w[o] = 255 - w[o + 1]; continue; }
      const q = r.l ? [r.l, r.i] : s.nearest(p); if (!q) { j[o] = at.Chest; w[o] = 255; continue; }
      const [l, k] = q; let left = 255, top = 0; for (let c = 0; c < 4; c++) { j[o + c] = l.j[k * 4 + c]; w[o + c] = Math.round(l.w[k * 4 + c] * whole(l)); left -= w[o + c]; if (w[o + c] > w[o + top]) top = c; } w[o + top] += left;
      if (r === 'lap' && ![0, 1, 2, 3].some(c => w[o + c] && /Skirt/.test(s.names[j[o + c]]))) { // over trousers: a flat cloth that bends at the hips, not two legs of it
        const hip = s.J['UpperLeg.L'].p, leg = smooth(hip[1] + .06 * s.k, hip[1] - .10 * s.k, p[1]), left = smooth(-.10, .10, p[0] * Math.sign(hip[0])); w[o + 3] = 0;
        for (const [c, name, k] of [[0, 'Hips', 1 - leg], [1, 'UpperLeg.L', leg * left], [2, 'UpperLeg.R', 0]]) { j[o + c] = at[name]; w[o + c] = c < 2 ? Math.round(k * 255) : 255 - w[o] - w[o + 1]; }
      }
      if (r === 'trunk' || r.tie) for (let c = 0; c < 4; c++) if (/Leg|Foot|Toe|Skirt/.test(s.names[j[o + c]])) j[o + c] = at.Hips;
      if (r.tie) { // partly the clothes there (1 - k), partly joints of its own: the four that count most
        const all = {}; for (let c = 0; c < 4; c++) all[j[o + c]] = (all[j[o + c]] || 0) + w[o + c] / 255 * (1 - r.k); for (const b in r.tie) all[at[b]] = (all[at[b]] || 0) + r.tie[b] * r.k;
        const four = Object.entries(all).sort((x, y) => y[1] - x[1]).slice(0, 4), sum = four.reduce((t, x) => t + x[1], 0); let rest = 255; for (let c = 3; c >= 0; c--) { j[o + c] = four[c]?.[0] ?? 0; rest -= w[o + c] = c ? Math.round((four[c]?.[1] || 0) / sum * 255) : rest; }
      }
    }
    a.attributes.skinIndex = [j, 4]; a.attributes.skinWeight = [w, 4, true]; return a;
  };
  let hairs = null; if (F.i.length) { const l = s.layers.skin[0], pick = (a, n) => { const o = new a.constructor(F.from.length * n); F.from.forEach((v, i) => { for (let c = 0; c < n; c++) o[i * n + c] = a[v * n + c]; }); return o; }; hairs = { roots: F.roots, index: new Uint32Array(F.i), attributes: { position: [new Float32Array(F.p), 3], normal: [new Float32Array(F.n), 3], color: [new Float32Array(F.c), 4], skinIndex: [pick(l.j, 4), 4], skinWeight: [pick(l.w, 4), 4, whole(l) === 1], point: [Float32Array.from(F.from, v => l.pt?.[v] ?? 65535), 1] } }; }
  return { solid: tied(B), frame: B.frame, lens: tied(lens), beard: hairs, dark: list.some(x => x.name === 'sunglasses'), hat: list.some(x => HATS[x.name] || /^helmet/.test(x.name)), names: list.map(x => x.name) };
}

// One material for all of it: colour and finish are in the points. The shared crowd (batch.js) draws with the same one.
export function propMaterial(THREE, glass = false) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: glass ? .08 : 1, metalness: glass ? 0 : 1, side: THREE.DoubleSide, ...(glass ? { transparent: true, depthWrite: false, opacity: .16 } : {}) }); m.name = glass ? 'prop-glass' : 'prop'; m.customProgramCacheKey = () => 'people-' + m.name; if (!glass) m.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute vec4 finish; attribute float edge; varying vec3 vFinish; varying vec2 vGrain; varying float vEdge;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFinish = finish.xyz; vGrain = uv; vEdge = edge;').replace('#include <project_vertex>', NEARER('finish.w'));
    sh.fragmentShader = 'varying vec3 vFinish; varying vec2 vGrain; varying float vEdge;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\nif (vEdge < 0.) discard; diffuseColor.rgb *= 1. - .35 * smoothstep(.16, .04, vEdge);${GRAIN}`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vFinish.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFinish.y;').replace('#include <emissivemap_fragment>', 'if (vFinish.z > 5.5) totalEmissiveRadiance += vColor.rgb * .8;');
  };
  m.userData.u = {}; return m;
}
// Only the player changes the shape of this mesh. Keep the shared
// umbrella intact for bystanders and move each rib about its crown.
// Narrowing the cloth should not shorten the ribs or squash the handle.
function spreadCanopy(obj, store, span) {
  if (obj.geometry === store.g) {
    obj.geometry = store.g.clone();
    obj.geometry.computeBoundingSphere();
  }
  const { position, normal } = obj.geometry.attributes, out = position.array, src = store.g.attributes.position.array;
  for (let i = 0; i < store.ribs; i += 3) {
    const x = src[i], dy = .62 - src[i + 1], z = src[i + 2];
    out[i] = x * span; out[i + 2] = z * span;
    out[i + 1] = span === 1 ? src[i + 1] : .62 - sqrt(dy * dy + (x * x + z * z) * (1 - span * span));
  }
  position.needsUpdate = true;
  if (span === 1) { normal.array.set(store.g.attributes.normal.array); normal.needsUpdate = true; }
  else obj.geometry.computeVertexNormals();
}

export function createProps({ THREE }) {
  const mats = {}, solid = () => (mats.solid ||= propMaterial(THREE)), glass = o => (mats['g' + o] ||= Object.assign(propMaterial(THREE, true), { opacity: o })), held = new Map();
  const geometry = B => { const g = new THREE.BufferGeometry(), a = packed(B); for (const [k, [array, n]] of Object.entries(a.attributes)) g.setAttribute(k, new THREE.BufferAttribute(array, n)); g.setIndex(new THREE.BufferAttribute(a.index, 1)); return g; };
  const names_ = list => list.map(x => (typeof x === 'string' ? { name: x } : x));

  // everything a person wears, in one mesh (and one more for clear lenses, one for a beard)
  function wear(person, list) {
    const source = sourceOf(person), hair = source.layers.hair || [], kept = hair.map(l => l.p.slice()), like = source.layers.skin[0].mesh, out = [], f = fit(source, names_(list)), touch = () => hair.forEach(l => { l.mesh.geometry.attributes.position.needsUpdate = true; });
    const add = (a, mat, name) => {
      if (!a) return null; const g = new THREE.BufferGeometry(); for (const [k, [array, n, norm]] of Object.entries(a.attributes)) g.setAttribute(k, new THREE.BufferAttribute(array, n, !!norm)); g.setIndex(new THREE.BufferAttribute(a.index, 1));
      const m = new like.constructor(g, mat); m.name = name; m.castShadow = name !== 'props-glass'; m.receiveShadow = true; m.frustumCulled = false; m.bind(person.skeleton, like.bindMatrix); person.group.add(m); out.push(m); return m;
    };
    if (f.hat) touch(); add(f.solid, solid(), 'props'); const l = add(f.lens, glass(f.dark ? .93 : .13), 'props-glass'); if (l) l.renderOrder = 4; if (f.beard) add(f.beard, whiskers(person), 'beard');
    return { meshes: out, names: f.names, dispose() { for (const m of out) { m.removeFromParent(); m.geometry.dispose(); if (m.name === 'beard') m.material.dispose(); } hair.forEach((h, i) => h.p.set(kept[i])); if (f.hat) touch(); } };
  }
  function whiskers(person) { // the brows already move with the face; hairs of a beard borrow how
    let brow = null; person.group.traverse(o => { if (o.name === 'brows') brow = o.material; }); const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, envMapIntensity: .3, side: THREE.DoubleSide, transparent: true, map: brow?.map || null }); m.customProgramCacheKey = () => 'people-beard'; m.onBeforeCompile = sh => { brow?.onBeforeCompile(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor = vColor;'); }; return m;
  }

  // one thing in a hand. update(dt) places it after the pose was written.
  function hold(person, name, { side = 'R', colour, to, parent = person.group, coarse = false } = {}) {
    const [grip, build, extra = {}] = HELD[name], J = jointsOf(person), M = person.marks ||= measurePerson(person), k = side === 'L' ? 1 : -1, other = side === 'L' ? 'R' : 'L', scale = M.size, legH = J.Hips.p[1], len = extra.reach != null ? Math.round((extra.reach < 0 ? hypot(.42, .74 * legH / .86) : .82 * scale) * 25) / 25 : 0, id = `${name} ${colour || ''} ${side} ${len.toFixed(2)}${coarse ? ' coarse' : ''}`;
    if (!held.has(id)) { const B = builder(coarse), clear = []; build(B, colour, side, clear, len); held.set(id, { g: geometry(B), ribs: B.ribs, clear: clear.map(g => geometry(g)), users: 0 }); } const store = held.get(id); store.users++;
    const obj = new THREE.Mesh(store.g, solid()), swing = { x: 0, z: 0, vx: 0, vz: 0, p: null, v: null }; obj.name = 'prop-' + name; obj.castShadow = obj.receiveShadow = true; for (const g of store.clear) { const m = new THREE.Mesh(g, glass(.2)); m.renderOrder = 4; obj.add(m); } parent?.add(obj);
    let span = 1;
    const palm = s => { const w = J[`Wrist.${s}`], f = unit(sub(J[`Middle2.${s}`].p, w.p)), long = hypot(...sub(J[`Middle2.${s}`].p, w.p)), q = conj(w.q), n0 = cross(f, sub(J[`Index2.${s}`].p, J[`Pinky2.${s}`].p)), n = unit(n0.map(x => x * (s === 'L' ? 1 : -1))), r = unit(cross(n, f)).map(x => x * (s === 'L' ? 1 : -1)); return { f: turn(q, f), n: turn(q, n), r: turn(q, r), long }; }, P = { L: palm('L'), R: palm('R') };
    const world = n => { let p = [0, 0, 0], q = [0, 0, 0, 1]; const chain = []; for (let b = n; b && person.bones[b]; b = J[b].parent) chain.unshift(person.bones[b]); for (const b of chain) { p = plus(p, turn(q, [b.position.x, b.position.y, b.position.z])); q = mulQ(q, [b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w]); } return { p, q }; }, spot = n => { const m = M[n], w = world(m.bone); return plus(w.p, turn(w.q, m.p)); };
    const hand = s => { const w = world(`Wrist.${s}`), h = P[s], d = v => turn(w.q, v), at = (f, n, r = 0) => plus(plus(plus(w.p, d(h.f), h.long * f), d(h.n), n * scale), d(h.r), r * scale); return { ...w, f: d(h.f), n: d(h.n), r: d(h.r), at }; };
    const tip = s => { const a = world(`Index4.${s}`).p, b = world(`Thumb3.${s}`).p; return lerp(a, b, .35); };
    const place = {
      grip() {
        const h = hand(side), p = h.at(.98, .030);
        if (store.ribs && to?.span != null) {
          if (span !== to.span) spreadCanopy(obj, store, span = to.span);
          const { dx, dy, dz } = to.axis;
          return [p, arc([0, 1, 0], [dx, dy, dz]), to.unit / mix(1, scale, .5)];
        }
        return [p, facing(name === 'fishing-rod' ? plus(h.r.map(x => x * .5), [0, .35, .75]) : h.r, h.f)];
      },
      cup() { const h = hand(side); return [h.at(.90, .050), facing(lerp(h.r, [0, 1, 0], .35), h.f)]; },
      phone() { const h = hand(side), up = unit(plus(h.f, h.r, .42)); return [plus(h.at(1.12, .030), up, .020), facing(up, h.n)]; },
      tip() { const h = hand(side), m = spot('mouth'), t = tip(side), away = name === 'cigarette' ? unit(plus(h.n.map(x => -x), h.f, .25)) : unit(plus(sub(m, t), h.r, name === 'skewer' ? .002 : .02)); return [t, facing(name === 'cigarette' ? unit(plus(sub(t, m), [0, -.004, 0])) : away, h.r)]; },
      hang(dt) { const h = hand(side), p = h.at(.92, .034); let v = [0, 0, 0]; if (dt > 0 && swing.p) { v = sub(p, swing.p).map(x => x / dt); const a = swing.v ? sub(v, swing.v).map(x => clamp(x / dt, -12, 12)) : [0, 0, 0], step = min(dt, .05), L = .28; swing.vx += (-9.8 / L * swing.x - a[2] / L - 2.6 * swing.vx) * step; swing.vz += (-9.8 / L * swing.z + a[0] / L - 2.6 * swing.vz) * step; swing.x = clamp(swing.x + swing.vx * step, -.5, .5); const z = swing.z + swing.vz * step; swing.z = clamp(z, k > 0 ? -.5 : -.04, k > 0 ? .04 : .5); if (z !== swing.z) swing.vz = 0; // out as it likes, towards the body only until it lies against it
        swing.v = v; } swing.p = p; const out = name === 'umbrella-closed' ? 0 : k * .10; return [p, mulQ([0, sin(PI / 4), 0, cos(PI / 4)].map((x, i) => (i === 1 ? x : x)), mulQ([sin(swing.z / 2), 0, 0, cos(swing.z / 2)], [0, 0, sin((swing.x + out * 0) / 2), cos(swing.x / 2)]))]; },
      // A bag on the shoulder is a weight on its straps: it lags behind each step of the shoulder it hangs from and the upper arm beside
      // it takes it along a part of its own swing, forwards and back. It was fixed to the shoulder and stood still while the arm swung
      // through it. Length to the middle of the load, rubbing on the coat and the share of the arm's swing: estimates (추정), no source.
      shoulder(dt) { const p = spot(`shoulder.${side}`), hip = spot(`side.${side}`), at = [p[0] + k * .012, p[1] + .004, p[2]], e = sub(world(`LowerArm.${side}`).p, world(`UpperArm.${side}`).p), arm = e[2] / (hypot(...e) || 1);
        if (dt > 0 && swing.v == null) swing.z = arm; if (dt > 0 && swing.p) { const step = min(dt, .05), v = (at[2] - swing.p[2]) / dt, a = swing.v != null ? clamp((v - swing.v) / dt, -12, 12) : 0; swing.z += (arm - swing.z) * min(1, step / SLOW); swing.vx += (-9.8 / STRAP * swing.x - a / STRAP - RUB * swing.vx + TAKEN * (WITH_ARM * (arm - swing.z) - swing.x)) * step; swing.x = clamp(swing.x + swing.vx * step, -FORE, FORE); swing.v = v; } swing.p = at;
        return [at, mulQ([sin(-swing.x / 2), 0, 0, cos(swing.x / 2)], mulQ(arc([0, -1, 0], unit([max(0, abs(hip[0]) - abs(p[0]) + .05) * k * 1.4, -.45, 0])), [0, sin(PI / 4), 0, cos(PI / 4)]))]; },
      both() { const a = hand('L'), b = hand('R'), p = lerp(a.at(1.0, .030), b.at(1.0, .030), .5), x = unit(sub(a.at(1, 0), b.at(1, 0))), n = unit(lerp(a.n, b.n, .5)), y = unit(plus(n, x, -dot(n, x))); return [p, basis(x, y, cross(x, y))]; },
      hug() { const a = hand('L'), b = hand('R'), p = lerp(a.at(.7, 0), b.at(.7, 0), .5), c = spot('belly'); return [[0, p[1] + .075, max(c[2] + .080, p[2] - .100)], [0, 0, 0, 1]]; }, crown() { const p = spot('crown'); const w = world('Head'); return [p, mulQ(w.q, conj(J.Head.q))]; },
      // a bag on wheels leans until it touches the floor; a cane is as long as its owner needs it
      ground() { const p = hand(side).at(.98, .030), drop = p[1], away = extra.reach < 0 ? sqrt(max(.0001, len * len - min(len, drop) ** 2)) : -extra.reach * scale; return [p, facing(unit([0, min(len, drop), away]), [0, 0, 1]), extra.reach < 0 ? 1 : [1, clamp(hypot(drop, away) / len, .7, 1.25), 1]]; },
      push() { const a = hand('L').at(.98, .03), b = hand('R').at(.98, .03), p = lerp(a, b, .5); return [[p[0], 0, p[2] + .02], [0, 0, 0, 1], p[1] / .98]; },
      pole() { const a = hand(side).at(.98, .030), b = hand(other).at(.98, .030); return [a, facing(unit(sub(b, a)), [0, 0, 1])]; },
      chest() { const w = world('Chest'), q = mulQ(w.q, conj(J.Chest.q)), c = spot('belly'), fret = hand(other).at(.98, .02), o = plus(plus(c, turn(q, [0, 0, 1]), .062), turn(q, [k * .02, .02, 0])); return [o, facing(unit(sub(plus(fret, turn(q, [0, 0, 1]), -.025), o)), turn(q, [0, .10, 1]))]; },
      line() { const a = hand(side).at(.98, .03), b = to || [a[0] + k * .1, .32, a[2] + 1.1], d = sub(b, a); return [a, facing(unit(d).map(x => -x), [0, -1, 0]), [1, hypot(...d), clamp(.42 - hypot(...d) * .3, .05, .22)]]; }          // the less it is stretched the more it hangs,
    }[grip];
    const update = (dt = 0) => { const [p, q, z = 1] = place(dt); obj.position.set(p[0], p[1], p[2]); obj.quaternion.set(q[0], q[1], q[2], q[3]); Array.isArray(z) ? obj.scale.set(...z) : obj.scale.setScalar(z * (/^(ground|push|line)$/.test(grip) ? 1 : mix(1, scale, .5))); }; update(0);
    return { name, side, object: obj, update, aim(p) { to = p; }, dispose() { obj.removeFromParent(); if (obj.geometry !== store.g) obj.geometry.dispose(); if (!--store.users) { store.g.dispose(); store.clear.forEach(g => g.dispose()); held.delete(id); } } };
  }

  // look.wear[i].pattern onto the garments of a person
  function patterns(person, wear = []) { let s = null; const left = new Map(wear.filter(w => w.pattern).map(w => [w.name, w])); if (left.size) person.group.traverse(o => { const p = /^cloth-/.test(o.name) && left.get(o.name.slice(6)); if (p) dye(THREE, s ||= study(sourceOf(person)), o, p); }); }

  // What one person wears and holds: wear(look.props), hold(what the gestures need). Only changes are rebuilt.
  function attach(person) {
    let worn = null, key = '[]'; const hands = new Map();
    return {
      wear(list) { const k = JSON.stringify(list); if (k === key) return; key = k; worn?.dispose(); worn = list?.length ? wear(person, list) : null; },
      hold(list = []) { const want = new Map(names_(list).filter(x => HELD[x.name]).map(x => [`${x.name}.${x.side || 'R'}.${x.colour || ''}`, x])); for (const [k, h] of hands) if (!want.has(k)) { h.dispose(); hands.delete(k); } for (const [k, x] of want) {
        if (!hands.has(k)) hands.set(k, hold(person, x.name, x));
        else if (x.name === 'umbrella') hands.get(k).aim(x.to);
      } },
      update(dt) { for (const h of hands.values()) h.update(dt); }, held: hands, get worn() { return worn; }, dispose() { worn?.dispose(); worn = null; key = '[]'; for (const h of hands.values()) h.dispose(); hands.clear(); },
    };
  }
  return { attach, wear, hold, patterns };
}
