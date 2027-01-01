// Sculpts the dogs people walk: rounded bones melted together, meshed, thinned and tied to 20 joints, one shape per breed.
// public/people/dogs.js draws them with fur. Our own shapes and proportions (withers height, length of the back and of the
// legs) after the usual size of each breed. Run: node scripts/people/dogs.mjs
import { writeFileSync } from 'node:fs';
import { MeshoptSimplifier } from 'meshoptimizer';
await MeshoptSimplifier.ready;

const { hypot, min, max, abs, sqrt, exp, sin, cos, PI, round } = Math, mix = (a, b, k) => a + (b - a) * k, clamp = (x, a, b) => min(b, max(a, x)), step = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const BONES = ['hips', 'chest', 'neck', 'head', 'tail1', 'tail2', ...['FL', 'FR', 'HL', 'HR'].flatMap(l => ['u', 'l', 'p'].map(b => b + l)), 'earL', 'earR'];
const B = Object.fromEntries(BONES.map((n, i) => [n, i]));

// H: withers, L: shoulder to hip, chest and belly: half widths, leg: half thickness, head: half width of the skull, muzzle: [length, base, tip]
// fur: metres of coat on [body, legs, face, tail and ears]; dark: how the second colour is laid out
export const BREEDS = {
  maltese: { H: .235, L: .200, chest: .068, belly: .062, leg: .021, neck: .046, head: .044, muzzle: [.036, .024, .017], ears: 'hang', ear: .052, tail: 'over', fur: [.030, .026, .017, .040], pale: 'none' },
  poodle: { H: .285, L: .205, chest: .064, belly: .054, leg: .026, neck: .042, head: .046, muzzle: [.060, .021, .014], ears: 'hang', ear: .062, tail: 'up', fur: [.020, .020, .015, .022], pale: 'none' },
  pomeranian: { H: .225, L: .165, chest: .080, belly: .070, leg: .018, neck: .068, head: .043, muzzle: [.030, .020, .012], ears: 'prick', ear: .026, tail: 'over', fur: [.040, .016, .009, .055], pale: 'under' },
  jindo: { H: .500, L: .400, chest: .098, belly: .078, leg: .027, neck: .068, head: .066, muzzle: [.092, .036, .024], ears: 'prick', ear: .076, tail: 'sickle', fur: [.017, .007, .005, .032], pale: 'under' },
  corgi: { H: .290, L: .360, chest: .092, belly: .080, leg: .027, neck: .062, head: .058, muzzle: [.070, .030, .019], ears: 'prick', ear: .068, tail: 'stub', fur: [.018, .008, .005, .018], pale: 'blaze' },
};

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function cone(p, a, b, r1, r2) { // rounded cone between two balls
  const ba = sub(b, a), l2 = dot(ba, ba), rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2, pa = sub(p, a), y = dot(pa, ba), z = y - l2, q = [pa[0] * l2 - ba[0] * y, pa[1] * l2 - ba[1] * y, pa[2] * l2 - ba[2] * y], x2 = dot(q, q), y2 = y * y * l2, z2 = z * z * l2, k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2; if (Math.sign(y) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1; return (sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}
// a squashed ball: centre, half sizes, three axes
const ball = (p, c, r, ax) => { let q = sub(p, c); if (ax) q = [dot(q, ax[0]), dot(q, ax[1]), dot(q, ax[2])]; const k0 = hypot(q[0] / r[0], q[1] / r[1], q[2] / r[2]), k1 = hypot(q[0] / r[0] ** 2, q[1] / r[1] ** 2, q[2] / r[2] ** 2); return k1 ? k0 * (k0 - 1) / k1 : -min(...r); };
const unit = v => { const l = hypot(...v); return v.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export function sculpt(d) {
  const { H, L, chest: c, belly: b, leg: g, neck: n, head: h, muzzle: [ml, m1, m2] } = d, zf = L / 2, zh = -L / 2, back = H - c * .15, J = {}, parts = [], put = (bone, f, melt = 1) => parts.push({ bone: B[bone], f, melt });
  const seg = (bone, a, e, r1, r2, melt) => put(bone, p => cone(p, a, e, r1, r2), melt);
  // trunk: deep chest, tucked belly, rump
  const cy = back - c * .95, by = back - b * .95; J.chest = [0, cy, zf * .55]; J.hips = [0, by, zh * .75];
  put('chest', p => ball(p, [0, cy, zf * .62], [c * .92, c * 1.18, c * 1.35])); seg('chest', [0, cy + c * .16, zf * .3], [0, by + b * .15, zh * .25], c * .92, b * .95); seg('hips', [0, by + b * .15, zh * .2], [0, by + b * .1, zh * .95], b * .95, b * .98);
  // neck and head
  const up = d.ears === 'prick' && H > .4 ? .9 : 1.05, N0 = [0, cy + c * .45, zf * .85], hd = [0, back + H * .22 * up + h * .7, zf + H * .20 + h * .5]; J.neck = N0; J.head = [0, hd[1] - h * .35, hd[2] - h * .55];
  seg('neck', N0, [0, hd[1] - h * .30, hd[2] - h * .45], n * 1.15, n * .82);
  put('head', p => ball(p, hd, [h, h * .92, h * 1.06])); for (const s of [1, -1]) put('head', p => ball(p, [s * h * .48, hd[1] - h * .38, hd[2] + h * .30], [h * .50, h * .50, h * .62]));          // cheeks
  const mz = hd[2] + h * .62, my = hd[1] - h * .36, tip = [0, my - m2 * .25, mz + ml]; seg('head', [0, my, mz], tip, m1, m2); seg('head', [0, my - m1 * .55, mz - .004], [0, tip[1] - m2 * .75, tip[2] - m2 * .75], m1 * .72, m2 * .62);
  const nose = [0, tip[1] + m2 * .52, tip[2] + m2 * .72];
  // ears
  for (const s of [1, -1]) {
    const E = s > 0 ? 'earL' : 'earR', e = d.ear;
    if (d.ears === 'hang') { const a = [s * h * .80, hd[1] + h * .42, hd[2] - h * .12], z = [s * h * 1.16, a[1] - e, a[2] + h * .10], ay = unit(sub(z, a)), ax = unit(cross(ay, [0, 0, 1])), mid = a.map((v, i) => (v + z[i]) / 2); J[E] = a; put(E, p => ball(p, mid, [h * .17, e * .62, h * .46], [ax, ay, cross(ax, ay)]), .6); }
    else { const a = [s * h * .58, hd[1] + h * .52, hd[2] - h * .12], ay = unit([s * .26, 1, .06]), ax = unit(cross(ay, [-s * .45, 0, 1])), az = cross(ax, ay); J[E] = a; const at = p => { const q = sub(p, a); return [dot(q, ax), dot(q, ay), dot(q, az)]; };          // a cupped leaf
      put(E, p => { const q = at(p), t = clamp(q[1] / e, -.2, 1), w = e * .46 * (1 - max(0, t) ** 1.5) + .003, x = q[0], cup = q[2] + .30 * w - (x * x) / (w * 1.5 + 1e-4) * .55, dx = max(0, abs(x) - w), dy = max(0, q[1] - e, -q[1] - e * .2); return hypot(dx, dy, max(0, abs(cup) - .0025)) - .0035; }, .35); }
  }
  // tail
  const T0 = [0, back - b * .42, zh - b * .75], k = H; J.tail1 = T0; let T1, T2;
  if (d.tail === 'over') { T1 = [0, back + k * .13, zh - b * .75]; T2 = [k * .02, back + k * .20, zh + k * .20]; } else if (d.tail === 'up') { T1 = [0, back + k * .12, zh - b * 1.1]; T2 = [0, back + k * .30, zh - b * 1.0]; } else if (d.tail === 'sickle') { T1 = [0, back + k * .12, zh - b * 1.5]; T2 = [0, back + k * .28, zh - b * .2]; } else { T1 = [0, back - b * .30, zh - b * 1.0]; T2 = [0, back - b * .25, zh - b * 1.25]; }
  J.tail2 = T1; const tr = d.tail === 'stub' ? b * .30 : k * .030 + .004; seg('tail1', T0, T1, tr * 1.25, tr, .7); seg('tail2', T1, T2, tr, tr * (d.tail === 'up' ? 1.9 : .75), .7);
  // legs. low: how much of the withers height the legs really have (a corgi stands low)
  const elbow = cy - c * (H < .32 && L > .3 ? .80 : .62), wf = c * .74, wh = b * .74, ph = min(.17 * H, elbow * .36);
  for (const s of [1, -1]) {
    const F = s > 0 ? 'FL' : 'FR', R = s > 0 ? 'HL' : 'HR', x = s * wf, y = s * wh;
    const S = [x * .92, cy + c * .15, zf + H * .03], E = [x, elbow, zf - H * .07], W = [x, ph, zf - H * .035], P = [x, g * .55, zf + g * .35]; J['u' + F] = S; J['l' + F] = E; J['p' + F] = W;
    seg('u' + F, S, E, g * 2.1, g * 1.35); seg('l' + F, E, W, g * 1.12, g * .80, .6); seg('p' + F, W, [x, g * .8, zf - H * .01], g * .80, g * .78, .6); put('p' + F, p => ball(p, P, [g * .98, g * .62, g * 1.45]), .5);
    const top = by + b * .10, Q = [y * .92, top, zh * .92], K = [y * 1.05, mix(ph, top, .52), zh + H * .10], O = [y, max(ph * 1.45, H * .20 * (elbow / (.5 * H))), zh - H * .13], D = [y, g * .55, zh - H * .085 + g * .35]; J['u' + R] = Q; J['l' + R] = K; J['p' + R] = O;
    seg('u' + R, Q, K, g * 2.7, g * 1.65); seg('l' + R, K, O, g * 1.4, g * .78, .8); seg('p' + R, O, [y, g * .8, zh - H * .11], g * .78, g * .76, .6); put('p' + R, p => ball(p, D, [g * .96, g * .62, g * 1.42]), .5);
  }
  const melt = H * .055 + .004, near = parts.map(() => 0);
  const field = p => { let r = 1e9; for (let i = 0; i < parts.length; i++) { const v = near[i] = parts[i].f(p), k = melt * parts[i].melt; if (r > 1e8) { r = v; continue; } const q = max(0, k - abs(r - v)) / k; r = min(r, v) - q * q * k * .25; } return r; };
  return { J, parts, field, near, hd, nose, tip, d, mz, my };
}

// ---- surface nets
function mesh(f, lo, hi, s) {
  const n = lo.map((a, i) => Math.ceil((hi[i] - a) / s) + 1), [X, Y, Z] = n, v = new Float32Array(X * Y * Z), id = (x, y, z) => x + X * (y + Y * z);
  for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) v[id(x, y, z)] = f([lo[0] + x * s, lo[1] + y * s, lo[2] + z * s]);
  const at = new Int32Array(v.length).fill(-1), pos = [], idx = [];
  for (let z = 0; z < Z - 1; z++) for (let y = 0; y < Y - 1; y++) for (let x = 0; x < X - 1; x++) {
    let sx = 0, sy = 0, sz = 0, c = 0; const edge = (a, b, A, C) => { if (a < 0 === b < 0) return; const t = a / (a - b); sx += mix(A[0], C[0], t); sy += mix(A[1], C[1], t); sz += mix(A[2], C[2], t); c++; }, g = (i, j, k) => v[id(x + i, y + j, z + k)];
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { edge(g(0, a, b), g(1, a, b), [0, a, b], [1, a, b]); edge(g(a, 0, b), g(a, 1, b), [a, 0, b], [a, 1, b]); edge(g(a, b, 0), g(a, b, 1), [a, b, 0], [a, b, 1]); }
    if (!c) continue; at[id(x, y, z)] = pos.length / 3; pos.push(lo[0] + (x + sx / c) * s, lo[1] + (y + sy / c) * s, lo[2] + (z + sz / c) * s);
  }
  for (let z = 1; z < Z - 1; z++) for (let y = 1; y < Y - 1; y++) for (let x = 1; x < X - 1; x++) {
    const a = v[id(x, y, z)] < 0, q = (p, r, t, u, flip) => { const o = [p, r, t, u].map(i => at[i]); idx.push(...(flip ? [o[0], o[1], o[2], o[0], o[2], o[3]] : [o[0], o[2], o[1], o[0], o[3], o[2]])); };
    if (a !== v[id(x + 1, y, z)] < 0) q(id(x, y - 1, z - 1), id(x, y, z - 1), id(x, y, z), id(x, y - 1, z), a); if (a !== v[id(x, y + 1, z)] < 0) q(id(x - 1, y, z - 1), id(x, y, z - 1), id(x, y, z), id(x - 1, y, z), !a); if (a !== v[id(x, y, z + 1)] < 0) q(id(x - 1, y - 1, z), id(x, y - 1, z), id(x, y, z), id(x - 1, y, z), a);
  }
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx) };
}

