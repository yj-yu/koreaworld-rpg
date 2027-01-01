// 게임이 직접 짜는 가게 앞, 벽, 골목 소품의 모양(화분 무리, A형 입간판, 차양, 유리문, 셔터, 진열대, 파라솔 탁자, 창 난간, 방범창, 화분대, 발코니, 창살)
//   함수 하나가 Kit의 lv로 세 버전을 낸다: 0 멀리, 1 일반, 2 디테일. 윤곽과 색은 셋이 같고 lv가 오르면 테, 이음, 손잡이 같은 특징만 더한다.
//   미터, y 위, +Z가 벽 바깥. 자리, 크기, 바닥은 예전 도형과 같다. 일반형 예시이며 실측이 아니다(추정).
//   삼각형 예산(design-principle/static-assets/README.md 2장): 작은 것 500 / 1,000 / 150, 보통 1,000 / 2,000 / 300, 크고 복잡한 것 3,000 / 6,000 / 900
import { Kit, hex, mix, shade, rng, bush } from './shop-alley-kit.js';
const { PI, sin, cos, max, min, abs, hypot } = Math;
const W = [1, 1, 1], steel = [.5, .51, .515], galv = [.36, .37, .365], alu = [.3, .305, .31], dark = [.03, .032, .036], rubber = [.012, .013, .015];
const range = (n, f) => [...Array(n)].map((_, i) => f(i));
export const shape = (fn, lv, o) => { const k = new Kit(lv); fn(k, o); return k; };

// 화분 무리 -----------------------------------------------------------------
// 오래 밖에 둔 색(추정): 볕에 바랜 토분, 갈색 플라스틱, 유약 바른 사기 화분. 흙 묻은 아래쪽은 어둡다
const clay = [.29, .135, .082], plastic = [.085, .05, .036], glaze = [.33, .36, .315], soil = [.05, .036, .026], foam = [.6, .6, .57], twig = [.17, .125, .078];
/** 잎 한 장: 뿌리에서 dir로 뻗고 끝이 처진다(앞뒤 두 면) */
function leaf(k, x, y, z, a, len, wide, up, c, two = true) {
  const dx = cos(a), dz = sin(a), sx = -dz * wide / 2, sz = dx * wide / 2, m = [x + dx * len * .55, y + up, z + dz * len * .55], t = [x + dx * len, y + up * .72, z + dz * len];
  const L = [[x, y, z], [m[0] + sx, m[1], m[2] + sz], t, [m[0] - sx, m[1], m[2] - sz]];
  k.face(L, c); if (two) k.face([...L].reverse(), shade(c, .7));
}
/** 화분: 흙 묻은 밑, 몸통, 테두리, 안쪽 흙. belly면 배가 부른 사기 화분, 아니면 테가 두꺼운 화분 */
function pot(k, x, r, h, n, c, belly) {
  const dirt = mix(shade(c, .62), soil, .35), rim = shade(c, belly ? .72 : 1.12);
  if (!k.lv) k.lathe(x, 0, 0, belly ? [[r * .7, 0], [r, h * .55], [r * .86, h]] : [[r * .74, 0], [r, h]], n, c, { caps: '' });
  else if (belly) k.lathe(x, 0, 0, [[r * .7, 0], [r * .92, h * .28], [r, h * .58], [r * .86, h * .88], [r * .95, h]], n, [dirt, c, shade(c, 1.06), rim], { caps: '' });
  else k.lathe(x, 0, 0, [[r * .72, .008], [r * .77, h * .2], [r * .92, h * .78], [r, h * .78], [r, h]], n, [dirt, c, shade(c, .6), rim], { caps: '' });
  const q = belly ? .95 : 1, d = k.lv ? .032 : .002;
  if (k.lv) { k.lathe(x, 0, 0, [[r * q, h], [r * .84, h]], n, shade(rim, 1.12), { caps: '' }); k.lathe(x, 0, 0, [[r * .84, h - .001], [r * .84, h - d]], n, shade(c, .5), { caps: '' }); }
  k.lathe(x, h - d, 0, [[r * (k.lv ? .84 : belly ? .86 : 1), 0]], n, soil);
  if (k.lv > 1 && !belly) k.lathe(x, 0, 0, [[r * 1.02, 0], [r * 1.08, .028]], n, shade(c, .8), { caps: '' });   // 물받이 접시
}
/** 잎이 촘촘한 사철 관목: 어두운 속, 크기가 다른 덩이 셋, 겉에 바깥을 보는 잎, 위로 웃자란 순 */
function shrub(k, x, y, col, seed) {
  const lv = k.lv, r = rng(seed), LOBE = [[-.04, .13, .025, .118], [.05, .175, -.02, .108], [.005, .265, .015, .09]];
  k.rod([x, y - .03, 0], [x + .01, y + .1, 0], .012, lv ? 5 : 3, twig);
  LOBE.forEach(([a, b, c, q], j) => {
    bush(k, x + a, y + b, c, q * (lv ? .84 : 1.04), q * (lv ? .8 : 1), q * (lv ? .84 : 1.04), lv ? 5 : 4, lv ? 3 : 2, shade(col, lv ? .34 : .8), seed + j);
    for (let i = 0, m = [0, 15, 58][lv]; i < m; i++) {
      // 황금각으로 고루 편 방향 e, 그 면 위에 누운 잎(끝이 들린다)
      const h = 1 - (i + .5) / m * 1.7, a2 = i * 2.4 + j, w = Math.sqrt(1 - h * h), e = [cos(a2) * w, h, sin(a2) * w], R = q * (.86 + r() * .3);
      const t = r() * 6.28, u = [-sin(a2), 0, cos(a2)], v = [e[1] * u[2], e[2] * u[0] - e[0] * u[2], -e[1] * u[0]], d = u.map((g, n) => g * cos(t) + v[n] * sin(t)), s = u.map((g, n) => -g * sin(t) + v[n] * cos(t));
      const l = (lv > 1 ? .052 : .095) * (.75 + r() * .5), P = (f, g, o) => [x + a, y + b, c].map((z, n) => z + e[n] * (R + o) + d[n] * l * f + s[n] * l * g);
      const g = shade(mix(col, [.13, .2, .04], r() * .3), .55 + .42 * (h + 1) / 2 + r() * .4), L = [P(-.5, 0, -.006), P(0, .3, .004), P(.55, 0, .016), P(0, -.3, .004)];
      const up = (L[1][0] - L[0][0]) * ((L[2][1] - L[0][1]) * e[2] - (L[2][2] - L[0][2]) * e[1]) - (L[1][1] - L[0][1]) * ((L[2][0] - L[0][0]) * e[2] - (L[2][2] - L[0][2]) * e[0]) + (L[1][2] - L[0][2]) * ((L[2][0] - L[0][0]) * e[1] - (L[2][1] - L[0][1]) * e[0]);
      k.face(up < 0 ? L.reverse() : L, g);
    }
  });
  if (lv) for (let i = 0; i < 2 * lv; i++) { const a = i * 1.9 + .3, b = [x + cos(a) * .07, y + .25, sin(a) * .06], e = [x + cos(a) * .115, y + .36 + r() * .05, sin(a) * .1]; k.rod(b, e, .003, 3, [.09, .1, .035]); for (let t = 0; t <= lv; t++) leaf(k, b[0] + (e[0] - b[0]) * (.6 + t * .2), b[1] + (e[1] - b[1]) * (.6 + t * .2), b[2] + (e[2] - b[2]) * (.6 + t * .2), a + t * 2.2, .042, .022, .018, shade(col, 1.25), lv > 1); }
}
/** 무리 하나. ex: 1 대야, 2 ~ 4 화분 셋(입힌 쪽 셰이더가 자리마다 순서를 바꾸고 하나를 빼기도 한다), 0 상자 */
export function pots(k, { dry = false } = {}) {
  const lv = k.lv, n = [6, 8, 12][lv], r = rng(7);
  const green = [.055, .15, .03], green2 = [.1, .24, .045], ever = dry ? [.045, .092, .03] : [.05, .135, .034], straw = [.25, .2, .115];
  // 왼쪽: 고추 모종과 지지대(여름 잎과 붉은 고추, 겨울 마른 가지)
  k.ex = 2;
  pot(k, -.9, .17, .3, n, plastic);
  if (lv) { k.rod([-.86, .26, -.03], [-.85, .82, -.035], .006, 4, [.2, .21, .205]); k.box(-.885, -.845, .5, .512, -.04, .012, [.42, .4, .36], 'b'); }
  if (dry) {
    k.rod([-.9, .26, 0], [-.89, .58, 0], .0075, lv ? 4 : 3, twig);
    for (let i = 0; i < [2, 5, 7][lv]; i++) { const a = i * 2.4 + .4, y = .4 + i * .028, l = .09 + r() * .06, m = [-.895 + cos(a) * l, y + .07, sin(a) * l], e = [-.895 + cos(a + .4) * l * 1.6, y + .13 + r() * .05, sin(a + .4) * l * 1.6]; k.rod([-.895, y, 0], m, .0045, 3, twig); if (lv) { k.rod(m, e, .003, 3, twig); if (i % 2 === 0) leaf(k, ...m, a + 1, .06, .024, -.012, shade(straw, .75), true); } }
  } else {
    k.rod([-.9, .27, 0], [-.9, .62, .01], .008, 3, [.08, .13, .03]);
    if (lv) for (let t = 0; t < [0, 3, 4][lv]; t++) for (let i = 0, m = 5; i < m; i++) leaf(k, -.9, .37 + t * [0, .11, .085][lv], 0, i / m * PI * 2 + t * .9, .2 - t * .025, .1, .055 - r() * .03, shade(green, .85 + r() * .4 + t * .1));
    else bush(k, -.9, .5, 0, .17, .16, .17, 5, 3, green, 3);
    if (lv) for (const i of range(5, i => i)) { const a = i * 1.27 + .5; k.rod([-.9 + cos(a) * .12, .47 + (i % 3) * .06, sin(a) * .12], [-.9 + cos(a) * .135, .385 + (i % 3) * .06, sin(a) * .135], .0085, 3, [.5, .02, .012]); }
  }
  // 가운데: 사기 화분의 사철나무. 겨울에도 푸르다
  k.ex = 3;
  pot(k, -.5, .15, .25, n, glaze, true);
  shrub(k, -.5, .22, ever, 11);
  // 오른쪽: 대파 화분(곧은 잎). 겨울에는 누렇게 말라 꺾인 잎
  k.ex = 4;
  pot(k, -.15, .15, .26, n, clay);
  for (let i = 0, m = [5, 9, 14][lv]; i < m; i++) {
    const a = i * 2.4, q = .025 + (i % 3) * .032, l = dry ? .1 + r() * .1 : .24 + r() * .12, x = -.15 + cos(a) * q, z = sin(a) * q, b = [x + cos(a) * l * .22, .25 + l, z + sin(a) * l * .22], c = dry ? shade(straw, .6 + r() * .5) : i % 4 ? green2 : shade(green2, .7);
    k.rod([x, .23, z], b, lv ? .0075 : .011, 3, c);
    if (dry && lv) { const l = .05 + r() * .06, t = a + r(); k.rod(b, [b[0] + cos(t) * l, b[1] - .03 - r() * .07, b[2] + sin(t) * l], .0055, 3, shade(c, .85)); }
  }
  // 스티로폼 텃밭 상자: 두꺼운 테, 파란 테이프, 테보다 낮은 흙, 상추 포기(겨울에는 마른 그루터기와 낙엽)
  k.ex = 0;
  const y = .28, g = lv ? y - .035 : y;
  const wall = (a, b, ta, tb, c) => { const [l, r0] = [.1 + ta, .7 - ta], [L, R] = [.1 + tb, .7 - tb], z = .19 - ta, Z = .19 - tb; k.face([[l, a, z], [r0, a, z], [R, b, Z], [L, b, Z]], c); k.face([[r0, a, -z], [l, a, -z], [L, b, -Z], [R, b, -Z]], c); k.face([[r0, a, z], [r0, a, -z], [R, b, -Z], [R, b, Z]], c); k.face([[l, a, -z], [l, a, z], [L, b, Z], [L, b, -Z]], c); };
  if (!lv) wall(.012, y, .018, 0, foam);
  else {
    wall(.012, .07, .018, .013, mix(foam, soil, .4)); wall(.07, .115, .013, .01, shade(foam, .92)); wall(.115, .155, .007, .006, [.045, .12, .27]); wall(.155, .235, .007, .002, foam); wall(.235, y, -.006, -.006, shade(foam, 1.08));
    k.face([[.094, .235, -.196], [.706, .235, -.196], [.706, .235, .196], [.094, .235, .196]], shade(foam, .5));
    for (const [a, b, c, d] of [[.094, .706, .155, .196], [.094, .706, -.196, -.155], [.094, .135, -.155, .155], [.665, .706, -.155, .155]]) k.face([[a, y, d], [b, y, d], [b, y, c], [a, y, c]], shade(foam, 1.1));
    for (const e of [-1, 1]) { k.face([[.135, g, e * .155], [.665, g, e * .155], [.665, y, e * .155], [.135, y, e * .155]][e > 0 ? 'reverse' : 'slice'](), shade(foam, .6)); const x = e > 0 ? .665 : .135, P = [[x, g, .155], [x, g, -.155], [x, y, -.155], [x, y, .155]]; k.face(e > 0 ? P.reverse() : P, shade(foam, .6)); }
  }
  k.face([[.13, g + .002, .16], [.67, g + .002, .16], [.67, g + .002, -.16], [.13, g + .002, -.16]], soil);
  for (const [i, j] of range(6, i => [i % 3, i / 3 | 0])) {
    const x = .215 + i * .185, z = -.08 + j * .16, c = j ? green2 : mix(green2, [.2, .03, .04], .55);
    if (dry) { if (lv) { k.rod([x, g, z], [x + .012, g + .04 + r() * .05, z], .008, 3, twig); for (let a = 0; a < (lv > 1 ? 4 : 1); a++) leaf(k, x, g + .008, z, a * 1.9 + i + j, .05 + r() * .04, .034, .012, shade(straw, .4 + r() * .5), false); } continue; }
    if (lv) for (let a = 0, m = [0, 5, 7][lv]; a < m; a++) leaf(k, x, g, z, a / m * PI * 2 + i, .1, .085, .085, shade(c, .8 + (a & 1) * .35));
    else k.lathe(x, y, z, [[.03, 0], [.085, .06]], 4, c, { caps: '1', smooth: false });
  }
  // 빨간 고무 대야와 고인 물(ex 1: 대야 없는 무리에서는 접는다)
  k.ex = 1;
  const m = [8, 12, 18][lv], red = [.3, .034, .026], tx = 1.05, tz = .05;
  k.lathe(tx, 0, tz, lv ? [[.27, 0], [.29, .03], [.315, .262], [.34, .262], [.34, .3]] : [[.28, 0], [.34, .3]], m, lv ? [shade(red, .7), red, shade(red, .75), shade(red, 1.15)] : red, { caps: '' });
  if (lv) { k.lathe(tx, 0, tz, [[.34, .3], [.315, .3]], m, shade(red, 1.35), { caps: '' }); k.lathe(tx, 0, tz, [[.315, .3], [.305, .24]], m, shade(red, .55), { caps: '' }); }
  k.lathe(tx, lv ? .24 : .302, tz, [[lv ? .305 : .3, 0]], m, lv ? [.05, .066, .075] : [.055, .06, .068]);
  if (lv > 1) { for (const s of [-1, 1]) k.at(tx + s * .335, .235, tz, k => k.cb(0, 0, 0, .03, .022, .12, shade(red, .9))); k.at(tx + .1, .245, tz + .06, k => { k.lathe(0, 0, 0, [[.03, 0], [.075, .045]], 10, [.55, .5, .1], { caps: '' }); k.rod([.07, .04, 0], [.2, .1, .05], .011, 5, [.55, .5, .1]); }); }   // 바가지
  k.ex = 0;
}

