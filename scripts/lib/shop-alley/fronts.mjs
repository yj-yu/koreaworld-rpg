// 빌라 현관, 상가 차양, 편의점 앞면, 유리 캐노피
import { C, GLOW, bush, courses, ground, range, rng, shade, mix } from './common.mjs';

/** 빌라 공동현관과 계단실: 화강석 문틀, 벽돌 기둥, 층계참 창 둘, 스테인리스 문, 우편함, 캐노피 */
export function villa(k) {
  const { lv } = k, far = !lv, B = C.brick, G = C.granite, z0 = -.2, zp = .44, zw = .14;
  k.box(-1.77, 1.77, -.4, .12, z0, .5, C.granite2, 'bk');                                      // 걸레받이
  for (const s of [-1, 1]) {
    const a = s < 0 ? -1.7 : 1.02, b = a + .68, out = s < 0 ? 'bktr' : 'bktl', inn = 'bkt';
    k.box(a, b, .12, 2.46, z0, zp, G, inn);                                                   // 1층 화강석
    k.box(a, b, 2.46, 5.42, z0, zp, B, inn);
    if (lv) {
      courses(k, a, b, [.7, 1.28, 1.86], zp + .002, shade(G, .55), .014);                       // 돌 이음
      const y = lv > 1 ? range(37, i => 2.62 + i * .075) : range(12, i => 2.66 + i * .225);
      courses(k, a, b, y, zp + .002, mix(B, C.mortar, lv > 1 ? .5 : .34), lv > 1 ? .011 : .016);
      if (lv > 1) { k.plate(a + .335, a + .347, .12, 2.46, zp + .003, shade(G, .6)); courses(k, a, b, [5.36], zp + .004, shade(B, .7), .1); }
    }
  }
  // 가운데 벽: 창 위아래 벽돌, 문 둘레 화강석
  k.plate(-1.02, 1.02, 2.46, 5.42, zw, shade(B, .92));
  k.plate(-1.02, 1.02, .12, 2.46, zw, shade(G, .94));
  if (lv > 1) courses(k, -1.02, 1.02, range(37, i => 2.62 + i * .075), zw + .002, mix(B, C.mortar, .45), .011);
  k.box(-1.77, 1.77, 5.42, 5.6, z0, .52, C.concrete, 'k');                                      // 옥상 턱
  // 층계참 창 둘: 불투명 유리 미서기, 화강석 창대
  for (const y of [2.98, 4.28]) {
    const w = .72, h = .88, z = zw + .05;
    k.box(-w - .05, w + .05, y - .05, y + h + .05, zw, z, C.steel, lv ? 'k' : 'klrtb');
    for (const x of [-w / 2, w / 2]) { k.plate(x - w / 2 + .03, x + w / 2 - .03, y + .02, y + h - .02, z + .004, GLOW.window); }
    if (lv) {
      k.box(-w - .12, w + .12, y - .13, y - .05, zw, z + .09, G, 'k');
      k.box(-w - .1, w + .1, y + h + .05, y + h + .2, zw, zw + .035, shade(B, .72), 'k');         // 세워 쌓은 인방
      k.box(-.028, .028, y, y + h, z, z + .02, C.steel, 'kbt');
      if (lv > 1) for (const s of [-1, 1]) { k.box(s * w / 2 - w / 2 + .03, s * w / 2 + w / 2 - .03, y + h * .5 - .012, y + h * .5 + .012, z, z + .014, C.steel, 'klr'); k.cb(s * .07, y + h * .45, z + .03, .02, .1, .03, C.iron, 'k'); }
    }
  }
  // 현관문: 스테인리스 틀, 왼쪽 여닫이 큰 문짝과 오른쪽 고정창, 위 채광창
  const dx0 = -.86, dx1 = .36, dy = 2.26, zf = zw + .07;
  k.box(dx0, dx1, .12, dy, zw, zf, C.steel, 'kb');
  const pane = (a, b, c, d) => { k.plate(a, b, c, d, zf + .003, C.glass); if (lv) k.face([[a + (b - a) * .12, d, zf + .005], [a, d - (d - c) * .3, zf + .005], [a, d - (d - c) * .62, zf + .005], [a + (b - a) * .5, d, zf + .005]], shade(C.glass, 1.7)); };
  pane(dx0 + .06, -.02, .36, 1.98); pane(.05, dx1 - .06, .22, 1.98); pane(dx0 + .06, dx1 - .06, 2.05, dy - .05);
  if (lv) {
    k.box(-.02, .05, .12, 2, zf, zf + .012, shade(C.steel, .8), 'kbt');
    for (const x of [-.12]) { k.rod([x, .78, zf + .07], [x, 1.5, zf + .07], .017, lv > 1 ? 8 : 4, C.steel, { caps: lv > 1 }); for (const y of [.86, 1.42]) k.box(x - .012, x + .012, y - .012, y + .012, zf, zf + .06, C.steel, 'kf'); }
    k.box(.09, .2, 1.16, 1.4, zf, zf + .035, C.dark, 'k'); k.plate(.105, .185, 1.31, 1.385, zf + .037, [.16, .28, .4]);  // 비밀번호 단추판
    if (lv > 1) {
      for (let i = 0; i < 12; i++) k.plate(.107 + (i % 3) * .028, .127 + (i % 3) * .028, 1.175 + (i / 3 | 0) * .031, 1.196 + (i / 3 | 0) * .031, zf + .037, C.steel);
      k.plate(-.62, -.41, 1.28, 1.58, zf + .007, C.paper); courses(k, -.59, -.44, [1.53, 1.48, 1.44, 1.4, 1.36, 1.32], zf + .009, C.iron, .01); // 안내문
      for (const y of [.45, 1.9]) k.box(dx0 + .02, dx0 + .07, y, y + .11, zf, zf + .025, C.iron, 'k');
      k.box(-.5, -.3, 1.99, 2.04, zf, zf + .06, C.iron, 'k');                                      // 도어클로저
    }
  }
  // 우편함 2 x 4칸, 위에 인터폰
  const mx = .5, my = .98;
  k.box(mx, mx + .46, my, my + .62, zw, zw + .13, C.steel, 'k');
  if (lv) for (let i = 0; i < 8; i++) {
    const x = mx + .02 + (i & 1) * .215, y = my + .02 + (i >> 1) * .148;
    k.plate(x, x + .205, y, y + .138, zw + .132, shade(C.steel, .74)); k.plate(x + .03, x + .175, y + .09, y + .112, zw + .134, C.black);
    if (lv > 1) { k.plate(x + .06, x + .145, y + .03, y + .06, zw + .134, C.paper); k.disc(x + .182, y + .045, zw + .135, .009, 6, C.iron); }
  }
  k.box(.66, .82, 1.72, 1.94, zw, zw + .04, C.iron, 'k');
  if (lv > 1) { k.disc(.74, 1.88, zw + .042, .02, 8, C.black); k.plate(.7, .78, 1.75, 1.79, zw + .042, C.steel); }
  // 도로명 주소판(글자 없음), 가스관, 계단
  k.plate(-1.54, -1.2, 1.78, 2.0, zp + .012, [.012, .055, .24]);
  if (lv) { k.plate(-1.5, -1.24, 1.87, 1.95, zp + .015, C.paper); k.plate(-1.46, -1.28, 1.81, 1.84, zp + .015, [.35, .42, .55]); }
  if (lv) {
    const gp = [.52, .39, .13]; k.rod([-.95, .9, zw + .05], [-.95, 5.42, zw + .05], .022, lv > 1 ? 6 : 3, gp);
    if (lv > 1) { for (const y of [1.6, 3.9, 4.9]) k.box(-.99, -.91, y, y + .025, zw, zw + .075, C.steel, 'k'); k.box(-1.0, -.9, .78, .92, zw, zw + .1, [.4, .4, .38], 'k'); }
  }
  k.box(-1.02, .62, -.4, .1, .5, 1.02, G, 'bk'); if (lv) k.box(-1.02, .62, -.4, -.06, 1.02, 1.29, G, 'bk');
  if (lv > 1) courses(k, -1.02, .62, [.075], 1.022, shade(G, .6), .02);
  // 캐노피: 접은 판, 아래 등, 스테인리스 봉
  k.box(-1.62, 1.62, 2.4, 2.52, zw, 1.24, C.iron, 'k');
  if (lv) {
    k.box(-1.66, 1.66, 2.37, 2.55, 1.22, 1.27, C.steel); for (const s of [-1, 1]) k.box(s * 1.64 - .02, s * 1.64 + .02, 2.37, 2.55, zp, 1.22, C.steel, 'kf');
    for (const s of [-1, 1]) k.rod([s * 1.2, 2.5, 1.12], [s * 1.2, 2.79, zp], .016, lv > 1 ? 6 : 3, C.steel);
  }
  k.face([[-.5, 2.385, .5], [0, 2.385, .5], [0, 2.385, .75], [-.5, 2.385, .75]], GLOW.window);
  ground(k, 0, .45, .72);
}

