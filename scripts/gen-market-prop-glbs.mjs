#!/usr/bin/env node
/**
 * gen-market-prop-glbs.mjs, 시장 소품 25종을 세 버전으로 만든다: public/models/X.glb(일반), X-hi.glb(디테일), X-far.glb(멀리).
 *   한 함수가 세 버전을 모두 만들고 원점, 크기, 색이 같다. 크기는 SIZE 표(예전 모델과 같은 값)로 검사한다.
 *   모양은 한국 재래시장에서 흔히 보는 물건의 일반형 예시이고 특정 제품, 상호, 상표가 아니다(illustrative).
 *   출처 표시(워터마크)와 등록부(data/asset-watermark-registry.json)도 이 소품 것만 고친다.
 * 사용: node scripts/gen-market-prop-glbs.mjs [이름 일부]   (파일을 더하거나 빼면 node scripts/prop-levels.mjs)
 */
import fs from 'node:fs';
import path from 'node:path';
import { Kit, glb, rng, mul, mix } from './lib/prop-kit/sculpt.mjs';
import { registerFiles } from './watermark-assets.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), PI = Math.PI, { sin, cos } = Math;
const lerp = (a, b, t) => a + (b - a) * t, span = (a, b, n) => Array.from({ length: n }, (_, i) => n > 1 ? lerp(a, b, i / (n - 1)) : (a + b) / 2);
// 푸른 기가 도는 회색은 게임 셰이더가 금속으로 그린다(rooftop-props-meta.json frag)
const STEEL = [.40, .44, .50], STEEL_D = [.24, .27, .32], STAINLESS = [.52, .57, .63], IRON = [.045, .047, .05], RUBBER = [.022, .022, .022], WHITE = [.72, .72, .68];
const WOOD = [.25, .125, .055], WOOD_D = [.17, .085, .036], PLY = [.37, .22, .10], CARD = [.42, .27, .14], FOAM = [.74, .74, .70];
const RED = [.52, .035, .03], BLUE = [.035, .11, .36], GREEN = [.05, .22, .09], CREAM = [.70, .62, .46], INK = [.03, .028, .025], TURF = [.045, .17, .045];
const LAMP = [.95, .80, .36], MENU = [.90, .80, .60]; // 밤에 켜지는 색(셰이더의 wG, uI)

// ── 여러 소품이 같이 쓰는 부품 ──
// 과일 더미가 담긴 둥근 바구니
function basket(k, x, y, z, r, c, fruit, fr, R, { n = 7, sq = 1 } = {}) {
  const s = k.lv(6, 6, 8), h = r * .5;
  k.at([x, y, z], [0, R() * 3, 0], () => {
    k.col(c); k.crease = 45;
    if (k.L) k.lathe([[r * .72, 0], [r, h], [r * 1.07, h], [r * 1.07, h + .012], [r * .97, h + .012], [r * .8, h * .5, mul(c, .5)], [0, h * .5, mul(c, .4)]], s);
    else k.lathe([[r * .74, 0], [r * 1.05, h + .01]], s);
    if (!k.L) { k.ball(0, h * .75, 0, r * .95, mul(fruit, .85), { sq: .62, n: 6, low: 0 }); return; }
    const top = k.L > 1 ? 3 : 1, side = k.L > 1 ? n : n - 2; // 아래 줄과 위 줄
    for (let i = 0; i < side; i++) { const a = i / side * 2 * PI + R() * .2; k.ball(cos(a) * (r - fr * .95), h * .8, sin(a) * (r - fr * .95), fr, mul(fruit, .85 + R() * .3), { sq, ph: R() * 6 }); }
    for (let i = 0; i < top; i++) { const a = i / top * 2 * PI, q = top > 1 ? fr * .95 : 0; k.ball(cos(a) * q, h * .8 + fr * (top > 1 ? 1.15 : .95), sin(a) * q, fr * (top > 1 ? 1 : 1.25), mul(fruit, .95 + R() * .25), { sq, ph: R() * 6 }); }
  });
}
// 배추: 겹잎 덩어리
function cabbage(k, x, y, z, r, ry, R) {
  const G = [.23, .40, .09], W = [.66, .68, .46], n = k.lv(5, 6, 8);
  k.at([x, y, z], [0, ry, 0], () => k.at([0, r * .8, 0], [0, 0, 1.35], () => {
    k.crease = 70;
    k.lathe([[r * .45, -r * 1.25, W], [r * .8, -r * .7, W], [r, r * .1, mix(W, G, .55)], [r * .85, r * .8, G], [r * .35, r * 1.2, mul(G, .9)], [0, r * 1.1, mul(G, .75)]].filter((_, i) => k.L || i !== 1), n);
    if (k.L > 1) for (let i = 0; i < 5; i++) { const a = (i - 2) * .7; k.at([cos(a) * r * .55, 0, sin(a) * r * .55], [0, -a, -.12], () => k.col(mul(G, .8 + R() * .5)).face([[r * .5, -r * .5, -r * .3], [r * .62, r * .5, -r * .55], [r * .7, r * 1.15, 0], [r * .62, r * .5, r * .55], [r * .5, -r * .5, r * .3]], [1, 0, 0], 1)); }
  }));
}
// 물결 살이 있는 농산물 플라스틱 상자. holes: 앞뒤 벽 구멍
function crate(k, w, h, d, c, { y = 0, lip = .014, taper = .014, slots = 3, bars = 1, fine = k.L > 1, paint = 0 } = {}) {
  const t = .007, dk = mul(c, .6), a = w / 2, b = d / 2, tp = taper, P = (x, yy, z) => { const s = (h - yy) / h * tp; return [x * (1 - s / a), y + yy, z * (1 - s / b)]; }, hi = h - .03;
  k.crease = 25;
  const W2 = a - lip, D2 = b - lip, pt = (sx, yy, sz) => P(sx * W2, yy, sz * D2);
  k.col(c);
  if (!k.L) {
    k.loft([k.rr(2 * (W2 - tp), 2 * (D2 - tp), .012, y, 0), k.rr(2 * W2, 2 * D2, .012, y + hi, 0), k.rr(w, d, .012, y + hi, 0), k.rr(w, d, .012, y + h, 0), k.rr(w - .05, d - .05, .012, y + h, 0), k.rr(w - .08, d - .08, .012, y + .02, 0)], { cols: [c, c, c, c, dk] });
    k.box(0, y + .015, 0, w - .06, .012, d - .06, { skip: 'yxXzZ' });
    if (paint) for (const s of [-1, 1]) for (let i = 0; i < slots; i++) { // 멀리에서는 구멍을 뚫지 않고 어둡게 칠한다
      const u = ((i + 1) / (slots + 1) * 2 - 1) * s, q = .1, o = ([x, yy, z]) => [x, yy, z + s * .003];
      k.col(mul(c, .45)); k.part++; k.quad(o(pt(u - q * s, hi * .22, s)), o(pt(u + q * s, hi * .22, s)), o(pt(u + q * s, hi * .62, s)), o(pt(u - q * s, hi * .62, s)));
    }
    return k;
  }
  // 네 벽: 긴 벽은 세로 틈, 짧은 벽은 손잡이 구멍
  const slot = [], N = slots * (fine ? 2 : 1);
  for (let i = 0; i < N; i++) { const u = (i + 1) / (N + 1), q = fine ? .028 : .05; slot.push([u - q, .22, u + q, fine ? .5 : .62]); if (fine) slot.push([u - q, .56, u + q, .74]); }
  const grip = [[.33, .66, .67, .86]], o = { inner: 1, reveal: fine ? 1 : 0 };
  k.wall([pt(-1, 0, 1), pt(1, 0, 1), pt(1, hi, 1), pt(-1, hi, 1)], t, slot, o).wall([pt(1, 0, -1), pt(-1, 0, -1), pt(-1, hi, -1), pt(1, hi, -1)], t, slot, o);
  k.wall([pt(1, 0, 1), pt(1, 0, -1), pt(1, hi, -1), pt(1, hi, 1)], t, grip, { ...o, reveal: 1 }).wall([pt(-1, 0, -1), pt(-1, 0, 1), pt(-1, hi, 1), pt(-1, hi, -1)], t, grip, { ...o, reveal: 1 });
  k.loft([k.rr(2 * W2, 2 * D2, .008, y + hi, 0), k.rr(w, d, .012, y + hi, 0), k.rr(w, d, .012, y + h, 0), k.rr(2 * W2 - .014, 2 * D2 - .014, .006, y + h, 0), k.rr(2 * W2 - .014, 2 * D2 - .014, .006, y + hi - .004, 0)]);
  k.col(dk); k.part++; k.quad([-W2 + tp, y + .012, D2 - tp], [W2 - tp, y + .012, D2 - tp], [W2 - tp, y + .012, -D2 + tp], [-W2 + tp, y + .012, -D2 + tp]);
  if (bars) for (const s of [-1, 1]) { // 벽 바깥 살: 세로 기둥과 가로 띠
    for (const x of fine ? [-.92, -.46, 0, .46, .92] : [-.9, .9]) k.at([x * (W2 - tp / 2), y + hi / 2, s * (D2 - tp / 2 + .003)], [s * tp / hi, 0, 0], () => k.box(0, 0, 0, .016, hi, .012, { skip: s > 0 ? 'zyY' : 'ZyY' }));
    if (fine) { for (const yy of [.12, .8]) k.box(0, y + hi * yy, s * (D2 - tp * (1 - yy) + .002), 2 * W2 - .06, .008, .01, { skip: s > 0 ? 'zxX' : 'ZxX' }); for (const z of [-.85, .85]) k.at([s * (W2 - tp / 2 + .003), y + hi / 2, z * (D2 - tp / 2)], [0, 0, -s * tp / hi], () => k.box(0, 0, 0, .012, hi, .016, { skip: s > 0 ? 'xyY' : 'XyY' })); }
  }
  if (fine) { k.col(dk); for (const x of span(-W2 * .75, W2 * .75, 6)) k.box(x, y + .015, 0, .012, .008, 2 * D2 - .05, { skip: 'yzZ' }); }
}

