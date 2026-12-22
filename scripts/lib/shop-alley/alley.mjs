// 종량제 봉투, 의류수거함, 분리수거함, 벽걸이 실외기
import { C, GLOW, courses, ground, range, rng, shade, mix } from './common.mjs';

/** 묶은 봉투 하나. 목으로 갈수록 깊어지는 주름, 매듭과 귀 둘 */
function bag(k, x, z, r, h, col, seed, { rz = 1, lean = [0, 0] } = {}) {
  const { lv } = k, q = rng(seed), n = lv > 1 ? 20 : lv ? 14 : 8, prof = lv > 1 ? [[.8, 0], [.95, .07], [1.02, .2], [.98, .36], [.87, .52], [.66, .67], [.38, .79], [.15, .87], [.1, .9]] : lv ? [[.82, 0], [1, .12], [1, .32], [.84, .54], [.5, .73], [.14, .87], [.1, .9]] : [[.85, 0], [1.02, .22], [.7, .62], [.12, .88]];
  const a = q() * 6, b = q() * 6, folds = 5 + (q() * 3 | 0), dent = q() * 6.28;
  const P = (i, j) => {
    const [pr, ph] = prof[j], t = i / n * Math.PI * 2, neck = Math.max(0, (ph - .4) / .5), side = Math.min(1, ph * 5);
    const f = 1 + side * (.055 * Math.sin(t * 2 + a) + .045 * Math.sin(t * 3 + b + ph * 5) - .1 * Math.max(0, Math.cos(t - dent)) * (1 - ph)) + (lv ? (.03 + .16 * neck * (ph < .85 ? 1 : 0)) * side * Math.sin(t * folds + a + ph * 2) : 0) + (lv > 1 ? .028 * side * Math.sin(t * 9 + ph * 17 + b) : 0);
    return [x + Math.cos(t) * pr * r * f + lean[0] * ph, h * ph * (1 + (lv && ph > .1 && ph < .8 ? .03 * Math.sin(t * 3 + b) : 0)), z - Math.sin(t) * pr * r * rz * f + lean[1] * ph];
  };
  const G = range(prof.length, j => range(n, i => P(i, j)));
  const N = (i, j) => { const u = G[j][(i + 1) % n], v = G[j][(i + n - 1) % n], s = G[Math.min(j + 1, prof.length - 1)][i % n], t = G[Math.max(j - 1, 0)][i % n], A = u.map((c, m) => c - v[m]), B = s.map((c, m) => c - t[m]), w = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]], l = Math.hypot(...w) || 1; return w.map(c => c / l); };
  // 접힌 골은 어둡게: 이웃보다 안쪽이면 그늘
  const K = (i, j) => { const d = p => Math.hypot(p[0] - x - lean[0] * prof[j][1], (p[2] - z - lean[1] * prof[j][1]) / rz), m = (d(G[j][(i + 1) % n]) + d(G[j][(i + n - 1) % n])) / 2 || 1, c = (d(G[j][i % n]) - m) / m; return shade(col, Math.max(.55, Math.min(1.06, .93 + c * 2.6)) * (.72 + .28 * Math.min(1, prof[j][1] * 3))); };
  for (let j = 0; j + 1 < prof.length; j++) for (let i = 0; i < n; i++) { const m = (i + 1) % n; k.face([G[j][i], G[j][m], G[j + 1][m], G[j + 1][i]], col, [N(i, j), N(m, j), N(m, j + 1), N(i, j + 1)], [K(i, j), K(m, j), K(m, j + 1), K(i, j + 1)]); }
  // 매듭 위로 벌어진 귀
  const cx = x + lean[0] * .9, cz = z + lean[1] * .9, y = h * .885, e = q() * 3;
  if (lv) k.lathe(cx, y - .012, cz, [[r * .13, 0], [r * .15, .02], [r * .1, .035]], lv > 1 ? 8 : 5, shade(col, .7));
  const m = lv > 1 ? 5 : lv ? 3 : 2;
  for (let i = 0; i < m; i++) { const t = e + i / m * 6.28, u = [Math.cos(t), -Math.sin(t)], v = [-u[1], u[0]], w = r * .2, o = r * (.24 + .14 * q()), H = h * (.985 + .015 * q()); const A = [cx, y + .01, cz], B = [cx + u[0] * o - v[0] * w, H, cz + u[1] * o - v[1] * w], D = [cx + u[0] * o * 1.2 + v[0] * w, H - .03, cz + u[1] * o * 1.2 + v[1] * w]; k.face([A, B, D], shade(col, 1.02)); k.face([A, D, B], shade(col, .7)); }
}
const WHITE = [.62, .63, .62], YEL = [.6, .46, .16], GREY = [.42, .47, .5], PINK = [.62, .47, .46];
/** 세 봉투, 두 봉투. m은 놓인 모양과 색이 다른 벌 */
export const bags3 = k => { bag(k, -.27, .06, .27, .6, YEL, 3, { rz: 1.1 }); bag(k, .24, .1, .275, .66, WHITE, 8, { rz: 1.12 }); bag(k, .0, -.17, .26, .775, WHITE, 21, { rz: .95, lean: [.03, 0] }); };
export const bags3m = k => { bag(k, .27, .08, .27, .62, PINK, 14, { rz: 1.1 }); bag(k, -.22, .13, .26, .54, YEL, 31, { rz: 1.05 }); bag(k, -.04, -.17, .285, .775, GREY, 5, { rz: .92, lean: [-.02, 0] }); };
export const bags2 = k => { bag(k, -.21, 0, .22, .68, YEL, 9, { rz: .84 }); bag(k, .2, 0, .235, .8, WHITE, 17, { rz: .8, lean: [.02, 0] }); };
export const bags2m = k => { bag(k, .22, 0, .22, .6, GREY, 25, { rz: .84 }); bag(k, -.17, 0, .245, .8, PINK, 2, { rz: .78, lean: [-.015, 0] }); };

