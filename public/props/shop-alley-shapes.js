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
const clay = [.4, .15, .075], clay2 = [.3, .105, .055], soil = [.05, .034, .023], foam = [.72, .725, .71];
/** 잎 한 장: 뿌리에서 dir로 뻗고 끝이 처진다(앞뒤 두 면) */
function leaf(k, x, y, z, a, len, wide, up, c, two = true) {
  const dx = cos(a), dz = sin(a), sx = -dz * wide / 2, sz = dx * wide / 2, m = [x + dx * len * .55, y + up, z + dz * len * .55], t = [x + dx * len, y + up * .72, z + dz * len];
  const L = [[x, y, z], [m[0] + sx, m[1], m[2] + sz], t, [m[0] - sx, m[1], m[2] - sz]];
  k.face(L, c); if (two) k.face([...L].reverse(), shade(c, .7));
}
/** 화분: 테두리, 받침, 흙. 사철 화분은 모두 안쪽 흙이 보인다 */
function pot(k, x, r, h, n) {
  k.lathe(x, 0, 0, k.lv ? [[r * .72, .012], [r * .93, h * .78], [r, h * .78], [r, h]] : [[r * .74, 0], [r, h]], n, k.lv ? [shade(clay, .86), clay2, clay] : clay, { caps: '' });
  if (k.lv) { k.lathe(x, 0, 0, [[r, h], [r * .84, h]], n, shade(clay, 1.1), { caps: '' }); k.lathe(x, 0, 0, [[r * .84, h - .001], [r * .84, h - .03]], n, clay2, { caps: '' }); }
  k.lathe(x, h - (k.lv ? .03 : .002), 0, [[r * (k.lv ? .84 : 1), 0]], n, soil);
  if (k.lv > 1) k.lathe(x, 0, 0, [[r * .82, 0], [r * .95, .03]], n, clay2, { caps: '' });
}
export function pots(k, { dry = false } = {}) {
  const lv = k.lv, n = [6, 8, 12][lv], r = rng(7);
  const green = dry ? [.2, .13, .055] : [.055, .15, .03], green2 = [.1, .24, .045], ever = dry ? [.035, .085, .025] : [.04, .13, .03];
  // 왼쪽: 고추 모종(여름 잎과 붉은 고추, 겨울 마른 줄기)
  pot(k, -.9, .17, .3, n);
  if (dry) for (const i of range(lv ? 5 : 3, i => i)) { const a = i * 2.4 + .4, l = .05 + r() * .05; k.rod([-.9 + cos(a) * .03, .27, sin(a) * .03], [-.9 + cos(a) * l, .47 + r() * .1, sin(a) * l], .006, 3, green); if (lv) leaf(k, -.9 + cos(a) * l * .7, .4 + r() * .06, sin(a) * l * .7, a + 1, .11, .035, -.02, green, lv > 1); }
  else {
    k.rod([-.9, .27, 0], [-.9, .62, .01], .008, 3, [.08, .13, .03]);
    if (lv) for (let t = 0; t < [0, 3, 4][lv]; t++) for (let i = 0, m = 5; i < m; i++) leaf(k, -.9, .37 + t * [0, .11, .085][lv], 0, i / m * PI * 2 + t * .9, .2 - t * .025, .1, .055 - r() * .03, shade(green, .85 + r() * .4 + t * .1));
    else bush(k, -.9, .5, 0, .17, .16, .17, 5, 3, green, 3);
    if (lv) for (const i of range(5, i => i)) { const a = i * 1.27 + .5; k.rod([-.9 + cos(a) * .12, .47 + (i % 3) * .06, sin(a) * .12], [-.9 + cos(a) * .135, .385 + (i % 3) * .06, sin(a) * .135], .0085, 3, [.5, .02, .012]); }
  }
  // 가운데: 사철 푸른 둥근 나무(회양목). 겨울에도 푸르다
  pot(k, -.5, .13, .24, n);
  bush(k, -.5, .37, 0, .165, .165, .165, [5, 7, 10][lv], [3, 4, 6][lv], ever, 11);
  // 오른쪽: 대파 화분(곧은 잎)
  pot(k, -.15, .15, .28, n);
  for (let i = 0, m = [5, 9, 14][lv]; i < m; i++) { const a = i * 2.4, q = .025 + (i % 3) * .032, l = dry ? .1 + r() * .07 : .24 + r() * .12, x = -.15 + cos(a) * q, z = sin(a) * q; k.rod([x, .25, z], [x + cos(a) * l * .22, .27 + l, z + sin(a) * l * .22], lv ? .0075 : .011, 3, dry ? green : i % 4 ? green2 : shade(green2, .7)); }
  // 스티로폼 텃밭 상자: 두꺼운 테, 흙, 상추 포기(겨울에는 흙과 마른 그루터기)
  const y = .28;
  k.prism([[.1, .014], [.7, .014], [.7, y], [.1, y]].map(([a, b]) => [a + (b < .1 ? (a < .4 ? .015 : -.015) : 0), b]), 'z', -.19, .19, foam, { caps: '01' });
  if (lv) {
    for (const [a, b, c, d] of [[.1, .7, .16, .19], [.1, .7, -.19, -.16], [.1, .13, -.16, .16], [.67, .7, -.16, .16]]) k.box(a, b, y, y + .012, c, d, shade(foam, 1.08), 'b');
    k.box(.095, .705, y - .055, y - .043, -.195, .195, shade(foam, .8), 'k');
  }
  k.face([[.13, y + .002, .16], [.67, y + .002, .16], [.67, y + .002, -.16], [.13, y + .002, -.16]], soil);
  for (const [i, j] of range(6, i => [i % 3, i / 3 | 0])) {
    const x = .215 + i * .185, z = -.08 + j * .16, c = dry ? green : j ? green2 : mix(green2, [.2, .03, .04], .55);
    if (dry) { if (lv) k.rod([x, y, z], [x + .012, y + .05, z], .008, 3, green); continue; }
    if (lv) for (let a = 0, m = [0, 5, 7][lv]; a < m; a++) leaf(k, x, y, z, a / m * PI * 2 + i, .1, .085, .075, shade(c, .8 + (a & 1) * .35));
    else k.lathe(x, y, z, [[.03, 0], [.085, .06]], 4, c, { caps: '1', smooth: false });
  }
  // 빨간 고무 대야와 고인 물(ex 1: 대야 없는 무리에서는 접는다)
  k.ex = 1;
  const m = [8, 12, 18][lv], red = [.42, .026, .02], tx = 1.05, tz = .05;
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
/** 그림 여덟 장(실제 상호 없음). 칸 = 192 × 320, 왼쪽 7%는 틀 색이 쓰는 흰 띠 */
export function paintBoards(c, texts, CW = 192, CH = 320) {
  c.fillStyle = '#fff'; c.fillRect(0, 0, CW * texts.length, CH);
  const pic = [
    a => { c.fillRect(-26, -16, 46, 40); c.beginPath(); c.arc(22, 0, 13, -1.5, 1.5); c.lineWidth = 7; c.stroke(); c.fillRect(-34, 30, 62, 6); for (const x of [-14, -2, 10]) { c.lineWidth = 3; c.beginPath(); c.moveTo(x, -24); c.quadraticCurveTo(x + 7, -32, x, -42); c.stroke(); } },
    a => { c.beginPath(); c.ellipse(0, 4, 42, 24, 0, 0, 7); c.fill(); c.strokeStyle = a.bg; c.lineWidth = 5; for (const x of [-18, 0, 18]) { c.beginPath(); c.moveTo(x - 6, -10); c.lineTo(x + 6, 10); c.stroke(); } },
    a => { c.beginPath(); c.arc(0, -2, 40, 0, PI); c.fill(); c.fillRect(-16, 36, 32, 6); c.beginPath(); c.ellipse(0, -4, 36, 14, 0, PI, 0); c.fillStyle = a.fg; c.fill(); },
    a => { c.lineWidth = 6; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 16, 24, 11, 0, 7); c.stroke(); c.beginPath(); c.moveTo(s * 10, 15); c.lineTo(-s * 16, -36); c.stroke(); } },
    a => { for (const [x, y] of [[-18, 8], [18, 8], [0, -16]]) { c.beginPath(); c.arc(x, y, 19, 0, 7); c.fill(); } c.strokeStyle = a.fg; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -34); c.lineTo(8, -46); c.stroke(); },
    a => { c.fillRect(-24, -20, 42, 56); c.lineWidth = 7; c.strokeRect(18, -6, 16, 28); c.fillStyle = a.fg; for (const x of [-20, -4, 12]) { c.beginPath(); c.arc(x, -22, 12, 0, 7); c.fill(); } },
    a => { c.beginPath(); c.moveTo(-14, -34); c.lineTo(-40, -18); c.lineTo(-30, 2); c.lineTo(-20, -4); c.lineTo(-20, 36); c.lineTo(20, 36); c.lineTo(20, -4); c.lineTo(30, 2); c.lineTo(40, -18); c.lineTo(14, -34); c.quadraticCurveTo(0, -22, -14, -34); c.fill(); },
    a => { for (let i = 0; i < 6; i++) { const q = i / 6 * PI * 2; c.beginPath(); c.arc(cos(q) * 18, sin(q) * 18 - 8, 12, 0, 7); c.fill(); } c.fillStyle = a.fg; c.beginPath(); c.arc(0, -8, 9, 0, 7); c.fill(); c.fillRect(-2, 22, 4, 22); },
  ];
  texts.forEach(([l1, l2, bg, fg, acc], i) => {
    const x0 = CW * i + CW * .07 - 2, w = CW * .93 + 2, mx = x0 + w / 2;
    c.fillStyle = bg; c.fillRect(x0, 0, w, CH);
    c.fillStyle = acc; c.fillRect(x0, 0, w, 14); c.fillRect(x0, CH - 46, w, 46);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = fg; c.font = 'bold 34px sans-serif'; c.fillText(l1, mx, 50, w - 22);
    c.fillStyle = acc; c.fillRect(mx - 28, 76, 56, 4);
    c.save(); c.translate(mx, 138); c.scale(1.12, 1.12); c.fillStyle = c.strokeStyle = acc; c.lineCap = 'round'; pic[i % pic.length]({ bg, fg }); c.restore();
    c.strokeStyle = fg; c.globalAlpha = .55; c.lineWidth = 3; for (let j = 0; j < 3; j++) { const y = 210 + j * 20; c.beginPath(); c.moveTo(x0 + 20, y); c.lineTo(x0 + 84 - j * 10, y); c.moveTo(x0 + w - 46, y); c.lineTo(x0 + w - 20, y); c.stroke(); } c.globalAlpha = 1;
    c.fillStyle = bg; c.font = 'bold 26px sans-serif'; c.fillText(l2, mx, CH - 22, w - 22);
  });
}

