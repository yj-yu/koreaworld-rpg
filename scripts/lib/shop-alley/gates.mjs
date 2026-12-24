// 아파트 문주, 한옥 대문
import { C, GLOW, bush, shrubby, courses, ground, range, shade, mix } from './common.mjs';

/** 아파트 단지 문주: 돌 기둥 둘, 금속 루버, 얇은 금속 보, 빛나는 글자(단지 이름 없음) */
export function aptGate(k) {
  const { lv } = k, G = [.5, .47, .42], M = [.075, .073, .072], D = [.1, .1, .102];
  for (const s of [-1, 1]) k.at(0, 0, 0, () => {
    const x0 = 2.12, x1 = 3.08;
    k.box(x0 - .06, 3.93, -.55, .34, -.91, .91, D, 'b');                                        // 기단 겸 화단
    k.box(x0, x1, .34, 3.5, -.62, .62, G, 'bt');
    k.box(x1, x1 + .2, .34, 3.5, -.5, .5, M, 'btl');                                            // 루버 뒤판
    if (lv) {
      const nf = lv > 1 ? 6 : 4; for (let i = 0; i < nf; i++) { const z = -.44 + .88 * i / (nf - 1); k.box(x1 + .2, x1 + .28, .5, 3.4, z - .025, z + .025, shade(M, 1.8), 'l'); }
      for (const z of [.623, -.623]) {                                                        // 돌 이음과 세로 빛 줄
        const q = (a, b, c, d, col, e = 0) => z > 0 ? k.plate(a, b, c, d, z + e, col) : k.face([[b, c, z - e], [a, c, z - e], [a, d, z - e], [b, d, z - e]], col);
        for (const y of lv > 1 ? [.94, 1.54, 2.14, 2.74, 3.34] : [1.24, 2.14, 3.04]) q(x0, x1, y - .007, y + .007, shade(G, .55));
        if (lv > 1) for (const [y, x] of [[.34, .5], [.94, .3], [1.54, .5], [2.14, .3], [2.74, .5]]) q(x0 + x - .006, x0 + x + .006, y, y + .6, shade(G, .6));
        q(x0 + .1, x0 + .24, .5, 3.4, M, .002); q(x0 + .155, x0 + .185, 1.62, 3.3, GLOW.white, .004); if (lv > 1) q(x0 + .155, x0 + .185, .6, 1.62, [.6, .62, .62], .004);
      }
    } else for (const z of [.623, -.623]) { const a = x0 + .1, b = x0 + .24; k.face(z > 0 ? [[a, .5, z], [b, .5, z], [b, 3.4, z], [a, 3.4, z]] : [[b, .5, z], [a, .5, z], [a, 3.4, z], [b, 3.4, z]], mix(M, GLOW.white, .2)); }
    k.box(3.36, 3.9, .34, .5, -.8, .8, lv ? shade(G, .8) : G, 'b');
    if (lv) k.face([[3.42, .505, .74], [3.84, .505, .74], [3.84, .505, -.74], [3.42, .505, -.74]], C.soil);
    // clipped evergreens in the bed (box or spindle, an estimate), leafy up close
    for (const [z, h] of [[-.48, .5], [0, .62], [.48, .52]]) shrubby(k, 3.63, .47, z, .235, h, .3, [0, 90, 165][lv], [0, .09, .064][lv], shade(C.box, lv ? 1.25 : 2.4), 11 + z * 10 + s * 5 | 0, { n: [5, 6, 8][lv], m: [2, 3, 4][lv] });
    if (lv > 1) k.cb(2.6, .34, .72, .14, .1, .1, C.iron, 'b');
  }, { ry: s > 0 ? 0 : Math.PI });
  // 보: 짙은 금속 몸통, 돌색 띠, 아래로 비추는 빛 줄
  k.box(-3.93, 3.93, 3.62, 4.28, -.8, .8, M); k.box(-3.93, 3.93, 4.28, 4.4, -.91, .91, G); k.box(-3.6, 3.6, 3.5, 3.62, -.7, .7, G, 't');
  if (lv) {
    k.face([[-1.95, 3.495, -.05], [1.95, 3.495, -.05], [1.95, 3.495, .05], [-1.95, 3.495, .05]], GLOW.white);
    for (const s of [0, 1]) k.at(0, 0, 0, () => {
      k.plate(-3.9, 3.9, 3.64, 3.665, .803, GLOW.white);
      for (const x of lv > 1 ? range(9, i => -3.12 + i * .78) : [-2.34, -1.3, 1.3, 2.34]) if (Math.abs(x) > 1 || lv < 2) k.plate(x - .006, x + .006, 3.67, 4.28, .802, shade(M, .4));
      k.text('아파트', 0, 3.755, .812, .4, GLOW.white, { t: .05, w: .42, gap: .2, rn: lv > 1 ? 10 : 7 });
      if (lv > 1) k.text('아파트', .012, 3.743, .806, .4, C.black, { t: .06, w: .42, gap: .2, rn: 10 });
    }, { ry: s * Math.PI });
  } else for (const s of [0, 1]) k.at(0, 0, 0, () => { k.plate(-3.9, 3.9, 3.63, 3.67, .803, GLOW.white); k.text('아파트', 0, 3.755, .805, .4, GLOW.white, { t: .05, w: .42, gap: .2, rn: 6 }); }, { ry: s * Math.PI });
  ground(k, 0, .5, .78);
}