const P = {};
// ── 시장 노점: 아연 파이프 틀, 줄무늬 천막, 인조잔디를 깐 두 단 매대, 과일과 채소, 값 팻말, 알전구 ──
P['market-stall-awning'] = { cls: 'big', glow: ['wG', 'uI'], ground: 0, fn(k) {
  const R = rng(40), px = 1.33, zf = .60, zb = -.56, yb = 2.685, yf = 2.27, S = 10;
  const top = (z, s = 1) => lerp(yf, yb, (0.824 - z) / 1.568) - .035 * s * sin(PI * (0.824 - z) / 1.568);
  // 천막
  const zs = span(.812, -.744, k.lv(2, 3, 5)), hem = .17;
  k.crease = 35;
  for (let i = 0; i < S; i++) {
    const x0 = lerp(-1.519, 1.519, i / S), x1 = lerp(-1.519, 1.519, (i + 1) / S), c = i % 2 ? [.66, .60, .48] : [.50, .03, .03], under = mul(c, .55);
    const y = z => z < -.74 ? 2.713 : top(z, k.L ? 1 : 0) + .012, m = (x0 + x1) / 2, e = .012;
    k.col(c).loft(zs.map(z => [[x0, y(z), z], [x1, y(z), z]]), { closed: false, out: [0, 1, 0] });
    k.col(under).loft(zs.map(z => [[x1, y(z) - e, z], [x0, y(z) - e, z]]), { closed: false, out: [0, -1, 0] });
    const w = x1 - x0, yt = y(zs[0]), low = k.L > 1 ? [[0, .72], [.12, .9], [.3, 1], [.7, 1], [.88, .9], [1, .72]] : k.L ? [[0, .74], [.25, 1], [.75, 1], [1, .74]] : [[0, .9], [1, .9]];
    k.col(c).face([[x1, yt, .815], [x0, yt, .815], ...low.map(([u, v]) => [x0 + u * w, yt - hem * v, .824])], [0, 0, 1], 1);
  }
  for (const s of [-1, 1]) k.col([.42, .03, .03]).face([[s * 1.516, top(.80), .80], [s * 1.516, yb, -.74], [s * 1.516, yb - .10, -.74], [s * 1.516, top(.80) - .12, .80]], [s, 0, 0], 1);
  // 틀: 기둥, 서까래, 가로대, 밑판과 묻힌 받침돌
  const n = k.lv(3, 4, 6), r = .021, pipe = (a, b, q = r) => k.col(STEEL).rod(a, b, q, n, 0);
  for (const x of [-px, px]) {
    for (const z of [zf, zb]) {
      pipe([x, 0, z], [x, top(z) - .02, z]);
      k.col([.30, .295, .28]).box(x, -.15, z, .17, .40, .17, { b: k.L > 1 ? .012 : 0, skip: k.L > 1 ? '' : 'y' });
      if (k.L > 1) k.col(STEEL_D).box(x, .056, z, .11, .012, .11, { skip: 'y' });
    }
    pipe([x, top(.78) - .06, .78], [x, yb - .08, -.72]);
    if (k.L) pipe([x, 1.0, zf], [x, 1.0, zb], .014);
  }
  pipe([-1.49, top(zf) - .022, zf], [1.49, top(zf) - .022, zf]); pipe([-1.49, top(zb) - .022, zb], [1.49, top(zb) - .022, zb]);
  if (k.L) { pipe([0, top(.78) - .055, .78], [0, yb - .075, -.72], .016); pipe([-px, 1.92, zb], [px, 1.92, zb], .014); }
  if (k.L > 1) for (const x of [-px, px]) for (const [z, y] of [[zf, top(zf) - .03], [zb, top(zb) - .03], [zf, 1.0], [zb, 1.0], [zb, 1.92]]) k.col(STEEL_D).box(x, y, z, .056, .05, .056, { b: .008 }); // 파이프 이음쇠
  // 매대: 앞 낮은 단과 뒤 높은 단
  const y1 = .66, y2 = .86, cx = 1.24;
  k.col([.24, .235, .225]).box(0, -.16, .06, 2.5, .38, .74, { skip: 'y' }); // 묻힌 바닥돌
  k.col(PLY); const planks = k.lv(1, 4, 6);
  for (let i = 0; i < planks; i++) { const h = (y1 - .06) / planks; k.col(mul(WOOD, .82 + R() * .36)).box(0, .04 + h * (i + .5), .43, 2 * cx, h - (k.L ? .008 : 0), .025, { skip: k.L ? 'z' : 'zyY' }); }
  for (const s of [-1, 1]) k.col(WOOD_D).box(s * (cx - .012), .36, .06, .024, .68, .72, { skip: 'yY' }).box(s * (cx - .012), .78, -.115, .024, .16, .37, { skip: 'yY' });
  k.col(WOOD_D).box(0, .44, -.30, 2 * cx - .05, .05, .03).box(0, .22, -.02, 2 * cx - .05, .02, .6, { skip: 'xX' }); // 뒤 열린 선반
  if (k.L) for (const [x, c, w, h] of [[-.85, CARD, .42, .27], [-.3, mul(CARD, .85), .38, .22], [.35, FOAM, .5, .24], [.9, BLUE, .4, .22]]) k.col(c).box(x, .23 + h / 2, -.05, w, h, .34, { skip: 'yZ' });
  for (const [y, z, d] of [[y1, .275, .37], [y2, -.12, .38]]) { // 인조잔디와 알루미늄 테
    k.col(TURF).box(0, y, z, 2 * cx + .02, .035, d, { skip: 'y' });
    if (k.L) k.col(STEEL).box(0, y - .004, z + d / 2 + .006, 2 * cx + .04, .034, .012, { b: 0, skip: 'z' });
    k.col(mul(TURF, .7)).box(0, y - .1, z + d / 2 - .02, 2 * cx, .17, .012, { skip: 'zyYxX' });
    if (k.L > 1) for (let i = 0; i < 26; i++) { const x = lerp(-cx, cx, R()), q = lerp(z - d * .4, z + d * .4, R()); k.col(mul(TURF, 1.1 + R() * .9)).face([[x - .012, y + .018, q], [x + .012, y + .018, q], [x + .004, y + .04, q + .006]], [0, 0, 1], 1); }
  }
  // 물건: [단, x, 바구니 색, 알 색, 알 크기, 납작함, 값]
  const goods = [[0, -1.0, RED, [.72, .22, .035], .047, .85, '5,000'], [0, -.6, RED, [.45, .035, .03], .052, .95, '8,000'], [0, -.2, BLUE, [.62, .50, .10], .054, .9, '6,000'], [0, .2, RED, [.11, .26, .045], .056, .8, '3,000'], [0, .6, BLUE, [.50, .13, .03], .046, 1, '2,000'], [0, 1.0, RED, [.38, .19, .07], .05, .85, '3,000'],
    [1, -1.02, WHITE, [.30, .035, .09], .036, 1, '7,000'], [1, -.66, RED, [.60, .56, .46], .046, .85, '4,000'], [1, .62, BLUE, [.34, .23, .11], .052, .85, '3,000'], [1, 1.0, WHITE, [.52, .05, .035], .04, .95, '4,000']];
  for (const [t, x, bc, c, fr, sq, price] of goods) {
    const y = (t ? y2 : y1) + .018, z = t ? -.14 : .24;
    basket(k, x, y, z, .155, bc, c, fr, R, { sq });
    // 골판지 값 팻말
    k.at([x + .015, y + .015, z + .165], [-.22, 0, 0], () => {
      k.ao = 0; k.col([.68, .60, .38]).box(0, .045, 0, .15, .085, .004, { skip: k.L ? 'yxX' : 'yYxXz' });
      k.col(INK); if (k.L > 1) k.text(price, [0, .078, .002], [1, 0, 0], [0, 1, 0], .056, { align: .5, w: .16, lift: .003, sx: .82 }); else if (k.L) k.face([[-.055, .028, .005], [.055, .028, .005], [.055, .062, .005], [-.055, .062, .005]].map(([a, b, d]) => [a, b, d]), [0, 0, 1]);
      k.ao = undefined;
    });
  }
  // 높은 단 가운데: 배추 더미
  for (const [x, y, z, a] of [[-.27, 0, -.12, .2], [-.02, 0, -.10, -.1], [.23, 0, -.13, .15], [-.13, .15, -.12, 0], [.12, .15, -.12, .1]]) if (k.L || y || x === -.02) cabbage(k, x, y2 + .018 + y, z, k.L ? .1 : .13, a + (y ? PI : 0), R);
  // 차림판(밤에 켜진다)과 알전구
  k.col(IRON).box(0, 2.06, zb + .035, 1.30, .27, .035, { skip: k.L > 1 ? '' : 'z' });
  k.ao = 0; k.col(MENU).face([[-.62, 1.95, zb + .055], [.62, 1.95, zb + .055], [.62, 2.17, zb + .055], [-.62, 2.17, zb + .055]], [0, 0, 1]);
  if (k.L) k.col([.30, .03, .025]).text('과일 채소', [0, 2.145, zb + .055], [1, 0, 0], [0, 1, 0], .165, { align: .5, w: .15, lift: .005 });
  else k.col(mix(MENU, [.30, .03, .025], .55)).face([[-.38, 1.99, zb + .062], [.38, 1.99, zb + .062], [.38, 2.13, zb + .062], [-.38, 2.13, zb + .062]], [0, 0, 1]);
  for (const x of k.L ? [-.85, 0, .85] : [-.85, .85]) {
    k.col(LAMP).at([x, 2.255, .2], null, () => k.lathe(k.L > 1 ? [[0, -.05], [.036, -.03], [.045, 0], [.034, .032], [.018, .05]] : [[0, -.05], [.045, 0], [.018, .05]], k.lv(4, 6, 10)));
    if (k.L) k.col(IRON).box(x, 2.32, .2, .034, .05, .034).box(x, 2.37, .2, .007, .06, .007, { skip: 'yY' });
  }
  k.ao = undefined;
  // 바닥에 내놓은 대파 상자와 스티로폼 상자
  k.at([-1.02, .04, .6], [0, .06, 0], () => { crate(k, .46, .24, .32, BLUE, { bars: k.L > 1, slots: 3, fine: false }); if (k.L) for (const [x, z, a] of [[-.1, .02, .3], [.1, -.02, -.2]]) cabbage(k, x, .12, z, .095, a + PI / 2, R); else cabbage(k, 0, .1, 0, .13, 1.5, R); });
  if (k.L) k.at([.98, .04, .6], [0, -.05, 0], () => { k.crease = 25; k.col(FOAM).loft([k.rr(.42, .27, .02, 0), k.rr(.46, .31, .02, .2), k.rr(.42, .27, .015, .2), k.rr(.40, .25, .015, .12)]); k.col([.10, .24, .05]).face(k.rr(.40, .25, .015, .15, 0), [0, 1, 0]); for (let i = 0; i < k.lv(0, 7, 16); i++) k.at([lerp(-.16, .16, R()), .15, lerp(-.08, .08, R())], [R() - .5, R() * 6, R() - .5], () => k.col(mul([.12, .30, .05], .7 + R() * .7)).face([[-.03, 0, 0], [.03, 0, 0], [.05, .09, .01], [0, .14, .02], [-.05, .09, .01]], [0, 0, 1], 1)); });
  // 기둥에 건 검은 비닐봉지 묶음
  if (k.L) k.col([.05, .05, .055]).at([px, 1.16, zf + .045], null, () => { k.face([[-.055, 0, 0], [.055, 0, 0], [.065, .03, .012], [.06, .2, .006], [-.06, .2, .006], [-.065, .03, .012]], [0, 0, 1], 1); for (const q of [-1, 1]) k.face([[q * .058, .2, .006], [q * .022, .2, .006], [q * .026, .29, 0], [q * .042, .29, 0]], [0, 0, 1], 1); });
} };

// ── 시장 입간판: 철제 A 자 틀에 차림표, 옆에 포개 놓은 상자 ──
P['market-standing-sign'] = { cls: 'mid', glow: ['uI'], fn(k) {
  const cx = -.33, w = .60, H = 1.385, tilt = .155, R = rng(42);
  for (const s of [1, -1]) k.at([cx, H, 0], [-s * tilt * (s > 0 ? 1 : 1), 0, 0], () => {
    const f = (x, y, z) => [x, y, z * s]; // 뒤판은 앞판을 돌려 놓은 것
    const go = () => {
      const q = k.lv(3, 4, 6);
      k.col([.05, .055, .065]);
      for (const x of [-w / 2, w / 2]) k.rod([x, .0, 0], [x, -1.72, 0], .016, q, 0);
      k.rod([-w / 2, -.005, 0], [w / 2, -.005, 0], .016, q, 0); if (k.L) k.rod([-w / 2, -1.16, 0], [w / 2, -1.16, 0], .013, q, 0);
      k.col([.13, .14, .16]).box(0, -.56, 0, w - .03, 1.06, .022, { skip: k.L > 1 ? '' : 'z' }).col([.075, .08, .09]);
      k.ao = 0;
      const y0 = -1.06, y1 = -.30, z = .0125, X = w / 2 - .035;
      k.col([.46, .035, .03]).face([[-X, -.05, z], [X, -.05, z], [X, -.27, z], [-X, -.27, z]], [0, 0, 1]);
      k.col(MENU).face([[-X, y1, z], [X, y1, z], [X, y0, z], [-X, y0, z]], [0, 0, 1]);
      if (k.L) k.col([.74, .72, .62]).text('시장국수', [0, -.085, z], [1, 0, 0], [0, 1, 0], .118, { align: .5, w: .16, lift: .004 });
      else k.col([.62, .42, .36]).face([[-X + .05, -.10, z + .006], [X - .05, -.10, z + .006], [X - .05, -.22, z + .006], [-X + .05, -.22, z + .006]], [0, 0, 1]);
      const rows = [['잔치국수', '5,000'], ['비빔국수', '6,000'], ['김밥', '3,000'], ['수제비', '6,000']];
      rows.forEach(([a, b], i) => {
        const y = -.365 - i * .175; k.col([.10, .06, .045]);
        if (k.L > 1) { k.text(a, [-X + .02, y, z], [1, 0, 0], [0, 1, 0], .074, { w: .14 }); k.col([.42, .035, .03]).text(b, [X - .188, y + .001, z], [1, 0, 0], [0, 1, 0], .070, { w: .14, sx: .82 }); k.col([.45, .40, .30]).face([[-X + .02, y - .118, z + .003], [X - .02, y - .118, z + .003], [X - .02, y - .122, z + .003], [-X + .02, y - .122, z + .003]], [0, 0, 1]); }
        else if (k.L) { const l = a.length * .077, bar = (x0, x1, h) => k.face([[x0, y - h, z + .005], [x1, y - h, z + .005], [x1, y - .085 + h, z + .005], [x0, y - .085 + h, z + .005]], [0, 0, 1]); k.col([.30, .24, .18]); bar(-X + .03, -X + .03 + l, .014); k.col([.50, .20, .15]); bar(X - .18, X - .02, .014); }
        else k.col([.52, .44, .33]).face([[-X + .04, y - .02, z + .006], [X - .04, y - .02, z + .006], [X - .04, y - .065, z + .006], [-X + .04, y - .065, z + .006]], [0, 0, 1]);
      });
      k.ao = undefined;
    };
    s > 0 ? go() : k.at([0, 0, 0], [0, PI, 0], go);
  });
  if (k.L) for (const x of [-.2, .2]) k.col(STEEL_D).box(cx + x, H - .004, 0, .07, .03, .05, { b: k.L > 1 ? .006 : 0 });
  if (k.L) for (const s of [-1, 1]) k.col(STEEL_D).rod([cx + s * .3, .52, -.155], [cx + s * .3, .52, .155], .005, k.lv(3, 3, 5), 0);
  // 상자 두 단과 배추, 양파
  k.col([.30, .295, .28]).box(.44, -.155, -.005, .50, .39, .40, { skip: 'y' });
  k.at([.448, .04, -.005], [0, .03, 0], () => crate(k, .54, .30, .40, BLUE, { slots: 2, bars: k.L > 1, fine: false }));
  k.at([.442, .34, -.01], [0, -.05, 0], () => { crate(k, .53, .28, .39, RED, { slots: 2, bars: k.L > 1, fine: false }); const N = k.lv(0, 8, 13); if (!N) k.col([.50, .26, .09]).box(0, .27, 0, .42, .06, .28, { skip: 'y' }); for (let i = 0; i < N; i++) k.ball(lerp(-.17, .17, N > 9 ? (i % 5) / 4 : (i % 4) / 3) + R() * .02, .235 + R() * .02, N > 9 ? ((i / 5 | 0) - 1) * .1 : i < 4 ? .07 : -.07, .056, mul([.52, .27, .09], .8 + R() * .4), { ph: R() * 6, sq: .9 }); });
  cabbage(k, .14, 0, k.L > 1 ? .325 : .345, k.L > 1 ? .076 : .083, .1, R);
} };

