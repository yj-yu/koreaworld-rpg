// 학교 운동장(흙, 인조잔디), 주차장, 테니스장, 농구장, 배드민턴장, 축구장
import { blot, circle, mix, mul } from './kit.mjs';

const LINE = '#e6e4da', POST = '#c3c7c8', NET = '#33373a', WOOD = '#a07448', PI = Math.PI;
const pick = (L, far, std, hi) => L === 0 ? far : L === 1 ? std : hi;
const LY = (y, L) => y + (L ? 0 : .02); // 멀리서는 선을 조금 더 띄워 깜빡임을 막는다

const oval = (hx, hz, inset, n) => { const r = hz - inset, cx = hx - inset - r; return [...circle(n, r, cx, 0, -PI / 2, PI / 2), ...circle(n, r, -cx, 0, PI / 2, PI * 1.5)]; };
const inOval = (x, z, hx, hz, inset) => { const r = hz - inset, cx = hx - inset - r; return Math.hypot(Math.max(0, Math.abs(x) - cx), z) - r; };

export function schoolYard(m, L, turf) {
  const hx = 42, hz = 24, Y = .06, cw = .3, seg = pick(L, 8, 16, 24), CURB = '#a5a49c', C1 = '#c3a578', C2 = '#ae8d60', T1 = '#457a43', T2 = '#3b6e3b', TR = '#9b5340';
  m.skirt(hx - .02, hz - .02, -.6, .1, turf ? '#7f7d75' : '#8f7a5c');
  const dirt = (x, z) => {
    const o = inOval(x, z, hx, hz, 2.9), wear = Math.exp(-((o / 1.8) ** 2)) * .5 + Math.exp(-((Math.hypot(Math.abs(x) - 31, z) / 5) ** 2)) * .8 + Math.exp(-((Math.hypot(x, z) / 6) ** 2)) * .35;
    return mul(mix(C1, C2, Math.max(0, Math.min(1, .35 + .45 * blot(x, z, 9) - wear * .6))), 1 + .05 * blot(x + 50, z, 4));
  };
  const X = hx - cw, Z = hz - cw;
  if (!turf) m.ground(X, Z, pick(L, 10, 20, 28), pick(L, 6, 12, 16), Y, dirt);
  else {
    // 우레탄 트랙과 잔디. 겹치지 않게 바깥, 트랙, 잔디를 이어 붙인다
    const A = oval(hx, hz, 1.4, seg), B = oval(hx, hz, 4.4, seg), ax = hx - 1.4 - (hz - 1.4), W = hx - 4.4, n = pick(L, 6, 12, 12);
    const out = ([x, z]) => { const c = Math.sign(x) * ax, dx = x - c, k = Math.min(Z / Math.max(1e-6, Math.abs(z)), Math.abs(dx) > 1e-6 ? (X - ax) / Math.abs(dx) : 1e9); return [c + dx * k, z * k]; };
    A.forEach((p, i) => {
      const j = (i + 1) % A.length, q = A[j], P = out(p), Q = out(q), corner = Math.abs(Math.abs(P[1]) - Math.abs(Q[1])) > 1e-6 && Math.abs(Math.abs(P[0]) - Math.abs(Q[0])) > 1e-6 && Math.sign(p[0]) === Math.sign(q[0]);
      m.floor([p, P, ...(corner ? [[Math.sign(p[0]) * X, Math.sign(p[1] + q[1]) * Z]] : []), Q, q], Y, '#6e8b5b');
      m.floor([p, q, B[j], B[i]], Y, mul(TR, 1 + .06 * blot(p[0], p[1], 7)));
    });
    const cut = (P, x, s) => P.flatMap((p, i) => { const q = P[(i + 1) % P.length], a = (p[0] - x) * s, b = (q[0] - x) * s, o = a >= 0 ? [p] : []; if (a * b < 0) o.push([x, p[1] + (q[1] - p[1]) * a / (a - b)]); return o; });
    for (let i = 0; i < n; i++) m.floor(cut(cut(B, -W + 2 * W * i / n, 1), -W + 2 * W * (i + 1) / n, -1), Y, i & 1 ? T1 : T2);
  }
  // 경계석과 배수로
  const ch = L ? .04 : 0;
  for (const s of [-1, 1]) { m.box(-hx, 0, s > 0 ? hz - cw : -hz, hx, .21, s > 0 ? hz : -hz + cw, CURB, { ch }); m.box(s > 0 ? hx - cw : -hx, 0, -Z, s > 0 ? hx : -hx + cw, .21, Z, CURB, { skip: 'bns' }); }
  const gy = LY(Y + .01, L), G = X - .5, H = Z - .5;
  m.line([[-X + .22, -Z + .22], [X - .22, -Z + .22], [X - .22, Z - .22], [-X + .22, Z - .22]], .44, gy, '#b0aea6', { closed: true });
  if (L) m.line([[-X + .22, -Z + .22], [X - .22, -Z + .22], [X - .22, Z - .22], [-X + .22, Z - .22]], .2, gy + .004, '#4c4f4e', { closed: true });
  if (L === 2) { for (let x = -40.5; x <= 40.5; x += 1) for (const s of [-1, 1]) m.rect(x - .06, s * (Z - .22) - .1, x + .06, s * (Z - .22) + .1, gy + .008, '#8b8e8c'); for (let z = -22.5; z <= 22.5; z += 1) for (const s of [-1, 1]) m.rect(s * (X - .22) - .1, z - .06, s * (X - .22) + .1, z + .06, gy + .008, '#8b8e8c'); }
  // 트랙 줄
  const ly = LY(Y + .012, L), w = pick(L, .24, .13, .11), ink = turf ? LINE : '#e9e3d2';
  for (const i of L ? [1.6, 2.47, 3.33, 4.2] : [1.6, 4.2]) m.line(oval(hx, hz, i, seg), w, ly, ink, { closed: true });
  // 출발선, 가운데 선, 가운데 원, 골문 앞
  if (L) for (const x of [-12, 12]) m.line([[x, 19.8], [x, 22.4]], .13, ly + .002, ink);
  const fz = 16.4, fx = 32, cl = pick(L, .22, .13, .12);
  if (turf) { m.line([[-fx, -fz], [fx, -fz], [fx, fz], [-fx, fz]].map(([a, b]) => [a * .93, b * .93]), cl, ly, ink, { closed: true }); }
  const gx = turf ? fx * .93 : 33.5, top = turf ? fz * .93 : 19.8;
  m.line([[0, -top], [0, top]], cl, ly, ink); m.line(circle(pick(L, 12, 24, 36), 6), cl, ly, ink, { closed: true });
  for (const s of [-1, 1]) {
    m.line([[s * gx, -9], [s * (gx - 8), -9], [s * (gx - 8), 9], [s * gx, 9]], cl, ly, ink);
    if (L) { m.line([[s * gx, -4.5], [s * (gx - 3), -4.5], [s * (gx - 3), 4.5], [s * gx, 4.5]], cl, ly, ink); m.floor(circle(6, .16, s * (gx - 5.5), 0), ly, ink); if (!turf) m.line([[s * gx, -9], [s * gx, 9]], cl, ly, ink); }
  }
  if (L) m.floor(circle(8, .18), ly + .002, ink);
}

