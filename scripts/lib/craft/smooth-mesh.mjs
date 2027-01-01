// 매끈한 형상 도구 (비행기, 헬리콥터, 낙하산, 발사체가 같이 씀). three 없이 순수 배열만 만들어 node 시험에서도 그대로 돈다.
// 메시 M = { p, n, c }: 삼각형마다 꼭짓점 3개(위치, 부드러운 법선, 선형 색). 좌표는 앞 +z, 위 +y, 왼쪽 +x, 단위 m.
// 창, 문틈, 줄무늬, 글자는 겉면 위에 덧붙이지 않고 겉면 삼각형을 그 모양으로 잘라 색(또는 유리 메시)을 바꾼다. 그래서 멀리서도 겹쳐 떨리지 않는다.
const { sin, cos, abs, min, max, sqrt, acos, hypot, sign, PI } = Math;
export const mesh = () => ({ p: [], n: [], c: [] });
const LIN = new Map();
/** 0xrrggbb 를 선형 색으로 (three Color.setHex 와 같은 식) */
export const linear = h => LIN.get(h) || LIN.set(h, [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)).get(h);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = a => { const l = sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix = (a, b, t) => a.length === 3 ? [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] : a.length === 2 ? [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] : a.map((v, i) => v + (b[i] - v) * t);

/** 삼각형 하나. 감는 방향은 법선에 맞춘다(양면 재질이 뒷면 법선을 뒤집기 때문) */
export function tri(M, hex, a, b, c, na, nb, nc) {
  const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = c[0] - a[0], y2 = c[1] - a[1], z2 = c[2] - a[2];
  const gx = y1 * z2 - z1 * y2, gy = z1 * x2 - x1 * z2, gz = x1 * y2 - y1 * x2;
  if (gx * gx + gy * gy + gz * gz < 1e-20) return;
  if (!na) na = nb = nc = unit([gx, gy, gz]);
  else if (gx * (na[0] + nb[0] + nc[0]) + gy * (na[1] + nb[1] + nc[1]) + gz * (na[2] + nb[2] + nc[2]) < 0) { let t = b; b = c; c = t; t = nb; nb = nc; nc = t; }
  const k = linear(hex), r = k[0], g = k[1], l = k[2];
  M.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); M.n.push(na[0], na[1], na[2], nb[0], nb[1], nb[2], nc[0], nc[1], nc[2]); M.c.push(r, g, l, r, g, l, r, g, l);
}
export const quad = (M, hex, a, b, c, d, na, nb, nc, nd) => { tri(M, hex, a, b, c, na, nb, nc); tri(M, hex, a, c, d, na, nc, nd); };
/** src 를 M 에 옮겨 붙인다: 축 둘레 회전, 좌우 대칭, 이동 */
export function append(M, src, { at = [0, 0, 0], axis = 'y', turn = 0, mirror = 1 } = {}) {
  const C = cos(turn), S = sin(turn), [i, j] = axis === 'x' ? [1, 2] : axis === 'y' ? [2, 0] : [0, 1];
  const rot = v => { const o = [v[0] * mirror, v[1], v[2]], a = o[i], b = o[j]; o[i] = a * C - b * S; o[j] = a * S + b * C; return o; };
  const get = (a, k) => [a[k], a[k + 1], a[k + 2]];
  for (let t = 0; t < src.p.length; t += 9) for (const k of mirror < 0 ? [0, 6, 3] : [0, 3, 6]) {
    M.p.push(...add(rot(get(src.p, t + k)), at)); M.n.push(...rot(get(src.n, t + k))); M.c.push(...get(src.c, t + k));
  }
  return M;
}

// ---------- 겉면 조각내기 ----------
const area = P => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; };
function cut(P, a, b) { // 직선 a->b 의 왼쪽(안)과 오른쪽(밖)
  const inn = [], out = [], d = q => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]);
  for (let i = 0; i < P.length; i++) {
    const p = P[i], q = P[(i + 1) % P.length], dp = d(p), dq = d(q);
    if (dp >= 0) inn.push(p); if (dp <= 0) out.push(p);
    if (dp * dq < 0) { const m = mix(p, q, dp / (dp - dq)); inn.push(m); out.push(m); }
  }
  return [inn, out];
}
const solid = P => P.length > 2 && abs(area(P)) > 1e-9;
/**
 * 겉면 S(u, v) 를 us x vs 칸으로 나눠 만든다. regions 는 [{ poly: 볼록 다각형 [[u, v]...], hex, to }] 이고 먼저 온 것이 이긴다.
 * to 가 메시면 그쪽에(유리), null 이면 뚫는다. hex 는 수 또는 (u, v) => 수.
 */