/** 상가 차양: 간판틀, 줄무늬 천, 접이 팔, 알루미늄 기둥, 화분 */
export function awning(k) {
  const { lv } = k, A = [.05, .046, .043], T = [.29, .2, .09], F = [[.145, .056, .03], [.6, .53, .41]], W = 2.62;
  // 간판틀
  k.box(-W + .04, W - .04, 2.92, 3.52, -.22, .2, A, 'k');
  k.box(-W, W, 3.52, 3.6, -.22, .24, shade(A, 1.5), 'k'); 
  if (lv) { k.box(-W, W, 2.88, 2.93, -.1, .24, T, 'k'); k.box(-W + .12, W - .12, 3.0, 3.44, .2, .215, shade(A, 1.9), 'k'); if (lv > 1) for (const y of [3.0, 3.425]) k.box(-W + .12, W - .12, y, y + .015, .215, .225, T, 'k'); }
  // 기둥과 문지방
  for (const x of [-2.5, 2.5]) k.cb(x, -.2, .02, .16, 3.1, .3, A, 'btk');
  for (const x of [-1.12, 1.12]) k.cb(x, -.2, 0, .08, 3.1, lv ? .14 : .1, A, 'btk');
  k.box(-2.42, 2.42, -.2, .16, -.1, .1, A, 'bk');
  if (lv > 1) { for (const x of [-1.81, 0, 1.81]) k.box(x - (x ? .65 : 1.08), x + (x ? .65 : 1.08), 2.5, 2.55, -.05, .05, A, 'klr'); k.box(-1.08, 1.08, .16, .19, -.12, .16, C.steel, 'bk'); }
  // 천: 줄무늬 11폭, 앞 물결 드림
  const zi = .22, zo = 1.31, yi = 2.9, yo = 2.44, n = 13, w = 2 * W / n, dr = .17;
  for (let i = 0; i < n; i++) {
    const a = -W + i * w, b = a + w, c = F[i & 1], sag = lv > 1 ? .018 : 0;
    k.face([[a, yo, zo], [b, yo, zo], [b, yi, zi], [a, yi, zi]], c);
    k.face([[a, yi - .012, zi], [b, yi - .012, zi], [b, yo - .012, zo - .01], [a, yo - .012, zo - .01]], shade(c, .6));
    const m = (a + b) / 2, e = yo - dr;
    const V = lv > 1 ? [[a, e + .05], [a + w * .2, e + .012], [m, e], [b - w * .2, e + .012], [b, e + .05]] : lv ? [[a, e + .05], [m, e], [b, e + .05]] : [[a, e + .02], [b, e + .02]];
    k.face([...V.map(([x, y]) => [x, y, zo + sag]), [b, yo, zo], [a, yo, zo]], shade(c, .93));
    if (lv) k.face([[b, yo, zo - .006], ...V.slice().reverse().map(([x, y]) => [x, y, zo - .006]), [a, yo, zo - .006]], shade(c, .55));
  }
  for (const s of [-1, 1]) {                                                                    // 옆 삼각 천
    const q = [[s * W, yi, zi], [s * W, yo - dr + .05, zo], [s * W, yo, zo]], r = [[s * W, yi, zi], [s * W, yo - dr + .05, zi + .02], [s * W, yo - dr + .05, zo]];
    for (const t of [q, r]) if (s > 0) { k.face([t[0], t[1], t[2]], shade(F[0], .8)); k.face([t[0], t[2], t[1]], shade(F[0], .5)); } else { k.face([t[0], t[2], t[1]], shade(F[0], .8)); k.face([t[0], t[1], t[2]], shade(F[0], .5)); }
    if (lv) { k.pipe([[s * 1.9, 2.84, .24], [s * 1.35, 2.62, .74], [s * 1.75, 2.46, 1.26]], .02, lv > 1 ? 6 : 3, C.steel); if (lv > 1) k.cb(s * 1.9, 2.76, .27, .1, .14, .08, C.steel, 'k'); }
  }
  if (lv) k.rod([-W + .04, yo + .01, zo - .03], [W - .04, yo + .01, zo - .03], .022, lv > 1 ? 6 : 4, C.steel);
  // 간판 위에서 내려 비추는 등 셋
  for (const x of [-1.7, 0, 1.7]) {
    if (lv) k.pipe(lv > 1 ? [[x, 3.55, .2], [x, 3.58, .42], [x, 3.5, .56]] : [[x, 3.55, .2], [x, 3.52, .54]], .012, lv > 1 ? 6 : 3, A);
    if (lv) k.lathe(x, 3.38, .56, [[.085, 0], [.075, .05], [.02, .13]], lv > 1 ? 10 : 6, shade(A, 1.6), { caps: '' });
    if (lv) k.down(x, 3.385, .56, .078, lv > 1 ? 10 : 6, GLOW.window);
  }
  // 화분 둘
  for (const s of [-1, 1]) {
    const x = s * 2.02, z = .55, pw = .42, t = .47;
    k.prism([[x - pw + .05, -z + .2], [x - pw + .05, -z - .2], [x + pw - .05, -z - .2], [x + pw - .05, -z + .2]], 'y', -.2, t, shade(C.wood2, .9), { caps: '' });
    k.box(x - pw, x + pw, t - .07, t, z - .24, z + .24, C.wood2, lv ? 'b' : 'b');
    if (lv) { k.plate(x - pw + .05, x + pw - .05, .2, .215, z + .203, shade(C.wood, .5)); k.plate(x - pw + .05, x + pw - .05, .02, .035, z + .203, shade(C.wood, .5)); }
    const m = lv ? 4 : 3, nn = lv > 1 ? 9 : lv ? 7 : 5;
    for (const [dx, h, r] of lv ? [[-.22, .36, .2], [.02, .46, .22], [.24, .33, .19]] : [[0, .5, .42]]) bush(k, x + dx, t + h * .45, z + (dx ? .02 : -.03), r, h * .62, .21, nn, m, dx > 0 ? C.leaf2 : C.leaf, 7 + dx * 100 + s * 9 | 0);
    if (lv > 1) { const r = rng(s + 40); for (let i = 0; i < 16; i++) { const a = r() * 6.28, q = .1 + r() * .24, X = x + Math.cos(a) * q * 1.3, Z = z + Math.sin(a) * q * .8, Y = t + .3 + r() * .28; k.face([[X - .025, Y, Z + .03], [X + .025, Y - .01, Z + .04], [X + .03, Y + .05, Z + .02], [X - .01, Y + .06, Z + .015]], i % 3 ? shade(C.leaf2, 1.5) : [.62, .12, .14]); } }
  }
  ground(k, -.05, .4, .75);
}