export function parking(m, L) {
  const HX = 10, HZ = 8, Y = .05, ly = LY(.06, L), W = '#dddcd4', A = '#6e6f70';
  m.skirt(HX, HZ, -.6, Y, '#6a6b6b');
  // 바퀴가 지나 옅어진 통로와 얼룩
  m.ground(HX, HZ, pick(L, 4, 8, 16), pick(L, 4, 8, 12), Y, (x, z) => mul(mix(A, '#7d7d7b', Math.exp(-((z / 2.2) ** 2)) * .8), 1 + .1 * blot(x + 7, z + 3, 3)));
  const w = pick(L, .15, .12, .12);
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 8; i++) { const x = Math.max(-HX + w / 2, Math.min(HX - w / 2, -HX + i * 2.5)); m.line([[x, s * 3], [x, s * 7.75]], w, ly, W); }
    m.line([[-HX, s * 7.69], [HX, s * 7.69]], w, ly + .001, W);
    for (let i = 0; i < 8; i++) {
      const x = -HX + 1.25 + i * 2.5, z = s * 6.95;
      // 멈춤턱: 검은 고무에 노란 띠
      if (!L) { m.box(x - .85, Y, z - .08, x + .85, .16, z + .08, '#57575a'); continue; }
      for (const o of L === 2 ? [-.52, .52] : [-.5, .5]) {
        const h = .3, sec = [[-.085, Y], [.085, Y], [.05, .16], [-.05, .16]];
        for (let k = 0; k < 3; k++) { const a = x + o - h + k * h * 2 / 3, b = a + h * 2 / 3, c = k === 1 ? '#c9a035' : '#3b3c3f'; for (const [p, q] of [[1, 2], [2, 3], [3, 0]]) m.quad([b, sec[p][1], z + sec[p][0]].map((v, i2) => i2 ? v : a), [b, sec[p][1], z + sec[p][0]], [b, sec[q][1], z + sec[q][0]], [a, sec[q][1], z + sec[q][0]], c); }
        m.poly(sec.map(([d, y]) => [x + o - h, y, z + d]), '#3b3c3f'); m.poly(sec.map(([d, y]) => [x + o + h, y, z + d]).reverse(), '#3b3c3f');
        if (L === 2) for (const d of [-.2, .2]) m.floor(circle(6, .022, x + o + d, z), .162, '#9a9d9e');
      }
      // 기름 얼룩
      if (blot(i * 3.7, s * 5.1, 1) > -.2) m.floor(circle(L === 2 ? 12 : 7, 1).map(([a, b]) => [x + .12 * blot(i, s, .7) + a * (.42 + .1 * blot(i, 3, .9)), s * 4.4 + b * .6]), ly - .005, '#676869');
    }
  }
  // 통로 화살표
  for (const [x, z, d] of [[-4, 1.35, 1], [4, -1.35, -1]]) { m.rect(Math.min(x - d * 1.2, x + d * .3), z - .09, Math.max(x - d * 1.2, x + d * .3), z + .09, ly, W); m.floor([[x + d * .3, z - .32], [x + d * 1.25, z], [x + d * .3, z + .32]], ly, W); }
  if (!L) return;
  // 덧씌운 자리와 배수구
  m.rect(-7.6, -1.9, -4.9, -.7, ly - .003, '#68696b'); m.rect(5.6, .5, 8.9, 1.6, ly - .003, '#6a6b6d');
  m.rect(-.35, -.25, .35, .25, ly, '#4a4c4d'); for (let i = 0; i < (L === 2 ? 7 : 4); i++) { const x = -.27 + i * .54 / (L === 2 ? 6 : 3); m.rect(x - .02, -.2, x + .02, .2, ly + .004, '#8d9091'); }
}

