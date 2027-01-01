// 승용차 외판 도구. 차체를 촘촘한 격자 곡면으로 만들고, 문, 창, 등화, 흡기구 윤곽을 그 곡면에서 바로 잘라 낸다.
// 자른 조각은 안으로 밀어 넣고 옆벽을 세우므로 유리, 등, 틈이 차체에서 떠 보이지 않는다. 단위 m, 바닥 y=0, 앞 +Z.
import * as THREE from 'three';
import { simplify } from './lighten.js';

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

// 단조 3차 보간: 제어점 사이에서 넘치지 않아 옆모습 선이 출렁이지 않는다.
export function curve(points) {
  if (typeof points === 'number') return () => points;
  const n = points.length, x = points.map(p => p[0]), y = points.map(p => p[1]), h = [], d = [], m = [];
  for (let i = 0; i < n - 1; i++) { h[i] = x[i + 1] - x[i]; d[i] = (y[i + 1] - y[i]) / h[i]; }
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1];
    m[i] = d[i - 1] * d[i] <= 0 ? 0 : (a + b) / (a / d[i - 1] + b / d[i]);
  }
  return v => {
    if (v <= x[0]) return y[0];
    if (v >= x[n - 1]) return y[n - 1];
    let i = 0; while (v > x[i + 1]) i++;
    const t = (v - x[i]) / h[i], u = t * t, w = u * t;
    return y[i] * (2 * w - 3 * u + 1) + h[i] * m[i] * (w - 2 * u + t) + y[i + 1] * (3 * u - 2 * w) + h[i] * m[i + 1] * (w - u);
  };
}

// 꺾은선: 평평한 판으로 된 차에 쓴다.
export function line(points) {
  if (typeof points === 'number') return () => points;
  return v => {
    if (v <= points[0][0]) return points[0][1];
    for (let i = 1; i < points.length; i++) if (v <= points[i][0]) return mix(points[i - 1][1], points[i][1], (v - points[i - 1][0]) / (points[i][0] - points[i - 1][0]));
    return points.at(-1)[1];
  };
}
// 다각형 모서리를 둥글린다. r은 하나이거나 꼭짓점별 목록.
export function round(poly, r, seg = 4) {
  const out = [], n = poly.length;
  poly.forEach((p, i) => {
    const a = poly[(i + n - 1) % n], b = poly[(i + 1) % n], k = Array.isArray(r) ? r[i] : r;
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), q = Math.min(k, la * .48, lb * .48);
    if (q < 1e-4) { out.push(p); return; }
    const s = [mix(p[0], a[0], q / la), mix(p[1], a[1], q / la)], e = [mix(p[0], b[0], q / lb), mix(p[1], b[1], q / lb)];
    for (let j = 0; j <= seg; j++) {
      const t = j / seg, u = 1 - t;
      out.push([u * u * s[0] + 2 * u * t * p[0] + t * t * e[0], u * u * s[1] + 2 * u * t * p[1] + t * t * e[1]]);
    }
  });
  return out;
}
// 꺾은선을 폭 w의 띠 다각형으로 바꾼다.
export function band(line, w) {
  const side = k => line.map((p, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const q = typeof w === 'function' ? w(i / (line.length - 1)) : w;
    return [p[0] - dy / l * k * q / 2, p[1] + dx / l * k * q / 2];
  });
  return [...side(1), ...side(-1).reverse()];
}
const inside = (poly, x, y) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[j];
    if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) c = !c;
  }
  return c;
};

