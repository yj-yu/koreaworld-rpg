// 굽기 단계의 삼각형 합치기(meshoptimizer, MIT). 가까운 모델은 1 mm 안쪽 오차로 평평한 곳만 합치고, 먼 거리용은 오차를 크게 준다.
import { MeshoptSimplifier as S } from 'meshoptimizer/simplifier';
await S.ready;

// mesh: {p, n, c} 삼각형마다 꼭짓점 셋(각 xyz), m: 삼각형마다 재질 값. 같은 꼴로 돌려준다.
// normal, color: 법선과 색이 1만큼 어긋날 때를 몇 m 어긋난 것으로 볼지
// s가 있으면 색 대신 음영(꼭짓점마다 하나)으로 잰다. 도장 색이 달라도 같은 차는 같은 삼각형으로 줄어야 한다.
export function simplify({ p, n, c, m, s }, error, { normal = .012, color = .05, keep = true, prune = false, pins } = {}) {
  const ids = new Map(), P = [], A = [], M = [], from = [], I = new Uint32Array(p.length / 3), first = new Map(), lock = [];
  for (let i = 0; i < I.length; i++) {
    const v = [0, 1, 2].map(k => Math.round(p[i * 3 + k] * 2000) / 2000), a = [0, 1, 2].map(k => Math.round(n[i * 3 + k] * 127) / 127), q = [0, 1, 2].map(k => (s ? s[i] : Math.max(0, c[i * 3 + k]) ** (1 / 2.2))); // 눈이 느끼는 밝기 차이로 잰다
    const mat = m[i / 3 | 0], at = v.join(), key = at + '|' + a.join() + '|' + q.map(x => x.toFixed(3)).join() + '|' + mat;
    let id = ids.get(key);
    if (id === undefined) { ids.set(key, id = M.length); P.push(...v); A.push(...a, ...q); M.push(mat); lock.push(0); from.push(i); }
    // 재질이 갈리는 자리의 꼭짓점은 경계선을 따라서만 움직인다(meshopt_SimplifyVertex_Protect).
    if (keep) { const f = first.get(at); if (!f) first.set(at, { mat, all: [id] }); else { f.all.push(id); if (f.mat !== mat) f.mixed = true; } }
    I[i] = id;
  }
  for (const [at, f] of first) if (f.mixed || pins?.has(at)) for (const id of f.all) lock[id] = pins?.has(at) ? 1 : 2; // pins: 두 부품이 맞닿는 선의 꼭짓점은 양쪽에서 똑같이 남는다
  const [R] = S.simplifyWithAttributes(I, new Float32Array(P), 3, new Float32Array(A), 6, [normal, normal, normal, color, color, color], new Uint8Array(lock), 0, error, ['ErrorAbsolute', 'Permissive', ...(prune ? ['Prune'] : [])]);
  const out = { p: [], n: [], c: [], m: [], s: [] };
  for (let i = 0; i < R.length; i++) {
    const v = from[R[i]];
    for (let k = 0; k < 3; k++) { out.p.push(p[v * 3 + k]); out.n.push(n[v * 3 + k]); out.c.push(c[v * 3 + k]); }
    if (s) out.s.push(s[v]);
    if (i % 3 === 0) out.m.push(m[v / 3 | 0]);
  }
  return out;
}

// 타이어 색 셋(cars.js의 tyre, wall, groove)
const linear = h => [16, 8, 0].map(b => { const x = (h >> b & 255) / 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; });
const RUBBER = [0x1c1e20, 0x232528, 0x0e1014].map(linear), LAMP = [0xdcf1ff, 0xc8202c, 0x96182a, 0xf59a1c].map(linear), DIGIT = [linear(0x34414a)]; // 전조등, 미등, 방향등. DIGIT: 번호판 숫자 자리표시(얇은 막대라 합치면 사라진다)

// 같은 칠인지 가르는 번호: 그늘과 유리의 밝기 기울기에는 바뀌지 않는다. 칠이 갈리는 선을 지켜야 멀리서 창과 등의 색이 번지지 않는다.
const paintOf = (c, i) => { const [r, g, b] = [c[i], c[i + 1], c[i + 2]], m = Math.max(r, g, b); return m < .045 ? 0 : (m > .5 ? 100 : 200) + Math.round(r / m * 3) * 4 + Math.round(b / m * 3); };