// ── 플라스틱 간이의자: 네 다리가 벌어지고 앉는 면에 손잡이 구멍 ──
P['seoul-market-stool-illustrative-carry-grip'] = { cls: 'small', fn(k) {
  const c = [.40, .024, .022], q = k.L ? [[-21, 0], [21, 0], [26, .16], [34, .222], [45, .238], [56, .222], [64, .16]] : [[-23, 0], [23, 0], [45, .235]];
  if (k.L > 1) q.splice(0, 4, [-21, 0], [-7, 0], [7, 0], [21, 0], [24.5, .10], [28, .18], [36, .226]);
  const A = [0, 90, 180, 270].flatMap(b => q.map(([a, y]) => [(b + 45 + a) * PI / 180, y])), rad = y => lerp(.1765, .142, y / .40);
  const ring = (y, r, t = 0) => A.map(([a, y0]) => { const yy = y ?? y0, rr = (r ?? rad(yy)) - t; return [rr * cos(a), yy, rr * sin(a)]; });
  k.col(c).crease = 50;
  const lip = k.L > 1 ? [ring(.402, .1405), ring(.404, .1475), ring(.418, .1475), ring(.430, .137)] : k.L ? [ring(.402, .1415), ring(.410, .1485), ring(.430, .137)] : [ring(.402, .1475), ring(.430, .137)];
  k.loft([ring(null), ...lip]);
  k.crease = 30; const seat = k.L > 1 ? [ring(.430, .137), ring(.4305 - .004, .124), ring(.4215, .118)] : k.L ? [ring(.430, .137), ring(.4215, .120), ring(.4215, .036)] : [ring(.430, .137), ring(.4215, .115)];
  k.loft(seat, { cap1: 1 });
  const th = .004; k.col(mul(c, .6)).loft([ring(.40, null, th), ring(null, null, th)]); // 안쪽
  if (k.L) {
    k.col(mul(c, .8)).loft([ring(null, null, th), ring(null)]);
    k.col([.02, .003, .003]).at([0, .4222, 0], [0, .4, 0], () => k.face(k.rr(.085, .03, .0149, 0, k.lv(0, 1, 3)), [0, 1, 0])); // 손잡이 구멍
    k.col(c); // 구멍 둘레 턱
    k.at([0, 0, 0], [0, .4, 0], () => { const o = k.rr(.10, .045, .0224, .4235, k.lv(0, 1, 3)), i = k.rr(.085, .03, .0149, .4221, k.lv(0, 1, 3)); k.loft([o.map(p => [p[0], .4212, p[2]]), o, i]); });
    if (k.L > 1) { // 미끄럼 방지 돌기와 다리 굽힘살
      for (let i = 0; i < 12; i++) { const a = i * PI / 6 + .26; k.col(mul(c, 1.15)).at([.086 * cos(a), .4215, .086 * sin(a)], [0, -a, 0], () => k.box(0, .001, 0, .022, .002, .006, { skip: 'y' })); }
      for (const b of [45, 135, 225, 315]) for (const s of [-13, 13]) { const a = (b + s) * PI / 180; k.col(mul(c, 1.08)).tube([[(rad(.012) + .0004) * cos(a), .012, (rad(.012) + .0004) * sin(a)], [(rad(.33) + .0004) * cos(a), .33, (rad(.33) + .0004) * sin(a)]], .0028, 3); }
    }
  } else k.col([.03, .004, .004]).face([[-.05, .423, -.016], [.05, .423, -.016], [.05, .423, .016], [-.05, .423, .016]], [0, 1, 0]);
} };

// ── 지시저울 ──
P['market-counter-scale-illustrative-formed-tray'] = { cls: 'small', fn(k) {
  const G = [.075, .20, .13], n = k.lv(0, 1, 2), seg = k.lv(10, 18, 28); k.crease = 25;
  const B = [[.208, .180, .010], [.222, .194, .018], [.222, .194, .03], [.208, .180, .172], [.192, .164, .186]].filter((_, i) => k.L || i === 1 || i === 3 || i === 4).map((q, i) => k.L || i ? q : [q[0], q[1], 0]);
  k.col(G).loft(B.map(([w, d, y]) => k.rr(w, d, .016, y, n)), { cap1: 1, cap0: k.L });
  if (k.L) for (const x of [-.08, .08]) for (const z of [-.06, .06]) k.col(RUBBER).at([x, 0, z], null, () => k.lathe([[.012, 0], [.014, .012]], k.lv(4, 5, 8)));
  // 문자판
  k.at([0, .098, .0855], [PI / 2, 0, 0], () => { // 앞(+z)을 향한 원판: 로컬 y 가 앞
    k.col([.05, .05, .052]).lathe(k.L > 1 ? [[.082, 0], [.082, .028], [.079, .034], [.073, .034], [.072, .024]] : k.L ? [[.082, 0], [.082, .034], [.073, .034], [.072, .024]] : [[.082, 0], [.080, .034]], seg);
    k.ao = .5; k.col([.72, .70, .58]).face(k.ring(k.L ? .072 : .070, k.L ? .024 : .0341, seg), [0, 1, 0]);
    const y = k.L ? .0255 : .0342; k.ao = 0;
    if (k.L) { const N = k.lv(0, 10, 40); for (let i = 0; i < N; i++) { const a = i / N * 2 * PI, big = i % (N / 10) === 0, w = big ? .0016 : .0007, r0 = big ? .056 : .061; k.col(INK).at([0, y, 0], [0, a, 0], () => k.face([[-w, 0, -r0], [w, 0, -r0], [w, 0, -.067], [-w, 0, -.067]], [0, 1, 0])); }
      if (k.L > 1) for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI; k.text(String(i), [.046 * sin(a) + (i ? 0 : 0), .0245, -.046 * cos(a) - .006], [1, 0, 0], [0, 0, -1], .012, { align: .42, w: .16, lift: .0012 }); }
      k.text('20', [0, .0245, .014], [1, 0, 0], [0, 0, -1], .014, { align: .5, w: .16, lift: .0012 }); }
    k.col([.42, .02, .02]).face([[-.0028, y + .002, .014], [.0028, y + .002, .014], [.0008, y + .002, -.06], [-.0008, y + .002, -.06]], [0, 1, 0]);
    if (k.L) k.col(INK).lathe([[.007, y - .001], [.006, y + .005], [0, y + .005]], k.lv(4, 6, 10)); k.ao = undefined;
  });
  // 접시 받침과 스테인리스 접시
  k.col(IRON).box(0, .195, 0, .06, .034, .06, { skip: 'yY' }); if (k.L > 1) k.col(STEEL_D).box(0, .2095, 0, .16, .005, .12);
  const t = [[.17, .11, .013, .213], [.262, .202, .02, .242], [.30, .24, .025, .2465], [.30, .24, .025, .252], [.262, .202, .02, .248], [.166, .106, .013, .219]].filter((_, i) => k.L || i === 0 || i === 3 || i === 5);
  k.crease = 30; k.col(STAINLESS).loft(t.map(([w, d, r, y]) => k.rr(w, d, r, y, n)), { cap0: 1, cap1: 1 });
  if (k.L) k.col(mul(G, .7)).box(.0, .165, .081, .05, .012, .006, { skip: 'z' }); // 영점 손잡이 자리
  if (k.L > 1) k.col(STEEL).rod([.099, .15, 0], [.112, .15, 0], .009, 10);
} };

// ── 농산물 플라스틱 상자 ──
P['seoul-market-crate-illustrative-tapered-handholds'] = { cls: 'small', fn(k) { crate(k, .598, .226, .398, [.10, .22, .085], { slots: k.L > 1 ? 4 : 5, paint: 1 }); } };

// ── 두 바퀴 손수레 ──
P['seoul-market-hand-truck-illustrative-dished-hubs'] = { cls: 'mid', fn(k) {
  const G = [.035, .13, .10], n = k.lv(3, 6, 8), x = .165, r = .0135, zr = .015;
  // 옆 기둥에서 손잡이까지 한 줄로 이어진 관
  const side = s => [[s * x, .03, zr], [s * x, .72, zr], ...(k.L ? [[s * x, .755, zr - .006]] : []), [s * x, .90, zr - .10], ...(k.L > 1 ? [[s * (x - .012), .965, zr - .139], [s * (x - .035), .997, zr - .158]] : [[s * (x - .02), .985, zr - .152]])], loop = [...side(-1), [-(x - .065), 1.0035, zr - .163], [x - .065, 1.0035, zr - .163], ...side(1).reverse()];
  k.col(G).tube(k.L ? loop : [side(-1)[0], side(-1)[1], [-x, .99, zr - .155], [x, .99, zr - .155], side(1)[1], side(1)[0]], r, n);
  for (const [i, y] of (k.L ? [.13, .32, .52, .71] : [.13, .42, .71]).entries()) { const b = k.L ? .022 : 0; k.col(G).tube(b ? [[-x, y, zr], [-x * .45, y, zr - b], [x * .45, y, zr - b], [x, y, zr]] : [[-x, y, zr], [x, y, zr]], .0095, k.lv(3, 5, 6)); } // 짐이 닿는 오목한 가로대
  if (k.L) k.col(G).box(0, .42, zr - .026, .035, .60, .006, { skip: k.L > 1 ? '' : 'yY' }); // 가운데 띠쇠
  k.col(RUBBER); for (const s of [-1, 1]) if (k.L) k.rod([s * (x - .0665), 1.0035, zr - .163], [s * (x - .115), 1.0035, zr - .163], .0135, n); // 손잡이 고무
  // 발판
  k.col(STEEL_D).box(0, .007, .115, .36, .010, .214, { b: k.L > 1 ? .003 : 0 }).box(0, .055, .012, .36, .095, .008, { skip: 'y' });
  if (k.L) for (const s of [-1, 1]) k.col(STEEL_D).face([[s * .177, .012, .19], [s * .177, .012, .014], [s * .177, .095, .014]], [s, 0, 0], 1);
  if (k.L > 1) for (const [a, b] of [[-.1, .07], [0, .07], [.1, .07], [-.1, .13], [0, .13], [.1, .13], [-.1, .185], [0, .185], [.1, .185]]) k.col(STEEL).at([a, .013, b], [0, .78, 0], () => k.box(0, 0, 0, .05, .003, .007, { skip: 'y' }));
  // 바퀴: 타이어, 접시형 휠, 축
  const ay = .092, az = -.088, seg = k.lv(8, 14, 22);
  for (const s of [-1, 1]) k.at([s * .232, ay, az], [0, 0, -s * PI / 2], () => { // 로컬 y 가 바깥
    k.crease = 45; const T = k.L > 1 ? [[.052, -.027], [.080, -.027], [.090, -.017], [.092, -.006], [.092, .006], [.090, .017], [.080, .027], [.055, .025]] : k.L ? [[.050, -.027], [.084, -.026], [.092, -.008], [.092, .008], [.084, .026], [.055, .025]] : [[.02, -.027], [.092, -.018], [.092, .018], [.056, .026]];
    k.col(RUBBER).lathe(T, seg); k.crease = 30;
    k.col([.42, .41, .38]).lathe(k.L ? [[.055, .025], [.050, .010], [.026, .012], [.022, .027], [0, .028]] : [[.056, .026], [0, .018]], seg);
    if (k.L) k.col([.30, .29, .27]).lathe([[0, -.015], [.050, -.016]], seg);
    if (k.L > 1) { for (let i = 0; i < 11; i++) k.col([.035, .035, .035]).at([0, 0, 0], [0, i / 11 * 2 * PI, 0], () => k.box(.0915, 0, 0, .002, .044, .008, { skip: 'x' })); for (let i = 0; i < 5; i++) { const a = i * 1.2566; k.col(IRON).at([.037 * cos(a), .012, .037 * sin(a)], null, () => k.box(0, .001, 0, .006, .004, .006, { skip: 'y' })); } }
  });
  k.col(IRON).rod([-.235, ay, az], [.235, ay, az], .009, k.lv(3, 5, 8), 0);
  for (const s of [-1, 1]) if (k.L) k.col(G).face([[s * x, .17, zr], [s * x, .05, zr], [s * x, ay - .02, az], [s * x, ay + .02, az]], [s, 0, 0], 1); else k.col(G).box(s * x, ay, -.04, .01, .03, .10, { skip: 'zZ' });
  k.col(STEEL_D); if (k.L) for (const s of [-1, 1]) for (const [d, u] of [[0, 1], [.002, -1]]) k.loft(span(.55, 2.35, k.lv(0, 4, 6)).map(a => [-.028, .028].map(x => [s * .232 + x, ay + (.107 - d) * sin(a), az + (.107 - d) * cos(a)])), { closed: false, out: [0, u, u * .5] }); // 흙받이
  if (k.L) for (const s of [-1, 1]) k.box(s * .186, .185, -.045, .05, .012, .01);
} };