export function skin(M, S, us, vs, base, regions = []) {
  const nu = us.length, nv = vs.length, u0 = us[0], u1 = us[nu - 1], v0 = vs[0], v1 = vs[nv - 1], eu = (u1 - u0) * 1e-4, ev = (v1 - v0) * 1e-4;
  const lim = (x, a, b) => a < b ? min(b, max(a, x)) : min(a, max(b, x));
  const normal = (u, v) => {
    for (const k of [1, 30]) {
      const a = lim(u, u0 + eu * (k - 1), u1 - eu * (k - 1)), b = lim(v, v0 + ev * (k - 1), v1 - ev * (k - 1));
      const g = cross(sub(S(lim(a + eu, u0, u1), b), S(lim(a - eu, u0, u1), b)), sub(S(a, lim(b + ev, v0, v1)), S(a, lim(b - ev, v0, v1))));
      if (hypot(...g) > 1e-13) return unit(g);
    }
    return [0, 1, 0];
  };
  const P = us.map(u => vs.map(v => S(u, v))), N = us.map(u => vs.map(v => normal(u, v)));
  // 고리 가운데에서 바깥을 보게
  let out = 0;
  for (let i = 0; i < nu; i++) { const c = P[i].reduce((a, q) => add(a, q, 1 / nv), [0, 0, 0]); for (let j = 0; j < nv; j++) out += dot(N[i][j], sub(P[i][j], c)); }
  if (out < 0) for (const r of N) r.forEach((n, j) => { r[j] = [-n[0], -n[1], -n[2]]; });
  const R = regions.map(r => {
    // 같은 점이 이어지면(띠의 뾰족한 끝) 자르는 선이 서지 않아 면이 두 번 생긴다
    const o = r.poly.filter((a, i, l) => { const b = l[(i + 1) % l.length]; return abs(a[0] - b[0]) > 1e-9 || abs(a[1] - b[1]) > 1e-9; }), q = area(o) < 0 ? o.reverse() : o, x = q.map(k => k[0]), y = q.map(k => k[1]);
    return { ...r, poly: q, b: [min(...x), max(...x), min(...y), max(...y)] };
  }).filter(r => abs(area(r.poly)) > 1e-10);
  const emit = (T, hex, poly, i, j) => {
    const at = ([u, v]) => {
      const s = (u - us[i]) / (us[i + 1] - us[i]), t = (v - vs[j]) / (vs[j + 1] - vs[j]), a = (1 - s) * (1 - t), b = s * (1 - t), c = s * t, d = (1 - s) * t;
      const f = A => { const p = A[i][j], q = A[i + 1][j], r = A[i + 1][j + 1], w = A[i][j + 1]; return [p[0] * a + q[0] * b + r[0] * c + w[0] * d, p[1] * a + q[1] * b + r[1] * c + w[1] * d, p[2] * a + q[2] * b + r[2] * c + w[2] * d]; };
      return [f(P), unit(f(N))];
    };
    const q = poly.map(at), h = typeof hex === 'function' ? hex(...poly.reduce((a, k) => [a[0] + k[0] / poly.length, a[1] + k[1] / poly.length], [0, 0])) : hex;
    for (let k = 1; k < q.length - 1; k++) tri(T, h, q[0][0], q[k][0], q[k + 1][0], q[0][1], q[k][1], q[k + 1][1]);
  };
  for (let i = 0; i < nu - 1; i++) for (let j = 0; j < nv - 1; j++) {
    const a0 = min(us[i], us[i + 1]), a1 = max(us[i], us[i + 1]), b0 = min(vs[j], vs[j + 1]), b1 = max(vs[j], vs[j + 1]);
    const near = R.filter(r => r.b[0] < a1 && r.b[1] > a0 && r.b[2] < b1 && r.b[3] > b0);
    if (!near.length && typeof base !== 'function') { quad(M, base, P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1], N[i][j], N[i + 1][j], N[i + 1][j + 1], N[i][j + 1]); continue; }
    let left = [[[a0, b0], [a1, b0], [a1, b1], [a0, b1]]];
    for (const r of near) {
      if (!left.length) break;
      const next = [];
      for (const piece of left) {
        let inn = piece; const outs = [];
        for (let k = 0; k < r.poly.length && solid(inn); k++) { const [a, b] = cut(inn, r.poly[k], r.poly[(k + 1) % r.poly.length]); if (solid(b)) outs.push(b); inn = a; }
        if (solid(inn)) { next.push(...outs); if (r.to !== null) emit(r.to || M, r.hex, inn, i, j); } else next.push(piece);
      }
      left = next;
    }
    for (const piece of left) emit(M, base, piece, i, j);
  }
}
export const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
/** 볼록 다각형 모서리를 둥글린다. k 는 두 번째 좌표 한 칸이 첫 좌표 몇 m 인지 */
export function round(poly, r, k = 1, n = 3) {
  const out = [];
  poly.forEach((b, i) => {
    const a = poly[(i + poly.length - 1) % poly.length], c = poly[(i + 1) % poly.length], len = q => hypot(q[0] - b[0], (q[1] - b[1]) * k);
    const A = mix(b, a, min(.45, r / len(a))), C = mix(b, c, min(.45, r / len(c)));
    for (let t = 0; t <= n; t++) { const s = t / n; out.push(mix(mix(A, b, s), mix(b, C, s), s)); }
  });
  return out;
}
/** 다각형 둘레의 가는 선(문틈, 점검창) */
export const outline = (poly, w, hex, k = 1) => poly.map((a, i) => {
  const b = poly[(i + 1) % poly.length], dx = b[0] - a[0], dy = (b[1] - a[1]) * k, l = hypot(dx, dy) || 1, ox = -dy / l * w / 2, oy = dx / l * w / 2 / k;
  return { poly: [[a[0] + ox, a[1] + oy], [b[0] + ox, b[1] + oy], [b[0] - ox, b[1] - oy], [a[0] - ox, a[1] - oy]], hex };
});

