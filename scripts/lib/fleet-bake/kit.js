// 트럭, 버스, 작업차용 입체 도구 (trucks.js, buses.js, work.js가 쓴다). 미터 단위, 바닥 y=0, 앞 +Z.
// models.js의 box/beam과 다른 점: 모서리를 깎은 상자, 관, 회전체, 구멍 있는 판 압출, 곡면에 붙는 유리와 고무 테두리,
// 물체(solid)마다 넓이 가중 법선. 색은 최종 sRGB 바이트로 적고, 팩의 2.2 감마와 같은 식으로 선형으로 바꾼다.
import * as THREE from 'three';
import { visible } from './reduce.js';
import { reduce, stitch } from '../craft/mesh-reduce.mjs';
const { sin, cos, PI, sqrt, abs, min, max, hypot, ceil, round } = Math;
export { PI };
export const lin = b => (b / 255) ** 2.2;
// 차체 색(인스턴스 색)을 곱하지 않는 무채색: R과 B가 같고 G가 한 단계 낮은 색. traffic-meta.json veh 셰이더가 이 표시를 읽는다.
export const raw = v => v * 65536 + (v - 1) * 256 + v;
export const C = {
  paint: 0xf0f0f0, black: raw(24), rubber: raw(30), frame: raw(38), dark: raw(52), grey: raw(92), steel: raw(150), alu: raw(188), chrome: raw(214),
  glass: raw(26), lamp: 0xe4f4ff, red: 0xdd323c, amber: 0xe08a1e, void: raw(14),
};
export const mix = (a, b, t) => { let o = 0; for (const s of [16, 8, 0]) o |= round((a >> s & 255) * (1 - t) + (b >> s & 255) * t) << s; return o; };
export const shade = (c, k) => { let o = 0; for (const s of [16, 8, 0]) o |= min(255, round((c >> s & 255) * k)) << s; return o; };
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