// A형 입간판 ---------------------------------------------------------------
export const BOARD = { w: .5, h: .85, tilt: .2, k: 8 };
/** 두 판이 .2 rad로 기대선 알루미늄 틀. ex: 1 앞 그림, 2 뒤 그림, 3 흰 칸(정점색 그대로) */
export function board(k) {
  const lv = k.lv, w = .25, H = .85, fr = [.33, .335, .34], inner = [.05, .052, .056];
  k.ex = 3;
  for (const s of [1, -1]) k.at(0, .42, s * .08, k => {
    const b = .026, y0 = -H / 2, y1 = H / 2;
    if (!lv) { k.box(-w, w, y0, y1, -.015, .015, fr, 'k'); k.face([[w, y0, -.015], [-w, y0, -.015], [-w, y1 - .05, -.015], [w, y1 - .05, -.015]], inner); k.face([[w, y1 - .05, -.015], [-w, y1 - .05, -.015], [-w, y1, -.015], [w, y1, -.015]], fr); }
    else {
      for (const e of [-1, 1]) k.prism([[-.013, y0], [.013, y0], [.013, y1], [-.013, y1]].map(([a, b]) => [a + e * (w - .013), b]), 'z', -.015, .015, fr);
      k.box(-w + b, w - b, y1 - b, y1, -.015, .015, fr, 'lr'); k.box(-w + b, w - b, y0 + .05, y0 + .05 + b, -.015, .015, fr, 'lr');
      k.box(-w + b, w - b, y0 + .05 + b, y1 - b, -.012, .004, shade(fr, .8), 'lrtbf');
      k.face([[w - b, y0 + .05 + b, -.012], [-w + b, y0 + .05 + b, -.012], [-w + b, y1 - b, -.012], [w - b, y1 - b, -.012]], inner);
      for (const e of [-1, 1]) k.cb(e * (w - .013), y0 - .008, 0, .032, .03, .036, rubber, 't');                    // 고무 발
      if (lv > 1) for (const e of [-1, 1]) for (const q of [-1, 1]) k.at(e * (w - .013), q > 0 ? y1 - .013 : y0 + .063, .0155, k => { k.plate(-.0135, .0135, -.0135, .0135, 0, [.1, .1, .105]); k.disc(0, 0, .001, .006, 6, steel); });
      if (lv > 1) for (const [x, y, u, v] of [[0, y1 - .036, .18, .01], [0, y0 + .087, .18, .01]]) k.cb(x, y, .016, u * 2, v, .006, shade(fr, 1.25), 'kb');     // 그림 누르는 스냅 틀
    }
    k.ex = s > 0 ? 1 : 2; k.plate(-.224, .224, -.349, .399, lv ? .008 : .0155, W); k.ex = 3;
  }, { ry: s < 0 ? PI : 0, rx: -.2 });
  if (!lv) return;
  for (const e of [-1, 1]) { k.at(e * .16, .834, 0, k => k.rod([-.045, 0, 0], [.045, 0, 0], .012, lv > 1 ? 8 : 5, [.12, .12, .125], { caps: true })); k.rod([e * .222, .3, .1], [e * .222, .3, -.1], .004, 3, steel); }  // 경첩, 벌림 줄
  if (lv > 1) { k.pipe([[-.06, .84, .006], [-.05, .885, 0], [.05, .885, 0], [.06, .84, .006]], .008, 6, [.12, .12, .125]); for (const e of [-1, 1]) k.cb(e * .222, .292, 0, .012, .016, .03, dark); }
}
/** 그림 좌표: 위치에서 바로 낸다(세 버전이 같은 그림) */
export function boardUv(g) {
  const p = g.attributes.position, x = g.attributes.part.array, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const s = x[i] === 2 ? -1 : 1, dy = p.getY(i) - .42, dz = p.getZ(i) * s - .08, v = dy * cos(.2) - dz * sin(.2);
    if (x[i] === 3) { uv[i * 2] = .5 / 128 * 4 / BOARD.k; uv[i * 2 + 1] = 4 / 256; } else { uv[i * 2] = min(.999, max(.001, (p.getX(i) * s + .224) / .448)) * .92 / BOARD.k + .07 / BOARD.k; uv[i * 2 + 1] = min(.998, max(.002, (v + .349) / .748)); }
  }
  return uv;
}
/** 그림 여덟 장(실제 상호 없음, 값은 흔한 가격대의 추정). 칸 = 192 × 320, 왼쪽 7%는 틀 색이 쓰는 흰 띠.
 *  실제 입간판처럼 판마다 짜임이 다르다: 분필 칠판, 크라프트 종이, 음식 사진 차림표, 요금표, 손글씨 값, 밤 술집, 물 빠진 시트지, 꽃 그림 */
export function paintBoards(c, texts, CW = 192, CH = 320) {
  c.fillStyle = '#fff'; c.fillRect(0, 0, CW * texts.length, CH);
  const r = rng(5), F = 'sans-serif', el = (x, y, a, b, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); };
  const say = (t, x, y, px, f, al = 'center', w = 160) => { c.fillStyle = f; c.font = `bold ${px}px ${F}`; c.textAlign = al; c.fillText(t, x, y, w); };
  const line = (P, f, w) => { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
  // 이름과 값 줄. dots면 점선으로 잇는다
  const list = (L, y, h, px, f, g, dots) => L.forEach(([a, b], i) => { say(a, 16, y + i * h, px, f, 'left', 96); say(b, 164, y + i * h, px, g, 'right', 60); if (dots) { c.setLineDash([2, 4]); line([[16, y + i * h + px * .72], [164, y + i * h + px * .72]], f, 1); c.setLineDash([]); } });
  // 그릇에 담긴 음식(위에서 비스듬히 본 사진 느낌)
  const dish = (x, y, R, bowl, soup, bits) => { el(x + 3, y + 5, R * 1.05, R * .8, 'rgba(0,0,0,.35)'); el(x, y, R, R * .8, bowl); el(x, y - 1, R * .84, R * .64, soup); for (let i = 0; i < 22; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * .66; el(x + cos(a) * R * q, y - 1 + sin(a) * R * q * .74, 2 + r() * R * .13, 1.5 + r() * R * .08, bits[i % bits.length]); } c.globalAlpha = .35; el(x - R * .3, y - R * .28, R * .22, R * .08, '#fff'); c.globalAlpha = 1; };
  const won = (a, ...L) => L.map((n, i) => [a[i], n]);
  const art = [
    // 분필 칠판: 지운 자국, 손글씨 차림, 분필 잔 그림
    ([a, b, , fg, acc]) => {
      c.globalAlpha = .06; for (let i = 0; i < 26; i++) { c.save(); c.translate(r() * 178, r() * 320); c.rotate(-.5 + r() * .4); el(0, 0, 40, 9, '#fff'); c.restore(); } c.globalAlpha = 1;
      line([[8, 8], [171, 8], [171, 312], [8, 312], [8, 8]], acc, 2); say(a, 89, 42, 30, fg);
      c.lineJoin = 'round'; line([[60, 92], [64, 128], [102, 128], [106, 92], [60, 92]], fg, 3); c.beginPath(); c.arc(108, 107, 11, -1.3, 1.5); c.stroke(); line([[50, 136], [116, 136]], fg, 3); for (const x of [72, 83, 94]) { c.beginPath(); c.moveTo(x, 86); c.quadraticCurveTo(x + 7, 78, x, 70); c.stroke(); }
      list(won(['아메리카노', '카페라떼', '바닐라라떼', '레몬차'], '2,500', '3,500', '4,000', '4,000'), 168, 27, 18, fg, acc); say(b, 89, 288, 24, acc);
    },
    // 크라프트 종이: 식빵과 소금빵
    ([a, b, , fg, acc]) => {
      c.globalAlpha = .12; for (let i = 0; i < 500; i++) { c.fillStyle = i & 1 ? '#6b4a26' : '#fff'; c.fillRect(r() * 178, r() * 320, 1 + r() * 5, 1); } c.globalAlpha = 1;
      say(b, 89, 28, 19, acc); say(a, 89, 58, 32, fg); line([[34, 80], [144, 80]], fg, 2);
      const loaf = (x, y, w, h) => { const g = c.createLinearGradient(0, y - h, 0, y + h); g.addColorStop(0, '#d99a4e'); g.addColorStop(.6, '#b56a2a'); g.addColorStop(1, '#7c4419'); el(x + 2, y + h * .8, w * 1.02, h * .4, 'rgba(60,30,10,.35)'); el(x, y, w, h, g); for (let i = -1; i < 2; i++) { c.strokeStyle = '#f0cf98'; c.lineWidth = 4; c.beginPath(); c.moveTo(x + i * w * .42 - 5, y - h * .55); c.quadraticCurveTo(x + i * w * .42 + 6, y - h * .1, x + i * w * .42 + 1, y + h * .35); c.stroke(); } };
      loaf(62, 124, 44, 24); loaf(124, 134, 38, 21); loaf(88, 156, 46, 23);
      list(won(['식빵', '소금빵', '단팥빵', '크림빵'], '4,500', '2,800', '2,000', '2,500'), 208, 25, 18, fg, acc, 1);
    },
    // 음식 사진 차림표
    ([a, b, , fg, acc]) => {
      c.fillStyle = acc; c.fillRect(0, 0, 180, 62); say(a, 89, 24, 32, '#fff'); say(b, 89, 49, 17, '#ffe9a8');
      [['된장찌개', '8,000', '#2b2523', '#a8742c', ['#e9dcb4', '#4d7a34', '#d8a24a', '#7a4a1c']], ['비빔밥', '9,000', '#3a3230', '#efe7d4', ['#c33a22', '#4f8a36', '#e2a02e', '#6a4526']], ['제육볶음', '9,000', '#e9e6df', '#b23c1c', ['#7a2411', '#d35f2a', '#4f8a36', '#8d2f14']]].forEach(([n, w, bowl, soup, bits], i) => { const y = 78 + i * 80; c.fillStyle = ['#5d4029', '#6a4a30', '#54391f'][i]; c.fillRect(10, y, 88, 70); dish(54, y + 36, 36, bowl, soup, bits); say(n, 138, y + 24, 17, fg, 'center', 70); say(w, 138, y + 48, 20, acc, 'center', 70); });
    },
    // 미용실 요금표
    ([a, b, , fg, acc]) => {
      c.fillStyle = acc; c.fillRect(0, 0, 180, 6); for (const [i, f] of ['#b8312f', '#f4f4f2', '#2c4f8f'].entries()) for (let y = -20; y < 330; y += 36) { c.fillStyle = f; c.beginPath(); c.moveTo(0, y + i * 12); c.lineTo(13, y + i * 12 - 9); c.lineTo(13, y + i * 12 + 3); c.lineTo(0, y + i * 12 + 12); c.fill(); }
      say(a, 98, 42, 36, fg); line([[36, 66], [160, 66]], acc, 2);
      [['남성 컷', '15,000'], ['여성 컷', '20,000'], ['뿌리 염색', '40,000'], ['열펌', '80,000~']].forEach(([n, w], i) => { say(n, 26, 100 + i * 38, 19, fg, 'left', 74); say(w, 168, 100 + i * 38, 19, acc, 'right', 64); line([[26, 118 + i * 38], [168, 118 + i * 38]], '#c3cad2', 1); });
      c.fillStyle = fg; c.fillRect(26, 262, 142, 36); say(b, 97, 281, 21, '#fff');
    },
    // 과일 가게 손글씨: 굵은 매직 글씨
    ([a, b, , fg, acc]) => {
      say(a, 89, 34, 32, acc); say(b, 89, 62, 17, fg);
      [['감귤 한 봉지', '5,000', '#e8861c'], ['사과 5개', '10,000', '#c22a24'], ['배 3개', '10,000', '#d3ad55']].forEach(([n, w, f], i) => { const y = 104 + i * 72; for (const [x, q] of [[26, 15], [50, 17], [38, 13]]) { el(x + 2, y + 5, q, q * .9, 'rgba(0,0,0,.18)'); el(x, y, q, q * .95, f); c.globalAlpha = .35; el(x - q * .35, y - q * .4, q * .3, q * .2, '#fff'); c.globalAlpha = 1; } say(n, 72, y - 14, 17, fg, 'left', 98); say(w, 170, y + 13, 30, '#c0281f', 'right', 98); });
    },
    // 맥줏집: 어두운 바탕에 잔 사진
    ([a, b, , fg, acc]) => {
      const h = c.createRadialGradient(89, 140, 10, 89, 140, 130); h.addColorStop(0, '#6a4520'); h.addColorStop(1, 'rgba(43,33,26,0)'); c.fillStyle = h; c.fillRect(0, 0, 180, 320);
      say(a, 89, 38, 38, fg); const g = c.createLinearGradient(56, 0, 116, 0); g.addColorStop(0, '#b86c10'); g.addColorStop(.35, '#f4b93c'); g.addColorStop(1, '#a85c0a'); c.lineWidth = 9; c.strokeStyle = 'rgba(230,220,200,.6)'; c.beginPath(); c.arc(118, 148, 21, -1.4, 1.4); c.stroke();
      c.fillStyle = g; c.fillRect(56, 96, 62, 100); c.globalAlpha = .3; c.fillStyle = '#fff'; for (const x of [66, 82, 98]) c.fillRect(x, 112, 4, 78); c.globalAlpha = 1; for (const [x, y, q] of [[62, 94, 13], [78, 88, 15], [96, 90, 15], [112, 96, 12], [87, 99, 16]]) el(x, y, q, q * .8, '#fbf3df');
      list(won(['생맥주 500', '치킨', '먹태'], '4,500', '18,000', '15,000'), 226, 25, 18, fg, acc); say(b, 89, 304, 17, acc);
    },
    // 세탁소: 볕에 물 빠진 시트지
    ([a, b, , fg, acc]) => {
      c.fillStyle = acc; c.fillRect(0, 0, 180, 78); say(a, 89, 32, 34, '#fff'); say(b, 89, 62, 19, '#dcebf8');
      c.fillStyle = '#fff'; c.strokeStyle = fg; c.lineWidth = 2; c.lineJoin = 'round'; c.beginPath(); [[74, 102], [48, 114], [38, 142], [54, 148], [60, 134], [60, 178], [118, 178], [118, 134], [124, 148], [140, 142], [130, 114], [104, 102], [89, 116]].forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); c.stroke(); line([[89, 116], [89, 178]], fg, 1); for (const y of [128, 144, 160]) el(93, y, 1.6, 1.6, fg);
      list(won(['와이셔츠', '바지 기장', '코트', '운동화'], '2,500', '5,000', '12,000', '6,000'), 206, 27, 18, fg, acc, 1);
    },
    // 꽃집: 수채 느낌 다발
    ([a, b, , fg, acc]) => {
      say(a, 89, 36, 34, fg); for (let i = 0; i < 9; i++) line([[89, 206], [44 + i * 11, 120 + abs(i - 4) * 6]], '#6d8a55', 2);
      for (let i = 0; i < 20; i++) { c.globalAlpha = .8; c.save(); c.translate(40 + r() * 98, 90 + r() * 62); c.rotate(r() * 6); el(0, 0, 12, 4, i & 1 ? '#7f9f68' : '#5f8052'); c.restore(); }
      for (let i = 0; i < 13; i++) { const x = 46 + (i % 5) * 21 + r() * 8, y = 88 + (i / 5 | 0) * 24 + r() * 8, f = ['#d98aa0', '#f0c3cd', '#e9a07f', '#f6ecdf', '#c06c84'][i % 5], q = 9 + r() * 5; c.globalAlpha = .75; for (let j = 0; j < 6; j++) el(x + cos(j * 1.05) * q * .55, y + sin(j * 1.05) * q * .55, q * .6, q * .6, f); c.globalAlpha = 1; el(x, y, q * .32, q * .32, '#a8553f'); }
      c.fillStyle = '#d9c3a2'; c.beginPath(); c.moveTo(52, 158); c.lineTo(126, 158); c.lineTo(102, 226); c.lineTo(76, 226); c.fill(); line([[74, 198], [104, 198]], acc, 5);
      list(won(['장미 한 송이', '꽃다발'], '4,000', '30,000~'), 250, 25, 18, fg, acc); say(b, 89, 302, 19, acc);
    },
  ];
  texts.forEach((t, i) => {
    const x0 = CW * i + CW * .07 - 2, w = CW * .93 + 2;
    c.save(); c.beginPath(); c.rect(x0, 0, w, CH); c.clip(); c.fillStyle = t[2]; c.fillRect(x0, 0, w, CH);
    c.translate(x0, 0); c.scale(w / 180, CH / 320); c.textBaseline = 'middle'; c.lineCap = 'round'; art[i % art.length](t);
    // 밑에 튄 흙물, 위쪽 볕 바램, 긁힌 자국
    const g = c.createLinearGradient(0, 0, 0, 320); g.addColorStop(0, 'rgba(255,250,235,.12)'); g.addColorStop(.5, 'rgba(120,110,95,.03)'); g.addColorStop(.86, 'rgba(95,82,66,.08)'); g.addColorStop(1, 'rgba(80,68,54,.4)'); c.fillStyle = g; c.fillRect(0, 0, 180, 320);
    for (let j = 0; j < 40; j++) { c.globalAlpha = .12 + r() * .2; el(r() * 180, 320 - r() * r() * 70, .6 + r() * 1.6, .6 + r() * 1.6, '#5b4c3c'); }
    c.globalAlpha = .18; for (let j = 0; j < 5; j++) { const x = r() * 180, y = r() * 320; line([[x, y], [x + 8 + r() * 22, y + r() * 14 - 7]], j & 1 ? '#fff' : '#6a6258', .7); }
    c.restore();
  });
}

