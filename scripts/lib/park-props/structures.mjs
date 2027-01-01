// 공원 소품: 정자, 한강과 하천 시설, 운동 기구, 등산로 전망 데크. 치수와 앉는 자리는 옛 모델과 같다 (단위 m, 앞이 +z)
import { hash, mix, mul, plank } from './kit.mjs';
import { BLACK, CONC, CREAM, DARK, GRAN, INOX, RUB, WOOD, side, top } from './furniture.mjs';
const PI = Math.PI, H60 = PI / 3;
const hexv = (r, i) => [Math.cos(i * H60) * r, -Math.sin(i * H60) * r]; // (x, z), 꼭짓점이 x 축 위, i 1과 2 사이가 뒤(-z)

/* ---- 육각 정자 ---- */
function pavilion(k, giwa) {
  const L = k.L, COL = giwa ? [.2, .035, .022] : [.28, .13, .055], GRN = [.03, .16, .1], BEAM = giwa ? GRN : [.25, .115, .048], RAIL = giwa ? [.17, .03, .02] : [.25, .115, .048], FLOOR = [.3, .15, .06];
  const edge = (i, fn) => { const a = (i + .5) * H60; k.at([0, 0, 0], [0, a + PI / 2, 0], fn); }; // 변 하나를 앞(+z)으로 돌린 자리
  const open = 4; // 앞면(계단 쪽)
  // 돌 기단: 켜마다 다른 돌, 위에 갑석
  for (let i = 0; i < 6; i++) edge(i, q => {
    const W = 2.44, D = W * Math.sqrt(3) / 2, rows = k.pick(1, 2, 3), n = k.pick(1, 4, 6);
    for (let r = 0; r < rows; r++) for (let c = 0; c < n; c++) {
      const off = r % 2 && n > 1 ? .5 : 0, x0 = -W / 2 + W * Math.max(0, c - off * (c > 0 ? 1 : 0)) / n, x1 = c === n - 1 ? W / 2 : -W / 2 + W * (c + 1 - off) / n, y0 = -.45 + .85 * r / rows, h = .85 / rows;
      q.rect((x0 + x1) / 2, y0 + h / 2, x1 - x0, h, D, L ? plank(mul(GRAN, .62), i * 31 + r * 7 + c, .3) : mul(GRAN, .62));
      if (L === 2) { q.rect(x0, y0 + h / 2, .012, h, D + .002, mul(GRAN, .3)); if (r && !c) q.rect(0, y0, W, .012, D + .002, mul(GRAN, .3)); }
    }
  });
  const ring = (r, y0, y1, col, o) => top(k, 0, q => q.extrude(Array.from({ length: 6 }, (_, i) => [Math.cos(i * H60) * r, Math.sin(i * H60) * r]), y0, y1, col, o));
  ring(2.5, .4, .48, GRAN, { cap: L ? 'fb' : 'f' });
  ring(2.24, .48, .538, mul(FLOOR, .6), { cap: '' });
  { // 우물마루 널
    const n = k.pick(1, 9, 17), Z = 2.24 * Math.sqrt(3) / 2, hw = z => 2.24 - Math.abs(z) / Math.sqrt(3);
    top(k, .538, q => { if (n === 1) return q.face(Array.from({ length: 6 }, (_, i) => [Math.cos(i * H60) * 2.24, Math.sin(i * H60) * 2.24]), 0, FLOOR); for (let i = 0; i < n; i++) { const a = -Z + 2 * Z * i / n, b = -Z + 2 * Z * (i + 1) / n - .008, P = [[-hw(a), a], [hw(a), a]]; if (a < 0 && b > 0) P.push([hw(0), 0]); P.push([hw(b), b], [-hw(b), b]); if (a < 0 && b > 0) P.push([-hw(0), 0]); q.face(P, 0, plank(FLOOR, i, .3)); } });
  }
  // 계단과 소맷돌
  k.box([0, -.08, 2.26], [1.42, .74, .38], GRAN, { skip: 'yz', b: L === 2 ? .012 : 0 }); k.box([0, -.17, 2.59], [1.42, .56, .34], mul(GRAN, 1.08), { skip: 'yz', b: L === 2 ? .012 : 0 });
  for (const s of [-1, 1]) side(k, s * .78 + .08, q => q.extrude([[2.01, -.45], [2.79, -.45], [2.79, .1], [2.42, .44], [2.01, .45]], 0, .16, mul(GRAN, .75), { skipSide: [0, 4] }));
  // 기둥: 주춧돌, 배흘림 없는 둥근 기둥, 위아래 색 띠
  const n = k.pick(5, 8, 10), WHITE = [.6, .58, .5];
  for (let i = 0; i < 6; i++) {
    const [x, z] = hexv(2.02, i);
    if (L) k.lathe([x, 0, z], [[.2, .48], [.165, .655], [0, .655]], giwa ? 8 : 4, GRAN, { flat: 1, phase: 1 }); else k.box([x, .56, z], [.32, .18, .32], GRAN, { skip: 'y' });
    k.cyl([x, .65, z], [x, 2.66, z], .112, .105, n, COL, { cap: '' });
    if (giwa && L) k.lathe([x, 0, z], [[.1095, 2.19], [.1095, 2.22, GRN], [.1095, 2.36, GRN]], n, WHITE, {});
  }
  // 창방과 도리, 귀에는 익공, 사이에는 낙양
  const half = 2.02 / 2, Dz = 2.02 * Math.sqrt(3) / 2, RED = [.33, .05, .03], BLUE = [.03, .12, .28];
  for (let i = 0; i < 6; i++) edge(i, q => {
    const col = giwa && L ? L === 2 ? [[.06, RED], [.03, WHITE], [.1, BLUE], [.03, WHITE], [.56, GRN], [.03, WHITE], [.1, BLUE], [.03, WHITE], [.06, RED]] : [[.2, BLUE], [.03, WHITE], [.54, GRN], [.03, WHITE], [.2, BLUE]] : null;
    q.beam([-half + .08, 2.42, Dz], [half - .08, 2.42, Dz], .1, .17, BEAM, { cols: col, skip: 'zZ' });
    q.beam([-half - .05, 2.655, Dz], [half + .05, 2.655, Dz], .15, .13, giwa ? mul(COL, 1.25) : BEAM, { skip: 'zZ' });
    if (L) { // 창방과 도리 사이 받침 (소로)
      const m = k.pick(0, giwa ? 1 : 2, 3); for (let j = 1; j <= m; j++) q.box([-half + 2 * half * j / (m + 1), 2.547, Dz], [.16, .085, .11], giwa ? mul(GRN, 1.3) : mul(BEAM, 1.2), { taper: [1.35, 1.2], skip: 'yY' });
      for (const s of [-1, 1]) q.at([0, 0, Dz - .02], 0, r => { const p = L === 2 ? [[s * (half - .09), 2.34], [s * (half - .09), 1.98], [s * (half - .15), 2.06], [s * (half - .17), 2.16], [s * (half - .26), 2.2], [s * (half - .32), 2.28], [s * (half - .48), 2.3], [s * (half - .52), 2.34]] : [[s * (half - .09), 2.34], [s * (half - .09), 2.02], [s * (half - .2), 2.2], [s * (half - .48), 2.34]]; r.extrude(s > 0 ? p.reverse() : p, 0, .035, giwa ? mul(GRN, 1.2) : BEAM); });
    }
    if (i === open) return;
    // 난간과 걸터앉는 널. 앞면만 비워 드나든다
    const w = 2 * half - .2, Zr = Dz, Zs = Dz - .3, z = L === 2;
    q.box([0, .88, Zs], [w - .18, .05, .36], plank(FLOOR, i, .2), { b: z ? .008 : 0 });
    for (const x of L ? [-.6, 0, .6] : [0]) q.box([x, .695, Zs], [.08, .32, L ? .26 : .2], mul(FLOOR, .45), { skip: 'yY' });
    q.box([0, 1.24, Zr], [w, .06, .085], RAIL, { skip: 'xX', b: z ? .012 : 0 });
    if (L) q.box([0, .94, Zr + .02], [w, .05, .05], RAIL, { skip: 'xX' }); q.box([0, .57, Zr + .02], [w, .06, .07], RAIL, { skip: 'xXy' });
    const m = k.pick(2, giwa ? 4 : 5, 6); for (let j = 0; j < m; j++) q.box([-w / 2 + w * (j + .5) / m, .9, Zr + .02], [.045, .64, .04], giwa ? mul(GRN, 1.1) : mul(RAIL, 1.25), { skip: 'yY' });
    if (z && giwa) for (let j = 0; j < m - 1; j++) q.box([-w / 2 + w * (j + 1) / m, .755, Zr + .02], [w / m - .05, .3, .012], mul(RAIL, 1.4), { skip: 'yYxX' });
  });
  // 지붕: 위가 급하고 처마로 갈수록 누운 곡선, 귀는 들린다
  const yA = 4.03, yE = 2.6, R0 = .17, R1 = 2.93, C = giwa ? [.052, .055, .062] : [.11, .075, .055];
  const prof = t => yE + (yA - yE) * Math.pow(1 - t, giwa ? 1.38 : 1.22), lift = giwa ? .2 : .09;
  const pt = (t, u, d = 0) => { const r = R0 + (R1 - R0) * t, D = r * Math.sqrt(3) / 2, bow = giwa ? .05 * (1 - u * u) * t * t : 0; return [u * r / 2, prof(t) + lift * Math.pow(Math.abs(u), 2.6) * t * t * t + d, D - bow]; };
  const V = p => { const [x, y, z] = p; return k.vec(x, y, z); };
  for (let i = 0; i < 6; i++) edge(i, q => {
    const quad = (a, b, c, d, col) => q.quad(V(a), V(b), V(c), V(d), col);
    const nt = giwa ? k.pick(3, 4, 6) : k.pick(3, 6, 10), nu = k.pick(2, giwa ? 3 : 4, 6);
    for (let a = 0; a < nt; a++) for (let b = 0; b < nu; b++) {
      const t0 = a / nt, t1 = (a + 1) / nt, u0 = -1 + 2 * b / nu, u1 = -1 + 2 * (b + 1) / nu;
      if (giwa || !L) quad(pt(t1, u0), pt(t1, u1), pt(t0, u1), pt(t0, u0), C);
      else { // 너와처럼 겹친 지붕널: 켜마다 아래 끝이 들린다
        const s = plank(C, i * 97 + a * 13 + b, .5), e = .022;
        quad(pt(t1, u0, e), pt(t1, u1, e), pt(t0, u1), pt(t0, u0), s);
        quad(pt(t1, u0, -.004), pt(t1, u1, -.004), pt(t1, u1, e), pt(t1, u0, e), mul(s, .45));
      }
    }
    // 처마 끝 띠와 속
    const F = giwa ? RED : mul(BEAM, .9);
    for (let b = 0; b < nu; b++) { const u0 = -1 + 2 * b / nu, u1 = -1 + 2 * (b + 1) / nu; quad(pt(1, u0, -.09), pt(1, u1, -.09), pt(1, u1), pt(1, u0), F); const ni = k.pick(3, 2, 3); for (let a = 0; a < ni; a++) { const t0 = .08 + .92 * a / ni, t1 = .08 + .92 * (a + 1) / ni; quad(pt(t0, u0, -.09), pt(t0, u1, -.09), pt(t1, u1, -.09), pt(t1, u0, -.09), giwa ? [.24, .2, .13] : mul(WOOD, .7)); } }
    // 서까래
    const nr = k.pick(0, giwa ? 4 : 6, giwa ? 7 : 8), ns = 2, RC = giwa ? mul(COL, 1.2) : mul(WOOD, .8);
    for (let j = 0; j < nr; j++) {
      const X = (-1 + 2 * (j + .5) / nr) * 1.32, w = .055, hh = .075, ts = Math.max(.12, Math.abs(X) * 2 / R1 + .05), te = .975;
      for (let a = 0; a < ns; a++) {
        const ta = ts + (te - ts) * a / ns, tb = ts + (te - ts) * (a + 1) / ns, p = (t, sx, d) => { const r = R0 + (R1 - R0) * t, c = pt(t, X * 2 / r); return [X + sx * w / 2, c[1] - .088 - d, c[2]]; }, col = giwa && a === ns - 1 ? mul(GRN, 1.3) : RC;
        quad(p(ta, -1, hh), p(ta, 1, hh), p(tb, 1, hh), p(tb, -1, hh), col); quad(p(ta, 1, hh), p(ta, 1, 0), p(tb, 1, 0), p(tb, 1, hh), col); quad(p(ta, -1, 0), p(ta, -1, hh), p(tb, -1, hh), p(tb, -1, 0), col);
        if (a === ns - 1) quad(p(tb, -1, hh), p(tb, 1, hh), p(tb, 1, 0), p(tb, -1, 0), giwa ? [.5, .3, .08] : mul(WOOD, 1.2));
      }
    }
    if (giwa && L) { // 수키와 줄과 막새
      const m = k.pick(0, 7, 11), w = k.pick(0, .13, .105), hh = .05, nf = 2, sg = 2;
      for (let j = 0; j < m; j++) {
        const X = (-1 + 2 * (j + .5) / m) * (R1 / 2 - .02), t0 = Math.max(.02, (Math.abs(X) * 2 - R0) / (R1 - R0) + .015); if (t0 > .96) continue;
        const cs = [[-1, 0], [0, 1], [1, 0]], N = cs.map(([a, b]) => k.vec(a, b * .8 + .25, .2).normalize());
        const p = (t, c) => { const r = R0 + (R1 - R0) * t, b = pt(t, X * 2 / r); return [X + c[0] * w / 2, b[1] + c[1] * hh - .004, b[2] + (t === 1 ? .012 : 0)]; };
        for (let a = 0; a < sg; a++) { const ta = t0 + (1 - t0) * a / sg, tb = t0 + (1 - t0) * (a + 1) / sg, col = plank(mul(C, 1.12), i * 41 + j * 5 + a, .22); for (let f = 0; f < nf; f++) q.quad(V(p(tb, cs[f])), V(p(tb, cs[f + 1])), V(p(ta, cs[f + 1])), V(p(ta, cs[f])), col, { n: [N[f], N[f + 1], N[f + 1], N[f]] }); }
        const e = pt(1, X * 2 / R1); q.at([X, e[1] + .012, e[2] + .013], 0, r => r.disc(0, 0, w * .5, k.pick(0, 4, 7), 0, mul(C, 2.1)));
        if (L === 2) q.at([X, e[1] + .012, e[2] + .015], 0, r => r.disc(0, 0, w * .26, 6, 0, mul(C, 1.1)));
      }
    }
    // 추녀마루
    const nh = giwa ? k.pick(3, 4, 6) : k.pick(3, 3, 5), w = giwa ? .17 : .12, hh = giwa ? .13 : .05, HC = giwa ? mul(C, 1.25) : mul(C, .8);
    q.at([0, 0, 0], [0, -PI / 6 * 1, 0], r => {
      const p = (t, sx, d) => { const rr = R0 + (R1 - R0) * t; return [sx * w / 2 * (d > .01 ? .72 : 1), prof(t) + lift * t * t * t + d + (giwa && t > .9 ? .05 : 0), rr]; };
      for (let a = 0; a < nh; a++) {
        const ta = .99 * a / nh, tb = .99 * (a + 1) / nh, Q = (x, y, z, e, c) => r.quad(V(x), V(y), V(z), V(e), c);
        Q(p(tb, -1, hh), p(tb, 1, hh), p(ta, 1, hh), p(ta, -1, hh), HC); Q(p(tb, 1, -.03), p(ta, 1, -.03), p(ta, 1, hh), p(tb, 1, hh), giwa ? mul(C, 1.7) : HC); Q(p(ta, -1, -.03), p(tb, -1, -.03), p(tb, -1, hh), p(ta, -1, hh), giwa ? mul(C, 1.7) : HC);
        if (a === nh - 1) Q(p(tb, -1, -.06), p(tb, 1, -.06), p(tb, 1, hh), p(tb, -1, hh), HC);
      }
      // 귀 서까래(추녀)
      const e = (t, sx, d) => { const rr = R0 + (R1 - R0) * t; return [sx * .06, prof(t) + lift * t * t * t - .09 - d, rr]; };
      if (L) { const Q = (x, y, z, w2) => r.quad(V(x), V(y), V(z), V(w2), giwa ? GRN : BEAM); for (const [ta, tb] of L === 2 ? [[.25, .5], [.5, .75], [.75, .985]] : [[.25, .65], [.65, .985]]) { Q(e(ta, -1, .13), e(ta, 1, .13), e(tb, 1, .13), e(tb, -1, .13)); Q(e(ta, 1, .13), e(ta, 1, 0), e(tb, 1, 0), e(tb, 1, .13)); Q(e(ta, -1, 0), e(ta, -1, .13), e(tb, -1, .13), e(tb, -1, 0)); if (tb > .9) Q(e(tb, -1, .13), e(tb, 1, .13), e(tb, 1, 0), e(tb, -1, 0)); } }
    });
  });
  // 절병통
  const fc = giwa ? [.12, .125, .13] : mul(C, 1.3), fn = k.pick(6, 8, 12);
  k.lathe([0, 0, 0], giwa ? (L ? [[.27, 4.0], [.27, 4.1], [.2, 4.12], [.13, 4.15], [.18, 4.2], [.185, 4.25], [.1, 4.31], [.06, 4.33], [.085, 4.37], [.05, 4.41], [0, 4.44]] : [[.27, 4.0], [.24, 4.11], [.13, 4.15], [.185, 4.23], [.06, 4.33], [0, 4.44]]) : [[.25, 3.98], [.25, 4.07], [.09, 4.13], [.09, 4.2], [.11, 4.26], [0, 4.44]], giwa ? fn : 6, fc, giwa ? {} : { flat: 1 });
}
export const pavilionWood = k => pavilion(k, false), pavilionTile = k => pavilion(k, true);