// 겉모습이 달라 보이지 않는 만큼만 성기게(m). 앞의 것은 가까운 모델, 뒤의 것은 멀리서 쓰는 같은 모양
const NEAR = { eps: .003, line: .004, bend: .3 }, MID = { eps: .005, line: .004, bend: .6 }, FAR = { eps: .02, line: .05, bend: 1.2 };
const thin = (m, far, mid) => m.p.length ? reduce(stitch(m), far ? { ...FAR, eps: far, line: min(FAR.line, far * 2.5) } : mid ? MID : NEAR) : m;
// 먼 바퀴: 같은 크기와 색의 열두 모 원통(타이어 겉면, 옆면, 휠)
function drum(m) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], o = { p: [], n: [], c: [] }; m.p.forEach((v, i) => { lo[i % 3] = min(lo[i % 3], v); hi[i % 3] = max(hi[i % 3], v); });
  const y = (lo[1] + hi[1]) / 2, z = (lo[2] + hi[2]) / 2, r = (hi[2] - lo[2]) / 2, S = lo[0] + hi[0] > 0 ? 1 : -1, x = S > 0 ? hi[0] - .03 : lo[0] + .03, x0 = S > 0 ? lo[0] : hi[0], T = [lin(38), lin(37), lin(38)], N = 12; let W = T, best = -1e9; // 휠 색은 가운데 축 끝의 색
  for (let i = 0; i < m.p.length; i += 3) if (hypot(m.p[i + 1] - y, m.p[i + 2] - z) < .02 && S * m.p[i] > best) { best = S * m.p[i]; W = m.c.slice(i, i + 3); }
  const at = (X, q, i) => [X, y + q * Math.sin(i * PI / 6), z + q * Math.cos(i * PI / 6)], tri = (c, n, ...v) => { const f = S > 0 ? [0, 1, 2] : [0, 2, 1]; for (const k of f) { o.p.push(...v[k]); o.n.push(...n[k]); o.c.push(...c); } };
  for (let i = 0; i < N; i++) {
    const a = at(0, 1, i), b = at(0, 1, i + 1), na = [0, a[1] - y, a[2] - z], nb = [0, b[1] - y, b[2] - z], s = [S, 0, 0];
    tri(T, [na, nb, nb], at(x0, r, i), at(x, r, i + 1), at(x0, r, i + 1)); tri(T, [na, na, nb], at(x0, r, i), at(x, r, i), at(x, r, i + 1));
    tri(T, [s, s, s], at(x, r, i), at(x, r * .6, i), at(x, r * .6, i + 1)); tri(T, [s, s, s], at(x, r, i), at(x, r * .6, i + 1), at(x, r, i + 1)); tri(W, [s, s, s], at(x, r * .6, i), [x, y, z], at(x, r * .6, i + 1));
  }
  return o;
}
// 일반 바퀴: 가까운 바퀴에서 타이어, 림, 접시, 허브의 자리와 색을 읽어 매끈한 회전면과 어두운 손구멍 여덟 개로 다시 그린다(약 220개)
function plainWheel(m, N = 16) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], o = { p: [], n: [], c: [] }; m.p.forEach((v, i) => { lo[i % 3] = min(lo[i % 3], v); hi[i % 3] = max(hi[i % 3], v); });
  const y = (lo[1] + hi[1]) / 2, z = (lo[2] + hi[2]) / 2, r = (hi[2] - lo[2]) / 2, S = lo[0] + hi[0] > 0 ? 1 : -1, V = [];
  for (let i = 0; i < m.p.length; i += 3) V.push([S * m.p[i], hypot(m.p[i + 1] - y, m.p[i + 2] - z) / r, m.c.slice(i, i + 3)]);
  // 반지름 q(타이어 반지름의 비) 둘레에서 가장 바깥에 있는 점
  const at = q => V.reduce((a, v) => abs(v[1] - q) < .012 && (!a || v[0] > a[0] + 1e-5) ? v : a, null), k = at(.516) && !at(.5676) ? 1 : 1.1, T = [lin(34), lin(33), lin(34)];
  const inner = min(...V.map(v => v[0])), tread = max(...V.filter(v => v[1] > .99).map(v => v[0])), wall = at(.80), rim = at(.582 * k), dish = at(.516 * k), face = at(.276 * k), hub = V.reduce((a, v) => v[1] < .02 && (!a || v[0] > a[0]) ? v : a, null);
  const prof = [[inner, .62, T], [inner + .02, 1, T], [tread, 1, T], [wall[0], .80, wall[2]], [rim[0], .582 * k, wall[2]], [dish[0], .516 * k, dish[2]], [face[0], .276 * k, face[2]], [hub[0], .11, hub[2]], [hub[0], 0, hub[2]]];
  const pt = (d, q, i) => [S * d, y + q * r * sin(i * 2 * PI / N), z + q * r * cos(i * 2 * PI / N)], tri = (c, n, v) => { for (const j of S > 0 ? [0, 1, 2] : [0, 2, 1]) { o.p.push(...v[j]); o.n.push(...n[j]); o.c.push(...c); } };
  for (let j = 1; j < prof.length; j++) {
    const [d0, q0] = prof[j - 1], [d1, q1, c] = prof[j], a = (d1 - d0), b = (q0 - q1) * r, l = hypot(a, b) || 1, nm = i => [S * b / l, a / l * sin(i * 2 * PI / N), a / l * cos(i * 2 * PI / N)];
    for (let i = 0; i < N; i++) { const A = pt(d0, q0, i), B = pt(d0, q0, i + 1), C2 = pt(d1, q1, i + 1), D = pt(d1, q1, i), n0 = nm(i), n1 = nm(i + 1); tri(c, [n0, n1, n1], [A, C2, B]); if (q1) tri(c, [n0, n0, n1], [A, D, C2]); }
  }
  const [d0, q0] = prof[5], [d1, q1] = prof[6], h = (u, i) => pt(d0 + (d1 - d0) * u + .003, q0 + (q1 - q0) * u, i), black = [lin(18), lin(17), lin(18)], f = [S, 0, 0];
  for (let i = 1; i < N; i += 2) { const a = h(.28, i + .14), b = h(.76, i + .14), c = h(.76, i + .86), d = h(.28, i + .86); tri(black, [f, f, f], [a, b, c]); tri(black, [f, f, f], [a, c, d]); }
  return o;
}
export class Solid {
  constructor() { this.p = []; this.c = []; this.g = []; this.k = []; this.f = []; this.keep = 0; this.wheels = 0; this.id = 0; this.crease = 40; this.m = null; this.even = new Set(); this.over = new Map(); this.fine = new Set(); this.must = new Set(); this.flat = new Set(); }
  // 먼 모델에서의 다루기. even: 조각 전체를 한 색으로, over: 겉면에 붙인 판(더 띄워 뒤의 면이 비치지 않게 한다), fine: 가는 선이나 거기 매달린 부품이라 뺀다, flat: 자잘한 골을 평평한 면 하나로 본다, must: 작아도 남긴다(남는 부품을 받치는 기둥)
  // 새 물체: 다른 물체와 법선을 섞지 않는다. crease 도 안에서만 둥글게 이어 붙인다.
  next(crease = 40) { this.id++; this.crease = cos(crease * PI / 180); return this; }
  tri(col, a, b, c) {
    for (const v of [a, b, c]) {
      if (this.m) { const q = v3(...v).applyMatrix4(this.m); this.p.push(q.x, q.y, q.z); } else this.p.push(v[0], v[1], v[2]);
      const h = Array.isArray(col) ? col[v === a ? 0 : v === b ? 1 : 2] : col;
      this.c.push(lin(h >> 16 & 255), lin(h >> 8 & 255), lin(h & 255));
    }
    this.g.push(this.id); this.k.push(this.crease); this.f.push(this.keep);
  }
  quad(col, a, b, c, d) {
    if (Array.isArray(col)) { this.tri([col[0], col[1], col[2]], a, b, c); this.tri([col[0], col[2], col[3]], a, c, d); }
    else { this.tri(col, a, b, c); this.tri(col, a, c, d); }
  }
  // 회전, 이동한 좌표계 안에서 그린다
  at(pos, rot, fn, scale = 1) {
    const old = this.m, m = new THREE.Matrix4().compose(v3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot || [0, 0, 0]))), v3(scale, scale, scale));
    this.m = old ? old.clone().multiply(m) : m; fn(this); this.m = old;
  }
  get tris() { return this.g.length; }
  // 밖에서 보이지 않는 삼각형을 뺀다. solids: 가리는 물체들(안 주면 자기 자신). 움직이는 문과 투명 유리는 가리는 쪽에 넣지 않는다
  cull(solids = [this]) {
    const see = visible(solids.flatMap(s => s.p), [this.p])[0], q = { p: [], c: [], g: [], k: [], f: [] };
    for (let t = 0; t < this.g.length; t++) { if (!see[t] && !this.f[t]) continue; for (let i = t * 9; i < t * 9 + 9; i++) q.p.push(this.p[i]), q.c.push(this.c[i]); q.g.push(this.g[t]); q.k.push(this.k[t]); q.f.push(this.f[t]); }
    Object.assign(this, q); return this;
  }
  // 넓이 가중 법선(물체 안, 꺾임 각 안쪽만). 보이지 않을 만큼만 성기게 한다(thin)
  geometry({ far = false, mid = false } = {}) {
    const n = this.p.length / 3, P = far ? this.p.slice() : this.p, N = new Float32Array(n * 3), F = new Float32Array(n), pool = new Map();
    for (let t = 0; t < n; t += 3) {
      const o = t * 3, ax = P[o + 3] - P[o], ay = P[o + 4] - P[o + 1], az = P[o + 5] - P[o + 2], bx = P[o + 6] - P[o], by = P[o + 7] - P[o + 1], bz = P[o + 8] - P[o + 2];
      const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = hypot(x, y, z) || 1;
      for (let k = 0; k < 3; k++) {
        const i = t + k; N[i * 3] = x / l; N[i * 3 + 1] = y / l; N[i * 3 + 2] = z / l; F[i] = l;
        const key = this.g[t / 3] + ':' + round(P[i * 3] * 2000) + ',' + round(P[i * 3 + 1] * 2000) + ',' + round(P[i * 3 + 2] * 2000);
        const q = pool.get(key); q ? q.push(i) : pool.set(key, [i]);
      }
    }
    const O = new Float32Array(n * 3);
    for (const list of pool.values()) for (const i of list) {
      let x = 0, y = 0, z = 0; const lim = far && this.even.has(this.g[i / 3 | 0]) ? -1 : this.k[i / 3 | 0];
      for (const j of list) {
        const d = N[i * 3] * N[j * 3] + N[i * 3 + 1] * N[j * 3 + 1] + N[i * 3 + 2] * N[j * 3 + 2];
        if (d >= lim) { x += N[j * 3] * F[j]; y += N[j * 3 + 1] * F[j]; z += N[j * 3 + 2] * F[j]; }
      }
      const l = hypot(x, y, z); O[i * 3] = l ? x / l : N[i * 3]; O[i * 3 + 1] = l ? y / l : N[i * 3 + 1]; O[i * 3 + 2] = l ? z / l : N[i * 3 + 2];
    }
    if (far) for (const id of this.flat) { const q = [0, 0, 0], ts = this.g.flatMap((g, t) => g === id ? [t] : []); for (const t of ts) for (let k = 0; k < 3; k++) q[k] += N[t * 9 + k] * F[t * 3]; const l = hypot(...q) || 1; for (const t of ts) for (let i = 0; i < 9; i++) O[t * 9 + i] = q[i % 3] / l; }
    // 먼 모델은 한 조각 안의 비슷한 두 색(골의 그늘 따위)을 하나로 본다. even에 든 조각(유리, 셔터 살)은 늘 한 색이다
    if (far) { const sum = new Map(); for (let i = 0; i < n; i++) { const k = this.g[i / 3 | 0], q = sum.get(k); const c = this.c.slice(i * 3, i * 3 + 3); if (!q) sum.set(k, { n: 1, a: c, lo: c.slice(), hi: c.slice() }); else { q.n++; c.forEach((v, j) => { q.a[j] += v; q.lo[j] = min(q.lo[j], v); q.hi[j] = max(q.hi[j], v); }); } }
      this.c = this.c.map((v, i) => { const q = sum.get(this.g[i / 9 | 0]); return this.even.has(this.g[i / 9 | 0]) || q.hi.every((h, j) => h - q.lo[j] < .15 * h + .004) ? q.a[i % 3] / q.n : v; }); }
    // 번호판(-1)은 그대로, 바퀴(번호)는 런타임이 찾는 첫 사각형과 순서를 지키며 하나씩, 나머지는 한꺼번에 성기게 한다
    const pick = ok => { const o = { p: [], n: [], c: [] }; for (let t = 0; t < this.f.length; t++) if (ok(t)) for (let i = t * 9; i < t * 9 + 9; i++) o.p.push(P[i]), o.n.push(O[i]), o.c.push(this.c[i]); return o; };
    // 먼 모델은 차 길이에 견주어 아주 작은 조각과 가는 막대를 뺀다
    let z0 = 1e9, z1 = -1e9; for (let i = 2; i < P.length; i += 3) { z0 = min(z0, P[i]); z1 = max(z1, P[i]); } const L = max(5, z1 - z0);
    const size = new Map(); for (let t = 0; t < this.g.length; t++) { let b = size.get(this.g[t]); if (!b) size.set(this.g[t], b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); for (let i = 0; i < 9; i++) { const v = P[t * 9 + i], k = i % 3; b[k] = min(b[k], v); b[k + 3] = max(b[k + 3], v); } }
    const lamps = new Set(this.g.filter((_, t) => { const [x, y, z] = this.c.slice(t * 9, t * 9 + 3); return max(x, y, z) > 2.5 * min(x, y, z) && max(x, y, z) > .4 || z > .85; })); // 작은 등과 표시는 일반 버전에서도 남긴다
    const small = new Set([...size].filter(([id, b]) => { const d = [b[3] - b[0], b[4] - b[1], b[5] - b[2]].sort((p, q) => q - p); return far ? !this.must.has(id) && (this.fine.has(id) || (lamps.has(id) ? d[0] < .12 : this.over.has(id) ? d[0] < .4 || d[0] * d[1] < .1 : d[0] < L * .07 || d[1] < min(.12, L * .014) || d[0] * d[1] < min(.15, (L * .045) ** 2))) : mid && !lamps.has(id) ? d[0] < max(.14, L * .014) || d[0] * d[1] < max(.004, (L * .0065) ** 2) : d[0] < .05 || d[0] * d[1] < .0012; }).map(([id]) => id));
    if (far) far = min(.03, .01 + max(0, L - 5) * .0045); // 먼 모델의 오차(m): 큰 차일수록 멀리서 바뀌므로 조금 더 성기다
    if (far) for (let i = 0; i < n; i++) { const v = this.over.get(this.g[i / 3 | 0]); if (v !== undefined) for (let k = 0; k < 3; k++) P[i * 3 + k] += O[i * 3 + k] * (.02 + v * 2); }
    const body = t => !this.f[t] && !small.has(this.g[t]), on = t => far && this.over.has(this.g[t]);
    const out = [thin(pick(t => body(t) && !on(t)), far, mid), thin(pick(t => body(t) && on(t)), .008)], ids = [...new Set(this.f)].filter(Boolean), g = new THREE.BufferGeometry();
    if (far) for (const id of ids) { if (id > 0) out.push(drum(pick(t => this.f[t] === id))); }
    else for (const id of ids) { const a = this.f.indexOf(id), m = id > 0 ? a + 2 : Infinity; out.push(pick(t => this.f[t] === id && t < m)); if (id > 0) out.push(mid ? plainWheel(pick(t => this.f[t] === id)) : thin(pick(t => this.f[t] === id && t >= m), far)); }
    const a = { p: out.flatMap(o => o.p), n: out.flatMap(o => o.n), c: out.flatMap(o => o.c) };
    for (const [name, k] of [['position', 'p'], ['normal', 'n'], ['color', 'c']]) g.setAttribute(name, new THREE.Float32BufferAttribute(a[k], 3));
    g.computeBoundingSphere(); return g;
  }
}
export const solid = () => new Solid();

