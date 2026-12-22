// 소품 GLB 조형 도구(빌드 전용): 세 버전(멀리 0, 일반 1, 디테일 2)을 한 코드로 만들 때 쓰는 기본 도형, 한글 획, 정점 음영, GLB 쓰기.
//   좌표는 m, y 위, 앞면 +z. 색은 선형 RGB 정점색이고 텍스처는 없다. 난수는 씨앗 고정이라 다시 돌려도 같은 파일이 나온다.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const vec = p => p.isVector3 ? p.clone() : V(...p);
export const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const mul = (c, k) => c.map(v => Math.min(1, v * k));
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// ── 한글, 숫자 획. 칸은 1 x 1, y 는 아래로 ──
const arc = (cx, cy, rx, ry, n) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI, b = (i + 1) / n * 2 * Math.PI; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a), cx + rx * Math.cos(b), cy + ry * Math.sin(b)]; });
const JA = {
  ㄱ: [[0, 0, 1, 0], [1, 0, .8, 1]], ㄴ: [[0, 0, 0, 1], [0, 1, 1, 1]], ㄷ: [[0, 0, 1, 0], [0, 0, 0, 1], [0, 1, 1, 1]],
  ㄹ: [[0, 0, 1, 0], [1, 0, 1, .5], [0, .5, 1, .5], [0, .5, 0, 1], [0, 1, 1, 1]], ㅁ: [[0, 0, 1, 0], [1, 0, 1, 1], [1, 1, 0, 1], [0, 1, 0, 0]],
  ㅂ: [[0, 0, 0, 1], [1, 0, 1, 1], [0, .5, 1, .5], [0, 1, 1, 1]], ㅅ: [[.5, 0, 0, 1], [.45, .35, 1, 1]], ㅇ: arc(.5, .5, .5, .5, 6),
  ㅈ: [[0, 0, 1, 0], [.5, 0, 0, 1], [.45, .4, 1, 1]], ㅊ: [[.3, -.12, .7, -.12], [0, .15, 1, .15], [.5, .15, 0, 1], [.45, .5, 1, 1]],
  ㅋ: [[0, 0, 1, 0], [1, 0, .8, 1], [0, .5, .9, .5]], ㅌ: [[0, 0, 1, 0], [0, .5, 1, .5], [0, 1, 1, 1], [0, 0, 0, 1]],
  ㅍ: [[0, 0, 1, 0], [.3, 0, .3, 1], [.7, 0, .7, 1], [0, 1, 1, 1]], ㅎ: [[.3, -.1, .7, -.1], [0, .18, 1, .18], ...arc(.5, .68, .38, .32, 6)],
  ㄲ: [[0, 0, .42, 0], [.42, 0, .32, 1], [.55, 0, 1, 0], [1, 0, .9, 1]], ㄸ: [[0, 0, .42, 0], [0, 0, 0, 1], [0, 1, .42, 1], [.58, 0, 1, 0], [.58, 0, .58, 1], [.58, 1, 1, 1]],
};
const MO = { // [세로모음?, 획들]
  ㅏ: [1, [[.3, 0, .3, 1], [.3, .5, 1, .5]]], ㅓ: [1, [[.8, 0, .8, 1], [0, .5, .8, .5]]], ㅣ: [1, [[.5, 0, .5, 1]]], ㅑ: [1, [[.3, 0, .3, 1], [.3, .35, 1, .35], [.3, .65, 1, .65]]],
  ㅕ: [1, [[.8, 0, .8, 1], [0, .35, .8, .35], [0, .65, .8, .65]]], ㅐ: [1, [[.2, 0, .2, 1], [.9, 0, .9, 1], [.2, .5, .9, .5]]], ㅖ: [1, [[.5, 0, .5, 1], [.95, 0, .95, 1], [0, .35, .5, .35], [0, .65, .5, .65]]], ㅔ: [1, [[.45, 0, .45, 1], [.95, 0, .95, 1], [0, .5, .45, .5]]],
  ㅗ: [0, [[0, 1, 1, 1], [.5, 0, .5, 1]]], ㅜ: [0, [[0, 0, 1, 0], [.5, 0, .5, 1]]], ㅡ: [0, [[0, .5, 1, .5]]], ㅛ: [0, [[0, 1, 1, 1], [.33, 0, .33, 1], [.67, 0, .67, 1]]], ㅠ: [0, [[0, 0, 1, 0], [.33, 0, .33, 1], [.67, 0, .67, 1]]],
  ㅢ: [2, 'ㅡ', 'ㅣ'], ㅟ: [2, 'ㅜ', 'ㅣ'], ㅘ: [2, 'ㅗ', 'ㅏ'], ㅝ: [2, 'ㅜ', 'ㅓ'],
};
const D7 = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
const SEG = { a: [0, 0, 1, 0], b: [1, 0, 1, .5], c: [1, .5, 1, 1], d: [0, 1, 1, 1], e: [0, .5, 0, 1], f: [0, 0, 0, .5], g: [0, .5, 1, .5] };
const L1 = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'], L2 = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'], L3 = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const fit = (S, x, y, w, h) => S.map(s => [x + s[0] * w, y + s[1] * h, x + s[2] * w, y + s[3] * h]);
function glyph(ch) { // → [너비, 획들]
  if (ch === ' ') return [.4, []];
  if (ch === ',') return [.22, [[.08, .95, .02, 1.15]]];
  if (D7[ch]) return [.68, fit([...D7[ch]].map(k => SEG[k]), .12, .06, .42, .88)];
  const n = ch.charCodeAt(0) - 0xAC00;
  if (!(n >= 0 && n < 11172)) throw Error(`no strokes for ${ch}`);
  const a = L1[n / 588 | 0], v = L2[(n % 588) / 28 | 0], f = L3[n % 28], [up, vs, v2] = MO[v] || [], out = [];
  if (!JA[a] || !vs || f && !JA[f]) throw Error(`no strokes for ${ch}`);
  const H = f ? .52 : .92;
  if (up === 2) out.push(...fit(JA[a], .08, .06, .42, H * .42), ...fit(MO[vs][1], 0, H * .66, .58, H * .26), ...fit(MO[v2][1], .66, 0, .3, H + .02));
  else if (up) out.push(...fit(JA[a], .04, .08, .46, H - .12), ...fit(vs, .6, 0, .34, H + .02));
  else out.push(...fit(JA[a], .16, .06, .62, H * .48), ...fit(vs, 0, H * .72, .94, H * .3));
  if (f) out.push(...fit(JA[f], .16, .7, .66, .26));
  return [1.06, out];
}