const TRIS = 3600;
export function build(name) {
  const d = BREEDS[name], S = sculpt(d), { J, parts, field, near, hd, nose } = S, H = d.H, s = H * .0165 + .0012, lo = [-d.chest * 2.2 - d.ear, -s * 2, -d.L / 2 - H * .8], hi = [d.chest * 2.2 + d.ear, H * 1.75, d.L / 2 + H * .95], m = mesh(field, lo, hi, s);
  const grad = p => { const e = s * .4; return unit([0, 1, 2].map(i => { const a = [...p], b = [...p]; a[i] += e; b[i] -= e; return field(a) - field(b); })); };
  const [thin] = MeshoptSimplifier.simplify(m.idx, m.pos, 3, TRIS * 3, 1, ['LockBorder']), seen = new Map(), out = { pos: [], nrm: [], bone: [], w: [], fur: [], tone: [], kind: [], idx: [] };
  const push = (p, n, bones, w, fur, tone, kind) => { out.pos.push(...p); out.nrm.push(...n); out.bone.push(...bones); out.w.push(w); out.fur.push(fur); out.tone.push(tone); out.kind.push(kind); return out.kind.length - 1; };
  const [fb, fl, ff, ft] = d.fur, soft = H * .035;
  for (const i of thin) {
    let k = seen.get(i); if (k == null) {
      const p = [m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]], n = grad(p); field(p); const low = min(...near), sum = new Float32Array(BONES.length); parts.forEach((q, j) => { sum[q.bone] += exp(-(near[j] - low) / soft); });
      const order = [...sum.keys()].sort((a, b) => sum[b] - sum[a]), a = order[0], b = order[1], w = sum[a] / (sum[a] + sum[b]), len = x => (x === B.head ? ff : x === B.earL || x === B.earR ? ft * .55 : x === B.tail1 || x === B.tail2 ? ft : x >= 6 && x < 18 ? ((x - 6) % 3 === 2 ? fl * .45 : (x - 6) % 3 ? fl : mix(fl, fb, .6)) : x === B.neck ? fb * 1.1 : fb);
      let fur = len(a) * w + len(b) * (1 - w); const face = step(hd[2] + d.head * .15, S.mz + d.muzzle[0] * .8, p[2]) * (a === B.head ? 1 : 0); fur *= 1 - face * (d.H < .24 && d.pale === 'none' ? .45 : .7); fur *= step(0, .028, p[1]) * .85 + .15;          // short round the mouth and between the toes
      // the second, paler colour: belly, chest, inside of the legs, cheeks
      let tone = 0; const under = step(.25, -.55, n[1]), front = step(.2, .9, n[2]), feet = step(.42 * H, .12 * H, p[1]);
      if (d.pale === 'under') tone = a === B.head ? step(-.1, -.7, (p[1] - hd[1]) / d.head) * step(hd[2] - d.head * .3, hd[2] + d.head * .8, p[2]) : clamp(under * .9 + front * .55 * (a < 3 ? 1 : 0) + feet * .5 + (a === B.tail2 ? .4 : 0), 0, 1);
      if (d.pale === 'blaze') tone = a === B.head ? max(step(d.head * .34, d.head * .10, abs(p[0])) * step(hd[2] - d.head * .4, hd[2] + d.head * .6, p[2]), step(-.2, -.6, (p[1] - hd[1]) / d.head) * step(hd[2], hd[2] + d.head * .7, p[2])) : a === B.earL || a === B.earR ? 0 : clamp(under + front * 1.2 * (a < 3 ? 1 : 0) + step(.62 * H, .40 * H, p[1]) + (a === B.neck ? .55 : 0), 0, 1);
      if ((a === B.earL || a === B.earR) && d.ears === 'prick' && n[2] > .35) { tone = max(tone, .55); fur *= .45; }
      k = push(p, n, [a, b], w, fur, tone, 0); seen.set(i, k);
    } out.idx.push(k);
  }
  { const a = J.neck, b = J.head, u = unit(sub(b, a)), c = a.map((v, i) => mix(v, b[i], .52)); out.kind.forEach((_, i) => { if (out.bone[i * 2] > 3) return; const t = abs(dot(sub(out.pos.slice(i * 3, i * 3 + 3), c), u)); out.fur[i] *= mix(.30, 1, step(H * .02, H * .075, t)); }); }          // the collar presses the coat down
  // eyes, nose, collar, a little tongue: smooth things without fur
  const orb = (c, r, bone, kind, rows = 7, cols = 10) => { const at = out.kind.length; for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { const a = PI * i / rows, b = 2 * PI * j / cols, n = [sin(a) * cos(b), cos(a), sin(a) * sin(b)]; push(n.map((x, q) => c[q] + x * r[q]), unit(n.map((x, q) => x / r[q])), [bone, bone], 1, 0, 0, kind); } for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const p = at + i * (cols + 1) + j, q = p + cols + 1; out.idx.push(p, p + 1, q, p + 1, q + 1, q); } };
  const r = d.head * (H > .4 ? .155 : .20); for (const x of [1, -1]) { let p = [x * d.head * .44, hd[1] + d.head * .06, hd[2] + d.head * 2]; const dir = [-x * .16, 0, -1]; for (let i = 0; i < 60; i++) { const v = field(p); if (v < .0003) break; p = p.map((q, k) => q + dir[k] * v * .8); } orb([p[0], p[1], p[2] - r * .25 + d.fur[2] * .25], [r, r, r], B.head, 2); }
  const q = d.muzzle[2]; orb([0, nose[1], nose[2]], [q * .62, q * .46, q * .46], B.head, 1);
  { const at = out.kind.length, a = J.neck, b = J.head, u = unit(sub(b, a)), c = a.map((v, i) => mix(v, b[i], .52)), x = [1, 0, 0], y = cross(u, x), N = 22; for (let i = 0; i <= N; i++) for (const z of [-1, 1]) { const t = 2 * PI * i / N, n = [0, 1, 2].map(k => x[k] * cos(t) + y[k] * sin(t)); let R = .01; while (field(c.map((v, k) => v + n[k] * R)) < 0 && R < .3) R += .002; push(c.map((v, k) => v + n[k] * (R + .004 + d.fur[0] * .34) + u[k] * z * (H * .016 + .003)), n, [B.neck, B.neck], 1, 0, 0, 3); } for (let i = 0; i < N; i++) { const p = at + i * 2; out.idx.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); } let R = .01; while (field(c.map((v, k) => v + y[k] * R)) < 0 && R < .3) R += .002; J.collar = c.map((v, k) => v + y[k] * (R + .006 + d.fur[0] * .34)); }          // the ring for the leash, at the back of the neck
  J.nose = nose; return { name, d, J, ...out };
}