// ---------- 동체 ----------
/** 단조 3차 보간: rows [[t, ...값]] (t 오름차순) */
export function curve(rows) {
  const n = rows.length, m = rows[0].length - 1, t = rows.map(r => r[0]), D = [];
  for (let k = 1; k <= m; k++) {
    const d = [], g = []; for (let i = 0; i < n - 1; i++) d.push((rows[i + 1][k] - rows[i][k]) / (t[i + 1] - t[i]));
    for (let i = 0; i < n; i++) g.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
    D.push(g);
  }
  return x => {
    let i = 0; while (i < n - 2 && x > t[i + 1]) i++;
    const h = t[i + 1] - t[i], s = min(1, max(0, (x - t[i]) / h)), s2 = s * s, s3 = s2 * s;
    return D.map((g, k) => (2 * s3 - 3 * s2 + 1) * rows[i][k + 1] + (s3 - 2 * s2 + s) * h * g[i] + (3 * s2 - 2 * s3) * rows[i + 1][k + 1] + (s3 - s2) * h * g[i + 1]);
  };
}
/**
 * 동체: rows [[z, 반폭, 밑 y, 위 y, 가장 넓은 y, 위쪽 각짐, 아래쪽 각짐]] (앞에서 뒤로, 각짐 2 는 타원).
 * 앞 끝에서 잰 거리의 제곱근으로 보간해 코가 둥글게 닫힌다. at(s)(z, v): v 0 은 배 한가운데, 1 은 등 한가운데, s 는 1 왼쪽 -1 오른쪽
 */