/** 기와 지붕 한 채(용마루는 x 방향). 처마로 갈수록 완만해지는 곡면과 수키와 줄 */
function tiles(k, x0, x1, yr, ye, zr, ze, step, { rows, ends = 1, rolls = 1 }) {
  const { lv } = k, T = [.062, .066, .072], P = [...Array(rows + 1)].map((_, i) => { const t = i / rows; return [zr + (ze - zr) * t, yr + (ye - yr) * (t * 1.35 - .35 * t * t)]; });
  for (const s of [-1, 1]) {
    const f = (a, b, c, d, col) => k.face(s > 0 ? [a, b, c, d] : [b, a, d, c], col);
    for (let i = 0; i < rows; i++) { const [z, y] = P[i], [w, v] = P[i + 1]; f([x0, v, s * w], [x1, v, s * w], [x1, y, s * z], [x0, y, s * z], shade(T, rolls ? .72 : 1)); f([x0, y - .05, s * z], [x1, y - .05, s * z], [x1, v - .05, s * w], [x0, v - .05, s * w], shade(C.wood, .55)); }
    const [ez, ey] = P[rows]; f([x0, ey - .06, s * ez], [x1, ey - .06, s * ez], [x1, ey, s * ez], [x0, ey, s * ez], shade(T, 1.5));
    if (!rolls) continue;
    const n = Math.round((x1 - x0) / step), w = lv > 1 ? .044 : .05, hh = .05;
    for (let j = 0; j <= n; j++) {
      const x = x0 + .04 + (x1 - x0 - .08) * j / n;
      for (let i = 0; i < rows; i++) {
        const [z, y] = P[i], [u, v] = P[i + 1], c = shade(T, 1.25), Z = s * z, U = s * u + (i === rows - 1 ? s * .02 : 0);
        if (lv > 1) { f([x - w, v, U], [x - w * .5, v + hh, U], [x - w * .5, y + hh, Z], [x - w, y, Z], c); f([x - w * .5, v + hh, U], [x + w * .5, v + hh, U], [x + w * .5, y + hh, Z], [x - w * .5, y + hh, Z], shade(c, 1.12)); f([x + w * .5, v + hh, U], [x + w, v, U], [x + w, y, Z], [x + w * .5, y + hh, Z], c); }
        else { f([x - w, v, U], [x, v + hh, U], [x, y + hh, Z], [x - w, y, Z], c); f([x, v + hh, U], [x + w, v, U], [x + w, y, Z], [x, y + hh, Z], shade(c, 1.12)); }
      }
      const e = s * ez + s * .022, q = lv > 1 ? range(6, i => [x + Math.cos(i * 1.0472) * .05, ey + .005 + Math.sin(i * 1.0472) * .05, e]) : [[x - .05, ey - .03, e], [x + .05, ey - .03, e], [x, ey + .055, e]]; k.face(s > 0 ? q : q.reverse(), shade(T, 1.9)); // 막새
    }
  }
  if (ends) for (const s of [-1, 1]) { const x = s > 0 ? x1 : x0, q = [...P.map(([z, y]) => [x, y, z]), ...P.slice().reverse().map(([z, y]) => [x, y, -z])]; for (let i = 0; i < rows; i++) { const a = [x, P[i][1], P[i][0]], b = [x, P[i + 1][1], P[i + 1][0]], c = [x, P[i + 1][1], -P[i + 1][0]], d = [x, P[i][1], -P[i][0]]; k.face(s > 0 ? [b, c, d, a] : [a, d, c, b], shade(C.wood, .8)); } }
}