// 바깥에서 보이지 않는 삼각형(실내, 문 안쪽, 바닥)을 고른다. 여러 방향에서 비춰 맨 앞에 남는 것만 보이는 것으로 친다.
export function outside(p, step = .008) {
  const n = p.length / 9, seen = new Uint8Array(n), dirs = [];
  for (const [up, count] of [[.03, 16], [.35, 16], [.8, 8]]) for (let i = 0; i < count; i++) { const a = i / count * 2 * Math.PI; dirs.push([Math.cos(up) * Math.cos(a), Math.sin(up), Math.cos(up) * Math.sin(a)]); }
  const q = new Float32Array(n * 9);
  for (const d of dirs) {
    const h = Math.hypot(d[0], d[2]), u = [-d[2] / h, 0, d[0] / h], v = [d[1] * u[2], d[2] * u[0] - d[0] * u[2], -d[1] * u[0]];
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < n * 9; i += 3) {
      const [a, b, c] = [p[i], p[i + 1], p[i + 2]], x = q[i] = (a * u[0] + c * u[2]) / step, y = q[i + 1] = (a * v[0] + b * v[1] + c * v[2]) / step; q[i + 2] = a * d[0] + b * d[1] + c * d[2];
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    x0 = Math.floor(x0); y0 = Math.floor(y0);
    const W = Math.ceil(x1 - x0) + 1, H = Math.ceil(y1 - y0) + 1, z = new Float32Array(W * H).fill(-1e9), id = new Int32Array(W * H).fill(-1), all = new Uint32Array(n), top = new Uint32Array(n);
    for (let t = 0; t < n; t++) {
      const o = t * 9, ax = q[o] - x0, ay = q[o + 1] - y0, bx = q[o + 3] - x0, by = q[o + 4] - y0, cx = q[o + 6] - x0, cy = q[o + 7] - y0, D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (Math.abs(D) < 1e-6) continue;
      for (let y = Math.ceil(Math.min(ay, by, cy)); y <= Math.max(ay, by, cy); y++) for (let x = Math.ceil(Math.min(ax, bx, cx)); x <= Math.max(ax, bx, cx); x++) {
        const s = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / D, r = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / D;
        if (s < 0 || r < 0 || s + r > 1) continue;
        const depth = q[o + 2] + s * (q[o + 5] - q[o + 2]) + r * (q[o + 8] - q[o + 2]), k = y * W + x;
        all[t]++;
        if (depth > z[k]) { z[k] = depth; id[k] = t; }
      }
    }
    for (const t of id) if (t >= 0) top[t]++;
    // 틈으로 모서리만 살짝 비치는 안쪽 벽은 보이는 것으로 치지 않는다.
    for (let t = 0; t < n; t++) if (top[t] && (top[t] > 24 || top[t] >= all[t] * .3)) seen[t] = 1;
  }
  return seen;
}

