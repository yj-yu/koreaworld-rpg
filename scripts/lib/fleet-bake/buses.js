// 저상 셔틀버스(시내버스 원경의 원본이기도 하다)와 고속버스. 일반형 모양, 상표 없음.
// 치수: 셔틀 10.995 x 2.49 x 3.31 m, 축거 5.4 m, 바퀴 반지름 .478 m. 고속버스 11.9 x 2.38 x 3.45 m, 축거 7.3 m, 바퀴 반지름 .52 m.
import {
  PI, C, raw, tone, solid, box, bar, tube, lathe, cyl, prism, roundPoly, rect, circle, inset, surface, patch, decal, bead, line, both, lerp, uniq, wheel, glassTone, mix,
} from './kit.js';
import { mirrorArm, marker, mudflap } from './trucks.js';
import { archLip } from './light-truck.js';
const { sin, cos, max, min, abs, sqrt, sign, hypot } = Math;
const clamp = t => max(0, min(1, t)), sym = a => uniq([...a.map(v => -v), ...a]);
const arcs = (W, c, n = 7) => lerp(0, PI / 2, n).map(t => 1 - c / W + c / W * sin(t));
// 셔틀 유리: 교통 셰이더가 버스 창(밤에 켜지는 실내등)으로 읽는 청록색 범위 안에서 위아래 밝기만 바꾼다
const busGlass = (y0, y1) => (x, y) => mix(0x37586a, 0x47707d, clamp((y - y0) / (y1 - y0)) ** 1.4 * (.8 + .2 * cos(x * 1.7)));