// 가게 칸 차양 -------------------------------------------------------------
// drop: 1 m 나온 천이 앞으로 내려가는 높이(약 21도, 접이 차양의 시공 각도 5 ~ 25도 안), hem: 드림 길이(추정)
export const AWN = { L: 4.2, top: .375, drop: .395, hem: .22 };
/** 접이 차양: 벽 쪽 말림통, 가운데가 처진 천, 앞 봉과 물결 드림, 팔꿈치가 안으로 꺾인 접이 팔. 폭 L = 4.2 m로 그리고 칸 폭에 맞춰 늘인다. 원점은 어깨 받침 밑(천 앞쪽과 드림은 그 아래로 내려온다), 벽은 z 0.
 *  ex: 0 쇠붙이(흰 분체 도장 알루미늄, 천 색을 안 탄다), 1 밝은 폭, 2 줄무늬 폭, 3과 4는 드림의 같은 폭. 얼마나 펼쳤는지, 민무늬인지 줄무늬인지는 입힌 쪽 셰이더가 자리마다 고른다(shop-alley-dress.js awnings)
 *  천 색은 인스턴스 색에 곱한다: 볕을 받는 앞쪽은 바래고, 말림통 밑과 드림 끝단은 때가 탄다. 폭마다 바랜 정도가 조금 다르다(추정) */
export function stallAwning(k) {
  const lv = k.lv, L = AWN.L / 2, n = 12, D = 1.0, yt = AWN.top, yf = yt - AWN.drop, yh = yf - AWN.hem, body = [.86, .86, .86], st = [.56, .56, .56], X = i => -L + i * 2 * L / n;
  const r = rng(23), old = range(n, () => .92 + r() * .16), rows = [1, 2, 3][lv];
  // 천의 높이: 말림통과 앞 봉 사이에서 처지고, 솔기(칸 경계)는 팽팽하다
  const Y = (t, seam) => yt + (yf - yt) * t - (lv ? sin(t * PI) * (seam ? .034 : .047) : 0), Z = t => .06 + (D - .06) * t, fade = t => .8 + .3 * t;
  for (let i = 0; i < n; i++) {
    const a = X(i), b = X(i + 1), m = (a + b) / 2, h = (b - a) / 2, c = shade(i & 1 ? st : body, old[i]), U = lv > 1 ? [[a, 1], [m, 0], [b, 1]] : [[a, 1], [b, 1]];
    k.ex = 1 + (i & 1);
    for (let j = 0; j < rows; j++) for (let q = 1; q < U.length; q++) {
      const [t0, t1] = [j / rows, (j + 1) / rows], [[u, su], [v, sv]] = [U[q - 1], U[q]], c0 = shade(c, fade(t0)), c1 = shade(c, fade(t1));
      k.face([[u, Y(t1, su), Z(t1)], [v, Y(t1, sv), Z(t1)], [v, Y(t0, sv), Z(t0)], [u, Y(t0, su), Z(t0)]], c, null, [c1, c1, c0, c0]);
      // 밑면: 볕이 천을 비쳐 앞쪽이 밝다
      if (lv) k.face([[u, Y(t0, su) - .008, Z(t0)], [v, Y(t0, sv) - .008, Z(t0)], [v, Y(t1, sv) - .008, Z(t1)], [u, Y(t1, su) - .008, Z(t1)]], c, null, [shade(c, .42), shade(c, .42), shade(c, .42 + .3 * t1), shade(c, .42 + .3 * t1)]);
    }
    // 드림: 끝이 바람에 조금 들리고 폭마다 다르다
    k.ex = 3 + (i & 1);
    const f = D + .012, o = lv ? .012 + .022 * r() : 0, e = lv ? [[-1, .035], [-.7, .012], [-.25, 0], [.25, 0], [.7, .012], [1, .035]] : [[-1, .035], [0, 0], [1, .035]], hem = shade(c, .74), top = shade(c, 1.06);
    const P = [...e.map(([u, y]) => [m + u * h, yh + y, f + o * (1 - u * u)]), [b, yf + .004, f], [a, yf + .004, f]], V = [...e.map(() => hem), top, top];
    k.face(P, c, null, V);
    if (lv > 1) k.face(P.map(p => [p[0], p[1], p[2] - .006]).reverse(), c, null, V.map(q => shade(q, .6)).reverse());
    if (lv > 1) k.plate(b - .003, b + .003, yh + .04, yf, f + .002, shade(c, .6));   // 폭 이음 솔기
  }
  k.ex = 1;
  if (!lv) k.face([[-L, yt - .014, .06], [L, yt - .014, .06], [L, yf - .014, D], [-L, yf - .014, D]], [.42, .42, .42]);
  // 말림통(벽에 붙은 상자), 앞 봉과 마개
  k.ex = 0;
  k.box(-L, L, yt - .1, .4, 0, .075, [.42, .415, .4], lv ? '' : 'kb');
  if (!lv) return;
  k.box(-L, L, yf - .034, yf - .004, D - .034, D + .002, [.5, .5, .5]);
  for (const s of [-1, 1]) {
    k.box(s * L - .014, s * L + .014, yf - .044, yf + .004, D - .044, D + .008, [.1, .1, .1]);
    // 접이 팔: 어깨(벽 받침), 안쪽으로 꺾인 팔꿈치, 앞 봉 이음
    const A = [s * L * .9, .225, .07], E = [s * L * .52, .085, .5], F = [s * L * .8, yf - .035, D - .02], arm = [.62, .62, .62];
    k.rod(A, E, .02, 4, arm); k.rod(E, F, .016, 4, arm);
    k.box(A[0] - .055, A[0] + .055, .16, .29, 0, .06, [.2, .2, .2], 'k');
    k.cyl(E[0], E[1] - .03, E[2], .03, .06, lv > 1 ? 10 : 6, [.2, .2, .2], { caps: '01' });
    if (lv > 1) { k.cyl(A[0], .195, .075, .028, .06, 10, [.26, .26, .26], { caps: '01' }); k.rod([A[0], .195, .085], [E[0], E[1] - .02, E[2] - .03], .004, 3, [.1, .1, .1]); k.box(F[0] - .03, F[0] + .03, yf - .05, yf - .01, D - .05, D - .002, [.2, .2, .2]); k.box(s * L - .02, s * L + .02, yt - .115, .405, 0, .09, [.12, .12, .12], 'k'); }
  }
  // 손잡이로 감는 고리(벽 오른쪽)
  if (lv > 1) { k.pipe([[L - .12, .29, .06], [L - .12, .06, .1]], .007, 5, steel); k.ring(L - .12, .045, .1, .012, .02, 8, steel); }
}

// 유리 출입문, 셔터 ---------------------------------------------------------
/** 폭 .95, 높이 2.12. 가운데 유리는 비워 둔다(유리와 가게 안은 상가 벽 셰이더가 그린다).
 *  어두운 창틀의 가게에서는 인스턴스 색이 문도 어둡게 한다(shop-fronts.js DARK). 손잡이와 안내 종이는 그만큼 밝게 둔다 */
export function glassDoor(k) {
  const lv = k.lv, X = .475, H = 2.12, d = .051, e = lv ? .008 : 0;
  const stile = x => lv ? k.prism([[x - .02, -.001], [x + .02, -.001], [x + .02, -d + e], [x + .02 - e, -d], [x - .02 + e, -d], [x - .02, -d + e]], 'y', 0, H, alu, { caps: '1' }) : k.box(x - .02, x + .02, 0, H, .001, d, alu, 'bk');
  for (const s of [-1, 1]) stile(s * .455);
  k.box(-.435, .435, 2.06, H, .001, d, alu, 'lrk'); k.box(-.435, .435, 0, .052, .001, d, steel, 'lrkb');
  if (!lv) { k.box(-.357, -.33, .76, 1.42, .058, .085, steel, 'k'); return; }
  // 문짝 안쪽 테(문틀과 문 사이 어두운 틈), 문지방, 아래 걸레받이
  const bar = [.72, .73, .735], paper = [.98, .97, .92], seam = [.02, .021, .024], leafA = shade(alu, 1.25);
  for (const s of [-1, 1]) { k.plate(s * .434 - .004, s * .434 + .004, .052, 2.06, .046, seam); k.box(min(s * .43, s * .4), max(s * .43, s * .4), .056, 2.05, .008, .042, leafA, 'tbk'); }
  k.box(-.4, .4, 2.0, 2.05, .008, .042, leafA, 'lrtk'); k.box(-.4, .4, .056, .2, .008, .042, leafA, 'lrbk'); k.plate(-.4, .4, .19, .194, .043, seam);
  k.box(-.475, .475, 0, .012, .05, .09, shade(steel, .7), 'bk');
  // 긴 손잡이와 받침 둘, 잠금, 바닥 힌지, 위 도어 클로저
  const hx = -.3435, n = lv > 1 ? 10 : 6;
  k.rod([hx, .74, .085], [hx, 1.44, .085], .0135, n, bar, { caps: true });
  for (const y of [.82, 1.34]) { k.rod([hx, y, .01], [hx, y, .085], .009, lv > 1 ? 8 : 4, bar); k.disc(hx, y, .0155, .025, lv > 1 ? 12 : 8, steel); }
  k.cb(-.415, .98, .045, .022, .09, .01, steel, 'k');
  k.box(.36, .43, .012, .05, .05, .068, shade(steel, .8), 'bk');
  k.box(.1, .33, 2.005, 2.05, .042, .082, shade(alu, .7), 'k'); k.rod([.12, 2.03, .085], [-.08, 2.075, .06], .007, 4, steel);
  // 손잡이 옆 안내와 영업시간 표(일반 문구), 배달 받침대 스티커 둘. 종이는 유리 안쪽에 붙어 조금 기울고 바랬다
  k.plate(-.315, -.255, 1.46, 1.52, .012, [.055, .11, .2]); if (lv > 1) { k.ring(-.285, 1.49, .0125, .02, .023, 14, paper); k.text('당기세요', -.285, 1.485, .0135, .009, paper, { rn: 6 }); }
  k.at(.315, 1.37, .012, k => {
    k.plate(-.075, .075, -.105, .105, 0, paper); k.plate(-.075, .075, .066, .105, .0008, [.16, .13, .1]);
    if (lv > 1) k.text('영업시간', 0, .076, .0015, .02, paper, { rn: 6 });
    for (const i of range(4, i => i)) { const y = .04 - i * .03; k.plate(-.058, -.02, y - .005, y + .005, .001, [.22, .2, .18]); k.plate(.0, .058 - (i & 1) * .012, y - .005, y + .005, .001, i > 2 ? [.5, .1, .06] : [.22, .2, .18]); }
    if (lv > 1) for (const [x, y] of [[-.07, .1], [.07, .1], [-.07, -.1], [.07, -.1]]) k.plate(x - .012, x + .012, y - .007, y + .007, .0016, [.8, .76, .6]);
  }, { rz: -.025 });
  if (lv > 1) for (const [x, y, c] of [[.27, .42, [.12, .2, .16]], [.345, .425, [.42, .3, .1]]]) { k.plate(x - .03, x + .03, y - .03, y + .03, .012, c); k.plate(x - .02, x + .02, y - .004, y + .006, .0128, paper); k.plate(x - .02, x + .008, y - .017, y - .011, .0128, paper); }
  if (lv > 1) for (const s of [-1, 1]) for (const y of [.3, 1.8]) k.plate(s * .455 - .004, s * .455 + .004, y, y + .008, d + .0005, seam);
}
/** 셔터 함: 폭 1(칸 폭으로 늘림), 높이 .04 ~ .25 */
/** 틀 없는 강화유리문 .95 × 2.12 m: 위아래 스테인리스 물림쇠, 두꺼운 유리의 푸른 단면, 긴 세로 손잡이, 바닥 힌지 덮개. 자리와 크기는 glassDoor와 같다. 치수와 색은 추정 */
export function patchDoor(k) {
  const lv = k.lv, X = .475, H = 2.12, sus = [.56, .57, .575], hair = [.66, .67, .675], under = [.2, .205, .21], seam = [.02, .021, .024], edge = [.2, .4, .34], paper = [.98, .97, .92];
  // 얇은 문설주와 윗틀. 문짝은 그 안에서 1 cm 떨어져 있다
  for (const s of [-1, 1]) k.box(min(s * X, s * .45), max(s * X, s * .45), 0, H, .001, .05, alu, 'bk');
  k.box(-.45, .45, 2.085, H, .001, .05, alu, 'lrk');
  // 물림쇠: 아래 10 cm, 위 6 cm. 앞면 위쪽에 결이 밝은 띠, 밑에 그늘
  const rail = (y0, y1) => { k.box(-.436, .436, y0, y1, .012, .046, sus, 'lrk'); if (lv) { k.plate(-.436, .436, y1 - .014, y1 - .002, .0466, hair); k.plate(-.436, .436, y0, y0 + .012, .0466, under); } };
  rail(.05, .15); rail(2.015, 2.075);
  if (!lv) { k.box(-.357, -.33, .62, 1.62, .058, .085, sus, 'k'); return; }
  // 문짝 둘레의 틈과 유리 단면(옆에서 보면 두께가 드러난다)
  for (const s of [-1, 1]) {
    k.plate(s * .443 - .007, s * .443 + .007, .05, 2.085, .013, seam);
    k.box(s * .434 - .003, s * .434 + .003, .15, 2.015, .018, .03, edge, 'btk');
  }
  k.plate(-.45, .45, 2.075, 2.085, .013, seam); k.plate(-.45, .45, .036, .05, .013, seam);
  // 손잡이: 유리를 뚫어 물린 받침 둘과 지름 3.2 cm 봉
  const hx = -.3435, n = lv > 1 ? 12 : 8;
  k.rod([hx, .62, .092], [hx, 1.62, .092], .016, n, hair, { caps: true });
  for (const y of [.78, 1.46]) { k.rod([hx, y, .024], [hx, y, .092], .0095, lv > 1 ? 8 : 5, sus); k.disc(hx, y, .0255, .021, lv > 1 ? 14 : 8, sus); }
  // 아래 물림쇠의 열쇠 구멍, 힌지 쪽 나사와 바닥 덮개판
  k.disc(hx, .1, .0472, .014, lv > 1 ? 12 : 6, hair); k.plate(hx - .0018, hx + .0018, .094, .106, .0478, seam);
  for (const y of [.1, 2.045]) for (const x of [.3, .39]) k.disc(x, y, .0472, .006, 6, under);
  k.box(.3, .43, 0, .037, .05, .078, shade(sus, .5), 'bk');
  // 종이와 스티커: 문구 없이 모양만. 영업시간 표, 미세요 자리의 작은 네모, 비상벨 스티커 자국
  k.plate(-.303, -.247, 1.13, 1.186, .0255, [.055, .11, .2]); k.plate(-.297, -.253, 1.151, 1.165, .026, paper);
  k.at(.27, 1.42, .0255, k => {
    k.plate(-.095, .095, -.068, .068, 0, paper); k.plate(-.095, .095, .036, .068, .0008, [.08, .085, .09]); k.plate(-.05, .05, .048, .056, .0012, paper);
    for (const i of range(3, i => i)) { const y = .016 - i * .026; k.plate(-.076, -.034, y - .004, y + .004, .001, [.24, .23, .22]); k.plate(-.012, .076 - (i & 1) * .016, y - .004, y + .004, .001, i > 1 ? [.5, .1, .06] : [.24, .23, .22]); }
    if (lv > 1) for (const s of [-1, 1]) k.plate(s * .092 - .013, s * .092 + .013, .058, .073, .0016, [.72, .7, .6]);
  }, { rz: .02 });
}
export function shutterBox(k) {
  const c = [.36, .37, .365], lv = k.lv;
  k.prism(lv ? [[-.001, .04], [-.001, .25], [-.14, .25], [-.19, .235], [-.21, .19], [-.21, .06], [-.19, .04]].reverse() : [[-.21, .04], [-.21, .25], [0, .25], [0, .04]].reverse().slice().reverse(), 'x', -.5, .5, c);
  k.plate(-.5, .5, .046, .062, .212, alu); if (!lv) return;
  for (const s of [-1, 1]) { k.box(min(s * .5, s * .487), max(s * .5, s * .487), .03, .256, 0, .216, shade(c, .6), 'k'); }
  for (const x of lv > 1 ? [-.25, 0, .25] : [0]) k.plate(x - .0012, x + .0012, .065, .19, .2115, shade(c, .5));
  if (lv > 1) for (const x of range(8, i => -.44 + i * .1257)) k.disc(x, .205, .2125, .006, 5, shade(c, .45));
}
/** 셔터: 1 × 1(칸 폭, 높이로 늘림). 물결 살, 옆 레일, 밑 막대, 손잡이 */
export function shutter(k) {
  const lv = k.lv, c = [.36, .37, .365], n = 12, g = shade(c, .45);
  for (let i = 0; i < n; i++) {
    const y = i / n, h = 1 / n;
    if (lv > 1) { const P = [[y, .1], [y + h * .12, .1], [y + h * .3, .118], [y + h * .72, .118], [y + h * .9, .1], [y + h, .1]], C = [g, shade(c, .8), c, shade(c, 1.12), g]; for (let j = 0; j < 5; j++) k.face([[-.488, P[j][0], P[j][1]], [.488, P[j][0], P[j][1]], [.488, P[j + 1][0], P[j + 1][1]], [-.488, P[j + 1][0], P[j + 1][1]]], C[j]); }
    else { k.plate(-.488, .488, y + h * .16, y + h, .112, mix(c, W, .02)); k.plate(-.488, .488, y, y + h * .16, .112, g); }
  }
  for (const s of [-1, 1]) k.box(min(s * .5, s * .485), max(s * .5, s * .485), 0, 1, .09, .135, shade(alu, .9), 'bk');
  k.box(-.485, .485, 0, .03, .09, .128, alu, 'bk');
  if (lv) { k.box(-.06, .06, .045, .062, .118, .14, [.12, .12, .125], 'k'); k.box(-.012, .012, .008, .024, .128, .136, [.5, .4, .12], 'k'); }
}