// 가게 칸 차양 -------------------------------------------------------------
export const AWN = { L: 4.2 };
/** 접이 차양: 벽 쪽 말림통, 기운 천, 앞 물결 드림, 옆 삼각 천, 접이 팔. 폭 L = 4.2 m로 그리고 칸 폭에 맞춰 늘인다. 원점은 밑면, 벽은 z 0 */
export function stallAwning(k) {
  const lv = k.lv, L = AWN.L / 2, n = 12, D = 1.0, yt = .375, yf = .135, body = W, st = [.58, .58, .58], X = i => -L + i * 2 * L / n;
  const c = i => i & 1 ? st : body;
  for (let i = 0; i < n; i++) {
    const a = X(i), b = X(i + 1);
    k.face([[a, yf, D], [b, yf, D], [b, yt, .06], [a, yt, .06]], c(i));
    if (lv) k.face([[a, yt - .014, .06], [b, yt - .014, .06], [b, yf - .014, D], [a, yf - .014, D]], shade(c(i), .5));
    const m = (a + b) / 2, r = (b - a) / 2, e = lv ? [[-1, .035], [-.7, .012], [-.25, 0], [.25, 0], [.7, .012], [1, .035]] : [[-1, .035], [0, 0], [1, .035]];
    const P = [...e.map(([u, y]) => [m + u * r, y, D + .012]), [b, yf + .004, D + .012], [a, yf + .004, D + .012]];
    k.face(P, shade(c(i), .94)); if (lv > 1) k.face(P.map(p => [p[0], p[1], D + .004]).reverse(), shade(c(i), .5));
    if (lv > 1) k.plate(a, b, .046, .056, D + .0135, shade(c(i), 1.25));
  }
  if (!lv) k.face([[-L, yt - .014, .06], [L, yt - .014, .06], [L, yf - .014, D], [-L, yf - .014, D]], [.45, .45, .45]);
  for (const s of [-1, 1]) { const P = [[s * L, yf, D], [s * L, yt, .06], [s * L, yf, .06]]; k.face(s > 0 ? [P[0], P[2], P[1]] : P, shade(st, .9)); if (lv) k.face(s > 0 ? P : [P[0], P[2], P[1]], shade(st, .5)); }
  // 말림통(벽에 붙은 상자)과 앞 틀
  k.box(-L, L, yt - .1, .4, 0, .075, [.3, .3, .3], lv ? '' : 'kb');
  if (lv) {
    k.box(-L, L, yf - .028, yf - .004, D - .03, D, [.16, .16, .16]);
    for (const x of [-L * .62, L * .62]) for (const s of [-1, 1]) k.pipe([[x, .25, .07], [x + s * .3, .19, .5], [x, .1, D - .02]], .014, lv > 1 ? 6 : 4, [.14, .14, .14]);
    for (const x of [-L * .62, L * .62]) k.box(x - .05, x + .05, .2, .3, 0, .05, [.12, .12, .12], 'k');
    if (lv > 1) { for (const x of [-L + .02, L - .02]) k.box(x - .02, x + .02, yt - .115, .4, 0, .09, [.12, .12, .12], 'k'); k.pipe([[L - .12, .29, .06], [L - .12, .06, .1]], .007, 5, steel); k.ring(L - .12, .045, .1, .012, .02, 8, steel); }
  }
}