// 먼 거리용: 겉모양, 색, 유리, 등은 그대로 두고 화면에서 1픽셀이 안 되는 작은 굴곡과 부품만 없앤다.
// 삼각형이 most개 안에 들 때까지 오차를 키운다. 60 m에서 한 픽셀은 6 cm쯤이다.
export function farGeometry(geo, most) {
  const g = plainWheels(geo.index ? geo.toNonIndexed() : geo);
  for (let e = .025; ; e += .0025) { const r = reduce(g, e, false); if (r.attributes.position.count <= most * 3 || e > .07) return r; }
}
// 일반 형상: 문틈 선을 남기고, 삼각형이 most개 안에 들 때까지만 합친다.
export function stdGeometry(geo, most) {
  for (let e = .004; ; e += .001) { const g = reduce(geo, e, true); if (g.attributes.position.count <= most * 3 || e > .02) return g; }
}
// 멀리서 10픽셀쯤인 바퀴를 타이어 고리와 휠 원판으로 바꾼다. 원판은 옆에서 보이는 살과 틈을 눈에 보이는 밝기로 섞은 색이다. 안쪽이 그늘지는 만큼 0.75배로 어둡게 한다.
function plainWheels(g) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, K = g.attributes.color.array, n = P.length / 9, wheels = [];
  const rubber = t => RUBBER.some(q => q.every((x, k) => Math.abs(K[t * 9 + k] - x) < 6e-4));
  for (const t of Array.from({ length: n }, (_, i) => i).filter(rubber).sort((a, b) => P[a * 9 + 2] - P[b * 9 + 2])) {
    const x = P[t * 9], z = P[t * 9 + 2]; let w = wheels.find(q => q.s === Math.sign(x) && z > q.z0 - .3 && z < q.z1 + .3);
    if (!w) wheels.push(w = { s: Math.sign(x), x0: 9, x1: 0, y0: 9, y1: 0, z0: z, z1: z });
    for (let v = 0; v < 9; v += 3) { const X = Math.abs(P[t * 9 + v]), Y = P[t * 9 + v + 1], Z = P[t * 9 + v + 2]; w.x0 = Math.min(w.x0, X); w.x1 = Math.max(w.x1, X); w.y0 = Math.min(w.y0, Y); w.y1 = Math.max(w.y1, Y); w.z0 = Math.min(w.z0, Z); w.z1 = Math.max(w.z1, Z); }
  }
  // 둥글고 두께가 있는 바퀴 네 개 이상인 차만 다룬다. 이륜차와 색이 다른 차는 그대로 둔다.
  if (wheels.length < 4 || wheels.some(w => w.x1 - w.x0 < .12 || Math.abs(w.y1 - w.y0 - w.z1 + w.z0) > .03)) return g;
  const drop = new Uint8Array(n), p = [], m = [], c = [];
  for (const w of wheels) {
    const R = (w.y1 - w.y0) / 2, y = w.y0 + R, z = (w.z0 + w.z1) / 2, rim = []; let edge = R;
    for (let t = 0; t < n; t++) {
      if ([0, 3, 6].some(v => P[t * 9 + v] * w.s < w.x0 - .005 || P[t * 9 + v] * w.s > w.x1 + .005 || Math.hypot(P[t * 9 + v + 1] - y, P[t * 9 + v + 2] - z) > R + .002)) continue;
      drop[t] = 1;
      if (rubber(t)) { for (const v of [0, 3, 6]) edge = Math.min(edge, Math.hypot(P[t * 9 + v + 1] - y, P[t * 9 + v + 2] - z)); } else rim.push(t);
    }
    const mix = [0, 0, 0]; let hits = 0;
    for (let i = 0; i < 48; i++) for (let j = 0; j < 48; j++) {
      const Y = y + ((i + .5) / 24 - 1) * edge, Z = z + ((j + .5) / 24 - 1) * edge; if (Math.hypot(Y - y, Z - z) > edge) continue;
      let top = -9, at = -1;
      for (const t of rim) {
        const [ax, ay, az, bx, by, bz, cx, cy, cz] = P.subarray(t * 9, t * 9 + 9), D = (by - ay) * (cz - az) - (cy - ay) * (bz - az); if (Math.abs(D) < 1e-9) continue;
        const s = ((Y - ay) * (cz - az) - (cy - ay) * (Z - az)) / D, r = ((by - ay) * (Z - az) - (Y - ay) * (bz - az)) / D; if (s < 0 || r < 0 || s + r > 1) continue;
        const X = (ax + s * (bx - ax) + r * (cx - ax)) * w.s; if (X > top) { top = X; at = t; }
      }
      if (at >= 0) { hits++; for (let k = 0; k < 3; k++) mix[k] += Math.cbrt(K[at * 9 + k]); }
    }
    const col = mix.map(v => .75 * (v / (hits || 1)) ** 3), X = v => v * w.s, k = 16, q = (r, i) => [y + r * Math.sin(i * 2 * Math.PI / k), z + r * Math.cos(i * 2 * Math.PI / k)];
    const put = (V, M, C) => {
      const [u, v] = [1, 2].map(j => V[j].map((x, h) => x - V[0][h])), out = (u[1] * v[2] - u[2] * v[1]) * M[0][0] + (u[2] * v[0] - u[0] * v[2]) * M[0][1] + (u[0] * v[1] - u[1] * v[0]) * M[0][2];
      for (const i of out < 0 ? [0, 2, 1] : [0, 1, 2]) { p.push(...V[i]); m.push(...M[i]); c.push(...C); }
    };
    for (let i = 0; i < k; i++) {
      const [a, b] = [i, i + 1], O = (x, r, j) => [X(x), ...q(r, j)], n0 = j => [0, Math.sin(j * 2 * Math.PI / k), Math.cos(j * 2 * Math.PI / k)], side = [w.s, 0, 0], back = [-w.s, 0, 0], h = w.x1 - .015;
      put([O(w.x0, R, a), O(w.x0, R, b), O(h, R, b)], [n0(a), n0(b), n0(b)], RUBBER[0]); put([O(w.x0, R, a), O(h, R, b), O(h, R, a)], [n0(a), n0(b), n0(a)], RUBBER[0]);
      put([O(h, R, a), O(h, R, b), O(w.x1, edge, b)], [side, side, side], RUBBER[1]); put([O(h, R, a), O(w.x1, edge, b), O(w.x1, edge, a)], [side, side, side], RUBBER[1]);
      put([O(w.x1 - .01, edge, a), O(w.x1 - .01, edge, b), [X(w.x1 - .03), y, z]], [side, side, side], col); put([O(w.x0, R, a), O(w.x0, R, b), [X(w.x0), y, z]], [back, back, back], RUBBER[0]);
    }
  }
  const out = g.clone(), keep = a => Array.from(a.filter((_, i) => !drop[i / 9 | 0])), A = g.attributes.position.constructor;
  for (const [name, a, b] of [['position', P, p], ['normal', N, m], ['color', K, c]]) out.setAttribute(name, new A(new Float32Array(keep(a).concat(b)), 3));
  return out;
}
// 줄이면서 철판이 몇 mm 움직이면 얇은 문틈 선이 그 아래로 묻혀 점선처럼 끊긴다. 선의 꼭짓점을 법선 방향으로 줄어든 철판 바로 위까지 옮긴다.
function settle(line, skin, near = .02, above = .004) {
  const S = skin.p, cell = .12, grid = new Map(), id = (x, y, z) => x + ',' + y + ',' + z, at = v => Math.floor(v / cell);
  for (let o = 0; o < S.length; o += 9) {
    const [a, b] = [Math.min, Math.max].map(f => [0, 1, 2].map(k => at(f(S[o + k], S[o + 3 + k], S[o + 6 + k]) + (f === Math.min ? -near : near))));
    for (let x = a[0]; x <= b[0]; x++) for (let y = a[1]; y <= b[1]; y++) for (let z = a[2]; z <= b[2]; z++) { const k = id(x, y, z); (grid.get(k) || grid.set(k, []).get(k)).push(o); }
  }
  const height = (P, n) => { // 점에서 법선을 따라 가장 가까운 철판까지의 거리. 백미러 다리처럼 겹쳐 지나가는 부품은 멀어서 빠진다
    let top = null;
    for (const o of grid.get(id(...P.map(at))) ?? []) {
      const e = [0, 1, 2].map(k => S[o + 3 + k] - S[o + k]), f = [0, 1, 2].map(k => S[o + 6 + k] - S[o + k]), m = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...m), d = m[0] * n[0] + m[1] * n[1] + m[2] * n[2];
      if (Math.abs(d) < l * .5 || l < 1e-8) continue;
      const q = [0, 1, 2].map(k => S[o + k] - P[k]), h = (m[0] * q[0] + m[1] * q[1] + m[2] * q[2]) / d; if (Math.abs(h) > near) continue;
      const c = [0, 1, 2].map(k => n[k] * h - q[k]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], ee = dot(e, e), ff = dot(f, f), ef = dot(e, f), D = ee * ff - ef * ef, u = (dot(c, e) * ff - dot(c, f) * ef) / D, v = (dot(c, f) * ee - dot(c, e) * ef) / D;
      if (u > -.01 && v > -.01 && u + v < 1.01 && (top === null || Math.abs(h) < Math.abs(top))) top = h;
    }
    return top;
  };
  const p = line.p, n = line.n, lift = (i, h) => { for (let k = 0; k < 3; k++) p[i + k] += n[i + k] * h; };
  for (let i = 0; i < p.length; i += 3) { const h = height(p.slice(i, i + 3), n.slice(i, i + 3)); if (h !== null) lift(i, h + above); }
  // 긴 조각의 가운데가 불룩한 철판에 묻히면 그 양 끝을 함께 든다
  const up = new Map(), key = i => [0, 1, 2].map(k => Math.round(p[i + k] * 1e4)).join(), keys = Array.from({ length: p.length / 3 }, (_, i) => key(i * 3));
  for (let t = 0; t < p.length; t += 9) for (const [a, b] of [[0, 3], [3, 6], [6, 0]]) for (const w of [.2, .35, .5, .65, .8]) {
    const on = q => [0, 1, 2].map(k => q[t + a + k] * (1 - w) + q[t + b + k] * w), h = height(on(p), on(n)); if (h === null || h < -.001) continue;
    for (const v of [a, b]) { const k = keys[(t + v) / 3]; up.set(k, Math.max(up.get(k) ?? 0, Math.min(h + .002, .01))); }
  }
  keys.forEach((k, i) => { if (up.has(k)) lift(i * 3, up.get(k)); });
  return line;
}
function reduce(geo, error, lines, visible) {
  const g = geo.index ? geo.toNonIndexed() : geo, { position, normal, color } = g.attributes;
  const seen = visible ? visible.slice() : outside(position.array), P = position.array;
  // 문틈 같은 1 cm 안쪽의 검은 선: 멀리서는 점점이 끊겨 반짝이므로 빼고, 일반 형상에서는 따로 줄여 줄어든 철판 위에 다시 얹는다.
  const slit = t => {
    if (!seen[t] || color.array[t * 9] >= .0055 || color.array[t * 9 + 2] >= .0065) return false;
    const e = [0, 1, 2].map(k => [0, 1, 2].map(j => P[t * 9 + (k + 1) % 3 * 3 + j] - P[t * 9 + k * 3 + j])), [a, b] = e;
    const area = Math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]);
    return area / Math.max(...e.map(v => Math.hypot(...v))) < .0095;
  }, slits = Uint8Array.from(seen, (_, t) => +slit(t));
  if (!lines) slits.forEach((q, t) => { if (q) seen[t] = 0; });
  // 타이어와 등은 따로 줄인다. 타이어는 둘레가 둥글어야 하고, 등은 작아도 남아야 밤에 켜진다.
  const is = (t, list) => [0, 1, 2].every(v => list.some(q => q.every((x, k) => Math.abs(color.array[t * 9 + v * 3 + k] - x) < 2e-4)));
  const kind = Uint8Array.from(seen, (s, t) => s && (slits[t] ? 4 : is(t, RUBBER) ? 2 : is(t, LAMP) || lines && is(t, DIGIT) ? 3 : 1));
  const part = (want, e, o) => {
    const pick = a => a.array.filter((_, i) => kind[i / 9 | 0] === want), p = pick(position), q = pick(color);
    return p.length ? simplify({ p, n: pick(normal), c: q, m: Float64Array.from({ length: p.length / 9 }, (_, i) => paintOf(q, i * 9)) }, e, { prune: true, ...o }) : { p: [], n: [], c: [] };
  };
  const r = part(1, error, { normal: .02, color: .12 }), w = part(2, error / 2, { normal: .01, color: .05 }), l = part(3, error / 2, { normal: .01, prune: false }), g4 = lines ? settle(part(4, .0018 + Math.max(0, error - .01) * .7, { normal: .003, prune: false }), r) : { p: [], n: [], c: [] };
  const out = g.clone();
  for (const [k, v] of [['position', r.p.concat(w.p, l.p, g4.p)], ['normal', r.n.concat(w.n, l.n, g4.n)], ['color', r.c.concat(w.c, l.c, g4.c)]]) out.setAttribute(k, new position.constructor(new Float32Array(v), 3));
  return out;
}