// 과일 진열대 ---------------------------------------------------------------
// 익은 정도가 섞인 색(추정): 사과, 귤, 배, 감자, 양파, 토마토, 단감, 오이
const APPLE = [.27, .026, .022], TANGERINE = [.55, .19, .018], PEAR = [.36, .215, .065], POTATO = [.3, .2, .1], ONION = [.36, .17, .06], TOMATO = [.38, .035, .02], KAKI = [.56, .17, .02], CUKE = [.05, .12, .025];
const card = [.36, .255, .15], turf = [.024, .058, .03], basketRed = [.38, .032, .026];
/** 세 단 진열대 1.4 × .9: 아연 앵글 다리, 인조 잔디를 덮은 판, 골판지 상자와 소쿠리에 담은 과일과 채소, 매직으로 쓴 값 종이, 밑에는 빈 상자 */
export function displayStand(k) {
  const lv = k.lv, T = [[.35, .8], [.6, .5], [.85, .2]], R = rng(9);
  T.forEach(([h, z], i) => {
    // 앵글 다리와 가로대
    for (const s of [-1, 1]) for (const e of lv ? [-1, 1] : [1]) { const x = s * .672, w = z + e * .132; k.box(x - .014, x + .014, 0, h - .02, w - .014, w + .014, galv, 'tb'); }
    if (lv) for (const s of [-1, 1]) k.box(s * .672 - .008, s * .672 + .008, .1, .125, z - .12, z + .12, shade(galv, .85), 'kf');
    // 인조 잔디 판: 앞으로 늘어진 단이 고르지 않다
    k.box(-.7, .7, h - .022, h, z - .15, z + .15, turf, lv ? 'k' : 'kb');
    const m = [1, 7, 14][lv], drop = range(m + 1, () => h - .075 - R() * .035);
    for (let a = 0; a < m; a++) { const [u, v] = [-.7 + 1.4 * a / m, -.7 + 1.4 * (a + 1) / m], g = shade(turf, .8 + R() * .4), d = z + .153; k.face([[u, drop[a], d + (lv ? .012 * (a & 1) : 0)], [v, drop[a + 1], d + (lv ? .012 * (a + 1 & 1) : 0)], [v, h + .002, d], [u, h + .002, d]], g, null, [shade(g, .6), shade(g, .6), shade(g, 1.25), shade(g, 1.25)]); }
  });
  // 밑에 밀어 둔 빈 상자: 파란 플라스틱 상자와 접힌 골판지
  if (lv) {
    const blue = [.035, .09, .2];
    k.box(-.6, -.08, .004, .2, .62, .9, blue, 'kb'); for (let i = 0; i < 6; i++) k.plate(-.575 + i * .082, -.515 + i * .082, .05, .13, .901, shade(blue, .4)); k.plate(-.6, -.08, .18, .2, .902, shade(blue, 1.4));
    k.box(.03, .56, .004, .055, .64, .9, card, 'kb'); k.box(.05, .54, .055, .1, .65, .885, shade(card, .85), 'kb'); k.box(.02, .5, .1, .14, .63, .89, shade(card, 1.1), 'kb');
  }
  const ball = (x, y, z, r, c) => fruit(k, x, y, z, r, mix(shade(c, .82 + R() * .36), [.4, .3, .08], R() * .14), lv);
  // 뚜껑을 밖으로 접은 골판지 상자. fill(가로 칸, 세로 칸)이 과일을 놓는다
  const carton = (x, y, z, w, d, h, band, word, fill) => {
    const c = shade(card, .9 + R() * .2), In = shade(c, .5), q = .006;
    k.box(x - w, x + w, y, y + h, z - d, z + d, c, 'kbt');
    k.plate(x - w * .82, x + w * .82, y + h * .16, y + h * .8, z + d + .0015, band); if (lv > 1) k.text(word, x, y + h * .28, z + d + .003, h * .4, [.85, .83, .76], { t: h * .055, rn: 6 });
    k.face([[x - w, y + h * .5, z + d], [x + w, y + h * .5, z + d], [x + w, y + h * .5, z - d], [x - w, y + h * .5, z - d]], In);
    if (lv) {
      k.face([[x + w, y + h, z + d - q], [x - w, y + h, z + d - q], [x - w, y + h * .5, z + d - q], [x + w, y + h * .5, z + d - q]].reverse(), In);
      for (const s of [-1, 1]) { const u = x + s * (w - q), P = [[u, y + h * .5, z + d], [u, y + h * .5, z - d], [u, y + h, z - d], [u, y + h, z + d]]; k.face(s > 0 ? P.reverse() : P, In); }
      // 앞, 옆 뚜껑
      const f = shade(c, 1.14), g = .05, F = [[x - w + .01, y + h - g * .75, z + d + g * .7], [x + w - .01, y + h - g * .75, z + d + g * .7], [x + w, y + h, z + d], [x - w, y + h, z + d]]; k.face(F, f); k.face([...F].reverse(), shade(f, .5));
      for (const s of [-1, 1]) { const G = [[x + s * w, y + h, z + d], [x + s * w, y + h, z - d], [x + s * (w + .035), y + h + .03, z - d + .01], [x + s * (w + .035), y + h + .03, z + d - .01]]; k.face(G, f); k.face([...G].reverse(), shade(f, .7)); }
    }
    fill(x, y + h * .5, z);
  };
  const heap = (nx, nz, r, c, w, d, rise = .55) => (x, y, z) => {
    const m = lv ? nx : max(2, nx - 2), e = lv ? nz : 1, q = lv ? r : r * 1.5;
    for (let j = 0; j < e; j++) for (let i = 0; i < m; i++) ball(x + (i - (m - 1) / 2) * (2 * w - 2 * r) / (m - 1) + (R() - .5) * r * .3, y + q * rise + (lv ? (e - 1 - j) * .012 : 0) + R() * .006, z + (e > 1 ? ((j / (e - 1)) * 2 - 1) * (d - r) : 0), q, c);
    if (lv) for (let i = 0; i < m - 1; i++) if (R() < .72) ball(x + (i - (m - 2) / 2) * (2 * w - 2 * r) / (m - 1), y + r * (rise + 1.35), z - d * .2 + R() * .03, r, c);
  };
  // 한 소쿠리씩 담은 것: 네 알 위에 한 알
  const bowl = (x, y, z, c, r, col = basketRed) => {
    k.lathe(x, y, z, lv ? [[.066, 0], [.1, .05], [.108, .055]] : [[.068, 0], [.108, .055]], [6, 9, 14][lv], lv ? [col, shade(col, 1.5)] : col, { caps: '' });
    if (lv) k.lathe(x, y, z, [[.104, .055], [.066, .012]], [6, 9, 14][lv], shade(col, .5), { caps: '1' });
    if (!lv) return ball(x, y + .055, z, .08, c);
    for (let a = 0; a < 5; a++) { const t = a * 1.257 + x * 7; ball(x + cos(t) * (.092 - r), y + .046 + r * .3, z + sin(t) * (.092 - r), r, c); }
    ball(x, y + .046 + r * 1.35, z, r * .98, c); 
  };
  carton(-.4, .35, .8, .255, .13, .12, [.32, .035, .03], '사과', heap(6, lv > 1 ? 3 : 2, .041, APPLE, .245, .122));
  carton(.17, .35, .8, .235, .13, .1, [.5, .17, .02], '감귤', heap(7, 3, .031, TANGERINE, .225, .122));
  bowl(.565, .35, .8, KAKI, .038, [.05, .11, .24]);
  [[-.555, ONION, .038], [-.285, POTATO, .036], [-.01, TOMATO, .036], [.27, PEAR, .043]].forEach(([x, c, r]) => bowl(x, .6, .5 + (R() - .5) * .03, c, r));
  // 오이 묶음: 나란히 쌓은 초록 봉
  for (let j = 0; j < (lv ? 2 : 1); j++) for (let i = 0; i < [2, 4, 5][lv] - j; i++) { const x = .5 + (i - ([2, 4, 5][lv] - 1 - j) / 2) * [.07, .044, .036][lv], y = .62 + j * .032, c = shade(CUKE, .8 + R() * .6); k.lathe(x, y, .5, [[.008, -.115], [.019, -.09], [.021, .06], [.012, .115]], [4, 5, 7][lv], [shade(c, .8), c, shade(c, 1.5)], { axis: 'z', caps: '1' }); }
  carton(-.37, .85, .2, .29, .13, .13, [.46, .36, .16], '햇배', (x, y, z) => {
    // 배는 흰 망을 씌워 한 겹으로 담는다
    const m = [3, 5, 5][lv]; for (let j = 0; j < (lv ? 2 : 1); j++) for (let i = 0; i < m; i++) { const X = x + (i - (m - 1) / 2) * .112 * (lv ? 1 : 1.7), Z = z + (lv ? .062 - j * .124 : 0), r = lv ? .053 : .075; ball(X, y + .05, Z, r, PEAR); if (lv) k.lathe(X, y + .05, Z, [[r * 1.03, -.022], [r * 1.1, .002]], lv > 1 ? 9 : 6, [.5, .5, .47], { caps: '', phase: .5 }); }
  });
  // 잎채소 상자: 포기마다 겉잎이 벌어진다
  carton(.33, .85, .2, .27, .13, .11, [.04, .13, .05], '상추', (x, y, z) => {
    for (let i = 0; i < [2, 4, 6][lv]; i++) { const n = [2, 4, 6][lv], q = lv > 1 ? 3 : n, X = x + ((i % q) - (q - 1) / 2) * (.46 / q), Z = z + (lv > 1 ? (i < 3 ? .055 : -.055) : 0), g = i % 3 === 1 ? [.13, .05, .045] : [.1, .21, .035]; if (!lv) bush(k, X, y + .06, Z, .12, .06, .1, 4, 2, g, i + 3); else for (let a = 0; a < 7 + lv; a++) leaf(k, X, y + .01, Z, a * 2.4 + i, .1 - a * .005, .085, .07 + a * .007, shade(g, .65 + R() * .6 + a * .05)); }
  });
  // 값: 상자를 찢어 매직으로 쓴 종이
  for (const [x, y, z, w, p] of [[-.2, .455, .9, '사과', '5000'], [.36, .435, .9, '감귤', '3000'], [-.42, .66, .615, '양파', '2000'], [.13, .66, .615, '토마토', '4000'], [-.12, .965, .3, '햇배', '6000']]) {
    if (lv) k.rod([x, y - .05, z], [x, y + .02, z - .006], .003, 3, [.3, .22, .12]);
    k.at(x, y, z, k => {
      const P = [[-.066, .004, 0], [-.02, -.002, 0], [.067, .002, 0], [.064, .086, 0], [.01, .083, 0], [-.064, .088, 0]], c = shade([.6, .5, .34], .9 + R() * .2); k.face(P, c); if (lv) k.face(P.map(q => [q[0], q[1], -.003]).reverse(), shade(card, .7));
      if (lv > 1) { k.text(w, 0, .05, .0012, .026, [.04, .036, .034], { t: .0042, rn: 5 }); k.text(p, 0, .011, .0012, .03, [.42, .03, .022], { w: .02, gap: .005, t: .0048, rn: 6 }); }
      else if (lv) { k.plate(-.032, .032, .052, .074, .0012, [.24, .2, .14]); k.plate(-.048, .048, .013, .037, .0012, [.46, .16, .1]); }
    }, { rx: -.16, rz: (R() - .5) * .16 });
  }
}
/** 둥근 과일이나 채소: 밑은 그늘지고 위는 밝다 */
function fruit(k, x, y, z, r, c, lv) {
  if (!lv) { k.lathe(x, y - r * .3, z, [[r, 0], [0, r * 1.1]], 4, c, { smooth: false }); return; }
  // 공 법선을 바로 주어 면이 적어도 둥글게 보인다
  const n = lv > 1 ? 8 : 6, H = lv > 1 ? [-.62, 0, .66, .96] : [-.2, .6, .97], K = lv > 1 ? [.5, .85, 1.12, .8] : [.62, 1.02, .95], p = x * 9 + z * 5;
  const V = (h, i) => { const a = (i + p) / n * PI * 2, w = Math.sqrt(1 - h * h); return [cos(a) * w, h, -sin(a) * w]; }, at = e => [x + e[0] * r, y + e[1] * r, z + e[2] * r], T = K.map(q => shade(c, q));
  for (let j = 0; j + 1 < H.length; j++) for (let i = 0; i < n; i++) {
    const top = j + 2 === H.length, E = top ? [V(H[j], i), V(H[j], i + 1), [0, 1, 0]] : [V(H[j], i), V(H[j], i + 1), V(H[j + 1], i + 1), V(H[j + 1], i)];
    k.face(E.map((e, q) => top && q > 1 ? [x, y + r * H[j + 1], z] : at(e)), c, E, top ? [T[j], T[j], T[j + 1]] : [T[j], T[j], T[j + 1], T[j + 1]]);
  }
}