/* ---- 한강 ---- */
const COPING = [.37, .365, .33];
function curbRail(k, w, z, { wires, top: ty, xs, posts = [.026, .034, .042], y0 = .145 }) {
  const L = k.L;
  k.box([0, -.13, z], [w - .04, .46, .26], [.17, .168, .155], { skip: 'yY' }); k.box([0, .12, z], [w, .05, .3], COPING, { b: L ? .01 : 0, skip: 'y' });
  for (const x of xs) {
    if (L) k.box([x, y0 + .007, z], [.13, .014, .13], posts, { skip: 'y' });
    for (const s of L ? [-1, 1] : [0]) k.box([x + s * .024, (y0 + ty) / 2, z], [L ? .012 : .055, ty - y0, .065], posts, { skip: 'yY' }); // 두 장으로 된 납작 기둥
    if (L) k.box([x, (y0 + ty) / 2 + .2, z], [.036, .05, .04], posts, { skip: 'xX' });
    if (L === 2) for (const a of [-1, 1]) for (const c of [-1, 1]) k.bolt([x + a * .05, y0 + .014, z + c * .05], [0, 1, 0], .009, .009);
  }
  for (const y of wires) k.cyl([-w / 2 + .2, y, z], [w / 2 - .2, y, z], .009, .009, k.pick(3, 4, 6), INOX, { cap: '' });
  if (L === 2) for (const x of xs) for (const y of wires) k.cyl([x - .042, y, z], [x + .042, y, z], .015, .015, 6, INOX, { cap: '01' });
}
export function hanRailing(k) {
  const L = k.L, X = .74, Z = .15;
  curbRail(k, 4.84, 0, { wires: k.pick([.36, .58, .8], [.32, .48, .64, .8], [.3, .43, .56, .69, .82]), top: 1.0, xs: [-2.2, -.74, .74, 2.2] });
  k.box([0, 1.008, 0], [4.78, .025, .055], [.03, .038, .045], { skip: 'Y' });
  k.box([0, 1.05, 0], [4.82, .06, .1], [.33, .145, .05], { b: L ? .014 : 0 });
  // 구명환 걸이: 판, 고리, 흰 띠를 두른 튜브
  k.box([X, .7, .055], [.42, .52, .02], [.012, .055, .17], {}); k.at([X, .92, .0655], 0, q => { q.rect(0, 0, .42, .08, .001, [.62, .12, .03]); if (L) { q.rect(0, .012, .26, .022, .003, CREAM); q.rect(0, -.018, .18, .012, .003, CREAM); } });
  const n = k.pick(8, 16, 24), W = [.68, .68, .64], O = [.6, .11, .025];
  k.at([X, .62, Z - .03], 0, q => { q.tube(Array.from({ length: n }, (_, i) => { const a = (i + .5) / n * PI * 2; return [Math.cos(a) * .195, Math.sin(a) * .195, 0]; }), .048, k.pick(4, 6, 8), O, { closed: 1, colFn: i => (i % (n / 4) < n / 16 || i % (n / 4) >= n / 4 - n / 16 ? W : O) }); if (L) q.box([0, .245, -.01], [.05, .03, .12], DARK); });
  if (L === 2) k.at([X, .62, Z - .03], 0, q => { const P = []; for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2, r = .245 + .022 * Math.abs(Math.sin(a * 2)); P.push([Math.cos(a) * r, Math.sin(a) * r, .012]); } q.tube(P, .005, 4, [.6, .58, .48], { closed: 1 }); });
}

