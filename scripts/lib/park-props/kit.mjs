// 공원, 하천, 산 소품을 코드로 빚는 작은 도구. 게임에는 들어가지 않고 굽는 때(scripts/bake-park-props.mjs)만 쓴다.
// 세 버전(0 멀리, 1 일반, 2 디테일)은 같은 함수가 같은 치수로 만들고, 조각의 수와 모서리만 달라진다.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const v3 = a => (a.isVector3 ? a.clone() : V(...a));
export const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export const mul = (c, f) => c.map(v => v * f);
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// 판자마다 조금씩 다른 나무 빛
export const plank = (c, i, amt = .24) => mul(c, 1 - amt / 2 + amt * hash(i));

export class Kit {
  constructor(level) { this.L = level; this.tris = []; this.m = new THREE.Matrix4(); }
  vec(x, y, z) { return V(x, y, z); }
  pick(far, std, hi) { return [far, std, hi][this.L]; }
  // 자리와 돌림을 준 채로 fn 안의 조각을 놓는다
  at(pos, rot, fn) {
    const keep = this.m, m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...(rot || [0, 0, 0])));
    m.setPosition(...pos); this.m = keep.clone().multiply(m); fn(this); this.m = keep; return this;
  }
  tri(a, b, c, col, o = {}) {
    const p = [a, b, c].map(q => q.clone().applyMatrix4(this.m));
    const fn = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0]));
    if (fn.length() < 1e-9) return;
    fn.normalize();
    const n = o.n ? o.n.map(q => (q.lengthSq() ? q.clone().transformDirection(this.m) : fn.clone())) : [fn, fn, fn];
    this.tris.push({ p, n, c: o.c || [col, col, col], raw: !!o.raw });
  }
  quad(a, b, c, d, col, o = {}) {
    this.tri(a, b, c, col, { ...o, n: o.n && [o.n[0], o.n[1], o.n[2]], c: o.c && [o.c[0], o.c[1], o.c[2]] });
    this.tri(a, c, d, col, { ...o, n: o.n && [o.n[0], o.n[2], o.n[3]], c: o.c && [o.c[0], o.c[2], o.c[3]] });
  }
  // 상자. o: rot, b(모따기), skip('xXyYzZ' 가운데 안 보이는 면, 소문자가 음의 쪽), taper([위 x, 위 z] 비율)
  box(c, s, col, o = {}) {
    const [hx, hy, hz] = s.map(v => v / 2), skip = o.skip || '', b = Math.min(o.b || 0, hx * .9, hy * .9, hz * .9), tp = o.taper || [1, 1];
    return this.at(c, o.rot, () => {
      const T = p => { const t = (p.y + hy) / (2 * hy); p.x *= 1 + (tp[0] - 1) * t; p.z *= 1 + (tp[1] - 1) * t; return p; };
      const faces = [['x', 0, -1], ['X', 0, 1], ['y', 1, -1], ['Y', 1, 1], ['z', 2, -1], ['Z', 2, 1]], h = [hx, hy, hz], H = {};
      const at3 = (ax, sg, u, v) => { const a = [0, 0, 0], i = (ax + 1) % 3, j = (ax + 2) % 3; a[ax] = sg * h[ax]; a[i] = u * (h[i] - b); a[j] = v * (h[j] - b); return T(V(...a)); };
      for (const [k, ax, sg] of faces) {
        const q = [at3(ax, sg, -1, -1), at3(ax, sg, 1, -1), at3(ax, sg, 1, 1), at3(ax, sg, -1, 1)];
        if (sg < 0) q.reverse();
        const n = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])).normalize();
        H[k] = n;
        if (!skip.includes(k)) this.quad(...q, o.faces?.[k] || col, { raw: o.raw });
      }
      if (!b) return;
      const key = (ax, sg) => (sg < 0 ? 'xyz' : 'XYZ')[ax];
      const pt = (ax, S) => { const a = S.map((sg, i) => sg * (i === ax ? h[i] : h[i] - b)); return T(V(...a)); };
      const face = (P, N, want) => { // 바깥을 보게 돌려 넣기
        const n = P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0]));
        if (n.dot(want) < 0) { P.reverse(); N.reverse(); }
        if (P.length === 4) this.quad(...P, col, { n: N, raw: o.raw }); else this.tri(...P, col, { n: N, raw: o.raw });
      };
      for (let e = 0; e < 3; e++) for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) { // e 축을 따라가는 모서리
        const i = (e + 1) % 3, j = (e + 2) % 3, ki = key(i, s1), kj = key(j, s2);
        if (skip.includes(ki) || skip.includes(kj)) continue;
        const S = g => { const a = [0, 0, 0]; a[e] = g; a[i] = s1; a[j] = s2; return a; };
        face([pt(i, S(-1)), pt(i, S(1)), pt(j, S(1)), pt(j, S(-1))], [H[ki], H[ki], H[kj], H[kj]], H[ki].clone().add(H[kj]));
      }
      for (const a of [-1, 1]) for (const c2 of [-1, 1]) for (const d of [-1, 1]) {
        const S = [a, c2, d], K = [0, 1, 2].map(i => key(i, S[i]));
        if (K.some(k => skip.includes(k))) continue;
        face([0, 1, 2].map(i => pt(i, S)), K.map(k => H[k]), H[K[0]].clone().add(H[K[1]]).add(H[K[2]]));
      }
    });
  }
  // 두 점을 잇는 네모 막대 (w 옆, h 위). o.cols 를 주면 길이를 나눠 색을 바꾼다
  beam(p0, p1, w, h, col, o = {}) {
    const a = v3(p0), b = v3(p1), d = b.clone().sub(a), L = d.length(); d.normalize();
    const up = o.up ? v3(o.up) : Math.abs(d.y) > .98 ? V(0, 0, 1) : V(0, 1, 0);
    const x = up.clone().cross(d).normalize(), y = d.clone().cross(x), M = new THREE.Matrix4().makeBasis(x, y, d).setPosition(a.clone().add(b).multiplyScalar(.5));
    const keep = this.m; this.m = keep.clone().multiply(M);
    if (o.cols) { let z = -L / 2; const n = o.cols.length; o.cols.forEach(([f, c], i) => { const l = L * f; this.box([0, 0, z + l / 2], [w, h, l], c, { ...o, cols: 0, rot: 0, skip: (o.skip || '') + (i ? 'z' : '') + (i < n - 1 ? 'Z' : '') }); z += l; }); }
    else this.box([0, 0, 0], [w, h, L], col, { ...o, rot: 0 });
    this.m = keep; return this;
  }
  // 둥근 기둥. cap: '0' 아래, '1' 위
  cyl(p0, p1, r0, r1, n, col, o = {}) {
    const a = v3(p0), b = v3(p1), d = b.clone().sub(a), L = d.length(); d.normalize();
    const u = (Math.abs(d.y) > .9 ? V(1, 0, 0) : V(0, 1, 0)).cross(d).normalize(), w = d.clone().cross(u), cap = o.cap ?? '1', ph = (o.phase || 0) * Math.PI / n;
    const dir = i => { const t = i / n * Math.PI * 2 + ph; return u.clone().multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t)); };
    const A = [], B = [], N = [];
    for (let i = 0; i <= n; i++) { const q = dir(i % n); A.push(a.clone().addScaledVector(q, r0)); B.push(b.clone().addScaledVector(q, r1)); N.push(q.clone().addScaledVector(d, (r0 - r1) / L).normalize()); }
    for (let i = 0; i < n; i++) {
      this.quad(A[i], A[i + 1], B[i + 1], B[i], col, { raw: o.raw, n: o.flat ? null : [N[i], N[i + 1], N[i + 1], N[i]] });
      if (i > 0 && i < n - 1) { if (cap.includes('0') && r0) this.tri(A[0], A[i + 1], A[i], o.capCol || col); if (cap.includes('1') && r1) this.tri(B[0], B[i], B[i + 1], o.capCol || col, { raw: o.raw }); }
    }
    return this;
  }
  // 굽은 관
  tube(pts, r, n, col, o = {}) {
    const P = pts.map(v3), m = P.length, closed = o.closed, T = P.map((p, i) => (closed ? P[(i + 1) % m] : P[Math.min(m - 1, i + 1)]).clone().sub(closed ? P[(i + m - 1) % m] : P[Math.max(0, i - 1)]).normalize());
    let u = (Math.abs(T[0].y) > .9 ? V(1, 0, 0) : V(0, 1, 0)); const R = [];
    for (let i = 0; i < m; i++) {
      u = u.clone().addScaledVector(T[i], -u.dot(T[i])).normalize(); const w = T[i].clone().cross(u);
      R.push(Array.from({ length: n + 1 }, (_, k) => { const t = (k % n) / n * Math.PI * 2 + (o.phase || 0) * Math.PI / n; return u.clone().multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t)); }));
    }
    const at = (i, k) => P[i].clone().addScaledVector(R[i][k], r), C = o.colFn || (() => col);
    for (let i = 0; i < (closed ? m : m - 1); i++) { const j = (i + 1) % m; for (let k = 0; k < n; k++) this.quad(at(i, k), at(i, k + 1), at(j, k + 1), at(j, k), C(i), { n: [R[i][k], R[i][k + 1], R[j][k + 1], R[j][k]] }); }
    if (!closed && o.cap !== false) for (let k = 1; k < n - 1; k++) { this.tri(at(0, 0), at(0, k + 1), at(0, k), col); this.tri(at(m - 1, 0), at(m - 1, k), at(m - 1, k + 1), col); }
    return this;
  }
  // 돌림 모양. prof: [[r, y, 색?], ...] 아래에서 위로. o.smooth 이면 마디 사이도 부드럽게
  lathe(c, prof, n, col, o = {}) {
    return this.at(c, o.rot, () => {
      const sx = o.sx || 1, sz = o.sz || 1, ph = (o.phase || 0) * Math.PI / n;
      const seg = prof.slice(1).map((q, i) => { const dr = q[0] - prof[i][0], dy = q[1] - prof[i][1], l = Math.hypot(dr, dy) || 1; return [dy / l, -dr / l]; });
      const nv = prof.map((_, i) => { const a = seg[Math.max(0, i - 1)], b = seg[Math.min(seg.length - 1, i)], x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; });
      const at = (i, k) => { const t = (k % n) / n * Math.PI * 2 + ph; return V(Math.cos(t) * prof[i][0] * sx, prof[i][1], -Math.sin(t) * prof[i][0] * sz); };
      const nn = (q, k) => { const t = (k % n) / n * Math.PI * 2 + ph; return V(Math.cos(t) * q[0] / sx, q[1], -Math.sin(t) * q[0] / sz).normalize(); };
      for (let i = 0; i < prof.length - 1; i++) for (let k = 0; k < n; k++) {
        const q0 = o.smooth ? nv[i] : seg[i], q1 = o.smooth ? nv[i + 1] : seg[i], cc = prof[i][2] || col;
        this.quad(at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), cc, { raw: o.raw, n: o.flat ? null : [nn(q0, k), nn(q0, k + 1), nn(q1, k + 1), nn(q1, k)] });
      }
    });
  }
  // xy 평면 다각형(반시계)을 z0..z1 로 밀어낸 판. o.cap 'fb' 앞(+z)과 뒤, o.crease 부드럽게 잇는 각도(도)
  extrude(poly, z0, z1, col, o = {}) {
    const hs = o.holes || [], cap = o.cap ?? 'fb', P = poly.map(p => new THREE.Vector2(...p)), HS = hs.map(h => h.map(p => new THREE.Vector2(...p)));
    if (cap && !o.quadCaps) {
      const all = [...P, ...HS.flat()];
      for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(P, HS)) {
        const q = z => [a, b, c].map(i => V(all[i].x, all[i].y, z)), F = q(z1), B = q(z0);
        if (THREE.ShapeUtils.area([all[a], all[b], all[c]]) < 0) { F.reverse(); B.reverse(); }
        if (cap.includes('f')) this.tri(...F, o.front || col, { raw: o.raw });
        if (cap.includes('b')) this.tri(B[2], B[1], B[0], o.back || col, { raw: o.raw });
      }
    }
    if (o.quadCaps) for (const q of o.quadCaps) { const F = q.map(i => V(...poly[i], z1)), B = q.map(i => V(...poly[i], z0)); this.quad(...F, col); this.quad(...B.reverse(), col); }
    const cos = Math.cos((o.crease ?? 0) * Math.PI / 180), side = (loop, inv) => {
      const m = loop.length, N = loop.map((p, i) => { const q = loop[(i + 1) % m]; return V(q[1] - p[1], p[0] - q[0], 0).normalize(); });
      loop.forEach((p, i) => {
        const q = loop[(i + 1) % m], a = N[(i + m - 1) % m], b = N[(i + 1) % m], n0 = a.dot(N[i]) > cos ? a.clone().add(N[i]).normalize() : N[i], n1 = b.dot(N[i]) > cos ? b.clone().add(N[i]).normalize() : N[i];
        if (!o.skipSide?.includes(i)) this.quad(V(...p, z0), V(...q, z0), V(...q, z1), V(...p, z1), o.side || col, { n: [n0, n1, n1, n0], raw: o.raw });
      });
    };
    if (!o.noSide) { side(poly); hs.forEach(h => side(THREE.ShapeUtils.isClockWise(h.map(p => new THREE.Vector2(...p))) ? h : [...h].reverse())); }
    return this;
  }
  // xy 평면의 꺾은선을 폭 w 의 납작한 쇠로 (모서리는 맞물림)
  strip(path, w, z0, z1, col, o = {}) {
    const m = path.length, L = [], R = [];
    for (let i = 0; i < m; i++) {
      const d = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y); return [x / l, y / l]; };
      const a = i ? d(path[i - 1], path[i]) : d(path[0], path[1]), b = i < m - 1 ? d(path[i], path[i + 1]) : a, nx = -(a[1] + b[1]), ny = a[0] + b[0], l2 = nx * nx + ny * ny, k = (Array.isArray(w) ? w[i] : w) / l2;
      L.push([path[i][0] + nx * k, path[i][1] + ny * k]); R.push([path[i][0] - nx * k, path[i][1] - ny * k]);
    }
    if (o.flat) { for (let i = 0; i < m - 1; i++) this.quad(...[R[i], R[i + 1], L[i + 1], L[i]].map(p => V(...p, z1)), col); return this; }
    const poly = [...R, ...L.reverse()], q = [];
    for (let i = 0; i < m - 1; i++) q.push([i, i + 1, 2 * m - 2 - i, 2 * m - 1 - i]);
    return this.extrude(poly, z0, z1, col, { crease: 50, ...o, quadCaps: q });
  }
  ribbon(path, w, col) { return this.strip(path, w, 0, 0, col, { flat: 1 }); }
  // +z 를 보는 얇은 그림 (표지판의 글자 막대, 줄)
  rect(x, y, w, h, z, col, o = {}) { this.quad(V(x - w / 2, y - h / 2, z), V(x + w / 2, y - h / 2, z), V(x + w / 2, y + h / 2, z), V(x - w / 2, y + h / 2, z), col, o); return this; }
  face(poly, z, col, o = {}) { return this.extrude(poly, z, z, col, { cap: 'f', noSide: 1, ...o }); }
  disc(x, y, r, n, z, col, o) { return this.face(Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * Math.PI * 2) * r, y + Math.sin(i / n * Math.PI * 2) * r]), z, col, o); }
  // 겹치지 않는 칸으로 나눈 평면 (+z). 줄 그림이 멀리서 깜박이지 않는다
  grid(xs, ys, z, fn) { for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) { const c = fn(i, j); if (c) this.quad(V(xs[i], ys[j], z), V(xs[i + 1], ys[j], z), V(xs[i + 1], ys[j + 1], z), V(xs[i], ys[j + 1], z), c); } return this; }
  // 둘레로 닫힌 껍질: pt(i 아래에서 위로, j 둘레) 를 부드럽게 잇는다
  skin(pt, m, n, col) {
    const G = Array.from({ length: m }, (_, i) => Array.from({ length: n }, (_, j) => V(...pt(i, j)))), N = G.map((row, i) => row.map((_, j) => { const a = G[Math.min(m - 1, i + 1)][j].clone().sub(G[Math.max(0, i - 1)][j]), b = row[(j + 1) % n].clone().sub(row[(j + n - 1) % n]); return b.cross(a).normalize(); }));
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) { const e = (j + 1) % n; this.quad(G[i][j], G[i][e], G[i + 1][e], G[i + 1][j], col(i, j), { n: [N[i][j], N[i][e], N[i + 1][e], N[i + 1][j]] }); }
    return this;
  }
  // 육각 볼트 머리: 법선 방향 d
  bolt(p, d, r = .011, h = .007, col = [.16, .17, .17]) { const a = v3(p), b = a.clone().addScaledVector(v3(d), h); return this.cyl(a, b, r, r * .85, 6, col, { flat: 1 }); }
}