// 옷 가게, 꽃집, 잡화 가게 앞 ----------------------------------------------------
// 물 빠진 듯 차분한 옷 색(추정): 남색, 베이지, 회색, 흰색, 청, 카키, 검정, 와인, 연분홍, 겨자
const CLOTH = [[.03, .042, .085], [.42, .33, .22], [.2, .2, .205], [.62, .6, .56], [.075, .13, .22], [.11, .115, .06], [.028, .028, .032], [.16, .03, .038], [.5, .3, .29], [.42, .26, .07]];
/** 값 종이: 찢은 판지나 흰 종이에 매직으로 쓴 말과 값. 가까이서만 글자를 쓴다 */
function priceCard(k, x, y, z, word, price, { w = .15, h = .11, rx = -.16, rz = 0, c = [.62, .58, .48] } = {}) {
  k.at(x, y, z, k => {
    const P = [[-w / 2, .002, 0], [w / 2, -.002, 0], [w / 2 - .003, h, 0], [-w / 2 + .002, h - .003, 0]];
    k.face(P, c); if (!k.lv) return;
    k.face(P.map(q => [q[0], q[1], -.003]).reverse(), shade(c, .6));
    if (k.lv > 1) { k.text(word, 0, h * .57, .0012, h * .3, [.04, .036, .034], { t: h * .05, rn: 5 }); k.text(price, 0, h * .12, .0012, h * .36, [.42, .03, .022], { w: h * .24, gap: h * .06, t: h * .055, rn: 6 }); }
    else { k.plate(-w * .28, w * .28, h * .6, h * .84, .0012, shade(c, .42)); k.plate(-w * .36, w * .36, h * .14, h * .46, .0012, [.46, .16, .1]); }
  }, { rx, rz });
}
/** 바퀴 달린 옷걸이 봉 1.3 × .5 × 1.5: 옷걸이에 걸린 윗옷과 원피스가 봉을 따라 겹쳐 있고, 저마다 조금씩 돌아가 있다. seed가 옷을 바꾼다 */
export function clothesRail(k, { seed = 1 } = {}) {
  const lv = k.lv, r = rng(seed * 71), Z = .5, H = 1.46, tube = [.3, .305, .31], n = [7, 17, 19][lv], s0 = [4, 5, 8][lv];
  for (const s of [-1, 1]) {
    k.rod([s * .62, .07, Z], [s * .62, H, Z], .014, lv ? s0 : 3, tube);
    k.box(s * .62 - .013, s * .62 + .013, .065, .09, Z - .24, Z + .24, tube, lv ? '' : 'bk');
    if (lv) for (const e of [-1, 1]) k.lathe(s * .62 - .011, .03, Z + e * .215, [[.03, 0], [.03, .022]], lv > 1 ? 10 : 6, rubber, { axis: 'x', caps: '01' });
  }
  k.rod([-.655, H, Z], [.655, H, Z], .013, s0, shade(tube, 1.3), { caps: lv > 0 });
  if (lv) k.rod([-.62, .2, Z], [.62, .2, Z], .009, 4, tube);
  let last = -1;
  for (let i = 0; i < n; i++) {
    let q = r() * CLOTH.length | 0; if (q === last || r() < .25) q = (q + 3) % CLOTH.length; last = q;
    const c = shade(CLOTH[q], .85 + r() * .3), x = -.56 + 1.12 * (i + r() * .5 - .25) / (n - 1), long = r() < .28, len = long ? .92 + r() * .14 : .6 + r() * .14, half = .19 + r() * .03, t = lv ? .016 + r() * .007 : .05, flare = long ? 1.12 : .96 + r() * .1;
    k.at(x, H - .075, Z + (r() - .5) * .03, k => {
      // 어깨가 처진 몸판. z 단면을 봉을 따라 얇게 뽑는다: 앞에서는 옷 옆선이, 비스듬히는 어깨와 몸판이 보인다
      const S = [[-.055, 0], [-half, -.07], [-half * flare, -len], [half * flare, -len], [half, -.07], [.055, 0]];
      k.prism(S, 'x', -t, t, [c, shade(c, .82), shade(c, .4), shade(c, 1.05), shade(c, 1.2), c], { caps: '01', cc: c });
      if (!lv) return;
      // 소매: 어깨에서 옆으로 늘어진다
      const long2 = r() < .55, sl = long2 ? .5 : .2, d = shade(c, .9);
      for (const e of [-1, 1]) k.prism([[e * (half - .015), -.055], [e * (half + .045), -.1 - sl * .5], [e * (half + .035), -.1 - sl], [e * (half - .03), -.1 - sl], [e * (half - .05), -.12]][e > 0 ? 'reverse' : 'slice'](), 'x', -t * .75, t * .75, d);
      k.pipe([[0, 0, 0], [0, .06, 0], [0, .088, .012]], .0035, 3, steel);   // 옷걸이 고리
      if (lv > 1) { for (const e of [-1, 1]) k.rod([0, .004, 0], [0, -.05, e * .15], .005, 4, [.45, .3, .16]); if (r() < .6) k.cb(t + .004, -.17, .09, .002, .06, .035, [.7, .69, .64]); }   // 나무 어깨, 꼬리표
    }, { ry: (r() - .5) * (lv ? .42 : .2) });
  }
  // 봉 위에 끼운 값 종이
  priceCard(k, seed % 2 ? .3 : -.3, H + .012, Z + .02, '균일', seed % 2 ? '10000' : '15000', { w: .24, h: .17, rx: -.08, c: [.62, .6, .54] });
}
/** 꽃송이 뭉치: 둥근 겉에 붙은 송이 m개와 받치는 잎 */
function bouquet(k, x, y, z, R, col, seed, tall = .16) {
  const lv = k.lv, r = rng(seed), leafC = [.05, .125, .032], m = [0, 9, 13][lv];
  if (!lv) { k.lathe(x, y, z, [[R * .55, 0], [R * 1.05, tall * .7], [R * .7, tall + R * .4]], 5, [shade(leafC, .9), col], { caps: '1', smooth: false }); return; }
  for (let i = 0; i < 7 + lv; i++) { const a = i * 2.4 + seed; leaf(k, x + cos(a) * R * .3, y + tall * (.1 + .5 * r()), z + sin(a) * R * .3, a, R * (.85 + r() * .4), .055, .035 + r() * .03, shade(leafC, .7 + r() * .7), lv > 1); }
  for (let i = 0; i < m; i++) {
    const a = i * 2.4 + seed, q = Math.sqrt((i + .4) / m), X = x + cos(a) * R * q, Z = z + sin(a) * R * q, Y = y + tall + R * .42 * (1 - q * q) + (r() - .5) * .03, b = R * (lv > 1 ? .33 : .37) * (.85 + r() * .3), c = shade(mix(col, [.6, .55, .42], r() * .25), .8 + r() * .4);
    k.rod([x + cos(a) * R * q * .4, y, z + sin(a) * R * q * .4], [X, Y, Z], .0035, 3, shade(leafC, 1.1));
    // 송이: 벌어진 겉잎과 밝은 가운데
    k.lathe(X, Y - b * .35, Z, lv > 1 ? [[b * .35, 0], [b, b * .5], [b * .85, b * .85], [b * .35, b * .62]] : [[b * .4, 0], [b, b * .6], [b * .45, b * .8]], lv > 1 ? 6 : 5, lv > 1 ? [shade(c, .6), c, shade(c, 1.2)] : [shade(c, .75), shade(c, 1.12)], { caps: '1', smooth: lv > 1, phase: r() });
  }
}
/** 꽃집 앞 1.35 × .85: 뒤에는 나무 상자 위 양동이에 꽂은 꽃, 앞에는 비닐 화분에 심은 작은 꽃과 잎 화분. 꽃 종류는 추정 */
export function flowerBuckets(k) {
  const lv = k.lv, n = [6, 9, 11][lv], r = rng(31), wood = [.27, .18, .1], tin = [.33, .34, .345], black = [.03, .031, .034];
  // 뒤 단: 판자 상자 둘
  for (const s of [-1, 1]) {
    const x = s * .335;
    k.box(x - .315, x + .315, 0, .3, .1, .42, shade(wood, .55), 'bk');
    if (lv) for (let i = 0; i < 3; i++) { const c = shade(wood, .85 + r() * .35); k.box(x - .325, x + .325, .015 + i * .1, .1 + i * .1, .42, .432, c, 'k'); k.box(s > 0 ? x + .315 : x - .327, s > 0 ? x + .327 : x - .315, .015 + i * .1, .1 + i * .1, .1, .42, shade(c, .85), s > 0 ? 'l' : 'r'); }
    k.box(x - .325, x + .325, .295, .31, .09, .435, wood, 'bk');
  }
  const bucket = (x, y, z, R, h, c) => {
    k.lathe(x, y, z, lv ? [[R * .74, 0], [R * .97, h * .9], [R * 1.04, h * .9], [R * 1.04, h]] : [[R * .74, 0], [R, h]], n, lv ? [c, shade(c, .8), shade(c, 1.25)] : c, { caps: '' });
    k.lathe(x, y + h * .84, z, [[R * .95, 0]], n, [.02, .03, .018]);
    if (lv) k.lathe(x, y + h * .84, z, [[R * .95, 0], [R * 1.0, h * .16]].reverse(), n, shade(c, .5), { caps: '' });
    if (lv > 1 && y) k.pipe([[x - R * 1.03, y + h * .88, z], [x - R * .7, y + h * .62, z + R * .8], [x + R * .7, y + h * .62, z + R * .8], [x + R * 1.03, y + h * .88, z]], .0035, 4, steel);
  };
  // 장미, 국화, 소국, 유칼립투스
  [[-.5, [.42, .028, .045], tin], [-.17, [.58, .5, .36], black], [.17, [.5, .16, .2], tin], [.5, [.56, .33, .035], black]].forEach(([x, c, b], i) => { bucket(x, .31, .26 + (i & 1) * .02, .125, .25, b); bouquet(k, x, .52, .26 + (i & 1) * .02, .15, c, i + 3, .2 + (i % 3) * .035); });
  // 앞 단: 바닥 화분
  [[-.56, [.36, .07, .3]], [-.28, null], [0, [.55, .28, .02]], [.28, [.5, .47, .42]], [.56, null]].forEach(([x, c], i) => {
    const z = .66 + (r() - .5) * .05, R = .092 + r() * .012, h = .15 + r() * .02;
    bucket(x, 0, z, R, h, i & 1 ? [.22, .085, .045] : black);
    if (c) bouquet(k, x, h * .8, z, .1, c, i + 11, .075);
    else if (lv) { for (let a = 0; a < 11 + lv * 4; a++) leaf(k, x, h * .85, z, a * 2.4, .1 + r() * .09, .05, .13 + r() * .16, shade([.06, .16, .04], .6 + r() * .8)); }
    else bush(k, x, h + .1, z, .12, .14, .12, 4, 3, [.055, .14, .036], i);
  });
  if (lv) for (const [x, z, w, p] of [[-.33, .455, '장미', '3000'], [.34, .455, '국화', '5000']]) priceCard(k, x, .2, z, w, p, { rx: -.06, rz: (r() - .5) * .1 });
}
/** 가게 앞 할인 매대 1.3 × .6: 천을 씌운 접이 탁자, 소쿠리마다 다른 작은 물건(상자, 튜브, 둘둘 만 양말), 위로 세운 균일가 종이. 상표 없음 */
export function bargainTable(k, { seed = 1 } = {}) {
  const lv = k.lv, r = rng(seed * 37), y = .7, x0 = .65, z0 = .22, z1 = .84, cloth = seed % 2 ? [.4, .39, .365] : [.05, .07, .13], leg = [.24, .245, .25];
  for (const s of [-1, 1]) for (const z of [z0 + .05, z1 - .05]) k.box(s * .59 - .013, s * .59 + .013, 0, y - .02, z - .013, z + .013, leg, 'tb');
  k.box(-x0, x0, y - .025, y, z0, z1, cloth, lv ? '' : 'bk');
  // 앞과 옆으로 늘어진 천: 주름마다 밝기가 다르다
  const m = [3, 13, 26][lv], drop = y - .42;
  const hang = (P, N, len, cnt) => { for (let a = 0; a < cnt; a++) { const w = i => (i & 1 ? .02 : .004), [u, v] = [a / cnt * len, (a + 1) / cnt * len], g = shade(cloth, a & 1 ? .72 : 1.02), pt = (t, y, o) => [P[0] + N[2] * t + N[0] * o, y, P[1] - N[0] * t + N[2] * o]; k.face([pt(u, drop + .01 * (a % 3), w(a)), pt(v, drop + .01 * ((a + 1) % 3), w(a + 1)), pt(v, y, .002), pt(u, y, .002)], g, null, [shade(g, .75), shade(g, .75), g, g]); } };
  hang([-x0, z1], [0, 0, 1], x0 * 2, m);
  if (lv) { hang([x0, z1], [1, 0, 0], z1 - z0, m >> 1); hang([-x0, z0], [-1, 0, 0], z1 - z0, m >> 1); }
  const PACK = [[.48, .2, .22], [.6, .58, .54], [.12, .25, .3], [.5, .36, .12], [.2, .3, .12], [.3, .2, .34], [.56, .42, .36], [.07, .1, .2]];
  const TRAY = seed % 2 ? [[.55, .54, .5], [.42, .16, .17], [.09, .2, .28]] : [[.045, .1, .24], [.5, .49, .46], [.4, .3, .06]];
  const w = .195, d = .135, X = [-.43, 0, .43], Zs = [z0 + .15, z1 - .15];
  X.forEach((x, i) => Zs.forEach((z, j) => {
    const c = TRAY[(i + j) % 3], h = .075, b = y + (j ? 0 : .06), kind = (i + j * 2 + seed) % 3, main = PACK[(i * 3 + j * 5 + seed) % PACK.length];
    if (!j && lv) k.box(x - w + .02, x + w - .02, y, b, z - d + .02, z + d - .02, shade(card, .8), 'bk');
    // 소쿠리 네 벽과 테
    const top = b + h, wall = (P, g) => { k.face(P, g); if (lv) k.face([...P].reverse(), shade(g, .55)); };
    wall([[x - w + .015, b, z + d - .01], [x + w - .015, b, z + d - .01], [x + w, top, z + d], [x - w, top, z + d]], c);
    for (const s of [-1, 1]) { const P = [[x + s * (w - .015), b, z + d - .01], [x + s * (w - .015), b, z - d + .01], [x + s * w, top, z - d], [x + s * w, top, z + d]]; wall(s > 0 ? P : P.reverse(), shade(c, .85)); }
    if (lv) { wall([[x + w - .015, b, z - d + .01], [x - w + .015, b, z - d + .01], [x - w, top, z - d], [x + w, top, z - d]], shade(c, .8)); k.box(x - w - .006, x + w + .006, top - .012, top, z + d, z + d + .008, shade(c, 1.25), 'k'); }
    if (lv > 1) for (let q = 0; q < 9; q++) k.plate(x - w + .03 + q * .041, x - w + .042 + q * .041, b + .018, top - .02, z + d - .0015 + .002, shade(c, .5));
    // 담긴 물건
    const inside = b + h * .55;
    if (!lv) { k.box(x - w + .02, x + w - .02, inside, top + .03, z - d + .02, z + d - .02, main, 'bk'); return; }
    k.face([[x - w + .008, inside, z + d - .006], [x + w - .008, inside, z + d - .006], [x + w - .008, inside, z - d + .006], [x - w + .008, inside, z - d + .006]], shade(main, .4));
    if (kind === 0) {   // 세운 작은 상자 두 줄
      const a = lv > 1 ? 8 : 7; for (let v = 0; v < 2; v++) for (let q = 0; q < a; q++) { if (r() < .1) continue; const e = shade(q % 4 === 3 ? PACK[(i + j + 2) % 8] : main, .85 + r() * .3), hx = x - w + .03 + (q + .5) * (2 * w - .06) / a, hz = z + (v ? -.055 : .055), t = .085 + r() * .012 + (v ? .03 : 0); k.at(hx, inside, hz, k => { k.cb(0, 0, 0, .037, t, .06, e, 'bk'); k.plate(-.0145, .0145, t * .3, t * .62, .0308, shade(PACK[1], 1)); if (lv > 1) k.plate(-.0145, .0145, t * .74, t * .8, .0308, shade(e, .4)); }, { ry: (r() - .5) * .25, rx: -.1 }); }
    } else if (kind === 1) {   // 뚜껑으로 세운 튜브와 병
      const a = lv > 1 ? 8 : 6; for (let v = 0; v < 2; v++) for (let q = 0; q < a; q++) { if (r() < .1) continue; const e = shade(main, .8 + r() * .4), hx = x - w + .035 + (q + .5) * (2 * w - .07) / a, hz = z + (v ? -.06 : .05) + (r() - .5) * .02, t = .09 + (v ? .03 : 0); k.lathe(hx, inside, hz, [[.018, 0], [.018, t * .75], [.0095, t * .8], [.0095, t]], lv > 1 ? 8 : 5, [e, shade(e, .9), [.55, .54, .5]]); }
    } else for (let v = 0; v < 3; v++) for (let q = 0; q < 5; q++) {   // 띠지로 묶은 양말
      if (r() < .08) continue; const e = shade(PACK[(q * 3 + v + i + seed) % 8], .8 + r() * .35), hx = x - w + .045 + q * .075, hz = z + (v - 1) * .078; k.at(hx, inside + .02, hz, k => { k.lathe(0, 0, -.034, [[.022, 0], [.029, .012], [.029, .056], [.02, .068]], lv > 1 ? 8 : 6, [shade(e, .8), e, shade(e, .8)], { axis: 'z' }); if (lv > 1) k.lathe(0, 0, -.01, [[.0296, 0], [.0296, .02]], 8, [.62, .6, .55], { axis: 'z', caps: '' }); }, { ry: (r() - .5) * .5 });
    }
  }));
  // 뒤에 세운 균일가 종이와 앞 소쿠리 값
  if (lv) { k.rod([.22, y, z0 + .02], [.22, y + .46, z0 + .02], .005, 4, steel); }
  priceCard(k, .22, y + .3, z0 + .028, '균일', seed % 2 ? '1000' : '3000', { w: .27, h: .19, rx: -.05, c: [.6, .52, .16] });
  if (lv) X.forEach((x, i) => priceCard(k, x + .1, y + .012, z1 + .008, ['세일', '특가', '세일'][i], ['2000', '1000', '5000'][(i + seed) % 3], { w: .085, h: .062, rx: -.1, rz: (r() - .5) * .12 }));
}