export function pergola(k) {
  const L = k.L, F = [.032, .036, .042], F2 = [.05, .065, .085], S = [.36, .165, .055], b = L === 2 ? .008 : 0;
  k.box([0, -.14, 0], [4.2, .42, 3.2], [.16, .158, .145], { skip: 'yY' }); k.box([0, .1, 0], [4.22, .06, 3.22], [.3, .3, .27], { skip: 'y' });
  const n = k.pick(3, 10, 14); for (let i = 0; i < n; i++) { const p = 2.8 / n; k.box([0, .134, -1.4 + p * (i + .5)], [3.88, .012, p - .012], plank([.27, .13, .055], i, .3), { skip: 'y' }); }
  for (const x of [-1.88, 1.88]) for (const z of [-1.38, 1.38]) {
    if (L) k.box([x, .146, z], [.22, .014, .22], F2, { skip: 'y' }); k.box([x, 1.41, z], [.12, 2.54, .12], F, { b, skip: 'yY' });
    k.beam([x, 2.3, z], [x - Math.sign(x) * .36, 2.68, z], .05, .06, F, { skip: 'zZ' }); if (L) k.beam([x, 2.3, z], [x, 2.68, z - Math.sign(z) * .36], .05, .06, F, { skip: 'zZ' });
    if (L === 2) for (const a of [-1, 1]) for (const c of [-1, 1]) k.bolt([x + a * .085, .153, z + c * .085], [0, 1, 0], .011, .01);
  }
  for (const z of [-1.44, 1.44]) k.box([0, 2.74, z], [4.24, .16, .06], F, { b }); for (const x of [-1.94, 1.94]) k.box([x, 2.74, 0], [.06, .16, 2.82], F, { skip: 'zZ' });
  if (L) for (const z of [-.5, .5]) k.box([0, 2.7, z], [3.8, .06, .05], F2, { skip: 'xX' });
  // 볕을 비껴 막는 기운 널
  const m = k.pick(12, 15, 17); for (let i = 0; i < m; i++) k.box([-1.75 + 3.5 * i / (m - 1), 2.79, 0], [k.pick(.055, .045, .04), .12, 2.82], plank(S, i), { rot: [0, 0, .16], b: 0 });
  // 탁자와 긴 의자
  k.at([0, .14, 0], 0, () => {
    for (const z of L ? [.27, .09, -.09, -.27] : [0]) k.box([0, .69, z], [2.14, .045, L ? .17 : .72], plank(S, z * 9), { b });
    for (const s of [1, -1]) for (const z of L ? [.925, .755] : [.84]) k.box([0, .37, s * z], [2.14, .04, L ? .155 : .33], plank(S, z * 7 * s), { b });
    for (const x of [-.74, .74]) side(k, x + .03, q => { for (const s of [1, -1]) { q.strip([[s * .42, 0], [s * .2, .667]], .06, 0, .06, F); q.strip([[s * .84, 0], [s * .84, .35]], .07, 0, .06, F); } q.strip([[-.95, .335], [.95, .335]], .045, .004, .056, F); if (L) q.strip([[-.32, .65], [.32, .65]], .04, .004, .056, F); });
    if (L) k.box([0, .26, 0], [1.44, .05, .05], F, { skip: 'xX' });
    if (L === 2) for (const x of [-.74, .74]) for (const z of [.27, .09, -.09, -.27]) k.cyl([x, .7125, z], [x, .7145, z], .012, .011, 6, [.09, .09, .085]);
  });
}