/** 편의점 앞면: 간판, 두 진열창, 자동문, 아이스크림 냉동고, 생수 묶음. 상호 없는 일반형 */
export function conv(k) {
  const { lv } = k, F = [.022, .05, .052], M = [.1, .108, .112], W = 2.73;
  k.box(-W + .03, W - .03, -.4, .3, -.13, .24, [.12, .125, .125], 'bk');
  k.plate(-W + .06, W - .06, .3, 2.72, .02, shade(F, .8));
  for (const x of [-2.62, -.9, .9, 2.62]) k.cb(x, .3, .1, .14, 2.42, .28, M, 'btk');
  if (lv) k.box(-W + .03, W - .03, .28, .34, -.05, .28, M, 'k');
  // 간판: 청록 띠와 흰 띠, 뒤에서 빛나는 글자
  k.box(-W, W, 2.7, 3.36, -.13, .58, F, 'k'); k.box(-W, W, 3.36, 3.43, -.13, .62, C.steel, 'kb');
  for (const [a, b] of [[-W + .02, -1.12], [1.12, W - .02]]) { k.plate(a, b, 2.96, 3.14, .584, GLOW.teal); if (lv) k.plate(a, b, 2.88, 2.915, .584, GLOW.white); }
  k.plate(-W + .02, W - .02, 2.74, 2.78, .584, GLOW.teal);
  if (lv) for (const s of [-1, 1]) { const x = s * (W + .001); const q = [[x, 2.96, .56], [x, 2.96, -.1], [x, 3.14, -.1], [x, 3.14, .56]]; k.face(s > 0 ? q : q.reverse(), GLOW.teal); }
  k.text('편의점', 0, 2.86, .59, .42, GLOW.white, { t: .056, w: .44, gap: .18, rn: lv > 1 ? 10 : lv ? 8 : 5 });
  if (lv > 1) k.text('편의점', .012, 2.848, .5865, .42, [.008, .02, .022], { t: .066, w: .44, gap: .18, rn: 10 });
  // 진열창: 밝은 안쪽, 선반, 상품
  const Q = [[.42, .035, .03], [.5, .2, .03], [.05, .16, .34], [.1, .27, .09], [.56, .47, .3], [.33, .05, .14], [.55, .56, .54]], r = rng(5);
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -2.54 : .98, x1 = x0 + 1.56, z = .19;
    k.plate(x0, x1, .36, 2.62, z, GLOW.shelf);
    if (!lv) { for (let j = 0; j < 4; j++) k.plate(x0 + .04, x1 - .04, .5 + j * .46, .74 + j * .46, z + .01, [[.3, .14, .07], [.13, .2, .2], [.36, .2, .08], [.2, .12, .14]][(j + (s > 0)) % 4]); }
    else for (let j = 0; j < 4; j++) {
      const y = .47 + j * .46; k.box(x0, x1, y - .035, y, z, z + .09, C.steel, 'klrb');
      const n = lv > 1 ? 13 : 9, w = (x1 - x0) / n;
      if (lv > 1) k.plate(x0, x1, y - .03, y - .008, z + .092, [.62, .58, .2]);
      for (let i = 0; i < n; i++) {
        const c = Q[r() * 7 | 0], h = .17 + .13 * r(), a = x0 + i * w + .012, b = a + w - .024;
        if (s > 0 && lv > 1) { const m = (a + b) / 2; k.plate(a + .008, b - .008, y, y + h * .7, z + .06, c); k.face([[a + .008, y + h * .7, z + .06], [b - .008, y + h * .7, z + .06], [m + .018, y + h * .92, z + .06], [m - .018, y + h * .92, z + .06]], c); k.plate(m - .02, m + .02, y + h * .92, y + h, z + .06, C.paper); k.plate(a + .008, b - .008, y + h * .22, y + h * .5, z + .062, shade(mix(c, C.paper, .75), .95)); }
        else { if (lv > 1) k.box(a, b, y, y + h, z, z + .06, c, 'kb'); else k.plate(a, b, y, y + h, z + .05, c); k.plate(a + .01, b - .01, y + h * .3, y + h * .62, z + (lv > 1 ? .062 : .052), mix(c, C.paper, .7)); }
      }
    }
    if (lv) { k.box((x0 + x1) / 2 - .022, (x0 + x1) / 2 + .022, .34, 2.66, z + .1, z + .13, M, 'kbt'); k.box(x0 - .04, x1 + .04, 2.6, 2.7, .1, .26, M, 'k'); }
    if (lv) k.box(x0 - .02, x1 + .02, 2.42, 2.6, .24, .262, mix(GLOW.teal, F, .75), 'klr');
    if (lv > 1) { k.plate(x0 + .06, x0 + .42, 1.72, 2.2, z + .14, [.55, .4, .03]); k.plate(x0 + .1, x0 + .38, 1.98, 2.12, z + .142, [.45, .03, .025]); k.plate(x0 + .1, x0 + .38, 1.79, 1.9, z + .142, C.paper); }
  }
  // 자동문: 안쪽 통로가 보이는 유리 두 짝
  const zd = .06;
  k.plate(-.83, .83, -.02, 2.62, zd, [.11, .13, .13]);
  k.face([[-.83, -.02, zd + .004], [.83, -.02, zd + .004], [.32, .78, zd + .004], [-.32, .78, zd + .004]], [.4, .39, .36]);
  k.plate(-.32, .32, .78, 1.72, zd + .005, GLOW.shelf);
  if (lv) {
    for (const s of [-1, 1]) for (let j = 0; j < 4; j++) { const a = .1 + j * .5, b = a + .3, m = v => .78 + (v - .1) * .47, q = [[s * .83, a, zd + .006], [s * .32, m(a), zd + .006], [s * .32, m(b), zd + .006], [s * .83, b, zd + .006]]; k.face(s < 0 ? q : q.reverse(), Q[(j * 2 + (s > 0)) % 6]); }
    k.face([[-.83, 2.62, zd + .005], [-.32, 1.72, zd + .005], [.32, 1.72, zd + .005], [.83, 2.62, zd + .005]], [.24, .25, .24]);
    for (const s of [-1, 1]) k.face([[s * .1 - .05, 1.8, zd + .008], [s * .1 + .05, 1.8, zd + .008], [s * .24 + .09, 2.5, zd + .008], [s * .24 - .09, 2.5, zd + .008]], GLOW.shelf);
    if (lv > 1) for (const y of [1.0, 1.24, 1.48]) k.plate(-.32, .32, y, y + .12, zd + .009, [[.3, .1, .05], [.08, .2, .3], [.35, .25, .06]][Math.round((y - 1) / .24)]);
  }
  for (const s of [-1, 1]) { k.box(s * .42 - .4, s * .42 - .35, 0, 2.3, .1, .15, C.steel, 'kbt'); k.box(s * .42 + .35, s * .42 + .4, 0, 2.3, .1, .15, C.steel, 'kbt'); if (lv) { k.box(s * .42 - .35, s * .42 + .35, 0, .1, .1, .145, C.steel, 'klrb'); k.box(s * .42 - .35, s * .42 + .35, 2.24, 2.3, .1, .145, C.steel, 'klrt'); k.plate(s * .42 - .35, s * .42 + .35, 1.1, 1.16, .13, [.3, .8, .7]); } if (lv > 1) k.box(s * .1 - .015, s * .1 + .015, .85, 1.35, .15, .19, C.iron, 'k'); }
  k.box(-.86, .86, 2.3, 2.46, .06, .3, C.steel, 'k'); if (lv) { k.box(-.12, .12, 2.33, 2.41, .3, .33, C.black, 'k'); k.box(-.95, .95, -.4, 0, .2, .72, C.concrete, 'bk'); }
  if (lv > 1) k.box(-.7, .7, 0, .015, .26, .68, [.05, .055, .05], 'b');
  // 아이스크림 냉동고(왼쪽)
  { const x0 = -2.36, x1 = -1.2, a = .34, b = .98;
    k.box(x0, x1, .06, .74, a, b, [.6, .63, .65], 'bk'); k.plate(x0 + .03, x1 - .03, .3, .62, b + .003, [.03, .2, .44]);
    k.face([[x0, .74, b], [x1, .74, b], [x1, .9, a], [x0, .9, a]], C.glass); for (const s of [0, 1]) { const x = s ? x1 : x0, q = [[x, .74, b], [x, .9, a], [x, .74, a]]; k.face(s ? [q[0], q[2], q[1]] : q, [.6, .63, .65]); }
    if (lv) {
      const L = t => [.74 + .16 * t, b + (a - b) * t], bar = (u, v, s0, s1, c) => { const [y0, z0] = L(s0), [y1, z1] = L(s1); k.face([[u, y0 + .012, z0], [v, y0 + .012, z0], [v, y1 + .012, z1], [u, y1 + .012, z1]], c); };
      bar(x0, x1, 0, .08, C.steel); bar(x0, x1, .92, 1, C.steel); bar(x0, x0 + .05, .08, .92, C.steel); bar(x1 - .05, x1, .08, .92, C.steel); bar((x0 + x1) / 2 - .02, (x0 + x1) / 2 + .02, .08, .92, C.steel);
      for (const x of [x0 + .1, x1 - .1]) k.cb(x, -.02, b - .08, .06, .08, .06, C.black, 'bt'); k.box(x0 + .03, x1 - .03, .08, .2, b, b + .004, C.iron, 'k');
      k.text('아이스크림', (x0 + x1) / 2, .38, b + .006, .15, C.paper, { t: .018, rn: 6 });
      if (lv > 1) { const p = rng(3); for (let i = 0; i < 12; i++) { const u = x0 + .09 + (i % 6) * .17, t = .15 + (i / 6 | 0) * .38; bar(u, u + .13, t, t + .3, shade(Q[p() * 7 | 0], .8)); } }
    } }
  // 생수 묶음(오른쪽)
  { const x0 = 1.3, z0 = .42; if (lv) k.box(x0 - .04, x0 + .94, -.02, .08, z0 - .02, .98, [.03, .1, .3], 'b');
    const nx = 3, ny = 2; for (let j = 0; j < ny; j++) for (let i = 0; i < nx - j; i++) { const x = x0 + i * .3 + j * .15, y = .08 + j * .32; k.box(x + .01, x + .29, y, y + (lv ? .23 : .3), z0 + .02, .94, lv ? [.38, .52, .6] : [.14, .29, .46], lv ? 'b' : 'bk'); if (!lv) continue; k.box(x + .008, x + .292, y + .08, y + .17, z0 + .018, .942, [.03, .2, .42], 'btk'); for (let a = 0; a < 3; a++) for (let b = 0; b < (lv > 1 ? 4 : 2); b++) k.lathe(x + .06 + a * .09, y + .23, .88 - b * (lv > 1 ? .12 : .24), [[.036, 0], [.014, .05], [.014, .075]], lv > 1 ? 6 : 4, [[.38, .52, .6], [.05, .2, .5]], { caps: '1' }); }
  }
  ground(k, 0, .35, .75);
}

