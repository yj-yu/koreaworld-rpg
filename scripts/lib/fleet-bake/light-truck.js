// 1톤 캡오버 트럭(truck_1t): 탑차(운전용 기본), 낮은 적재함 화물차(open), 압축 수거차(pack). 일반형 모양, 상표 없음.
// 바깥 치수, 축거, 타이어는 models.js REAL/FIT 표와 같다(전장 5.13, 전폭 1.75, 축거 2.64, 앞 오버행 1.1, 타이어 반지름 .325 m).
import {
  PI, C, raw, pane, tone, solid, box, bar, tube, lathe, cyl, prism, loft, roundPoly, rect, circle, inset, surface, patch, decal, bead, line, both, lerp, wheel, lin, glassTone,
} from './kit.js';
import { cabSkin, cabShell, doorLeaf, glazing, cabin, handle, mirrorArm, marker, mudflap } from './trucks.js';
const { sin, cos, max } = Math;

export function lightTruck(g, finish, seatList, spec, { part }) {
  const pack = finish === 'pack', open = finish === 'open', L = spec.length / 2, W = .855, P = open || pack ? C.paint : 0xf2f4f5, R = .325, za = L - 1.1, zb = za - 2.64;
  const s = solid(), ws = solid(), slots = seatList('truck_1t', spec, 2, .848, L - .033); g.userData.wheelContact = { front: za, rear: zb, track: 1.514 };
  const zr = .60, F = 2.485, yt = 1.985, belt = 1.20, yb = .76, K = cabSkin({ W, F, zr, yb, yt, belt, rr: .085, c: .18, cr: .135, rake: .44, tumble: .085, bow: .05, low: .02 });
  const D = [zr + .16, 1.98, .80, yt - .125], u = .905, y0 = belt + .035, y1 = yt - .15;
  cabShell(s, K, P, { door: D, both: true, ws: [u, y0, y1, ws], rows: [1.0] });
  { const tone = glassTone(y0, y1, 96, 30); for (let i = 0; i < ws.p.length; i += 3) { const h = tone(ws.p[i], ws.p[i + 1]); ws.c[i] = lin(h >> 16 & 255); ws.c[i + 1] = lin(h >> 8 & 255); ws.c[i + 2] = lin(h & 255); } }
  cabin(s, K, .66, { seatY: .72 + .02, sx: .50, dash: belt - .06, top: yt - .06, col: raw(74) });
  for (const [i, S] of [[0, 1], [1, -1]]) {
    const d = solid(), on = K.side(S); doorLeaf(d, K, D, P, S, raw(80));
    glazing(d, on, roundPoly([[D[0] + .06, belt + .05], [D[1] - .20, belt + .05], [D[1] - .02, belt + .0], [D[1] - .34, yt - .17], [D[0] + .08, yt - .17]], [.05, .04, .03, .07, .06]), { rim: .026 });
    line(d, C.black, on, [[D[1] - .27, belt + .04], [D[1] - .40, yt - .19]], .03, .008); handle(d, S, K.w(1.1), 1.10, D[0] + .16, .14);
    line(d, tone(raw(70), 1), on, [[D[0] + .03, .90], [D[1] - .03, .90]], .045, .006); bead(s, C.black, on, rect(D[0] - .005, D[1] + .005, D[2] - .005, D[3] + .005, .04), .012, .002);
    mirrorArm(d, S, K.w(1.45) - .01, 1.52, D[1] - .05, { out: .10, h: .34, w: .15 });
    const m = part(g, 'door-' + i, d, [S * W, 1.05, D[1]]); m.userData.side = S; m.userData.mode = 'swing'; marker(s, S, K.w(1), 1.0, D[1] + .10);
  }
  // 앞유리(투명 부품)와 검은 테, 와이퍼
  const on = K.front, x0 = u * K.w(y0), x1 = u * K.w(y1), W0 = [[-x0, y0], [x0, y0], [x1, y1], [-x1, y1]];
  s.next(60); { const outer = inset(W0, -.028), inner = roundPoly(inset(W0, .024), .07, 6), O = roundPoly(outer, .06, 6); for (let i = 0; i < O.length; i++) { const j = (i + 1) % O.length; const a = O[i], b = O[j], c = inner[j], e = inner[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .1)); const m = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; for (let k = 0; k < n; k++) { const [a1, b1, c1, e1] = [m(a, b, k / n), m(a, b, (k + 1) / n), m(e, c, (k + 1) / n), m(e, c, k / n)]; s.quad(C.black, on(...a1, .004), on(...b1, .004), on(...c1, .012), on(...e1, .012)); } } }
  const wipe = (a, b, c, d) => { bar(s, C.black, on(a, b, .03), on(c, d, .02), .014, .02); cyl(s, C.black, on(a, b, 0), on(a, b, .035), .016, 8); }; wipe(-.52, y0 - .035, .04, y0 + .09); wipe(.10, y0 - .035, .64, y0 + .10);
  line(s, C.black, on, [[-.62, y0 - .06], [.62, y0 - .06]], .03, .003);
  // 얼굴: 세로로 긴 전조등, 그 사이 얇은 그릴과 흡기구, 회색 범퍼
  both(S => { const m = p => p.map(([a, b]) => [S * a, b]), q = m(roundPoly([[.50, .80], [.76, .80], [.82, 1.06], [.70, 1.12], [.49, 1.04]], .05)); decal(s, C.black, on, q, .006, .035); bead(s, C.chrome, on, q, .014, .016);
    decal(s, C.lamp, on, m(roundPoly([[.53, .90], [.70, .90], [.73, 1.05], [.68, 1.075], [.53, 1.015]], .035)), .010, .1); const z = on(S * .61, .965, .012); lathe(s, raw(150), z, [0, .05, 1], [[0, .055], [.006, .05], [.004, .035, C.lamp], [.012, 0, C.lamp]], 16); decal(s, C.amber, on, m(roundPoly([[.53, .825], [.745, .825], [.752, .88], [.53, .88]], .02)), .010, .1); });
  const G = roundPoly([[-.46, .90], [.46, .90], [.45, 1.03], [-.45, 1.03]], .03); decal(s, C.void, on, G, .004, .12); bead(s, raw(120), on, G, .012, .012); for (const y of [.935, .965, .995]) line(s, raw(90), on, [[-.43, y], [.43, y]], .012, .010);
  const y2 = .26, y3 = .77, zs = za + R + .07, cc = .16, cr = .135, bow = .05, FB = L - .012, prof = y => y < y2 + .05 ? .035 * (1 - Math.sqrt(max(0, 1 - ((y2 + .05 - y) / .05) ** 2))) : y > y3 - .03 ? .02 * ((y - y3 + .03) / .03) ** 2 : 0;
  const bf = (x, y) => { const w = W + .012 - prof(y), X = Math.min(Math.abs(x), w), t = max(0, (X - (w - cc)) / cc); return [x, y, FB - prof(y) - bow * (X / w) ** 2 - cr * (1 - Math.sqrt(max(0, 1 - t * t)))]; }, BF = surface(bf, (x, y) => [max(0, Math.abs(x) - W + cc) / cc * Math.sign(x), 0, 1]), w = W + .012, GY = open || pack ? P : raw(104);
  s.next(50); { const us = [0, .3, .55, .766, .84, .9, .95, .985, 1], xs = [...us.map(v => -v).reverse().slice(0, -1), ...us], ys = [y2, y2 + .015, y2 + .05, .5, y3 - .03, y3], f = surface((v, y) => bf(v * (w - prof(y)), y), [0, 0, 1]); patch(s, GY, f, xs, ys); const e = y => bf(w - prof(y), y)[2]; both(S => patch(s, GY, surface((t, y) => [S * (w - prof(y)), y, zs + (e(y) - zs) * t], [S, 0, 0]), [0, .5, 1], ys)); s.next(10); for (const y of [y2, y3]) for (let i = 1; i < xs.length; i++) { const a = bf(xs[i - 1] * (w - prof(y)), y), b = bf(xs[i] * (w - prof(y)), y); s.quad(y === y2 ? C.black : GY, a, b, [b[0] * .9, y, F - .32], [a[0] * .9, y, F - .32]); } }
  { const q = roundPoly([[-.46, .33], [.46, .33], [.42, .44], [-.42, .44]], .03); decal(s, C.void, BF, q, .004, .12); bead(s, C.black, BF, q, .012, .010); line(s, raw(60), BF, [[-.42, .385], [.42, .385]], .014, .010); both(S => { const f = roundPoly([[.56, .36], [.73, .37], [.73, .46], [.56, .46]].map(([a, b]) => [S * a, b]), .03); decal(s, C.black, BF, f, .004, .1); decal(s, raw(214), BF, inset(f, S * .018), .009, .1); line(s, C.black, BF, [[S * .50, .70], [S * .50, .52], [S * .72, .52]], .008, .002); }); }
  carPlate(s, .58, FB + .012);
  // 앞바퀴집, 발판
  both(S => { const r = R + .055, arc = lerp(0, 180, 14).map(t => [za + r * cos(t * PI / 180), R + r * sin(t * PI / 180)]); prism(s, P, [[za + r, .30], [zs + .01, .30], [zs + .01, yb + .015], [zr + .03, yb + .015], [zr + .03, .44], [za - r - .16, .34], [za - r, .34], ...arc.slice(1, -1).reverse()], 'x', S > 0 ? W - .26 : -W, S > 0 ? W : -W + .26, .012);
    prism(s, C.void, circle(za, R, r + .01, 16, 0, PI), 'x', S > 0 ? W - .40 : -W + .25, S > 0 ? W - .25 : -W + .40, 0); archLip(s, S, W, R, za, r, C.black); });
  // 차대: 세로보, 배터리와 연료통, 뒤차축, 스프링, 예비 타이어, 배기관
  both(S => { box(s, C.frame, S * .36, .56, -.65, .05, .15, 3.7, .008); for (let k = 0; k < 4; k++) box(s, raw(44), S * .48, R + .07 + k * .014, zb, .055, .012, .95 - k * .19, 0); wheel(s, S * .757, R, za, .19, S, 'small', { rim: raw(182) }); wheel(s, S * .72, R, zb, .29, S, 'rear', { dual: true, rim: raw(182) }); });
  for (const z of [-2.2, -1.5, -.8, -.1, .5]) box(s, C.frame, 0, .56, z, .7, .1, .06, .006); cyl(s, C.dark, [-.6, R, zb], [.6, R, zb], .05, 10); lathe(s, C.dark, [0, R, zb - .13], [0, 0, 1], [[0, 0], [.03, .10], [.11, .14], [.18, .12], [.28, 0]], 12); cyl(s, raw(70), [0, .46, zb + .1], [0, .52, .8], .03, 8);
  lathe(s, C.rubber, [0, .40, -2.1], [0, 1, 0], [[0, 0], [0, .16], [.02, .30], [.05, .325], [.12, .325], [.15, .30], [.16, .16], [.16, 0]], 20); tube(s, raw(120), [[.2, .38, .8], [.2, .36, -.2], [.55, .36, -.5], [.70, .34, -.62]], .022, 8, .1); cyl(s, raw(110), [.2, .37, .5], [.2, .37, 0], .06, 12);
  box(s, raw(96), -.62, .50, -.12, .26, .24, .46, .03); for (const z of [-.24, 0]) box(s, C.black, -.62, .50, z, .275, .255, .025, 0); box(s, C.dark, .64, .50, .14, .22, .24, .30, .02); box(s, raw(60), .64, .63, .14, .23, .03, .31, .01);
  both(S => { mudflap(s, S, .72, .40, zb - .44, .28, .30); });
  // 뒤 하부: 등, 번호판
  const zt = -L + .03; box(s, raw(130), 0, .50, zt + .06, 1.36, .09, .06, .012); both(S => { box(s, C.black, S * .64, .66, zt + .03, .34, .13, .05, .012); box(s, C.red, S * .735, .66, zt, .12, .10, .02, .008); box(s, C.amber, S * .62, .66, zt, .09, .10, .02, .008); box(s, raw(226), S * .53, .66, zt, .07, .10, .02, .008); }); box(s, C.black, 0, .66, zt + .02, .42, .12, .02, .004); box(s, 0xdfb038, 0, .66, zt + .004, .36, .085, .012, 0);
  (open ? flatbed : pack ? compactor : cargoBox)(s, W, L, zb, R);
  const wsm = part(g, 'windscreen', ws); part(g, 'body', s); return [slots, wsm];
}
// 실내용 번호판: exterior.js가 이 치수(360 x 79 mm, 글자 자리 7개)와 색으로 번호판을 찾아 번호를 그린다
export function carPlate(s, y, z) { s.keep = -1; box(s, 0x20252b, 0, y, z, .385, .095, .018, 0); box(s, 0xf3ce6b, 0, y, z + .006, .36, .079, .014, 0); for (let i = 0; i < 7; i++) box(s, 0x34414a, (i - 3) * .036, y, z + .0135, i === 2 ? .026 : .014, .035, .005, 0); s.keep = 0; }
export function archLip(s, S, W, R, z, r, col, a0 = 4, a1 = 176, w = .035, out = .010) { const A = lerp(a0, a1, 16).map(a => a * PI / 180), P = (a, q, o) => [S * (W + o), R + (r + q) * sin(a), z + (r + q) * cos(a)]; s.next(45); for (let i = 1; i < A.length; i++) { const a = A[i - 1], b = A[i], q = (...v) => S > 0 ? s.quad(col, ...v) : s.quad(col, ...v.reverse()); q(P(a, 0, -.05), P(a, 0, out), P(b, 0, out), P(b, 0, -.05)); q(P(a, 0, out), P(a, w, out), P(b, w, out), P(b, 0, out)); q(P(a, w, out), P(a, w + .008, -.004), P(b, w + .008, -.004), P(b, w, out)); } }
const hinge = (s, S, x, y, z) => { box(s, raw(150), S * x, y, z, .03, .05, .16, .006); cyl(s, raw(120), [S * (x + .012), y, z - .06], [S * (x + .012), y, z + .06], .014, 8); };