// 가까운 면이 빛을 가리는 만큼 꼭짓점 색을 어둡게 한다. 바닥(y = ground)에 닿는 자리도 함께
function shade(tris, { strength = .5, reach = .32, ground = 0, rays = 40 } = {}) {
  const boxes = tris.map(t => new THREE.Box3().setFromPoints(t.p));
  const build = ids => {
    const box = new THREE.Box3(); ids.forEach(i => box.union(boxes[i]));
    if (ids.length <= 6) return { box, ids };
    const s = box.getSize(V(0, 0, 0)), ax = s.x > s.y && s.x > s.z ? 'x' : s.y > s.z ? 'y' : 'z';
    const o = [...ids].sort((a, b) => boxes[a].min[ax] + boxes[a].max[ax] - boxes[b].min[ax] - boxes[b].max[ax] || a - b), h = o.length >> 1;
    return { box, kids: [build(o.slice(0, h)), build(o.slice(h))] };
  };
  const root = build(tris.map((_, i) => i)), ray = new THREE.Ray(), hit = V(0, 0, 0), dirs = [];
  for (let i = 0; i < rays; i++) { const z = Math.sqrt((i + .5) / rays), r = Math.sqrt(1 - z * z), a = i * 2.39996323; dirs.push(V(Math.cos(a) * r, Math.sin(a) * r, z)); }
  const cast = nd => {
    if (!ray.intersectBox(nd.box, hit) && !nd.box.containsPoint(ray.origin)) return reach;
    let d = reach;
    if (nd.ids) { for (const i of nd.ids) { const t = tris[i]; if (ray.intersectTriangle(...t.p, true, hit)) d = Math.min(d, hit.distanceTo(ray.origin)); } }
    else for (const k of nd.kids) d = Math.min(d, cast(k));
    return d;
  };
  const key = (p, n) => [p.x, p.y, p.z, n.x * .1, n.y * .1, n.z * .1].map(v => Math.round(v * 5e3)).join(), group = new Map();
  for (const t of tris) { const g = t.p[0].clone().add(t.p[1]).add(t.p[2]).divideScalar(3); t.k = t.p.map((p, i) => { const k = key(p, t.n[i]); const e = group.get(k) || group.set(k, { p, n: t.n[i], g: V(0, 0, 0), c: 0 }).get(k); e.g.add(g); e.c++; return k; }); }
  for (const e of group.values()) {
    const to = e.g.divideScalar(e.c).sub(e.p), n = e.n, u = (Math.abs(n.y) > .9 ? V(1, 0, 0) : V(0, 1, 0)).cross(n).normalize(), w = n.clone().cross(u);
    ray.origin.copy(e.p).addScaledVector(n, .003).addScaledVector(to, Math.min(.06, .012 / (to.length() || 1)));
    let occ = 0;
    for (const d of dirs) {
      ray.direction.set(0, 0, 0).addScaledVector(u, d.x).addScaledVector(w, d.y).addScaledVector(n, d.z);
      let t = cast(root);
      if (ground !== null && ray.direction.y < 0 && ray.origin.y > ground) t = Math.min(t, (ground - ray.origin.y) / ray.direction.y);
      occ += 1 - Math.min(1, t / reach);
    }
    e.ao = 1 - strength * occ / rays;
    if (ground !== null && e.p.y < ground - .01) e.ao = Math.min(e.ao, .72);
  }
  for (const t of tris) t.c = t.c.map((c, i) => (t.raw ? c : mul(c, group.get(t.k[i]).ao)));
}