export function hull(rows) {
  const tip = rows[0][0] + 1e-6, f = curve(rows.map(r => [sqrt(tip - r[0]), ...r.slice(1)]));
  const memo = new Map(), sec = z => { let q = memo.get(z); if (!q) memo.set(z, q = f(sqrt(max(0, tip - z)))); return q; };
  const at = s => (z, v) => {
    const [w, y0, y1, yc, nt, nb] = sec(z), a = (v - .5) * PI, S = sin(a), C = max(0, cos(a)), n = S > 0 ? nt : nb;
    return [s * max(0, w) * C ** (2 / n), yc + sign(S) * abs(S) ** (2 / n) * (S > 0 ? y1 - yc : yc - y0), z];
  };
  /** 옆에서 본 높이 y 를 v 로 */
  const v = (z, y) => { const [, y0, y1, yc, nt, nb] = sec(z), q = (y - yc) / (y > yc ? y1 - yc : yc - y0), k = min(1, abs(q)) ** ((y > yc ? nt : nb) / 2); return .5 + sign(q) * Math.asin(k) / PI; };
  return { sec, at, v, side: P => P.map(([z, y]) => [z, v(z, y)]), z0: rows[0][0], z1: rows[rows.length - 1][0] };
}
/** 고리 위치: 앞 끝은 촘촘히(제곱 간격), 그다음은 고르게 */
export const rings = (z0, zm, z1, a, b) => [...span(0, 1, a).map(t => z0 + (zm - z0) * t * t), ...span(zm, z1, b).slice(1)];
/** 띠: 점 [[z, y아래, y위]...] 를 잇는 볼록 조각들 */
export const band = (H, pts, hex) => pts.slice(1).map((b, i) => { const a = pts[i]; return { poly: H.side([[a[0], a[1]], [b[0], b[1]], [b[0], b[2]], [a[0], a[2]]]), hex }; });
export function hullSkin(M, H, us, nv, base, regions = () => [], cap = 0) {
  for (const s of [1, -1]) skin(M, H.at(s), us, span(0, 1, nv), base, regions(s));
  if (cap) { // 뒤끝 막기
    const z = us[us.length - 1], q = [...span(0, 1, nv).map(v => H.at(1)(z, v)), ...span(1, 0, nv).map(v => H.at(-1)(z, v))], c = q.reduce((a, k) => add(a, k, 1 / q.length), [0, 0, 0]), n = [0, 0, -1];
    q.forEach((a, i) => tri(M, cap, c, a, q[(i + 1) % q.length], n, n, n));
  }
}

// ---------- 날개, 깃 ----------
const NACA = f => 5 * (.2969 * sqrt(f) - .126 * f - .3516 * f * f + .2843 * f ** 3 - .1036 * f ** 4);
/** 시위 위치 f(0 앞전, 1 뒷전)를 날개 둘레 v 로: 윗면 1, 아랫면 -1 */
export const chordV = (f, up) => up > 0 ? 1 - acos(2 * f - 1) / (2 * PI) : acos(2 * f - 1) / (2 * PI);
/**
 * 날개: secs [{ at: 앞전 자리, c 시위, t 두께비, m 휨, up 두께 방향, back 시위 방향 }]. 조각 좌표 u 는 구간 번호(0, 1, 2...), v 는 chordV
 */
export function wing(M, secs, base, regions = [], { nu = 6, nv = 28, mirror = 1, cap = true } = {}) {
  const S = (u, v) => {
    const i = min(secs.length - 2, max(0, Math.floor(u))), t = u - i, A = secs[i], B = secs[i + 1], L = (k, d) => (A[k] ?? d) + ((B[k] ?? d) - (A[k] ?? d)) * t;
    const f = (1 + cos(2 * PI * v)) / 2, c = L('c'), m = L('m', 0), yt = NACA(f) * L('t'), up = unit(mix(A.up || [0, 1, 0], B.up || [0, 1, 0], t)), back = unit(mix(A.back || [0, 0, -1], B.back || [0, 0, -1], t));
    const camber = m * (f < .4 ? (.8 * f - f * f) / .16 : (.2 + .8 * f - f * f) / .36);
    const q = add(add(mix(A.at, B.at, t), back, f * c), up, (camber + (v > .5 ? yt : -yt)) * c);
    return [q[0] * mirror, q[1], q[2]];
  };
  const us = span(0, secs.length - 1, (secs.length - 1) * nu), vs = span(0, 1, nv);
  skin(M, S, us, vs, base, regions);
  if (cap) for (const [u, d] of [[0, -1], [secs.length - 1, 1]]) {
    const a = S(max(0, u - .01), .5), b = S(min(secs.length - 1, u + .01), .5), n = unit(sub(b, a).map(k => k * d)), h = typeof base === 'function' ? base(u, .5) : base;
    for (let j = 0; j < nv / 2; j++) quad(M, h, S(u, vs[j]), S(u, vs[j + 1]), S(u, vs[nv - j - 1]), S(u, vs[nv - j]), n, n, n, n);
  }
  return S;
}
/** 날개 위 네모 조각: 구간 u0~u1, 시위 f0~f1 */
export const patch = (u0, u1, f0, f1, up, hex, g0 = f0, g1 = f1) => ({ poly: [[u0, chordV(f0, up)], [u1, chordV(g0, up)], [u1, chordV(g1, up)], [u0, chordV(f1, up)]], hex });
/** 조종면 틈: 앞 가장자리와 양옆 가는 선(윗면, 아랫면) */
export const flapGap = (u0, u1, f, hex, w = .008, wu = .008) => [1, -1].flatMap(s => [patch(u0, u1, f, f + w, s, hex), patch(u0 - wu, u0 + wu, f, 1, s, hex), patch(u1 - wu, u1 + wu, f, 1, s, hex)]);

