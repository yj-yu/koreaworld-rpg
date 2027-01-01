// 시설 소품(놀이터, 운동장, 주유소 등) 모델을 만드는 작은 도형 도구. 정점색 한 메시, 텍스처 없음.
// 좌표는 미터, y가 위. 면은 바깥에서 볼 때 반시계. 색은 '#rrggbb'(sRGB)로 받아 선형으로 저장한다.
import { ShapeUtils, Vector2 } from 'three';

const lin = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const cache = new Map();
export const rgb = c => {
  if (Array.isArray(c)) return c;
  if (!cache.has(c)) cache.set(c, [1, 3, 5].map(i => lin(parseInt(c.slice(i, i + 2), 16) / 255)));
  return cache.get(c);
};
export const mul = (c, k) => rgb(c).map(v => v * k);
export const mix = (a, b, t) => { a = rgb(a); b = rgb(b); return a.map((v, i) => v + (b[i] - v) * t); };

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export class Kit {
  P = []; N = []; C = []; I = []; open = []; M = null; noAO = false; flat = false;

  // 자리 옮기기: at([x, y, z], { ry, s }, () => ...)
  at(t, { ry = 0, s = [1, 1, 1] } = {}, fn) {
    const c = Math.cos(ry), n = Math.sin(ry), prev = this.M;
    const pt = p => { const x = p[0] * s[0], z = p[2] * s[2]; const q = [x * c + z * n + t[0], p[1] * s[1] + t[1], z * c - x * n + t[2]]; return prev ? prev.pt(q) : q; };
    const nr = p => { const x = p[0] / s[0], z = p[2] / s[2]; const q = unit([x * c + z * n, p[1] / s[1], z * c - x * n]); return prev ? prev.nr(q) : q; };
    this.M = { pt, nr }; fn(); this.M = prev;
  }
  vert(p, n, c) {
    if (this.M) { p = this.M.pt(p); n = this.M.nr(n); }
    this.P.push(...p); this.N.push(...n); this.C.push(...rgb(c)); this.open.push(this.noAO ? 1 : this.flat ? 2 : 0);
    return this.P.length / 3 - 1;
  }
  // 평면 볼록 다각형. c는 색 하나나 꼭짓점마다 색
  poly(pts, c, nrm) {
    const n = nrm || unit(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])));
    const many = Array.isArray(c) && typeof c[0] !== 'number';
    const v = pts.map((p, i) => this.vert(p, n, many ? c[i] : c));
    for (let i = 2; i < v.length; i++) this.I.push(v[0], v[i - 1], v[i]);
  }
  quad(a, b, c, d, col) { this.poly([a, b, c, d], col); }
  // 앞뒤 양면
  sheet(a, b, c, d, col, back = col) { this.poly([a, b, c, d], col); this.poly([d, c, b, a], back); }
  tri(a, b, c) { this.I.push(a, b, c); }

  // 축 정렬 상자. skip: 't','b','n'(-z),'s'(+z),'w'(-x),'e'(+x). top: 윗면 색. ch: 윗모서리 모따기
  box(x0, y0, z0, x1, y1, z1, col, { skip = 'b', top = col, ch = 0 } = {}) {
    const h = y1 - ch, X0 = x0 + ch, X1 = x1 - ch, Z0 = z0 + ch, Z1 = z1 - ch, has = k => !skip.includes(k);
    if (has('t')) this.quad([X0, y1, Z0], [X0, y1, Z1], [X1, y1, Z1], [X1, y1, Z0], top);
    if (has('b')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], col);
    if (has('s')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, h, z1], [x0, h, z1], col);
    if (has('n')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, h, z0], [x1, h, z0], col);
    if (has('e')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, h, z0], [x1, h, z1], col);
    if (has('w')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, h, z1], [x0, h, z0], col);
    if (!ch) return;
    this.quad([x0, h, z1], [x1, h, z1], [X1, y1, Z1], [X0, y1, Z1], top);
    this.quad([x1, h, z0], [x0, h, z0], [X0, y1, Z0], [X1, y1, Z0], top);
    this.quad([x1, h, z1], [x1, h, z0], [X1, y1, Z0], [X1, y1, Z1], top);
    this.quad([x0, h, z0], [x0, h, z1], [X0, y1, Z1], [X0, y1, Z0], top);
  }
  // 위아래 크기가 다른 네모 기둥(중심 0,0)
  taper(hx0, hz0, y0, hx1, hz1, y1, col, { top = null, bottom = null } = {}) {
    const a = [[-hx0, y0, hz0], [hx0, y0, hz0], [hx0, y0, -hz0], [-hx0, y0, -hz0]], b = [[-hx1, y1, hz1], [hx1, y1, hz1], [hx1, y1, -hz1], [-hx1, y1, -hz1]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; if (hx1 || hz1) this.quad(a[i], a[j], b[j], b[i], col); else this.poly([a[i], a[j], b[i]], col); }
    if (top) this.quad(...b, top);
    if (bottom) this.quad(a[3], a[2], a[1], a[0], bottom);
  }
  // 두 점을 잇는 네모 막대. w: 옆 폭, h: 두께(가운데 기준)
  bar(a, b, w, h, col, caps = true) {
    const d = unit(sub(b, a)), up = Math.abs(d[1]) > .99 ? [1, 0, 0] : [0, 1, 0], s = unit(cross(d, up)), u = cross(s, d);
    const ring = p => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => add(add(p, s, i * w / 2), u, j * h / 2));
    const A = ring(a), B = ring(b);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(A[i], B[i], B[j], A[j], col); }
    if (caps) { this.quad(...A, col); this.quad(B[3], B[2], B[1], B[0], col); }
  }
  // 점들을 잇는 둥근 관(n각)
  tube(pts, r, n, col, { caps = false, closed = false, phase = 0 } = {}) {
    const m = pts.length, R = i => Array.isArray(r) ? r[i] : r;
    let s = null; const rings = [];
    for (let i = 0; i < m; i++) {
      const p0 = pts[closed ? (i + m - 1) % m : Math.max(0, i - 1)], p1 = pts[closed ? (i + 1) % m : Math.min(m - 1, i + 1)];
      const d = unit(sub(p1, p0));
      if (!s) s = unit(cross(d, Math.abs(d[1]) > .95 ? [1, 0, 0] : [0, 1, 0]));
      s = unit(add(s, d, -dot(s, d)));
      const u = cross(s, d), ring = [];
      for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + phase, q = add(add([0, 0, 0], s, Math.cos(a)), u, Math.sin(a)); ring.push([add(pts[i], q, R(i)), q]); }
      rings.push(ring);
    }
    const idx = rings.map(g => g.map(([p, q]) => this.vert(p, q, col)));
    for (let i = 0; i < (closed ? m : m - 1); i++) { const A = idx[i], B = idx[(i + 1) % m]; for (let k = 0; k < n; k++) { const j = (k + 1) % n; this.tri(A[k], B[j], A[j]); this.tri(A[k], B[k], B[j]); } }
    if (caps && !closed) { this.poly(rings[0].map(v => v[0]), col); this.poly(rings[m - 1].map(v => v[0]).reverse(), col); }
  }
  // 세로축 회전체. prof: [[r, y, 색?]...] 아래에서 위로 바깥면. smooth: 둘레 방향만 부드럽게
  lathe(prof, n, col, { cx = 0, cz = 0, phase = 0, flip = false, sx = 1, sz = 1 } = {}) {
    for (let i = 0; i + 1 < prof.length; i++) {
      const [r0, y0, c0 = col] = prof[i], [r1, y1] = prof[i + 1], nr = y1 - y0, ny = r0 - r1, l = Math.hypot(nr, ny) || 1, f = flip ? -1 : 1, ids = [];
      for (let k = 0; k <= n; k++) {
        const a = k / n * Math.PI * 2 + phase, c = Math.cos(a), s = Math.sin(a), nn = [c * nr / l * f, ny / l * f, s * nr / l * f];
        ids.push([this.vert([cx + c * r0 * sx, y0, cz + s * r0 * sz], nn, c0), this.vert([cx + c * r1 * sx, y1, cz + s * r1 * sz], nn, c0)]);
      }
      for (let k = 0; k < n; k++) {
        const [a, b] = ids[k], [c, d] = ids[k + 1];
        if (r0 > 1e-6) flip ? this.tri(a, c, d) : this.tri(a, d, c);
        if (r1 > 1e-6) flip ? this.tri(a, d, b) : this.tri(a, b, d);
      }
    }
  }
  // 닫힌 단면을 길(점 목록, x 고정 평면 가정)을 따라 훑는다. sec: [[옆, 위]...]
  sweep(path, sec, col, { caps = true, side = [1, 0, 0] } = {}) {
    const rings = path.map((p, i) => { const d = unit(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)])), u = unit(cross(side, d)), up = u[1] < 0 ? u.map(v => -v) : u; return sec.map(([a, b]) => add(add(p, side, a), up, b)); });
    const area = sec.reduce((s, p, i) => { const q = sec[(i + 1) % sec.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
    const d0 = unit(sub(path[1], path[0])), upv = unit(cross(side, d0)), fwd = (upv[1] < 0 ? -1 : 1) * Math.sign(area) < 0;
    for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < sec.length; k++) {
      const j = (k + 1) % sec.length, q = [rings[i][k], rings[i][j], rings[i + 1][j], rings[i + 1][k]];
      this.poly(fwd ? q : q.reverse(), col);
    }
    if (caps) { const flat = this.capFaces(sec); for (const [ring, back] of [[rings[0], fwd], [rings.at(-1), !fwd]]) for (const t of flat) { const q = t.map(k => ring[k]); this.poly(back === (area > 0) ? q.reverse() : q, col); } }
  }
  capFaces(sec, holes = []) { return ShapeUtils.triangulateShape(sec.map(p => new Vector2(...p)), holes.map(h => h.map(p => new Vector2(...p)))); }
  // 평면 도형을 두께만큼 밀어낸 판. plane: 'xy'(두께 z) 또는 'zy'(두께 x). 오목한 모양과 구멍 가능
  plate(shape, d0, d1, col, { plane = 'xy', holes = [], edge = col, rim = true, back = true } = {}) {
    const ccw = a => ShapeUtils.area(a.map(p => new Vector2(...p))) < 0 ? [...a].reverse() : a, S = ccw(shape), H = holes.map(h => ccw(h).slice().reverse());
    const put = plane === 'xy' ? (p, d) => [p[0], p[1], d] : (p, d) => [d, p[1], -p[0]];
    const all = [S, ...H].flat(), n1 = plane === 'xy' ? [0, 0, 1] : [1, 0, 0], n0 = n1.map(v => -v);
    const was = this.flat; this.flat = true; // 판은 삼각형이 길쭉해 구석 그늘이 얼룩져 보인다
    const faces = this.capFaces(S, H), hi = all.map(p => this.vert(put(p, d1), n1, col));
    for (const [a, b, c] of faces) this.tri(hi[a], hi[b], hi[c]);
    if (back) { const lo = all.map(p => this.vert(put(p, d0), n0, col)); for (const [a, b, c] of faces) this.tri(lo[a], lo[c], lo[b]); }
    this.flat = was;
    if (rim) for (const loop of [S, ...H]) loop.forEach((p, i) => { const q = loop[(i + 1) % loop.length]; this.quad(put(p, d0), put(q, d0), put(q, d1), put(p, d1), edge); });
  }
  // 바닥에 깔린 면은 스스로 어두워지지 않고 위에 선 것만 가린다(성긴 꼭짓점 사이로 얼룩이 번지지 않게)
  onFloor(fn) { const f = this.flat; this.flat = true; fn(); this.flat = f; }
  // 바닥 선(이어진 띠). closed면 고리
  line(pts, w, y, col, { closed = false } = {}) {
    this.onFloor(() => {
      const m = pts.length, L = [], R = [];
      for (let i = 0; i < m; i++) {
        const p = pts[i], a = closed || i ? pts[(i + m - 1) % m] : null, b = closed || i < m - 1 ? pts[(i + 1) % m] : null;
        const d0 = a && unit([p[0] - a[0], 0, p[1] - a[1]]), d1 = b && unit([b[0] - p[0], 0, b[1] - p[1]]), u = d0 || d1, v = d1 || d0;
        const t = unit(add(u, v)), k = w / 2 / Math.max(.5, dot(t, u)), nx = -t[2] * k, nz = t[0] * k;
        L.push(this.vert([p[0] - nx, y, p[1] - nz], [0, 1, 0], col)); R.push(this.vert([p[0] + nx, y, p[1] + nz], [0, 1, 0], col));
      }
      for (let i = 0; i < (closed ? m : m - 1); i++) { const j = (i + 1) % m; this.tri(L[i], R[i], R[j]); this.tri(L[i], R[j], L[j]); }
    });
  }
  // 바닥 다각형(볼록, [x, z] 목록, 감긴 방향은 알아서)
  floor(pts, y, col) {
    this.onFloor(() => {
      const s = pts.reduce((v, p, i) => { const q = pts[(i + 1) % pts.length]; return v + p[0] * q[1] - q[0] * p[1]; }, 0);
      this.poly((s > 0 ? [...pts].reverse() : pts).map(p => [p[0], y, p[1]]), col, [0, 1, 0]);
    });
  }
  rect(x0, z0, x1, z1, y, col) { this.quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], col); }
  // 색이 자리마다 조금씩 다른 바닥판
  ground(hx, hz, nx, nz, y, colAt) {
    this.onFloor(() => {
      const at = (i, j) => [i / nx * 2 * hx - hx, y, j / nz * 2 * hz - hz], id = [];
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const p = at(i, j); id.push(this.vert(p, [0, 1, 0], colAt(p[0], p[2]))); }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; this.tri(id[a], id[b], id[b + 1]); this.tri(id[a], id[b + 1], id[a + 1]); }
    });
  }
  // 경사를 덮는 치마
  skirt(hx, hz, y0, y1, col) { this.box(-hx, y0, -hz, hx, y1, hz, col, { skip: 'tb' }); }

  // 구석을 어둡게: 정점마다 반구로 짧은 광선을 쏘아 가려진 만큼 색을 낮춘다
  occlude({ far = .9, min = .5, rays = 40 } = {}) {
    const { P, N, C, I } = this, T = [], cell = far, grid = new Map();
    const key = (a, b, c) => a * 73856093 ^ b * 19349663 ^ c * 83492791;
    for (let t = 0; t < I.length; t += 3) {
      const v = [0, 1, 2].map(k => P.slice(I[t + k] * 3, I[t + k] * 3 + 3)), lo = [0, 1, 2].map(k => Math.min(v[0][k], v[1][k], v[2][k])), hi = [0, 1, 2].map(k => Math.max(v[0][k], v[1][k], v[2][k]));
      if (this.open[I[t]] === 1) continue;
      T.push([v[0], sub(v[1], v[0]), sub(v[2], v[0]), lo, hi]);
    }
    const near = p => { const k = key(...p.map(v => Math.floor(v / cell))); if (!grid.has(k)) { const b = p.map(v => Math.floor(v / cell) * cell); grid.set(k, T.filter(t => [0, 1, 2].every(a => t[3][a] <= b[a] + cell + far && t[4][a] >= b[a] - far))); } return grid.get(k); };
    const dirs = Array.from({ length: rays * 2 }, (_, i) => { const y = 1 - (i + .5) / rays, r = Math.sqrt(1 - y * y), a = i * 2.399963; return [r * Math.cos(a), y, r * Math.sin(a)]; });
    const memo = new Map();
    for (let i = 0; i < P.length / 3; i++) {
      if (this.open[i]) continue;
      const n = N.slice(i * 3, i * 3 + 3), p = P.slice(i * 3, i * 3 + 3), k = [...p, ...n].map(v => v.toFixed(3)).join();
      let f = memo.get(k);
      if (f === undefined) {
        const o = add(p, n, .012), list = near(o); let s = 0, w = 0;
        for (const d of dirs) {
          const c = dot(d, n); if (c < .08) continue; w += c;
          let best = far;
          for (const [a, e1, e2] of list) {
            const h = cross(d, e2), det = dot(e1, h); if (Math.abs(det) < 1e-9) continue;
            const q = sub(o, a), u = dot(q, h) / det; if (u < 0 || u > 1) continue;
            const r = cross(q, e1), v = dot(d, r) / det; if (v < 0 || u + v > 1) continue;
            const t = dot(e2, r) / det; if (t > 1e-4 && t < best) best = t;
          }
          s += c * (1 - best / far);
        }
        memo.set(k, f = Math.max(min, 1 - s / w * .85));
      }
      for (let a = 0; a < 3; a++) C[i * 3 + a] *= f;
    }
  }
  get tris() { return this.I.length / 3; }
}

export const circle = (n, r, cx = 0, cz = 0, a0 = 0, a1 = Math.PI * 2) => { const full = Math.abs(a1 - a0 - Math.PI * 2) < 1e-6; return Array.from({ length: n + (full ? 0 : 1) }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; }); };
// 부드러운 얼룩(-1..1)
const h2 = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
export const blot = (x, z, size) => { x /= size; z /= size; const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v); return (h2(i, j) * (1 - s) + h2(i + 1, j) * s) * (1 - t) + (h2(i, j + 1) * (1 - s) + h2(i + 1, j + 1) * s) * t; };