// ---- one file: a JSON head and the numbers behind it
export function write(file) {
  const head = { bones: BONES, breeds: {} }, blobs = []; let at = 0; const add = a => { const pad = (4 - at % 4) % 4; if (pad) { blobs.push(Buffer.alloc(pad)); at += pad; } const o = at, b = Buffer.from(a.buffer, a.byteOffset, a.byteLength); blobs.push(b); at += b.length; return o; };
  for (const name in BREEDS) {
    const m = build(name), n = m.kind.length, size = max(...m.pos.map(abs)), p = new Int16Array(n * 4), q = new Int8Array(n * 4), t = new Uint8Array(n * 4), u = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { p[i * 4 + k] = round(m.pos[i * 3 + k] / size * 32767); q[i * 4 + k] = round(m.nrm[i * 3 + k] * 127); } t.set([m.bone[i * 2], m.bone[i * 2 + 1], round(m.w[i] * 255), m.kind[i]], i * 4); u.set([round(clamp(m.fur[i] / .08, 0, 1) * 255), round(m.tone[i] * 255), 0, 0], i * 4); }
    head.breeds[name] = { n, ni: m.idx.length, size, H: m.d.H, L: m.d.L, J: Object.fromEntries(Object.entries(m.J).map(([k, v]) => [k, v.map(x => +x.toFixed(4))])), at: [add(p), add(q), add(t), add(u), add(new Uint16Array(m.idx))] }; console.log(name, n, m.idx.length / 3);
  }
  let json = JSON.stringify(head); json += ' '.repeat((4 - (json.length + 8) % 4) % 4); const top = Buffer.alloc(8); top.write('KDOG'); top.writeUInt32LE(json.length, 4); writeFileSync(file, Buffer.concat([top, Buffer.from(json), ...blobs])); console.log(at);
}
if (process.argv[1]?.endsWith('dogs.mjs')) write(new URL('../../public/avatar-assets/dogs.bin', import.meta.url));