// 그물: 가로세로 가는 띠. 버전마다 줄 수는 달라도 덮는 넓이는 비슷하다. p(u, v): 0..1 → 점
function net(m, p, W, H, nu, nv, w, col = NET, w2 = w) {
  const old = m.noAO; m.noAO = true;
  for (let i = 0; i <= nu; i++) { const a = i / nu, d = w / W / 2; m.sheet(p(a - d, 0), p(a + d, 0), p(a + d, 1), p(a - d, 1), col); }
  for (let j = 0; j <= nv; j++) { const a = j / nv, d = w2 / H / 2; m.sheet(p(0, a - d), p(1, a - d), p(1, a + d), p(0, a + d), col); }
  m.noAO = old;
}
function pad(m, L, hx, hz, out, inn, ix, iz, wear) {
  m.skirt(hx, hz, -1.6, .04, mul(out, .8));
  m.ground(hx, hz, pick(L, 4, 8, 12), pick(L, 2, 4, 6), .04, (x, z) => mul(out, 1 + .07 * blot(x + 9, z, 4)));
  if (inn) m.at([0, .005 + (L ? 0 : .012), 0], {}, () => m.ground(ix, iz, pick(L, 6, 12, 20), pick(L, 4, 6, 10), .04, (x, z) => mul(mix(inn, '#b9bfb4', wear(x, z) * .22), 1 + .05 * blot(x, z + 5, 3))));
}
const lines = (m, L, k) => { const y = LY(.052, L); return (pts, o = {}) => m.line(pts, k * pick(L, 1.6, 1, 1), y + (o.up || 0), LINE, o); };
const bench = (m, L, x, z, len, ry = 0) => m.at([x, 0, z], { ry }, () => { const n = L === 2 ? 4 : 2; if (!L) m.box(-len / 2, .4, -.2, len / 2, .45, .2, WOOD, { skip: '' }); else for (let i = 0; i < n; i++) m.box(-len / 2, .41, -.2 + i * .4 / n + .012, len / 2, .45, -.2 + (i + 1) * .4 / n - .012, WOOD, { skip: '' }); for (const s of [-1, 1]) { m.box(s * (len / 2 - .25) - .03, .04, -.17, s * (len / 2 - .25) + .03, .41, -.11, '#565c60'); m.box(s * (len / 2 - .25) - .03, .04, .11, s * (len / 2 - .25) + .03, .41, .17, '#565c60'); if (L) m.box(s * (len / 2 - .25) - .03, .36, -.11, s * (len / 2 - .25) + .03, .41, .11, '#565c60', { skip: 'ns' }); } });