// 몸통: 옆벽, 둥근 앞뒤 모서리, 둥근 지붕선을 한 물체로 만들고 앞, 뒤, 옆 곡면을 돌려준다
function body(s, B) {
  const { W, F, H, sill, axles, R, paint, gates = [], rr = .2, c = .26, cr = .2, bow = .05, zf, zb, tumble = .03, belt = 1.3, rows = [], arch = .07 } = B;
  const roll = y => { const k = clamp((y - (H - rr)) / rr); return 1 - sqrt(1 - k * k); }, w = y => W - tumble * clamp((y - belt) / (H - rr - belt)) - rr * roll(y);
  const plan = (x, y, z) => { const W0 = w(y), X = min(abs(x), W0), t = clamp((X - (W0 - c)) / c); return z(y) - rr * .8 * roll(y) - bow * (X / W0) ** 2 - cr * (1 - sqrt(max(0, 1 - t * t))); };
  const end = (y, z) => z(y) - rr * .8 * roll(y) - bow - cr;
  const front = surface((u, y) => [u * w(y), y, plan(u * w(y), y, zf)], [0, .05, 1]), rear = surface((u, y) => [-u * w(y), y, -plan(u * w(y), y, zb)], [0, .05, -1]);
  const side = S => surface((z, y) => [S * w(y), y, z], [S, .02, 0]);
  const top = [0, .3, .55, .76, .92, 1].map(k => H - rr + rr * k), gy = gates.flatMap(g => [g[2], g[3]]), ym = 1.14;
  const ys = uniq([ym, belt, ...rows, ...gy.filter(y => y > ym), ...lerp(belt, H - rr, 4), ...top]), us = sym([0, .3, .6, ...arcs(W, c)]), y0 = uniq([sill, ...lerp(sill, ym, 4)]);
  s.next(46);
  patch(s, (u, y) => paint(F, y), front, us, uniq([...y0, ...ys])); patch(s, (u, y) => paint(-F, y), rear, us, uniq([...y0, ...ys]));
  const r = R + arch, low = z => { for (const a of axles) { const d = abs(z - a); if (d < r) return R + sqrt(max(0, r * r - d * d)); } return sill; };
  for (const S of [-1, 1]) {
    const G = S < 0 ? gates : [], on = side(S), za = -end(ym, zb), zc = end(ym, zf), cuts = [za, zc, ...(B.cuts || []), ...G.flatMap(g => [g[0], g[1]])]; for (const a of axles) for (const t of lerp(0, PI, 14)) cuts.push(a + r * cos(t));
    for (let z = za + .8; z < zc - .4; z += .9) cuts.push(z);
    const zs = uniq(cuts.filter(z => z >= za && z <= zc)), Z = (z, y) => z === zs[0] ? -end(y, zb) : z === zs.at(-1) ? end(y, zf) : z, q = (k, a, b, d, e) => S > 0 ? s.quad(k, b, a, e, d) : s.quad(k, a, b, d, e);
    for (let i = 1; i < zs.length; i++) {
      const a = zs[i - 1], b = zs[i], m = (a + b) / 2, g = G.find(v => m > v[0] && m < v[1]), P = (z, y) => on(Z(z, y), y);
      if (!g) q(paint(m, .7), P(a, low(a)), P(b, low(b)), P(b, ym), P(a, ym));
      for (let j = 1; j < ys.length; j++) { const h = (ys[j - 1] + ys[j]) / 2; if (g && h < g[3]) continue; q(paint(m, h), P(a, ys[j - 1]), P(b, ys[j - 1]), P(b, ys[j]), P(a, ys[j])); }
    }
  }
  // 지붕: 가운데가 조금 높은 면
  const xs = us.map(u => u * w(H)), cz = x => .02 * (1 - (x / w(H)) ** 2); for (let i = 1; i < xs.length; i++) { const [a, b] = [xs[i - 1], xs[i]], L = (x, k) => [x, H + (k === 0 || k === 5 ? 0 : cz(x)), k === 0 ? -plan(x, H, zb) : k === 5 ? plan(x, H, zf) : lerp(-F + .6, F - .6, 3)[k - 1]]; for (let k = 1; k < 6; k++) { const col = paint(L(a, k)[2] / 2 + L(a, k - 1)[2] / 2, H); s.quad(col, L(a, k - 1), L(a, k), L(b, k), L(b, k - 1)); } }
  return { front, rear, side, w, zf, zb, end, low, plan };
}
// 옆 창 한 칸: 유리와 고무 테두리, 위쪽 미닫이 창 틀
function sideWindow(s, on, a, b, y0, y1, glass, { slide = false, r = .07 } = {}) {
  const q = rect(a, b, y0, y1, r); decal(s, glass, on, q, .007, .4); bead(s, C.black, on, q, .018, .012, true, .004);
  if (slide) { const y = y0 + (y1 - y0) * .62; line(s, C.black, on, [[a + .015, y], [b - .015, y]], .024, .012); line(s, C.black, on, [[(a + b) / 2, y], [(a + b) / 2, y1 - .015]], .02, .012); }
}
const lampPod = (s, on, poly, z, S, parts) => { decal(s, C.black, on, poly, .006, .05); bead(s, raw(120), on, poly, S * .012, .012); for (const [col, x, y, w, h] of parts) { box(s, C.black, S * x, y, z - sign(z) * .028, w + .024, h + .024, .05, .006); box(s, col, S * x, y, z - sign(z) * .02, w, h, .04, .006); } };
function wipers(s, on, y, u, len, up = .16) { for (const S of [-1, 1]) { const a = on(S * u, y, .015), b = on(S * u - S * len, y + up, .03), m = on(S * u - S * len * .55, y + up * .55 + .03, .05); cyl(s, C.black, on(S * u, y, 0), on(S * u, y, .045), .022, 8); bar(s, C.black, on(S * u, y, .04), m, .018); bar(s, C.black, m, b, .014); bar(s, C.black, on(S * u - S * .12, y + .035, .02), on(S * u - S * (len + .1), y + up + .02, .02), .012, .03); } }
// 바퀴 집: 안쪽 벽과 둥근 천장
function wheelWell(s, S, W, z, y, r) { const x0 = S * (W - .01), x1 = S * (W - .58), A = lerp(0, PI, 14).map(a => [y + r * sin(a), z + r * cos(a)]); s.next(50); for (let i = 1; i < A.length; i++) { const [a, b] = [A[i - 1], A[i]]; const q = (...v) => s.quad(C.void, ...(S < 0 ? v : v.reverse())); q([x0, ...a], [x0, ...b], [x1, ...b], [x1, ...a]); q([x1, a[0], a[1]], [x1, b[0], b[1]], [x1, .36, b[1]], [x1, .36, a[1]]); } }
function underbody(s, F, sill, W, axles) { prism(s, C.dark, rect(-.62, .62, -F + .3, F - .3), 'y', sill - .03, sill + .02, .01); for (const z of axles) { cyl(s, C.frame, [-W + .2, .46, z], [W - .2, .46, z], .08, 10); box(s, C.frame, 0, .42, z, .4, .24, .34, .06); for (const S of [-1, 1]) wheelWell(s, S, W, z, .50, .575); } }
function seat(s, x, y, z, w, col) { box(s, raw(60), x, y - .02, z, w, .05, .42, .015); box(s, col, x, y + .035, z + .01, w - .02, .08, .42, .03); s.at([x, y + .36, z - .2], [-.14, 0, 0], q => { box(q, raw(60), 0, 0, -.035, w, .62, .03, .01); box(q, col, 0, 0, 0, w - .02, .62, .07, .03); tube(q, 0xd9b13c, [[-w * .3, .30, 0], [-w * .3, .36, 0], [w * .3, .36, 0], [w * .3, .30, 0]], .012, 6, .03); }); cyl(s, raw(120), [x, y - .3, z], [x, y - .04, z], .03, 8); }