export function ramenKiosk(k) {
  // 한강 즉석 라면 매점: 간판, 훤한 진열장, 조리대 둘과 물 끓이는 기계. 빛나는 색(창, 간판)은 밤 셰이더가 값으로 찾으므로 그대로 둔다
  const L = k.L, D = [.032, .038, .048], W = [.36, .165, .055], WARM = [.93, .81, .6], SIGN = [.91, .73, .37], AMB = [.93, .54, .16], TR = [.022, .024, .028], b = L === 2 ? .01 : 0, raw = { raw: 1 };
  k.box([0, -.13, 0], [4.84, .44, 2.84], [.21, .208, .19], { skip: 'yY' }); k.box([0, .12, 0], [4.86, .06, 2.86], COPING, { b, skip: 'y' });
  // 몸체: 뒷벽, 옆벽, 창 아래 벽
  k.box([-.6, 1.44, -1.13], [3.36, 2.58, .12], D, { skip: 'yY' }); k.box([1.02, 1.44, -.27], [.12, 2.58, 1.7], D, { skip: 'yYz' }); k.box([-2.22, 1.44, -.27], [.12, 2.58, 1.7], D, { skip: 'yYz' }); k.box([-.6, .57, .52], [3.36, .84, .12], D, { skip: 'yY' });
  k.box([-.6, 2.55, .52], [3.36, .36, .12], D, { skip: 'yY' });
  // 세로 나무살로 감싼 앞과 옆
  const nw = k.pick(0, 22, 34); if (L) for (let i = 0; i < nw; i++) k.box([-2.24 + 3.28 * (i + .5) / nw, .57, .592], [3.28 / nw - .022, .78, .024], plank(W, i), { skip: 'zyY' }); else k.box([-.6, .57, .59], [3.28, .78, .02], W, { skip: 'z' });
  const ns = k.pick(1, 5, 8); for (let i = 0; i < ns; i++) k.box([-2.292, 1.42, L ? .5 - i * .2 : -.1], [.024, 2.4, L ? .13 : 1.4], plank(W, i + 40), { skip: 'XyY' });
  // 진열창: 빛나는 안쪽, 선반마다 컵라면
  k.at([-.58, 1.7, .4], 0, q => q.rect(0, 0, 2.96, 1.36, 0, WARM, raw));
  const CUP = [[.45, .03, .02], [.57, .32, .04], [.04, .23, .06], [.5, .47, .4], [.06, .1, .26]];
  for (const [r, y] of [[0, 1.36], [1, 1.72], [2, 2.08]]) {
    k.box([-.58, y + .0, .47], [2.96, .022, .14], TR, { skip: 'z' });
    const m = k.pick(5, 12, 18); for (let i = 0; i < m; i++) { const x = -1.98 + 2.8 * (i + .5) / m, c = CUP[(i + r * 2) % 5], h = .13 + .05 * hash(i + r * 9); if (L) k.cyl([x, y + .012, .47], [x, y + h, .47], .042 * (12 / m + .35), .055 * (12 / m + .35), k.pick(4, 6, 8), c, { capCol: CREAM }); else k.box([x, y + .1, .47], [.4, .19, .1], c, { skip: 'zy' }); }
  }
  for (const x of k.pick([-2.08, .92], [-2.08, -1.08, -.08, .92], [-2.08, -1.08, -.08, .92])) k.box([x, 1.7, .575], [.05, 1.4, .05], TR, { skip: 'yYz' }); for (const y of [1.02, 2.39]) k.box([-.58, y, .575], [3.05, .05, .05], TR, { skip: 'z' });
  k.box([-.58, 1.0, .72], [3.0, .05, .34], W, { b }); if (L) for (const x of [-1.9, -.58, .74]) k.beam([x, .78, .6], [x, .97, .82], .035, .035, TR, { skip: 'zZ' });
  // 지붕과 간판 상자
  k.box([0, 2.9, .02], [4.86, .34, 2.74], D, { skip: 'Y' }); k.box([0, 3.11, .02], [4.92, .08, 2.8], TR, { b });
  k.at([0, 2.7275, .02], [PI / 2, 0, 0], q => { const m = k.pick(1, 7, 12); for (let i = 0; i < m; i++) q.rect(-2.42 + 4.84 * (i + .5) / m, 0, 4.84 / m - (L ? .01 : 0), 2.72, 0, plank([.3, .125, .045], i, .2)); });
  k.at([0, 2.905, 1.395], 0, q => {
    if (L) q.box([0, 0, .008], [4.46, .28, .025], TR, { skip: 'z' }); const z = L ? .0215 : .003;
    q.grid([-2.14, 2.14], [-.11, .11], z, () => SIGN); // 바탕은 불빛
    // 김이 오르는 그릇과 젓가락, 글자를 닮은 막대
    q.rect(-1.33, 0, 1.3, .1, z + .002, AMB, raw); q.rect(1.33, 0, 1.3, .1, z + .002, AMB, raw);
    q.face([[-.16, .01], [-.11, -.075], [.11, -.075], [.16, .01]], z + .003, TR); if (L) { for (const x of [-.07, 0, .07]) q.ribbon([[x, .025], [x + .012, .05], [x - .008, .075], [x + .004, .095]].map(([a, c]) => [a, c + 0]).map(p => p), .012, TR); q.rect(.22, .0, .012, .15, z + .003, TR); q.rect(.25, .0, .012, .15, z + .003, TR); }
  });
  k.box([0, 2.71, 1.04], [4.2, .03, .1], SIGN, { raw: 1, skip: 'Y' });
  for (const z of [1.22, -1.16]) k.box([2.27, 1.44, z], [.1, 2.58, .1], TR, { skip: 'yY', b: L === 2 ? .01 : 0 });
  // 셀프 조리대
  const nb = k.pick(3, 4, 6); for (let i = 0; i < nb; i++) k.box([1.12 + 1.28 * (i + .5) / nb, 1.45, -1.17], [.36 / nb + .02, 2.56, .05], plank(W, i + 60), { skip: 'yY' });
  k.box([1.68, .54, -.2], [1.06, .78, 1.52], D, { skip: 'yY' }); k.box([1.68, .97, -.14], [1.14, .06, 1.7], [.4, .19, .07], { b }); if (L) for (const x of [1.42, 1.94]) { k.box([x, .55, .567], [.49, .64, .014], mul(D, 1.7), { skip: 'z' }); k.box([x + (x < 1.7 ? .18 : -.18), .7, .58], [.018, .14, .02], INOX, { skip: 'z' }); }
  k.box([1.68, 1.27, -1.0], [1.08, .54, .03], INOX, { skip: 'z' }); k.box([1.68, 1.55, -.95], [1.0, .05, .1], WARM, { raw: 1 });
  for (const x of [1.42, 1.95]) { // 즉석 라면 기계: 인덕션 판, 온수 탑, 꼭지, 은박 그릇
    k.box([x, 1.045, -.5], [.38, .09, .46], INOX, { b, skip: 'y' }); k.at([x, 1.0905, -.42], [-PI / 2, 0, 0], q => q.disc(0, 0, .135, k.pick(6, 12, 16), 0, BLACK)); k.box([x, 1.28, -.68], [.34, .38, .12], INOX, { b, skip: 'y' });
    if (L) { k.at([x, 1.36, -.619], 0, q => { q.rect(0, 0, .22, .1, 0, BLACK); q.rect(-.05, .01, .07, .03, .002, [.1, .35, .4]); q.disc(.06, .01, .018, 8, .002, [.45, .06, .03]); }); k.tube([[x, 1.24, -.62], [x, 1.25, -.52], [x, 1.2, -.48]], .014, k.pick(3, 6, 8), INOX); }
    k.lathe([x, 1.092, -.42], [[.075, 0], [.105, .062], [.1, .062], [.085, .045, [.5, .24, .05]], [0, .045]], k.pick(6, 12, 16), [.54, .42, .18], {});
    if (L === 2) for (const d of [-.012, .012]) k.beam([x + .02 + d, 1.16, -.52], [x + .06 + d * 2, 1.17, -.29], .006, .006, W);
  }
  if (L) { k.box([2.12, 1.1, .3], [.16, .2, .16], [.5, .08, .04], { skip: 'y' }); for (let i = 0; i < k.pick(0, 3, 6); i++) k.beam([2.08 + i * .015, 1.18, .27 + (i % 3) * .03], [2.06 + i * .022, 1.36, .25 + (i % 3) * .045], .008, .008, W); k.box([1.35, 1.03, .4], [.3, .06, .22], CREAM, { skip: 'y' }); }
  if (L === 2) { for (const [x, c] of [[-1.7, CREAM], [-.9, [.45, .08, .04]], [.3, CREAM]]) k.at([x, .6, .607], 0, q => { q.rect(0, 0, .3, .4, 0, c); q.rect(0, .1, .2, .03, .002, TR); q.rect(0, 0, .22, .12, .002, [.5, .25, .06]); }); k.box([-.6, 3.16, -.5], [.9, .1, .6], [.2, .21, .21], { skip: 'y' }); }
}