export function tennis(m, L) {
  pad(m, L, 18, 9, '#4d8563', '#4a7196', 11.885, 5.485, (x, z) => Math.exp(-(((Math.abs(x) - 11.4) / 1.4) ** 2) - (z / 3) ** 2) + .5 * Math.exp(-(((Math.abs(x) - 6) / 1.5) ** 2) - (z / 3.2) ** 2));
  const l = lines(m, L, .07), a = 11.885, b = 5.485, c = 4.115;
  l([[-a, -b], [a, -b], [a, b], [-a, b]], { closed: true }); for (const s of [-1, 1]) { l([[-a, s * c], [a, s * c]]); l([[s * 6.4, -c], [s * 6.4, c]]); l([[s * a, 0], [s * (a - .22), 0]], { up: .001 }); } l([[-6.4, 0], [6.4, 0]]);
  // 그물: 가운데가 처진 1.07 -> .914 m
  const n = pick(L, 1, 4, 8), h = z => .914 + .156 * (Math.abs(z) / 6.4) ** 1.5, r = pick(L, 4, 6, 10);
  for (const s of [-1, 1]) { m.tube([[0, .04, s * 6.4], [0, 1.1, s * 6.4]], .045, r, '#2f5a48', { caps: true }); if (L) m.box(-.07, .6, s * 6.4 - .03 + (s > 0 ? .05 : -.05), .07, .75, s * 6.4 + .03 + (s > 0 ? .05 : -.05), '#8b9092', { skip: '' }); if (L === 2) m.tube([[.07, .68, s * 6.46], [.16, .68, s * 6.46], [.16, .8, s * 6.46]], .012, 5, '#8b9092'); }
  net(m, (u, v) => { const z = u * 12.7 - 6.35; return [0, .08 + (h(z) - .1) * v, z]; }, 12.7, .95, pick(L, 20, 64, 128), pick(L, 3, 6, 11), pick(L, .05, .024, .012));
  const T = L ? n * 2 : 2; for (let i = 0; i < T; i++) { const z0 = -6.36 + 12.72 * i / T, z1 = -6.36 + 12.72 * (i + 1) / T; for (const s of [-1, 1]) { const q = [[s * .012, h(z1) - .055, z1], [s * .012, h(z0) - .055, z0], [s * .012, h(z0), z0], [s * .012, h(z1), z1]]; m.poly(s > 0 ? q : q.reverse(), LINE); } }
  if (L) for (const s of [-1, 1]) { const q = [[s * .014, .06, .025], [s * .014, .06, -.025], [s * .014, .91, -.025], [s * .014, .91, .025]]; m.poly(s > 0 ? q : q.reverse(), LINE); }
  // 심판 의자
  m.at([0, 0, 7.5], {}, () => {
    const M = '#53776a', k = pick(L, 3, 4, 6), t = .024;
    for (const x of [-.32, .32]) { m.tube([[x, .04, .5], [x * .8, 1.45, .2]], t, k, M); m.tube([[x, .04, -.55], [x * .8, 1.45, -.2]], t, k, M); }
    m.box(-.27, 1.43, -.25, .27, 1.48, .22, '#d8d8d2', { skip: '' }); m.box(-.27, 1.52, .2, .27, 1.95, .24, '#d8d8d2', { skip: '' });
    if (!L) return;
    for (const y of [.35, .65, .95, 1.2]) { const z = -.55 + .35 * (y - .04) / 1.41; m.box(-.29, y - .015, z - .04, .29, y + .015, z + .04, M, { skip: '' }); }
    for (const x of [-.29, .29]) m.tube([[x, 1.46, -.2], [x, 1.7, -.2], [x, 1.7, .2]], .016, k, M);
  });
  for (const s of [-1, 1]) bench(m, L, s * 2.6, 7.6, 1.6);
  if (L === 2) { for (const [x, z] of [[-9.2, 2.1], [8.1, -3.3], [10.4, .6]]) m.lathe([[0, .057], [.026, .068], [.034, .09], [.026, .112], [0, .123]], 8, '#b9c04a', { cx: x, cz: z }); }
}