export function shuttle(g, spec, finish, { part, seatList, gates, sill, lintel, share, city = false, fine = false }) {
  const W = 1.245, F = 5.4975, H = 3.10, R = .478, FA = F - 2.36, RA = FA - 5.4, SILL = .34, BLUE = -2.05, slots = seatList('shuttle', spec, H, W, 5); g.userData.wheelContact = { front: FA, rear: RA, track: 2.08 };
  // city: 시내버스 고정밀판(scripts/bake-city-bus.mjs). 단색 도장, 실내 없음, 행선 LED 셋. 셰이더가 글자를 쓰는 자리에 맞춘다
  const blue = city ? C.paint : 0x2f4f9a, P = C.paint, led = 0x00ff00, s = solid(), inn = solid(), W0 = 1.38, W1 = 2.42, B1 = 2.56;
  const skin = body(s, { W, F, H, sill: SILL, axles: [FA, RA], R, tumble: .012, belt: W0, rows: [B1, 2.66, 2.9], cuts: [BLUE], paint: z => z < BLUE ? blue : P, gates: gates.map(([a, b]) => [a, b, SILL, lintel]), c: .24, cr: .17, bow: .035, rr: .17,
    zf: y => F - .002 - .085 * clamp((y - 1.16) / 1.5) ** 1.3, zb: y => F - .002 - .05 * clamp((y - 1.5) / 1.4) });
  const { front, rear } = skin, za = -F + .30, zc = F - .30, glass = busGlass(W0, W1);
  both(S => {
    const on = skin.side(S), G = S < 0 ? gates : [], spans = S < 0 ? [[za, gates[1][0] - .03], [gates[1][1] + .03, gates[0][0] - .03], [gates[0][1] + .03, zc]] : [[za, zc]];
    // 창 띠: 검은 바탕 위에 둥근 창 여러 칸
    for (const [a, b] of spans) {
      if (b - a < .12) continue; decal(s, raw(20), on, rect(a, b, W0 - .06, B1, b - a > .6 ? .05 : 0), .003, .45);
      const n = max(1, Math.round((b - a) / 1.32)), k = (b - a) / n; if (b - a > .3) for (let i = 0; i < n; i++) sideWindow(s, on, a + i * k + .035, a + (i + 1) * k - .035, W0, W1, glass, { slide: k > .9 });
    }
    // 허리 몰딩, 아래 판 이음과 점검 문, 옆 표시등
    for (const [a, b] of spans) { line(s, tone(raw(70), 1), on, [[a, 1.27], [b, 1.27]], .022, .005); line(s, raw(110), on, [[a, 2.80], [b, 2.80]], .02, .008); for (const [u, v] of [[-9, RA - .55], [RA + .55, FA - .55], [FA + .55, 9]]) { const p = max(a, u), q = min(b, v); if (q - p > .1) line(s, raw(46), on, [[p, SILL + .025], [q, SILL + .025]], .05, .004); } }
    const flap = (a, b, y0 = .46, y1 = 1.16) => { bead(s, raw(96), on, rect(a, b, y0, y1, .03), .008, .003); box(s, C.black, S * (W + .001), y1 - .07, (a + b) / 2, .008, .03, .09, 0); };
    if (S > 0) { flap(-1.45, -.35); flap(-.30, .80); flap(.85, 1.95); flap(4.0, 4.8, .46, 1.0); } else { flap(1.05, 2.2); flap(-1.55, -.75); }
    flap(-4.9, -3.95, .56, 1.16); for (let i = 0; i < 6; i++) line(s, tone(raw(30), 1), on, [[-4.72, .68 + i * .07], [-4.05, .68 + i * .07]], .03, .004);
    for (const z of [-4.98, -1.6, .15, 2.3]) if (!G.some(([a, b]) => z > a - .1 && z < b + .1)) marker(s, S, W, .40 + .02, z);
    for (const a of [FA, RA]) archLip(s, S, W - .002, R, a, .546, raw(40), 3, 177, .05, .008);
    wheel(s, S * 1.04, R, FA, .28, S, 'front', { rim: raw(186), n: fine ? 28 : 16 }); wheel(s, S * .99, R, RA, .50, S, 'rear', { rim: raw(186), n: fine ? 28 : 16 }); mudflap(s, S, .98, .36, RA - .62, .48, .34);
    // 큰 거울: 지붕 앞 모서리에서 앞으로 내민 팔
    tube(s, C.black, [[S * 1.06, 2.78, F - .22], [S * 1.24, 2.80, F + .06], [S * 1.36, 2.76, F + .24], [S * 1.36, 2.62, F + .28]], .02, 8, .1); box(s, C.black, S * 1.36, 2.38, F + .28, .20, .42, .09, .035); box(s, raw(170), S * 1.36, 2.40, F + .232, .165, .34, .012, .01); box(s, C.black, S * 1.36, 2.12, F + .28, .17, .12, .09, .03);
    // 앞뒤 등: 유리는 셰이더가 빛을 그리는 평평한 자리(|z| = 5.4975)에 둔다
    const m = q => q.map(([u, y]) => [S * u, y]);
    lampPod(s, front, m(roundPoly([[.54, .66], [.90, .64], [.965, .74], [.965, 1.06], [.86, 1.10], [.60, 1.0]], .05)), F, S, [[C.lamp, .80, .86, .17, .15], [C.lamp, 1.0, .88, .15, .15], [C.amber, .94, .745, .28, .03], [C.lamp, .90, .685, .30, .04]]);
    lampPod(s, rear, m(roundPoly([[-.965, .60], [-.70, .60], [-.70, 1.30], [-.965, 1.30]], .04)), -F, S, [[C.red, 1.03, 1.04, .22, .25], [C.amber, 1.03, .82, .22, .11], [raw(226), 1.03, .70, .22, .07]]);
    box(s, C.red, S * .92, 2.90, -F + .03, .14, .04, .03, .008); box(s, C.amber, S * .92, 2.93, F - .10, .14, .035, .03, .008);
  });
  // 앞유리와 행선 표시
  { const q = roundPoly([[-.93, 1.24], [.93, 1.24], [.955, 1.45], [.955, 2.86], [-.955, 2.86], [-.955, 1.45]], [.09, .09, .1, .1, .1, .1], 5); decal(s, raw(16), front, q, .005, .06); const v = roundPoly([[-.90, 1.29], [.90, 1.29], [.925, 1.47], [.925, 2.50], [-.925, 2.50], [-.925, 1.47]], [.08, .08, .1, .05, .05, .1], 5); decal(s, busGlass(1.29, 2.5), front, v, .009, .06); bead(s, C.black, front, q, .012, .014); line(s, C.black, front, [[0, 1.30], [0, 2.49]], .012, .011); }
  box(s, C.black, 0, 2.66, F - .105, 1.76, .23, .05, .01); if (city) both(S => { box(s, C.black, S * (W - .012), 2.615, 2.675, .05, .25, 1.66, .01); box(s, led, S * (W + .012), 2.615, 2.675, .01, .19, 1.57, 0); }), box(s, C.black, 0, 2.69, -F + .055, 1.76, .23, .05, .01), box(s, led, 0, 2.69, -F + .027, 1.7, .17, .02, 0);
  box(s, city ? led : 0xf2a516, 0, 2.66, F - .080, 1.7, .17, .02, 0); wipers(s, front, 1.22, .62, .50);
  // 앞 아래: 흡기 그릴, 범퍼 갈라짐, 안개등, 견인 고리 덮개, 번호판
  { const q = roundPoly([[-.46, .88], [.46, .88], [.44, 1.02], [-.44, 1.02]], .03); decal(s, C.void, front, q, .004, .1); bead(s, raw(130), front, q, .012, .012); for (const y of [.925, .97]) line(s, raw(80), front, [[-.42, y], [.42, y]], .012, .01); line(s, raw(80), front, [[-.985, .665], [.985, .665]], .01, .003);
    const l = roundPoly([[-.50, .40], [.50, .40], [.46, .50], [-.46, .50]], .03); decal(s, C.void, front, l, .004, .1); bead(s, C.black, front, l, .014, .010); line(s, C.black, front, [[-.99, SILL + .02], [.99, SILL + .02]], .05, .006); both(S => { const f = circle(S * .72, .50, .042, 14).map(([a, b]) => [a, b]); decal(s, C.black, front, circle(S * .72, .50, .058, 14), .004, .1); decal(s, raw(210), front, f, .008, .1); }); box(s, raw(226), 0, .585, F + .004, .42, .10, .012, .003); box(s, raw(60), 0, .585, F + .009, .32, .04, .006, 0); }
  // 뒤: 창, 엔진 덮개 흡기, 범퍼, 번호판, 높은 정지등
  { const q = rect(-.80, .80, 1.68, 2.52, .10); decal(s, raw(18), rear, q, .005, .1); decal(s, busGlass(1.7, 2.5), rear, inset(q, .03), .009, .1); bead(s, C.black, rear, q, .02, .014); const e = rect(-.62, .62, .66, 1.52, .04); bead(s, raw(40), rear, e, .010, .004); for (let i = 0; i < 8; i++) { const y = .98 + i * .062; line(s, raw(22), rear, [[-.52, y], [.52, y]], .04, .004); line(s, raw(60), rear, [[-.52, y + .024], [.52, y + .024]], .012, .012); }
    line(s, raw(40), rear, [[-.985, .56], [.985, .56]], .012, .003); line(s, C.black, rear, [[-.99, SILL + .03], [.99, SILL + .03]], .07, .006); box(s, raw(226), 0, .80, -F - .008, .42, .12, .016, .003); box(s, raw(60), 0, .80, -F - .017, .32, .05, .004, 0); box(s, C.red, 0, city ? 2.86 : 2.62, -F + (city ? .05 : .02), .46, .035, .03, .006); box(s, C.black, 0, .73, -F - .004, .14, .03, .02, 0); }
  // 지붕: 냉방기, 환기창, 앞쪽 상자, 이음 보강
  { const y = H + .10; prism(s, raw(222), roundPoly([[-.95, 0], [.95, 0], [.86, .21], [-.86, .21]], [.02, .02, .06, .06]).map(([a, b]) => [a, b + H]), 'z', -1.95, 1.75, .05); both(S => { for (let i = 0; i < 14; i++) box(s, raw(60), S * .905, y, -1.55 + i * .22, .05, .11, .13, 0); }); if (!city) for (const z of [-1.4, -.6, .2, 1.0]) both(S => { cyl(s, raw(60), [S * .42, H + .19, z], [S * .42, H + .213, z], .24, 18); cyl(s, raw(120), [S * .42, H + .20, z], [S * .42, H + .218, z], .06, 10); for (let i = 0; i < 3; i++) { const a = i * PI / 3; bar(s, raw(110), [S * .42 - .23 * cos(a), H + .215, z - .23 * sin(a)], [S * .42 + .23 * cos(a), H + .215, z + .23 * sin(a)], .012); } });
    box(s, raw(205), 0, H + .045, 2.75, .86, .07, .86, .025); box(s, raw(120), 0, H + .085, 2.75, .66, .02, .66, .008); box(s, raw(205), 0, H + .045, -3.6, .86, .07, .86, .025); both(S => { for (const z of [3.5, -2.6, -4.4]) box(s, raw(190), 0, H + .018, z, 1.9, .012, .05, .004); }); }
  underbody(s, F, SILL + .05, W, [FA, RA]); share(part(g, 'body', s));
  // 앞뒤 문: 두 짝, 긴 유리, 고무, 손잡이. 안쪽 발판과 노란 손잡이 봉
  gates.forEach(([a, b], gate) => {
    const m = (a + b) / 2; for (const side of [-1, 1]) {
      const d = solid(), hinge = side < 0 ? a : b, z = (hinge + m) / 2, w = abs(m - hinge); box(d, raw(34), -W + .021, (sill + lintel) / 2, z, .046, lintel - sill - .01, w - .008, .008);
      const on = surface((zz, y) => [-W - .002, y, zz], [-1, 0, 0]), q = rect(z - w / 2 + .045, z + w / 2 - .045, sill + .12, lintel - .10, .05); decal(d, busGlass(sill, lintel), on, q, .003, .5); bead(d, C.black, on, q, .014, .007); line(d, raw(34), on, [[z - w / 2 + .05, 1.18], [z + w / 2 - .05, 1.18]], .05, .006); cyl(d, 0xd9b13c, [-W + .07, 1.0, z + side * w * .3], [-W + .07, 1.7, z + side * w * .3], .014, 8);
      share(part(g, 'bus-door-' + gate + '-' + side, d, [-W, sill, hinge]));
    }
    if (city) return; box(inn, raw(110), -W + .24, .40, m, .44, .05, b - a, .008); box(inn, 0xd9b13c, -W + .05, .428, m, .05, .012, b - a - .04, 0); both(S => tube(inn, 0xd9b13c, [[-W + .30, .45, m + S * (b - a) * .46], [-W + .30, 1.25, m + S * (b - a) * .46], [-W + .30, 2.5, m + S * (b - a) * .46]], .017, 8, 0));
  });
  if (fine) cityFittings(s2 => share(part(g, 'fittings', s2)), skin, { W, F, H, FA, RA, W0, W1, gates, sill, lintel });
  if (city) return slots;
  box(inn, raw(86), 0, .43, -.13, 1.30, .05, 2 * F - .7, .01); box(inn, raw(205), 0, 2.72, 0, 2.2, .03, 2 * F - .8, .01); both(S => { if (S > 0) box(inn, raw(180), W - .06, 1.24, 0, .02, .24, 2 * F - .8, 0); tube(inn, 0xd9b13c, [[S * .5, 2.32, -F + .9], [S * .5, 2.32, F - 1.6]], .016, 8, 0); for (let i = 0; i < 9; i++) { const z = -4.2 + i * .85; cyl(inn, raw(120), [S * .5, 2.32, z], [S * .5, 2.2, z], .006, 5); tube(inn, raw(226), circle(0, 2.14, .06, 10).map(([p, q]) => [S * .5, q, z + p]).concat([[S * .5, 2.14, z + .06]]), .008, 5, 0); } });
  slots.forEach(([x, y, z], i) => seat(inn, x, y - .05, z, .46, i ? 0x3f6f9c : raw(52)));
  { const [x, y, z] = slots[0]; box(inn, raw(44), x, .98, F - .52, 1.05, .5, .34, .06); inn.at([x, 1.20, z + .46], [-.6, 0, 0], q => { const c = circle(0, 0, .23, 18).map(([a, b]) => [a, b, 0]); tube(q, C.black, [...c, c[0]], .016, 6, 0, false); for (const a of [.4, 2.74, 4.71]) bar(q, raw(36), [0, 0, -.02], [.22 * cos(a), .22 * sin(a), 0], .03, .014); cyl(q, raw(30), [0, 0, -.3], [0, 0, 0], .035, 8); }); }
  part(g, 'shuttle-interior', inn); return slots;
}