// 색인 삼각형 곡면. v: {p, n, q(곡면 매개변수), g(격자 눈금)}, t: [a, b, c, part, mat]
// folds: 철판이 꺾이는 선 [눈금 축(0 좌우, 1 높이), 눈금 값, 면 이름들]. 선의 양쪽이 서로 다른 법선(v.up, v.dn)을 가져 모서리가 또렷하다.
export class Skin {
  constructor() { this.v = []; this.t = []; }
  // point(a, b, c)는 둥근 상자의 매개변수를 실제 위치로 옮긴다. faces: 어느 면을 만들지와 격자 눈금
  static box(point, { a, b, front, rear, core, folds = [] }) {
    const s = new Skin(); s.folds = folds;
    const seen = new Map();
    const at = (i, j, k) => {
      const key = i + ',' + j + ',' + k; let id = seen.get(key);
      if (id === undefined) { seen.set(key, id = s.v.length); const r = point(i, j, k); s.v.push({ p: r.p, q: r.q, g: [i, j, k] }); }
      return id;
    };
    const c = [...rear, ...core, ...front];
    const face = (us, vs, f, tag) => {
      for (let i = 1; i < us.length; i++) for (let j = 1; j < vs.length; j++) {
        const q = [f(us[i - 1], vs[j - 1]), f(us[i], vs[j - 1]), f(us[i], vs[j]), f(us[i - 1], vs[j])];
        // 짧은 대각선으로 나눠 휜 면의 주름을 줄인다.
        const d = (m, n) => Math.hypot(...sub(s.v[q[m]].p, s.v[q[n]].p));
        const pair = d(0, 2) <= d(1, 3) ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]];
        for (const [x, z, y] of pair) s.t.push([q[x], q[y], q[z], 'body', 'paint', tag]);
      }
    };
    face(c, b, (z, y) => at(2, y, z), 'side');
    face(a, c, (x, z) => at(x, 2, z), 'top');
    face(b, a, (y, x) => at(x, y, 2), 'front');
    face(a, b, (x, y) => at(x, y, -2), 'rear');
    s.normals();
    return s;
  }
  // 삼각형이 꺾임선에 닿으면 [축, 그 선의 위(1) 아래(-1)]
  fold(t, i) {
    const g = this.v[t[i]].g; if (!g) return 0;
    for (const [k, at, tags] of this.folds) if (Math.abs(g[k] - at) < 1e-6 && tags.includes(t[5])) {
      const m = (this.v[t[0]].g[k] + this.v[t[1]].g[k] + this.v[t[2]].g[k]) / 3;
      return m > at ? 1 : -1;
    }
    return 0;
  }
  normal(t, i) { const v = this.v[t[i]], f = v.up && t[5] !== 'in' ? this.fold(t, i) : 0; return f > 0 ? v.up : f < 0 ? v.dn : v.n; }
  normals() {
    for (const v of this.v) { v.n = [0, 0, 0]; v.up = [0, 0, 0]; v.dn = [0, 0, 0]; }
    for (const t of this.t) {
      const T = [this.v[t[0]], this.v[t[1]], this.v[t[2]]], n = cross(sub(T[1].p, T[0].p), sub(T[2].p, T[0].p));
      T.forEach((v, i) => { const f = this.fold(t, i); for (let k = 0; k < 3; k++) { v.n[k] += n[k]; if (f >= 0) v.up[k] += n[k]; if (f <= 0) v.dn[k] += n[k]; } });
    }
    for (const v of this.v) for (const k of ['n', 'up', 'dn']) { if (Math.abs(v.p[0]) < 1e-6) v[k][0] = 0; v[k] = unit(v[k]); }
  }
  split(a, b, t) {
    const A = this.v[a], B = this.v[b];
    const v = { p: lerp3(A.p, B.p, t), n: unit(lerp3(A.n, B.n, t)), q: lerp3(A.q, B.q, t) };
    if (A.g && B.g) Object.assign(v, { g: lerp3(A.g, B.g, t), up: unit(lerp3(A.up, B.up, t)), dn: unit(lerp3(A.dn, B.dn, t)) });
    return this.v.push(v) - 1;
  }
  mid(t, uv) { const s = [0, 0]; for (let k = 0; k < 3; k++) { const q = uv(this.v[t[k]]); s[0] += q[0] / 3; s[1] += q[1] / 3; } return s; }
  // 다각형 윤곽을 따라 모서리를 나누고 안쪽 삼각형에 assign을 부른다. 이웃 삼각형도 같이 나눠 틈이 생기지 않는다.
  cut(uv, poly, pred, assign, snap = .0008) {
    let [x0, y0, x1, y1] = [9e9, 9e9, -9e9, -9e9];
    for (const [x, y] of poly) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const near = [], far = [];
    for (const t of this.t) {
      let ok = pred(t, this);
      if (ok) {
        const q = [0, 1, 2].map(k => uv(this.v[t[k]]));
        ok = Math.min(q[0][0], q[1][0], q[2][0]) <= x1 && Math.max(q[0][0], q[1][0], q[2][0]) >= x0 &&
          Math.min(q[0][1], q[1][1], q[2][1]) <= y1 && Math.max(q[0][1], q[1][1], q[2][1]) >= y0;
      }
      (ok ? near : far).push(t);
    }
    // 선택 밖의 이웃과 맞닿은 모서리도 함께 나눠야 하므로, 나뉜 모서리를 모아 뒤에서 far에도 적용한다.
    const log = [];
    let live = near;
    for (let i = 0; i < poly.length; i++) {
      const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length], dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy);
      if (l < 1e-6) continue;
      const cut = new Map(), dist = new Map(), key = (a, b) => (a < b ? a * 1e6 + b : b * 1e6 + a);
      const D = k => { let d = dist.get(k); if (d === undefined) { const [x, y] = uv(this.v[k]); d = [((x - ax) * dy - (y - ay) * dx) / l, ((x - ax) * dx + (y - ay) * dy) / l]; if (Math.abs(d[0]) < snap) d[0] = 0; dist.set(k, d); } return d; };
      // 선분이 실제로 지나는 삼각형의 모서리만 나눈다. 짧은 변이 많은 둥근 윤곽에서도 조각이 늘지 않는다.
      for (const t of live) {
        const q = [D(t[0]), D(t[1]), D(t[2])], hit = [], es = [];
        for (let k = 0; k < 3; k++) {
          const p = q[k], r = q[(k + 1) % 3];
          if (p[0] === 0) hit.push(p[1]);
          if (p[0] * r[0] < 0) { const u = p[0] / (p[0] - r[0]); hit.push(mix(p[1], r[1], u)); es.push([t[k], t[(k + 1) % 3], u]); }
        }
        if (hit.length < 2 || !es.length || Math.max(...hit) < 1e-5 || Math.min(...hit) > l - 1e-5) continue;
        for (const [m, n, u] of es) if (!cut.has(key(m, n))) { const r = this.split(m, n, u); cut.set(key(m, n), r); log.push([m, n, r]); }
      }
      if (!cut.size) continue;
      const edge = (a, b) => cut.get(key(a, b)) ?? -1;
      const next = [];
      for (const t of live) {
        const e = [edge(t[0], t[1]), edge(t[1], t[2]), edge(t[2], t[0])], n = (e[0] >= 0) + (e[1] >= 0) + (e[2] >= 0);
        subdivide(t, e, n, next);
      }
      live = next;
    }
    const cuts = new Map();
    for (const [a, b, r] of log) cuts.set(a < b ? a * 1e6 + b : b * 1e6 + a, r);
    const get = (a, b) => cuts.get(a < b ? a * 1e6 + b : b * 1e6 + a) ?? -1;
    let todo = far; const done = [];
    while (todo.length) {
      const again = [];
      for (const t of todo) {
        const e = [get(t[0], t[1]), get(t[1], t[2]), get(t[2], t[0])], n = (e[0] >= 0) + (e[1] >= 0) + (e[2] >= 0);
        if (!n) done.push(t); else subdivide(t, e, n, again);
      }
      todo = again;
    }
    for (const t of live) { const [x, y] = this.mid(t, uv); if (inside(poly, x, y)) assign(t); }
    this.t = done.concat(live).filter(t => t[4] !== 'drop');
  }
  // 고른 조각을 dir 방향으로 depth만큼 밀고, 둘레에 옆벽(wall 재질)을 세운다.
  sink(pick, depth, wall, dir = v => [-v.n[0], -v.n[1], -v.n[2]]) {
    const set = this.t.filter(pick), edges = new Map(), moved = new Map();
    if (!set.length) return;
    for (const t of set) for (let k = 0; k < 3; k++) {
      const a = t[k], b = t[(k + 1) % 3], key = a < b ? a * 1e6 + b : b * 1e6 + a;
      edges.has(key) ? edges.set(key, null) : edges.set(key, [a, b, t[3], t[5]]);
    }
    const low = i => {
      if (!moved.has(i)) {
        const v = this.v[i], d = dir(v), k = typeof depth === 'function' ? depth(v) : depth;
        moved.set(i, this.v.push({ ...v, p: [v.p[0] + d[0] * k, v.p[1] + d[1] * k, v.p[2] + d[2] * k] }) - 1);
      }
      return moved.get(i);
    };
    // 중심선은 반대쪽과 이어진다
    const walls = [], rim = [...edges.values()].filter(e => e && !(Math.abs(this.v[e[0]].p[0]) < 1e-5 && Math.abs(this.v[e[1]].p[0]) < 1e-5));
    const N = flow(rim, v => v, rim.map(([a, b]) => unit(cross(sub(this.v[b].p, this.v[a].p), sub(this.v[low(a)].p, this.v[a].p)))));
    rim.forEach(([a, b, part, tag], i) => {
      const w = [[a, a], [b, b], [low(b), b], [low(a), a]].map(([q, v]) => this.v.push({ p: this.v[q].p, q: this.v[q].q, n: N(i, v) }) - 1);
      walls.push([w[0], w[1], w[2], part, wall, tag], [w[0], w[2], w[3], part, wall, tag]);
    });
    for (const t of set) { t[0] = low(t[0]); t[1] = low(t[1]); t[2] = low(t[2]); }
    this.t.push(...walls);
  }
  // 조각 둘레의 모서리(다른 부품과 맞닿은 선)
  rim(pick) {
    // 옆벽은 꼭짓점을 따로 가지므로 같은 자리의 꼭짓점을 하나로 본다.
    const edges = new Map(), other = new Map(), at = new Map(), one = i => { const k = this.v[i].p.map(q => Math.round(q * 1e5)).join(); if (!at.has(k)) at.set(k, i); return at.get(k); };
    for (const t of this.t) if (t[5] !== 'in' && t[5] !== 'lip') for (let k = 0, own = pick(t); k < 3; k++) {
      const a = one(t[k]), b = one(t[(k + 1) % 3]); if (a === b) continue;
      const key = a < b ? a * 1e6 + b : b * 1e6 + a;
      if (!own) other.set(key, t[4]); else edges.has(key) ? edges.set(key, null) : edges.set(key, [a, b, t[4]]);
    }
    for (const [key, e] of edges) if (e) e.push(other.get(key)); // [a, b, 이쪽 재질, 맞은쪽 재질]
    return [...edges.values()].filter(Boolean);
  }
  // 이어진 둘레에서 곧은 구간의 중간 꼭짓점을 뺀다. 남은 선은 원래 선에서 error(m)를 넘지 않는다.
  // 재질이 바뀌는 자리는 남긴다.
  sparse(all, error) {
    const kinds = new Map(); for (const e of all) { const k = e[2] + '|' + e[3]; (kinds.get(k) || kinds.set(k, []).get(k)).push(e); }
    return [...kinds.values()].flatMap(rim => this.chain(rim, error).map(e => [...e, rim[0][2], rim[0][3]]));
  }
  // 줄여도 움직이면 안 되는 선: 고른 조각의 둘레를 저장한다
  pin(pick) { for (const e of this.sparse(this.rim(pick), .0022)) for (const i of [e[0], e[1]]) (this.pins ||= []).push(this.v[i].p); }
  chain(rim, error) {
    const next = new Map(rim), left = new Set(next.keys()), out = [], P = i => this.v[i].p;
    const off = (p, a, b) => { const d = sub(b, a), l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1, q = sub(p, a), t = clamp((q[0] * d[0] + q[1] * d[1] + q[2] * d[2]) / l); return Math.hypot(...[0, 1, 2].map(k => q[k] - d[k] * t)); };
    const heads = [...next.keys()].filter(a => !rim.some(e => e[1] === a)); // 열린 선은 끝에서 시작한다
    for (const h of [...heads, ...next.keys()]) {
      if (!left.has(h)) continue;
      const path = [h]; for (let a = h; left.has(a); a = next.get(a)) { left.delete(a); path.push(next.get(a)); }
      const cut = (i, j) => {
        let m = 0, k = 0; for (let q = i + 1; q < j; q++) { const e = path[i] === path[j] ? Math.hypot(...sub(P(path[q]), P(path[i]))) : off(P(path[q]), P(path[i]), P(path[j])); if (e > m) { m = e; k = q; } }
        if (m > error) { cut(i, k); cut(k, j); } else out.push([path[i], path[j]]);
      };
      cut(0, path.length - 1);
    }
    return out;
  }
  // 문처럼 떼어 여는 판에 둘레 두께와 안쪽 판(가운데로 모은 부채꼴)을 붙인다. gap: 문틈 선의 폭
  thicken(part, depth, lining, wall, gap = 0, plain = false) {
    const rim = this.sparse(this.rim(t => t[3] === part), .002), add = [], put = (p, n) => this.v.push({ p, n, q: [0, 0, 0] }) - 1;
    if (!rim.length) return;
    for (const e of rim) for (const i of [e[0], e[1]]) (this.pins ||= []).push(this.v[i].p);
    const mid = [0, 0, 0]; for (const [a] of rim) for (let k = 0; k < 3; k++) mid[k] += this.v[a].p[k] / rim.length;
    const m = put([mid[0] - depth, mid[1], mid[2]], [-1, 0, 0]);
    const low = v => [v.p[0] - depth, v.p[1], v.p[2]], tangent = rim.map(([a, b]) => unit(sub(this.v[b].p, this.v[a].p)));
    const N = flow(rim, v => v, tangent.map(t => unit(cross(t, [-1, 0, 0])))), T = flow(rim, v => v, tangent, -.2);
    rim.forEach(([a, b, mat, across], i) => {
      const A = this.v[a], B = this.v[b], nA = N(i, a), nB = N(i, b);
      const w = [put(A.p, nA), put(B.p, nB), put(low(B), nB), put(low(A), nA)];
      add.push([w[0], w[1], w[2], part, wall, 'in'], [w[0], w[2], w[3], part, wall, 'in']);
      // 문이 열렸을 때 보이는 차체 쪽 문턱
      add.push([w[0], w[1], w[2], 'body', wall, 'in'], [w[0], w[2], w[3], 'body', wall, 'in']);
      if (lining) add.push([put(low(A), [-1, 0, 0]), put(low(B), [-1, 0, 0]), m, part, lining, 'in']);
      if (gap) {
        const at = [A, B].map((v, k) => seamAt(v.p, v.n, T(i, k ? b : a), gap));
        for (const [mat4, q] of seamStrips(at[0], at[1], plain ? null : across, plain ? null : mat)) {
          const w = q.map(([p, n]) => put(p, n)), tag = mat4 === 'gap' ? 'in' : 'lip';
          add.push([w[0], w[1], w[2], part, mat4, tag], [w[0], w[2], w[3], part, mat4, tag]);
        }
      }
    });
    this.t.push(...add);
  }
  // 축 방향으로 비춰 가장 바깥 면의 위치와 법선을 찾는다. axis: 0 옆(z, y), 1 위(x, z), 2 앞뒤(x, y)
  caster(axis, sign, pick = () => true) {
    const [i, j] = [[2, 1], [0, 2], [0, 1]][axis], list = [];
    for (const t of this.t) if (pick(t)) {
      const T = [this.v[t[0]], this.v[t[1]], this.v[t[2]]], [A, B, C] = T.map(v => v.p);
      const d = (B[i] - A[i]) * (C[j] - A[j]) - (C[i] - A[i]) * (B[j] - A[j]);
      if (Math.abs(d) > 1e-9) list.push([T, A, B, C, d]);
    }
    return (u, w) => {
      let best = null;
      const x = axis === 0 ? u : Math.abs(u), flip = axis !== 0 && u < 0 ? -1 : 1;
      for (const [T, A, B, C, d] of list) {
        const s = ((x - A[i]) * (C[j] - A[j]) - (C[i] - A[i]) * (w - A[j])) / d, r = ((B[i] - A[i]) * (w - A[j]) - (x - A[i]) * (B[j] - A[j])) / d;
        if (s < -1e-4 || r < -1e-4 || s + r > 1.0001) continue;
        const h = A[axis] + s * (B[axis] - A[axis]) + r * (C[axis] - A[axis]);
        if (!best || h * sign > best.h * sign) best = { h, n: unit([0, 1, 2].map(k => T[0].n[k] * (1 - s - r) + T[1].n[k] * s + T[2].n[k] * r)) };
      }
      if (!best) return null;
      const p = [0, 0, 0]; p[i] = u; p[j] = w; p[axis] = best.h;
      return { p, n: [best.n[0] * flip, best.n[1], best.n[2]] };
    };
  }
}
// 철판 틈의 단면 (m): 검은 홈의 반너비 gap, 그 양쪽에 홈 쪽으로 말려 들어가는 둥근 철판 모서리 LIP. 모서리의 법선이 기울어 한쪽은 밝고 한쪽은 어두워진다.
const LIP = .0065, BARE = new Set(['gap', 'gloss', 'gloss2', 'pane', 'screen', 'clad', 'dark', 'black', 'housing', 'gasket', 'chrome', 'satin', 'grey', undefined]);
export function seamAt(p, n, t, gap) {
  const o = unit(cross(n, t)), at = (k, up) => [0, 1, 2].map(j => p[j] + o[j] * k + n[j] * up), roll = k => unit([0, 1, 2].map(j => n[j] * .85 - o[j] * k));
  return { core: [-1, 1].map(k => [at(k * gap, .0016), n]), lip: [-1, 1].map(k => [[at(k * (gap + LIP), .0009), n], [at(k * gap, .0022), roll(k)]]) };
}
// 두 단면 사이의 띠들 [재질, 네 꼭짓점]. a, b: 홈 양쪽의 재질(칠한 철판에만 모서리를 그린다)
export function seamStrips(A, B, a, b) {
  const out = [['gap', [A.core[0], B.core[0], B.core[1], A.core[1]]]];
  [a, b].forEach((mat, k) => { if (!BARE.has(mat ?? undefined)) out.push([mat, [A.lip[k][0], B.lip[k][0], B.lip[k][1], A.lip[k][1]]]); });
  return out;
}
function subdivide(t, e, n, out) {
  const [a, b, c, ...rest] = t;
  if (!n) { out.push(t); return; }
  if (n === 1) {
    if (e[0] >= 0) out.push([a, e[0], c, ...rest], [e[0], b, c, ...rest]);
    else if (e[1] >= 0) out.push([a, b, e[1], ...rest], [a, e[1], c, ...rest]);
    else out.push([a, b, e[2], ...rest], [e[2], b, c, ...rest]);
  } else if (n === 2) {
    if (e[2] < 0) out.push([e[0], b, e[1], ...rest], [a, e[0], e[1], ...rest], [a, e[1], c, ...rest]);
    else if (e[0] < 0) out.push([e[1], c, e[2], ...rest], [a, b, e[1], ...rest], [a, e[1], e[2], ...rest]);
    else out.push([a, e[0], e[2], ...rest], [e[0], b, c, ...rest], [e[0], c, e[2], ...rest]);
  } else out.push([a, e[0], e[2], ...rest], [e[0], b, e[1], ...rest], [e[2], e[1], c, ...rest], [e[0], e[1], e[2], ...rest]);
}