/** 분식집 앞 조리대 1.36 × .72: 스테인리스 몸통, 떡볶이 철판, 튀김 쟁반, 꼬치 어묵이 꽂힌 어묵통, 종이컵과 국자. 차림, 치수는 추정, 상호 없음 */
export function snackCounter(k) {
  const lv = k.lv, r = rng(23), y = .8, x0 = .68, z0 = .12, z1 = .82, tin = [.4, .41, .415], sauce = [.4, .035, .012], cake = [.5, .3, .13], broth = [.2, .11, .04], wood = [.5, .35, .18];
  // 몸통, 걸레받이, 윗판. 앞은 문짝 둘과 색 바랜 차림표
  k.box(-x0 + .02, x0 - .02, .07, y - .03, z0, z1 - .03, shade(tin, .8), lv ? 'kt' : 'kbt');
  if (lv) for (const a of [-1, 1]) for (const z of [z0 + .06, z1 - .1]) k.box(a * .6 - .02, a * .6 + .02, 0, .07, z - .02, z + .02, dark, 'tb');
  k.box(-x0, x0, y - .03, y, z0, z1, tin, lv ? 'k' : 'kb');
  k.plate(-.6, .6, .3, .7, z1 - .027, [.33, .045, .026]); k.plate(-.6, .6, .3, .34, z1 - .0255, [.6, .4, .08]);
  if (lv) for (const [word, x] of [['떡볶이', -.36], ['튀김', .03], ['어묵', .38]]) k.text(word, x, .47, z1 - .025, .13, [.72, .67, .55], { w: .12, gap: .02, t: .016, rn: lv > 1 ? 10 : 6 });
  if (lv > 1) for (const x of [-.02, .02]) k.plate(x - .002, x + .002, .09, .29, z1 - .0275, shade(tin, .35));
  // 네모난 통: 벽 넷, 테, 담긴 것의 윗면
  const pan = (a, b, c, d, h, fill, c0) => {
    k.box(a, b, y, y + h, c, d, c0, 'kbt');
    if (lv) { const t = .012; k.box(a - .008, b + .008, y + h - .01, y + h, d - t, d + .008, shade(c0, 1.3), 'b'); k.box(a - .008, b + .008, y + h - .01, y + h, c - .008, c + t, shade(c0, 1.3), 'b'); k.box(a - .008, a + t, y + h - .01, y + h, c + t, d - t, shade(c0, 1.3), 'bkf'); k.box(b - t, b + .008, y + h - .01, y + h, c + t, d - t, shade(c0, 1.3), 'bkf'); }
    const u = y + h - (lv ? .022 : 0); k.face([[a, u, d], [b, u, d], [b, u, c], [a, u, c]], fill);
    return u;
  };
  // 떡볶이 철판: 붉은 국물에 떡, 세모난 어묵, 파
  const u = pan(-.65, -.1, .22, .72, .085, sauce, [.1, .1, .105]);
  for (let i = 0, m = [7, 34, 60][lv]; i < m; i++) {
    const x = -.6 + r() * .45, z = .28 + r() * .39, a = r() * 3.14, l = lv ? .042 : .07, q = lv ? .0105 : .02, c = shade([.7, .19, .07], .75 + r() * .5);
    if (lv && i % 5 === 4) k.at(x, u + .008 + r() * .01, z, k => { k.face([[-.035, 0, .03], [.035, .004, .03], [0, .012, -.035]], shade([.55, .26, .09], .8 + r() * .4)); }, { ry: a });
    else k.rod([x - cos(a) * l, u + .01 + r() * .014, z - sin(a) * l], [x + cos(a) * l, u + .01 + r() * .014, z + sin(a) * l], q, lv > 1 ? 6 : lv ? 4 : 3, c, { caps: lv > 1 });
    if (lv && i % 4 === 0) k.face([[-.012, .012], [.012, .012], [.012, -.012], [-.012, -.012]].map(([p, w]) => [x + p + .03, u + .02, z + w]), [.09, .2, .03]);
  }
  if (lv) { k.rod([-.2, u + .01, .5], [-.05, u + .17, .66], .007, 5, steel); k.cb(-.215, u + .006, .49, .09, .006, .07, steel, 'b'); }   // 뒤집개
  // 튀김 쟁반: 김말이, 오징어, 고구마
  k.box(-.06, .2, y, y + .05, .22, .74, shade(tin, 1.1), 'kb');
  for (let i = 0, m = [4, 16, 24][lv]; i < m; i++) { const j = lv ? i % 4 : i, row = lv ? i >> 2 : 0, x = lv ? -.02 + j * .06 : .07, z = lv ? .28 + (row % 4) * .125 : .3 + i * .12, t = lv ? .045 : .1, c = shade(row % 3 === 1 ? [.35, .17, .05] : [.52, .28, .07], .8 + r() * .45), h = y + .066 + (row > 3 ? .034 : 0); k.at(x + (r() - .5) * .015, h, z, k => k.lathe(0, 0, -t, [[.012, 0], [lv ? .022 : .05, t * .4], [lv ? .02 : .05, t * 1.5], [.01, t * 2]], lv ? 5 + lv - 1 : 4, c, { axis: 'z', caps: '1', smooth: lv > 1 }), { ry: (r() - .5) * .5 }); }
  // 어묵통: 높은 통, 칸막이, 국물, 접어 꿴 어묵과 비스듬히 선 꼬치
  const v = pan(.24, .65, .22, .72, .17, broth, tin);
  if (lv) k.box(.24, .65, v, v + .02, .465, .475, tin, 'kblr');
  for (let i = 0, m = [6, 18, 26][lv]; i < m; i++) {
    const row = i % 2, n = m >> 1, x = .275 + (i >> 1) * .34 / (n - 1) + (r() - .5) * .012, z = row ? .63 : .37, lean = .05 + r() * .05, side = (r() - .5) * .07, top = .13 + r() * .035;
    k.rod([x, v - .01, z], [x + side, v + top, z + lean], lv ? .0032 : .008, 3, wood);
    if (lv) for (let q = 0; q < lv; q++) k.at(x + side * .1, v - .004 + q * .018, z + q * .008, k => k.cb(0, 0, 0, .013, .022, .055 - q * .012, shade(cake, .8 + r() * .4), 'b'), { ry: (r() - .5) * .4 });
    else k.cb(x, v, z, .04, .025, .09, cake, 'bk');
  }
  if (!lv) return;
  // 국자, 겹쳐 놓은 종이컵, 간장통
  k.rod([.6, v - .01, .3], [.66, v + .2, .24], .006, 4, steel);
  k.lathe(.225, y + .05, .27, [[.028, 0], [.036, .13], [.038, .13], [.039, .15]], lv > 1 ? 12 : 7, [[.62, .6, .55], [.4, .38, .35], [.7, .68, .62]]);
  k.lathe(.225, y, .77, [[.026, 0], [.026, .09], [.012, .115], [.008, .15]], lv > 1 ? 10 : 6, [[.05, .025, .015], [.05, .025, .015], [.4, .04, .03]]);
  for (const [x, w, p] of [[-.4, '떡볶이', '4000'], [.45, '어묵', '1000']]) priceCard(k, x, y + (x < 0 ? .075 : .16), z1 - .09, w, p, { w: .13, h: .085, rx: -.1, rz: (r() - .5) * .08 });
}
/** 미용실, 이용원 문 옆 벽의 삼색등(싸인볼): 벽 받침, 크롬 뚜껑 둘, 빨강, 하양, 파랑 줄이 비스듬히 감긴 등. 높이 .7, 지름 .17(추정). 도는 모습은 생략 */
export function salonPole(k) {
  const lv = k.lv, z = .135, R = .076, y0 = .12, y1 = .56, S = [[.52, .02, .02], [.72, .72, .7], [.025, .06, .3], [.72, .72, .7]], per = [1, 2, 3][lv], n = 8 * per, m = [3, 7, 12][lv], turn = lv ? .72 : .6, chrome = [.46, .47, .48];
  const P = (i, j) => { const h = j / m, a = (i / n + turn * h) * PI * 2; return [cos(a) * R, y0 + (y1 - y0) * h, z - sin(a) * R]; }, N = (i, j) => { const a = (i / n + turn * j / m) * PI * 2; return [cos(a), 0, -sin(a)]; };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) k.face([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], S[(i / per | 0) % 4], [N(i, j), N(i + 1, j), N(i + 1, j + 1), N(i, j + 1)]);
  const q = [6, 12, 20][lv];
  k.lathe(0, 0, z, lv ? [[.03, 0], [.055, .035], [.085, .07], [.087, .12], [.078, .124]] : [[.04, .01], [.087, .07], [.087, .124]], q, lv ? [shade(chrome, .5), shade(chrome, .7), chrome, shade(chrome, 1.3)] : shade(chrome, .8), { caps: '01' });
  k.lathe(0, 0, z, lv ? [[.078, .556], [.087, .56], [.085, .61], [.055, .645], [.022, .655], [.026, .675], [.0, .7]] : [[.087, .556], [.085, .61], [.02, .69]], q, lv ? [chrome, chrome, shade(chrome, 1.2), shade(chrome, 1.4), chrome, shade(chrome, 1.3)] : chrome, { caps: '0' });
  k.box(-.03, .03, .05, .65, .031, .042, shade(chrome, .6), 'k');
  for (const y of [.075, .585]) k.box(-.018, .018, y, y + .028, .031, z - .06, shade(chrome, .7), 'kf');
}