/* ---- 하천 ---- */
// 물가의 자연석: 울퉁불퉁한 윤곽, 닳아서 평평한 윗면, 물에 닿는 자리는 이끼 빛
function rock(k, c, s, seed, { rings, n, yaw = 0, wet = .16, flat = .93 }) {
  // 네모에 가까운 윤곽: 모서리 가까이에 점을 모은다
  const Q = { 4: [45], 8: [32, 58], 12: [8, 36, 54], 16: [4, 28, 45, 62], 20: [0, 22, 38, 52, 68] }[n].map(d => d * PI / 180), A = i => Q[i % Q.length] + Math.floor(i / Q.length) * PI / 2, sq = a => 1 / Math.pow(Math.pow(Math.abs(Math.cos(a)), 6) + Math.pow(Math.abs(Math.sin(a)), 6), 1 / 6), base = [.285, .27, .235], moss = [.085, .1, .055], tone = .85 + .3 * hash(seed);
  if (n === 4) flat *= 1.07; // 네 모서리만 남으면 좁아 보인다
  k.at(c, [0, yaw, 0], () => {
    const pt = (i, j) => { const [r, y] = rings[i], a = A(j % n), w = 1 + (n > 6 ? .11 : .04) * (hash(seed * 7 + (j % n)) - .5) + .035 * (hash(seed + i * 3 + (j % n) * 5) - .5); return [Math.cos(a) * sq(a) * r * w * s[0] / 2 * flat, y * s[1], Math.sin(a) * -1 * sq(a) * r * w * s[2] / 2 * flat]; };
    const col = y => mul(y < wet ? mix(moss, mul(base, .8), Math.max(0, Math.min(1, y / wet))) : base, tone);
    const G = rings.map((_, i) => Array.from({ length: n }, (_, j) => pt(i, j))), V = p => k.vec(...p);
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const e = (j + 1) % n, q = [G[i][j], G[i][e], G[i + 1][e], G[i + 1][j]], cc = q.map((p, t) => mul(col(p[1] + c[1]), .9 + .2 * hash(seed * 3 + (t === 0 || t === 3 ? j : e) + (t < 2 ? i : i + 1) * 11))); const nn = [[i, j], [i, e], [i + 1, e], [i + 1, j]].map(([a, b]) => { const u = V(G[Math.min(rings.length - 1, a + 1)][b]).sub(V(G[Math.max(0, a - 1)][b])), w = V(G[a][(b + 1) % n]).sub(V(G[a][(b + n - 1) % n])); return w.cross(u).normalize(); }); k.quad(...q.map(V), base, { c: cc, n: nn }); }
    const t = G[rings.length - 1], m = V([0, t.reduce((a, p) => a + p[1], 0) / n - .008, 0]); for (let j = 0; j < n; j++) k.tri(V(t[j]), V(t[(j + 1) % n]), m, base, { c: [mul(base, tone * 1.02), mul(base, tone * 1.02), mul(base, tone * 1.14)] });
  });
}
export function steppingStones(k) {
  const rings = k.pick([[.96, -.52], [1, .02], [1, .3], [.86, .48]], [[.94, -.52], [1, -.05], [1, .3], [.93, .43], [.8, .485]], [[.94, -.52], [1.0, -.18], [1.02, .1], [1, .3], [.95, .41], [.88, .46], [.78, .49]]), n = k.pick(4, 8, 16);
  [[-2.34, -.03, .78, .66], [-1.4, .04, .76, .64], [-.47, -.05, .8, .67], [.47, .03, .78, .64], [1.4, -.04, .79, .66], [2.34, .02, .77, .64]].forEach(([x, z, w, d], i) => rock(k, [x, -.07, z], [w, .77 - .02 * hash(i), d], i + 1, { rings, n, yaw: (hash(i + 3) - .5) * .12 }));
  rock(k, [-2.9, -.13, -.22], [.56, .62, .49], 9, { rings, n }); rock(k, [2.9, -.13, .2], [.54, .62, .48], 11, { rings, n });
}
export function steppingStone(k) {
  const rings = k.pick([[.96, 0], [1, .62], [.84, .99]], [[.93, 0], [1, .3], [1, .68], [.94, .88], [.8, .985]], [[.92, 0], [.99, .16], [1.01, .42], [1, .68], [.96, .84], [.9, .93], [.8, .985]]);
  rock(k, [0, 0, 0], [.9, .4, .68], 4, { rings, n: k.pick(4, 12, 20), wet: .14 });
}
export function promenadeLamp(k) {
  const L = k.L, M = [.026, .03, .037], M2 = [.05, .043, .032], Z = -.02, UI = [.91, .8, .58], WG = [.95, .76, .36], n = k.pick(5, 6, 6);
  curbRail(k, 3.2, Z, { wires: k.pick([.42, .68], [.34, .54, .74], [.32, .47, .62, .77]), top: .95, xs: [-1.42, 0, 1.42] });
  k.box([0, .96, Z], [3.12, .022, .05], M, { skip: 'Y' }); k.box([0, 1.0, Z], [3.18, .058, .1], [.33, .14, .045], { b: L ? .012 : 0 });
  k.box([0, .938, Z], [2.76, .022, .035], UI, { raw: 1, skip: 'xXY' }); // 난간 밑 띠조명
  // 낮은 볼라드 등
  const x = -1.14, z = .17; k.box([x, -.14, z], [.2, .42, .2], [.16, .158, .145], { skip: 'yY' }); k.box([x, .08, z], [.19, .035, .19], M, {}); k.box([x, .34, z], [.14, .5, .14], M, { skip: 'yY', b: L === 2 ? .01 : 0 });
  k.box([x, .71, z], [.12, .24, .12], UI, { raw: 1, skip: 'yY' }); if (L) for (const a of [-1, 1]) for (const c of [-1, 1]) k.box([x + a * .062, .71, z + c * .062], [.018, .25, .018], M, { skip: 'yY' }); if (L) for (const y of [.65, .71, .77]) k.box([x, y, z], [.145, .01, .145], M, {});
  k.box([x, .855, z], [.17, .04, .17], M2, {}); k.box([x, .895, z], [.17, .04, .17], M, { taper: [.7, .7], skip: 'y' });
  // 키 큰 등주와 사각 등롱
  const X = 1.14, z2 = .16; k.box([X, -.14, z2], [.22, .42, .22], [.16, .158, .145], { skip: 'yY' }); k.cyl([X, .07, z2], [X, .45, z2], .08, .072, k.pick(5, 8, 12), M, {}); k.cyl([X, .45, z2], [X, 2.19, z2], .048, .038, k.pick(5, 8, 12), M, {}); k.cyl([X, 1.1, z2], [X, 1.38, z2], .058, .056, k.pick(5, 8, 12), [.33, .14, .045], { cap: '01' });
  if (L) for (const y of [1.09, 1.39]) k.cyl([X, y - .012, z2], [X, y + .012, z2], .064, .064, k.pick(5, 8, 12), M2, { cap: '01' });
  k.box([X, 2.205, z2], [.2, .04, .2], M2, { taper: [1, 1] }); k.box([X, 2.36, z2], [.16, .27, .16], WG, { raw: 1, skip: 'yY' });
  if (L) { for (const a of [-1, 1]) for (const c of [-1, 1]) k.box([X + a * .086, 2.36, z2 + c * .086], [.018, .28, .018], M, { skip: 'yY' }); const m = k.pick(0, 1, 2); for (let f = 0; f < 4; f++) k.at([X, 0, z2], [0, f * PI / 2, 0], q => { for (let i = 1; i <= m; i++) q.box([0, 2.225 + .27 * i / (m + 1), .083], [.165, .008, .008], M, { skip: 'xXz' }); q.box([0, 2.36, .083], [.008, .27, .008], M, { skip: 'yYz' }); }); }
  k.box([X, 2.51, z2], [.26, .03, .26], M2, {}); k.box([X, 2.55, z2], [.26, .055, .26], M, { taper: [.35, .35], skip: 'y' });
}
export function culvert(k) {
  // 산길 배수관: 콘크리트 날개벽에 둥근 관, 물때 자국
  const L = k.L, n = k.pick(8, 16, 24), C = [.27, .262, .23], r = .2, cy = .3, b = .018;
  const circ = (R, m = n) => Array.from({ length: m }, (_, i) => [Math.cos((i + .5) / m * PI * 2) * R, cy + Math.sin((i + .5) / m * PI * 2) * R]);
  const wall = [[-.5, 0], [.5, 0], [.5, .5], [.42, .6], [-.42, .6], [-.5, .5]];
  k.extrude(wall, -.13, .1, C, { holes: [circ(r + .035)], skipSide: [0] });
  const ringP = (R0, R1, z, col, s) => { const a = circ(R0), c = circ(R1); for (let i = 0; i < n; i++) { const j = (i + 1) % n, V = (p, zz) => k.vec(p[0], p[1], zz); s > 0 ? k.quad(V(c[i], z), V(c[j], z), V(a[j], z), V(a[i], z), col) : k.quad(V(a[i], z), V(a[j], z), V(c[j], z), V(c[i], z), col); } };
  const P = [.33, .325, .3]; ringP(r, r + .035, .16, P, 1); ringP(r, r + .035, -.16, P, -1); // 앞뒤로 내민 관 끝
  k.at([0, cy, 0], 0, q => q.cyl([0, 0, -.16], [0, 0, .16], r + .035, r + .035, n, P, { cap: '', phase: 1 }));
  { const a = circ(r); for (let i = 0; i < n; i++) { const p = a[i], q = a[(i + 1) % n], N = [p, q, q, p].map(t => k.vec(-t[0], cy - t[1], 0).normalize()), c = p[1] < cy - r * .6 ? [.1, .1, .06] : mul(P, .6); k.quad(k.vec(...q, -.16), k.vec(...p, -.16), k.vec(...p, .16), k.vec(...q, .16), c, { n: [N[1], N[0], N[0], N[1]] }); } }
  k.box([0, .62, -.015], [.94, .04, .27], mul(C, 1.2), { b: L ? .01 : 0 }); // 갓돌
  if (L) for (const s of [1, -1]) k.at([0, 0, s > 0 ? .1012 : -.1312], [0, s > 0 ? 0 : PI, 0], q => { for (let i = 0; i < k.pick(0, 8, 16); i++) { const x = -.43 + .86 * hash(i * 3 + s), h = .1 + .24 * hash(i + 5), w = .008 + .012 * hash(i * 7); if (Math.abs(x) > .25) q.face([[x - w, .598], [x, .598 - h], [x + w, .598]], 0, mul(C, .62)); } });
}
export function waterBar(k) {
  // 산길 물막이: 네 면을 거칠게 깎은 통나무와 철근 못. 윗면이 넓어야 풀 위로 드러난다
  const L = k.L, n = k.pick(8, 12, 16), W = [.23, .16, .085], m = k.pick(1, 5, 8), rx = i => .0755 * (1 + (L ? .05 * (hash(i * 3) - .5) : 0));
  const sq = a => 1 / Math.pow(Math.pow(Math.abs(Math.cos(a)), 6) + Math.pow(Math.abs(Math.sin(a)), 6), 1 / 6);
  const at = (x, r, j) => { const a = -((j % n) + .5) / n * PI * 2, q = r * sq(a); return [x, -.03 + Math.sin(a) * q, Math.cos(a) * q]; };
  k.skin((i, j) => at(-.78 + 1.56 * i / m, rx(i) * (i === 0 || i === m ? .96 : 1), j), m + 1, n, (i, j) => plank(W, i * 17 + j * 3, L ? .3 : 0));
  for (const s of [-1, 1]) for (let j = 0; j < n; j++) { const p = at(s * .78, .0725, j), q = at(s * .78, .0725, j + 1), c = mul(W, 1.5); k.tri(...[[s * .78, -.03, 0], s > 0 ? p : q, s > 0 ? q : p].map(v => k.vec(...v)), c); }
  if (L) for (const x of [-.5, .5]) k.cyl([x, .03, .0], [x, .053, 0], .009, .009, 6, [.12, .07, .045], {});
  if (L === 2) for (let i = 0; i < 9; i++) { const x = -.6 + .15 * i, a = .5 + 2.1 * hash(i), r = .0795; k.at([x, -.03, 0], [-(PI / 2 - a) * 1, 0, 0], q => q.at([0, r, 0], [-PI / 2, 0, 0], t => t.rect(0, 0, .2, .0035, 0, mul(W, .4)))); }
}