// 시내버스 디테일 버전에만 다는 부품. 몸통과 치수, 색, 행선판 자리는 일반 버전과 같다
function cityFittings(add, { front, rear, side }, { W, F, H, FA, RA, W0, W1, gates, sill, lintel }) {
  const s = solid();
  both(S => {
    const on = side(S), G = S < 0 ? gates : [], free = (a, b) => !G.some(g => b > g[0] - .04 && a < g[1] + .04);
    // 옆: 빗물받이, 판 고정 나사, 점검 문 경첩과 잠금쇠, 창 손잡이
    for (const [a, b] of S < 0 ? [[-F + .5, gates[1][0] - .1], [gates[1][1] + .1, gates[0][0] - .1]] : [[-F + .5, F - .5]]) box(s, raw(196), S * (W - .012), 2.86, (a + b) / 2, .04, .022, b - a, .006);
    for (let z = -4.8; z < 4.9; z += .3) if (free(z, z) && min(abs(z - FA), abs(z - RA)) > .62) decal(s, raw(150), on, circle(z, 1.215, .009, 6), .003, .5);
    for (const [a, b] of S > 0 ? [[-1.45, -.35], [-.30, .80], [.85, 1.95]] : [[1.05, 2.2], [-1.55, -.75]]) for (const k of [.2, .8]) cyl(s, raw(96), [S * (W + .004), .47, a + (b - a) * k - .05], [S * (W + .004), .47, a + (b - a) * k + .05], .010, 8);
    { const n = 8, za = -F + .30, k = (2 * F - .60) / n; if (S > 0) for (let i = 0; i < n; i++) { const z = za + (i + .5) * k, y = W0 + (W1 - W0) * .62 + .05; for (const d of [-.05, .05]) box(s, raw(70), S * (W + .008), y, z + d, .014, .07, .022, .004); } }
    // 앞 등: 크롬 테와 렌즈 고리, 방향등 가름선. 뒤 등: 둥근 반사판과 칸막이
    for (const [x, y, r] of [[.80, .86, .056], [1.0, .88, .052]]) lathe(s, raw(150), [S * x, y, F - .001], [0, 0, 1], [[0, r + .014], [.008, r + .010], [.004, r], [.002, r - .004]], 24);
    for (const [x, y, r] of [[1.03, 1.09, .044], [1.03, .985, .044]]) lathe(s, 0x8e141a, [S * x, y, -F - .001], [0, 0, -1], [[0, r + .010], [.008, r + .006], [.004, r - .004], [.007, r * .5], [.007, 0]], 22);
    lathe(s, raw(150), front(S * .72, .50, .002), [0, 0, 1], [[0, .058], [.012, .054], [.008, .044]], 24);
    // 거울: 지붕 받침, 관절, 볼록 거울 테와 뒤 덮개 이음
    cyl(s, raw(60), [S * 1.06, 2.74, F - .22], [S * 1.06, 2.83, F - .22], .036, 14); cyl(s, raw(46), [S * 1.36, 2.585, F + .28], [S * 1.36, 2.645, F + .28], .030, 14);
    cyl(s, raw(46), [S * 1.36, 2.165, F + .28], [S * 1.36, 2.19, F + .28], .026, 12); box(s, raw(150), S * 1.36, 2.12, F + .233, .13, .085, .010, .006); box(s, raw(70), S * 1.36, 2.38, F + .327, .13, .30, .008, .006);
    // 앞유리 와이퍼 두 번째 마디와 축 덮개
    lathe(s, raw(40), front(S * .62, 1.22, .004), [0, .1, 1], [[0, .036], [.022, .032], [.034, .018], [.036, 0]], 16); bar(s, raw(52), front(S * .58, 1.25, .050), front(S * .36, 1.335, .058), .010);
    // 지붕: 냉방기 송풍구와 옆 손잡이
    lathe(s, raw(70), [S * .42, H + .205, -.95], [0, 1, 0], [[0, .27], [.03, .265], [.03, .235], [.012, .225]], 28); lathe(s, raw(70), [S * .42, H + .205, .55], [0, 1, 0], [[0, .27], [.03, .265], [.03, .235], [.012, .225]], 28);
    for (const z of [-.95, .55]) for (let i = 0; i < 6; i++) { const t = i * PI / 3; bar(s, raw(96), [S * .42, H + .222, z], [S * .42 + .23 * cos(t), H + .222, z + .23 * sin(t)], .012, .010); }
    // 견인 고리 덮개
    decal(s, raw(120), front, circle(S * .42, .585, .028, 14), .004, .2); decal(s, raw(120), rear, circle(S * .42, .46, .028, 14), .004, .2);
  });
  // 앞 그릴 세로 살, 범퍼 흡기 그물, 번호판 틀과 볼트
  for (let i = 0; i < 11; i++) { const x = -.40 + i * .08; line(s, raw(84), front, [[x, .89], [x, 1.01]], .008, .012); } for (const y of [.43, .465]) line(s, raw(60), front, [[-.45, y], [.45, y]], .010, .008);
  for (let i = 0; i < 9; i++) { const x = -.40 + i * .1; line(s, raw(60), front, [[x, .405], [x, .495]], .008, .008); }
  // 뒤: 엔진 덮개 경첩과 손잡이, 배기관, 번호판 등
  for (const x of [-.44, .44]) { cyl(s, raw(70), rear(x - .06, 1.535, .012), rear(x + .06, 1.535, .012), .014, 10); } box(s, raw(60), 0, .71, -F - .012, .18, .035, .022, .008); tube(s, raw(110), [[-.78, .30, -F + .35], [-.78, .29, -F + .10], [-.80, .28, -F - .015]], .042, 16, .06); lathe(s, raw(24), [-.80, .28, -F - .017], [0, 0, -1], [[0, .032], [.001, 0]], 16);
  for (const x of [-.12, .12]) box(s, raw(200), x, .885, -F - .014, .07, .022, .026, .006);
  // 문: 가운데 고무, 위 덮개, 바깥 손잡이, 발판 끝, 문 위 카메라
  for (const [a, b] of gates) {
    const z = (a + b) / 2; for (const d of [-.012, .012]) cyl(s, raw(26), [-W - .004, sill + .03, z + d], [-W - .004, lintel - .03, z + d], .011, 10); box(s, raw(40), -W - .006, lintel + .012, z, .022, .035, b - a + .04, .008); box(s, raw(150), -W - .002, sill - .012, z, .03, .022, b - a - .02, .006);
    for (const d of [-.09, .09]) tube(s, raw(120), [[-W - .004, 1.28, z + d], [-W - .032, 1.32, z + d], [-W - .032, 1.72, z + d], [-W - .004, 1.76, z + d]], .009, 8, .02); lathe(s, raw(34), [-W + .002, 2.71, b + .10], [-1, -.3, 0], [[0, .045], [.03, .042], [.048, .026], [.052, 0]], 16);
  }
  // 지붕 환기창 손잡이와 안테나
  box(s, raw(150), 0, H + .11, 2.75, .30, .025, .03, .008); lathe(s, raw(60), [.5, H + .01, 4.25], [0, 1, 0], [[0, .05], [.02, .045], [.05, .02], [.06, 0]], 14); cyl(s, raw(40), [.5, H + .05, 4.25], [.5, H + .30, 4.12], .006, 6);
  add(s);
}