// ── 가게 앞 분필 칠판 ──
P['seoul-storefront-chalkboard-illustrative-molded-foot-caps'] = { cls: 'mid', fn(k) {
  const W = .528, H = .905, tilt = .245, L = .915, C = [.62, .62, .57], Y = [.66, .52, .16], RD = [.60, .24, .20];
  for (const s of [1, -1]) k.at([0, H, .013 * s], [-tilt * s, 0, 0], () => k.at([0, 0, 0], [0, s > 0 ? 0 : PI, 0], () => {
    const b = k.L > 1 ? .004 : 0, th = .022, st = .042;
    for (const q of [-1, 1]) k.col(q < 0 ? WOOD : mul(WOOD, .92)).box(q * (W / 2 - st / 2), -L / 2, 0, st, L, th, { b });
    k.col(mul(WOOD, .96)).box(0, -.022 - (b ? 0 : 0), 0, W - 2 * st, .044, th * .9, { b: 0, skip: 'xX' }).col(mul(WOOD, .88)).box(0, -.755, 0, W - 2 * st, .055, th * .9, { skip: 'xX' });
    k.col([.022, .030, .026]).box(0, -.386, 0, W - 2 * st, .685, .008, { skip: 'xXyY' });
    k.ao = 0; const z = .004, u = [1, 0, 0], v = [0, 1, 0];
    if (k.L) {
      k.col(Y).text(s > 0 ? '오늘의 차' : '쉬어 가요', [0, -.085, z], u, v, .092, { align: .5, w: .09, lift: .003 });
      const rows = s > 0 ? [['유자차', '4,000'], ['생강차', '4,000'], ['미숫가루', '4,500']] : [['식혜', '3,000'], ['수정과', '3,000'], ['호두과자', '2,000']];
      rows.forEach(([a, p], i) => { const y = -.265 - i * .105; if (k.L > 1) k.col(C).text(a, [-.19, y, z], u, v, .06, { w: .1, lift: .003 }), k.text(p, [.09, y + .002, z], u, v, .056, { w: .1, lift: .003, sx: .72 }); else { k.col(mul(C, .45)); for (const [x0, x1] of [[-.19, -.19 + a.length * .06], [.09, .19]]) k.face([[x0, y - .012, z + .003], [x1, y - .012, z + .003], [x1, y - .046, z + .003], [x0, y - .046, z + .003]], [0, 0, 1]); } });
      const line = (x0, y0, x1, y1, c, w = .003) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = -dy / l * w, ny = dx / l * w; k.col(c).face([[x0 - nx, y0 - ny, z + .003], [x1 - nx, y1 - ny, z + .003], [x1 + nx, y1 + ny, z + .003], [x0 + nx, y0 + ny, z + .003]], [0, 0, 1]); };
      line(-.17, -.215, .17, -.212, C);
      // 김이 나는 찻잔 그림
      const cup = [[-.045, -.60], [-.035, -.665], [.035, -.665], [.045, -.60], [-.045, -.60]]; for (let i = 0; i < 4; i++) line(...cup[i], ...cup[i + 1], C, .0026); line(-.075, -.678, .075, -.678, C, .0026);
      if (k.L > 1) { for (const [a, b] of [[[.045, -.615], [.066, -.62]], [[.066, -.62], [.062, -.645]], [[.062, -.645], [.040, -.648]]]) line(...a, ...b, C, .0026); for (const x of [-.018, .018]) { line(x, -.588, x + .008, -.572, RD, .0022); line(x + .008, -.572, x, -.556, RD, .0022); } for (const x of [-.17, .17]) for (let i = 0; i < 3; i++) line(x - .016, -.62 - .009 * i, x + .016, -.63 + .009 * i, Y, .002); }
    } else {
      k.col(mul(Y, .55)).face([[-.17, -.095, z + .004], [.17, -.095, z + .004], [.17, -.165, z + .004], [-.17, -.165, z + .004]], [0, 0, 1]);
      for (const y of [-.29, -.395, -.50]) k.col(mul(C, .35)).face([[-.18, y + .012, z + .004], [.18, y + .012, z + .004], [.18, y - .022, z + .004], [-.18, y - .022, z + .004]], [0, 0, 1]);
    }
    k.ao = undefined;
    if (k.L) { k.col(mul(WOOD, .8)).box(0, -.722, .016, W - 2 * st, .010, .026); if (k.L > 1) k.col([.66, .66, .62]).rod([-.10, -.713, .022], [-.05, -.713, .020], .004, 6).col([.62, .30, .28]).rod([.03, -.713, .02], [.065, -.713, .024], .004, 6).col([.10, .16, .30]).box(.13, -.706, .02, .06, .022, .02, { b: .003 }); } // 분필 받침
    k.col(RUBBER); for (const q of [-1, 1]) k.box(q * (W / 2 - st / 2), -L + .014, 0, st + .004, .032, th + .005, { skip: 'Y' });
    if (k.L > 1) for (const q of [-1, 1]) for (const y of [-.022, -.755]) k.col(STEEL_D).at([q * (W / 2 - .021), y, th / 2], [PI / 2, 0, 0], () => k.lathe([[.005, 0], [.004, .002], [0, .002]], 6));
  }));
  k.col(STEEL_D); for (const x of [-.16, .16]) if (k.L) k.box(x, H + .010, 0, .055, .018, .05, { b: k.L > 1 ? .003 : 0 }).col(STEEL_D);
  if (k.L) { k.col(STEEL).box(.268, .40, 0, .004, .012, .27, { skip: 'zZ' }); if (k.L > 1) for (const z of [-.13, .13]) k.box(.269, .40, z, .008, .016, .016); }
} };

// ── 스티로폼 상자와 뚜껑 ──
P['seoul-market-foam-box-illustrative-molded-drain'] = { cls: 'small', fn(k) {
  const n = k.lv(0, 1, 2), c = FOAM; k.crease = 25;
  const o = [[.52, .30, .02, .0], [.545, .325, .024, .006], [.575, .355, .028, .19], [.60, .38, .03, .194], [.60, .38, .03, .222], [.592, .372, .028, .23]].filter((_, i) => k.L > 1 || i !== 1 && (k.L || i !== 5 && i !== 0));
  if (!k.L) o.unshift([.54, .32, .024, 0]), o.splice(1, 1, [.575, .355, .028, .19]);
  const top = o.at(-1)[3], i = [[.545, .325, .02, top], [.535, .315, .02, top - .014], [.51, .29, .02, .03]].filter((_, j) => k.L > 1 || j !== 1);
  k.col(c).loft([...o, ...i].map(([w, d, r, y]) => k.rr(w, d, r, y, n)));
  k.col(mul(c, .9)).face(k.rr(.51, .29, .02, .03, n), [0, 1, 0]);
  for (const s of [-1, 1]) k.at([0, .10, s * .1712], [s * .082, s > 0 ? 0 : PI, 0], () => { // 붙임 종이
    k.ao = 0; k.col([.42, .52, .66]).face([[-.10, -.042, 0], [.10, -.042, 0], [.10, .042, 0], [-.10, .042, 0]], [0, 0, 1]);
    if (k.L) k.col([.05, .10, .28]).text('산지직송', [0, .026, 0], [1, 0, 0], [0, 1, 0], .046, { align: .5, w: .15, lift: .002 }); k.ao = undefined;
  });
  if (!k.L) return;
  for (const s of [-1, 1]) { // 양 끝 손잡이 홈
    k.at([s * .2835, .135, 0], [0, s * PI / 2, 0], () => k.at([0, 0, 0], [-.082, 0, 0], () => {
      const f = [[-.06, -.022], [.06, -.022], [.052, .022], [-.052, .022]], g = f.map(([x, y]) => [x * .86, y * .7]); k.crease = 5;
      k.col(mul(c, .45)).face(g.map(([x, y]) => [x, y, .0012]), [0, 0, 1]); k.part++; for (let j = 0; j < 4; j++) { const m = (j + 1) % 4; k.quad([...f[j], .002], [...f[m], .002], [...g[m], .0015], [...g[j], .0015], mul(c, j === 2 ? .55 : .85)); } }));
  }
  if (k.L > 1) {
    for (const s of [-1, 1]) { k.col(c); for (const x of [-.18, .18]) k.at([x, .10, s * .171], [s * .085, 0, 0], () => k.box(0, 0, 0, .012, .16, .006, { b: .002 })); } // 보강살
    k.col(mul(c, .5)).at([0, .0302, .1], null, () => k.face(k.ring(.009, .001, 8), [0, 1, 0])); // 물 빠짐 구멍
  }
} };
P['seoul-market-foam-lid-illustrative-raised-panel'] = { cls: 'small', ground: -.009, fn(k) {
  const n = k.lv(0, 1, 3), c = FOAM; k.crease = 25;
  const R = [[.535, .315, .02, -.009], [.54, .32, .022, .004], [.614, .394, .03, .004], [.614, .394, .03, .018], [.602, .382, .028, .025], [.50, .28, .03, .025], [.486, .266, .026, .031]].filter((_, i) => k.L || i === 0 || i > 1 && i !== 3 && i !== 5);
  k.col(c).loft(R.map(([w, d, r, y]) => k.rr(w, d, r, y, n)), { cap1: 1, cap0: 1 });
  if (k.L) { k.col(mul(c, .93)); for (const x of k.L > 1 ? [-.18, -.09, 0, .09, .18] : [-.12, .12]) k.box(x, .0305, 0, .012, .001, .20, { skip: 'y' });
    k.col([.55, .45, .24]).box(.13, .0308, 0, .05, .0006, .262, { skip: 'y' }); } // 붙였다 뗀 포장 테이프
  if (k.L > 1) for (const s of [-1, 1]) k.col(mul(c, .8)).box(s * .30, .011, 0, .012, .012, .10, { skip: s > 0 ? 'x' : 'X' });
} };

// ── 시장 셔터: 골 진 슬랫, 가이드 레일, 상부 함, 자물쇠 ──
P['seoul-market-shutter-illustrative-bottom-rail-lock'] = { cls: 'mid', ground: 0, fn(k) {
  const S = [.24, .265, .245], D = [.12, .145, .125], x = 1.20, y0 = .10, y1 = 2.20, N = k.lv(7, 28, 28), p = (y1 - y0) / N;
  k.crease = 40; k.ao = .6;
  if (k.L) { // 슬랫 하나의 단면: 둥근 배와 홈
    const sec = k.L > 1 ? [[0, .052, .62], [.10, .066, 1], [.32, .074, 1.12], [.62, .072, 1.05], [.86, .060, .9], [.93, .050, .55]] : [[0, .054, .72], [.30, .074, 1.1], [.88, .062, .88]];
    const R = [], C = []; for (let i = 0; i < N; i++) for (const [t, z, c] of sec) { R.push([[x, y0 + (i + t) * p, z], [-x, y0 + (i + t) * p, z]]); C.push(mul(S, c * (.96 + .05 * sin(i * 2.7)))); } R.push([[x, y1, .06], [-x, y1, .06]]);
    k.loft(R, { closed: false, cols: C, out: [0, 0, 1] });
  } else k.col(mul(S, .96)).face([[-x, y0, .068], [x, y0, .068], [x, y1, .068], [-x, y1, .068]], [0, 0, 1]);
  k.ao = undefined;
  for (const s of [-1, 1]) k.col(D).box(s * 1.235, 1.10, .055, .07, 2.20, .11, { b: k.L > 1 ? .006 : 0, skip: 'yYz' }); // 레일
  k.col(D).box(0, 2.33, .12, 2.56, .26, .24, { b: k.lv(0, .018, .03), skip: '' }); // 상부 함
  if (k.L) k.col(mul(D, .7)).box(0, 2.195, .075, 2.40, .012, .10, { skip: 'Yz' }); if (k.L > 1) for (const X of [-.85, 0, .85]) k.col(mul(D, .75)).box(X, 2.33, .241, .008, .20, .002, { skip: 'z' });
  k.col([.20, .215, .225]).box(0, .05, .06, 2.40, .10, .05, { b: k.L > 1 ? .006 : 0, skip: k.L > 1 ? '' : 'zxX' }); // 하부 막대
  k.col(RUBBER).box(0, .006, .06, 2.40, .012, .055, { skip: 'zyY' });
  if (k.L) { for (const X of [-.55, .55]) k.col(IRON).box(X, .055, .092, .16, .03, .014, { b: k.L > 1 ? .004 : 0, skip: 'z' }); k.col(STEEL).box(0, .055, .091, .09, .055, .012, { b: k.L > 1 ? .003 : 0, skip: 'z' }); k.col(IRON).box(0, .05, .098, .012, .022, .004, { skip: 'z' }); }
  if (k.L > 1) { k.col([.42, .34, .12]).box(.075, .035, .102, .034, .03, .014, { b: .003 }); k.col(STEEL).tube([[.064, .05, .102], [.064, .066, .102], [.075, .073, .102], [.086, .066, .102], [.086, .05, .102]], .003, 5); }
  // 셔터에 쓴 글씨와 붙은 광고 딱지(가상의 문구)
  k.ao = 0; const z = .0745;
  k.col([.38, .045, .035]).text('주차금지', [0, 1.36, z], [1, 0, 0], [0, 1, 0], .26, { align: .5, w: .13, lift: .003 });
  const R = rng(104), tag = [[-.98, .98, [.62, .50, .10]], [-.86, .80, [.55, .56, .55]], [.80, 1.02, [.10, .30, .42]], [.94, .86, [.60, .22, .10]], [-.60, .58, [.52, .54, .50]], [.62, .52, [.56, .46, .12]]];
  for (const [X, Y, c] of k.L ? tag : tag.slice(0, 3)) k.at([X, Y, z + .002], [0, 0, (R() - .5) * .2], () => {
    k.col(c).face([[-.055, -.04, 0], [.055, -.04, 0], [.055, .04, 0], [-.055, .04, 0]], [0, 0, 1]);
    if (k.L > 1) { k.col(mul(c, .3)); for (const [y, w] of [[.018, .04], [-.004, .045], [-.022, .03]]) k.face([[-w, y - .005, .002], [w, y - .005, .002], [w, y + .005, .002], [-w, y + .005, .002]], [0, 0, 1]); }
  });
  k.ao = undefined;
  if (k.L) k.col([.30, .31, .32]).box(1.236, 1.25, .118, .05, .11, .022, { b: k.L > 1 ? .004 : 0, skip: 'z' }).col([.05, .25, .10]).box(1.236, 1.27, .131, .018, .018, .006, { skip: 'z' }).col([.40, .03, .03]).box(1.236, 1.235, .131, .018, .018, .006, { skip: 'z' }); // 스위치
} };