/* ---- 운동 기구 ---- */
const STEEL = [.028, .115, .085], YEL = [.6, .38, .035], GRIP = [.026, .03, .027];
const foot = (k, x, z, r, n, c) => { k.cyl([x, 0, z], [x, .016, z], r, r, n, c); if (k.L === 2) for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; k.bolt([x + Math.cos(a) * r * .76, .016, z + Math.sin(a) * r * .76], [0, 1, 0], .009, .009); } };
export function waistTwister(k) {
  const L = k.L, n = k.pick(6, 10, 14), z = -.25;
  foot(k, 0, z, .098, k.pick(6, 10, 14), [.1, .11, .115]); k.cyl([0, .016, z], [0, 1.095, z], .052, .05, n, STEEL, { capCol: YEL }); if (L) { k.cyl([0, 1.09, z], [0, 1.104, z], .056, .03, n, YEL); k.lathe([0, 0, z], [[.053, .86], [.0535, .9], [.0535, .9]], n, YEL, {}); }
  k.cyl([-.32, 1.03, z], [.32, 1.03, z], .017, .017, k.pick(4, 6, 8), INOX, { cap: '01' }); for (const s of [-1, 1]) { k.cyl([s * .33, 1.03, z], [s * .19, 1.03, z], .023, .023, k.pick(4, 7, 10), GRIP, { cap: '01' }); if (L === 2) for (const x of [.205, .315]) k.cyl([s * x, 1.03, z], [s * (x + .012), 1.03, z], .028, .028, 10, GRIP, { cap: '01' }); }
  // 도는 발판
  const c = .13, m = k.pick(12, 16, 24);
  k.lathe([0, 0, c], L ? [[.11, 0], [.11, .016], [.065, .03], [.055, .115], [.09, .13]] : [[.11, 0], [.055, .06], [.09, .13]], k.pick(6, 10, 14), [.1, .11, .115], {});
  k.lathe([0, 0, c], L ? [[.09, .13], [.21, .135], [.22, .143], [.22, .165], [.212, .172], [0, .172]] : [[.09, .13], [.22, .14], [.22, .172], [0, .172]], m, GRIP, {});
  if (L) { k.lathe([0, 0, c], [[.2205, .146], [.2215, .16]], m, YEL, {}); top(k, .1728, q => { for (const s of [-1, 1]) { q.at([s * .085, -c, 0], [0, 0, -s * .12], r => { r.face([[-.042, -.12], [.042, -.12], [.05, .02], [.04, .11], [0, .135], [-.04, .11], [-.05, .02]].map(([x, y]) => [x, y]), 0, [.075, .09, .08]); for (let i = 0; i < k.pick(0, 4, 8); i++) r.rect(0, -.095 + .19 * i / k.pick(1, 3, 7), .068, .008, .0012, GRIP); }); } }); }
}
export function parallelBars(k) {
  const L = k.L, n = k.pick(6, 8, 12), N = k.pick(1, 3, 5);
  for (const z of [-.29, .29]) {
    const P = [[-.73, 1.06, z], [-.73, 1.13, z]]; for (let i = 1; i <= N; i++) { const a = PI - i / N * PI / 2; P.push([-.64 + Math.cos(a) * .09, 1.13 + Math.sin(a) * .09, z]); } for (let i = 0; i <= N; i++) { const a = PI / 2 - i / N * PI / 2; P.push([.64 + Math.cos(a) * .09, 1.13 + Math.sin(a) * .09, z]); } P.push([.73, 1.06, z]);
    k.tube(L ? P : [P[0], [-.73, 1.16, z], [-.66, 1.22, z], [.66, 1.22, z], [.73, 1.16, z], P.at(-1)], .024, k.pick(4, 7, 10), INOX, { cap: false });
    for (const x of [-.73, .73]) { foot(k, x, z, .07, n, [.05, .07, .06]); k.cyl([x, .016, z], [x, 1.08, z], .044, .042, n, STEEL, {}); k.cyl([x, 1.045, z], [x, 1.085, z], .048, .048, n, YEL); if (L) { k.cyl([x, .016, z], [x, .04, z], .058, .046, n, STEEL, { cap: '' }); } }
  }
  if (L) for (const x of [-.73, .73]) k.cyl([x, .22, -.29], [x, .22, .29], .018, .018, k.pick(4, 6, 8), STEEL, { cap: '' });
  if (L === 2) for (const z of [-.29, .29]) for (const x of [-.4, .4]) k.cyl([x - .13, 1.22, z], [x + .13, 1.22, z], .0265, .0265, 10, GRIP, { cap: '01' });
}
export function situpBench(k) {
  const L = k.L, W = [.27, .12, .045], a = Math.atan2(.36, 1.24), b = L ? .01 : 0;
  // 앞이 낮고 뒤가 높은 널판. 옆 살은 네모 관
  const y = z => .47 - z * .29; for (const x of [-.15, .15]) k.beam([x, y(.65) - .06, .65], [x, y(-.65) - .06, -.65], .05, .05, STEEL, {});
  const n = k.pick(1, 9, 10); for (let i = 0; i < n; i++) { const z = -.62 + 1.24 * (n > 1 ? i / (n - 1) : .5); k.box([0, y(z) - .008, z], [.42, .038, n > 1 ? 1.24 / (n - 1) * 1.035 - .014 : 1.42], plank(W, i), { rot: [Math.atan(.29), 0, 0], b: L === 2 ? .008 : 0 }); }
  for (const [z, h] of [[.44, .28], [-.53, .56]]) { k.box([0, h / 2, z], [.08, h, .08], STEEL, { b: L === 2 ? b : 0, skip: 'yY' }); k.box([0, .008, z], [.22, .016, .2], STEEL, { skip: 'y' }); k.box([0, h - .02, z], [.36, .05, .07], STEEL, {}); if (L === 2) for (const s of [-1, 1]) for (const c of [-1, 1]) k.bolt([s * .085, .016, z + c * .075], [0, 1, 0]); }
  k.box([0, .68, -.585], [.055, .24, .055], STEEL, { skip: 'y' }); if (L) k.box([0, .8, -.585], [.06, .02, .06], YEL, {});
  k.cyl([-.225, .79, -.585], [.225, .79, -.585], .016, .016, k.pick(4, 6, 8), INOX, { cap: '01' }); for (const s of [-1, 1]) k.cyl([s * .222, .79, -.585], [s * .045, .79, -.585], .032, .032, k.pick(5, 8, 12), GRIP, { cap: '01' });
  if (L) for (const z of [-.45, .5]) k.beam([-.15, y(z) - .1, z], [.15, y(z) - .1, z], .03, .03, STEEL, { skip: 'zZ' });
  if (L === 2) for (let i = 0; i < n; i++) for (const x of [-.15, .15]) { const z = -.62 + 1.24 * i / (n - 1); k.bolt([x, y(z) + .0115, z + .003], [0, .96, .28], .009, .003, INOX); }
}
export function pullupBar(k) {
  const L = k.L, n = k.pick(6, 10, 14);
  for (const [x, h] of [[-1.27, 2.21], [0, 2.21], [1.27, 1.83]]) { foot(k, x, 0, .075, k.pick(6, 10, 14), STEEL); k.cyl([x, .016, 0], [x, h - .025, 0], .046, .044, n, STEEL, {}); k.lathe([x, 0, 0], L === 2 ? [[.049, h - .035], [.049, h - .014], [.03, h - .003], [0, h]] : [[.048, h - .03], [0, h]], n, YEL, {}); if (L) k.lathe([x, 0, 0], [[.06, .016], [.047, .045]], n, STEEL, {}); }
  for (const [a, b, y] of [[-1.27, 0, 2.1], [0, 1.27, 1.72]]) { k.cyl([a, y, 0], [b, y, 0], .0165, .0165, k.pick(4, 8, 10), INOX, { cap: '' }); if (L) for (const [x, s] of [[a, 1], [b, -1]]) { k.cyl([x + s * .036, y, 0], [x + s * .07, y, 0], .029, .026, k.pick(5, 8, 12), mul(STEEL, 1.6), { cap: '01' }); } if (L === 2) for (const c of [.32, .95]) { const m = a + c; k.cyl([m - .07, y, 0], [m + .07, y, 0], .0185, .0185, 10, GRIP, { cap: '01' }); } }
  if (L === 2) for (const x of [-1.27, 0, 1.27]) k.at([x, 1.35, .0455], 0, q => { q.rect(0, 0, .05, .12, .001, YEL); q.rect(0, .02, .03, .04, .002, STEEL); q.rect(0, -.03, .036, .006, .002, STEEL); });
}
export function springRider(k) {
  // 흔들 오리: 옆면 두 장짜리 판이 아니라 통통한 몸, 부리, 손잡이와 발걸이
  const L = k.L, S = [.045, .06, .068], Y = [.72, .34, .025], O = [.5, .105, .015], n = k.pick(7, 12, 16);
  k.lathe([0, 0, 0], L ? [[.135, 0], [.135, .035], [.122, .046], [0, .046]] : [[.135, 0], [.13, .045], [0, .045]], n, S, {}); if (L === 2) for (let i = 0; i < 4; i++) k.bolt([Math.cos(i * PI / 2 + .8) * .11, .046, Math.sin(i * PI / 2 + .8) * .11], [0, 1, 0]);
  const T = k.pick(0, 4, 4.5), per = k.pick(1, 8, 12); if (L) k.tube(Array.from({ length: Math.round(T * per) + 1 }, (_, i, m = Math.round(T * per)) => { const a = i / per * PI * 2; return [Math.cos(a) * .078, .05 + .265 * i / m, Math.sin(a) * .078]; }), .0125, k.pick(3, 4, 6), [.09, .13, .15]); else k.cyl([0, .045, 0], [0, .33, 0], .08, .08, 6, [.06, .085, .1], { cap: '' });
  k.lathe([0, 0, 0], [[.0, .318], [.105, .318], [.105, .352], [0, .352]], n, S, {}); k.box([0, .37, 0], [.14, .05, .11], S, {});
  // 몸: 옆모습을 부풀려 만든다
  const out = L ? [[-.35, .6], [-.335, .655], [-.29, .665], [-.255, .6], [-.21, .56], [-.1, .53], [.02, .525], [.09, .555], [.115, .62], [.15, .69], [.215, .712], [.28, .69], [.305, .63], [.28, .57], [.25, .53], [.235, .47], [.18, .42], [.09, .392], [-.08, .39], [-.2, .42], [-.29, .49]] : [[-.35, .6], [-.31, .665], [-.23, .565], [-.05, .528], [.09, .555], [.14, .68], [.215, .712], [.29, .68], [.29, .58], [.235, .47], [.12, .395], [-.12, .395], [-.28, .49]];
  const cx = (x, y) => [x + (.0 - x) * .0 + (y > .56 && x > .05 ? (.2 - x) * .28 : (-.05 - x) * .16), y + ((y > .56 && x > .05 ? .62 : .47) - y) * .3], inn = out.map(p => cx(...p)), CC = [...out].reverse(), CI = [...inn].reverse();
  const w = .07, w0 = L ? .042 : .07; k.extrude(CC, -w0, w0, Y, { cap: L ? '' : 'fb', crease: 60 });
  if (L) for (const s of [1, -1]) { const m = CC.length; for (let i = 0; i < m; i++) { const j = (i + 1) % m, V = (p, z) => k.vec(p[0], p[1], s * z), a = [V(CC[i], w0), V(CC[j], w0), V(CI[j], w), V(CI[i], w)]; const nn = (p, c) => k.vec((p[0] - c[0]) * 7, (p[1] - c[1]) * 7, s * .6).normalize(), N = [nn(CC[i], CI[i]), nn(CC[j], CI[j]), k.vec(0, 0, s), k.vec(0, 0, s)]; s > 0 ? k.quad(...a, Y, { n: N }) : k.quad(a[1], a[0], a[3], a[2], Y, { n: [N[1], N[0], N[3], N[2]] }); } k.extrude(CI, s > 0 ? w : -w, s > 0 ? w : -w, Y, { cap: s > 0 ? 'f' : 'b', noSide: 1 }); }
  k.extrude([[.28, .59], [.33, .585], [.38, .612], [.375, .625], [.33, .65], [.285, .655]], -.045, .045, O, {}); if (L) k.box([.35, .6185, 0], [.055, .004, .092], mul(O, .35), {});
  for (const s of [1, -1]) { k.at([.235, .655, s * (w + .001)], [0, s > 0 ? 0 : PI, 0], q => { if (L) q.disc(0, 0, .021, k.pick(5, 8, 12), 0, [.6, .6, .55]); q.disc(L ? s * .004 : 0, 0, L ? .012 : .017, k.pick(4, 6, 10), .001, BLACK); }); if (L) k.at([-.08, .47, s * (w + .001)], [0, s > 0 ? 0 : PI, 0], q => q.face([[-.1, .03], [-.06, -.025], [.04, -.03], [.1, .01], [.08, .04]].map(([x, y]) => [x, y]), .0, mul(Y, .72))); }
  for (const [x, y, l, r] of [[.145, .575, .3, .015], [.13, .43, .34, .02]]) { k.cyl([x, y, -l / 2], [x, y, l / 2], r * .8, r * .8, k.pick(4, 6, 8), INOX, { cap: '01' }); if (L) for (const s of [1, -1]) k.cyl([x, y, s * (w + .014)], [x, y, s * l / 2], r, r, k.pick(5, 8, 10), [.025, .027, .03], { cap: '01' }); }
  if (L) k.box([-.06, .536, 0], [.2, .018, .125], [.03, .11, .22], { b: L === 2 ? .006 : 0 }); // 앉는 판
}