/** 의류수거함: 앞이 낮은 지붕, 투입구 덮개, 자물쇠 달린 문 */
export function clothesBin(k) {
  const { lv } = k, G = [.04, .2, .095], D = shade(G, .6), z = .36;
  k.box(-.6, .6, -.2, 1.62, -.375, z, G, 'bt'); 
  k.prism([[-.42, 1.62], [.4, 1.62], [.4, 1.8], [-.42, 1.69]], 'x', -.63, .63, D);              // 뒤가 높은 지붕
  // 투입구: 밖으로 나온 덮개와 손잡이
  k.prism([[-z, 1.02], [-z, 1.46], [-.415, 1.4], [-.43, 1.06]], 'x', -.4, .4, shade(G, 1.35));
  if (lv) { k.box(-.36, .36, 1.005, 1.02, z, .42, C.black, 'k'); k.box(-.2, .2, 1.12, 1.15, .422, .43, C.steel, ''); k.box(-.44, .44, 1.46, 1.49, z, .43, D, 'k'); }
  if (lv) k.text('의류수거함', 0, .74, z + .006, .17, C.paper, { t: .02, gap: .035, rn: lv > 1 ? 9 : 6 }); else k.plate(-.44, .44, .77, .88, z + .003, mix(G, C.paper, .55));
  k.plate(-.42, .42, .3, .62, z + .004, C.paper);
  if (lv) { courses(k, -.36, .36, lv > 1 ? [.56, .51, .47, .43, .39, .35] : [.55, .47, .39], z + .007, [.12, .2, .15], lv > 1 ? .014 : .024); if (lv > 1) k.plate(-.36, -.2, .33, .49, z + .009, [.03, .2, .42]); }
  // 문 이음, 경첩, 자물쇠, 모서리 철
  if (lv) {
    for (const [a, b, c, d] of [[-.53, .53, .12, .13], [-.53, .53, .97, .98], [-.53, -.522, .12, .98], [.522, .53, .12, .98]]) k.plate(a, b, c, d, z + .003, shade(G, .3));
    k.box(.46, .52, .52, .6, z, .39, C.steel, 'k'); for (const y of [.2, .82]) k.box(-.57, -.52, y, y + .1, z, .385, D, 'k');
    for (const s of [-1, 1]) for (const zz of lv > 1 ? [-.375, z] : [z]) k.box(s * .6 - .02, s * .6 + .02, -.2, 1.62, zz - .02, zz + .018, D, 'bt');
    if (lv > 1) { k.box(-.6, .6, -.2, .06, z, .375, D, 'bk'); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const y = 1.36 + i * .035, x = s * .603, q = [[x, y, .1], [x, y, -.2], [x, y + .014, -.2], [x, y + .014, .1]]; k.face(s > 0 ? q : q.reverse(), C.black); } k.ring(.49, .51, .394, .01, .018, 8, C.iron); for (const x of [-.5, .5]) for (const y of [1.56]) k.disc(x, y, z + .003, .014, 6, C.steel); }
  }
  ground(k, 0, .4, .7);
}