// 유리 출입문, 셔터 ---------------------------------------------------------
/** 폭 .95, 높이 2.12. 가운데 유리는 비워 둔다(유리와 가게 안은 상가 벽 셰이더가 그린다) */
export function glassDoor(k) {
  const lv = k.lv, X = .475, H = 2.12, d = .051, e = lv ? .008 : 0;
  const stile = x => lv ? k.prism([[x - .02, -.001], [x + .02, -.001], [x + .02, -d + e], [x + .02 - e, -d], [x - .02 + e, -d], [x - .02, -d + e]], 'y', 0, H, alu, { caps: '1' }) : k.box(x - .02, x + .02, 0, H, .001, d, alu, 'bk');
  for (const s of [-1, 1]) stile(s * .455);
  k.box(-.435, .435, 2.06, H, .001, d, alu, 'lrk'); k.box(-.435, .435, 0, .052, .001, d, steel, 'lrkb');
  if (!lv) { k.box(-.357, -.33, .76, 1.42, .058, .085, steel, 'k'); return; }
  // 문짝 안쪽 테(문틀과 문 사이 어두운 틈), 문지방, 아래 걸레받이
  const seam = [.02, .021, .024], leafA = shade(alu, 1.25);
  for (const s of [-1, 1]) { k.plate(s * .434 - .004, s * .434 + .004, .052, 2.06, .046, seam); k.box(min(s * .43, s * .4), max(s * .43, s * .4), .056, 2.05, .008, .042, leafA, 'tbk'); }
  k.box(-.4, .4, 2.0, 2.05, .008, .042, leafA, 'lrtk'); k.box(-.4, .4, .056, .2, .008, .042, leafA, 'lrbk'); k.plate(-.4, .4, .19, .194, .043, seam);
  k.box(-.475, .475, 0, .012, .05, .09, shade(steel, .7), 'bk');
  // 긴 손잡이와 받침 둘, 잠금, 바닥 힌지, 위 도어 클로저
  const hx = -.3435, n = lv > 1 ? 10 : 6;
  k.rod([hx, .74, .085], [hx, 1.44, .085], .0135, n, steel, { caps: true });
  for (const y of [.82, 1.34]) { k.rod([hx, y, .01], [hx, y, .085], .009, lv > 1 ? 8 : 4, steel); k.disc(hx, y, .0155, .025, lv > 1 ? 12 : 8, alu); }
  k.cb(-.415, .98, .045, .022, .09, .01, steel, 'k');
  k.box(.36, .43, .012, .05, .05, .068, shade(steel, .8), 'bk');
  k.box(.1, .33, 2.005, 2.05, .042, .082, shade(alu, .7), 'k'); k.rod([.12, 2.03, .085], [-.08, 2.075, .06], .007, 4, steel);
  // 손잡이 옆 안내와 영업시간 표(일반 문구)
  k.plate(-.315, -.255, 1.46, 1.52, .012, [.04, .16, .42]); if (lv > 1) k.text('당기세요', -.285, 1.482, .0135, .0125, [.8, .82, .82], { rn: 6 });
  k.plate(.255, .385, 1.28, 1.47, .012, [.74, .74, .7]); k.plate(.255, .385, 1.43, 1.47, .0125, [.3, .05, .035]);
  for (const i of range(lv > 1 ? 5 : 3, i => i)) k.plate(.27, .345 + (i % 2) * .02, 1.4 - i * (lv > 1 ? .024 : .04), 1.408 - i * (lv > 1 ? .024 : .04), .0125, [.12, .12, .13]);
  if (lv > 1) { k.text('영업시간', .32, 1.442, .0135, .018, [.85, .84, .8], { rn: 6 }); for (const s of [-1, 1]) for (const y of [.3, 1.8]) k.plate(s * .455 - .004, s * .455 + .004, y, y + .008, d + .0005, seam); }
}
/** 셔터 함: 폭 1(칸 폭으로 늘림), 높이 .04 ~ .25 */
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
const FRUIT = [[.42, .02, .016], [.62, .19, .012], [.6, .42, .035], [.1, .24, .03], [.5, .03, .05], [.55, .33, .02]];
/** 세 단 진열대 1.4 × .9: 초록 단, 단마다 나무 상자 둘에 과일, 빨간 바구니, 값 적은 종이 */
export function displayStand(k) {
  const lv = k.lv, tier = [.03, .13, .05], wood = [.33, .19, .075], T = [[.35, .8], [.6, .5], [.85, .2]];
  T.forEach(([h, z], i) => {
    k.box(-.7, .7, i ? T[i - 1][0] : 0, h, z - .15, z + .15, tier, i < 2 ? 'kb' : 'kb'); if (i) for (const s of [-1, 1]) k.face(s > 0 ? [[.7, 0, z + .15], [.7, 0, z - .15], [.7, T[i - 1][0], z - .15], [.7, T[i - 1][0], z + .15]] : [[-.7, 0, z - .15], [-.7, 0, z + .15], [-.7, T[i - 1][0], z + .15], [-.7, T[i - 1][0], z - .15]], tier);
    if (lv) k.box(-.7, .7, h - .025, h, z + .15, z + .158, shade(tier, 1.9), 'k');                                 // 단 앞 턱
    [-.35, .35].forEach((x, j) => {
      const q = (i * 2 + j) % 6, F = FRUIT[q], y = h, w = .3, d = .135;
      if (lv) {
        // 나무 상자: 판자 두 줄 앞, 옆, 안쪽
        for (const [a, b] of [[.006, .05], [.06, .104]]) { k.box(x - w, x + w, y + a, y + b, z + d - .012, z + d, wood, lv > 1 ? '' : 'k'); for (const s of [-1, 1]) k.box(x + s * w - (s > 0 ? .012 : 0), x + s * w + (s > 0 ? 0 : .012), y + a, y + b, z - d, z + d - .012, shade(wood, .8), 'f'); }
        if (lv > 1) for (const s of [-1, 1]) k.box(x + s * (w - .03) - .015, x + s * (w - .03) + .015, y + .002, y + .11, z + d, z + d + .006, shade(wood, .7), 'k');
        k.face([[x - w, y + .062, z + d - .012], [x + w, y + .062, z + d - .012], [x + w, y + .062, z - d], [x - w, y + .062, z - d]], shade(F, .35));
      } else { k.box(x - w, x + w, y, y + .1, z - d, z + d, wood, 'kbt'); k.face([[x - w, y + .1, z + d], [x + w, y + .1, z + d], [x + w, y + .1, z - d], [x - w, y + .1, z - d]], shade(F, .6)); }
      // 과일 더미: 앞줄 다섯, 뒷줄 넷
      const R = rng(i * 7 + j + 1), n = lv ? 5 : 3, r = [.085, .057, .057][lv];
      for (const [row, m] of lv ? [[0, n], [1, n - 1]] : [[0, n]]) for (let a = 0; a < m; a++) {
        const cx = x + (a - (m - 1) / 2) * (w * 2 - r * 2 - .03) / (n - 1), cz = z + (lv ? (row ? -.045 : .062) : .03), cy = y + .083 + row * .052, C = shade(F, .85 + R() * .3);
        if (q === 2 && lv) k.at(cx, cy + .01, cz, k => k.lathe(0, 0, 0, [[.012, -.095], [.034, -.03], [.034, .03], [.012, .095]], lv > 1 ? 7 : 5, C, { axis: 'z', caps: '1' }), { ry: .25 });    // 참외
        else fruit(k, cx, cy, cz, r, C, lv);
      }
      // 값 종이와 꽂이
      if (lv) k.rod([x + .19, y + .1, z + d - .02], [x + .19, y + .2, z + d - .03], .003, 3, dark);
      k.at(x + .19, y + (lv ? .17 : .16), z + d - .018, k => { k.plate(-.062, .062, 0, .075, 0, [.86, .8, .42]); if (lv) { k.face([[.062, 0, -.002], [-.062, 0, -.002], [-.062, .075, -.002], [.062, .075, -.002]], [.5, .46, .25]); k.plate(-.045, .045, .042, .062, .001, [.45, .02, .02]); k.plate(-.045, .02, .014, .028, .001, dark); } if (lv > 1) k.plate(.028, .045, .014, .028, .001, dark); }, { rx: -.15 });
    });
  });
  // 바닥 앞 바구니 과일(빨간 소쿠리)은 셋째 단 위 가운데에 얹는다
  if (lv) for (const [x, y, z, c] of [[0, .85, .2, 0], [0, .6, .5, 5], [0, .35, .8, 3]]) { k.lathe(x, y, z, [[.036, 0], [.055, .05]], lv > 1 ? 10 : 6, [.5, .03, .025], { caps: '' }); fruit(k, x, y + .06, z, .046, FRUIT[c], lv); }
}
function fruit(k, x, y, z, r, c, lv) {
  if (!lv) { k.lathe(x, y - r * .3, z, [[r, 0], [0, r * 1.1]], 4, c, { smooth: false }); return; }
  const n = lv > 1 ? 7 : 5;
  k.lathe(x, y, z, lv > 1 ? [[r * .8, -r * .55], [r, 0], [r * .78, r * .6], [0, r * .82]] : [[r * .84, -r * .4], [r * .98, r * .1], [r * .6, r * .72]], n, c, { phase: x * 9 });
  if (lv > 1) k.rod([x, y + r * .7, z], [x + .006, y + r * 1.08, z], .004, 3, [.06, .05, .02]);
}

