// 1톤 캡오버 트럭(truck_1t): 탑차(운전용 기본), 낮은 적재함 화물차(open), 압축 수거차(pack). 일반형 모양, 상표 없음.
// 바깥 치수, 축거, 타이어는 models.js REAL/FIT 표와 같다(전장 5.13, 전폭 1.75, 축거 2.64, 앞 오버행 1.1, 타이어 반지름 .325 m). 운전실 윤곽은 추정.
import {
  PI, C, raw, tone, solid, box, bar, tube, lathe, cyl, prism, loft, roundPoly, rect, circle, inset, surface, patch, decal, bead, line, both, lerp, wheel,
} from './kit.js';
import { cabin, marker, mudflap } from './trucks.js';
import { SILVER, REFLECT, ink, YELLOW, pair, cabForm, cabShell, screenSeal, doorLeaf, doorEdge, sideGlass, headlamp, mirror, wiper, hazard } from './work-cab.js';
const { sin, cos, max, min, abs } = Math;

export function lightTruck(g, finish, seatList, spec, { part, far }) {
  const duty = finish === 'sanitation', pack = duty || finish === 'pack', open = finish === 'open', L = spec.length / 2, W = .855, P = open || pack ? C.paint : 0xf2f4f5, R = .325, za = L - 1.1, zb = za - 2.64;
  const s = solid(), ws = solid(), slots = seatList('truck_1t', spec, 2, .848, L - .033); g.userData.wheelContact = { front: za, rear: zb, track: 1.514 };
  // 운전실: 거의 선 얼굴, 검은 카울, 30도쯤 누운 앞유리, 둥근 지붕 앞전
  const zr = .60, belt = 1.20, K = cabForm({ zr, belt, c: .19, cr: .15, bow: .045,
    face: [[.65, 2.500], [.70, 2.500], [.86, 2.488], [1.00, 2.462], [1.09, 2.425], [1.145, 2.375], [1.845, 1.985], [1.885, 1.955], [1.935, 1.90], [1.968, 1.82], [1.985, 1.70]],
    wide: [[.65, .848], [.74, .850], [.80, .858], [1.03, .862], [1.12, .856], [1.845, .782], [1.90, .768], [1.95, .742], [1.985, .69]] }), on = K.on;
  const D = { z0: zr + .16, y0: .80, y1: 1.87, belt, z1: y => 1.98 - max(0, y - belt) * .40 }, G = [1.36, 1.155, 1.845];
  cabShell(s, K, P, { door: D, glass: [...G, ws], low: .74, col: (t, y) => y < .70 ? ink(16) : y > 1.09 && y < 1.15 && abs(t) < 1.6 ? ink(26) : P }); screenSeal(s, K, G);
  cabin(s, K, .66, { seatY: .74, sx: .50, dash: belt - .06, top: 1.92, col: raw(74), wheel: !open && (!pack || duty) });
  const leaves = [1, -1].map(S => {
    const d = solid(), od = K.side(S); doorLeaf(d, K, D, P, S, raw(80));
    sideGlass(d, od, roundPoly([[D.z0 + .06, belt + .035], [1.70, belt + .035], [1.90, belt - .03], [1.93, belt + .02], [1.70, 1.80], [D.z0 + .07, 1.80]], [.05, .06, .02, .02, .06, .05], 3));
    line(d, raw(26), od, [[1.63, belt + .03], [1.63, 1.80]], .022, .010);
    // 손잡이: 오목한 자리와 당기는 판, 열쇠 구멍. 허리의 눌린 선
    decal(d, raw(30), od, roundPoly(rect(D.z0 + .07, D.z0 + .27, 1.055, 1.135), .02, 2), .003, 1); box(d, raw(46), S * (K.w(1.1) + .012), 1.108, D.z0 + .17, .022, .034, .17, 0);
    line(d, raw(120), od, [[D.z0 + .02, .985], [1.95, .985]], .008, .005);
    mirror(d, S, K.w(1.42) - .01, 1.45, 1.90, { w: .17, h: .34, out: .07 });
    bead(s, raw(18), od, doorEdge(D), .009, .003); return [d, S];
  });
  leaves.forEach(([d, S], i) => { const m = part(g, 'door-' + i, d, [S * W, 1.05, D.z1(0)]); m.userData.side = S; m.userData.mode = 'swing'; });
  // 카울과 와이퍼, 앞 뚜껑의 틈선
  wiper(s, on, [-.58, 1.125], [-.66, 1.185], [-.06, 1.20]); wiper(s, on, [.02, 1.125], [-.04, 1.20], [.60, 1.185]);
  line(s, raw(18), on, [[-.60, 1.085], [-.44, .975], [.44, .975], [.60, 1.085]], .009, .003);
  // 얼굴: 모서리를 감는 큰 전조등, 사이의 얇은 그릴
  headlamp(s, on, roundPoly([[.45, .765], [.80, .775], [.905, .87], [.925, 1.035], [.80, 1.045], [.47, .955]], [.04, .06, .05, .04, .05, .04], 3), { beams: [[.690, .895, .080], [.540, .860, .040]], amber: roundPoly([[.785, .80], [.815, .80], [.89, .875], [.905, 1.015], [.80, 1.02]], .012, 2) });
  { const q = roundPoly([[-.425, .80], [.425, .80], [.44, .94], [-.44, .94]], .025, 2); decal(s, C.void, on, q, .007, .07); for (const y of [.832, .868]) line(s, ink(92), on, [[-.415, y], [.415, y]], .013, .015); line(s, raw(140), on, [[-.425, .918], [.425, .918]], .026, .018); }
  // 범퍼: 얼굴보다 3 cm 나온다. 아래 턱은 검은 플라스틱, 화물차는 도장 없는 짙은 회색 범퍼(기본형 추정)
  const FB = L - .012, GY = open ? ink(76) : P, zs = za + R + .07, B = cabForm({ zr: zs, belt: .5, c: .19, cr: .16, bow: .05, back: 0, face: [[.255, FB - .045], [.30, FB - .012], [.345, FB], [.62, FB], [.675, FB - .008], [.692, FB - .024]], wide: [[.255, .83], [.30, .860], [.345, .870], [.62, .870], [.692, .858]] }), bf = B.on;
  { const ts = [-2, -1.75, -1.5, -1.25, -1, -.5, 0, .5, 1, 1.25, 1.5, 1.75, 2], col = (t, y) => y < .335 ? ink(34) : GY; s.next(38); patch(s, col, B.at, ts, B.ys); both(S => patch(s, col, surface((t, y) => [S * B.w(y), y, zs + (B.end(y) - zs) * t], [S, 0, 0]), [0, 1], B.ys));
    s.next(10); const at = (t, y, k) => { const p = B.at(t, y); return [p[0] * k, y, k < 1 ? 2.2 : p[2]]; }; for (let i = 1; i < ts.length; i++) { s.quad(raw(20), at(ts[i - 1], .255, 1), at(ts[i], .255, 1), at(ts[i], .255, .9), at(ts[i - 1], .255, .9)); s.quad(raw(20), at(ts[i - 1], .692, 1), at(ts[i], .692, 1), at(ts[i], .692, .9), at(ts[i - 1], .692, .9)); } }
  { const q = roundPoly([[-.44, .345], [.44, .345], [.40, .475], [-.40, .475]], .02, 2); decal(s, C.void, bf, q, .004, .25); for (const y of [.385, .43]) line(s, ink(92), bf, [[-.41, y], [.41, y]], .012, .010);
    pair(m => { decal(s, ink(28), bf, m(roundPoly([[.53, .35], [.82, .35], [.80, .465], [.56, .475]], .03, 2)), .004, .08); decal(s, raw(150), bf, m(circle(.645, .41, .050, 10)), .009, 1); decal(s, raw(224), bf, m(circle(.645, .41, .040, 10)), .012, 1); line(s, raw(18), bf, m([[.50, .345], [.50, .60], [.76, .645]]), .007, .010); }); }
  carPlate(s, .57, FB + .012);
  // 앞바퀴집, 문 아래 발판
  both(S => { const r = R + .055, arc = lerp(0, 180, 12).map(t => [za + (r + .012) * cos(t * PI / 180), R + (r + .012) * sin(t * PI / 180)]); prism(s, P, [[za + r, .30], [zs + .01, .30], [zs + .01, .69], [1.985, .69], [1.985, .745], [zr + .01, .745], [zr + .01, .44], [za - r - .16, .34], [za - r, .34], ...arc.slice(1, -1).reverse()], 'x', S > 0 ? W - .26 : -W - .004, S > 0 ? W + .004 : -W + .26, 0);
    prism(s, C.void, circle(za, R, r + .01, 12, 0, PI), 'x', S > 0 ? W - .40 : -W + .25, S > 0 ? W - .25 : -W + .40, 0); archLip(s, S, W, R, za, r, ink(40), 4, 176, .035, .010, .27); marker(s, S, K.w(1), .74, 2.06);
    box(s, raw(40), S * (W - .035), .455, .82, .10, .045, .40, 0); });
  // 차대: 세로보, 배터리와 연료통, 뒤차축, 스프링, 예비 타이어, 배기관
  both(S => { box(s, C.frame, S * .36, .56, -.65, .05, .15, 3.7, .008); for (let k = 0; k < 3; k++) box(s, raw(44), S * .48, R + .07 + k * .018, zb, .055, .016, .95 - k * .25, 0); wheel(s, S * .757, R, za, .19, S, 'small', { rim: raw(182) }); wheel(s, S * .72, R, zb, .29, S, 'rear', { dual: true, m: 24, rim: raw(182) }); });
  for (const z of [-2.2, -1.5, -.8, -.1]) box(s, C.frame, 0, .56, z, .7, .1, .06, 0); cyl(s, C.dark, [-.6, R, zb], [.6, R, zb], .05, 8); lathe(s, C.dark, [0, R, zb - .13], [0, 0, 1], [[0, 0], [.03, .10], [.11, .14], [.18, .12], [.28, 0]], 9);
  lathe(s, C.rubber, [0, .40, -2.1], [0, 1, 0], [[0, .10], [0, .18], [.02, .30], [.06, .325], [.12, .325], [.15, .30], [.15, 0]], 16); lathe(s, raw(120), [0, .395, -2.1], [0, 1, 0], [[0, 0], [0, .17]], 12); tube(s, raw(110), [[.2, .36, .3], [.2, .36, -.3], [.55, .36, -.5], [.70, .34, -.62]], .022, 8, .1);
  if (!pack) { cyl(s, raw(84), [-.62, .50, -.38], [-.62, .50, .14], .135, 12); for (const z of [-.24, 0]) box(s, C.black, -.62, .50, z, .285, .285, .03, 0); box(s, raw(38), .64, .50, .14, .22, .24, .30, 0); box(s, raw(70), .64, .63, .14, .24, .03, .32, 0); }
  both(S => { mudflap(s, S, .72, .40, zb - .44, .28, .30); });
  // 뒤 하부: 받침대, 등, 번호판
  const zt = -L + .03; box(s, pack ? raw(60) : raw(130), 0, .50, zt + .06, 1.36, .09, .06, .012); if (!pack) both(S => { box(s, C.black, S * .64, .66, zt + .03, .34, .13, .05, .012); box(s, C.red, S * .735, .66, zt, .12, .10, .02, .008); box(s, C.amber, S * .62, .66, zt, .09, .10, .02, .008); box(s, raw(226), S * .53, .66, zt, .07, .10, .02, .008); bar(s, C.frame, [S * .40, .58, zt + .2], [S * .52, .62, zt + .06], .04); }); box(s, C.black, 0, .66, zt + .02, .42, .12, .02, .004); box(s, 0xdfb038, 0, .66, zt + .004, .36, .085, .012, 0);
  (open ? flatbed : pack ? compactor : cargoBox)(s, W, L, zb, R, far);
  // 교통용은 유리가 불투명하다: 앞유리와 조수석 문으로만 보이는 실내를 뺀다
  if (open || (pack && !duty)) s.cull([s, ws, leaves[1][0]]);
  const wsm = part(g, 'windscreen', ws); part(g, 'body', s); return [slots, wsm];
}
export function carPlate(s, y, z) { s.keep = -1; box(s, 0x20252b, 0, y, z, .385, .095, .018, 0); box(s, 0xf3ce6b, 0, y, z + .006, .36, .079, .014, 0); for (let i = 0; i < 7; i++) box(s, 0x34414a, (i - 3) * .036, y, z + .0135, i === 2 ? .026 : .014, .035, .005, 0); s.keep = 0; }
export function archLip(s, S, W, R, z, r, col, a0 = 4, a1 = 176, w = .035, out = .010, dep = .05) { const A = lerp(a0, a1, 16).map(a => a * PI / 180), P = (a, q, o) => [S * (W + o), R + (r + q) * sin(a), z + (r + q) * cos(a)]; s.next(45); for (let i = 1; i < A.length; i++) { const a = A[i - 1], b = A[i], q = (...v) => S < 0 ? s.quad(col, ...v) : s.quad(col, ...v.reverse()); q(P(a, 0, -dep), P(a, 0, out), P(b, 0, out), P(b, 0, -dep)); q(P(a, 0, out), P(a, w, out), P(b, w, out), P(b, 0, out)); q(P(a, w, out), P(a, w + .008, -.004), P(b, w + .008, -.004), P(b, w, out)); } }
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
// 골판지 상자: 국내 상자 색과 테이프 띠. 색은 traffic-meta veh가 차체 색을 곱하지 않는 범위(r > .5, b < .2 r)
function carton(s, x, y, z, w, h, d, yaw = 0, k = 0) { s.at([x, y + h / 2, z], [0, yaw, 0], q => { box(q, [0xbf9458, 0xc79c5d, 0xbd8f54][k % 3], 0, 0, 0, w, h, d, 0); box(q, 0xd9a466, 0, .002, 0, .06, h + .001, d + .005, 0); }); }
// 흰 발포 상자: 뚜껑과 몸통
function foam(s, x, y, z, w, d) { box(s, raw(214), x, y + .11, z, w - .03, .22, d - .03, 0); box(s, raw(222), x, y + .25, z, w, .07, d, 0); }
function crate(s, col, x, y, z, w, h, d) { for (const e of [-1, 1]) { box(s, col, x + e * (w / 2 - .012), y + h / 2, z, .024, h, d, 0); box(s, col, x, y + h / 2, z + e * (d / 2 - .012), w, h, .024, 0); box(s, col, x + e * w / 2, y + h - .03, z, .02, .035, d + .03, 0); box(s, col, x, y + h - .03, z + e * d / 2, w + .03, .035, .02, 0); } box(s, raw(44), x, y + h * .86, z, w - .05, .02, d - .05, 0); for (const k of [.36, .66]) { box(s, raw(30), x, y + h * k, z, w * .72, .035, d + .004, 0); box(s, raw(30), x, y + h * k, z, w + .004, .035, d * .66, 0); } }
// 낮은 적재함: 차체 색으로 칠한 강판 문짝, 골 셋, 경첩, 걸쇠, 밧줄 고리, 보호대. 짐은 z -.3 뒤에서 1.3 m 아래(tests/traffic-truck.mjs)
function flatbed(s, W0, L) {
  const W = .87, f = .50, r = -L + .05, lo = .80, hi = 1.22, z = (f + r) / 2, d = f - r, P = C.paint, rib = raw(150), dk = raw(40), inn = raw(118);
  box(s, raw(84), 0, lo, z, W * 2 - .06, .04, d - .06, 0); for (let i = 0; i < 8; i++) line(s, raw(46), surface((x, q) => [x, lo + .02, q], [0, 1, 0]), [[-.665 + i * .19, r + .05], [-.665 + i * .19, -1.2]], .012, .005);
  for (let i = 0; i < 7; i++) box(s, dk, 0, lo - .055, r + .2 + i * .46, W * 2 - .06, .07, .06, 0); both(S => box(s, dk, S * (W - .02), lo - .045, z, .05, .08, d, 0));
  // 문짝 단면: 바깥은 눌러 낸 골 셋, 안은 평평하다
  const h = hi - lo, out = [[0, lo + .02]]; for (let i = 0; i < 3; i++) { const y = lo + .05 + i * .115; out.push([0, y], [.016, y + .016], [.016, y + .062], [0, y + .078]); } out.push([0, hi - .035], [.012, hi - .028], [.012, hi]);
  const board = (a, b, map, ends = true) => { s.next(28); const n = out.length; for (let i = 1; i < n; i++) { const [p, q] = [out[i - 1], out[i]]; s.quad(P, map(p[0], p[1], a), map(p[0], p[1], b), map(q[0], q[1], b), map(q[0], q[1], a)); } s.next(10); const I = -.034, m = map; s.quad(P, m(.012, hi, a), m(.012, hi, b), m(I, hi, b), m(I, hi, a)); s.quad(inn, m(I, hi, a), m(I, hi, b), m(I, lo + .02, b), m(I, lo + .02, a)); if (ends) for (const [e, k] of [[a, 1], [b, 0]]) { const v = [m(0, lo + .02, e), m(0, hi, e), m(I, hi, e), m(I, lo + .02, e)]; s.quad(P, ...(k ? v : v.reverse())); } };
  both(S => { const x = S * (W - .012), map = S > 0 ? (o, y, q) => [x + o, y, -q] : (o, y, q) => [x - o, y, q], span = (a, b) => S > 0 ? board(-b, -a, map) : board(a, b, map);
    for (const [a, b] of [[r + .06, z - .03], [z + .03, f - .06]]) { span(a, b); for (const t of [.2, .8]) box(s, rib, S * (W + .004), lo + .015, a + (b - a) * t, .022, .06, .09, 0); for (const e of [a + .05, b - .05]) { box(s, rib, S * (W + .008), hi - .075, e, .02, .10, .035, 0); box(s, raw(90), S * (W + .016), hi - .115, e, .024, .03, .06, 0); } }
    for (const e of [r + .03, z, f - .03]) box(s, P, S * (W - .024), (lo + hi) / 2 + .012, e, .055, h + .05, .056, 0);
    for (let i = 0; i < 6; i++) { const q = r + .3 + i * .5; tube(s, raw(70), [[S * (W - .004), lo - .05, q - .035], [S * (W + .012), lo - .11, q], [S * (W - .004), lo - .05, q + .035]], .007, 4, 0, false); } marker(s, S, W - .002, lo - .04, .1); marker(s, S, W - .002, lo - .04, -1.95);
    for (const y of [.50, .64]) box(s, raw(170), S * (W - .06), y, -.36, .025, .075, .72, 0); for (const q of [-.6, -.12]) box(s, dk, S * (W - .085), .62, q, .03, .34, .05, 0);
    bar(s, P, [S * (W - .06), lo, f - .02], [S * (W - .06), 1.93, f - .02], .05, .05, [0, 0, 1], 0); });
  // 뒷문짝과 반사판
  board(-W + .055, W - .055, (o, y, x) => [-x, y, r - o + .014]); both(S => { box(s, rib, S * (W - .11), hi - .08, r - .012, .04, .11, .03, 0); for (const x of [.32, .62]) box(s, dk, S * x, lo + .012, r + .002, .10, .06, .03, 0); decal(s, REFLECT, surface((x, y) => [x, y, r - .002], [0, 0, -1]), rect(S * .70 - .065, S * .70 + .065, lo + .148, lo + .178), .004, 1); });
  // 앞판과 운전실 보호대
  box(s, P, 0, (lo + 1.40) / 2, f - .02, W * 2 - .14, 1.40 - lo, .035, 0); bar(s, P, [-W + .035, 1.93, f - .02], [W - .035, 1.93, f - .02], .05, .05, [0, 1, 0], 0); bar(s, P, [-W + .05, 1.42, f - .02], [W - .05, 1.42, f - .02], .045, .045, [0, 1, 0], 0); for (let i = 1; i < 8; i++) cyl(s, P, [(i / 4 - 1) * (W - .06), 1.42, f - .02], [(i / 4 - 1) * (W - .06), 1.92, f - .02], .011, 5);
  // 짐: 앞쪽에 쌓은 상자와 묶은 밧줄, 천막을 덮은 낮은 짐, 뒤에 빈 플라스틱 상자
  const y0 = lo + .02; carton(s, -.52, y0, .12, .54, .44, .60, 0, 0); carton(s, .05, y0, .12, .52, .46, .60, .02, 1); foam(s, .57, y0, .14, .46, .56);
  carton(s, -.50, y0 + .44, .13, .56, .36, .54, .04, 1); carton(s, .09, y0 + .46, .12, .50, .40, .56, -.03, 2); foam(s, .57, y0 + .29, .13, .44, .54); carton(s, -.36, y0 + .80, .16, .48, .22, .40, -.10, 2);
  for (const x of [-.66, .22]) tube(s, raw(196), [[x, hi - .1, -.27], [x, y0 + .82, -.20], [x + .01, y0 + .885, -.12], [x, y0 + .885, .36]], .008, 4, 0, false);
  { const X = lerp(-1, 1, 10), Z = lerp(-1.42, -.28, 11), H = (u, q) => 1.255 - .30 * abs(u) ** 6 - .055 * abs(sin(q * 5.1 + u * 2.3)) ** .6 - .20 * max(0, (-1.18 - q) / .24) ** 1.5 + .016 * cos(u * 11 + q * 17), at = (u, q) => [u * .80, H(u, q), q]; s.next(50); s.even.add(s.id); for (let i = 1; i < X.length; i++) for (let j = 1; j < Z.length; j++) s.quad(0x1c5a5a, at(X[i - 1], Z[j - 1]), at(X[i - 1], Z[j]), at(X[i], Z[j]), at(X[i], Z[j - 1]));
    for (const q of [-.55, -.95]) tube(s, raw(196), lerp(-1, 1, 6).map(u => [u * .82, H(u, q) + .012, q + u * .1]), .008, 4, 0, false); }
  crate(s, 0xd98a14, -.46, y0, -1.86, .50, .30, .36); crate(s, 0xd98a14, -.44, y0, -2.24, .50, .30, .36);
}
// 압축 수거차: 골이 진 적재함, 뒤가 깊게 파인 투입구, 유압 실린더와 호스, 빗금 띠, 발판, 손잡이, 작업등
function compactor(s, W0, L, zb, R, far) {
  const W = .87, f = .50, mt = raw(120), P = C.paint, G1 = 0xbcbcbc, G2 = 0x8c8c8c, e = -1.70;
  // Rolled shoulders and a shallow crown, with a continuous lip at each end.
  const section = (z, k) => {
    const ring = [[-.75, .80], [.75, .80], [.83, .83], [W, .92]];
    for (let i = 0; i <= 16; i++) {
      const a = PI * i / 16;
      ring.push([W * cos(a), 1.69 + .51 * sin(a)]);
    }
    ring.push([-W, .92], [-.83, .83]);
    return ring.map(([x, y]) => [x * k, 1.5 + (y - 1.5) * k, z]);
  };
  loft(s, P, [section(e, .96), section(e + .045, 1), section(f - .085, 1),
    section(f - .03, .978), section(f, .923)], true, 50);
  if (!far) for (const z of [e + .09, -.96, -.28, f - .12]) {
    loft(s, P, [section(z - .045, .997), section(z - .022, 1.014),
      section(z + .022, 1.014), section(z + .045, .997)], false, 45);
    s.fine.add(s.id);
  }
  both(S => {
    const panel = (col, points, depth, radius) => {
      const x = S * depth;
      prism(s, col, roundPoly(points, radius), 'x', x - .004, x + .004, .002);
    };
    panel(0x087058, [[-1.67, 1.59], [.41, 1.59], [.41, 1.34], [.12, 1.12], [-1.67, 1.12]], .89, .07);
    panel(0xc9e75b, [[-1.67, 1.105], [.14, 1.105], [.40, 1.31], [.40, 1.24], [.15, 1.04], [-1.67, 1.04]], .89, .025);
    if (far) return;
    // Three chasing arrows, raised slightly off the enamel.
    for (let i = 0; i < 3; i++) {
      const t = i * 2 * PI / 3;
      panel(raw(245), [[-.078,.073],[.018,.073],[.018,.046],[.086,.094],[.018,.144],[.018,.119],[-.052,.119]]
        .map(([a,b]) => [-.13 + S * (a * cos(t) - b * sin(t)), 1.37 + a * sin(t) + b * cos(t)]), .898, .004);
    }
  });
  // 뒤 문짝: 옆판 둘, 위 덮개, 아래 통. 가운데는 실제로 파인 투입구
  const zE = -L + .055, T = roundPoly([[e - .02, .74], [e - .02, 2.22], [e - .30, 2.24], [zE + .16, 1.98], [zE, 1.16], [zE + .04, .82], [zE + .26, .66]], [.055, .09, .16, .17, .12, .14, .12], 3);
  both(S => prism(s, P, T, 'x', S > 0 ? W - .075 : -W, S > 0 ? W : -W + .075, .015, [], 40));
  // Close the crown above the curved tank where it meets the wider tailgate.
  prism(s, P, roundPoly([[-.84, 1.69], [.84, 1.69], [.84, 2.22], [-.84, 2.22]], .09, 5),
    'z', e - .09, e - .016, .018);
  const strip = (pts, cols, w = W - .07) => { s.next(30); for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]]; s.quad(cols[i - 1] ?? cols.at(-1), [w, a[1], a[0]], [-w, a[1], a[0]], [-w, b[1], b[0]], [w, b[1], b[0]]); } };
  strip([[zE + .155, 1.90], [zE + .163, 1.98], [zE + .32, 2.115], [e - .30, 2.232], [e - .02, 2.215]], [P], W - .012); strip([[zE + .26, .665], [zE + .07, .78], [zE + .012, .90], [zE + .004, 1.07], [zE + .02, 1.10]], [G2, G1, P, raw(100)]);
  const lip = zE + .02; strip([[lip + .10, 1.08], [lip, 1.10]].reverse(), [raw(120)]);
  // 안쪽: 때가 탄 통 바닥과 압축판. 위로 갈수록 어둡다
  strip([[lip + .10, 1.08], [lip + .16, .90], [lip + .36, .84], [lip + .56, .96], [e - .10, 1.30], [e - .12, 2.18]], [raw(70), raw(58), raw(50), raw(40), raw(26)]); both(S => { s.next(10); const x = S * (W - .078), v = [[x, 1.09, lip - .005], [x, .84, lip + .30], [x, .96, e - .10], [x, 2.2, e - .10], [x, 2.05, zE + .24], [x, 1.90, zE + .15]]; for (let i = 2; i < 6; i++) S > 0 ? s.tri(raw(52), v[0], v[i - 1], v[i]) : s.tri(raw(52), v[0], v[i], v[i - 1]); });
  bar(s, raw(96), [0, 2.02, zE + .34], [0, 1.52, zE + .46], 1.52, .05, [0, 0, 1], 0); bar(s, raw(112), [0, 1.53, zE + .45], [0, 1.24, zE + .27], 1.52, .06, [0, 0, 1], 0); for (const x of [-.5, 0, .5]) bar(s, raw(78), [x, 2.0, zE + .30], [x, 1.52, zE + .41], .06, .05, [0, 0, 1], 0); both(S => cyl(s, raw(120), [S * .27, 2.06, zE + .30], [S * .27, 1.56, zE + .38], .024, 8));
  // The collection loader supplies the actual cargo, including an empty hopper.
  const rear = surface((x, y) => [x, y, zE + (y < .9 ? (.9 - y) * .5 : 0) + .010], [0, 0, -1]); hazard(s, rear, -.60, .60, .925, 1.03, 8, .7);
  both(S => {
    // 옆 유압 실린더와 호스
    const X = S * (W + .045); cyl(s, raw(56), [X, 2.02, e + .46], [X, 1.62, e - .10], .042, 10); cyl(s, C.chrome, [X, 1.62, e - .10], [X, 1.30, e - .52], .024, 8); for (const [y, z] of [[2.03, e + .47], [1.29, e - .53]]) { box(s, mt, S * (W + .012), y, z, .05, .13, .13, 0); cyl(s, raw(90), [S * W, y, z], [S * (W + .095), y, z], .030, 8); }
    tube(s, raw(26), [[X, 1.93, e + .42], [S * (W + .075), 1.80, e + .50], [S * (W + .035), 1.30, e + .22], [S * (W + .03), .98, e + .16]], .013, 4, .1, false); tube(s, raw(26), [[X, 1.64, e - .03], [S * (W + .06), 1.52, e + .16], [S * (W + .03), 1.02, e + .10]], .013, 4, .1, false);
    // 손잡이, 등, 옆 발판
    for (const y of [1.12, 1.50]) tube(s, YELLOW, [[S * W, y, e - .16], [S * (W + .06), y, e - .16]].concat(y > 1.2 ? [[S * (W + .06), y - .36, e - .16]] : []), .013, 5, 0, false);
    box(s, C.black, S * .735, .93, zE - .002, .19, .32, .05, 0); box(s, C.red, S * .735, 1.02, zE - .027, .15, .11, .02, 0); box(s, C.amber, S * .735, .91, zE - .027, .15, .07, .02, 0); box(s, raw(226), S * .735, .825, zE - .027, .15, .05, .02, 0);
    box(s, raw(84), S * .66, .40, zE + .12, .42, .03, .30, 0); for (const z of [.02, .11, .20]) box(s, raw(130), S * .66, .418, zE + z, .40, .010, .03, 0); { const q = surface((x, y) => [x, y, zE - .032], [0, 0, -1]); decal(s, YELLOW, q, rect(S * .66 - .20, S * .66 + .20, .388, .412), .003, 1); } bar(s, mt, [S * .54, .41, zE + .20], [S * .54, .72, zE + .32], .04, .04, [0, 0, 1], 0); bar(s, mt, [S * .78, .41, zE + .20], [S * .78, .72, zE + .32], .04, .04, [0, 0, 1], 0);
    box(s, raw(56), S * (W - .06), .63, -.24, .16, .26, .86, 0); for (const z of [-.50, .02]) box(s, raw(140), S * (W + .024), .68, z, .02, .03, .08, 0); marker(s, S, W + .004, .86, .3); marker(s, S, W + .004, .86, -1.3); archLip(s, S, W - .02, R, zb, R + .08, ink(40), 25, 155, .05, .02);
    // 황색 경광등(둥근 갓)과 작업등
    cyl(s, raw(34), [S * .60, 2.20, e - .16], [S * .60, 2.26, e - .16], .075, 10); lathe(s, 0xe08a12, [S * .60, 2.26, e - .16], [0, 1, 0], [[0, .062], [.07, .060], [.10, .04], [.11, 0]], 10, 50); box(s, raw(30), S * .36, 1.955, zE + .115, .15, .075, .06, 0); box(s, raw(224), S * .36, 1.953, zE + .085, .12, .05, .01, 0);
  });
  both(S => {
    // Curved handrail and a recessed work light on each side.
    const rim = roundPoly([[e - .08, .84], [e - .08, 1.91], [e - .25, 2.04],
      [zE + .24, 1.90], [zE + .10, 1.13], [zE + .19, .87]], .095, 4);
    const x0 = S * W;
    if (!far) prism(s, raw(220), rim, 'x', x0 - .014, x0 + .014, .009);
    const x = S * .80;
    tube(s, raw(210), [[x,1.15,-2.49],[x,1.15,-2.58],[x,1.19,-2.63],[x,1.76,-2.56],
      [x,1.81,-2.50],[x,1.81,-2.39]], .023, 10, .06);
    box(s, raw(42), S * .60, 2.007, -2.29, .31, .12, .12, .035);
    box(s, 0xffedb3, S * .60, 2.007, -2.353, .25, .078, .025, .012);
    for (let i = 0; i < 3; i++) box(s, raw(60), S * .72, .645, -.35 + i * .14, .33, .03, .086, .01);
  });
  // 오른쪽 조작함
  box(s, raw(170), -(W + .03), 1.42, e - .30, .06, .20, .15, 0); for (const y of [1.46, 1.40]) box(s, y > 1.42 ? YELLOW : raw(30), -(W + .066), y, e - .30, .015, .03, .03, 0);
}