export function finish(kit, opt = {}) {
  const { tris } = kit;
  shade(tris, opt);
  const map = new Map(), P = [], N = [], C = [], I = [], f = Math.fround;
  for (const t of tris) t.p.forEach((p, i) => {
    const n = t.n[i], c = t.c[i].map(v => Math.round(Math.min(1, Math.max(0, v)) * 65535)), k = [p.x, p.y, p.z].map(v => Math.round(v * 1e5)).join() + '|' + [n.x, n.y, n.z].map(v => Math.round(v * 500)).join() + '|' + c.map(v => v >> 5).join();
    let id = map.get(k);
    if (id === undefined) { map.set(k, id = P.length / 3); P.push(...[p.x, p.y, p.z].map(v => f(Math.round(v * 1e5) / 1e5))); N.push(...[n.x, n.y, n.z].map(v => f(Math.round(v * 500) / 500))); C.push(...c, 65535); }
    I.push(id);
  });
  return { P: new Float32Array(P), N: new Float32Array(N), C: new Uint16Array(C), I: new Uint16Array(I), tris: I.length / 3 };
}

export function glb(name, g) {
  const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9];
  for (let i = 0; i < g.P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], g.P[i]); hi[i % 3] = Math.max(hi[i % 3], g.P[i]); }
  if (g.P.length / 3 > 65535) throw Error(name + ' too many vertices');
  const parts = [g.P, g.N, g.C, g.I].map(a => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength); return Buffer.concat([b, Buffer.alloc(-b.length & 3)]); });
  let o = 0; const n = g.P.length / 3;
  const views = parts.map((b, i) => { const v = { buffer: 0, byteOffset: o, byteLength: b.length, target: i < 3 ? 34962 : 34963 }; o += b.length; return v; });
  const json = {
    asset: { version: '2.0', generator: 'seoulworld-rpg bake-park-props.mjs' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ name, mesh: 0, extras: { provenance: 'illustrative', placement: 'runtime-vc' } }],
    materials: [{ name: 'AssetPBR', doubleSided: true, pbrMetallicRoughness: { metallicFactor: .08, roughnessFactor: .72 } }],
    meshes: [{ name, primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, indices: 3, material: 0 }] }],
    accessors: [{ bufferView: 0, componentType: 5126, count: n, type: 'VEC3', min: lo, max: hi }, { bufferView: 1, componentType: 5126, count: n, type: 'VEC3' }, { bufferView: 2, componentType: 5123, normalized: true, count: n, type: 'VEC4' }, { bufferView: 3, componentType: 5123, count: g.I.length, type: 'SCALAR' }],
    bufferViews: views, buffers: [{ byteLength: o }],
  };
  let j = Buffer.from(JSON.stringify(json)); j = Buffer.concat([j, Buffer.alloc(-j.length & 3, 32)]);
  const h = Buffer.alloc(20); h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + j.length + o, 8); h.writeUInt32LE(j.length, 12); h.writeUInt32LE(0x4e4f534a, 16);
  const b = Buffer.alloc(8); b.writeUInt32LE(o, 0); b.writeUInt32LE(0x004e4942, 4);
  return { buf: Buffer.concat([h, j, b, ...parts]), lo, hi };
}