export function coach(g, { part }) {
  const W = 1.205, F = 5.94, H = 3.45, R = .52, FA = 4.0, RA = -2.95, SILL = .36, P = C.paint, s = solid(), door = [4.68, 5.42]; g.userData.wheelContact = { front: FA, rear: RA, track: 2.0 };
  const slope = (y, a, b, k) => k * clamp((y - a) / (b - a)) ** 1.35, Y0 = 1.72, Y1 = 2.92;
  const skin = body(s, { W, F, H, sill: SILL, axles: [FA, RA], R, belt: 1.62, rows: [1.4], tumble: .035, paint: () => P, c: .28, cr: .22, bow: .08, rr: .22, zf: y => F - .01 - slope(y, 1.05, 3.3, .46), zb: y => F - .01 - slope(y, 1.4, 3.3, .20) });
  const { front, rear } = skin, za = -F + .42, zc = F - .55, glass = glassTone(Y0, Y1, 88, 26);
  both(S => {
    const on = skin.side(S); decal(s, raw(18), on, roundPoly([[za + .10, Y0 - .06], [zc - .02, Y0 - .06], [zc - .30, Y1 + .06], [za + .16, Y1 + .06]], [.12, .04, .04, .12]), .004, .45);
    const n = 7, a = za + .22, b = 4.42, k = (b - a) / n; for (let i = 0; i < n; i++) sideWindow(s, on, a + i * k + .02, a + (i + 1) * k - .02, Y0, Y1, glass, { r: .05 });
    { const q = roundPoly([[b + .03, Y0 - .28], [zc - .06, Y0 - .28], [zc - .30, Y1], [b + .03, Y1]], .06); if (S > 0) { decal(s, glass, on, q, .008, .4); bead(s, C.black, on, q, .018, .012); } }
    // 허리 크롬 띠, 색 띠, 화물칸 문 넷, 손잡이
    line(s, raw(200), on, [[za + .1, 1.60], [S < 0 ? door[0] - .04 : zc, 1.60]], .035, .010); line(s, raw(120), on, [[za + .05, 3.10], [zc - .5, 3.10]], .018, .008);
    for (const [p, q] of [[-2.2, -.86], [-.82, .56], [.60, 1.98], [2.02, 3.34]]) { bead(s, raw(90), on, rect(p, q, .46, 1.42, .04), .009, .003); box(s, C.black, S * (W + .001), .56, (p + q) / 2, .012, .035, .16, .003); line(s, raw(170), on, [[p + .06, 1.10], [q - .06, 1.10]], .012, .005); }
    { const q = rect(-5.3, -3.75, .62, 1.42, .04); bead(s, raw(90), on, q, .009, .003); for (let i = 0; i < 8; i++) line(s, raw(24), on, [[-5.15, .72 + i * .08], [-3.95, .72 + i * .08]], .042, .004); }
    line(s, raw(46), on, [[za, SILL + .02], [RA - .61, SILL + .02]], .05, .004); line(s, raw(46), on, [[RA + .61, SILL + .02], [FA - .61, SILL + .02]], .05, .004);
    for (const z of [-4.7, -1.55, -.1, 1.3, 2.7]) marker(s, S, W, .42, z); for (const z of [FA, RA]) archLip(s, S, W - .002, R, z, R + .07, raw(150), 3, 177, .045, .008);
    wheel(s, S * 1.02, R, FA, .30, S, 'front', { rim: raw(206) }); wheel(s, S * .92, R, RA, .50, S, 'rear', { rim: raw(206) }); mudflap(s, S, .92, .36, RA - .66, .46, .34);
    // 앞으로 늘어진 거울
    tube(s, P, [[S * .98, 3.05, F - .55], [S * 1.24, 3.02, F - .16], [S * 1.34, 2.86, F + .12], [S * 1.34, 2.66, F + .16]], .032, 8, .16); box(s, P, S * 1.34, 2.44, F + .16, .20, .46, .13, .05); box(s, raw(150), S * 1.34, 2.44, F + .091, .16, .38, .012, .008);
    const m = q => q.map(([u, y]) => [S * u, y]); // 가늘게 치켜 올라간 앞 등
    { const q = m(roundPoly([[.44, .86], [.90, .84], [.975, .96], [.975, 1.20], [.90, 1.17], [.60, 1.0]], .035)); decal(s, C.black, front, q, .006, .04); bead(s, raw(160), front, q, S * .010, .014); for (const [u, y, r] of [[.66, .925, .055], [.80, .96, .07], [.91, 1.0, .06]]) { const z = front(S * u, y, .004); lathe(s, raw(190), z, [S * (u > .85 ? .5 : .15), 0, 1], [[0, r], [.012, r * .94], [.006, r * .78, C.lamp], [.018, r * .4, C.lamp], [.022, 0, C.lamp]], 16); } line(s, C.lamp, front, m([[.56, .90], [.70, 1.02], [.90, 1.12]]), .016, .014); line(s, C.amber, front, m([[.62, .865], [.90, .865]]), .022, .014); }
    { const q = m(roundPoly([[-.975, .72], [-.80, .72], [-.76, 1.46], [-.93, 1.60], [-.975, 1.50]], .04)); decal(s, C.black, rear, q, .006, .04); bead(s, raw(120), rear, q, S * -.010, .012); const c = (col, y0, y1) => decal(s, col, rear, m(rect(-.95, -.82, y0, y1, .025)), .014, .05); c(C.red, 1.24, 1.47); c(C.amber, 1.05, 1.21); c(C.red, .87, 1.02); c(raw(226), .76, .85); }
    decal(s, C.black, front, m(circle(.76, .56, .07, 16)), .004, .1); decal(s, raw(212), front, m(circle(.76, .56, .05, 16)), .010, .1); box(s, C.amber, S * .8, 3.27, F - .50, .13, .035, .04, .008); box(s, C.red, S * .8, 3.24, -F + .235, .13, .035, .04, .008);
  });
  // 통유리 앞창, 위쪽 유리와 행선판
  { const q = roundPoly([[-.90, 1.32], [.90, 1.32], [.975, 1.55], [.975, 3.08], [-.975, 3.08], [-.975, 1.55]], [.1, .1, .14, .12, .12, .14], 5); decal(s, raw(14), front, q, .005, .06); const v = roundPoly([[-.875, 1.37], [.875, 1.37], [.945, 1.57], [.945, 2.72], [-.945, 2.72], [-.945, 1.57]], [.09, .09, .12, .04, .04, .12], 5); decal(s, glassTone(1.37, 2.9, 88, 22), front, v, .015, .06); bead(s, C.black, front, q, .012, .018); decal(s, raw(30), front, rect(-.52, .52, 2.79, 3.0, .02), .010, .08); bead(s, raw(70), front, rect(-.52, .52, 2.79, 3.0, .02), .01, .014); wipers(s, front, 1.34, .66, .56, .20); }
  { const q = roundPoly([[-.40, 1.02], [.40, 1.02], [.46, 1.16], [-.46, 1.16]], .03); line(s, raw(210), front, [[-.52, 1.20], [.52, 1.20]], .018, .012); decal(s, C.void, front, q, .004, .08); for (const y of [1.06, 1.10]) line(s, raw(150), front, [[-.40, y], [.40, y]], .012, .012); const l = roundPoly([[-.56, .44], [.56, .44], [.50, .68], [-.50, .68]], .05); decal(s, C.void, front, l, .004, .08); bead(s, raw(80), front, l, .014, .012); for (const y of [.50, .56, .62]) line(s, raw(60), front, [[-.48, y], [.48, y]], .012, .010); line(s, raw(80), front, [[-.985, .78], [.985, .78]], .010, .003); line(s, C.black, front, [[-.99, SILL + .02], [.99, SILL + .02]], .05, .006); const z = front(0, .87, .012)[2]; box(s, raw(226), 0, .86, z, .52, .11, .014, .003); box(s, raw(60), 0, .86, z + .008, .38, .05, .004, 0); }
  // 앞문(-x): 문틀, 긴 유리, 손잡이
  { const on = skin.side(-1), q = rect(door[0], door[1], .48, 2.86, .06); bead(s, C.black, on, q, .022, .010); const v = rect(door[0] + .07, door[1] - .07, 1.0, 2.74, .06); decal(s, glassTone(1, 2.8, 88, 26), on, v, .009, .4); bead(s, C.black, on, v, .018, .013); box(s, C.black, -W - .004, .80, door[0] + .14, .014, .05, .16, .004); }
  // 뒤: 넓은 창, 엔진 덮개, 범퍼
  { const q = roundPoly([[-.78, 2.02], [.78, 2.02], [.74, 2.86], [-.74, 2.86]], .10); decal(s, raw(14), rear, q, .005, .08); decal(s, glassTone(2.02, 2.86, 88, 28), rear, inset(q, .03), .009, .08); bead(s, C.black, rear, q, .018, .013); const e = roundPoly([[-.66, .78], [.66, .78], [.66, 1.80], [-.66, 1.80]], .06); bead(s, raw(80), rear, e, .010, .004); for (let i = 0; i < 9; i++) line(s, raw(26), rear, [[-.52, 1.12 + i * .066], [.52, 1.12 + i * .066]], .038, .004); line(s, raw(80), rear, [[-.985, .66], [.985, .66]], .010, .003); line(s, C.black, rear, [[-.99, SILL + .04], [.99, SILL + .04]], .08, .006); const z = rear(0, .92, .012)[2]; box(s, raw(226), 0, .93, z, .52, .12, .014, .003); box(s, raw(60), 0, .93, z - .008, .38, .05, .004, 0); box(s, C.red, 0, 2.94, rear(0, 2.94, .012)[2], .5, .035, .03, .006); both(S => cyl(s, raw(120), [S * .5, .40, -F + .2], [S * .5, .40, -F - .02], .05, 12)); }
  prism(s, raw(214), roundPoly([[-.82, H - .02], [.82, H - .02], [.72, H + .09], [-.72, H + .09]], [.01, .01, .05, .05]), 'z', -2.6, .6, .05); for (const z of [-1.9, -1.0, -.1]) both(S => { cyl(s, raw(60), [S * .36, H + .07, z], [S * .36, H + .10, z], .22, 16); cyl(s, raw(120), [S * .36, H + .08, z], [S * .36, H + .106, z], .055, 10); }); box(s, raw(196), 0, H + .035, 2.6, .8, .06, .8, .02); box(s, raw(196), 0, H + .035, -4.1, .8, .06, .8, .02);
  underbody(s, F, SILL + .05, W, [FA, RA]); part(g, 'body', s); return [];
}