// ── 접이식 어닝: 볼록한 천, 물결 치마, 접이 팔 ──
P['seoul-market-canopy-illustrative'] = { cls: 'mid', ground: null, fn(k) {
  const c = [.30, .032, .026], T = [.60, .54, .42], X = 1.2, N = k.lv(2, 8, 16);
  const pr = k.L > 1 ? [[.06, 2.836], [.20, 2.812], [.40, 2.766], [.62, 2.704], [.82, 2.638], [1.0, 2.566], [1.115, 2.51]] : k.L ? [[.06, 2.836], [.40, 2.766], [.82, 2.638], [1.115, 2.51]] : [[.06, 2.836], [.62, 2.704], [1.115, 2.51]];
  const xs = span(-X, X, N + 1), sag = (x, z) => .012 * sin(PI * z / 1.14) * Math.abs(cos(PI * N / 8 * (x + X) / 2.4 * 4));
  k.crease = 40; const up = pr.map(([z, y]) => xs.map(x => [x, y - (k.L > 1 ? sag(x, z) : 0), z])).reverse();
  k.col(c).loft(up, { closed: false, out: [0, 1, 0] });
  k.col(mul(c, .6)).loft(up.map(r => r.map(p => [p[0], p[1] - .008, p[2]])), { closed: false, out: [0, -1, 0] });
  // 물결 치마와 흰 띠, 글씨
  const m = k.lv(1, 2, 4), W = 2 * X / 8, yt = 2.512, yb = 2.35;
  for (let i = 0; i < (k.L ? 8 : 1); i++) {
    const x0 = k.L ? -X + i * W : -X, w = k.L ? W : 2 * X, low = k.L ? Array.from({ length: 2 * m + 1 }, (_, j) => { const t = j / (2 * m); return [x0 + t * w, lerp(yb + .05, yb, sin(PI * t))]; }) : [[-X, yb + .012], [X, yb + .012]];
    if (!k.L) low[0][1] = low[1][1] = yb;
    k.col(c).face([[x0 + w, yt, 1.118], [x0, yt, 1.118], ...low.map(([a, b]) => [a, b, 1.139])], [0, 0, 1], 1);
    if (k.L) for (let j = 0; j < 2 * m; j++) { const [a, b] = [low[j], low[j + 1]]; k.col(T).face([[a[0], a[1], 1.140], [b[0], b[1], 1.140], [b[0], b[1] + .012, 1.1395], [a[0], a[1] + .012, 1.1395]], [0, 0, 1]); }
  }
  k.ao = 0; k.col(T).text('채소  과일  반찬', [0, 2.497, 1.1235], [1, .0, 0], [0, .9916, -.1287], .088, { align: .5, w: .15, lift: .004 }); k.ao = undefined;
  for (const s of [-1, 1]) k.col(mul(c, .85)).face([[s * X, pr[0][1], .06], ...pr.slice(1).map(([z, y]) => [s * X, y, z]), [s * X, 2.43, 1.13], [s * X, 2.70, .06]], [s, 0, 0], 1);
  // 벽 고정함, 앞 막대, 접이 팔
  k.col([.10, .105, .115]).box(0, 2.795, .035, 2.36, .09, .07, { b: k.L > 1 ? .01 : 0 });
  const n = k.lv(3, 5, 7), A = [.10, .11, .13]; k.col(A).rod([-1.17, 2.49, 1.10], [1.17, 2.49, 1.10], .016, n, 0);
  for (const s of [-1, 1]) { const e = [s * .62, 2.60, .56]; k.col(A); if (k.L) k.tube([[s * 1.02, 2.72, .07], e, [s * .98, 2.50, 1.09]], .016, n); else k.rod([s * 1.0, 2.70, .07], [s * 1.0, 2.50, 1.09], .016, 3, 0); if (k.L > 1) k.col(STEEL_D).box(...e, .05, .045, .05, { b: .008 }).box(s * 1.02, 2.715, .055, .08, .10, .05, { b: .008 }).box(s * .98, 2.495, 1.08, .06, .05, .05, { b: .006 }); }
  if (k.L) for (const x of [-.4, .4]) k.col(A).rod([x, 2.78, .06], [x, 2.49, 1.10], .009, k.lv(3, 3, 5), 0);
  if (k.L > 1) { k.col(STEEL).tube([[1.12, 2.77, .075], [1.12, 2.62, .09], [1.12, 2.60, .10]], .007, 5, { cap: 1 }); k.col(STEEL).tube([[1.12, 2.60, .10], [1.135, 2.585, .10], [1.12, 2.57, .10], [1.105, 2.585, .10]], .004, 4, { closed: 1 }); }
} };

// ── 접이식 가대 ──
P['market-trestle-illustrative-molded-feet'] = { cls: 'mid', fn(k) {
  const G = [.055, .115, .09], n = k.lv(3, 6, 8), r = .0125, R = rng(119), y = .70;
  // 상판: 합판 결과 알루미늄 테
  k.col(PLY).box(0, .7285, 0, .885, .023, .485, { skip: k.L ? 'xXzZ' : '' });
  if (k.L) { const e = k.L > 1 ? .003 : 0; for (const s of [-1, 1]) k.col(STEEL).box(0, .7275, s * .2465, .90, .025, .007, { b: e }).box(s * .4465, .7275, 0, .007, .025, .486, { b: e, skip: 'zZ' });
    for (let i = 0; i < k.lv(0, 5, 14); i++) { const z = lerp(-.21, .21, R()), x = lerp(-.25, .25, R()), l = .1 + R() * .15; k.ao = .4; k.col(mul(PLY, .72 + R() * .18)).face([[x - l, .7405, z - .0025], [x + l, .7405, z - .0015 + R() * .004], [x + l, .7405, z + .002], [x - l, .7405, z + .002]].map(p => [p[0], .7402, p[2]]), [0, 1, 0]); } k.ao = undefined; }
  // X 다리 두 벌: 앞뒤로 엇갈린다
  for (const s of [-1, 1]) for (const [d, x] of [[1, .365], [-1, .345]]) {
    const top = [s * x, y + .004, -d * .185], bot = [s * (x + .035), .03, d * .222];
    k.col(d > 0 ? G : mul(G, .9)).rod(top, bot, r, n, 0);
    k.col(RUBBER); if (k.L) k.at([bot[0], 0, bot[2]], null, () => k.loft([k.rr(.04, .05, .01, 0, 0), k.rr(.034, .04, .008, .045, 0)], { cap1: 1 })); else k.box(bot[0], .02, bot[2], .035, .04, .045, { skip: 'y' });
  }
  const bar = (yy, d, w, q = .010) => { const t = (y - yy) / (y - .03), z = lerp(-d * .185, d * .222, t); k.col(G).rod([-w, yy, z], [w, yy, z], q, n, 0); };
  bar(.17, 1, .39); bar(.12, -1, .375); if (k.L) { bar(.69, 1, .366); bar(.69, -1, .346); }
  if (k.L) for (const s of [-1, 1]) { k.col(STEEL).rod([s * .335, .385, .008], [s * .392, .385, .008], .008, k.lv(3, 5, 8)); k.col(mul(G, .8)).box(s * .355, .708, 0, .05, .016, .42, { skip: 'Y' }); }
  if (k.L > 1) { for (const s of [-1, 1]) for (const z of [-.19, .19]) k.col(STEEL_D).box(s * .355, .698, z, .06, .012, .035, { b: .003 }); k.col(STEEL).box(.18, .702, 0, .10, .008, .02).rod([.18, .69, -.03], [.18, .69, .05], .004, 5); // 잠금 걸쇠
    for (const s of [-1, 1]) for (const z of [-.2465, .2465]) k.col(STEEL_D).box(s * .445, .7275, z, .014, .027, .012, { b: .002 }); }
} };

// ── 전선 덮개 ──
P['seoul-market-cable-ramp-illustrative-approach-tread'] = { cls: 'small', fn(k) {
  const B = [.04, .04, .042], Y = [.62, .32, .035], w = .72, S = [[.17, 0], [.17, .004], [.075, .036], [-.075, .036], [-.17, .004], [-.17, 0]]; k.crease = 10;
  k.col(B).loft([-w / 2, w / 2].map(x => S.map(([z, y]) => [x, y, z])), { closed: false, out: [0, 0, 1] });
  for (const s of [-1, 1]) k.col(mul(B, .8)).face(S.map(([z, y]) => [s * w / 2, y, z]), [s, 0, 0]);
  // 여닫는 노란 뚜껑
  k.col(Y).box(0, .038, 0, w - (k.L ? .012 : 0), .004, .142, { b: 0, skip: 'y' });
  if (!k.L) return;
  k.ao = .3; k.col([.02, .02, .02]); for (const z of [-.073, .073]) k.box(0, .0365, z, w, .001, .004, { skip: 'yxX' });
  const n = k.lv(0, 9, 13); // 뚜껑의 빗살과 경사면 미끄럼 턱
  for (let i = 0; i < n; i++) { const x = lerp(-.31, .31, i / (n - 1)); k.col(mul(Y, .8)).at([x, .0395, 0], [0, i % 2 ? .6 : -.6, 0], () => k.box(0, 0, 0, .008, .001, k.L > 1 ? .10 : .11, { skip: 'yzZ' })); }
  for (const s of [-1, 1]) for (const [d, l] of k.L > 1 ? [[.095, 6], [.12, 6], [.145, 6]] : [[.108, 3], [.138, 3]]) for (let i = 0; i < l; i++) { const L = (w - .05) / l, x = -w / 2 + .025 + L * (i + .5), y = lerp(.036, .004, (d - .075) / .095); k.col(mul(B, 1.7)).at([x, y, s * d], [s * .325, 0, 0], () => k.box(0, .0015, 0, L - .025, .003, .008, { skip: 'yxX' })); }
  // 양 끝 전선 홈과 연결 돌기
  for (const s of [-1, 1]) for (const z of [-.04, .04]) k.col([.008, .008, .008]).face([[-.026, .006], [.026, .006], [.026, .026], [-.026, .026]].map(([a, b]) => [s * (w / 2 + .0004), b, z + a]), [s, 0, 0]);
  if (k.L > 1) { for (const s of [-1, 1]) for (const z of [-.115, .115]) k.col(mul(B, .6)).box(s * (w / 2 - .004), .008, z, .0084, .012, .03, { skip: s > 0 ? 'x' : 'X' }); for (const x of [-.30, .30]) for (const z of [-.055, .055]) k.col(STEEL_D).at([x, .040, z], null, () => k.face(k.ring(.006, .0, 6), [0, 1, 0])); }
  k.ao = undefined;
} };

// 비스듬히 선 긴 자루: 아래 a 에서 위 b 까지, 끝에 손잡이
function pole(k, a, b, r, c, grip, gl, gr = 1.35) {
  const n = k.lv(3, 6, 9), at = t => a.map((v, i) => lerp(v, b[i], t)); k.col(c).rod(a, at(1 - gl * .9), r, n, 0);
  k.col(grip); if (k.L > 1) { const q = [0, .06, .2, .35, .5, .65, .8, .94, 1]; k.tube(q.map(t => at(1 - gl + gl * t)), q.map((_, i) => r * gr * [.9, 1.05, 1, 1.12, 1, 1.12, 1, 1.12, .85][i]), n, { cap: 1 }); } else k.tube(k.L ? [at(1 - gl), at(1 - gl * .5), b] : [at(1 - gl), b], k.L ? [r * gr * .92, r * gr * 1.06, r * gr] : r * gr, n, { cap: 1 });
}
// ── 바닥 물기 밀대 ──
P['seoul-market-floor-squeegee-illustrative-hanging-eye'] = { cls: 'small', fn(k) {
  const G = [.045, .17, .125], a = [0, .075, -.005], b = [0, 1.236, -.313], b1 = [0, 1.258, -.3185];
  pole(k, a, b, .0115, STEEL, [.032, .09, .068], .13, 1.32);
  if (k.L) k.col([.032, .09, .068]).tube(k.L > 1 ? [0, 1, 2, 3, 4, 5, 6, 7].map(i => [.010 * cos(i * PI / 4), 1.2475 + .0105 * sin(i * PI / 4), -.315 - .0025 * sin(i * PI / 4)]) : [[.010, 1.244, -.314], [0, 1.2565, -.317], [-.010, 1.244, -.314]], .0042, k.lv(3, 3, 5), { closed: k.L > 1 }); else k.col([.032, .09, .068]).box(0, 1.248, -.315, .02, .024, .008, { skip: 'y' });
  // 머리: 금형 몸체와 두 겹 고무날
  k.crease = 25; const S = k.L ? [[.022, .034], [.026, .046], [.018, .066], [-.018, .066], [-.026, .046], [-.022, .034]] : [[.024, .034], [.018, .066], [-.018, .066], [-.024, .034]], X = .225;
  k.col(G).loft([-X, X].map(x => S.map(([z, y]) => [x, y, z + .002])), { closed: false, out: [0, 0, 1] });
  for (const s of [-1, 1]) k.col(mul(G, .85)).face(S.map(([z, y]) => [s * X, y, z + .002]), [s, 0, 0]);
  k.col(RUBBER); if (k.L) for (const z of [-.012, .015]) k.at([0, .019, z], [z > 0 ? -.12 : .12, 0, 0], () => k.box(0, 0, 0, .46, .038, .006, { skip: 'Y' })); else k.box(0, .018, .002, .46, .036, .03, { skip: 'Y' });
  if (k.L) { // 자루 꽂는 목과 삼각 버팀
    k.at([0, .064, .001], [-.26, 0, 0], () => k.col(G).lathe([[.024, 0], [.0175, .03], [.0165, .075], [.0115, .078]], k.lv(4, 7, 12)));
    for (const s of [-1, 1]) k.col(mul(G, .92)).face([[s * .012, .066, 0], [s * .11, .066, 0], [s * .014, .115, -.012]], [0, 0, 1], 1);
  }
  if (k.L > 1) { for (const x of span(-.2, .2, 9)) k.col(mul(G, .8)).box(x, .05, .0268, .006, .022, .004, { skip: 'z' }); for (const s of [-1, 1]) k.col(STEEL_D).box(s * .16, .067, .002, .012, .003, .012, { skip: 'y' }); }
} };