function cargoBox(s, W0, L, zb) {
  const W = .87, f = .52, r = -L + .055, lo = .80, hi = 2.54, col = 0xeef0f1, alu = raw(196), z = (f + r) / 2, d = f - r;
  box(s, col, 0, (lo + hi) / 2, z, W * 2 - .02, hi - lo - .02, d - .02, .015); box(s, C.dark, 0, lo - .03, z, 1.5, .08, d - .1, .01);
  // 알루미늄 테: 여덟 모서리, 옆면 판 이음과 리벳 줄, 아래 보호판
  both(S => { for (const y of [lo + .035, hi - .03]) box(s, alu, S * (W - .015), y, z, .05, .07, d, .014); for (const e of [f - .03, r + .03]) box(s, alu, S * (W - .015), (lo + hi) / 2, e, .05, hi - lo, .07, .014);
    for (let i = 1; i < 5; i++) { const q = r + d * i / 5; box(s, raw(212), S * (W - .006), (lo + hi) / 2, q, .012, hi - lo - .16, .035, .004); } for (let i = 0; i < 4; i++) marker(s, S, W + .008, lo + .035, r + .3 + i * .72); box(s, alu, S * .3, hi, z, .03, .012, d - .1, 0);
    // 옆 보호대, 흙받이
    box(s, raw(186), S * (W - .06), .52, -.35, .025, .07, .75, .008); box(s, raw(186), S * (W - .06), .66, -.35, .025, .07, .75, .008); });
  for (const e of [f - .03, r + .03]) for (const y of [lo + .03, hi - .03]) box(s, alu, 0, y, e, W * 2, .06, .06, .014);
  // 조수석쪽 옆문
  { const on = surface((zz, y) => [-(W - .009), y, zz], [-1, 0, 0]), q = rect(-.42, .30, lo + .12, hi - .30, .03); bead(s, C.black, on, q, .02, .008); hinge(s, -1, W, 1.1, .33); hinge(s, -1, W, 1.95, .33); box(s, raw(90), -(W + .005), 1.45, -.36, .03, .22, .05, .008); }
  // 뒷문 두 짝: 고무 테두리, 잠금 막대, 손잡이, 경첩
  const zd = r + .008; both(S => { box(s, col, S * W * .48, (lo + hi) / 2 + .02, zd, W * .92, hi - lo - .15, .03, .01); const on = surface((x, y) => [x, y, zd - .016], [0, 0, -1]); bead(s, C.black, on, rect(S > 0 ? .012 : -W + .05, S > 0 ? W - .05 : -.012, lo + .10, hi - .06, .02), .018, .006); cyl(s, C.chrome, [S * .30, lo + .10, zd - .035], [S * .30, hi - .05, zd - .035], .014, 8); for (const y of [lo + .13, 1.35, 1.9, hi - .10]) box(s, raw(150), S * .30, y, zd - .025, .07, .045, .035, .006); bar(s, C.steel, [S * .30, 1.24, zd - .045], [S * .08, 1.22, zd - .045], .016, .03); box(s, C.black, S * .10, 1.22, zd - .03, .05, .09, .03, .006); for (const y of [1.0, 1.65, 2.3]) box(s, raw(150), S * (W - .045), y, zd - .018, .11, .05, .02, .005); box(s, 0xc8252d, S * .70, .93, zd - .02, .16, .05, .008, 0); });
  box(s, C.black, 0, hi - .025, r - .004, .5, .03, .02, .004);
}
function flatbed(s, W0, L) {
  const W = .87, f = .50, r = -L + .05, lo = .80, hi = 1.22, z = (f + r) / 2, d = f - r, alu = raw(200), rib = raw(168), dk = C.dark;
  prism(s, raw(92), rect(-W + .03, W - .03, r + .03, f - .03), 'y', lo - .02, lo + .02, .004); for (let i = 0; i < 9; i++) box(s, raw(110), -.72 + i * .18, lo + .022, z, .02, .008, d - .1, 0); for (let i = 0; i < 8; i++) box(s, dk, 0, lo - .055, r + .2 + i * .40, W * 2 - .06, .07, .06, .006); both(S => box(s, dk, S * (W - .02), lo - .045, z, .05, .08, d, .01));
  // 문짝: 가로 골이 진 알루미늄 판. 단면을 z로 밀어낸다
  const sec = []; const n = 4; for (let i = 0; i < n; i++) { const y = lo + .02 + i * (hi - lo - .05) / n, h = (hi - lo - .05) / n; sec.push([.026, y], [.026, y + h * .62], [.012, y + h * .72], [.012, y + h * .9]); } const panel = (x, sg) => [...sec.map(([o, y]) => [x + sg * (o - .026), y]), [x, hi - .03], [x + .004 * sg, hi], [x - sg * .036, hi], [x - sg * .036, lo + .02]];
  both(S => { for (const [a, b] of [[r + .05, z - .02], [z + .02, f - .05]]) { const p = panel(S * (W - .004), S); prism(s, alu, S > 0 ? p : p.reverse(), 'z', a, b, 0, [], 25); for (const t of [.18, .5, .82]) hinge(s, S, W - .012, lo + .03, a + (b - a) * t); box(s, rib, S * (W + .002), hi - .08, a + .06, .03, .10, .05, .008); box(s, rib, S * (W + .002), hi - .08, b - .06, .03, .10, .05, .008); }
    for (const e of [r + .025, z, f - .025]) box(s, rib, S * (W - .022), (lo + hi) / 2 + .01, e, .05, hi - lo + .04, .045, .008); for (let i = 0; i < 6; i++) { const q = r + .3 + i * .5; tube(s, raw(90), [[S * (W + .003), lo - .06, q - .03], [S * (W + .016), lo - .11, q], [S * (W + .003), lo - .06, q + .03]], .007, 5, .02); } marker(s, S, W - .002, lo - .04, .1); marker(s, S, W - .002, lo - .04, -1.9); box(s, raw(186), S * (W - .06), .52, -.35, .025, .07, .75, .008); box(s, raw(186), S * (W - .06), .65, -.35, .025, .07, .75, .008);
    bar(s, rib, [S * (W - .06), lo, f - .02], [S * (W - .06), 1.92, f - .02], .05); });
  { s.next(25); const y = sec.map(q => q); for (let i = 1; i < y.length; i++) { const [a, ya] = y[i - 1], [b, yb] = y[i]; s.quad(alu, [W - .05, ya, r - a + .026], [-W + .05, ya, r - a + .026], [-W + .05, yb, r - b + .026], [W - .05, yb, r - b + .026]); } box(s, alu, 0, (lo + hi) / 2, r + .035, W * 2 - .1, hi - lo - .03, .02, .004); box(s, alu, 0, hi - .015, r + .025, W * 2 - .1, .035, .05, .01); both(S => { box(s, rib, S * (W - .10), hi - .09, r - .008, .05, .11, .03, .006); box(s, dk, S * .5, lo + .02, r - .004, .14, .05, .03, .006); }); }
  // 앞판과 운전실 보호대
  box(s, alu, 0, (lo + 1.42) / 2, f - .02, W * 2 - .12, 1.42 - lo, .035, .008); for (const x of [-.45, 0, .45]) box(s, rib, x, (lo + 1.42) / 2, f - .045, .05, 1.42 - lo, .02, .005); bar(s, rib, [-W + .035, 1.92, f - .02], [W - .035, 1.92, f - .02], .05); bar(s, rib, [-W + .05, 1.44, f - .02], [W - .05, 1.44, f - .02], .04); for (let i = 1; i < 8; i++) cyl(s, rib, [(i / 4 - 1) * (W - .06), 1.44, f - .02], [(i / 4 - 1) * (W - .06), 1.9, f - .02], .011, 6);
}
function compactor(s, W0, L, zb, R) {
  const W = .87, f = .50, dk = raw(66), mt = raw(150), P = C.paint, sec = (z, y0, y1, k = 1) => roundPoly([[-W * k, y0], [W * k, y0], [W * k, y1 - .26], [W * .80 * k, y1], [-W * .80 * k, y1], [-W * k, y1 - .26]], [.06, .06, .12, .10, .10, .12], 3).map(([x, y]) => [x, y, z]);
  const e = -1.72; loft(s, P, [sec(f - .03, .84, 2.10, .985), sec(f, .82, 2.14), sec(e, .80, 2.18)].reverse(), true, 38);
  for (const z of [f - .10, -.10, -.68, -1.26, e + .05]) loft(s, z === f - .10 || z === e + .05 ? mt : P, [sec(z - .035, .79, 2.205, 1.018), sec(z + .035, .79, 2.205, 1.018)], true, 25);
  // 뒤 투입 문짝: 옆 윤곽을 밀어낸 덩어리, 어두운 투입구, 압축판, 유압 실린더, 발판과 손잡이
  const T = roundPoly([[e - .02, .74], [e - .02, 2.20], [e - .34, 2.23], [-L + .10, 1.62], [-L + .055, 1.16], [-L + .10, .80], [-L + .34, .66]], [.03, .05, .12, .12, .08, .08, .08]);
  prism(s, P, T, 'x', -W, W, .03, [], 40); { const hole = [[e - .52, 1.98], [-L + .07, 1.58], [-L + .03, 1.18]], on = surface((x, t) => { const k = t * 2, i = Math.max(0, Math.min(1, Math.floor(k))), a = hole[i], b = hole[i + 1]; return [x, a[1] + (b[1] - a[1]) * (k - i), a[0] + (b[0] - a[0]) * (k - i) - .028]; }, [0, .3, -1]); s.next(20); patch(s, C.void, on, [-W * .80, 0, W * .80], [0, .5, 1]); both(S => { bar(s, mt, on(S * W * .82, 0, .01), on(S * W * .82, .5, .01), .05, .04); bar(s, mt, on(S * W * .82, .5, .01), on(S * W * .82, 1, .01), .05, .04); }); bar(s, mt, on(-W * .82, 1, .01), on(W * .82, 1, .01), .06); s.next(20); patch(s, dk, on, [-W * .76, W * .76], [.30, .5, .72], .012); for (const x of [-.4, 0, .4]) bar(s, raw(90), on(x, .32, .02), on(x, .70, .02), .05, .03); }
  both(S => { cyl(s, dk, [S * (W + .035), 1.98, e + .42], [S * (W + .035), 1.62, e - .10], .045, 12); cyl(s, C.chrome, [S * (W + .035), 1.62, e - .10], [S * (W + .035), 1.30, e - .52], .026, 10); for (const [y, z] of [[1.98, e + .42], [1.30, e - .52]]) cyl(s, mt, [S * (W - .02), y, z], [S * (W + .07), y, z], .03, 10);
    tube(s, raw(170), [[S * (W - .05), 1.55, -L + .12], [S * (W + .02), 1.55, -L + .04], [S * (W + .02), 1.02, -L + .03], [S * (W - .05), 1.02, -L + .10]], .014, 6, .05); box(s, C.black, S * .72, .92, -L + .055, .19, .30, .05, .02); box(s, C.red, S * .72, 1.0, -L + .025, .15, .11, .02, .01); box(s, C.amber, S * .72, .89, -L + .025, .15, .07, .02, .01); box(s, raw(226), S * .72, .81, -L + .025, .15, .05, .02, .008);
    box(s, raw(60), S * (W - .03), .66, -.25, .08, .22, .8, .02); for (const z of [-.5, 0]) box(s, mt, S * (W + .012), .70, z, .02, .03, .08, 0); marker(s, S, W + .004, .86, .3); marker(s, S, W + .004, .86, -1.3); archLip(s, S, W - .02, R, zb, R + .08, C.black, 25, 155, .05, .02); });
  box(s, raw(140), 0, .42, -L + .16, 1.5, .035, .30, .01); for (let i = 0; i < 7; i++) box(s, raw(110), -.63 + i * .21, .44, -L + .16, .10, .008, .24, 0); both(S => bar(s, dk, [S * .5, .43, -L + .2], [S * .5, .70, -L + .3], .05));
  for (const x of [-.6, .6]) box(s, 0xe8a70a, x, 2.26, e - .12, .12, .10, .12, .03);
}