// 이어진 옆벽 모서리들의 법선을 꼭짓점에서 잇는다(각진 곳은 그대로). 벽이 한 면으로 이어져야 굽기 단계가 잔 조각을 합칠 수 있다.
function flow(edges, key, normals, crease = .8) {
  const at = new Map();
  edges.forEach((e, i) => { for (const v of [e[0], e[1]]) { const k = key(v); (at.get(k) || at.set(k, []).get(k)).push(i); } });
  return (i, v) => {
    const o = normals[i], s = [0, 0, 0];
    for (const j of at.get(key(v))) { const n = normals[j]; if (n[0] * o[0] + n[1] * o[1] + n[2] * o[2] > crease) for (let k = 0; k < 3; k++) s[k] += n[k]; }
    return unit(s);
  };
}

const colors = new Map();
const rgb = c => { if (!colors.has(c)) { const k = new THREE.Color(c); colors.set(c, [k.r, k.g, k.b]); } return colors.get(c); };
// 부품 하나의 정점을 모은다. 삼각형마다 법선을 직접 갖는다.
export class Part {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.s = []; }
  get size() { return this.p.length; }
  tri(col, pts, nrm, shade = 1, raw = false) {
    const [r, g, b] = rgb(col);
    const flat = nrm || (() => { const n = unit(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))); return [n, n, n]; })();
    if (Math.hypot(...cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))) < 1e-9) return;
    // 양면 재질은 뒷면의 법선을 뒤집는다. 감긴 방향을 법선에 맞춘다.
    this.m.push(col);
    const w = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])), m = [0, 1, 2].map(k => flat[0][k] + flat[1][k] + flat[2][k]);
    for (const k of !raw && w[0] * m[0] + w[1] * m[1] + w[2] * m[2] < 0 ? [0, 2, 1] : [0, 1, 2]) {
      const s = Array.isArray(shade) ? shade[k] : shade;
      this.p.push(...pts[k]); this.n.push(...flat[k]); this.c.push(r * s, g * s, b * s); this.s.push(s);
    }
  }
  quad(col, a, b, c, d, n) { this.tri(col, [a, b, c], n && [n[0], n[1], n[2]]); this.tri(col, [a, c, d], n && [n[0], n[2], n[3]]); }
  // 닫힌 단면 고리들을 잇는다. 단면이 모서리면 hard로 각을 살린다.
  loft(col, rings, { cap = true, hard = false, closed = true } = {}) {
    const m = rings[0].length, k1 = closed ? m : m - 1, normal = (i, k) => {
      const a = rings[Math.max(0, i - 1)][k], b = rings[Math.min(rings.length - 1, i + 1)][k];
      const l = rings[i][closed ? (k + m - 1) % m : Math.max(0, k - 1)], r = rings[i][closed ? (k + 1) % m : Math.min(m - 1, k + 1)];
      return unit(cross(sub(r, l), sub(b, a)));
    };
    const N = hard ? null : rings.map((r, i) => r.map((_, k) => normal(i, k)));
    // 고리가 도는 방향과 관계없이 법선이 바깥을 보게 한다.
    const mid = r => r.reduce((s, p) => [s[0] + p[0] / m, s[1] + p[1] / m, s[2] + p[2] / m], [0, 0, 0]);
    let sign = 1;
    if (N && closed) { let s = 0; rings.forEach((r, i) => { const o = mid(r); r.forEach((p, k) => { const d = sub(p, o); s += d[0] * N[i][k][0] + d[1] * N[i][k][1] + d[2] * N[i][k][2]; }); }); if (s < 0) sign = -1; }
    const F = v => [v[0] * sign, v[1] * sign, v[2] * sign];
    for (let i = 1; i < rings.length; i++) for (let k = 0; k < k1; k++) {
      const j = (k + 1) % m, q = [rings[i - 1][k], rings[i - 1][j], rings[i][j], rings[i][k]];
      const c = typeof col === 'function' ? col(i, k) : col;
      this.quad(c, ...q, N && [F(N[i - 1][k]), F(N[i - 1][j]), F(N[i][j]), F(N[i][k])]);
    }
    if (cap && closed) for (const r of [rings[0], rings.at(-1)]) for (let k = 1; k < m - 1; k++) this.tri(typeof col === 'function' ? col(0, 0) : col, [r[0], r[k], r[k + 1]]);
  }
  // 경로를 따라가는 둥근 막대. w 폭, h 높이(up 방향), 단면 6 ~ 10각
  tube(col, path, w, h = w, { up = [0, 1, 0], seg = 8, cap = true } = {}) {
    const ring = path.map((p, i) => {
      const d = unit(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)]));
      const U = Array.isArray(up[0]) ? up[i] : up;
      let s = cross(d, U); if (Math.hypot(...s) < .05) s = cross(d, [1, 0, .1]);
      s = unit(s); const u = unit(cross(s, d)), k = typeof w === 'function' ? w(i / (path.length - 1)) : 1, W = typeof w === 'function' ? k : w, H = typeof h === 'function' ? h(i / (path.length - 1)) : h;
      return Array.from({ length: seg }, (_, j) => {
        const a = (j + .5) * 2 * Math.PI / seg, x = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .7 * W / 2, y = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** .7 * H / 2;
        return [0, 1, 2].map(n => p[n] + s[n] * x + u[n] * y);
      });
    });
    this.loft(col, ring, { cap });
  }
  // 모서리를 둥글린 상자. warp로 자유롭게 휜다.
  rbox(col, [x, y, z], [w, h, d], r = .01, { seg = 2, warp = null, yaw = 0, pitch = 0 } = {}) {
    const H = [w / 2, h / 2, d / 2], R = Math.min(r, ...H.map(v => v * .98)), g = [];
    for (let i = 0; i <= seg; i++) g.push(-1 - Math.tan((1 - i / seg) * Math.PI / 4));
    const s = [...g, ...g.map(v => -v).reverse()], cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const at = q => {
      const e = q.map(v => Math.sign(v) * Math.max(0, Math.abs(v) - 1)), l = Math.hypot(...e) || 1;
      let p = q.map((v, k) => Math.sign(v) * (H[k] - R) * Math.min(1, Math.abs(v)) + e[k] / l * R);
      if (warp) p = warp(p, H);
      let [a, b, c] = p; [b, c] = [b * cp - c * sp, b * sp + c * cp]; [a, c] = [a * cy + c * sy, c * cy - a * sy];
      return [x + a, y + b, z + c];
    };
    const pool = new Map(), tris = [];
    const V = q => { const k = q.map(v => v.toFixed(4)).join(); if (!pool.has(k)) pool.set(k, { p: at(q), n: [0, 0, 0] }); return pool.get(k); };
    for (let ax = 0; ax < 3; ax++) for (const sg of [-2, 2]) for (let i = 1; i < s.length; i++) for (let j = 1; j < s.length; j++) {
      const f = (u, v) => { const q = [0, 0, 0]; q[ax] = sg; q[(ax + 1) % 3] = u; q[(ax + 2) % 3] = v; return V(q); };
      const q = [f(s[i - 1], s[j - 1]), f(s[i], s[j - 1]), f(s[i], s[j]), f(s[i - 1], s[j])]; if (sg < 0) q.reverse();
      tris.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]);
    }
    for (const t of tris) { const n = cross(sub(t[1].p, t[0].p), sub(t[2].p, t[0].p)); for (const v of t) for (let k = 0; k < 3; k++) v.n[k] += n[k]; }
    for (const v of pool.values()) v.n = unit(v.n);
    for (const t of tris) this.tri(col, t.map(v => v.p), t.map(v => v.n));
  }
  // 회전체. axis 방향 dir, profile: [축 방향 거리, 반지름, 색?]
  lathe(col, o, dir, profile, n = 24, { from = 0, to = 2 * Math.PI, crease = .8 } = {}) {
    const d = unit(dir), a = unit(cross(d, Math.abs(d[1]) > .9 ? [0, 0, 1] : [0, 1, 0])), b = cross(a, d);
    const pt = ([h, r], t) => [0, 1, 2].map(k => o[k] + d[k] * h + (a[k] * Math.cos(t) + b[k] * Math.sin(t)) * r);
    const slope = i => { const [h0, r0] = profile[i - 1], [h1, r1] = profile[i], l = Math.hypot(h1 - h0, r1 - r0) || 1; return [(r0 - r1) / l, (h1 - h0) / l]; };
    const S = profile.map((_, i) => i ? slope(i) : null);
    const nrm = (i, side, t) => {
      let s = S[side]; const o2 = S[side === i ? i + 1 : i];
      if (o2 && s[0] * o2[0] + s[1] * o2[1] > crease) s = [s[0] + o2[0], s[1] + o2[1]];
      return unit([0, 1, 2].map(k => d[k] * s[0] + (a[k] * Math.cos(t) + b[k] * Math.sin(t)) * s[1]));
    };
    for (let i = 1; i < profile.length; i++) for (let j = 0; j < n; j++) {
      const t0 = mix(from, to, j / n), t1 = mix(from, to, (j + 1) / n), c = profile[i][2] ?? col;
      this.quad(c, pt(profile[i - 1], t0), pt(profile[i - 1], t1), pt(profile[i], t1), pt(profile[i], t0),
        [nrm(i - 1, i, t0), nrm(i - 1, i, t1), nrm(i, i, t1), nrm(i, i, t0)]);
    }
  }
  // 눈에 띄지 않는 삼각형을 합친다. error: 표면이 움직여도 되는 거리(m). 재질(색)이 갈리는 선과 꺾인 모서리는 남는다.
  // from ~ to 삼각형만 다룬다(문 삼각형의 순서와 번호판, 바퀴 약속을 지키려고 부르는 쪽이 고른다).
  // 줄인 삼각형들을 축 방향으로 비춰 가장 바깥 자리의 위치, 법선, 색을 찾는다(Skin.caster와 같은 축).
  static caster(parts, axis, sign) {
    const [i, j] = [[2, 1], [0, 2], [0, 1]][axis], list = [];
    for (const q of parts) for (let t = 0; t < q.m.length; t++) {
      const o = t * 9, [A, B, C] = [0, 3, 6].map(k => q.p.slice(o + k, o + k + 3)), d = (B[i] - A[i]) * (C[j] - A[j]) - (C[i] - A[i]) * (B[j] - A[j]);
      if (Math.abs(d) > 1e-9) list.push([A, B, C, d, q.n.slice(o, o + 9), q.m[t]]);
    }
    return (u, w) => {
      let best = null;
      for (const [A, B, C, d, N, col] of list) {
        const s = ((u - A[i]) * (C[j] - A[j]) - (C[i] - A[i]) * (w - A[j])) / d, r = ((B[i] - A[i]) * (w - A[j]) - (u - A[i]) * (B[j] - A[j])) / d;
        if (s < -1e-4 || r < -1e-4 || s + r > 1.0001) continue;
        const h = A[axis] + s * (B[axis] - A[axis]) + r * (C[axis] - A[axis]);
        if (!best || h * sign > best.h * sign) best = { h, col, n: unit([0, 1, 2].map(k => N[k] * (1 - s - r) + N[3 + k] * s + N[6 + k] * r)) };
      }
      if (!best) return null;
      const p = [0, 0, 0]; p[i] = u; p[j] = w; p[axis] = best.h;
      return { p, n: best.n, col: best.col };
    };
  }
  lighten(error, from = 0, to = this.m.length, opt) {
    const r = simplify({ p: this.p.slice(from * 9, to * 9), n: this.n.slice(from * 9, to * 9), c: this.c.slice(from * 9, to * 9), m: this.m.slice(from, to), s: this.s.slice(from * 3, to * 3) }, error, opt);
    for (const [k, w] of [['p', 9], ['n', 9], ['c', 9], ['m', 1], ['s', 3]]) this[k] = this[k].slice(0, from * w).concat(r[k], this[k].slice(to * w));
  }
  geometry(pivot = [0, 0, 0]) {
    const g = new THREE.BufferGeometry(), p = new Float32Array(this.p);
    for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) p[i + k] -= pivot[k];
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3));
    g.computeBoundingSphere();
    return g;
  }
}
// 등고선 눈금: 둥근 모서리(1 ~ 2)를 45도까지 고르게 나눈다.
export const fillet = n => Array.from({ length: n }, (_, i) => 1 + Math.tan((i + 1) / n * Math.PI / 4));
export const steps = (n, from = 0) => Array.from({ length: n + 1 }, (_, i) => mix(from, 1, i / n));