// ── 싸리비 ──
P['seoul-market-twig-broom-illustrative-eased-handle'] = { cls: 'small', fn(k) {
  const R = rng(126), H = [.30, .165, .065], T = [.20, .11, .045], n = k.lv(4, 6, 9), top = .52, tie = .40;
  // 살짝 굽은 나무 자루
  const hp = k.L > 1 ? [[0, .34, 0], [.004, .56, .002], [-.004, .78, -.002], [.002, .97, .001], [0, 1.108, 0], [0, 1.12, 0]] : k.L ? [[0, .34, 0], [.004, .60, .001], [-.003, .86, 0], [0, 1.12, 0]] : [[0, .40, 0], [0, 1.12, 0]];
  k.col(H).tube(hp, k.L > 1 ? [.0145, .015, .0145, .014, .0135, .009] : .0145, n, { cap: 1 });
  if (k.L > 1) for (const [y, a] of [[.63, 1], [.84, 3.4], [.99, 5]]) k.col(mul(H, .6)).at([cos(a) * .0125, y, sin(a) * .0125], [0, -a, 0], () => k.box(.001, 0, 0, .005, .010, .008, { skip: 'x' })); // 옹이
  // 가운데 묶음 덩어리: 위는 모이고 아래로 부채처럼 퍼진다
  const q = k.lv(8, 10, 14), W = t => lerp(.024, .115, Math.pow(t, 1.25)), Z = t => lerp(.021, .028, t), sec = t => Array.from({ length: q }, (_, j) => { const a = j / q * 2 * PI, y = lerp(top, .10, t); return [W(t) * cos(a), t === 1 ? .06 + .055 * (j % 2) : y, Z(t) * sin(a)]; });
  k.crease = 25; k.col(mul(T, .75)).loft((k.L ? [1, .6, .3, .12, 0] : [1, .3, 0]).map(sec), { cap1: 1, cols: k.L ? [mul(T, .55), mul(T, .75), T, T] : [mul(T, .85), T] });
  // 가지: 묶인 곳에서 뻗어 끝이 살짝 휜다
  const N = k.lv(10, 40, 53);
  for (let i = 0; i < N; i++) {
    const u = N > 1 ? i / (N - 1) * 2 - 1 : 0, f = i % 2 ? 1 : -1, x1 = u * .143 + (R() - .5) * .008, z1 = f * (.012 + R() * .027), y1 = i % 5 === 0 ? 0 : R() * .035, t0 = k.L ? .1 + R() * .3 : .35, a = [u * W(t0) * .85, lerp(top, .1, t0), f * Z(t0) * Math.sqrt(Math.max(.1, 1 - u * u * .7))];
    const c = mul([[.27, .15, .06], [.20, .105, .04], [.31, .185, .08]][i % 3], .85 + R() * .3), m = [lerp(a[0], x1, .55) * .93, lerp(a[1], y1, .5), lerp(a[2], z1, .5) * 1.05];
    k.col(c); const w = k.L ? .0026 + R() * .0014 : .009;
    if (k.L > 1) k.tube([a, m, [x1 * .998, y1, z1]], [w, w, w * .45], 3, {}); else k.tube([a, [x1 * .995, y1, z1 * .9]], [w * 1.2, w * .7], 3, {});
  }
  // 바깥 너비를 정하는 양 끝 가지와 철사 묶음
  k.col(T).tube([[-.05, .30, 0], [-.142, 0, 0]], [.004, .002], 3).tube([[.05, .30, 0], [.146, 0, 0]], [.004, .002], 3);
  k.col(k.L ? [.36, .37, .38] : mul(T, .8)); for (const y of k.L ? [.49, .455, tie] : [.46]) { const t = (top - y) / (top - .1); k.at([0, y, 0], null, () => { const r = [W(t) + .003, Z(t) + .003], h = k.L ? .006 : .02; k.crease = 40; k.loft([-h, h].map(yy => Array.from({ length: q }, (_, j) => [r[0] * cos(j / q * 2 * PI), yy, r[1] * sin(j / q * 2 * PI)]))); }); }
} };

// ── 세워 쓰는 쓰레받기 ──
P['seoul-service-dustpan-illustrative-hanging-eye'] = { cls: 'small', fn(k) {
  const B = [.075, .135, .20], D = mul(B, .55), t = .004, n = k.lv(3, 6, 10);
  const x0 = .173, x1 = .145, zf = .132, zb = -.105, h = .135; k.crease = 20;
  // 바닥, 뒤판, 앞이 낮은 옆판
  k.col(B).face([[-x0, .002, zf], [x0, .002, zf], [x1, .012, zb], [-x1, .012, zb]], [0, 1, 0]).col(D).face([[-x0, .0, zf], [x0, .0, zf], [x1, .0, zb], [-x1, .0, zb]], [0, -1, 0]);
  k.col(B).wall([[x1, 0, zb - .004], [-x1, 0, zb - .004], [-x1 + .012, h, zb - .02], [x1 - .012, h, zb - .02]], t);
  for (const s of [-1, 1]) { const o = [[x0, 0, zf], [x1, 0, zb], [x1 - .012, h, zb - .018], [x1 + .006, h * .86, zb + .07], [x0 - .002, .024, zf - .012]]; for (const q of [0, t]) k.col(q ? mul(B, .85) : B).face(o.map(([x, y, z]) => [s * (x - q), y, z]), [q ? -s : s, 0, 0]);
    if (k.L) { const e = o.slice(2); k.col(mul(B, 1.25)); for (let i = 0; i < 2; i++) k.face([[s * (e[i][0] + .003), e[i][1], e[i][2]], [s * (e[i + 1][0] + .003), e[i + 1][1], e[i + 1][2]], [s * (e[i + 1][0] - .008), e[i + 1][1], e[i + 1][2]], [s * (e[i][0] - .008), e[i][1], e[i][2]]], [0, 1, 0], 1); } }
  // 위 덮개와 자루 꽂이
  k.col(mul(B, 1.1)).face([[-x1 + .012, h, zb - .018], [x1 - .012, h, zb - .018], [x1 - .004, h * .93, zb + .035], [-x1 + .004, h * .93, zb + .035]], [0, 1, 0], 1);
  k.col([.05, .05, .052]).box(0, .003, zf - .004, 2 * x0 - .006, .005, .006, { skip: 'y' }); // 바닥에 닿는 고무 턱
  if (k.L) { const m = k.lv(0, 4, 8); for (let i = 0; i < m; i++) { const u = (i + .5) / m * 2 - 1; k.col(mul(B, .8)).face([[u * .15 - .003, .0045, .11], [u * .15 + .003, .0045, .11], [u * .13 + .003, .0135, -.09], [u * .13 - .003, .0135, -.09]], [0, 1, 0]); } }
  const a = [0, .125, -.113], b = [0, .905, -.158]; k.col(mul(B, .9)).tube([[0, .02, -.122], [0, .165, -.1155]], k.L ? [.021, .018] : .019, k.lv(4, 6, 10), { cap: 1 });
  if (k.L > 1) for (const s of [-1, 1]) k.col(mul(B, .85)).face([[s * .015, .02, -.115], [s * .06, .02, -.112], [s * .015, .12, -.118]], [0, 0, -1], 1);
  pole(k, a, b, .0105, STEEL, [.04, .07, .105], .17, 1.4);
  k.col([.04, .07, .105]); if (k.L) k.tube((k.L > 1 ? [0, 1, 2, 3, 4, 5, 6, 7].map(i => i * PI / 4) : [0, PI / 2, PI, 4.71]).map(g => [.0115 * cos(g), .917 + .0118 * sin(g), -.1595 - .0008 * sin(g)]), .0045, k.lv(3, 3, 5), { closed: 1 }); else k.box(0, .918, -.16, .024, .030, .008, { skip: 'y' });
} };

// ── 플라스틱 팔레트: 격자 상판, 발 아홉 개 ──
P['seoul-market-pallet-illustrative-foot-recesses'] = { cls: 'mid', fn(k) {
  const C = [.045, .05, .056], D = mul(C, .55), w = 1.1, N = k.lv(3, 6, 6), F = [-.45, 0, .45], y1 = .15, y0 = .125;
  // 상판: 발 위는 막히고 사이는 틈이 난다
  const bands = [[0, .155], [.422, .578], [.845, 1]], holes = [], gaps = [[.155, .422], [.578, .845]];
  if (k.L) {
    const cut = (g, n) => span(0, 1, n + 1).slice(0, n).map((_, i) => { const p = (g[1] - g[0]) / n; return [g[0] + p * i + p * .22, g[0] + p * (i + 1) - p * .22]; });
    for (const gu of gaps) for (const gv of gaps) for (const [u0, u1] of cut(gu, 3)) for (const [v0, v1] of cut(gv, 3)) holes.push([u0, v0, u1, v1]);
    for (const gu of gaps) for (const b of bands) for (const [u0, u1] of cut(gu, 3)) { const m = (b[0] + b[1]) / 2; holes.push([u0, m - .035, u1, m + .035]); if (k.L > 1) holes.push([m - .035, u0, m + .035, u1]); }
  } else for (const gu of gaps) for (const gv of gaps) holes.push([gu[0] + .02, gv[0] + .02, gu[1] - .02, gv[1] - .02]);
  const a = w / 2; k.col(C);
  k.wall([[-a, y1, a], [a, y1, a], [a, y1, -a], [-a, y1, -a]], y1 - y0, holes, { inner: k.L > 1 ? 1 : 0, reveal: k.L ? 1 : 0 });
  if (!k.L) for (const gu of gaps) for (const gv of gaps) { const P2 = q => lerp(-a, a, q); k.ao = 0; k.col(mul(C, .75)).face([[P2(gu[0] + .02), y1 - .001, -P2(gv[0] + .02)], [P2(gu[1] - .02), y1 - .001, -P2(gv[0] + .02)], [P2(gu[1] - .02), y1 - .001, -P2(gv[1] - .02)], [P2(gu[0] + .02), y1 - .001, -P2(gv[1] - .02)]], [0, 1, 0]); k.ao = undefined; }
  k.col(C); k.part++; for (const [x, z] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const s = [-z || x * 0, 0], u = [z, -x], c = [x * a, z * a]; k.quad([c[0] - u[0] * a, y0 - .012, c[1] - u[1] * a], [c[0] + u[0] * a, y0 - .012, c[1] + u[1] * a], [c[0] + u[0] * a, y1, c[1] + u[1] * a], [c[0] - u[0] * a, y1, c[1] - u[1] * a]); }
  // 발: 아래로 좁아지는 컵
  for (const x of F) for (const z of F) k.at([x, 0, z], null, () => {
    const q = k.lv(0, 0, 1), r = .02; k.crease = 25; const e = x ? .165 : .15, f = z ? .165 : .15, ox = x ? Math.sign(x) * (a - .45 - e / 2) : 0, oz = z ? Math.sign(z) * (a - .45 - f / 2) : 0;
    k.col(mul(C, .9)).loft([k.rr(e - .05, f - .05, r, 0, q, ox * .4, oz * .4), k.rr(e, f, r, y0, q, ox, oz)], { cap0: k.L > 1 });
    if (k.L > 1) for (const s of [-1, 1]) k.col(D).face([[-.03, .03], [.03, .03], [.036, .10], [-.036, .10]].map(([u, y]) => [ox * lerp(.4, 1, y / y0) + u, y, oz * lerp(.4, 1, y / y0) + s * (lerp(f - .05, f, y / y0) / 2 + .001)]), [0, 0, s]);
  });
  if (k.L > 1) { // 상판 미끄럼 방지 고무와 테두리 턱
    for (const x of [-.45, .45]) for (const z of [-.45, .45]) k.col([.12, .035, .03]).at([x, y1 - .0002, z], [0, .785, 0], () => k.face(k.ring(.026, .0002, 8), [0, 1, 0]));
  }
} };

// ── 고무 대야 ──
P['seoul-market-basin-illustrative-foot-ring'] = { cls: 'small', fn(k) {
  const C = [.235, .05, .036], D = mul(C, .75), n = k.lv(10, 20, 24); k.crease = 40;
  const o = k.L > 1 ? [[.128, 0], [.133, .006], [.140, .030], [.145, .032], [.146, .040], [.144, .044], [.160, .098], [.165, .100], [.166, .107], [.164, .111], [.172, .130], [.188, .131], [.195, .137], [.195, .144], [.188, .15], [.176, .15], [.170, .143], [.136, .022], [.126, .012], [0, .010]]
    : k.L ? [[.130, 0], [.142, .034], [.147, .040], [.163, .100], [.168, .106], [.172, .130], [.195, .133], [.193, .148], [.176, .15], [.134, .016], [0, .010]] : [[.130, 0], [.172, .130], [.195, .133], [.193, .15], [.176, .15], [.130, .014], [0, .010]];
  k.lathe(o.map((p, i) => [...p, i > o.findIndex(q => q[1] === .15) ? D : C]), n);
  if (k.L > 1) for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; k.col(mul(C, .9)).at([cos(a) * .07, .0112, sin(a) * .07], [0, -a, 0], () => k.box(0, 0, 0, .07, .002, .004, { skip: 'y' })); }
} };