/** 건물 유리 캐노피: 철골 기둥 둘, 끝이 얇아지는 보, 이음이 보이는 유리판, 당김봉 */
export function canopy(k) {
  const { lv } = k, S = [.12, .128, .138], G = [.3, .42, .45], W = 3.23, ys = 3.52, n8 = lv > 1 ? 10 : lv ? 8 : 5;
  k.box(-W + .02, W - .02, 3.36, 3.72, -.2, -.02, S, 'k');                                     // 벽 보
  for (const x of [-2.86, 2.86]) {
    k.cb(x, -.25, -.08, .2, 3.62, .2, S, 'bt');                                                 // 벽 기둥
    k.lathe(x, 0, 2.3, [[.085, .1], [.085, ys - .06]], n8, S, { caps: '' });
    k.cb(x, -.25, 2.3, .36, .3, .36, C.concrete, 'b');
    if (lv) { k.cb(x, .05, 2.3, .28, .025, .28, C.steel, 'b'); k.lathe(x, ys - .3, 2.3, [[.085, 0], [.15, .24]], n8, S, { caps: '' }); }
    if (lv > 1) for (const a of [-1, 1]) for (const b of [-1, 1]) k.lathe(x + a * .1, .075, 2.3 + b * .1, [[.018, 0], [.018, .03]], 6, C.iron);
  }
  const beams = lv ? [-2.86, -.95, .95, 2.86] : [-2.86, 2.86];
  for (const x of beams) {                                                                     // 끝으로 갈수록 얇은 보
    const p = [[.02, 3.4], [.02, 3.66], [-2.56, 3.66], [-2.56, 3.55], [-2.2, 3.5]];              // (−z, y)
    k.prism(p, 'x', x - .045, x + .045, S);
    if (lv) k.box(x - .09, x + .09, 3.64, 3.665, -.02, 2.56, S, 'k');
    if (lv > 1) for (const z of [.35, 1.25, 2.2]) for (const s of [-1, 1]) { k.lathe(x + s * .055, 3.665, z, [[.03, 0], [.03, .03]], 8, C.steel); }
  }
  if (lv) for (const z of [.7, 1.55]) k.rod([-W + .06, 3.6, z], [W - .06, 3.6, z], .03, lv > 1 ? 8 : 4, S);
  // 유리판 세 장(이음 틈), 테두리는 밝은 초록 단면
  const X = lv ? [-3.2, -.955, .955, 3.2] : [-3.2, 3.2];
  for (let i = 0; i + 1 < X.length; i++) { const a = X[i] + (lv ? .01 : 0), b = X[i + 1] - (lv ? .01 : 0); k.box(a, b, 3.695, 3.72, .02, 2.6, G, lv ? '' : 'k'); if (lv > 1) { k.plate(a, b, 3.694, 3.721, 2.602, [.2, .4, .34]); k.face([[a + .25, 3.722, 2.2], [a + .75, 3.722, 2.2], [a + 1.25, 3.722, .3], [a + .75, 3.722, .3]], shade(G, 1.18)); } }
  k.box(-W, W, 3.56, 3.7, 2.58, 2.66, C.steel); if (lv) for (const s of [-1, 1]) k.box(s * 3.2 - .03, s * 3.2 + .03, 3.6, 3.7, 0, 2.58, C.steel, 'kf');
  // 당김봉
  for (const x of [-2.86, 2.86]) { k.box(x - .1, x + .1, 3.72, 4.2, -.2, -.04, S, 'kb'); k.rod([x, 4.1, -.04], [x, 3.72, 2.1], .02, lv > 1 ? 8 : 3, C.steel); if (lv) { k.cb(x, 3.72, 2.1, .05, .09, .14, S, 'b'); k.cb(x, 4.04, 0, .05, .12, .12, S, 'k'); } if (lv > 1) k.rod([x, 3.945, .85], [x, 3.9, 1.12], .032, 8, C.iron); }
  // 보 아래 매입등
  for (const x of lv ? [-1.9, 0, 1.9] : [0]) { const w = lv ? .11 : .8; if (lv) k.cb(x, 3.5, 1.55, .3, .1, .3, S, ''); k.face([[x - w, 3.495, 1.55 - .11], [x + w, 3.495, 1.55 - .11], [x + w, 3.495, 1.66], [x - w, 3.495, 1.66]], GLOW.window); }
  ground(k, 0, .4, .75);
}