export function basketball(m, L) {
  const l = lines(m, L, .06), r = pick(L, 3, 6, 8), KEY = '#a9583f';
  pad(m, L, 16, 9.5, '#5f7684', '#4d8468', 14, 7.5, (x, z) => Math.exp(-(((Math.abs(x) - 11) / 2.6) ** 2) - (z / 2.6) ** 2));
  const ky = LY(.048, L) + (L ? 0 : -.002); for (const s of [-1, 1]) m.rect(Math.min(s * 14, s * 8.2), -2.45, Math.max(s * 14, s * 8.2), 2.45, ky, KEY); m.floor(circle(pick(L, 10, 20, 32), 1.8), ky, KEY);
  l([[-14, -7.5], [14, -7.5], [14, 7.5], [-14, 7.5]], { closed: true }); l([[0, -7.5], [0, 7.5]]); l(circle(pick(L, 10, 20, 32), 1.8), { closed: true });
  for (const s of [-1, 1]) {
    const f = p => p.map(([x, z]) => [s * x, s * z]);
    l(f([[14, -2.45], [8.2, -2.45], [8.2, 2.45], [14, 2.45]])); l(f(circle(pick(L, 6, 10, 16), 1.8, 8.2, 0, PI / 2, PI * 1.5)));
    // 3점 줄: 옆 직선과 반원
    const a = Math.asin(6.6 / 6.75), cx = 12.425; l(f([[14, 6.6], ...circle(pick(L, 10, 18, 30), 6.75, cx, 0, PI - a, PI + a), [14, -6.6]]));
    if (L) { l(f(circle(10, 1.25, cx, 0, PI / 2, PI * 1.5))); for (const x of [13.1, 12.25, 11.35, 10.5]) for (const z of [-1, 1]) l([[s * x, z * 2.45], [s * x, z * 2.62]]); }
    m.at([0, 0, 0], { ry: s > 0 ? 0 : PI }, () => {
      // 골대: 보호대 두른 기둥, 앞으로 뻗은 팔, 백보드, 링과 그물
      m.tube([[15.3, .04, 0], [15.3, 2.9, 0], [15.15, 3.12, 0], [14.1, 3.3, 0]], pick(L, .1, .085, .085), r, '#4a5458'); m.lathe([[.15, .04], [.15, 1.75], [.09, 1.78]], r, '#35589a', { cx: 15.3 });
      if (L) { m.box(15.05, .04, -.25, 15.55, .07, .25, '#7b8184'); m.tube([[15.28, 2.35, 0], [14.1, 3.0, 0]], .035, r, '#4a5458'); for (const z of [-.45, .45]) m.tube([[14.5, 3.22, 0], [14.06, 3.6, z]], .022, 4, '#4a5458'); }
      m.box(13.97, 2.9, -.9, 14.02, 3.95, .9, '#dedfdc', { skip: '' });
      const q = (z0, z1, y0, y1, c, d = .004) => m.quad([13.97 - d, y0, z0], [13.97 - d, y0, z1], [13.97 - d, y1, z1], [13.97 - d, y1, z0], c);
      const fr = (hz, y0, y1, w, c) => { q(-hz, hz, y0, y0 + w, c); q(-hz, hz, y1 - w, y1, c); q(-hz, -hz + w, y0 + w, y1 - w, c); q(hz - w, hz, y0 + w, y1 - w, c); };
      fr(.9, 2.9, 3.95, .06, '#b6482f'); if (L) fr(.295, 3.05, 3.5, .05, '#b6482f'); if (L) m.box(13.95, 2.87, -.92, 14.04, 2.92, .92, '#565c60', { skip: '' });
      const n = pick(L, 6, 10, 16), ring = circle(n, .225, 13.6, 0); m.tube(ring.map(([x, z]) => [x, 3.05, z]), .014, pick(L, 3, 4, 6), '#c05428', { closed: true }); m.box(13.8, 3.0, -.06, 13.97, 3.06, .06, '#c05428', { skip: '' });
      if (L) { m.noAO = true; const k = L === 2 ? 12 : 6, rr = [.22, .17, .13, .12], ys = [3.04, 2.88, 2.74, 2.62]; for (let j = 0; j < 3; j++) for (let i = 0; i < k; i++) for (const d of [-1, 1]) { const A = (i + (j & 1) / 2) / k * PI * 2, B = A + d * PI / k, w = .05 / k * 6 * .35, P = (a, R, y) => [13.6 + Math.cos(a) * R, y, Math.sin(a) * R]; m.sheet(P(A - w, rr[j], ys[j]), P(A + w, rr[j], ys[j]), P(B + w, rr[j + 1], ys[j + 1]), P(B - w, rr[j + 1], ys[j + 1]), '#d9d8d0'); } m.noAO = false; }
    });
  }
  for (const s of [-1, 1]) bench(m, L, s * 4, 8.6, 1.8);
}