// ── 미끄럼 주의판 ──
P['seoul-market-wet-floor-sign-illustrative'] = { cls: 'small', fn(k) {
  const Y = [.72, .40, .035], H = .592, tilt = .278, L = .6, K = [.03, .028, .025], R = [.36, .025, .02];
  for (const s of [1, -1]) k.at([0, H, .008 * s], [0, s > 0 ? 0 : PI, 0], () => k.at([0, 0, 0], [-tilt, 0, 0], () => {
    const hw = y => lerp(.098, .151, -y / L), t = .009, h = (y0, y1, holes) => k.col(Y).wall([[-hw(y0), y0, t / 2], [hw(y0), y0, t / 2], [hw(y1), y1, t / 2], [-hw(y1), y1, t / 2]], t, holes, { reveal: k.L > 0 });
    if (k.L) { h(-.555, 0, [[.30, .85, .70, .93]]); for (const q of [-1, 1]) k.col(Y).wall([[q > 0 ? .07 : -hw(-L), -L + .004, t / 2], [q > 0 ? hw(-L) : -.07, -L + .004, t / 2], [q > 0 ? hw(-.555) : -.082, -.555, t / 2], [q > 0 ? .082 : -hw(-.555), -.555, t / 2]], t); }
    else { h(-L + .004, 0, []); k.ao = 0; k.col(mul(Y, .35)).face([[-.035, -.045, t], [.035, -.045, t], [.035, -.075, t], [-.035, -.075, t]], [0, 0, 1]); k.ao = undefined; }
    if (k.L) for (const q of [-1, 1]) { k.part++; const c = mul(Y, .8), e = [[q * hw(0), 0], [q * hw(-L), -L + .004]]; k.col(c).face([[e[0][0], e[0][1], t / 2], [e[1][0], e[1][1], t / 2], [e[1][0], e[1][1], -t / 2], [e[0][0], e[0][1], -t / 2]], [q, 0, 0]); }
    k.ao = 0; const z = t / 2, tri = (c, y, r, d) => k.col(c).face([[0, y + r, z + d], [-r * .9, y - r * .56, z + d], [r * .9, y - r * .56, z + d]], [0, 0, 1]);
    tri(R, -.235, .118, .002); tri(Y, -.237, .088, .0035);
    // 미끄러지는 사람
    const line = (x0, y0, x1, y1, w) => { const l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l * w, ny = (x1 - x0) / l * w; k.col(K).face([[x0 - nx, y0 - ny, z + .005], [x1 - nx, y1 - ny, z + .005], [x1 + nx, y1 + ny, z + .005], [x0 + nx, y0 + ny, z + .005]], [0, 0, 1]); };
    if (k.L) { k.col(K).at([-.017, -.197, z + .005], [PI / 2, 0, 0], () => k.face(k.ring(.0105, 0, k.lv(0, 6, 10)), [0, 1, 0])); for (const l of [[-.013, -.211, .004, -.243, .0085], [-.012, -.214, -.040, -.226, .0045], [-.010, -.213, .013, -.200, .0045], [.004, -.243, .030, -.240, .0058], [.030, -.240, .043, -.226, .005], [.004, -.243, .010, -.266, .0058], [.010, -.266, .034, -.270, .005], [-.055, -.2785, .055, -.2785, .0028]]) line(...l); }
    else line(-.012, -.262, .012, -.20, .016);
    if (k.L) k.col(K).text('미끄럼 주의', [0, -.345, z], [1, 0, 0], [0, 1, 0], .042, { align: .5, w: .16, lift: .002 }); else k.col(mul(K, 4)).face([[-.07, -.355, z + .004], [.07, -.355, z + .004], [.07, -.38, z + .004], [-.07, -.38, z + .004]], [0, 0, 1]);
    if (k.L > 1) k.text('바닥 물기', [0, -.415, z], [1, 0, 0], [0, 1, 0], .034, { align: .5, w: .15, lift: .002 }); else k.col(mul(K, 5)).face([[-.055, -.42, z + .003], [.055, -.42, z + .003], [.055, -.442, z + .003], [-.055, -.442, z + .003]], [0, 0, 1]);
    k.ao = undefined;
  }));
  k.col(mul(Y, .85)).box(0, H - .003, 0, .19, .012, .028, { b: k.L > 1 ? .003 : 0 }); if (k.L > 1) for (const s of [-1, 1]) k.col(mul(Y, .6)).rod([s * .096, H - .008, 0], [s * .100, H - .008, 0], .008, 8);
} };

// ── 소쿠리: 살 사이가 뚫린 둥근 채반 ──
P['seoul-market-strainer-illustrative-draining-base'] = { cls: 'small', fn(k) {
  const C = STAINLESS, D = mul(C, .6), n = k.lv(8, 16, 20), rad = y => .088 + .064 * Math.pow(Math.max(0, y - .018) / .092, .7); k.crease = 40;
  k.col(C).lathe(k.L > 1 ? [[.150, .106], [.156, .108], [.160, .1125], [.156, .118], [.150, .119], [.146, .112]] : k.L ? [[.150, .107], [.160, .111], [.154, .119], [.146, .110]] : [[.150, .107], [.160, .113], [.146, .119]], n); // 말린 테
  const rows = k.lv(1, 2, 3), ys = span(.020, .108, rows + 1);
  if (!k.L) k.lathe([[.088, .02, D], [.128, .06, mul(C, .8)], [.152, .108, mul(C, .8)]], n), k.lathe([[.146, .112], [.124, .06, mul(C, .55)], [.084, .024, mul(C, .55)], [0, .022, mul(C, .7)]], n);
  if (!k.L) for (let i = 0; i < n; i++) for (const [y0, y1, in_] of [[.052, .092, 0], [.066, .1, 1]]) { // 멀리에서는 틈을 칠한다
    const a = (i + .5) / n * 2 * PI, w = .2, r = y => (in_ ? .124 + (y - .06) * .42 - .003 : .128 + (y - .06) * .5 + .003) * cos(PI / n) / cos(w), P = (y, s) => [r(y) * cos(a + s * w), y, r(y) * sin(a + s * w)];
    k.col(mul(C, .42)); k.part++; const s = in_ ? -1 : 1; k.quad(P(y0, s), P(y0, -s), P(y1, -s), P(y1, s));
  }
  if (k.L) {
    const m = n, sub = (y0, y1, a0, a1, c) => { const P0 = (y, a, t) => [(rad(y) - t) * cos(a), y, (rad(y) - t) * sin(a)]; k.col(c); k.part++; k.quad(P0(y0, a0, 0), P0(y1, a0, 0), P0(y1, a1, 0), P0(y0, a1, 0)); k.quad(P0(y0, a0, .002), P0(y0, a1, .002), P0(y1, a1, .002), P0(y1, a0, .002)); };
    const st = 2 * PI / m, band = .0045;
    for (let r = 0; r < rows; r++) { const a = ys[r] + (r ? band : 0), b = ys[r + 1] - band; for (let i = 0; i < m; i++) { const c = (i + (r % 2) * .5) * st; sub(a, b, c - st * .21, c + st * .21, mul(C, .92)); } }
    for (let r = 1; r < rows; r++) { const y = ys[r], q = k.lv(0, 14, 24); k.col(C).loft([k.ring(rad(y - band), y - band, q), k.ring(rad(y + band), y + band, q)]).loft([k.ring(rad(y + band) - .002, y + band, q), k.ring(rad(y - band) - .002, y - band, q)]); }
    k.col(mul(C, .95)).lathe([[.080, .0165], [.090, .022], [.086, .0245], [0, .0225]], k.lv(0, 14, 24)); k.col(D).face(k.ring(.082, .0168, 12), [0, -1, 0]);
    if (k.L > 1) { k.ao = .4; for (const [r, q] of [[.062, 12], [.036, 7], [.012, 3]]) for (let i = 0; i < q; i++) { const a = i / q * 2 * PI; k.col([.10, .105, .11]).at([r * cos(a), .0243, r * sin(a)], null, () => k.face(k.ring(.0055, 0, 5), [0, 1, 0])); } k.ao = undefined; }
    else for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; k.col([.16, .17, .18]).at([.05 * cos(a), .0243, .05 * sin(a)], [0, -a, 0], () => k.face([[-.022, 0, -.005], [.022, 0, -.005], [.022, 0, .005], [-.022, 0, .005]], [0, 1, 0])); }
  }
  k.col(D).lathe(k.L ? [[.066, 0], [.072, .0], [.076, .019]] : [[.070, 0], [.078, .02]], k.lv(6, 12, 24)); if (k.L) k.lathe([[.072, .019], [.066, 0]], k.lv(0, 12, 24)); // 굽
} };

// ── 곡물 삽 ──
P['seoul-market-grain-scoop-illustrative'] = { cls: 'small', fn(k) {
  const C = STAINLESS, m = k.lv(4, 8, 14), t = .0016; k.crease = 45;
  // u 0(뒤) ~ 1(앞 끝), a -1 ~ 1 은 단면을 따라: 바닥이 평평하고 옆이 말려 올라간다
  const S = (u, a, d = 0) => { const s = Math.abs(a), hw = lerp(.053, .0665, Math.min(1, u * 1.6)) * (u > .75 ? 1 - .1 * (u - .75) / .25 : 1), g = Math.min(1, s / .55), w = s < .55 ? g * .74 : .74 + .26 * sin((s - .55) / .45 * PI / 2), hh = lerp(.047, .0, Math.max(0, (u - .30) / .70) ** 1.3) + .004, y = s < .55 ? 0 : hh * (1 - cos((s - .55) / .45 * PI / 2)); return [lerp(-.056, .127, u) - (1 - 0) * 0, y + d + .0004, Math.sign(a) * w * hw]; };
  const us = k.lv([0, .4, 1], [0, .3, .55, .8, 1], [0, .15, .3, .45, .6, .75, .9, 1]), as = span(-1, 1, m + 1);
  k.col(C).loft(us.map(u => as.map(a => S(u, a, t))), { closed: false, out: [0, .5, 1] }).col(mul(C, .75)).loft(us.map(u => as.map(a => S(u, a))), { closed: false, out: [0, -.5, -1] });
  // 뒤판
  const b = as.map(a => S(0, a, t)); k.col(mul(C, .9)).face([...b, [-.058, .057, .03], [-.058, .057, -.03]].sort((p, q) => Math.atan2(p[1] - .03, p[2]) - Math.atan2(q[1] - .03, q[2])), [-1, 0, 0], 1);
  // 손잡이: 목에서 휘어 올라간 자루
  const H = k.L > 1 ? [[-.059, .035, 0], [-.066, .038, 0], [-.082, .049, 0], [-.104, .057, 0], [-.130, .0595, 0], [-.152, .058, 0], [-.166, .055, 0]] : k.L ? [[-.059, .035, 0], [-.074, .042, 0], [-.102, .0565, 0], [-.140, .059, 0], [-.166, .055, 0]] : [[-.056, .036, 0], [-.100, .060, 0], [-.166, .060, 0]];
  k.at([0, 0, 0], null, () => k.col(mul(C, .95)).tube(H, k.L > 1 ? [.007, .006, .0075, .0105, .0115, .0105, .0065] : k.L ? [.007, .007, .0105, .0115, .008] : [.008, .010, .010], k.lv(4, 6, 10), { cap: 1 }), [1, 1, 1]);
  if (k.L) { k.col(mul(C, .8)).box(-.0585, .034, 0, .003, .030, .034, { b: k.L > 1 ? .001 : 0, skip: 'X' }); }
  if (k.L > 1) { for (const [y, z] of [[.044, .011], [.044, -.011], [.024, .011], [.024, -.011]]) k.col(STEEL_D).box(-.0605, y, z, .002, .005, .005, { skip: 'X' }); k.col([.05, .05, .055]).box(-.153, .066, 0, .009, .001, .006, { skip: 'y' }); // 걸이 구멍
    k.col(mul(C, 1.12)); for (const s of [-1, 1]) k.tube(us.slice(0, 7).map(u => S(u, s, .001)), .0016, 3); }
} };

// ── 조리 집게 ──
P['seoul-market-serving-tongs-illustrative'] = { cls: 'small', fn(k) {
  const C = [.47, .515, .57], n = k.lv(3, 7, 12);
  for (const s of [-1, 1]) {
    const mid = x => s * lerp(.0065, .029, Math.pow(x / .24, 1.1)), hh = x => x < .165 ? lerp(.0085, .0068, x / .165) : .0068 + .0065 * sin(PI * Math.min(1, (x - .165) / .075) * .86), yc = .0135;
    const xs = k.lv([0, .16, .205, .24], [0, .06, .15, .175, .20, .222, .24], [0, .03, .06, .10, .14, .16, .175, .19, .205, .22, .232, .24]);
    // 팔: 가운데가 오목한 띠. 끝은 조개꼴로 벌어진다
    const cup = x => x < .165 ? .0025 : .0025 + .009 * sin(PI * Math.min(1, (x - .165) / .075) * .75), tooth = (x, i) => x > .165 && x < .239 ? (i % 2 ? .0018 : -.0012) : 0;
    const sec = (x, i, d) => { const a = k.L ? [-1, -.55, 0, .55, 1] : [-1, 0, 1]; return a.map(v => [x, yc + v * (hh(x) + (Math.abs(v) === 1 ? tooth(x, i) : 0)), mid(x) + s * ((1 - v * v) * cup(x) + d)]); };
    k.crease = 40; for (const [d, c] of [[.0012, C], [0, mul(C, .72)]]) k.col(c).loft(xs.map((x, i) => sec(x, i, d)), { closed: false, out: [0, 0, d ? s : -s] });
    if (k.L > 1) { k.col(mul(C, .85)); for (const x of [.07, .085, .10]) k.box(x, yc, mid(x) + s * .0045, .004, .009, .0012, { skip: s > 0 ? 'z' : 'Z' }); }
  }
  // 스프링 목과 고리
  k.col(mul(C, .9)); const q = k.lv(4, 7, 12), arcP = Array.from({ length: q }, (_, i) => { const a = PI / 2 + i / (q - 1) * PI; return [.0085 + .0095 * cos(a), 0, .0082 * sin(a)]; });
  for (const [d, f] of [[0, 0], [.0012, 1]]) k.loft([arcP, arcP].map((r, j) => r.map(p => [p[0] + (f ? d : 0), j ? .0215 : .0055, p[2] * (f ? .86 : 1)])), { closed: false, out: [f ? .1 : -.1, 0, f ? -1 : 1] });
  if (k.L) k.col(STEEL_D).tube(k.L > 1 ? [[.034, .0135, -.0135], [.030, .0135, -.0145], [.026, .0135, -.005], [.026, .0135, .005], [.030, .0135, .0145], [.034, .0135, .0135]] : [[.032, .0135, -.0125], [.026, .0135, 0], [.032, .0135, .0125]], .0016, k.lv(3, 3, 5), {}); // 잠금 고리
} };