// ---------- 둥근 부품 ----------
const basis = d => { const a = unit(d), r = abs(a[1]) > .9 ? [0, 0, 1] : [0, 1, 0], x = unit(cross(r, a)); return [x, cross(a, x), a]; };
/** 돌린 몸: prof [[반지름, 축 위치]...], hex 는 수 또는 구간별 배열. 꺾임이 크면 모서리를 세운다. arc 로 일부만 */
export function lathe(M, prof, hex, { at = [0, 0, 0], dir = [0, 1, 0], seg = 24, from = 0, arc = 2 * PI, crease = .75 } = {}) {
  const [X, Y, Z] = basis(dir), n = prof.length - 1, sn = [];
  for (let i = 0; i < n; i++) { const dr = prof[i + 1][0] - prof[i][0], dt = prof[i + 1][1] - prof[i][1], l = hypot(dr, dt) || 1; sn.push([dt / l, -dr / l]); }
  const vn = (i, k) => { const o = sn[k]; return o && o[0] * sn[i][0] + o[1] * sn[i][1] > crease ? [o[0] + sn[i][0], o[1] + sn[i][1]] : sn[i]; };
  const pt = (q, a) => add(add(add(at, X, q[0] * cos(a)), Y, q[0] * sin(a)), Z, q[1]), nm = (q, a) => unit(add(add([Z[0] * q[1], Z[1] * q[1], Z[2] * q[1]], X, q[0] * cos(a)), Y, q[0] * sin(a)));
  for (let i = 0; i < n; i++) {
    const h = Array.isArray(hex) ? hex[i] : hex, na = vn(i, i - 1), nb = vn(i, i + 1); if (h == null) continue;
    for (let k = 0; k < seg; k++) { const a = from + arc * k / seg, b = from + arc * (k + 1) / seg; quad(M, h, pt(prof[i], a), pt(prof[i + 1], a), pt(prof[i + 1], b), pt(prof[i], b), nm(na, a), nm(nb, a), nm(nb, b), nm(na, b)); }
  }
}
/** 관: 점들을 부드럽게 잇는다. r 은 수 또는 t => 수, flat 은 [옆, 위] 납작함, soft 면 곡선으로 */
export function tube(M, pts, r, hex, { seg = 10, soft = false, flat = null, cap = true, step = 5, up = null } = {}) {
  let q = pts;
  if (soft) { const f = curve(pts.map((p, i) => [i, ...p])); q = span(0, pts.length - 1, (pts.length - 1) * step).map(f); }
  const n = q.length, R = t => typeof r === 'function' ? r(t) : r; let X = up && unit(up), prev = null;
  const T = q.map((_, i) => unit(sub(q[min(n - 1, i + 1)], q[max(0, i - 1)]))), ring = [];
  for (let i = 0; i < n; i++) {
    X ||= basis(T[i])[0]; X = unit(add(X, T[i], -dot(X, T[i]))); const Y = cross(T[i], X), s = R(i / (n - 1)), [fx, fy] = flat || [1, 1];
    ring.push(Array.from({ length: seg + 1 }, (_, k) => { const a = 2 * PI * k / seg; return [add(add(q[i], X, cos(a) * s * fx), Y, sin(a) * s * fy), unit(add(X.map(v => v * cos(a) / fx), Y, sin(a) / fy))]; }));
    if (prev) for (let k = 0; k < seg; k++) { const [a, b, c, d] = [prev[k], ring[i][k], ring[i][k + 1], prev[k + 1]]; quad(M, hex, a[0], b[0], c[0], d[0], a[1], b[1], c[1], d[1]); }
    prev = ring[i];
  }
  if (cap) for (const [i, d] of [[0, -1], [n - 1, 1]]) { const nn = T[i].map(v => v * d); for (let k = 0; k < seg; k++) tri(M, hex, q[i], ring[i][k][0], ring[i][k + 1][0], nn, nn, nn); }
}
/** 타원체 */
export function blob(M, at, [rx, ry, rz], hex, seg = 16) {
  const S = (u, v) => { const a = (u - .5) * PI, b = v * 2 * PI; return [at[0] + rx * cos(a) * cos(b), at[1] + ry * cos(a) * sin(b), at[2] + rz * sin(a)]; };
  skin(M, S, span(0, 1, max(6, seg >> 1)), span(0, 1, seg), hex);
}
/** 모서리를 둥글린 상자: 가운데, 크기, 둥글기, tilt 는 x 축 둘레 기울기(+ 는 위가 뒤로) */
export function rbox(M, hex, [x, y, z], [w, h, d], r = .02, tilt = 0) {
  const e = [w / 2, h / 2, d / 2], b = min(r, ...e.map(v => v * .8)), C = cos(tilt), S = sin(tilt);
  const rot = v => [v[0], v[1] * C + v[2] * S, v[2] * C - v[1] * S], P = v => add([x, y, z], rot(v));
  const V = (s, ax) => P(s.map((k, i) => k * (i === ax ? e[i] : e[i] - b))), N = (s, ax) => rot([0, 1, 2].map(i => i === ax ? s[i] : 0));
  const put = (l) => { const v = l.map(([s, a]) => [V(s, a), N(s, a)]); if (v.length === 3) tri(M, hex, v[0][0], v[1][0], v[2][0], v[0][1], v[1][1], v[2][1]); else quad(M, hex, v[0][0], v[1][0], v[2][0], v[3][0], v[0][1], v[1][1], v[2][1], v[3][1]); };
  for (let ax = 0; ax < 3; ax++) {
    const i = (ax + 1) % 3, j = (ax + 2) % 3, at = (a, p, q) => { const s = [0, 0, 0]; s[ax] = a; s[i] = p; s[j] = q; return s; };
    for (const a of [-1, 1]) put([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => [at(a, p, q), ax]));
    for (const p of [-1, 1]) for (const q of [-1, 1]) put([[at(-1, p, q), i], [at(1, p, q), i], [at(1, p, q), j], [at(-1, p, q), j]]);
  }
  for (const a of [-1, 1]) for (const p of [-1, 1]) for (const q of [-1, 1]) put([[[a, p, q], 0], [[a, p, q], 1], [[a, p, q], 2]]);
}