export function badminton(m, L) {
  const l = lines(m, L, .04), a = 6.7, b = 3.05;
  pad(m, L, 8, 4.5, '#5f8a70', '#4f9072', a, b, (x, z) => Math.exp(-(((Math.abs(x) - 3.4) / 1.6) ** 2) - (z / 1.6) ** 2));
  l([[-a, -b], [a, -b], [a, b], [-a, b]], { closed: true });
  for (const s of [-1, 1]) { l([[-a, s * 2.59], [a, s * 2.59]]); l([[s * 1.98, -b], [s * 1.98, b]]); l([[s * 5.94, -b], [s * 5.94, b]]); l([[s * 1.98, 0], [s * a, 0]]); m.tube([[0, .04, s * b], [0, 1.59, s * b]], .025, pick(L, 4, 6, 8), '#3c6e94', { caps: true }); if (L) { m.lathe([[.17, .04], [.17, .09], [.05, .16], [.03, .18]], pick(L, 4, 8, 12), '#3e4447', { cz: s * b }); if (L === 2) m.tube([[0, 1.5, s * b], [0, .2, s * (b + .55)], [0, .06, s * (b + .55)]], .005, 3, '#8b9092'); } }
  net(m, (u, v) => { const z = u * 6.06 - 3.03; return [0, .79 + .73 * v - .024 * (1 - (z / 3.03) ** 2), z]; }, 6.06, .73, pick(L, 14, 44, 92), pick(L, 3, 6, 11), pick(L, .04, .016, .008), '#5d3f36');
  for (const s of [-1, 1]) { const q = [[s * .008, 1.48, 3.04], [s * .008, 1.48, -3.04], [s * .008, 1.55, -3.04], [s * .008, 1.55, 3.04]]; m.poly(s > 0 ? q : q.reverse(), LINE); }
  bench(m, L, 4.6, 3.95, 1.5);
}