// ── 도마 ──
P['seoul-market-cutting-board-illustrative'] = { cls: 'small', fn(k) {
  const C = [.185, .34, .225], n = k.lv(1, 2, 4), w = .43, d = .28, r = .022, R = rng(146); k.crease = 25;
  k.col(C).loft((k.L ? [[0, .004], [.003, 0], [.019, 0], [.022, .003]] : [[0, 0], [.022, .0015]]).map(([y, i]) => k.rr(w - 2 * i, d - 2 * i, r - i, y, n)), { cap0: k.L > 1 });
  const top = .022;
  if (!k.L) { k.face(k.rr(w - .003, d - .003, r, top, n), [0, 1, 0]); return; }
  // 윗면: 즙 홈을 두르고 한쪽에 손잡이 구멍
  const ring = (i, y) => k.rr(w - 2 * i, d - 2 * i, Math.max(.006, r - i), y, n);
  k.loft([ring(.003, top), ring(.016, top), ring(.019, top - .0028), ring(.024, top - .0028), ring(.027, top)], { cols: [C, mul(C, .72), mul(C, .62), mul(C, .8)] });
  k.face(ring(.027, top), [0, 1, 0]);
  k.ao = 0; const hx = .168; k.col(mul(C, .28)).at([hx, top + .0006, 0], [0, PI / 2, 0], () => k.face(k.rr(.085, .024, .0119, 0, k.lv(0, 2, 4)), [0, 1, 0])); k.ao = undefined;
  k.col(mul(C, 1.12)).at([hx, 0, 0], [0, PI / 2, 0], () => k.loft([k.rr(.093, .032, .0159, top + .0001, k.lv(0, 2, 4)), k.rr(.085, .024, .0119, top + .0007, k.lv(0, 2, 4))]));
  k.ao = 0; for (let i = 0; i < k.lv(0, 12, 34); i++) { const x = lerp(-.15, .10, R()), z = lerp(-.075, .075, R()), a = 1.3 + (R() - .5) * .7, l = .018 + R() * .03, q = .0005 + R() * .0004; k.col(mul(C, R() > .5 ? 1.35 : .72)).at([x, top + .0004, z], [0, a, 0], () => k.face([[-l, 0, 0], [0, 0, -q], [l, 0, 0], [0, 0, q]], [0, 1, 0])); } k.ao = undefined; // 칼자국
  if (k.L > 1) for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.col(mul(C, .5)).at([sx * .19, .0, sz * .115], null, () => k.lathe([[.009, .0], [.010, .003]], 8));
} };

// ── 청소 양동이 ──
P['seoul-market-cleaning-bucket-illustrative-pour-spout-vc'] = { cls: 'small', fn(k) {
  const C = [.05, .145, .11], D = mul(C, .62), n = k.lv(10, 18, 18), H = .255, sp = (a, r, y) => { // 앞(-z)이 따르는 주둥이
    const g = Math.max(0, -sin(a)) ** 14, e = Math.max(0, (y - .17) / .085); return [(r) * cos(a), y + g * e * .004, r * sin(a) - g * e * .026]; };
  const ring = (r, y) => Array.from({ length: n }, (_, i) => sp((i + (n % 4 ? 0 : 0)) / n * 2 * PI - PI / 2, r, y)); k.crease = 42;
  const o = k.L > 1 ? [[.101, 0], [.106, .016], [.111, .018], [.122, .10], [.1245, .102], [.1255, .110], [.1235, .112], [.134, .195], [.137, .197], [.138, .206], [.137, .209], [.141, .238], [.151, .240], [.1555, .246], [.152, H], [.143, H], [.138, .246], [.106, .02]]
    : k.L ? [[.102, 0], [.108, .018], [.1225, .10], [.126, .108], [.1355, .19], [.140, .236], [.1545, .241], [.152, H], [.142, H], [.106, .016]] : [[.102, 0], [.140, .236], [.1555, .243], [.142, H], [.106, .02]];
  const it = o.findIndex(q => q[1] === H) + (k.L ? 1 : 0); k.loft(o.map(([r, y]) => ring(r, y)), { cols: o.slice(1).map((_, i) => i >= it ? D : C) }); k.col(D).face(ring(...o.at(-1)), [0, 1, 0]);
  // 귀와 철사 손잡이
  for (const s of [-1, 1]) if (k.L) k.col(mul(C, .85)).box(s * .149, .222, 0, .014, .036, .034, { b: k.L > 1 ? .003 : 0 }); 
  const m = k.lv(5, 10, 18), P2 = Array.from({ length: m }, (_, i) => { const a = i / (m - 1) * PI; return [.150 * cos(a), .222 + .1545 * sin(a), 0]; });
  k.col(STEEL).tube(P2, k.L ? .0025 : .0032, k.lv(3, 4, 6)); // 위로 세운 손잡이
  if (k.L) { const g = P2.filter(p => Math.abs(p[0]) < .06); k.col([.06, .062, .065]).tube([[-.055, .3655, 0], ...(k.L > 1 ? [[-.03, .3715, 0], [0, .3725, 0], [.03, .3715, 0]] : [[0, .3725, 0]]), [.055, .3655, 0]], .0062, k.lv(0, 5, 8), { cap: 1 }); }
} };

// ── 옹기 ──
P['seoul-onggi-illustrative-shoulder-band'] = { cls: 'small', fn(k) {
  const C = [.105, .040, .019], hi = [.20, .085, .042], lo = [.062, .023, .012], n = k.lv(8, 14, 16); k.crease = 50;
  // 배가 어깨 쪽에 부른 몸통. 유약이 받는 하늘빛을 어깨에 밝게 넣는다
  const B = k.L > 1 ? [[.160, 0, lo], [.196, .07, lo], [.230, .16, C], [.258, .25, C], [.274, .34, C], [.277, .385, C], [.273, .43, mix(C, hi, .3)], [.2745, .436, C], [.2745, .446, C], [.268, .452, mix(C, hi, .4)], [.252, .50, hi], [.224, .545, mix(C, hi, .8)], [.194, .572, mix(C, hi, .4)], [.186, .580, C]]
    : k.L ? [[.160, 0, lo], [.198, .075, lo], [.244, .20, C], [.274, .335, C], [.276, .40, C], [.2745, .44, mul(C, .75)], [.254, .497, hi], [.216, .555, mix(C, hi, .8)], [.186, .580, C]] : [[.160, 0, lo], [.236, .175, lo], [.276, .36, C], [.268, .45, mix(C, hi, .3)], [.186, .580, hi]];
  k.lathe(B, n, { smooth: 1 });
  // 전(입술)과 뚜껑
  k.col(C).lathe(k.L > 1 ? [[.186, .578], [.200, .586], [.206, .596], [.200, .606], [.17, .606]] : k.L ? [[.186, .578], [.206, .592], [.200, .606]] : [[.186, .578], [.204, .606]], n);
  k.lathe(k.L > 1 ? [[.196, .604, C], [.214, .607, lo], [.2175, .614, C], [.215, .622, hi], [.196, .628, C], [.188, .634, mix(C, hi, .6)], [.12, .650, mix(C, hi, .7)], [.05, .657, hi], [.028, .659, C], [.024, .666, lo], [.040, .673, C], [.044, .680, hi], [.036, .687, hi], [0, .687, mix(C, hi, .6)]]
    : k.L ? [[.196, .604, C], [.2175, .612, lo], [.213, .623, hi], [.186, .634, C], [.05, .657, mix(C, hi, .7)], [.025, .665, lo], [.043, .679, hi], [.034, .687, hi], [0, .687, C]] : [[.196, .604, C], [.2165, .616, lo], [.05, .657, mix(C, hi, .6)], [.040, .687, C], [0, .687, hi]], n, { smooth: 1 });
  if (k.L > 1) { // 손가락으로 그은 물결무늬
    const m = 28, pt = (i, d) => { const a = i / m * 2 * PI, y = .335 + .018 * sin(a * 6) + d, r = .2748 + .0022 * Math.min(1, (y - .30) / .08); return [r * cos(a), y, r * sin(a)]; };
    k.ao = 0; k.col([.155, .066, .032]).loft([Array.from({ length: m }, (_, i) => pt(i, -.004)), Array.from({ length: m }, (_, i) => pt(i, .004))]); k.ao = undefined;
  }
} };

// 예전 모델과 같은 크기 [min, max]. 놓인 자리와 충돌 상자가 이 크기에 맞춰져 있다
const SIZE = {
  'market-stall-awning': [[-1.519, -.35, -.744], [1.519, 2.713, .824]], 'market-standing-sign': [[-.68, -.35, -.285], [.723, 1.398, .43]],
  'seoul-market-stool-illustrative-carry-grip': [[-.161, 0, -.161], [.161, .43, .161]], 'market-counter-scale-illustrative-formed-tray': [[-.15, 0, -.12], [.15, .252, .12]],
  'seoul-market-crate-illustrative-tapered-handholds': [[-.299, 0, -.199], [.299, .226, .199]], 'seoul-market-hand-truck-illustrative-dished-hubs': [[-.26, 0, -.18], [.26, 1.017, .222]],
  'seoul-storefront-chalkboard-illustrative-molded-foot-caps': [[-.264, 0, -.248], [.273, .924, .248]], 'seoul-market-foam-box-illustrative-molded-drain': [[-.3, 0, -.19], [.3, .23, .19]],
  'seoul-market-foam-lid-illustrative-raised-panel': [[-.307, -.009, -.197], [.307, .031, .197]], 'seoul-market-shutter-illustrative-bottom-rail-lock': [[-1.28, 0, 0], [1.28, 2.46, .24]],
  'seoul-market-canopy-illustrative': [[-1.2, 2.35, 0], [1.2, 2.842, 1.14]], 'market-trestle-illustrative-molded-feet': [[-.45, 0, -.25], [.45, .74, .25]],
  'seoul-market-cable-ramp-illustrative-approach-tread': [[-.36, 0, -.17], [.36, .04, .17]], 'seoul-market-floor-squeegee-illustrative-hanging-eye': [[-.23, 0, -.323], [.23, 1.263, .033]],
  'seoul-market-twig-broom-illustrative-eased-handle': [[-.144, 0, -.04], [.148, 1.12, .04]], 'seoul-service-dustpan-illustrative-hanging-eye': [[-.173, 0, -.175], [.173, .933, .132]],
  'seoul-market-pallet-illustrative-foot-recesses': [[-.55, 0, -.55], [.55, .15, .55]], 'seoul-market-basin-illustrative-foot-ring': [[-.195, 0, -.195], [.195, .15, .195]],
  'seoul-market-wet-floor-sign-illustrative': [[-.151, 0, -.178], [.151, .595, .178]], 'seoul-market-strainer-illustrative-draining-base': [[-.16, 0, -.16], [.16, .119, .16]],
  'seoul-market-grain-scoop-illustrative': [[-.168, 0, -.064], [.127, .071, .064]], 'seoul-market-serving-tongs-illustrative': [[-.001, 0, -.041], [.24, .027, .041]],
  'seoul-market-cutting-board-illustrative': [[-.215, 0, -.14], [.215, .022, .14]], 'seoul-market-cleaning-bucket-illustrative-pour-spout-vc': [[-.156, 0, -.181], [.156, .379, .156]],
  'seoul-onggi-illustrative-shoulder-band': [[-.277, 0, -.277], [.277, .687, .277]],
};
export const MARKET_PROPS = Object.keys(P), BUDGET = { small: [150, 500, 1000], mid: [300, 1000, 2000], big: [900, 3000, 6000] };
export const propClass = name => P[name].cls;

export function build(name, level) {
  const k = new Kit(level), def = P[name]; def.fn(k);
  const b = k.bounds(), [mn, mx] = SIZE[name], off = [];
  ['x', 'y', 'z'].forEach((a, i) => { for (const [v, w, s] of [[b.min[a], mn[i], 'min'], [b.max[a], mx[i], 'max']]) if (Math.abs(v - w) > Math.max(.004, (mx[i] - mn[i]) * .035)) off.push(`${s}.${a} ${v.toFixed(3)} (${w})`); });
  const g = k.bake({ ground: def.ground === undefined ? 0 : def.ground });
  return { g, tris: g.idx.length / 3, off };
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const want = process.argv[2] || '', files = []; let bad = 0;
  for (const name of MARKET_PROPS) if (name.includes(want)) for (const [l, tail] of [[0, '-far'], [1, ''], [2, '-hi']]) {
    const { g, tris, off } = build(name, l), max = BUDGET[P[name].cls][l], rel = `public/models/${name}${tail}.glb`;
    const buf = glb(g, name, { generator: 'gen-market-prop-glbs.mjs' });
    fs.writeFileSync(path.join(ROOT, rel), buf); files.push(rel);
    const over = tris > max; if (over || off.length) bad++;
    console.log(`${over ? 'OVER ' : ''}${name}${tail}: ${tris} / ${max} tris, ${g.pos.length / 3} verts, ${(buf.length / 1024).toFixed(0)} KB${off.length ? '  SIZE ' + off.join(', ') : ''}`);
  }
  registerFiles(files);
  if (bad) process.exitCode = 1;
}