// 모서리를 b만큼 깎은 상자. 넓은 면의 법선이 이겨 둥근 모서리처럼 빛난다.
export function box(s, col, x, y, z, w, h, d, b = .012) {
  s.next(60); b = min(b, w * .45, h * .45, d * .45); { const [a, c] = [w, h, d].sort((p, q) => p - q); if (b < .012 || a < .09 || c < .14) b = 0; } // 작은 부품의 모깎기는 보이지 않아 빼고, 큰 덩어리만 깎는다
  const W = w / 2, H = h / 2, D = d / 2, V = (i, j, k, ax) => [x + i * (ax === 0 ? W : W - b), y + j * (ax === 1 ? H : H - b), z + k * (ax === 2 ? D : D - b)];
  const face = (q, out) => { const [a, b1, c] = q, u = [b1[0] - a[0], b1[1] - a[1], b1[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) q.reverse();
    q.length === 4 ? s.quad(col, ...q) : s.tri(col, ...q); };
  for (const e of [-1, 1]) {
    face([V(e, -1, -1, 0), V(e, 1, -1, 0), V(e, 1, 1, 0), V(e, -1, 1, 0)], [e, 0, 0]);
    face([V(-1, e, -1, 1), V(1, e, -1, 1), V(1, e, 1, 1), V(-1, e, 1, 1)], [0, e, 0]);
    face([V(-1, -1, e, 2), V(1, -1, e, 2), V(1, 1, e, 2), V(-1, 1, e, 2)], [0, 0, e]);
  }
  if (b <= 0) return;
  for (const i of [-1, 1]) for (const j of [-1, 1]) {
    face([V(i, j, -1, 0), V(i, j, 1, 0), V(i, j, 1, 1), V(i, j, -1, 1)], [i, j, 0]);
    face([V(i, -1, j, 0), V(i, 1, j, 0), V(i, 1, j, 2), V(i, -1, j, 2)], [i, 0, j]);
    face([V(-1, i, j, 1), V(1, i, j, 1), V(1, i, j, 2), V(-1, i, j, 2)], [0, i, j]);
    for (const k of [-1, 1]) face([V(i, j, k, 0), V(i, j, k, 1), V(i, j, k, 2)], [i, j, k]);
  }
}
// 두 점을 잇는 각관(w x h). up은 h 방향
export function bar(s, col, a, b, w, h = w, up = [0, 1, 0], bevel = .008) {
  const A = v3(...a), B = v3(...b), z = B.clone().sub(A), L = z.length(); z.normalize();
  const x = v3(...up).cross(z); if (x.lengthSq() < 1e-6) x.set(1, 0, 0).cross(z); x.normalize(); const y = z.clone().cross(x);
  const old = s.m, m = new THREE.Matrix4().makeBasis(x, y, z).setPosition(A.add(B).multiplyScalar(.5)); s.m = old ? old.clone().multiply(m) : m;
  box(s, col, 0, 0, 0, w, h, L, bevel); s.m = old;
}
const frame = d => { const u = abs(d.y) > .95 ? v3(1, 0, 0) : v3(0, 1, 0), a = u.clone().cross(d).normalize(); return [a, d.clone().cross(a)]; };
// 꺾인 자리를 둥글린 관
export function tube(s, col, pts, r, n = 8, bend = r * 2.2, cap = true) {
  s.next(50); let P = pts.map(p => v3(...p)); n = min(n, r < .02 ? 4 : r < .04 ? 5 : 6);
  if (P.length > 2 && bend > 0) {
    const Q = [P[0]];
    for (let i = 1; i < P.length - 1; i++) {
      const a = P[i - 1].clone().sub(P[i]), b = P[i + 1].clone().sub(P[i]), d = min(bend, a.length() * .45, b.length() * .45); a.setLength(d); b.setLength(d);
      const p0 = P[i].clone().add(a), p2 = P[i].clone().add(b);
      for (const t of [0, .33, .67, 1]) Q.push(p0.clone().multiplyScalar((1 - t) ** 2).addScaledVector(P[i], 2 * t * (1 - t)).addScaledVector(p2, t * t));
    }
    Q.push(P.at(-1)); P = Q;
  }
  let [A] = frame(P[1].clone().sub(P[0]).normalize());
  const rings = P.map((p, i) => {
    const t = (P[i + 1] || p).clone().sub(P[i - 1] || p).normalize(); A = A.clone().addScaledVector(t, -A.dot(t)).normalize(); const B = t.clone().cross(A);
    return Array.from({ length: n }, (_, k) => { const q = k / n * 2 * PI; return p.clone().addScaledVector(A, r * cos(q)).addScaledVector(B, r * sin(q)).toArray(); });
  });
  for (let i = 1; i < rings.length; i++) for (let k = 0; k < n; k++) { const j = (k + 1) % n; s.quad(col, rings[i - 1][k], rings[i - 1][j], rings[i][j], rings[i][k]); }
  if (cap) for (let k = 1; k < n - 1; k++) { s.tri(col, rings[0][0], rings[0][k + 1], rings[0][k]); const e = rings.at(-1); s.tri(col, e[0], e[k], e[k + 1]); }
}
// 회전체: prof [[축 방향 거리, 반지름, 색?]...], 원점 o에서 축 dir로
export function lathe(s, col, o, dir, prof, n = 20, crease = 35, from = 0, to = 2 * PI) {
  s.next(crease); const D = v3(...dir).normalize(), [A, B] = frame(D), O = v3(...o), full = to - from > 6.28, m = full ? n : n + 1;
  const ring = ([d, r]) => Array.from({ length: m }, (_, k) => { const q = from + k / n * (to - from); return O.clone().addScaledVector(D, d).addScaledVector(A, r * cos(q)).addScaledVector(B, r * sin(q)).toArray(); });
  let P = ring(prof[0]);
  for (let i = 1; i < prof.length; i++) {
    const Q = ring(prof[i]), c = prof[i][2] ?? col, r0 = prof[i - 1][1], r1 = prof[i][1];
    for (let k = 0; k < n; k++) { const j = (k + 1) % m; if (r0 <= 1e-6) s.tri(c, P[k], Q[j], Q[k]); else if (r1 <= 1e-6) s.tri(c, P[k], P[j], Q[k]); else s.quad(c, P[k], P[j], Q[j], Q[k]); }
    P = Q;
  }
}
export function cyl(s, col, a, b, r, n = 14, r1 = r, bevel = min(.012, r * .2)) {
  const d = v3(...b).sub(v3(...a)), L = d.length(), R = max(r, r1); n = min(n, R < .02 ? 5 : R < .05 ? 6 : R < .12 ? 8 : min(n, 14));
  if (R < .05) return lathe(s, col, a, d.toArray(), [[0, 0], [0, r], [L, r1], [L, 0]], n, 40);
  lathe(s, col, a, d.toArray(), [[0, 0], [0, r - bevel], [bevel, r], [L - bevel, r1], [L, r1 - bevel], [L, 0]], n, 40);
}
// 2차원 윤곽(구멍 가능)을 축 방향으로 밀어낸 판. axis 'x'면 점은 (z, y), 'z'면 (x, y), 'y'면 (x, z)
export function prism(s, col, pts, axis, lo, hi, bevel = .01, holes = [], crease = 40) {
  s.next(crease); const sh = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
  for (const h of holes) sh.holes.push(new THREE.Path(h.map(([a, b]) => new THREE.Vector2(a, b))));
  bevel = min(bevel, (hi - lo) * .45);
  const g0 = new THREE.ExtrudeGeometry(sh, { depth: hi - lo - 2 * bevel, bevelEnabled: bevel > 0, bevelSegments: 1, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, steps: 1 });
  const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position;
  const f = (i) => { const a = p.getX(i), b = p.getY(i), c = p.getZ(i) + lo + bevel; return axis === 'x' ? [c, b, a] : axis === 'z' ? [a, b, c] : [a, c, b]; };
  for (let i = 0; i < p.count; i += 3) axis === 'z' ? s.tri(col, f(i), f(i + 1), f(i + 2)) : s.tri(col, f(i), f(i + 2), f(i + 1));
}
// 닫힌 단면(점 수가 같은 고리)들을 잇는다
export function loft(s, col, rings, cap = true, crease = 40) {
  s.next(crease); const n = rings[0].length, mid = r => r.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n, a[2] + p[2] / n], [0, 0, 0]);
  for (let i = 1; i < rings.length; i++) for (let k = 0; k < n; k++) { const j = (k + 1) % n; s.quad(typeof col === 'function' ? col(i, k) : col, rings[i - 1][k], rings[i - 1][j], rings[i][j], rings[i][k]); }
  if (cap) { const c = typeof col === 'function' ? col(0, 0) : col, a = rings[0], b = rings.at(-1), A = mid(a), B = mid(b); for (let k = 0; k < n; k++) { const j = (k + 1) % n; s.tri(c, A, a[j], a[k]); s.tri(c, B, b[k], b[j]); } }
}
// 모서리를 둥글린 다각형 (반시계 방향 점)
export function roundPoly(pts, r, n = 3) {
  n = min(n, 3);
  const out = [], N = pts.length;
  pts.forEach((p, i) => {
    const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N], rr = Array.isArray(r) ? r[i] : r, la = hypot(a[0] - p[0], a[1] - p[1]), lb = hypot(b[0] - p[0], b[1] - p[1]), d = min(rr, la * .48, lb * .48);
    if (d <= 0) { out.push(p); return; }
    const p0 = [p[0] + (a[0] - p[0]) / la * d, p[1] + (a[1] - p[1]) / la * d], p2 = [p[0] + (b[0] - p[0]) / lb * d, p[1] + (b[1] - p[1]) / lb * d];
    for (let k = 0; k <= n; k++) { const t = k / n; out.push([(1 - t) ** 2 * p0[0] + 2 * t * (1 - t) * p[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * t * (1 - t) * p[1] + t * t * p2[1]]); }
  });
  return out;
}
export const rect = (x0, x1, y0, y1, r = 0, n = 4) => { const p = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; return r ? roundPoly(p, r, n) : p; };
export const circle = (x, y, r, n = 16, a0 = 0, a1 = 2 * PI) => Array.from({ length: a1 - a0 > 6.28 ? n : n + 1 }, (_, i) => { const t = a0 + i / n * (a1 - a0); return [x + r * cos(t), y + r * sin(t)]; });
export function inset(poly, d) {
  const N = poly.length;
  return poly.map((p, i) => {
    let a = poly[(i + N - 1) % N], b = poly[(i + 1) % N]; const u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = hypot(...u) || 1, lv = hypot(...v) || 1;
    const n0 = [-u[1] / lu, u[0] / lu], n1 = [-v[1] / lv, v[0] / lv], q = [n0[0] + n1[0], n0[1] + n1[1]], k = d * 2 / max(.5, q[0] ** 2 + q[1] ** 2) ;
    return [p[0] + q[0] * k, p[1] + q[1] * k];
  });
}
// 곡면: f(a, b) -> [x, y, z]. out은 바깥 방향을 고르는 대략의 벡터(또는 점마다 함수). on(a, b, off)는 곡면에서 off만큼 띄운 점
export function surface(f, out) {
  const e = .004;
  const on = (a, b, off = 0) => {
    const p = f(a, b); if (!off) return p; const p1 = f(a + e, b), p0 = f(a - e, b), q1 = f(a, b + e), q0 = f(a, b - e);
    const n = v3(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]).cross(v3(q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2])).normalize(), o = typeof out === 'function' ? out(a, b) : out;
    const k = n.x * o[0] + n.y * o[1] + n.z * o[2] < 0 ? -off : off; return [p[0] + n.x * k, p[1] + n.y * k, p[2] + n.z * k];
  };
  // 격자 넓이. (a, b)가 곡면 바깥에서 볼 때 반시계인지 판단해 삼각형 방향을 맞춘다
  on.flip = (a, b) => { const p = f(a, b), p1 = f(a + e, b), q1 = f(a, b + e), o = typeof out === 'function' ? out(a, b) : out; return v3(p1[0] - p[0], p1[1] - p[1], p1[2] - p[2]).cross(v3(q1[0] - p[0], q1[1] - p[1], q1[2] - p[2])).dot(v3(...o)) < 0; };
  return on;
}
export function patch(s, col, on, as, bs, off = 0, skip = null) {
  const fl = on.flip((as[0] + as[1]) / 2, (bs[0] + bs[1]) / 2);
  const P = as.map(a => bs.map(b => on(a, b, off)));
  for (let i = 1; i < as.length; i++) for (let j = 1; j < bs.length; j++) {
    const to = skip ? skip((as[i - 1] + as[i]) / 2, (bs[j - 1] + bs[j]) / 2) : s; if (!to) continue;
    const c = typeof col === 'function' ? col((as[i - 1] + as[i]) / 2, (bs[j - 1] + bs[j]) / 2) : col, a = P[i - 1][j - 1], b = P[i][j - 1], d = P[i][j], e = P[i - 1][j];
    fl ? to.quad(c, a, e, d, b) : to.quad(c, a, b, d, e);
  }
}
const clip = (P, k, v, sg) => { const o = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], da = (a[k] - v) * sg, db = (b[k] - v) * sg; if (da >= 0) o.push(a); if (da * db < 0) { const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return o; };
// 곡면 위에 붙인 볼록 다각형 판(유리, 등). col이 함수면 (a, b)로 점마다 색을 정한다
export function decal(s, col, on, poly, off = .004, cell = .25) {
  s.next(50); s.over.set(s.id, off); if (typeof col === 'function') s.even.add(s.id); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [a, b] of poly) { x0 = min(x0, a); x1 = max(x1, a); y0 = min(y0, b); y1 = max(y1, b); }
  const nx = max(1, ceil((x1 - x0) / cell)), ny = max(1, ceil((y1 - y0) / cell)), fl = on.flip((x0 + x1) / 2, (y0 + y1) / 2), f = typeof col === 'function';
  const area = poly.reduce((q, p, i) => { const n = poly[(i + 1) % poly.length]; return q + p[0] * n[1] - n[0] * p[1]; }, 0) < 0 ? !fl : fl;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    let P = clip(poly, 0, x0 + (x1 - x0) * i / nx, 1); P = clip(P, 0, x0 + (x1 - x0) * (i + 1) / nx, -1); P = clip(P, 1, y0 + (y1 - y0) * j / ny, 1); P = clip(P, 1, y0 + (y1 - y0) * (j + 1) / ny, -1);
    if (P.length < 3) continue; const V = P.map(([a, b]) => on(a, b, off)), K = f ? P.map(([a, b]) => col(a, b)) : null;
    for (let k = 1; k < P.length - 1; k++) area ? s.tri(f ? [K[0], K[k + 1], K[k]] : col, V[0], V[k + 1], V[k]) : s.tri(f ? [K[0], K[k], K[k + 1]] : col, V[0], V[k], V[k + 1]);
  }
}
// 윤곽을 따라가는 띠: 고무 테두리, 문틈, 몰딩. w>0이면 윤곽 안쪽으로 w, h는 가운데 높이
export function bead(s, col, on, poly, w, h = .006, closed = true, base = .001) {
  // 곡면에서는 긴 변을 잘게 나눠 띠가 면 속으로 묻히지 않게 한다
  poly = poly.flatMap((p, i) => { const q = poly[(i + 1) % poly.length], d = hypot(q[0] - p[0], q[1] - p[1]), at = k => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; if (d < .15 || (!closed && i === poly.length - 1)) return [p]; const a = on(...p), b = on(...q), m = on(...at(.5)), e = hypot((a[0] + b[0]) / 2 - m[0], (a[1] + b[1]) / 2 - m[1], (a[2] + b[2]) / 2 - m[2]); if (e < .002) return [p]; const n = min(12, ceil(sqrt(e / .002) + 1)); return Array.from({ length: n }, (_, k) => at(k / n)); });
  // 살짝 띄운 띠 한 장. 도드라진 단면은 이 크기에서 보이지 않는다
  s.next(70); s.fine.add(s.id); const I = inset(poly, w), n = poly.length, fl = on.flip(poly[0][0], poly[0][1]), A = poly.map(p => on(p[0], p[1], h)), D = I.map(p => on(p[0], p[1], h));
  const area = poly.reduce((q, p, i) => { const r = poly[(i + 1) % n]; return q + p[0] * r[1] - r[0] * p[1]; }, 0) < 0 ? !fl : fl;
  for (let i = 0; i < n - (closed ? 0 : 1); i++) { const j = (i + 1) % n; area ? s.quad(col, A[i], D[i], D[j], A[j]) : s.quad(col, A[i], A[j], D[j], D[i]); }
}
// 곡면 위 가는 선(문틈, 이음매)
export function line(s, col, on, pts, w = .012, off = .002) {
  off = max(off, .005); // 성기게 한 면(3 mm) 속으로 묻히지 않게
  s.next(70); w < .08 ? s.fine.add(s.id) : s.over.set(s.id, off); const fl = on.flip(pts[0][0], pts[0][1]), q0 = pts; pts = [q0[0]];
  for (let i = 1; i < q0.length; i++) { const [a, b] = [q0[i - 1], q0[i]], n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / .2)); for (let k = 1; k <= n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
  for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], d = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d * w / 2, ny = (b[0] - a[0]) / d * w / 2;
    const q = [on(a[0] - nx, a[1] - ny, off), on(b[0] - nx, b[1] - ny, off), on(b[0] + nx, b[1] + ny, off), on(a[0] + nx, a[1] + ny, off)]; fl ? s.quad(col, q[3], q[2], q[1], q[0]) : s.quad(col, ...q); }
}
// 유리 색: 위는 하늘을 받아 밝고 아래는 어둡다
// (유리도 인스턴스 색을 곱하지 않는다: G와 B가 같고 R만 낮은 짙은 색이 셰이더의 유리 표시)
export const pane = v => (round(v * .74) << 16) + v * 257;
export const glassTone = (y0, y1, a = 84, b = 24) => (x, y) => { const t = max(0, min(1, (y - y0) / (y1 - y0))); return pane(round(b + (a - b) * t ** 1.5 * (.82 + .18 * cos(x * 3.1 + y * 2.2)))); };
export const both = fn => { for (const side of [-1, 1]) fn(side); };
export const lerp = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
export const uniq = a => [...new Set(a.map(v => +v.toFixed(5)))].sort((p, q) => p - q);