export class Kit {
  constructor(level) { this.L = level; this.t = []; this.part = 0; this.c = [.5, .5, .5]; this.crease = 40; this.M = new THREE.Matrix4(); }
  lv(...a) { return a[this.L]; }
  col(c) { this.c = c; return this; }
  // 위치, 회전(라디안, XYZ), 배율을 겹쳐 fn 안에서만 쓴다
  at(p, r, fn, s = 1) {
    const old = this.M; if (typeof s === 'number') s = [s, s, s];
    this.M = old.clone().multiply(new THREE.Matrix4().compose(vec(p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r || [0, 0, 0]))), vec(s)));
    fn(); this.M = old; return this;
  }
  tri(a, b, c, col) {
    const [A, B, C] = [a, b, c].map(p => vec(p).applyMatrix4(this.M));
    const n = B.clone().sub(A).cross(C.clone().sub(A)); if (n.length() < 1e-9) return;
    this.t.push({ v: [A, B, C], n, part: this.part, cr: this.crease, c: Array.isArray(col?.[0]) ? col : [col, col, col].map(k => k || this.c), ao: this.ao ?? 1 });
  }
  quad(a, b, c, d, col) { const q = Array.isArray(col?.[0]) ? col : null; this.tri(a, b, c, q ? [q[0], q[1], q[2]] : col); this.tri(a, c, d, q ? [q[0], q[2], q[3]] : col); }
  // 볼록 다각형. n 을 주면 그쪽을 보게 뒤집고 both 면 양면
  face(P, n, both) {
    P = P.map(vec); this.part++;
    const N = V(0, 0, 0); for (let i = 1; i + 1 < P.length; i++) N.add(P[i].clone().sub(P[0]).cross(P[i + 1].clone().sub(P[0])));
    if (n && N.dot(vec(n)) < 0) P.reverse();
    for (let i = 1; i + 1 < P.length; i++) this.tri(P[0], P[i], P[i + 1]);
    if (both) { this.part++; for (let i = 1; i + 1 < P.length; i++) this.tri(P[0], P[i + 1], P[i]); }
    return this;
  }
  // 중심과 크기로 상자. b 모따기, skip: 뺄 면 글자(x X y Y z Z, 소문자가 음수쪽)
  box(cx, cy, cz, w, h, d, { b = 0, skip = '' } = {}) {
    this.part++;
    const [X, Y, Z] = [w / 2, h / 2, d / 2], p = (x, y, z) => [cx + x, cy + y, cz + z];
    const F = [['x', 0, -1], ['X', 0, 1], ['y', 1, -1], ['Y', 1, 1], ['z', 2, -1], ['Z', 2, 1]], S = [X, Y, Z];
    const pt = (ax, s, u, v) => { const q = [0, 0, 0], a1 = (ax + 1) % 3, a2 = (ax + 2) % 3; q[ax] = s * S[ax]; q[a1] = u * (S[a1] - b); q[a2] = v * (S[a2] - b); return p(...q); };
    const old = this.crease; this.crease = b ? 20 : 1;
    for (const [k, ax, s] of F) if (!skip.includes(k)) {
      const q = [pt(ax, s, -1, -1), pt(ax, s, 1, -1), pt(ax, s, 1, 1), pt(ax, s, -1, 1)]; if (s < 0) q.reverse(); this.quad(...q);
    }
    if (b) {
      for (let ax = 0; ax < 3; ax++) for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) { // ax 를 따라가는 모서리
        const a1 = (ax + 1) % 3, a2 = (ax + 2) % 3, k1 = 'xyz'[a1], k2 = 'xyz'[a2];
        if (skip.includes(s1 < 0 ? k1 : k1.toUpperCase()) || skip.includes(s2 < 0 ? k2 : k2.toUpperCase())) continue;
        const e = (s, on1) => { const q = [0, 0, 0]; q[ax] = s * (S[ax] - b); q[a1] = s1 * (S[a1] - (on1 ? 0 : b)); q[a2] = s2 * (S[a2] - (on1 ? b : 0)); return p(...q); };
        const q = [e(-1, 1), e(1, 1), e(1, 0), e(-1, 0)]; if (s1 * s2 > 0) q.reverse(); this.quad(...q);
      }
      for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
        if ([[x, 'x'], [y, 'y'], [z, 'z']].some(([s, k]) => skip.includes(s < 0 ? k : k.toUpperCase()))) continue;
        const q = [p(x * X, y * (Y - b), z * (Z - b)), p(x * (X - b), y * Y, z * (Z - b)), p(x * (X - b), y * (Y - b), z * Z)]; if (x * y * z < 0) q.reverse(); this.tri(...q);
      }
    }
    this.crease = old; return this;
  }
  // 고리들을 잇는다. 고리는 위에서 볼 때 x→z 방향으로 도는 점들이고, 아래에서 위로 쌓으면 바깥을 본다
  loft(R, { closed = true, cap0 = 0, cap1 = 0, cols, grad, out } = {}) {
    this.part++; const t0 = this.t.length;
    const n = R[0].length, m = closed ? n : n - 1;
    for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < m; j++) { const k = (j + 1) % n; this.quad(R[i][j], R[i + 1][j], R[i + 1][k], R[i][k], grad ? [grad[i], grad[i + 1], grad[i + 1], grad[i]] : cols && (Array.isArray(cols[i][0]) ? cols[i][j] : cols[i])); }
    const cap = (r, up) => { this.part++; for (let j = 1; j + 1 < n; j++) up ? this.tri(r[0], r[j + 1], r[j]) : this.tri(r[0], r[j], r[j + 1]); };
    if (out && this.t[t0].n.dot(vec(out).transformDirection(this.M)) < 0) this.t.slice(t0).forEach(t => { t.v.reverse(); t.c = [...t.c].reverse(); t.n.negate(); }); // 열린 면은 첫 삼각형이 out 을 보게 뒤집는다
    if (cap0) cap(R[0], 0); if (cap1) cap(R.at(-1), 1);
    return this;
  }
  ring(r, y, n, ph = 0) { return Array.from({ length: n }, (_, i) => { const a = (i + ph) / n * 2 * Math.PI; return [r * Math.cos(a), y, r * Math.sin(a)]; }); }
  // 모서리 둥근 사각 고리: 모서리마다 n+1 점
  rr(w, d, r, y, n = 1, cx = 0, cz = 0) {
    const o = []; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) if (!n) o.push([cx + sx * w / 2, y, cz + sz * d / 2]); else for (let i = 0; i <= n; i++) { const a = (a0 + i / n) * Math.PI / 2; o.push([cx + sx * (w / 2 - r) + r * Math.cos(a), y, cz + sz * (d / 2 - r) + r * Math.sin(a)]); }
    return o;
  }
  // [r, y, 색?] 단면을 돌린다. 겉을 아래에서 위로, 안을 위에서 아래로 이으면 그릇이 된다. smooth 면 색도 점 사이에서 이어진다
  lathe(P, n, o = {}) {
    const ph = o.ph || 0, grad = o.smooth && P.map(p => p[2] || this.c), cols = P.some(p => p[2]) ? P.slice(1).map(p => p[2] || this.c) : undefined;
    let Q = P, lo = 0, hi = 0; if (P[0][0] < 1e-6) { lo = P[0][1]; Q = Q.slice(1); lo = [lo]; } if (P.at(-1)[0] < 1e-6) { hi = [P.at(-1)[1]]; Q = Q.slice(0, -1); }
    const R = Q.map(p => this.ring(p[0], p[1], n, ph)), C = cols && (lo ? cols.slice(1) : cols); this.loft(R, { ...o, grad: grad && (lo ? grad.slice(1) : grad), cols: C && C.length ? C : undefined });
    for (let j = 0; j < n; j++) { const k = (j + 1) % n; if (lo) this.tri([0, lo[0], 0], R[0][j], R[0][k], cols?.[0]); if (hi) this.tri([0, hi[0], 0], R.at(-1)[k], R.at(-1)[j], grad ? [grad.at(-1), grad.at(-2), grad.at(-2)] : cols?.at(-1)); }
    return this;
  }
  // 점들을 따라가는 관. r 은 수 하나나 점마다 하나
  tube(P, r, n, { cap = 0, closed = 0, up } = {}) {
    P = P.map(vec); const m = P.length, R = []; let u = up && vec(up);
    for (let i = 0; i < m; i++) {
      const a = P[closed ? (i + m - 1) % m : Math.max(0, i - 1)], b = P[closed ? (i + 1) % m : Math.min(m - 1, i + 1)], t = b.clone().sub(a).normalize();
      const d0 = P[i].clone().sub(a), d1 = b.clone().sub(P[i]), k = d0.length() && d1.length() ? 1 / Math.max(.5, Math.sqrt((1 + d0.normalize().dot(d1.normalize())) / 2)) : 1;
      if (!u || Math.abs(u.dot(t)) > .98) u = Math.abs(t.y) < .9 ? V(0, 1, 0) : V(0, 0, 1);
      const s = t.clone().cross(u).normalize(); u = s.clone().cross(t).normalize(); const q = (r[i] ?? r) * (n < 6 ? 1.08 : 1), bend = d1.clone().sub(d0).normalize();
      R.push(Array.from({ length: n }, (_, j) => { const g = (j + .5) / n * 2 * Math.PI, w = s.clone().multiplyScalar(Math.cos(g) * q).addScaledVector(u, Math.sin(g) * q); if (k > 1.001) w.addScaledVector(bend, w.dot(bend) * (k - 1)); return P[i].clone().add(w); }));
    }
    if (closed) R.push(R[0]);
    const old = this.crease; this.crease = n < 5 ? 50 : 65; this.loft(R, { cap0: cap, cap1: cap }); this.crease = old; return this;
  }
  // 원통: a 에서 b 까지
  rod(a, b, r, n, cap = 1) { return this.tube([a, b], r, n, { cap }); }
  // 네 귀(왼아래, 오른아래, 오른위, 왼위, 겉에서 본 순서)로 만든 판. holes 는 [u0,v0,u1,v1] 비율, t 두께(안쪽으로)
  wall(c, t, holes = [], { inner = 1, reveal = 1, both = 0 } = {}) {
    const [a, b, d, e] = c.map(vec), P = (u, v, k = 0) => a.clone().lerp(b, u).lerp(e.clone().lerp(d, u), v).addScaledVector(N, -k);
    const N = b.clone().sub(a).cross(e.clone().sub(a)).normalize(), old = this.crease; this.crease = 10;
    const us = [...new Set([0, 1, ...holes.flatMap(h => [h[0], h[2]])])].sort((x, y) => x - y), vs = [...new Set([0, 1, ...holes.flatMap(h => [h[1], h[3]])])].sort((x, y) => x - y);
    const open = (i, j) => { const u = (us[i] + us[i + 1]) / 2, v = (vs[j] + vs[j + 1]) / 2; return !holes.some(h => u > h[0] && u < h[2] && v > h[1] && v < h[3]); };
    const nu = us.length - 1, nv = vs.length - 1, done = new Set(), cells = [];
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) if (open(i, j) && !done.has(i + j * nu)) { // 붙은 칸을 합친다
      let i1 = i; while (i1 + 1 < nu && open(i1 + 1, j) && !done.has(i1 + 1 + j * nu)) i1++;
      let j1 = j; grow: while (j1 + 1 < nv) { for (let k = i; k <= i1; k++) if (!open(k, j1 + 1) || done.has(k + (j1 + 1) * nu)) break grow; j1++; }
      for (let y = j; y <= j1; y++) for (let x = i; x <= i1; x++) done.add(x + y * nu);
      cells.push([us[i], vs[j], us[i1 + 1], vs[j1 + 1]]);
    }
    this.part++; for (const [u, v, x, y] of cells) this.quad(P(u, v), P(x, v), P(x, y), P(u, y));
    if (inner || both) { this.part++; for (const [u, v, x, y] of cells) this.quad(P(u, v, t), P(u, y, t), P(x, y, t), P(x, v, t)); }
    if (reveal && t) for (const [u, v, x, y] of holes) { this.part++; const q = [[u, v], [x, v], [x, y], [u, y]]; for (let i = 0; i < 4; i++) { const [f, g] = q[i], [h, k] = q[(i + 1) % 4]; if (f === h && (f === 0 || f === 1) || g === k && (g === 0 || g === 1)) continue; this.quad(P(f, g), P(h, k), P(h, k, t), P(f, g, t)); } }
    this.crease = old; return this;
  }
  // 글자: o 왼위 구석, u 오른쪽 단위벡터, v 위쪽 단위벡터, h 글자 높이, w 획 굵기 비율. align 0.5 면 o 가 위 가운데
  text(s, o, u, v, h, { w = .13, align = 0, lift = .004, sx = 1 } = {}) {
    u = vec(u); v = vec(v); const N = u.clone().cross(v), G = [...s].map(glyph), W = G.reduce((a, g) => a + g[0], 0) * h * sx; let x0 = -W * align; this.part++;
    const O = vec(o).addScaledVector(N, lift), P = (x, y) => O.clone().addScaledVector(u, x).addScaledVector(v, -y), ao = this.ao; this.ao = 0;
    for (const [gw, S] of G) {
      for (const [ax, ay, bx, by] of S) {
        const A = [x0 + ax * h * sx, ay * h], B = [x0 + bx * h * sx, by * h], L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, e = w * h / 2, dx = (B[0] - A[0]) / L * e, dy = (B[1] - A[1]) / L * e;
        this.quad(P(A[0] - dx + dy, A[1] - dy - dx), P(A[0] - dx - dy, A[1] - dy + dx), P(B[0] + dx - dy, B[1] + dy + dx), P(B[0] + dx + dy, B[1] + dy - dx));
      }
      x0 += gw * h * sx;
    }
    this.ao = ao; return W;
  }
  // 과일, 채소 알: 아래는 보이지 않으니 위쪽만
  ball(x, y, z, r, c, { sq = 1, n = this.lv(4, 5, 6), ph = 0, low = -.35 } = {}) {
    const old = this.crease; this.crease = 80; this.col(c);
    const P = [[1, low * .6], [.8, .6], [0, 1]];
    this.at([x, y, z], [0, ph, 0], () => this.lathe(P.map(([a, b]) => [a * r, b * r * sq]), n)); this.crease = old; return this;
  }
  get tris() { return this.t.length; }

  bounds() { const b = new THREE.Box3(); for (const t of this.t) for (const v of t.v) b.expandByPoint(v); return b; }

  // 정점 음영: 자기 형상과 바닥에 얼마나 가려지는지. 뒷면에 닿은 빛줄기는 다른 부품 속에서 나온 것이라 세지 않는다
  bake({ ao = .6, reach, ground = 0, rays = 40 } = {}) {
    const T = this.t, size = this.bounds().getSize(V(0, 0, 0)).length(), far = reach || size * .22, key = v => `${Math.round(v.x * 2e4)},${Math.round(v.y * 2e4)},${Math.round(v.z * 2e4)}`;
    const at = new Map(); T.forEach((t, i) => { t.u = t.n.clone().normalize(); t.k = t.v.map(key); t.k.forEach(k => { const q = t.part + '|' + k; at.has(q) ? at.get(q).push(i) : at.set(q, [i]); }); });
    const dirs = Array.from({ length: rays }, (_, i) => { const z = Math.sqrt((i + .5) / rays), a = i * 2.399963, s = Math.sqrt(1 - z * z); return [s * Math.cos(a), s * Math.sin(a), z]; });
    const E = T.map(t => { const [a, b, c] = t.v; return [a.x, a.y, a.z, b.x - a.x, b.y - a.y, b.z - a.z, c.x - a.x, c.y - a.y, c.z - a.z, t.u.x, t.u.y, t.u.z, Math.min(a.x, b.x, c.x), Math.min(a.y, b.y, c.y), Math.min(a.z, b.z, c.z), Math.max(a.x, b.x, c.x), Math.max(a.y, b.y, c.y), Math.max(a.z, b.z, c.z)]; });
    // 상자 나무: 빛줄기가 지나는 상자 안의 삼각형만 본다
    const tree = ids => {
      const lo = [0, 1, 2].map(a => Math.min(...ids.map(i => E[i][12 + a]))), up = [0, 1, 2].map(a => Math.max(...ids.map(i => E[i][15 + a])));
      if (ids.length <= 6) return { lo, up, ids };
      const ax = [0, 1, 2].reduce((m, a) => up[a] - lo[a] > up[m] - lo[m] ? a : m, 0), o = ids.slice().sort((p, q) => E[p][12 + ax] + E[p][15 + ax] - E[q][12 + ax] - E[q][15 + ax]), h = o.length >> 1;
      return { lo, up, a: tree(o.slice(0, h)), b: tree(o.slice(h)) };
    }, root = tree(E.map((_, i) => i)), stack = [];
    const pos = [], nor = [], col = [], idx = [], seen = new Map(), eps = size * 4e-4;
    const shade = (p, n, center) => {
      // 모서리에서 옆면에 바로 닿지 않게 삼각형 안쪽으로 조금 당긴다
      const o = p.clone().lerp(center, .06).addScaledVector(n, eps);
      const t = Math.abs(n.y) < .9 ? V(0, 1, 0).cross(n).normalize() : V(1, 0, 0).cross(n).normalize(), b = n.clone().cross(t); let occ = 0;
      for (const [x, y, z] of dirs) {
        const dx = t.x * x + b.x * y + n.x * z, dy = t.y * x + b.y * y + n.y * z, dz = t.z * x + b.z * y + n.z * z; let d = far;
        if (ground !== null && dy < 0) { const h = (ground - o.y) / dy; if (h > 0 && h < d) d = h + (far - h) * .35; }
        const rx = 1 / (dx || 1e-12), ry = 1 / (dy || 1e-12), rz = 1 / (dz || 1e-12); stack.length = 0; stack.push(root);
        while (stack.length) {
          const q = stack.pop(), x0 = (q.lo[0] - o.x) * rx, x1 = (q.up[0] - o.x) * rx, y0 = (q.lo[1] - o.y) * ry, y1 = (q.up[1] - o.y) * ry, z0 = (q.lo[2] - o.z) * rz, z1 = (q.up[2] - o.z) * rz;
          const t0 = Math.max(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), 0), t1 = Math.min(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1), d); if (t0 > t1 + 1e-9) continue;
          if (!q.ids) { stack.push(q.a, q.b); continue; }
          for (const id of q.ids) { const e = E[id];
          const [ax, ay, az, ux, uy, uz, vx, vy, vz, nx, ny, nz] = e; if (nx * dx + ny * dy + nz * dz >= 0) continue;
          const px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, det = ux * px + uy * py + uz * pz; if (det < 1e-14) continue;
          const sx = o.x - ax, sy = o.y - ay, sz = o.z - az, u = (sx * px + sy * py + sz * pz) / det; if (u < 0 || u > 1) continue;
          const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (dx * qx + dy * qy + dz * qz) / det; if (v < 0 || u + v > 1) continue;
          const h = (vx * qx + vy * qy + vz * qz) / det; if (h > 0 && h < d) d = h;
        } }
        occ += 1 - d / far;
      }
      return occ / rays;
    };
    T.forEach(t => {
      const cen = t.v[0].clone().add(t.v[1]).add(t.v[2]).divideScalar(3), cs = Math.cos(t.cr * Math.PI / 180), q = t.v.map((p, k) => {
        const n = V(0, 0, 0); for (const i of at.get(t.part + '|' + t.k[k])) { const o = T[i]; if (o === t || o.u.dot(t.u) >= cs) { const j = o.k.indexOf(t.k[k]), e1 = o.v[(j + 1) % 3].clone().sub(o.v[j]), e2 = o.v[(j + 2) % 3].clone().sub(o.v[j]); n.addScaledVector(o.u, e1.angleTo(e2) || 0); } }
        n.normalize(); const c = t.c[k], id = t.k[k] + '|' + [n.x, n.y, n.z].map(v => Math.round(v * 200)).join() + '|' + c.map(v => Math.round(v * 1e4)).join() + '|' + t.ao;
        let i = seen.get(id); if (i == null) { seen.set(id, i = pos.length / 3); pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); const s = t.ao ? 1 - ao * t.ao * shade(p, n, cen) : 1; col.push(...c.map(v => v * s)); }
        return i;
      });
      if (q[0] !== q[1] && q[1] !== q[2] && q[0] !== q[2]) idx.push(...q);
    });
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), col: new Float32Array(col), idx: new Uint16Array(idx) };
  }
}