// ---------- 획 글자 (글꼴 파일 없이 곧은 획으로, 너비 .62 높이 1 칸) ----------
const ring8 = (x, y, rx, ry) => Array.from({ length: 16 }, (_, i) => { const a = i * PI / 8, b = a + PI / 8; return [x + rx * cos(a), y + ry * sin(a), x + rx * cos(b), y + ry * sin(b)]; });
const GLYPH = {
  K: [[.08, 0, .08, 1], [.58, 1, .1, .45], [.24, .58, .6, 0]], O: ring8(.32, .5, .26, .44), P: [[.08, 0, .08, 1], [.08, .94, .4, .94], [.4, .94, .55, .82], [.55, .82, .55, .58], [.55, .58, .4, .46], [.4, .46, .08, .46]],
  L: [[.08, 0, .08, 1], [.02, .06, .55, .06]], I: [[.3, 0, .3, 1]], C: ring8(.34, .5, .28, .44).filter((_, i) => i > 1 && i < 14), E: [[.08, 0, .08, 1], [.08, .06, .55, .06], [.08, .5, .48, .5], [.08, .94, .55, .94]], '-': [[.12, .48, .5, .48]],
  1: [[.36, 0, .36, 1], [.36, .96, .16, .8]], 9: [...ring8(.32, .69, .24, .26), [.56, .69, .54, .34], [.54, .34, .2, .05]],
  응: [...ring8(.45, .81, .21, .14), [.04, .5, .86, .5], ...ring8(.45, .19, .21, .14)], 급: [[.16, .94, .72, .94], [.7, .96, .7, .66], [.04, .56, .86, .56], [.2, .42, .2, .04], [.7, .42, .7, .04], [.2, .25, .7, .25], [.2, .05, .7, .05]],
  의: [...ring8(.35, .7, .22, .2), [.04, .3, .68, .3], [.84, 1, .84, 0]], 료: [[.16, .95, .72, .95], [.7, .97, .7, .74], [.72, .74, .16, .74], [.18, .76, .18, .53], [.16, .53, .74, .53], [.31, .4, .31, .12], [.6, .4, .6, .12], [.04, .1, .86, .1]],
  경: [[.06, .92, .46, .92], [.42, .95, .3, .55], [.72, 1, .72, .42], [.5, .82, .72, .82], [.5, .62, .72, .62], ...ring8(.46, .19, .24, .16)],
  찰: [[.2, 1, .34, 1], [.04, .85, .52, .85], [.28, .85, .08, .5], [.28, .75, .5, .5], [.7, 1, .7, .45], [.7, .72, .86, .72], [.1, .4, .74, .4], [.72, .42, .72, .22], [.74, .22, .12, .22], [.13, .24, .13, .03], [.1, .03, .78, .03]],
};
/** 글자를 동체 옆면 조각으로. z 는 글자 왼쪽 끝(왼쪽 면에서는 뒤로, 오른쪽 면에서는 앞으로 읽어 나감), y 는 밑, h 는 높이 */
export function letters(H, s, text, z, y, h, hex, { w = .13, gap = .82, slant = 0 } = {}) {
  const out = []; let x0 = 0;
  for (const ch of text) {
    const wide = ch > '가' ? 1.02 : gap;
    for (const [a, b, c, d] of GLYPH[ch] || []) {
      const l = hypot(c - a, d - b), ux = (c - a) / l, uy = (d - b) / l, e = w * .5, q = (x, v) => [z - s * (x0 + x + v * slant) * h, y + v * h];
      out.push({ poly: H.side([q(a - ux * e * .6 - uy * e, b - uy * e * .6 + ux * e), q(c + ux * e * .6 - uy * e, d + uy * e * .6 + ux * e), q(c + ux * e * .6 + uy * e, d + uy * e * .6 - ux * e), q(a - ux * e * .6 + uy * e, b - uy * e * .6 - ux * e)]), hex });
    }
    x0 += wide;
  }
  return out;
}
export const textWidth = (text, h, gap = .82) => [...text].reduce((a, ch) => a + (ch > '가' ? 1.02 : gap), 0) * h;

/** 같은 꼭짓점을 합쳐 GPU 로 보낼 배열로: { pos, norm, col, idx } */
export function weld({ p, n, c }) {
  const count = p.length / 3, seen = new Map(), idx = new Uint32Array(count), pos = [], norm = [], col = [];
  for (let i = 0, k = 0; i < count; i++, k += 3) {
    const key = `${Math.round(p[k] * 2e4)},${Math.round(p[k + 1] * 2e4)},${Math.round(p[k + 2] * 2e4)},${Math.round(n[k] * 200)},${Math.round(n[k + 1] * 200)},${Math.round(n[k + 2] * 200)},${c[k]},${c[k + 1]},${c[k + 2]}`;
    let j = seen.get(key);
    if (j === undefined) { seen.set(key, j = seen.size); pos.push(p[k], p[k + 1], p[k + 2]); norm.push(n[k], n[k + 1], n[k + 2]); col.push(c[k], c[k + 1], c[k + 2]); }
    idx[i] = j;
  }
  return { pos: new Float32Array(pos), norm: new Float32Array(norm), col: new Float32Array(col), idx: seen.size < 65536 ? Uint16Array.from(idx) : idx };
}