// 대형차 바퀴. 첫 사각형의 점 0과 3은 fleet-wheels.js가 찾는 자리(축 높이, .96r과 r)에 둔다. 모든 조각은 휠 가운데와 이어 바퀴로 함께 돈다.
//  style 'front'(볼록한 앞 휠) | 'rear'(깊은 복륜) | 'small'(1톤) | 'yard'
export function wheel(s, ...a) { s.keep = ++s.wheels; drawWheel(s, ...a); s.keep = 0; }
function drawWheel(s, x, r, z, thick, side, style = 'front', o = {}) {
  // The outline of the tyre has more sides than the rim. The hub, the wheel nuts and the side towards the body pay for it.
  const n = o.n || 16, M = o.m || (style === 'small' ? 24 : n > 16 ? n * 2 : 28), L = n >> 1, T = raw(o.tire || 34), wall = raw(42), rim = o.rim || raw(168), rim2 = shade2(rim, .82), hole = raw(18);
  const X = d => x + side * d, h = thick / 2, dual = o.dual ?? (style === 'rear' && thick > .45), tw = dual ? thick * .46 : thick;
  const pt = (d, rr, i, k = n) => [X(d), r + rr * sin(i * 2 * PI / k), z + rr * cos(i * 2 * PI / k)];
  s.next(42);
  { const a = pt(-h, r * .96, 0), d = pt(h + .002 - .025, r, 0); s.quad(T, a, [a[0], a[1] + .001, a[2]], [d[0], d[1] + .001, d[2]], d); }
  // prof: [distance, radius, colour, sides] from ring to ring. Two rings of different sides are sewn together with triangles.
  const ringStrip = (prof, col) => {
    for (let k = 1; k < prof.length; k++) {
      const [d0, r0, , n0 = n] = prof[k - 1], [d1, r1, c = col, n1 = n] = prof[k], at = (i, j) => (j ? pt(d1, r1, i, n1) : pt(d0, r0, i, n0));
      if (n0 === n1) for (let i = 0; i < n0; i++) { const a = at(i, 0), b = at(i + 1, 0), e = at(i + 1, 1), f = at(i, 1); side > 0 ? s.quad(c, a, f, e, b) : s.quad(c, a, b, e, f); }
      else for (let i = 0, h = n1 > 1 ? 0 : 1; i < n0 || h < n1;) {
        const inner = h >= n1 || i < n0 && (i + .5) / n0 < (h + .5) / n1, a = at(i, 0), f = at(h, 1), v = inner ? at(++i, 0) : at(++h, 1);
        side > 0 ? s.tri(c, a, f, v) : s.tri(c, a, v, f);
      }
    }
  };
  const R1 = r * (style === 'small' ? .66 : .60); // 림 바깥 반지름
  const tyre = (d0, d1) => { const w = d1 - d0;
    // 차체 쪽 옆면과 복륜 안쪽 바퀴는 거의 안 보여 단면을 줄인다
    ringStrip(d1 > 0 ? [[d0, r * .62, wall, L], [d0 + w * .10, r, T, M], [d0 + w * .90, r, T, M], [d0 + w * .98, r * .95, T, M], [d1, r * .80, wall], [d1 - tw * .10 + .010, R1 * .97, wall]]
      : [[d0, r * .62, wall, L], [d0 + w * .10, r, T], [d1, r * .98, T]], T); };
  if (dual) { tyre(-h, -h + tw); tyre(h - tw, h); } else tyre(-h, h);
  s.next(38);
  // 림 테와 접시. 바깥면 기준 거리 d (음수 = 안쪽)
  const O = h - tw * .10, dish = style === 'rear' ? -.15 * thick / .56 - .03 : style === 'small' ? -.055 : -.045, hub = style === 'rear' ? .02 : style === 'small' ? -.01 : .035;
  const rB = R1 * .86, rH = R1 * .46, rN = R1 * .30;
  ringStrip([[O + .010, R1 * .97, rim], [O - .010, R1 * .92, rim], [O + dish, rB, rim2]], rim);
  // 손구멍이 있는 접시: 한 칸 걸러 네모 구멍
  const d0 = O + dish, d1 = O + (style === 'rear' ? dish * .72 : dish * .35), P = (u, i) => { const k = u; return pt(d0 + (d1 - d0) * k, rB + (rH - rB) * k, i); }, q = (c, ...v) => side > 0 ? s.quad(c, ...v) : s.quad(c, ...v.reverse()), t3 = (c, ...v) => side > 0 ? s.tri(c, ...v) : s.tri(c, ...v.reverse());
  for (let i = 0; i < n; i++) {
    if (i % 2 !== 1) { q(rim, P(0, i), P(1, i), P(1, i + 1), P(0, i + 1)); continue; }
    const H = [[.28, .14], [.76, .14], [.76, .86], [.28, .86]].map(([u, a]) => P(u, i + a)), A = [P(0, i), P(1, i), P(1, i + 1), P(0, i + 1)];
    for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; q(rim, A[k], A[j], H[j], H[k]); } q(hole, ...H);
  }
  ringStrip([[d1, rH], [d1 + .008, rN * 1.02, rim, L], [h + hub - .010, rN * .88, rim2, L], [h + hub, rN * .70, rim2, L], [h + hub, 0, rim2, 1]], rim);
  // 휠 너트: 가운데 축과 얇은 조각으로 이어 한 덩어리로 판별되게 한다
  const N = style === 'small' ? 5 : 8, rn = (rH + rN) / 2, a = r * .026; let prev = null; const c0 = [X(h + hub), r, z];
  for (let i = 0; i <= N; i++) {
    const an = i * 2 * PI / N, cy = r + rn * sin(an), cz = z + rn * cos(an), ring = d => Array.from({ length: 3 }, (_, k) => [X(d), cy + a * 1.2 * sin(k * PI / 1.5), cz + a * 1.2 * cos(k * PI / 1.5)]), G = ring(d1 + .002), F = [X(d1 + .034), cy, cz];
    if (prev) t3(rim2, prev, G[0], c0.map((v, k) => k ? v : X(d1 - .01)));
    if (i === N) break; prev = G[0]; const cc = shade2(rim, .7);
    for (let k = 0; k < 3; k++) t3(cc, G[k], F, G[(k + 1) % 3]);
  }
  // 허브 가운데로 이어 주는 숨은 조각의 끝점을 휠과 잇는다
  t3(rim2, [X(d1 - .01), r, z], pt(d1, rH, 0), pt(d1, rH, 1));
}
function shade2(c, k) { const v = c & 255, r = c >> 16 & 255, g = c >> 8 & 255; return r === v && g < r ? raw(max(2, round(v * k))) : shade(c, k); }
export { shade2 as tone };