export function glb(g, name, { rough = .7, metal = 0, generator = 'sculpt.mjs' } = {}) {
  const n = g.pos.length / 3; if (n > 65535) throw Error(`${name}: too many vertices`);
  const c16 = new Uint16Array(n * 4).map((_, i) => i % 4 === 3 ? 65535 : Math.round(Math.min(1, Math.max(0, g.col[(i >> 2) * 3 + i % 4])) * 65535));
  const parts = [g.pos, g.nor, c16, g.idx].map(a => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength); return b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - b.length % 4)]) : b; });
  let o = 0; const views = parts.map((b, i) => { const v = { buffer: 0, byteOffset: o, byteLength: [g.pos, g.nor, c16, g.idx][i].byteLength, target: i < 3 ? 34962 : 34963 }; o += b.length; return v; });
  const lim = f => [0, 1, 2].map(k => { let m = g.pos[k]; for (let i = k; i < g.pos.length; i += 3) m = f(m, g.pos[i]); return m; });
  const json = {
    asset: { version: '2.0', generator }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: 'Asset', extras: { provenance: 'illustrative' } }],
    meshes: [{ name: 'Asset', primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, indices: 3, material: 0 }] }],
    materials: [{ name: 'AssetPBR', pbrMetallicRoughness: { metallicFactor: metal, roughnessFactor: rough } }], buffers: [{ byteLength: o }], bufferViews: views,
    accessors: [{ bufferView: 0, componentType: 5126, count: n, type: 'VEC3', min: lim(Math.min), max: lim(Math.max) }, { bufferView: 1, componentType: 5126, count: n, type: 'VEC3' }, { bufferView: 2, componentType: 5123, normalized: true, count: n, type: 'VEC4' }, { bufferView: 3, componentType: 5123, count: g.idx.length, type: 'SCALAR' }],
  };
  let j = Buffer.from(JSON.stringify(json)); if (j.length % 4) j = Buffer.concat([j, Buffer.alloc(4 - j.length % 4, 32)]);
  const bin = Buffer.concat(parts), h = Buffer.alloc(20); h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + j.length + bin.length, 8); h.writeUInt32LE(j.length, 12); h.writeUInt32LE(0x4e4f534a, 16);
  const h2 = Buffer.alloc(8); h2.writeUInt32LE(bin.length, 0); h2.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([h, j, h2, bin]);
}