/** 재활용 분리수거함: 콘크리트 바닥, 통 넷, 뒤 기둥과 물 빠지는 지붕 */
export function recycling(k) {
  const { lv } = k, S = [.13, .137, .145];
  k.box(-1.7, 1.7, -.3, .08, -.6, .6, C.concrete, 'b'); if (lv > 1) courses(k, -1.7, 1.7, [.05], .602, [.5, .38, .04], .05);
  const B = [['플라스틱', [.02, .13, .42]], ['캔', [.58, .37, .02]], ['유리', [.03, .24, .1]], ['종이', [.2, .21, .22]]];
  B.forEach(([t, c], i) => {
    const x = -1.2 + i * .8, f = .33, a = .3, b = .345;                                         // 아래가 좁은 통
    const R = (w, z0, z1, y) => [[x - w, y, z1], [x + w, y, z1], [x + w, y, z0], [x - w, y, z0]], p = R(a, -.32, .27, lv ? .16 : .08), q = R(b, -.38, f, .98);
    for (let j = 0; j < 4; j++) { const m = (j + 1) % 4; k.face([p[j], p[m], q[m], q[j]], c); }
    k.prism([[.4, .98], [-.36, .98], [-.36, 1.03], [-.1, 1.12], [.4, 1.12]].reverse(), 'x', x - .36, x + .36, shade(c, .72));  // 앞으로 기운 뚜껑
    const zf = y => .27 + (f - .27) * (y - .16) / .82 + .006, L = (x0, x1, y0, y1, col, e = 0) => k.face([[x0, y0, zf(y0) + e], [x1, y0, zf(y0) + e], [x1, y1, zf(y1) + e], [x0, y1, zf(y1) + e]], col);
    L(x - .24, x + .24, .5, .76, C.paper);
    if (lv) {
      k.at(x, .575, zf(.63) + .008, () => k.text(t, 0, 0, 0, t.length > 2 ? .095 : .14, shade(c, .7), { t: t.length > 2 ? .013 : .019, gap: .014, rn: lv > 1 ? 8 : 6 }), { rx: -.073 });
      k.box(x - .13, x + .13, .9, .96, f, .375, shade(c, .5), 'k');
      for (const s of [-1, 1]) k.lathe(x + s * .3, .16, -.26, [[.08, -.03], [.08, .03]], lv > 1 ? 10 : 6, C.black, { axis: 'x', caps: '01' }); k.box(x - .26, x + .26, .08, .16, .14, .22, C.black, 'b');
      k.plate(x - .17, x + .17, 1.045, 1.09, .27, C.black);
      if (lv > 1) { for (const s of [-1, 1]) L(x + s * .29 - .012, x + s * .29 + .012, .2, .92, shade(c, 1.35)); L(x - .3, x + .3, .3, .315, shade(c, .6)); k.rod([x - .3, 1.06, -.42], [x + .3, 1.06, -.42], .018, 6, C.black); }
    }
  });
  for (const x of [-1.6, 1.6]) { k.cb(x, .08, -.5, .1, 2.14, .1, S, 'bt'); if (lv) { k.cb(x, .08, -.5, .2, .02, .19, C.steel, 'b'); k.prism([[.45, 1.9], [.45, 2.0], [-.4, 2.24], [-.4, 2.19]], 'x', x - .025, x + .025, S); } }
  if (lv) { k.box(-1.6, 1.6, 1.98, 2.06, -.54, -.46, S, 'lr'); k.box(-1.6, 1.6, 1.3, 1.36, -.52, -.48, S, 'lr'); }
  // 지붕: 앞이 조금 높고 골이 진 판
  const n = lv > 1 ? 14 : lv ? 7 : 1, R = [.28, .33, .36], y = z => 2.17 + (z + .65) * .042;
  for (let i = 0; i < n; i++) { const a = -1.75 + 3.5 * i / n, b = a + 3.5 / n, m = a + (b - a) * .28; if (lv) { k.face([[a, y(.6), .6], [m, y(.6) + .035, .6], [m, y(-.65) + .035, -.65], [a, y(-.65), -.65]], shade(R, .85)); k.face([[m, y(.6) + .035, .6], [b, y(.6), .6], [b, y(-.65), -.65], [m, y(-.65) + .035, -.65]], R); } else k.face([[a, y(.6) + .02, .6], [b, y(.6) + .02, .6], [b, y(-.65) + .02, -.65], [a, y(-.65) + .02, -.65]], R); }
  k.face([[-1.75, y(-.65) - .02, -.65], [1.75, y(-.65) - .02, -.65], [1.75, y(.6) - .02, .6], [-1.75, y(.6) - .02, .6]], shade(R, .5)); k.box(-1.75, 1.75, y(.6) - .05, y(.6) + .03, .575, .6, C.steel); if (lv) k.box(-1.75, 1.75, y(-.65) - .05, y(-.65) + .02, -.65, -.6, C.steel, '');
  if (lv) k.text('재활용', 0, 2.045, -.45, .12, C.paper, { t: .016, rn: 6 });
  ground(k, 0, .4, .78);
}