// 편의점 파라솔 탁자 --------------------------------------------------------
/** 플라스틱 탁자, 의자 넷, 파라솔. ex 1 = 인스턴스 색으로 물들고 접히는 천 */
export function parasolSet(k) {
  const lv = k.lv, tab = [.7, .71, .69], leg = shade(tab, .82), ch = [.62, .635, .62], n8 = 8;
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
  // 파라솔: 여덟 폭 천, 앞 드림, 살, 꼭지
  k.ex = 1;
  const R = 1.1, y0 = 2.05, y1 = 2.43, P = (i, r, y) => { const a = (i + .5) / n8 * PI * 2; return [cos(a) * r, y, -sin(a) * r]; }, d = .13;
  for (let i = 0; i < n8; i++) {
    const c = i & 1 ? [.8, .8, .8] : W, m = lv ? .55 : 0, ym = y0 + (y1 - y0) * .5;
    // 폭 가운데가 살짝 처진 천(두 단)
    if (lv) { k.face([P(i, R, y0), P(i + 1, R, y0), P(i + 1, R * m, ym), P(i, R * m, ym)], c); k.face([P(i, R * m, ym), P(i + 1, R * m, ym), P(i + 1, .05, y1), P(i, .05, y1)], shade(c, 1.06)); k.face([P(i + 1, R, y0 - .006), P(i, R, y0 - .006), P(i, R * m, ym - .006), P(i + 1, R * m, ym - .006)], shade(c, .62)); k.face([P(i + 1, R * m, ym - .006), P(i, R * m, ym - .006), [0, y1 - .01, 0]], shade(c, .55)); }
    else { k.face([P(i, R, y0), P(i + 1, R, y0), [0, y1, 0]], c); k.face([P(i + 1, R, y0 - .006), P(i, R, y0 - .006), [0, y1 - .01, 0]], shade(c, .6)); }
    // 드림: 폭마다 물결 하나
    const a = P(i, R, y0), b = P(i + 1, R, y0), t = u => [a[0] + (b[0] - a[0]) * u, a[2] + (b[2] - a[2]) * u], U = lv > 1 ? [[0, .55], [.12, .8], [.32, 1], [.5, 1.04], [.68, 1], [.88, .8], [1, .55]] : lv ? [[0, .55], [.25, 1], [.75, 1], [1, .55]] : [[0, .7], [.5, 1], [1, .7]];
    const V = [...U.map(([u, q]) => [t(u)[0], y0 - d * q, t(u)[1]]), b, a]; k.face(V, shade(c, .92)); k.face([...V].reverse(), shade(c, .55));
  }
  if (lv > 1) for (let i = 0; i < n8; i++) k.rod(P(i, R * .98, y0 - .008), P(i, .04, y1 - .03), .006, 3, [.25, .25, .25]);
  if (lv) k.lathe(0, 2.42, 0, [[.055, 0], [.03, .03], [0, .06]], lv > 1 ? 8 : 6, [.9, .9, .9]);
  k.ex = 0;
  if (lv > 1) { k.cyl(0, 2.02, 0, .035, .05, 8, dark); for (let i = 0; i < n8; i++) k.rod([0, 2.05, 0], P(i, R * .5, y0 + .165), .005, 3, [.4, .4, .4]); }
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
/** 방범창: 세로 살 12, 가로 띠 3, 층고 비율 .26 ~ .77 */
export function windowBars(k) {
  const lv = k.lv, y0 = .754, y1 = 2.233, z = .06, n = 12;
  for (const y of [y0 + .015, 1.48, y1 - .015]) k.box(-1.02, 1.02, y - .016, y + .016, z - .006, z + .014, W, lv ? 'k' : 'klrtb');
  for (let i = 0; i < n; i++) { const x = -1 + i * 2 / 11; if (lv > 1) k.rod([x, y0, z], [x, y1, z], .011, 6, shade(W, .92)); else if (lv) bar(k, x, y0, y1, z - .002, .02, shade(W, .92)); else k.plate(x - .011, x + .011, y0, y1, z, shade(W, .92)); }
  if (!lv) return;
  for (const s of [-1, 1]) for (const y of [y0 + .015, y1 - .015]) { k.box(s * 1.02 - .012, s * 1.02 + .012, y - .016, y + .016, 0, z, W, 'k'); if (lv > 1) k.box(s * 1.02 - .03, s * 1.02 + .03, y - .03, y + .03, 0, .007, shade(W, .7), 'k'); }
  if (lv > 1) for (const y of [y0 + .015, 1.48, y1 - .015]) for (let i = 0; i < n; i++) k.plate(-1 + i * 2 / 11 - .005, -1 + i * 2 / 11 + .005, y - .005, y + .005, z + .0145, shade(W, .6));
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
/** 얕은 발코니: 층고 비율 .22 ~ .605, 앞뒤 .5 m */
export function balcony(k) {
  const lv = k.lv, sl = [.44, .43, .4], y = .638, X = 1.3, z = .48, y1 = 1.745, n = 13;
  if (lv) { k.prism([[0, y], [-.44, y], [-.47, y + .03], [-.5, y + .03], [-.5, y + .116], [0, y + .116]].reverse(), 'x', -X, X, sl); k.plate(-X, X, y + .032, y + .04, .5005, shade(sl, .6)); }
  else k.box(-X, X, y, y + .116, 0, .5, sl, 'k');
  k.box(-X, X, y1 - .005, y1 + .035, z - .03, z + .03, W, lv ? '' : 'kb'); if (lv) k.box(-X + .02, X - .02, y + .16, y + .185, z - .012, z + .012, W, 'lr'); if (lv) k.box(-X + .02, X - .02, y1 - .125, y1 - .11, z - .008, z + .008, W, 'lr'); else k.plate(-X + .02, X - .02, y1 - .128, y1 - .108, z + .002, W);
  for (let i = 0; i < n; i++) { const x = -1.26 + i * .21, t = i % 6 ? .02 : .036; if (lv) bar(k, x, y + (i % 6 ? .185 : .116), y1, z, t, shade(W, .92)); else k.plate(x - .013, x + .013, y + .116, y1, z, shade(W, .92)); }
  for (const s of [-1, 1]) {
    k.box(s * 1.28 - .02, s * 1.28 + .02, y1 - .005, y1 + .035, 0, z - .03, W, 'kf'); k.box(s * 1.28 - .015, s * 1.28 + .015, y + .116, y1, 0, .03, W, 'ktb');
    if (lv) { for (const zz of [.12, .24, .36]) bar(k, s * 1.28, y + .116, y1, zz, .02, shade(W, .92)); k.box(s * 1.28 - .01, s * 1.28 + .01, y + .16, y + .185, .03, z, W, 'kf'); }
    else { for (const zz of [.13, .3]) k.face((s > 0 ? [[0, y + .116, zz + .02], [0, y + .116, zz - .02], [0, y1, zz - .02], [0, y1, zz + .02]] : [[0, y + .116, zz - .02], [0, y + .116, zz + .02], [0, y1, zz + .02], [0, y1, zz - .02]]).map(p => [s * 1.28, p[1], p[2]]), shade(W, .9)); }
  }
  if (lv > 1) { for (const x of [-1.26, 0, 1.26]) { k.box(x - .035, x + .035, y + .116, y + .126, z - .035, z + .035, shade(W, .7), 'b'); k.box(x - .024, x + .024, y1 + .035, y1 + .05, z - .024, z + .024, W, 'b'); } for (let i = 0; i < n - 1; i++) k.ring(-1.155 + i * .21, y1 - .07, z, .03, .042, 10, shade(W, .85)); }
}
/** 실외기 층이 함께 그리는 2층 창살: 폭 1 × 높이 1, 벽 앞 9 cm */
export function unitBars(k) {
  const c = [.22, .23, .24];
  for (let i = 0; i < 12; i++) k.plate(i / 11 - .506, i / 11 - .494, 0, 1, .09, c);
  for (const y of [.012, .5, .988]) k.plate(-.506, .506, y - .009, y + .009, .094, c);
}