/* ---- 등산로 전망 데크 ---- */
export function mountainDeck(k) {
  // 뜬 기둥(4.5 m) 위 나무 마루, 난간, 안내대, 이정표. 노란 계단등(LED)의 색은 밤 셰이더가 찾는 값이라 그대로 둔다
  const L = k.L, S = [.04, .043, .05], W = [.27, .15, .078], P = [.12, .065, .034], LED = [1, .57, .05], b = L === 2 ? .008 : 0;
  const n = k.pick(3, 16, 24); for (let i = 0; i < n; i++) { const p = 3.56 / n; k.box([0, -.03, -1.78 + p * (i + .5)], [5.6, .06, p - (L ? .012 : 0)], plank(W, i, .3), { skip: L ? 'xX' : 'y', b: 0 }); }
  for (const s of [-1, 1]) { k.box([0, -.13, s * 1.78], [5.64, .23, .07], P, {}); k.box([s * 2.785, -.13, 0], [.07, .23, 3.5], P, { skip: 'zZ' }); }
  k.box([0, -.12, -1.95], [2.5, .25, .33], W, {}); k.box([0, -.2, -2.2], [2.5, .1, .3], mul(W, .85), {}); // 디딤 두 단
  // 철골
  for (const x of [-1.85, 1.85]) { k.box([x, -.34, .05], [.14, .24, 3.35], S, {}); for (const z of [1.52, -1.18]) { k.box([x, -2.45, z], [.2, 4.1, .2], S, { skip: 'yY', b: L === 2 ? .012 : 0 }); if (L) k.box([x, -.47, z], [.3, .02, .3], S, {}); } k.beam([x, -1.75, 1.42], [x, -.46, .3], .1, .1, S, { skip: 'zZ' }); if (L) k.beam([x, -1.75, -1.08], [x, -.46, -.1], .1, .1, S, { skip: 'zZ' }); }
  for (const z of [1.52, -1.18]) k.box([0, -.35, z], [4.85, .22, .14], S, {}); k.box([0, -1.75, 1.52], [3.5, .13, .13], S, { skip: 'xX' }); if (L) { k.box([0, -1.75, -1.18], [3.5, .1, .1], S, { skip: 'xX' }); for (const x of [-.9, 0, .9]) k.box([x, -.15, 0], [.09, .16, 3.4], P, { skip: 'YzZ' }); }
  // 난간: 앞(+z)은 다섯 칸, 뒤는 들머리를 비운다
  const post = (x, z) => { k.box([x, .5, z], [.1, 1.0, .1], P, { skip: 'yY', b }); if (L === 2) k.box([x, .02, z], [.14, .04, .14], S, { skip: 'y' }); };
  for (const x of [-2.72, -.92, .92, 2.72]) post(x, 1.72); for (const x of [-2.72, -1.3, 1.3, 2.72]) post(x, -1.72); for (const x of [-2.72, 2.72]) post(x, 0);
  const cap = { b: L ? .012 : 0 }; k.box([0, 1.07, 1.72], [5.6, .06, .15], mul(P, 1.55), cap); for (const x of [-2.72, 2.72]) k.box([x, 1.07, 0], [.15, .06, 3.3], mul(P, 1.55), { skip: 'zZ', ...cap }); for (const s of [-1, 1]) k.box([s * 2.01, 1.07, -1.72], [1.55, .06, .15], mul(P, 1.55), cap);
  const ys = k.pick([.4, .74], [.2, .38, .56, .74, .92], [.16, .3, .44, .58, .72, .86, .98]), nr = k.pick(3, 3, 5); for (const y of ys) { k.cyl([-2.7, y, 1.72], [2.7, y, 1.72], .009, .009, nr, INOX, { cap: '' }); for (const x of [-2.72, 2.72]) k.cyl([x, y, -1.7], [x, y, 1.7], .009, .009, nr, INOX, { cap: '' }); for (const s of [-1, 1]) k.cyl([s * 1.3, y, -1.72], [s * 2.7, y, -1.72], .009, .009, nr, INOX, { cap: '' }); }
  // 산 이름을 적는 안내대 (그림은 산줄기)
  k.at([0, 1.18, 1.6], [-.6, 0, 0], q => { q.box([0, 0, 0], [.96, .035, .36], S, { b: L === 2 ? .006 : 0 }); });
  k.at([0, 1.2, 1.6], [0, PI, 0], q => q.at([0, 0, 0], [-PI / 2 + .6, 0, 0], r => { r.rect(0, 0, .88, .29, .004, [.36, .35, .29]); if (L) { r.face([[-.4, -.02], [-.3, .05], [-.22, .02], [-.08, .1], [.05, .03], [.16, .07], [.28, .0], [.4, .035], [.4, -.05], [-.4, -.05]], .006, [.09, .16, .11]); r.rect(-.15, -.085, .5, .016, .006, S); r.rect(-.2, -.112, .4, .01, .006, S); } })); k.beam([-.3, 1.1, 1.66], [.3, 1.1, 1.66], .06, .08, S);
  // 이정표
  const X = 2.08, Z = -1.42; k.box([X, 1.19, Z], [.13, 2.38, .13], [.1, .056, .032], { skip: 'yY', b: L ? .012 : 0 }); k.box([X, 2.42, Z], [.19, .075, .19], S, { taper: [.4, .4], skip: 'y' });
  const arrow = (y, s, len) => k.at([X, y, Z - .02], 0, q => { const p = [[s * -.12, -.085], [s * (len - .1), -.085], [s * len, 0], [s * (len - .1), .085], [s * -.12, .085]]; q.extrude(s > 0 ? p : p.reverse(), -.02 + .1, .02 + .1, [.035, .1, .045], {}); if (L) { q.rect(s * (len * .42), .018, len * .55, .034, .1215, CREAM); q.rect(s * (len * .42), -.035, len * .4, .018, .1215, CREAM); q.at([0, 0, 0], [0, PI, 0], r => { r.rect(-s * (len * .42), 0, len * .5, .03, -.0785, CREAM); }); } });
  arrow(2.12, -1, .72); arrow(1.86, 1, .62);
  for (const s of [-1, 1]) { k.box([s * 1.75, .018, 1.64], [.85, .03, .055], LED, { raw: 1, skip: 'y' }); k.box([s * 1.12, .018, -1.72], [.28, .04, .06], LED, { raw: 1, skip: 'y' }); }
  if (L === 2) for (let i = 0; i < n; i += 1) for (const x of [-1.85, -.9, 0, .9, 1.85]) k.at([x, .0008, -1.78 + 3.56 / n * (i + .5)], [-PI / 2, 0, 0], q => q.disc(0, 0, .011, 4, 0, [.06, .058, .055]));
}