/** 벽걸이 에어컨 실외기: 벽 z 0, 본체 바닥 y 0. 둥근 팬 그릴, 옆 열교환기, 배관 덮개, ㄱ자 받침 */
export function wallAc(k) {
  const { lv } = k, B = [.6, .59, .55], x0 = -.395, x1 = .37, z0 = .06, z1 = .35, H = .5, fx = -.12, fy = .25;
  k.box(x0, x1, 0, H, z0, z1, B, lv > 1 ? 'k' : 'k'); if (lv) k.box(x0 - .003, x1 + .003, H - .012, H + .008, z0, z1 + .006, shade(B, .9), 'kb');
  k.disc(fx, fy, z1 + .003, .215, lv > 1 ? 24 : lv ? 14 : 8, C.black);
  if (lv) {
    for (let i = 0; i < (lv > 1 ? 5 : 3); i++) { const a = i / (lv > 1 ? 5 : 3) * 6.283, p = (r, t, z) => [fx + Math.cos(a + t) * r, fy + Math.sin(a + t) * r, z]; k.face([p(.05, 0, z1 + .005), p(.19, .15, z1 + .005), p(.2, .62, z1 + .008), p(.06, .75, z1 + .008)], [.12, .125, .13]); }
    for (const r of lv > 1 ? [.045, .08, .115, .15, .185, .215] : [.07, .145, .215]) k.ring(fx, fy, z1 + .012, r - (lv > 1 ? .0035 : .006), r + (lv > 1 ? .0035 : .006), r > .1 && lv > 1 ? 20 : lv > 1 ? 12 : 10, shade(B, .85));
    for (let i = 0; i < (lv > 1 ? 8 : 4); i++) { const a = i / (lv > 1 ? 8 : 4) * 6.283 + .4, c = Math.cos(a), s = Math.sin(a), w = .0045; k.face([[fx + c * .04 + s * w, fy + s * .04 - c * w, z1 + .013], [fx + c * .218 + s * w, fy + s * .218 - c * w, z1 + .013], [fx + c * .218 - s * w, fy + s * .218 + c * w, z1 + .013], [fx + c * .04 - s * w, fy + s * .04 + c * w, z1 + .013]], shade(B, .85)); }
    k.disc(fx, fy, z1 + .015, .04, lv > 1 ? 12 : 6, B);
    k.plate(.135, .139, .02, H - .02, z1 + .003, shade(B, .45)); k.plate(.2, .33, .36, .42, z1 + .004, [.3, .32, .35]);              // 정비판 이음, 명판(글자 없음)
    const n = lv > 1 ? 9 : 5; for (let i = 0; i < n; i++) { const y = .06 + i * .4 / n, x = x0 - .003; k.face([[x, y, z0 + .03], [x, y, z1 - .03], [x, y + .2 / n, z1 - .03], [x, y + .2 / n, z0 + .03]], shade(B, .3)); }
    k.box(x1, x1 + .03, .08, .28, z0 + .05, z0 + .17, shade(B, .85), 'l');                         // 밸브 덮개
    k.pipe(lv > 1 ? [[x1 + .015, .1, .15], [x1 - .005, -.05, .13], [x1 - .02, -.08, .06], [x1 - .02, -.08, .005]] : [[x1 + .012, .1, .14], [x1 - .02, -.07, .02]], .017, lv > 1 ? 6 : 3, [.55, .54, .5]);
    if (lv > 1) { k.plate(.215, .315, .372, .38, z1 + .006, C.black); k.plate(.215, .28, .396, .404, z1 + .006, C.black); for (const x of [.16, .37]) for (const y of [.03, .47]) k.disc(x, y, z1 + .005, .007, 6, C.iron); for (const x of [-.34, .1]) k.cb(x, H + .004, .2, .05, .004, .02, C.iron, 'b'); }
  } else k.disc(fx, fy, z1 + .006, .05, 5, shade(B, .8));
  for (const x of [-.28, .28]) { k.box(x - .018, x + .018, -.03, 0, .005, z1 - .01, C.steel, 'k'); if (lv) { k.box(x - .018, x + .018, -.11, .06, .005, .015, C.steel, 'k'); k.rod([x, -.1, .015], [x, -.02, .26], .012, 3, C.steel); } if (lv > 1) for (const y of [-.085, .035]) k.lathe(x, y, .015, [[.009, 0], [.009, .009]], 6, C.iron, { axis: 'z' }); }
}