// 플레이어가 모는 차: 문이 열리고 안이 보이므로 부품을 나눈 채로 줄이고 실내도 남긴다. 닫힌 차에서 안 보이는 면은 더 크게 줄인다.
// parts: [{geo, world}] 로컬 좌표 형상과 차 좌표로 옮긴 꼭짓점. wheel이면 혼자 돌아가므로 차체에 가린 면도 남긴다.
export function lightParts(parts, most) {
  const flat = new Float32Array(parts.reduce((n, q) => n + q.world.length, 0)); let at = 0;
  for (const q of parts) { flat.set(q.world, at); q.at = at / 9; at += q.world.length; }
  const seen = outside(flat), join = (a, b) => { const g = a.clone(); for (const k of ['position', 'normal', 'color']) g.setAttribute(k, new a.attributes[k].constructor(new Float32Array([...a.attributes[k].array, ...b[k[0]]]), 3)); return g; };
  for (const q of parts) {
    const { position, normal, color } = q.geo.attributes, n = position.count / 3;
    q.seen = q.wheel ? new Uint8Array(n).fill(1) : seen.slice(q.at, q.at + n);
    const pick = a => a.array.filter((_, i) => !q.seen[i / 9 | 0]), p = pick(position), c = pick(color);
    q.rest = p.length ? simplify({ p, n: pick(normal), c, m: Float64Array.from({ length: p.length / 9 }, (_, i) => paintOf(c, i * 9)) }, .02, { normal: .02, color: .12, prune: true }) : { p: [], n: [], c: [] };
  }
  for (let e = .004; ; e += .001) {
    const out = parts.map(q => join(reduce(q.geo, e, true, q.seen), q.rest));
    if (out.reduce((n, g) => n + g.attributes.position.count, 0) <= most * 3 || e > .02) return out;
  }
}
// 저장 형식의 8비트 색을 거치며 어긋난 타이어와 등 색을 원래 값으로 되돌린다.
export function snapPaint(color) {
  const byte = v => Math.round(Math.max(0, v) ** (1 / 2.2) * 255), list = [...RUBBER, ...LAMP].map(c => [c, c.map(byte).join()]);
  for (let i = 0; i < color.length; i += 3) { const k = [0, 1, 2].map(j => byte(color[i + j])).join(), hit = list.find(q => q[1] === k); if (hit) color.set(hit[0], i); }
  return color;
}