// 배치 때 가로세로 .15~.64배로 줄어 실제로는 풋살장 크기. 줄인 뒤에도 골대가 3 x 2 m쯤이 되게 높이만 2 m로 둔다
export function soccer(m, L) {
  const HX = 50, HZ = 32, Y = .04, gx = 48, gz = 30, G1 = '#4f8a4a', G2 = '#5a9653', y = LY(.05, L);
  m.skirt(HX, HZ, -1.6, Y, '#60805a');
  const n = 10, k = pick(L, 1, 2, 3), nz = pick(L, 3, 6, 10);
  for (let i = 0; i < n; i++) m.at([-45 + i * 10, 0, 0], {}, () => m.ground(5, HZ, k, nz, Y, (x, z) => { const X = x - 45 + i * 10, wear = Math.exp(-((Math.hypot(Math.abs(X) - 45, z * .8) / 6) ** 2)) + .4 * Math.exp(-((Math.hypot(X, z) / 6) ** 2)); return mul(mix(i & 1 ? G1 : G2, '#8c9560', Math.min(.6, wear * .5)), 1 + .06 * blot(X, z, 6)); }));
  const w = pick(L, .3, .2, .2), l = (p, o = {}) => m.line(p, w, y + (o.up || 0), LINE, o), s1 = pick(L, 14, 28, 44);
  l([[-gx, -gz], [gx, -gz], [gx, gz], [-gx, gz]], { closed: true }); l([[0, -gz], [0, gz]]); l(circle(s1, 9.15), { closed: true }); if (L) m.floor(circle(8, .35), y + .001, LINE);
  for (const s of [-1, 1]) {
    l([[s * gx, -20.15], [s * (gx - 16.5), -20.15], [s * (gx - 16.5), 20.15], [s * gx, 20.15]]); l([[s * gx, -9.16], [s * (gx - 5.5), -9.16], [s * (gx - 5.5), 9.16], [s * gx, 9.16]]);
    if (L) { m.floor(circle(8, .35, s * (gx - 11), 0), y, LINE); const a = Math.acos(5.5 / 9.15); l(circle(12, 9.15, s * (gx - 11), 0, (s > 0 ? PI : 0) - a, (s > 0 ? PI : 0) + a)); for (const e of [-1, 1]) l(circle(5, 1.4, s * gx, e * gz, ...(s > 0 ? (e > 0 ? [PI, PI * 1.5] : [PI / 2, PI]) : (e > 0 ? [PI * 1.5, PI * 2] : [0, PI / 2])))); }
    m.at([0, 0, 0], { ry: s > 0 ? 0 : PI }, () => {
      const H = 2.04, hz = 3.66, r = pick(L, 3, 6, 8), t = .13, W = '#dcdcd8', B = '#a9adad', bk = gx + 1.9, tp = gx + .75;
      for (const z of [-hz, hz]) m.tube([[gx, Y, z], [gx, H, z]], t, r, W);
      m.box(gx - t, H - .05, -hz - t, gx + t, H + .05, hz + t, W, { skip: '', ch: L ? .025 : 0 });
      if (L) for (const z of [-hz, hz]) m.tube([[gx, H, z], [tp, H, z], [bk, Y + .1, z], [gx, Y + .06, z]], .07, pick(L, 3, 4, 6), B); 
      m.box(bk - .07, Y + .03, -hz, bk + .07, Y + .1, hz, B); if (L) m.box(tp - .05, H - .03, -hz, tp + .05, H + .03, hz, B, { skip: '' });
      const q = pick(L, 6, 16, 32), v = pick(L, 3, 6, 12), d = pick(L, .16, .07, .035), NC = '#c9ccc6';
      net(m, (u, e) => [bk + (tp - bk) * e, Y + .1 + (H - Y - .1) * e, hz * (2 * u - 1)], 2 * hz, 2.2, q, v, d, NC, d * .4);
      if (L) net(m, (u, e) => [gx + (tp - gx) * e, H, hz * (2 * u - 1)], 2 * hz, .75, q, L === 2 ? 3 : 1, d, NC);
      for (const z of [-hz, hz]) net(m, (u, e) => { const x1 = bk + (tp - bk) * e; return [gx + (x1 - gx) * u, Y + .05 + (H - Y - .05) * e, z]; }, 1.6, 2, pick(L, 2, 4, 8), v, d, NC, d * .4);
    });
    if (L) for (const e of [-1, 1]) { m.tube([[s * gx, Y, e * gz], [s * gx, 1.55, e * gz]], .06, 4, '#d8b23e'); m.sheet([s * gx, 1.2, e * gz], [s * (gx - 1.0), 1.2, e * gz], [s * (gx - 1.0), 1.53, e * gz], [s * gx, 1.53, e * gz], '#c65a35'); }
  }
}