// 편의점 파라솔 탁자 --------------------------------------------------------
/** 플라스틱 탁자, 의자 넷, 파라솔. ex 1, 2 = 접히는 천(1은 늘 인스턴스 색, 2는 색 파라솔에서 흰 폭) */
export function parasolSet(k) {
  const lv = k.lv, tab = [.56, .56, .53], leg = shade(tab, .8), ch = [.5, .505, .48], n8 = 8;
  // 탁자: 둥근 모서리 상판, 테, 다리 넷과 가로대
  const e = .06, o = (r, q) => [[-r + q, -r], [r - q, -r], [r, -r + q], [r, r - q], [r - q, r], [-r + q, r], [-r, r - q], [-r, -r + q]];
  if (lv) { k.prism(o(.4, e), 'y', .716, .74, tab, { caps: '01' }); k.prism(o(.375, e * .8), 'y', .675, .716, shade(tab, .8), { caps: '' }); if (lv > 1) k.prism(o(.36, e * .8), 'y', .74, .742, shade(tab, 1.12), { caps: '1' }); }
  else { k.box(-.4, .4, .69, .74, -.4, .4, tab); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const w = .024, top = [a * .34, b * .34], bot = [a * .375, b * .375], q = (c, s) => [[c[0] - s, c[1] + s], [c[0] + s, c[1] + s], [c[0] + s, c[1] - s], [c[0] - s, c[1] - s]], A = q(bot, w * .75), B = q(top, w);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; k.face([[A[i][0], 0, A[i][1]], [A[j][0], 0, A[j][1]], [B[j][0], .69, B[j][1]], [B[i][0], .69, B[i][1]]], leg); }
  }
  // 물 채운 받침, 기둥, 높이 조절 손잡이
  k.lathe(0, 0, 0, lv ? [[.21, 0], [.23, .02], [.23, .06], [.2, .085], [.05, .1], [.045, .2]] : [[.23, 0], [.22, .08], [.04, .1]], lv > 1 ? 16 : lv ? 10 : 6, lv ? [dark, shade(dark, 1.6), dark, shade(dark, 1.3), dark] : dark);
  k.rod([0, .1, 0], [0, 2.42, 0], .022, lv > 1 ? 8 : lv ? 6 : 4, [.52, .53, .53]);
  if (lv) { k.cyl(0, 1.3, 0, .032, .07, 6, dark); k.rod([.03, 1.335, 0], [.075, 1.335, 0], .012, 5, dark, { caps: true }); }
  // 의자 넷: 한 덩어리 플라스틱 의자(등받이 살, 팔걸이, 벌어진 다리)
  for (let i = 0; i < 4; i++) k.at(sin(i * PI / 2) * .62, 0, cos(i * PI / 2) * .62, k => chair(k, ch), { ry: i * PI / 2 });
  // 파라솔: 살 사이가 처진 여덟 폭 천, 바람 구멍 위 덧지붕, 이어진 드림, 살, 꼭지. ex 2 = 색 파라솔에서 흰 천이 되는 폭
  const R = 1.1, y0 = 2.05, y1 = 2.43, cap = lv ? .3 : 0, P = (i, r, y) => { const a = (i + .5) / n8 * PI * 2; return [cos(a) * r, y, -sin(a) * r]; }, d = .15;
  // 폭 안의 점: u 0 ~ 1 폭 방향, r 반지름. 가운데가 처지고 가장자리는 안으로 당겨진다
  const Y = r => y1 - (y1 - y0) * (r / R) ** 1.12, C = (i, u, r) => { const q = 4 * u * (1 - u) * r / R, a = P(i, r, 0), b = P(i + 1, r, 0); return [(a[0] + (b[0] - a[0]) * u) * (1 - .035 * q), Y(r) - .05 * q, (a[2] + (b[2] - a[2]) * u) * (1 - .035 * q)]; };
  const US = [[0, 1], [0, .5, 1], [0, .25, .5, .75, 1]][lv], RS = [[R, 0], [R, .62, cap - .03], [R, .82, .5, cap - .03]][lv];
  for (let i = 0; i < n8; i++) {
    k.ex = i & 1 ? 2 : 1;
    const c = i & 1 ? [.86, .86, .84] : W, low = p => [p[0], p[1] - .007, p[2]];
    for (let j = 0; j + 1 < RS.length; j++) for (let h = 0; h + 1 < US.length; h++) {
      const q = [C(i, US[h], RS[j]), C(i, US[h + 1], RS[j]), C(i, US[h + 1], RS[j + 1]), C(i, US[h], RS[j + 1])]; if (!RS[j + 1]) q.pop();
      k.face(q, shade(c, h * 2 + 1 < US.length ? 1 : .95));
    }
    // 아랫면은 성기게
    for (let j = 0, S = lv ? [R, .5, 0] : [R, 0]; j + 1 < S.length; j++) for (const [a, b] of lv ? [[0, .5], [.5, 1]] : [[0, 1]]) { const q = [C(i, b, S[j]), C(i, a, S[j]), C(i, a, S[j + 1]), C(i, b, S[j + 1])].map(low); if (!S[j + 1]) q.pop(); k.face(q, shade(c, .55)); }
    // 덧지붕
    if (lv) { const top = p => [p[0], p[1] + .035, p[2]]; k.face([top(P(i, cap, Y(cap))), top(P(i + 1, cap, Y(cap))), [0, y1 + .03, 0]], shade(c, 1.05)); }
    // 드림: 끊기지 않는 띠, 폭마다 조금 물결지고 밖으로 뜬다. 밑단 바이어스
    const hem = u => { const p = C(i, u, R), w = sin(u * PI * 4 + i * 1.7), o = 1 + .012 * w; return [p[0] * o, Y(R) - d * (.9 + .1 * abs(cos(u * PI * 2))), p[2] * o]; };
    for (let h = 0; h + 1 < US.length; h++) {
      const [u, v] = [US[h], US[h + 1]], a = C(i, u, R), b = C(i, v, R), e = hem(u), f = hem(v), tone = shade(c, lv && h & 1 ? .84 : .93);
      k.face([e, f, b, a], tone); k.face([f, e, a, b], shade(c, .5));
      if (lv > 1) { const o = p => [p[0] * 1.003, p[1], p[2] * 1.003], t = p => [p[0] * 1.003, p[1] + .016, p[2] * 1.003]; k.face([o(e), o(f), t(f), t(e)], shade(c, .6)); }
    }
  }
  k.ex = 1;
  if (lv > 1) for (let i = 0; i < n8; i++) k.rod(P(i, R * .98, Y(R) - .012), P(i, .04, y1 - .03), .006, 3, [.25, .25, .25]);
  if (lv) k.lathe(0, 2.45, 0, [[.03, 0], [.022, .03], [0, .055]], lv > 1 ? 8 : 6, [.5, .5, .5]);
  k.ex = 0;
  if (lv > 1) { k.cyl(0, 2.02, 0, .035, .05, 8, dark); for (let i = 0; i < n8; i++) k.rod([0, 2.05, 0], P(i, R * .5, Y(R * .5) - .02), .005, 3, [.4, .4, .4]); }
}
/** 밤 식당 앞 자리: 파라솔 없는 플라스틱 탁자와 의자 넷, 상 위의 병, 잔, 물통, 반찬(상표 없음, 차림은 추정).
 *  색 없는 회색 면(의자)만 인스턴스 색을 받는다(shop-fronts.js). 나머지는 조금씩 색이 있어야 제 색으로 남는다 */
export function eatSet(k) {
  const lv = k.lv, tab = [.68, .655, .58], leg = shade(tab, .72), steel = [.5, .53, .56], soju = [.05, .24, .11], beer = [.2, .085, .025], dish = [.74, .72, .66];
  const e = .05, o = r => [[-r + e, -r], [r - e, -r], [r, -r + e], [r, r - e], [r - e, r], [-r + e, r], [-r, r - e], [-r, -r + e]];
  if (lv) { k.prism(o(.36), 'y', .705, .728, tab, { caps: '01' }); k.prism(o(.335), 'y', .665, .705, shade(tab, .8), { caps: '' }); if (lv > 1) k.prism(o(.325), 'y', .728, .73, shade(tab, 1.08), { caps: '1' }); }
  else k.box(-.36, .36, .68, .728, -.36, .36, tab);
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const q = (x, z, r) => [[x - r, z + r], [x + r, z + r], [x + r, z - r], [x - r, z - r]], A = q(a * .335, b * .335, .017), B = q(a * .3, b * .3, .024);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; k.face([[A[i][0], 0, A[i][1]], [A[j][0], 0, A[j][1]], [B[j][0], .68, B[j][1]], [B[i][0], .68, B[i][1]]], leg); }
  }
  // 앉았다 일어난 자리: 의자마다 조금 다르게 빠지고 돌아가 있다
  for (const [i, r, t] of [[0, .62, .1], [1, .66, -.16], [2, .6, .05], [3, .68, .22]]) k.at(sin(i * PI / 2) * r, 0, cos(i * PI / 2) * r, k => chair(k, [.94, .94, .94]), { ry: i * PI / 2 + t });
  const y = lv > 1 ? .73 : .728, n = [4, 6, 10][lv];
  const bottle = (x, z, c, h, r) => k.lathe(x, y, z, lv ? [[r, 0], [r, h * .56], [r * .4, h * .78], [r * .38, h]] : [[r, 0], [r, h * .6], [r * .4, h]], n, lv > 1 ? [c, c, c, [.62, .64, .6]] : c, lv ? { caps: '1' } : {});
  bottle(.06, .03, soju, .215, .032); bottle(-.03, .09, soju, .215, .032); bottle(-.12, -.04, beer, .27, .036);
  if (!lv) return;
  k.lathe(.2, y, -.2, [[.05, 0], [.055, .1], [.042, .17], [.03, .185]], n, steel, { caps: '1' }); // 물통
  if (lv > 1) k.rod([.25, y + .05, -.2], [.25, y + .14, -.2], .007, 5, steel);
  for (const [x, z] of [[.02, .24], [-.24, .06], [.23, .06], [-.02, -.25]]) k.lathe(x, y, z, [[.02, 0], [.026, .055]], lv > 1 ? 8 : 5, [.55, .6, .62]);          // 잔
  for (const [x, z, r, c] of [[.12, .17, .062, [.42, .07, .025]], [-.17, .19, .055, [.2, .27, .07]], [-.16, -.2, .055, [.6, .47, .2]], [.04, -.12, .085, [.33, .13, .05]]]) { // 접시와 반찬
    k.lathe(x, y, z, [[r * .6, 0], [r, .018]], lv > 1 ? 12 : 6, dish, { caps: '' });
    k.cyl(x, y + .008, z, r * .84, .01, lv > 1 ? 10 : 6, c, { caps: '1' });
  }
}
function chair(k, c) {
  const lv = k.lv, w = .21, sh = .43, dk = shade(c, .72);
  if (!lv) {
    k.box(-w, w, .4, .44, -.2, .2, c); k.at(0, .44, .19, k => { k.box(-w, w, 0, .4, 0, .03, c, 'b'); }, { rx: .1 });
    for (const a of [-1, 1]) { k.at(a * (w - .01), 0, 0, k => { k.face(a > 0 ? [[0, 0, .2], [0, 0, .15], [0, .42, .14], [0, .42, .2]] : [[0, 0, .15], [0, 0, .2], [0, .42, .2], [0, .42, .14]], dk); k.face(a > 0 ? [[0, 0, -.15], [0, 0, -.2], [0, .42, -.2], [0, .42, -.14]] : [[0, 0, -.2], [0, 0, -.15], [0, .42, -.14], [0, .42, -.2]], dk); }); for (const z of [-.2, .2]) k.face((z > 0 ? [[-.022, 0, z], [.022, 0, z], [.022, .41, z], [-.022, .41, z]] : [[.022, 0, z], [-.022, 0, z], [-.022, .41, z], [.022, .41, z]]).map(p => [p[0] + a * (w - .024), p[1], p[2]]), dk); }
    return;
  }
  // 앉는 면: 앞이 말린 판과 옆 테
  k.prism([[-.2, .415], [-.2, .43], [.12, .425], [.19, .435], [.215, .425], [.215, .39], [.2, .39], [.19, .41]].map(([z, y]) => [z, y]).reverse(), 'x', -w, w, c, { caps: '01' });
  // 등받이: 옆 기둥 둘, 위 가로대, 세로 살 사이 빈틈
  k.at(0, .43, .185, k => {
    for (const s of [-1, 1]) k.box(min(s * w, s * (w - .04)), max(s * w, s * (w - .04)), 0, .4, 0, .024, c, 'b');
    k.box(-w + .04, w - .04, .31, .41, 0, .024, c, 'lr'); k.box(-w + .04, w - .04, 0, .05, 0, .024, c, 'lrb');
    for (const x of lv > 1 ? [-.112, -.056, 0, .056, .112] : [-.085, 0, .085]) k.box(x - (lv > 1 ? .017 : .025), x + (lv > 1 ? .017 : .025), .05, .31, .004, .02, shade(c, .94), 'tb');
    if (lv > 1) k.box(-.05, .05, .355, .378, -.001, .001, shade(c, .35), 'tblr');
  }, { rx: .12 });
  // 다리와 팔걸이
  for (const a of [-1, 1]) {
    for (const [z, zt] of [[-.2, -.175], [.225, .185]]) {
      const q = (x, y, zz, s) => [[x - s, y, zz + s], [x + s, y, zz + s], [x + s, y, zz - s], [x - s, y, zz - s]], A = q(a * (w - .005), 0, z * .92, .016), B = q(a * (w - .022), .415, zt, .022);
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; k.face([A[i], A[j], B[j], B[i]], dk); }
    }
    k.box(a * w - .02, a * w + .02, .625, .645, -.17, .21, c); k.box(a * w - .014, a * w + .014, .42, .625, -.165, -.135, c, 'tb');
  }
}