/** 한옥 대문: 맞배 기와지붕 문채와 사괴석 담 */
export function hanokGate(k) {
  const { lv } = k, T = [.062, .066, .072], W = C.wood, L = [.52, .47, .38], S = C.granite;
  for (const s of [-1, 1]) {
    const a = s < 0 ? -2.66 : 1.2, b = s < 0 ? -1.2 : 2.66, sk = s < 0 ? 'btr' : 'btl';
    k.box(a, b, -.45, .3, -.33, .33, shade(S, .85), sk);                                        // 장대석
    k.box(a, b, .3, .94, -.3, .3, shade(S, lv ? .5 : .87), sk);
    k.box(a, b, .94, 2.02, -.28, .28, L, sk);
    const faces = (fn) => { fn((x0, x1, y0, y1, z, c) => k.plate(x0, x1, y0, y1, z, c)); if (lv) fn((x0, x1, y0, y1, z, c) => k.face([[x1, y0, -z], [x0, y0, -z], [x0, y1, -z], [x1, y1, -z]], c)); };
    if (lv) faces(q => { for (let r = 0; r < 3; r++) { const n = lv > 1 ? 7 : 5, w = 1.46 / n; for (let i = 0; i < n; i++) q(a + i * w + .012, a + (i + 1) * w - .012, .31 + r * .212, .31 + r * .212 + .19, .304, shade(S, .86 + .28 * ((i * 7 + r * 5 + (s > 0) * 3) % 5) / 5)); } });
    faces(q => { for (const y of lv ? [1.12, 1.3, 1.48, 1.66, 1.84] : [1.48]) q(a, b, y - (lv ? .028 : .4), y + (lv ? .028 : .4), .284, lv ? [.2, .1, .072] : mix(L, [.2, .1, .072], .31)); });
    tiles(k, s < 0 ? -2.73 : 1.14, s < 0 ? -1.14 : 2.73, 2.42, 2.06, .06, .46, lv > 1 ? .17 : .23, { rows: 1, rolls: lv });
    k.box(a - (s < 0 ? .05 : 0), b + (s > 0 ? .05 : 0), 2.4, 2.52, -.09, .09, shade(T, 1.3), 'b');
  }
  // 문채: 기둥, 문지방, 상인방, 살창
  for (const s of [-1, 1]) { k.cb(s * 1.1, .12, 0, .24, 2.6, .3, W, 'bt'); k.cb(s * 1.1, -.45, 0, .38, .57, .46, S, 'b'); }
  k.box(-1, 1, -.45, .1, -.36, .3, shade(S, .9), 'b'); k.box(-1, 1, .1, .26, -.1, .1, W, 'blr');
  k.box(-1.22, 1.22, 2.24, 2.42, -.13, .13, W); k.box(-1.3, 1.3, 2.62, 2.8, -.16, .16, W);
  k.box(-1, 1, 2.42, 2.62, -.03, .03, L, 'lrtb'); k.box(-.05, .05, .26, 2.24, -.04, 0, C.black, 'lrtb');
  if (lv) for (let i = 1; i < (lv > 1 ? 14 : 8); i++) { const x = -1 + 2 * i / (lv > 1 ? 14 : 8); k.cb(x, 2.42, 0, .035, .2, .1, W, 'bt'); }
  // 널문 두 짝: 널, 띠장, 문고리
  for (const s of [-1, 1]) {
    const a = s < 0 ? -.98 : .012, b = s < 0 ? -.012 : .98; k.box(a, b, .26, 2.24, -.05, .03, C.wood2, 'lrtb');
    if (!lv) { k.plate(a, b, .56, .7, .032, W); k.plate(a, b, 1.8, 1.94, .032, W); continue; }
    for (const y of [.5, 1.16, 1.86]) k.box(a, b, y, y + .12, .03, .075, W, 'klr');
    const n = lv > 1 ? 5 : 3; for (let i = 1; i < n; i++) { const x = a + .97 * i / n; k.plate(x - .006, x + .006, .26, 2.24, .032, shade(W, .35)); }
    k.lathe(s * .15, 1.22, .075, [[.06, 0], [.05, .018]], lv > 1 ? 10 : 6, [.24, .16, .05], { axis: 'z' }); k.ring(s * .15, 1.15, .105, .042, .06, lv > 1 ? 12 : 6, [.36, .25, .08]);
    if (lv > 1) for (const y of [.56, 1.22, 1.92]) for (const u of [.32, .55, .78]) k.lathe(s * u, y, .075, [[.022, 0], [.012, .016]], 6, C.iron, { axis: 'z' });
  }
  if (lv > 1) for (const y of [.5, 1.86]) for (const s of [-1, 1]) k.box(s < 0 ? -.98 : .7, s < 0 ? -.7 : .98, y + .035, y + .085, .075, .083, C.iron, 'k');
  // 지붕
  tiles(k, -1.62, 1.62, 3.42, 2.8, .07, .885, lv > 1 ? .18 : .25, { rows: lv > 1 ? 4 : lv ? 2 : 2, rolls: lv });
  k.box(-1.6, 1.6, 3.38, 3.52, -.1, .1, shade(T, 1.5), 'b'); k.box(-1.63, 1.63, 3.52, 3.58, -.12, .12, shade(T, 1.1), ''); 
  for (const s of [-1, 1]) k.box(s * 1.55 - .07, s * 1.55 + .07, 3.5, 3.68, -.13, .13, shade(T, 1.4), 'b');
  if (lv) for (const s of [-1, 1]) { const n = lv > 1 ? 12 : 7; for (let i = 0; i < n; i++) { const x = -1.42 + 2.84 * i / (n - 1); k.rod([x, 3.0, s * .3], [x, 2.735, s * .8], .036, lv > 1 ? 6 : 4, C.wood2, { caps: 1 }); } } // 서까래
  // 문 위 초롱
  k.cb(.86, 2.03 + .2, .4, .16, .22, .16, GLOW.window); if (lv) { k.cb(.86, 2.45, .4, .2, .035, .2, W); k.cb(.86, 2.2, .4, .2, .03, .2, W); k.rod([.86, 2.48, .4], [.86, 2.78, .4], .008, 3, C.iron); }
  k.box(-.95, .95, -.45, -.02, .3, .62, S, 'bk'); if (lv > 1) k.box(-.75, .75, -.45, -.2, .62, .9, S, 'bk');
  ground(k, 0, .4, .76);
}