// 창 난간, 방범창, 화분대, 발코니, 실외기 층 창살 ------------------------------
// 창 폭 2 m, 층고 2.9 m로 그린 뒤 폭 1, 층고 1 단위로 나눈다(SIZE)
export const WINDOW = { w: 2, h: 2.9 };
const bar = (k, x, y0, y1, z, t, c) => k.box(x - t / 2, x + t / 2, y0, y1, z - t / 2, z + t / 2, c, k.lv > 1 ? 'tb' : 'tbk');
/** 창호 난간: 층고 비율 .275 ~ .452, 벽에서 7 cm */
export function windowRail(k) {
  const lv = k.lv, y0 = .8, y1 = 1.28, z = .07, X = 1.02, n = 11;
  k.box(-X - .02, X + .02, y1 - .02, y1 + .02, z - .02, z + .025, W, lv ? '' : 'kb'); k.box(-X, X, y0, y0 + .03, z - .015, z + .015, W, lv ? '' : 'k');
  if (lv) k.box(-X, X, y1 - .11, y1 - .09, z - .01, z + .01, W, 'lrk'); else k.plate(-X, X, y1 - .11, y1 - .09, z + .002, W);
  for (let i = 0; i < n; i++) { const x = -1 + i / 5; if (lv) bar(k, x, y0 + .03, y1 - .02, z, .02, shade(W, .92)); else k.plate(x - .012, x + .012, y0 + .03, y1 - .02, z, shade(W, .92)); }
  for (const s of [-1, 1]) for (const y of lv ? [y0 + .015, y1] : [y1]) { k.box(s * 1.03 - .015, s * 1.03 + .015, y - .015, y + .015, 0, z, W, lv ? 'k' : 'kfb'); if (lv > 1) k.box(s * 1.03 - .035, s * 1.03 + .035, y - .035, y + .035, 0, .008, shade(W, .7), 'k'); }
  if (lv > 1) for (let i = 0; i < n - 1; i++) { k.ring(-.9 + i / 5, y1 - .055, z + .002, .02, .03, 8, shade(W, .85)); }                       // 윗줄 고리 장식
}
/** 방범창: 지름 12 mm 살 17개(11 cm 간격), 납작한 가로 띠 3, 벽에 박은 발 6, 층고 비율 .24 ~ .775. 아래쪽 1/3이 앞으로 24 cm 배부른 꼴(화분 자리)이고, 인스턴스 z 크기를 .35로 줄이면 평평한 창살이 된다 */
export function windowBars(k) {
  const lv = k.lv, y0 = .765, ym = 1.2, yk = 1.36, y1 = 2.245, z = .085, zb = .235, n = lv ? 17 : 11, q = shade(W, .9), low = shade(W, .62);
  for (const [y, zz] of [[y0, zb], [ym, zb], [yk + .34, z], [y1 - .03, z]]) k.box(-.965, .965, y, y + .03, zz - .002, zz + .012, W, lv ? 'k' : 'klrtb');
  for (let i = 0; i < n; i++) {
    const x = (-1 + 2 * i / (n - 1)) * .935, t = lv ? .0065 : .009, c = i % 8 ? q : W;
    if (lv > 1) k.pipe([[x, y0, zb], [x, ym, zb], [x, yk, z], [x, y1, z]], .0065, 5, c);
    else for (const [u, a, v, b] of lv ? [[y0, zb, ym, zb], [ym, zb, yk, z], [yk, z, y1, z]] : [[y0, zb, y1, z]]) k.face([[x - t, u, a], [x + t, u, a], [x + t, v, b], [x - t, v, b]], c, 0, [u < 1 ? low : c, u < 1 ? low : c, c, c]);
  }
  if (!lv) return;
  for (const s of [-1, 1]) {
    for (const [y, zz] of [[y0, zb], [yk + .34, z], [y1 - .03, z]]) { k.box(s * .965 - .013, s * .965 + .013, y, y + .03, 0, zz, q, 'k'); if (lv > 1) k.box(s * .965 - .035, s * .965 + .035, y - .02, y + .05, 0, .008, shade(W, .55), 'k'); }
    for (const [u, a, v, b] of [[y0, zb, ym, zb], [ym, zb, yk, z], [yk, z, y1, z]]) k.face([[s * .965, u, a - .025 * s], [s * .965, u, a + .001 * s], [s * .965, v, b + .001 * s], [s * .965, v, b - .025 * s]].map(p => [p[0], p[1], s > 0 ? p[2] : p[2] - .025]).slice().reverse(), q);
  }
  for (const zz of lv > 1 ? [.05, .11, .17] : [.1]) k.box(-.955, .955, y0, y0 + .012, zz - .01, zz + .01, low, 'lrk'); // 화분 받치는 바닥 살
}
/** 화분대: 층고 비율 .22 ~ .35. 철 선반, 앞 난간 줄, 화분 셋(가운데는 사철) */
export function windowRack(k, { dry = false } = {}) {
  const lv = k.lv, y = .725, c = [.36, .37, .375], g = [.05, .16, .035], dead = [.2, .13, .055], R = rng(5);
  if (lv) { for (const z of lv > 1 ? [.03, .09, .15, .21, .27] : [.04, .12, .2, .28]) k.box(-1, 1, y, y + .014, z - .014, z + .014, c, 'lr'); for (const s of [-1, 0, 1]) k.box(s * .985 - .012, s * .985 + .012, y - .012, y, .01, .31, shade(c, .8), 't'); }
  else k.box(-1, 1, y, y + .014, .01, .31, c, 'k');
  k.box(-1, 1, y + .07, y + .085, .3, .315, c, lv ? 'lr' : 'klrb'); if (lv) k.box(-1, 1, y, y + .022, .3, .315, c, 'lr');
  for (const s of [-1, 1]) {
    if (lv) { k.box(s * .992 - .008, s * .992 + .008, y + .07, y + .085, 0, .3, c, 'kf'); for (const x of [s * .992, s * .33]) bar(k, x, y + .02, y + .07, .307, .013, c); k.rod([s * .9, y - .085, .004], [s * .9, y - .006, .26], .008, 4, shade(c, .8)); }
    else k.box(s * .9 - .012, s * .9 + .012, y - .085, y, 0, .26, shade(c, .8), 'ktf');
  }
  [-.6, 0, .6].forEach((x, i) => {
    const w = .2, h = .15, py = y + .014, d = dry && x;
    k.prism(lv ? [[-.085, 0], [.085, 0], [.1, h - .03], [.112, h - .03], [.112, h], [-.112, h], [-.112, h - .03], [-.1, h - .03]].map(([a, b]) => [-(.16 + a * .9), py + b]).reverse() : [[-.25, py], [-.07, py], [-.07, py + h], [-.25, py + h]], 'x', x - w, x + w, clay, { cc: shade(clay, .85) });
    k.face([[x - w + .012, py + h + .001, .245], [x + w - .012, py + h + .001, .245], [x + w - .012, py + h + .001, .075], [x - w + .012, py + h + .001, .075]], soil);
    if (d) { for (const j of range(lv ? 6 : 3, j => j)) { const a = R() * 6, X = x - .15 + j * (lv ? .06 : .14); k.rod([X, py + h, .16], [X + cos(a) * .03, py + h + .06 + R() * .035, .16 + sin(a) * .04], .005, 3, dead); if (lv) leaf(k, X, py + h, .16, a, .09, .03, .03, dead, lv > 1); } return; }
    if (!lv) { k.prism([[-.265, py + h - .01], [-.055, py + h - .01], [-.08, py + h + .08], [-.24, py + h + .08]].reverse().reverse(), 'x', x - w, x + w, i === 1 ? shade(g, .8) : g, { caps: '01' }); }
    else for (const j of range([0, 3, 4][lv], j => j)) bush(k, x - .135 + j * (.27 / ([0, 3, 4][lv] - 1)), py + h + .035, .16 + (j & 1 ? .015 : -.01), .085, .062, .095, lv > 1 ? 7 : 5, lv > 1 ? 4 : 3, i === 1 ? shade(g, .75) : g, 20 + i * 5 + j);
    if (lv && i !== 1) for (const j of range(lv > 1 ? 9 : 5, j => j)) { const X = x - .16 + (j + .5) * .32 / (lv > 1 ? 9 : 5), z = .19 + (j % 3) * .025; k.lathe(X, py + h + .06 + (j & 1) * .02, z, [[.022, 0], [0, .02]], lv > 1 ? 6 : 4, i ? [.62, .12, .22] : [.55, .025, .02], { smooth: false }); }          // 제라늄 꽃
  });
}
/**
 * 새시로 막은 베란다: 층고 비율 0 ~ 1(층마다 쌓으면 이어진다), 폭 = 인스턴스 폭 전부, 앞뒤 66 cm. 바닥판, 칠한 낮은 벽, 알루미늄 미닫이 창 네 짝과 윗창.
 * 색 표시(villa-windows.js 셰이더가 읽음): 1 = 새시(인스턴스 색), b + 2 유리, g + 2 유리 안 빨래와 상자, r + 2 유리 안 커튼, r g b 모두 + 2 칠한 벽
 */
export function veranda(k) {
  const lv = k.lv, D = .62, G = D - .055, y0 = .95, y1 = 2.52, yt = 2.1, add = (c, m) => c.map((v, i) => v + 2 * m[i]);
  const wall = v => add([.5 * v, .475 * v, .43 * v], [1, 1, 1]), glass = v => [v, v, 2 + v], inA = c => add(c, [0, 1, 0]), inB = c => add(c, [1, 0, 0]), fr = shade(W, .86), dk = shade(W, .55);
  // 아래에서 위로 어두워지는 빗물 때: 면마다 위아래 색
  const band = (u, v, z, a, b) => { k.face([[-1, u, z], [1, u, z], [1, v, z], [-1, v, z]], a, 0, [a, a, b, b]); for (const s of [-1, 1]) k.face(s > 0 ? [[1, u, z], [1, u, 0], [1, v, 0], [1, v, z]] : [[-1, u, 0], [-1, u, z], [-1, v, z], [-1, v, 0]], a, 0, [a, a, b, b]); };
  k.box(-1, 1, 0, .001, 0, D + .04, wall(.42), 'fklrt'); band(0, .15, D + .04, wall(.62), wall(.84)); k.box(-1, 1, .149, .15, 0, D + .04, wall(.6), 'fklrb');
  band(.15, y0, D, wall(.9), wall(1)); band(y1, 2.84, D, wall(.88), wall(.97)); band(2.84, 2.9, D + .04, wall(.8), wall(.9)); k.box(-1, 1, 2.84, 2.9, 0, D + .04, wall(.7), 'fklr');
  // 문턱과 틀
  k.box(-1, 1, y0, y0 + .035, 0, D + .03, W, 'kb'); k.box(-1, 1, y1 - .05, y1, 0, D + .004, W, 'kt'); 
  if (lv) k.box(-1, 1, yt, yt + .045, 0, D - .005, W, 'k'); else k.plate(-1, 1, yt, yt + .045, D - .005, W);
  for (const s of [-1, 1]) k.box(s * .985 - .015, s * .985 + .015, y0 + .035, y1 - .05, D - .05, D, W, 'ktb');
  for (let i = 0; i < 4; i++) { // 미닫이 네 짝: 가운데 두 짝이 안쪽 홈
    const a = -.97 + i * .485, b = a + .485, z = i % 3 ? D - .035 : D - .012, e = .026, u = y0 + .035;
    k.plate(a, b, u, yt, z - .018, glass([1, .9, .96, 1.05][i])); k.plate(a, b, yt + .045, y1 - .05, D - .045, glass([1.05, 1, 1.12, .98][i]));
    if (lv) { for (const x of [a, b - e]) k.box(x, x + e, u, yt, z - .018, z, fr, 'ktb'); k.box(a, b, u, u + .06, z - .018, z, fr, 'klrb'); k.box(a, b, yt - .04, yt, z - .018, z, fr, 'klrt'); }
    else for (const x of [a, b - e]) k.plate(x, x + e, u, yt, z, fr);
    if (lv && i) k.box(a - .009, a + .009, yt + .045, y1 - .05, D - .045, D - .012, fr, 'ktb');
    if (lv > 1) { const x = i % 2 ? a + e / 2 : b - e / 2; k.box(x - .008, x + .008, 1.42, 1.56, z, z + .008, dk, 'k'); k.plate(a + e, b - e, u + .058, u + .066, z - .01, dk); }
  }
  // 옆 유리
  for (const s of [-1, 1]) { const f = (u, v, a, b, x, c) => k.face(s > 0 ? [[x, u, b], [x, u, a], [x, v, a], [x, v, b]] : [[-x, u, a], [-x, u, b], [-x, v, b], [-x, v, a]], c); f(y0 + .035, y1 - .05, 0, D - .05, .984, glass(.9)); f(y0 + .035, y1 - .05, D - .05, D, .9995, W); if (lv) { f(y0 + .035, y1 - .05, 0, .04, .99, fr); f(y0 + .035, y1 - .05, .28, .31, .99, fr); } }
  if (!lv) return;
  // 유리 안: 빨래 건조대의 옷과 바닥의 상자, 반쯤 친 커튼. 유리 색과 섞은 어두운 색이라 비쳐 보이는 것처럼 읽힌다
  const at = i => (i % 3 ? D - .035 : D - .012) - .0165;
  const item = (i, x0, x1, u, v, c, top = 1) => k.face([[x0, u, at(i)], [x1, u, at(i)], [x1 - (1 - top) * .02, v, at(i)], [x0 + (1 - top) * .02, v, at(i)]], c);
  item(1, -.44, -.03, 1.83, 1.84, inA([.3, .31, .32]));
  [[-.42, -.34, 1.42, .34, .36, .4], [-.32, -.25, 1.5, .5, .5, .47], [-.235, -.13, 1.34, .1, .15, .27], [-.115, -.05, 1.47, .42, .2, .17]].forEach(([a, b, u, ...c]) => item(1, a, b, u, 1.83, inA(c), 0));
  item(0, -.9, -.7, 1.06, 1.3, inA([.3, .22, .13])); item(0, -.69, -.56, 1.06, 1.19, inA([.12, .2, .3])); item(0, -.86, -.72, 1.3, 1.46, inA([.34, .33, .3]));
  item(3, .66, .8, 1.06, 1.2, inA([.27, .1, .07])); item(3, .67, .79, 1.2, 1.42, inA([.06, .13, .05]), 0);
  for (const [i, a, b] of [[2, .03, .24], [3, .72, .94]]) { const m = lv > 1 ? 6 : 3; for (let j = 0; j < m; j++) { const w = (b - a) / m, v = j & 1 ? .8 : 1; item(i, a + j * w, a + j * w + w, y0 + .1, yt - .04, inB([.42 * v, .41 * v, .37 * v])); } }
  if (lv > 1) for (const [x, w, h] of [[-.72, .012, .42], [-.2, .02, .3], [.31, .014, .5], [.77, .018, .36]]) k.face([[x + w * .3, y0 - h, D + .001], [x + w * .7, y0 - h, D + .001], [x + w, y0, D + .001], [x, y0, D + .001]], W, 0, [wall(.97), wall(.97), wall(.72), wall(.72)]); // 문턱 밑 빗물 자국
}
/** 실외기 층이 함께 그리는 2층 창살: 폭 1 × 높이 1(칸의 .68, 층고의 .5). 창 구멍(칸의 .52 ~ .58)보다 조금만 넓게, 살 17개(11 cm 간격), 가로 띠 4, 벽에 박은 발. 멀리는 살 12개와 띠 3개만 */
export function unitBars(k) {
  const c = [.22, .23, .24], d = shade(c, .72), X = .41, z = .088, lv = k.lv, n = lv ? 17 : 12;
  for (let i = 0; i < n; i++) { const x = -X + i * 2 * X / (n - 1), t = !lv ? .0045 : i % (n - 1) ? .0032 : .006; k.plate(x - t, x + t, .02, .98, z, i & 1 ? c : shade(c, .9)); }
  for (const y of lv ? [.02, .34, .68, .965] : [.02, .5, .965]) k.plate(-X - .012, X + .012, y, y + .018, z + .004, c);
  if (lv > 1) for (const s of [-1, 1]) for (const y of [.02, .965]) k.box(s * (X + .012) - .006, s * (X + .012) + .006, y, y + .018, 0, z + .004, d, 'kfb');
}

// A small aluminium surround fitted over an ordinary wall. The deepest
// projecting sill on those walls is 8 cm (facade-relief). Keep the glass
// out in front of it, behind the swinging patch fittings and the shutter.
export function shopSurround(k) {
  const channel = hex(0x26353a), lip = hex(0x74838a), brush = hex(0x99a9ad);
  const low = hex(0x253b40), high = hex(0x54727b);
  k.face([[-.5, 0, .09], [.5, 0, .09], [.5, 2.13, .09], [-.5, 2.13, .09]], low, null, [low, shade(low, .6), high, shade(high, 1.35)]);
  for (const x of [-.57, .57]) {
    k.box(x - .09, x + .09, -.26, 2.12, -.015, .157, channel, 'btk');
    k.plate(x - .069, x + .069, 0, 2.12, .16, lip);
  }
  k.box(-.66, .66, 2.12, 2.31, -.015, .19, channel, 'k');
  k.box(-.48, .48, -.2, .015, -.015, .17, lip, 'bk');
  if (!k.lv) return;
  k.plate(-.655, .655, 2.15, 2.295, .193, lip);
  k.plate(-.655, .655, 2.28, 2.295, .194, brush);
  for (const x of [-.57, .57]) {
    k.plate(x - .069, x - .061, 0, 2.12, .163, brush);
    k.plate(x + .03, x + .035, 0, 2.12, .163, channel);
    k.plate(x - .07, x + .07, 0, .19, .164, brush);
  }
  // A softly lit ceiling and the reflection of the street across it.
  const sky = hex(0x79939d), edge = hex(0x35515a);
  k.face([[-.47, 1.43, .092], [.47, 1.55, .092], [.47, 1.98, .092], [-.47, 1.94, .092]], sky, null, [edge, edge, sky, shade(sky, 1.33)]);
  for (const y of [1.73, 1.84]) k.face([[-.46, y - .025, .094], [.15, y, .094], [.21, y + .025, .094], [-.46, y, .094]], hex(0xa8b9b7));
  k.plate(-.44, .44, .98, 1.035, .095, hex(0x849797));
  k.plate(-.44, .44, 1.046, 1.052, .095, hex(0xb0bec0));
  k.plate(-.48, .48, .18, .2, .094, edge);
  if (k.lv > 1) {
    for (const x of [-.57, .57]) for (const y of [.085, 2.22]) k.disc(x, y, y < 1 ? .166 : .196, .006, 6, channel);
    for (let j = 0; j < 2; j++) k.plate(-.47, .47, .003 + j * .008, .006 + j * .008, .172, brush);
  }
}
