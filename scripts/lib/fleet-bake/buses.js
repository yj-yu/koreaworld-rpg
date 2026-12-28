// 저상 셔틀버스(시내버스 원경의 원본이기도 하다)와 고속버스. 일반형 모양, 상표 없음.
// 치수: 셔틀 10.995 x 2.49 x 3.31 m, 축거 5.4 m, 바퀴 반지름 .478 m. 고속버스 11.9 x 2.48 x 3.46 m, 축거 6.95 m, 바퀴 반지름 .52 m(추정).
import {
  PI, C, raw, tone, solid, box, bar, tube, lathe, cyl, prism, loft, roundPoly, rect, circle, inset, surface, patch, decal, bead, line, both, lerp, uniq, wheel, glassTone, mix,
} from './kit.js';
import { mirrorArm, marker, mudflap } from './trucks.js';
import { archLip } from './light-truck.js';
import { letters } from './letters.js';
const { sin, cos, max, min, abs, sqrt, sign, hypot } = Math;
const clamp = t => max(0, min(1, t));
export const sym = a => uniq([...a.map(v => -v), ...a]);
export const arcs = (W, c, n = 7) => lerp(0, PI / 2, n).map(t => 1 - c / W + c / W * sin(t));
// 셔틀 유리: 교통 셰이더가 버스 창(밤에 켜지는 실내등)으로 읽는 청록색 범위 안에서 위아래 밝기만 바꾼다
const busGlass = (y0, y1) => (x, y) => mix(0x37586a, 0x47707d, clamp((y - y0) / (y1 - y0)) ** 1.4 * (.8 + .2 * cos(x * 1.7)));

// 몸통: 옆벽, 둥근 앞뒤 모서리, 둥근 지붕선을 한 물체로 만들고 앞, 뒤, 옆 곡면을 돌려준다
export function body(s, B) {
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
  const xs = us.map(u => u * w(H)), cz = x => .02 * (1 - (x / w(H)) ** 2); for (let i = 1; i < xs.length; i++) { const [a, b] = [xs[i - 1], xs[i]], L = (x, k) => [x, H + (k === 0 || k === 5 ? 0 : cz(x)), k === 0 ? -plan(x, H, zb) : k === 5 ? plan(x, H, zf) : lerp(-F + .6, B.rz ?? F - .6, 3)[k - 1]]; for (let k = 1; k < 6; k++) { const col = paint(L(a, k)[2] / 2 + L(a, k - 1)[2] / 2, H); s.quad(col, L(a, k - 1), L(a, k), L(b, k), L(b, k - 1)); } }
  return { front, rear, side, w, zf, zb, end, low, plan };
}
// 옆 창 한 칸: 유리와 고무 테두리, 위쪽 미닫이 창 틀
function sideWindow(s, on, a, b, y0, y1, glass, { slide = false, r = .07 } = {}) {
  const q = rect(a, b, y0, y1, r); decal(s, glass, on, q, .007, .4); bead(s, C.black, on, q, .018, .012, true, .004);
  if (slide) { const y = y0 + (y1 - y0) * .62; line(s, raw(58), on, [[a + .02, y], [b - .02, y]], .026, .012); line(s, raw(46), on, [[(a + b) / 2, y], [(a + b) / 2, y1 - .015]], .022, .012); }
}
const lampPod = (s, on, poly, z, S, parts) => { decal(s, C.black, on, poly, .006, .05); bead(s, raw(120), on, poly, S * .012, .012); for (const [col, x, y, w, h] of parts) { box(s, C.black, S * x, y, z - sign(z) * .028, w + .024, h + .024, .05, .006); box(s, col, S * x, y, z - sign(z) * .02, w, h, .04, .006); } };
export function wipers(s, on, y, u, len, up = .16) { for (const S of [-1, 1]) { const a = on(S * u, y, .015), b = on(S * u - S * len, y + up, .03), m = on(S * u - S * len * .55, y + up * .55 + .03, .05); cyl(s, C.black, on(S * u, y, 0), on(S * u, y, .045), .022, 8); bar(s, C.black, on(S * u, y, .04), m, .018); bar(s, C.black, m, b, .014); bar(s, C.black, on(S * u - S * .12, y + .035, .02), on(S * u - S * (len + .1), y + up + .02, .02), .012, .03); } }
// 바퀴 집: 안쪽 벽과 둥근 천장
function wheelWell(s, S, W, z, y, r) { const x0 = S * (W - .01), x1 = S * (W - .58), A = lerp(0, PI, 14).map(a => [y + r * sin(a), z + r * cos(a)]); s.next(50); for (let i = 1; i < A.length; i++) { const [a, b] = [A[i - 1], A[i]]; const q = (...v) => s.quad(C.void, ...(S < 0 ? v : v.reverse())); q([x0, ...a], [x0, ...b], [x1, ...b], [x1, ...a]); q([x1, a[0], a[1]], [x1, b[0], b[1]], [x1, .36, b[1]], [x1, .36, a[1]]); } }
export function underbody(s, F, sill, W, axles) { prism(s, C.dark, rect(-.62, .62, -F + .3, F - .3), 'y', sill - .03, sill + .02, .01); for (const z of axles) { cyl(s, C.frame, [-W + .2, .46, z], [W - .2, .46, z], .08, 10); s.fine.add(s.id); box(s, C.frame, 0, .42, z, .4, .24, .34, .06); for (const S of [-1, 1]) wheelWell(s, S, W, z, .50, .575); } }
function seat(s, x, y, z, w, col) { box(s, raw(60), x, y - .02, z, w, .05, .42, .015); box(s, col, x, y + .035, z + .01, w - .02, .08, .42, .03); s.at([x, y + .36, z - .2], [-.14, 0, 0], q => { box(q, raw(60), 0, 0, -.035, w, .62, .03, .01); box(q, col, 0, 0, 0, w - .02, .62, .07, .03); tube(q, 0xd9b13c, [[-w * .3, .30, 0], [-w * .3, .36, 0], [w * .3, .36, 0], [w * .3, .30, 0]], .012, 6, .03); }); cyl(s, raw(120), [x, y - .3, z], [x, y - .04, z], .03, 8); }

export const PLATE = 0xf3ce6b; // 영업용(버스) 번호판은 노란 바탕
// 길이가 다른 시내버스 두 가지의 앞뒤 자리(m). F 길이의 절반, over 앞 내민 길이, base 축거, R 바퀴 반지름, left / right 치마 판 [뒤, 앞, 아래, 위], k 지붕 덮개를 줄인 비율.
// CITY 약 11 m, SHORT 약 9 m(마을버스: 길이 9.045, 축거 4.42, 앞 2.37은 9 m급 저상 전기버스 제원, 나머지는 추정)
export const CITY = { F: 5.4975, R: .478, over: 2.36, base: 5.4, k: 1, left: [[-1.60, -.44], [-.42, .94], [.96, 2.04, .46, 1.20], [3.78, 4.72, .46, 1.0]], right: [[.96, 2.04, .46, 1.20], [-1.60, -.75]], seam: [-3.35, 4.82], vent: [-4.9, -3.95], marks: [-4.98, -1.6, .15, 2.3], sign: 2.675 };
export const SHORT = { F: 4.5225, R: .42, over: 2.37, base: 4.42, k: .8, left: [[-1.60, -.54], [-.52, .50], [.52, 1.60, .46, 1.20], [2.82, 3.76, .46, 1.0]], right: [[.56, 1.60, .46, 1.20], [-1.60, -.72]], seam: [-2.95, 3.86], vent: [-3.98, -3.06], marks: [-4.06, -1.66, .5, 1.68], sign: 1.80, gates: [[2.92, 3.69], [-.62, .38]] };
export function shuttle(g, spec, finish, { part, seatList, gates, sill, lintel, share, city = false, fine = false, Q = CITY }) {
  const W = 1.245, { F, R } = Q, H = 3.10, FA = F - Q.over, RA = FA - Q.base, SILL = .34, BLUE = -2.05, slots = seatList('shuttle', spec, H, W, 5); g.userData.wheelContact = { front: FA, rear: RA, track: 2.08 };
  // city: 시내버스 고정밀판(scripts/bake-city-bus.mjs). 단색 도장, 실내 없음, 행선 LED 셋. 셰이더가 글자를 쓰는 자리에 맞춘다
  const plate = city ? PLATE : raw(226), blue = city ? C.paint : 0x2f4f9a, P = C.paint, led = 0x00ff00, s = solid(), inn = solid(), W0 = 1.38, W1 = 2.42, B1 = 2.56;
  const skin = body(s, { W, F, H, sill: SILL, axles: [FA, RA], R, tumble: .012, belt: W0, rows: [B1, 2.66, 2.9], cuts: [BLUE, ...[FA, RA].flatMap(z => [z - R - .072, z + R + .072])], paint: z => z < BLUE ? blue : P, gates: gates.map(([a, b]) => [a, b, SILL, lintel]), c: .24, cr: .17, bow: .035, rr: .17,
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
    for (const [a, b] of spans) { line(s, tone(raw(70), 1), on, [[a, 1.27], [b, 1.27]], .022, .005); line(s, raw(40), on, [[a, 2.80], [b, 2.80]], .010, .006); for (const [u, v] of [[-9, RA - .55], [RA + .55, FA - .55], [FA + .55, 9]]) { const p = max(a, u), q = min(b, v); if (q - p > .1) line(s, raw(46), on, [[p, SILL + .025], [q, SILL + .025]], .05, .004); } }
    // 치마 판: 어두운 틈과 아래 모서리의 잠금쇠. 노선 번호판 자리(z 1.08 ~ 1.92, y .87 ~ 1.17)에는 이음을 두지 않는다
    const flap = (a, b, y0 = .46, y1 = 1.16) => { bead(s, raw(18), on, rect(a, b, y0, y1, .02), .009, .003); for (const z of [a + .09, b - .09]) box(s, C.black, S * (W + .001), y0 + .06, z, .008, .045, .045, 0); };
    for (const f of S > 0 ? Q.left : Q.right) flap(...f);
    for (const z of S > 0 ? Q.seam : [Q.seam[0]]) line(s, raw(18), on, [[z, SILL + .06], [z, 1.25]], .009, .003);
    flap(...Q.vent, .56, 1.16); for (let i = 0; i < 6; i++) line(s, tone(raw(30), 1), on, [[Q.vent[0] + .18, .68 + i * .07], [Q.vent[1] - .10, .68 + i * .07]], .03, .004);
    for (const z of Q.marks) if (!G.some(([a, b]) => z > a - .1 && z < b + .1)) marker(s, S, W, .40 + .02, z);
    for (const a of [FA, RA]) archLip(s, S, W - .002, R, a, R + .068, raw(28), 3, 177, .032, .010);
    wheel(s, S * 1.04, R, FA, .28, S, 'front', { rim: raw(186), n: fine ? 20 : 16 }); wheel(s, S * .99, R, RA, .50, S, 'rear', { rim: raw(186), n: fine ? 20 : 16 }); mudflap(s, S, .98, .36, RA - .62, .48, .34);
    // 큰 거울: 지붕 앞 모서리에서 앞으로 내민 팔
    tube(s, C.black, [[S * 1.06, 2.78, F - .22], [S * 1.24, 2.80, F + .06], [S * 1.36, 2.76, F + .24], [S * 1.36, 2.62, F + .28]], .02, 8, .1); prism(s, C.black, rect(1.255, 1.465, 2.17, 2.59, .06).map(([a, b]) => [S * a, b]), 'z', F + .235, F + .335, .035); for (const f of city ? [() => box(s, C.black, S * 1.36, 2.38, F + .285, .19, .38, .07, 0), () => bar(s, C.black, [S * 1.07, 2.775, F - .20], [S * 1.35, 2.755, F + .235], .024, .024, [0, 1, 0], 0), () => bar(s, C.black, [S * 1.36, 2.76, F + .235], [S * 1.36, 2.56, F + .28], .024, .024, [0, 0, 1], 0)] : []) { f(); s.must.add(s.id); } // 먼 버전의 거울과 팔(가까이서는 안에 숨는다)
    box(s, raw(170), S * 1.36, 2.40, F + .232, .165, .34, .012, .01); box(s, C.black, S * 1.36, 2.12, F + .28, .17, .12, .09, .03);
    // 앞뒤 등: 유리는 셰이더가 빛을 그리는 평평한 자리(|z| = 5.4975)에 둔다
    const m = q => q.map(([u, y]) => [S * u, y]);
    if (city) cityLamps(s, front, rear, m, S, F, fine); else {
    lampPod(s, front, m(roundPoly([[.54, .66], [.90, .64], [.965, .74], [.965, 1.06], [.86, 1.10], [.60, 1.0]], .05)), F, S, [[C.lamp, .80, .86, .17, .15], [C.lamp, 1.0, .88, .15, .15], [C.amber, .94, .745, .28, .03], [C.lamp, .90, .685, .30, .04]]);
    lampPod(s, rear, m(roundPoly([[-.965, .60], [-.70, .60], [-.70, 1.30], [-.965, 1.30]], .04)), -F, S, [[C.red, 1.03, 1.04, .22, .25], [C.amber, 1.03, .82, .22, .11], [raw(226), 1.03, .70, .22, .07]]); }
    box(s, C.red, S * .92, 2.90, -F + .03, .14, .04, .03, .008); box(s, C.amber, S * .92, 2.93, F - .10, .14, .035, .03, .008);
  });
  // 앞유리와 행선 표시
  { const q = roundPoly([[-.93, 1.24], [.93, 1.24], [.955, 1.45], [.955, 2.86], [-.955, 2.86], [-.955, 1.45]], [.09, .09, .1, .1, .1, .1], 5); decal(s, raw(16), front, q, .005, .06); if (city) s.over.set(s.id, -.006); const v = roundPoly([[-.90, 1.29], [.90, 1.29], [.925, 1.47], [.925, 2.50], [-.925, 2.50], [-.925, 1.47]], [.08, .08, .1, .05, .05, .1], 5); decal(s, busGlass(1.29, 2.5), front, v, .009, .06); bead(s, C.black, front, q, .012, .014); line(s, C.black, front, [[0, 1.30], [0, 2.49]], .012, .011); }
  box(s, C.black, 0, 2.66, F - .105, 1.76, .23, .05, .01); if (city) s.fine.add(s.id),  both(S => { box(s, C.black, S * (W - .012), 2.615, Q.sign, .05, .25, 1.66, .01); box(s, led, S * (W + .012), 2.615, Q.sign, .01, .19, 1.57, 0); }), box(s, C.black, 0, 2.69, -F + .055, 1.76, .23, .05, .01), box(s, led, 0, 2.69, -F + .027, 1.7, .17, .02, 0);
  city ? box(s, led, 0, 2.66, F - .070, 1.7, .17, .03, 0) : box(s, 0xf2a516, 0, 2.66, F - .080, 1.7, .17, .02, 0); wipers(s, front, 1.22, .62, .50);
  // 앞얼굴: 두 등을 잇는 검은 판, 창에서 옆 유리로 이어지는 검은 모서리 기둥, 짙은 아래 범퍼(배치는 추정)
  {
    decal(s, raw(20), front, roundPoly([[-.60, .86], [.60, .86], [.66, 1.09], [-.66, 1.09]], .03), .003, .08);
    both(S => patch(s, raw(16), front, lerp(.945, .999, 4).map(u => S * u).sort((a, b) => a - b), lerp(1.36, 2.5, 5), .010));
    for (const on of [front, rear]) { patch(s, raw(44), on, sym([0, .3, .6, ...arcs(W, .24, 6)]), [SILL, .47], .003); s.over.set(s.id, 0); }
  }
  // 앞 아래: 흡기 그릴, 범퍼 갈라짐, 안개등, 견인 고리 덮개, 번호판
  { const q = roundPoly([[-.46, .88], [.46, .88], [.44, 1.02], [-.44, 1.02]], .03); decal(s, C.void, front, q, .004, .1); bead(s, raw(130), front, q, .012, .012); for (const y of [.925, .97]) line(s, raw(80), front, [[-.42, y], [.42, y]], .012, .01); line(s, raw(80), front, [[-.985, .665], [.985, .665]], .01, .003);
    const l = roundPoly([[-.50, .40], [.50, .40], [.46, .50], [-.46, .50]], .03); decal(s, C.void, front, l, .004, .1); bead(s, C.black, front, l, .014, .010); line(s, C.black, front, [[-.99, SILL + .02], [.99, SILL + .02]], .05, .006); both(S => { const f = circle(S * .72, .50, .042, 14).map(([a, b]) => [a, b]); decal(s, C.black, front, circle(S * .72, .50, .058, 14), .004, .1); decal(s, raw(210), front, f, .008, .1); }); box(s, plate, 0, .585, F + .004, .42, .10, .012, .003); s.must.add(s.id); box(s, raw(60), 0, .585, F + .009, .32, .04, .006, 0); }
  // 뒤: 창, 엔진 덮개 흡기, 범퍼, 번호판, 높은 정지등
  { const q = rect(-.80, .80, 1.68, 2.52, .10); decal(s, raw(18), rear, q, .005, .1); decal(s, busGlass(1.7, 2.5), rear, inset(q, .03), .009, .1); bead(s, C.black, rear, q, .02, .014); const e = rect(-.62, .62, .66, 1.52, .04); bead(s, raw(40), rear, e, .010, .004); for (let i = 0; i < 8; i++) { const y = .98 + i * .062; line(s, raw(22), rear, [[-.52, y], [.52, y]], .04, .004); line(s, raw(60), rear, [[-.52, y + .024], [.52, y + .024]], .012, .012); }
    line(s, raw(40), rear, [[-.985, .56], [.985, .56]], .012, .003); line(s, C.black, rear, [[-.99, SILL + .03], [.99, SILL + .03]], .07, .006); box(s, plate, 0, .80, -F - .008, .42, .12, .016, .003); box(s, raw(60), 0, .80, -F - .017, .32, .05, .004, 0); box(s, C.red, 0, city ? 2.86 : 2.62, -F + (city ? .05 : .02), .46, .035, .03, .006); box(s, C.black, 0, .73, -F - .004, .14, .03, .02, 0); }
  // 지붕: 냉방기, 환기창, 앞쪽 상자, 이음 보강
  { const y = H + .085, cowl = (z0, z1, w, h, col, bevel = .06) => prism(s, col, roundPoly([[-w, -.01], [w, -.01], [w - .10, h], [-w + .10, h]], [.02, .02, .09, .09]).map(([a, b]) => [a, b + H]), 'z', z0, z1, bevel);
    cowl(-1.95 * Q.k, 1.75 * Q.k, .93, .21, raw(206)); pods(s, cowl, H, blue, Q.k); for (const z of [-1.02, -.10, .82].map(z => z * Q.k)) prism(s, raw(84), roundPoly([[-.934, 0], [.934, 0], [.834, .213], [-.834, .213]], [0, 0, .09, .09]).map(([a, b]) => [a, b + H]), 'z', z - .007, z + .007, 0), s.fine.add(s.id);
    both(S => s.at([S * .893, y, 0], [0, 0, S * .44], q => { for (let i = 0; i < 4; i++) { const z = (-1.48 + i * .92) * Q.k, l = .72 * Q.k; box(q, raw(20), 0, 0, z, .012, .085, l, 0); if (fine) for (const k of [-.026, 0, .026]) box(q, raw(74), S * .006, k, z, .014, .009, l - .01, 0); } })); if (!city) for (const z of [-1.4, -.6, .2, 1.0]) both(S => { cyl(s, raw(60), [S * .42, H + .19, z], [S * .42, H + .213, z], .24, 18); cyl(s, raw(120), [S * .42, H + .20, z], [S * .42, H + .218, z], .06, 10); for (let i = 0; i < 3; i++) { const a = i * PI / 3; bar(s, raw(110), [S * .42 - .23 * cos(a), H + .215, z - .23 * sin(a)], [S * .42 + .23 * cos(a), H + .215, z + .23 * sin(a)], .012); } });
    }
  underbody(s, F, SILL + .05, W, [FA, RA]); share(part(g, 'body', s));
  // 앞뒤 문: 두 짝, 긴 유리, 고무, 손잡이. 안쪽 발판과 노란 손잡이 봉
  gates.forEach(([a, b], gate) => {
    const m = (a + b) / 2; for (const side of [-1, 1]) {
      const d = solid(), hinge = side < 0 ? a : b, z = (hinge + m) / 2, w = abs(m - hinge); box(d, raw(34), -W + .021, (sill + lintel) / 2, z, .046, lintel - sill - .01, w - .008, .008);
      const on = surface((zz, y) => [-W - .002, y, zz], [-1, 0, 0]), q = rect(z - w / 2 + .045, z + w / 2 - .045, sill + .12, lintel - .10, .05); decal(d, busGlass(sill, lintel), on, q, .003, .5); bead(d, C.black, on, q, .014, .007); line(d, raw(34), on, [[z - w / 2 + .05, 1.18], [z + w / 2 - .05, 1.18]], .032, .006); if (!city) cyl(d, 0xd9b13c, [-W + .07, 1.0, z + side * w * .3], [-W + .07, 1.7, z + side * w * .3], .014, 8);
      share(part(g, 'bus-door-' + gate + '-' + side, d, [-W, sill, hinge]));
    }
    if (city) return; box(inn, raw(110), -W + .24, .40, m, .44, .05, b - a, .008); box(inn, 0xd9b13c, -W + .05, .428, m, .05, .012, b - a - .04, 0); both(S => tube(inn, 0xd9b13c, [[-W + .30, .45, m + S * (b - a) * .46], [-W + .30, 1.25, m + S * (b - a) * .46], [-W + .30, 2.5, m + S * (b - a) * .46]], .017, 8, 0));
  });
  if (fine) cityFittings(s2 => share(part(g, 'fittings', s2)), skin, { W, F, H, FA, RA, W0, W1, gates, sill, lintel, Q });
  if (city) return slots;
  box(inn, raw(86), 0, .43, -.13, 1.30, .05, 2 * F - .7, .01); box(inn, raw(205), 0, 2.72, 0, 2.2, .03, 2 * F - .8, .01); both(S => { if (S > 0) box(inn, raw(180), W - .06, 1.24, 0, .02, .24, 2 * F - .8, 0); tube(inn, 0xd9b13c, [[S * .5, 2.32, -F + .9], [S * .5, 2.32, F - 1.6]], .016, 8, 0); for (let i = 0; i < 9; i++) { const z = -4.2 + i * .85; cyl(inn, raw(120), [S * .5, 2.32, z], [S * .5, 2.2, z], .006, 5); tube(inn, raw(226), circle(0, 2.14, .06, 10).map(([p, q]) => [S * .5, q, z + p]).concat([[S * .5, 2.14, z + .06]]), .008, 5, 0); } });
  slots.forEach(([x, y, z], i) => seat(inn, x, y - .05, z, .46, i ? 0x3f6f9c : raw(52)));
  { const [x, y, z] = slots[0]; box(inn, raw(44), x, .98, F - .52, 1.05, .5, .34, .06); inn.at([x, 1.20, z + .46], [-.6, 0, 0], q => { const c = circle(0, 0, .23, 18).map(([a, b]) => [a, b, 0]); tube(q, C.black, [...c, c[0]], .016, 6, 0, false); for (const a of [.4, 2.74, 4.71]) bar(q, raw(36), [0, 0, -.02], [.22 * cos(a), .22 * sin(a), 0], .03, .014); cyl(q, raw(30), [0, 0, -.3], [0, 0, 0], .035, 8); }); }
  part(g, 'shuttle-interior', inn); return slots;
}

// 지붕 위 차체색 덮개: 앞쪽은 앞이 비스듬한 배선함, 뒤쪽은 배터리 두 칸(전기버스 배치, 크기는 추정)
function pods(s, cowl, H, rear, f) {
  const O = (z, h, w = .90) => [[-w, H - .01], [w, H - .01], [w, H + h * .6], [w - .10, H + h], [-w + .10, H + h], [-w, H + h * .6]].map(([x, y]) => [x, y, z]);
  loft(s, C.paint, [O(2.02 * f, .20), O(3.95 * f, .20), O(4.62 * f, .02, .82)], true, 30);
  for (const [a, b] of [[-3.42, -2.20], [-4.72, -3.50]]) cowl(a * f, b * f, .90, .20, rear, 0);
  for (const z of [2.70 * f, 3.40 * f]) prism(s, raw(40), roundPoly([[-.904, 0], [.904, 0], [.804, .203], [-.804, .203]], [0, 0, .08, .08]).map(([a, b]) => [a, b + H]), 'z', z - .006, z + .006, 0), s.fine.add(s.id);
  both(S => { for (const z of [-4.11, -2.81]) for (const d of [-.36, .36]) box(s, raw(30), S * .899, H + .065, (z + d) * f, .012, .045, .20 * f, 0); });
}

// 길거리 시내버스의 등. 앞: 검은 통 속 둥근 등 둘(금속 테, 오목한 반사판, 볼록 렌즈), 위쪽 주간등, 방향등. 뒤: 둥근 등 넷을 세로로.
// 렌즈 중심은 교통 셰이더(veh.3, TGLB)가 빛을 그리는 자리와 같다. 배치는 추정
export function cityLamps(s, front, rear, m, S, F, fine) {
  const n = fine ? 20 : 12, q = m(roundPoly([[.54, .66], [.90, .64], [.965, .74], [.965, 1.06], [.86, 1.10], [.60, 1.0]], .05));
  decal(s, raw(20), front, q, .006, .05); bead(s, raw(12), front, q, S * .014, .012);
  // 렌즈는 성기게 하지 않는다(keep -1, 먼 버전에는 없음). 뒤에 숨은 상자가 먼 버전의 등이 된다
  for (const [x, y] of [[.80, .84], [1.0, .86]]) { box(s, C.lamp, S * x, y, F - .002, .05, .05, .02, 0); s.must.add(s.id); } for (const [y, c] of [[1.225, C.red], [1.045, C.red], [.865, C.amber]]) box(s, c, S * 1.03, y, -F + .002, .08, .122, .032, 0);
  s.keep = -1; for (const [x, y, r] of [[.80, .84, .072], [1.0, .86, .066]]) { const z = F - .010;
    lathe(s, raw(196), [S * x, y, z], [0, 0, 1], [[0, r + .012], [.024, r + .010], [.026, r + .002], [.004, r - .012, raw(120)], [.002, r - .022, raw(60)]], n);
    lathe(s, C.lamp, [S * x, y, z], [0, 0, 1], [[.002, r - .022], [.016, r - .030], [.022, (r - .03) * .5], [.024, 0]], n); } s.keep = 0;
  box(s, C.lamp, S * .90, .985, F, .30, .022, .03, 0); box(s, C.amber, S * .90, .725, F, .30, .036, .03, 0); box(s, raw(70), S * .90, .752, F, .31, .008, .036, 0);
  const t = m(roundPoly([[-.965, .56], [-.70, .56], [-.70, 1.32], [-.965, 1.32]], .04)); decal(s, raw(30), rear, t, .006, .05); bead(s, raw(14), rear, t, S * .014, .012);
  for (const [col, y] of [[C.red, 1.225], [C.red, 1.045], [C.amber, .865], [raw(222), .685]]) { const r = .076, n = fine ? 16 : 10; s.keep = -1;
    lathe(s, raw(150), [S * 1.03, y, -F + .022], [0, 0, -1], [[0, r + .010], [.024, r + .008], [.026, r]], n); lathe(s, col, [S * 1.03, y, -F + .022], [0, 0, -1], [[.020, r], [.032, r * .82], [.040, r * .42], [.042, 0]], n, 60); } s.keep = 0;
}

// 시내버스 디테일 버전에만 다는 부품. 몸통과 치수, 색, 행선판 자리는 일반 버전과 같다
function cityFittings(add, { front, rear, side }, { W, F, H, FA, RA, W0, W1, gates, sill, lintel, Q }) {
  const s = solid();
  both(S => {
    const on = side(S), G = S < 0 ? gates : [], free = (a, b) => !G.some(g => b > g[0] - .04 && a < g[1] + .04);
    // 옆: 빗물받이, 판 고정 나사, 점검 문 경첩과 잠금쇠, 창 손잡이
    for (const [a, b] of S < 0 ? [[-F + .5, gates[1][0] - .1], [gates[1][1] + .1, gates[0][0] - .1]] : [[-F + .5, F - .5]]) box(s, C.paint, S * (W - .012), 2.86, (a + b) / 2, .045, .022, b - a, .006);
    for (let z = .6975 - F; z < F - .5975; z += .3) if (free(z, z) && min(abs(z - FA), abs(z - RA)) > .62) decal(s, raw(60), on, circle(z, 1.235, .006, 5), .003, .5);
    for (const [a, b, , top = 1.16] of S > 0 ? Q.left.slice(0, 3) : Q.right) for (const k of [.2, .8]) cyl(s, raw(60), [S * (W + .004), top + .005, a + (b - a) * k - .05], [S * (W + .004), top + .005, a + (b - a) * k + .05], .009, 8);
    { const n = Math.round((2 * F - .60) / 1.32), za = -F + .30, k = (2 * F - .60) / n; if (S > 0) for (let i = 0; i < n; i++) { const z = za + (i + .5) * k, y = W0 + (W1 - W0) * .62 + .05; for (const d of [-.05, .05]) box(s, raw(70), S * (W + .008), y, z + d, .014, .07, .022, .004); } }
    lathe(s, raw(150), front(S * .72, .50, .002), [0, 0, 1], [[0, .058], [.012, .054], [.008, .044]], 24);
    // 거울: 지붕 받침, 관절, 볼록 거울 테와 뒤 덮개 이음
    cyl(s, raw(60), [S * 1.06, 2.74, F - .22], [S * 1.06, 2.83, F - .22], .036, 14); cyl(s, raw(46), [S * 1.36, 2.585, F + .28], [S * 1.36, 2.645, F + .28], .030, 14);
    cyl(s, raw(46), [S * 1.36, 2.165, F + .28], [S * 1.36, 2.19, F + .28], .026, 12); box(s, raw(150), S * 1.36, 2.12, F + .233, .13, .085, .010, .006); box(s, raw(70), S * 1.36, 2.38, F + .327, .13, .30, .008, .006);
    // 앞유리 와이퍼 두 번째 마디와 축 덮개
    lathe(s, raw(40), front(S * .62, 1.22, .004), [0, .1, 1], [[0, .036], [.022, .032], [.034, .018], [.036, 0]], 16); bar(s, raw(52), front(S * .58, 1.25, .050), front(S * .36, 1.335, .058), .010);
    // 지붕: 냉방기 송풍구와 옆 손잡이
    lathe(s, raw(70), [S * .42, H + .205, -.95 * Q.k], [0, 1, 0], [[0, .27], [.03, .265], [.03, .235], [.012, .225]], 28); lathe(s, raw(70), [S * .42, H + .205, .55 * Q.k], [0, 1, 0], [[0, .27], [.03, .265], [.03, .235], [.012, .225]], 28);
    for (const z of [-.95 * Q.k, .55 * Q.k]) for (let i = 0; i < 6; i++) { const t = i * PI / 3; bar(s, raw(96), [S * .42, H + .222, z], [S * .42 + .23 * cos(t), H + .222, z + .23 * sin(t)], .012, .010); }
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
    lathe(s, raw(34), [-W + .002, 2.71, b + .10], [-1, -.3, 0], [[0, .045], [.03, .042], [.048, .026], [.052, 0]], 16);
  }
  // 문 유리의 흰 글자: 앞문은 타는 문, 가운데 문은 내리는 문. 글줄은 밖(-x)에서 보아 오른쪽이 앞(+z)
  gates.forEach(([a, b], i) => { const w = (b - a) / 2, z = (a + b) / 2; s.next(60); ['타는문', '내리는문'].slice(i, i + 1).forEach(t => { const cut = t.length - 2; for (const [part, d] of [[t.slice(0, cut), -1], [t.slice(cut), 1]]) letters(s, raw(214), part, .13, (u, v) => ({ p: [-W - .006, 1.62 + v, z + d * w / 2 + u], n: [-1, 0, 0] }), { w: .012 }); }); });
  // 안테나
  lathe(s, raw(60), [.5, H + .01, F - .7475], [0, 1, 0], [[0, .05], [.02, .045], [.05, .02], [.06, 0]], 14); cyl(s, raw(40), [.5, H + .05, F - .7475], [.5, H + .30, F - .8975], .006, 6);
  add(s);
}

// route: 노선 번호를 단 광역버스. 같은 차체에 행선판(앞, 옆)을 달고 앞 유리 위쪽 띠를 비운다
// police: 경찰 기동대 버스. 흰 차체, 옆 창 아래 노란 줄을 두른 파란 띠와 흰 글자는 공개된 사진을 눈으로 보고 새로 그렸다. 실제 문장은 넣지 않고 빈 방패꼴만 둔다.
// 띠의 높이와 색, 지붕 앞뒤 경광등은 추정이다.
// 파랑은 빨강과 초록이 비슷해야 한다. 초록이 더 밝으면 버스 유리로 읽힌다(data/shaders/traffic-meta/veh.1.glsl k 3)
const NAVY = 0x2a35a0, TRIM = 0xf0c020, BAND = [1.145, 1.18, 1.57, 1.605];
export function coach(g, { part, route = false, police = false }) {
  const W = 1.24, F = 5.94, H = 3.46, R = .52, FA = 4.0, RA = -2.95, SILL = .34, P = C.paint, plate = police ? raw(214) : PLATE, s = solid(), door = [4.68, 5.42]; g.userData.wheelContact = { front: FA, rear: RA, track: 2.0 };
  const slope = (y, a, b, k) => k * clamp((y - a) / (b - a)) ** 1.25, Y0 = 1.74, Y1 = 3.0, r = R + .07;
  // 바퀴집 앞뒤 끝을 곧게 세우려고 그 자리에서 한 번 더 나눈다
  const skin = body(s, { W, F, H, rz: 4.6, sill: SILL, axles: [FA, RA], R, belt: 1.62, rows: police ? [1.4, ...BAND] : [1.4], tumble: .05, paint: police ? (z, y) => z > 4.6 || y < BAND[0] || y > BAND[3] ? P : y < BAND[1] || y > BAND[2] ? TRIM : NAVY : () => P, c: .34, cr: .25, bow: .10, rr: .24, cuts: [FA, RA].flatMap(z => [z - r - .002, z + r + .002]).concat(police ? 4.6 : []), zf: y => F - .01 - slope(y, 1.0, 3.3, .62) - .03 * clamp((.62 - y) / .28) ** 2, zb: y => F - .01 - slope(y, 1.5, 3.3, .16) - .03 * clamp((.62 - y) / .28) ** 2 });
  const { front, rear } = skin, za = -F + .42, glass = glassTone(Y0, Y1, 88, 26), a = za + .22, b = 4.42, n = 7, k = (b - a) / n, seam = raw(46);
  both(S => {
    const on = skin.side(S);
    // 옆 창: 이음매 없이 이어진 짙은 유리 띠. 기둥, 커튼, 좌석은 교통 셰이더가 유리 너머로 그린다(car-cabin.mjs kind 3: 창 시작 z -5.3, 간격 1.3886 m)
    const x0 = za + .06, x1 = S < 0 ? door[0] - .05 : b + .05, q = roundPoly([[x0, Y0], [x1, Y0], [x1, Y1], [x0 + .05, Y1]], [.12, .02, .02, .12]); decal(s, glass, on, q, .005, .5); bead(s, C.black, on, q, -.014, .006, true, .002);
    for (let i = 1; i < n; i++) line(s, raw(8), on, [[a + i * k, Y0 + .01], [a + i * k, Y1 - .01]], .014, .009);
    if (S > 0) { const d = roundPoly([[b + .05, Y0 - .30], [5.42, Y0 - .30], [5.34, 2.05], [4.99, Y1], [b + .05, Y1]], [.05, .08, 0, .08, .02]); decal(s, glass, on, d, .005, .4); bead(s, C.black, on, d, -.014, .006); line(s, raw(8), on, [[b + .07, 2.12], [5.27, 2.12]], .016, .010); }
    // 허리 크롬 띠, 지붕 물받이, 화물칸 문 넷(틈, 손잡이, 경첩), 엔진 옆 흡기 살
    line(s, raw(208), on, [[za + .06, Y0 - .09], [S < 0 ? door[0] - .05 : b - .02, Y0 - .09]], .03, .010); line(s, seam, on, [[za, 3.13], [5.0, 3.13]], .010, .005); line(s, seam, on, [[za + .02, 1.49], [S < 0 ? door[0] - .05 : 5.4, 1.49]], .007, .004);
    for (const [p, e] of [[-2.2, -.86], [-.85, .56], [.57, 1.98], [1.99, 3.34]]) { bead(s, raw(20), on, rect(p, e, .47, 1.44, .035), .013, .004); decal(s, raw(20), on, rect((p + e) / 2 - .10, (p + e) / 2 + .10, .60, .67, .02), .005, .3); box(s, raw(120), S * (W + .008), .645, (p + e) / 2, .014, .018, .15, .003); }
    { bead(s, raw(20), on, rect(-5.32, -3.72, .47, 1.44, .035), .012, .004); decal(s, raw(14), on, rect(-5.18, -3.90, .84, 1.36, .03), .004, .7); for (let i = 0; i < 8; i++) line(s, raw(58), on, [[-5.16, .885 + i * .062], [-3.92, .885 + i * .062]], .022, .012); }
    line(s, raw(30), on, [[za, SILL + .02], [RA - r, SILL + .02]], .05, .004); line(s, raw(30), on, [[RA + r, SILL + .02], [FA - r, SILL + .02]], .05, .004);
    line(s, raw(196), on, [[za + .12, Y1 + .022], [S < 0 ? door[0] - .05 : 4.98, Y1 + .022]], .022, .009); line(s, raw(176), on, [[RA + r + .03, .425], [FA - r - .03, .425]], .030, .007); line(s, raw(176), on, [[za + .04, .425], [RA - r - .03, .425]], .030, .007);
    // 뒤 기둥의 검은 유리 끝, 급유구(왼쪽), 비상구 글자(뒤에서 둘째 창 위쪽)
    if (S > 0) { bead(s, raw(20), on, rect(4.74, 5.02, .98, 1.22, .03), .010, .004); box(s, raw(120), S * (W + .006), 1.10, 4.77, .010, .05, .018, .002); }
    s.next(60); s.fine.add(s.id); letters(s, raw(214), '비상구', .085, (u, v) => ({ p: on(a + 1.5 * k - S * u, 2.90 + v, .012), n: [S, 0, 0] }), { w: .012 });
    for (const z of [-4.7, -1.55, -.1, 1.3, 2.7]) marker(s, S, W, .43, z); for (const z of [FA, RA]) archLip(s, S, W - .004, R, z, r, raw(30), 0, 180, .03, .008);
    wheel(s, S * 1.02, R, FA, .30, S, 'front', { rim: raw(206), n: 18 }); wheel(s, S * .92, R, RA, .50, S, 'rear', { rim: raw(206), n: 18 }); mudflap(s, S, .92, .36, RA - .66, .46, .34);
    // 앞으로 늘어진 큰 거울과 그 아래 광각 거울
    tube(s, raw(24), [[S * .94, 3.12, F - .62], [S * 1.22, 3.13, F - .22], [S * 1.37, 2.98, F + .10], [S * 1.38, 2.74, F + .13]], .034, 8, .20); s.must.add(s.id); s.fine.delete(s.id);
    s.at([S * 1.385, 2.46, F + .13], [0, S * .10, 0], m => { const O = (w, h, z) => roundPoly([[-w * .82, -h], [w * .82, -h], [w, h], [-w, h]], .06, 3).map(([u, v]) => [u, v, z]); loft(m, P, [O(.07, .26, .10), O(.115, .31, .045), O(.12, .32, -.04)], true, 50); loft(m, raw(24), [O(.12, .32, -.04), O(.12, .32, -.056), O(.105, .30, -.064)], true, 30); box(m, raw(170), 0, .07, -.066, .17, .40, .008, 0); box(m, raw(170), 0, -.21, -.066, .15, .11, .008, 0); });
    const m = v => v.map(([u, y]) => [S * u, y]);
    { // 앞 등: 모서리를 감싸는 검은 판에 둥근 등 둘, 위로 흐르는 주간등, 바깥 방향등
      const q = m(roundPoly([[.50, .955], [.60, .875], [.94, .86], [.985, .90], [.985, 1.21], [.94, 1.22], [.72, 1.13]], [.03, .05, .04, .03, .03, .03, .08])); decal(s, C.black, front, q, .006, .04); bead(s, raw(70), front, q, S * .006, .010);
      for (const [u, y, d] of [[.67, .965, .050], [.80, .968, .060], [.915, 1.04, .046]]) { const z = front(S * u, y, .004); lathe(s, raw(150), z, [S * (u > .85 ? .5 : u > .7 ? .25 : .12), 0, 1], [[0, d], [.016, d * .97], [.004, d * .86, raw(110)], [.006, d * .66, C.lamp], [.020, d * .36, C.lamp], [.023, 0, C.lamp]], y > 1 ? 16 : 10); if (y > 1) s.fine.add(s.id); else { s.over.set(s.id, .012); s.must.add(s.id); } } // 먼 버전: 아래 등 둘은 검은 판 앞에 남긴다
      line(s, C.lamp, front, m([[.565, .955], [.63, .905], [.935, .892]]), .013, .014); line(s, C.amber, front, m([[.73, 1.105], [.935, 1.18]]), .018, .014);
    }
    { // 뒤 등: 세로로 긴 검은 판에 네 칸
      const q = m(roundPoly([[-.975, .72], [-.83, .72], [-.80, 1.52], [-.93, 1.62], [-.975, 1.55]], .035)); decal(s, C.black, rear, q, .006, .04); const c = (col, y0, y1) => { decal(s, col, rear, m(rect(-.957, -.848, y0, y1, .02)), .013, .05); };
      c(C.red, 1.31, 1.50); c(C.red, 1.12, 1.29); c(C.amber, .96, 1.10); c(raw(214), .86, .94); c(C.red, .75, .84); decal(s, C.red, rear, m(rect(-.90, -.78, .50, .545, .01)), .008, .05);
    }
    box(s, C.amber, S * .86, 3.30, F - .665, .10, .03, .05, .008); box(s, C.red, S * .86, 3.27, -F + .20, .10, .03, .04, .008);
  });
  // 통유리 앞창: 위 햇빛 가림과 행선 LED는 교통 셰이더가 유리 안쪽에 그린다
  { const q = roundPoly([[-.93, 1.30], [.93, 1.30], [.985, 1.50], [.985, 3.09], [-.985, 3.09], [-.985, 1.50]], [.12, .12, .12, .13, .13, .12], 5); decal(s, glassTone(1.37, 2.9, 88, 22), front, q, .006, .06); bead(s, C.black, front, q, -.016, .008); wipers(s, front, 1.36, .62, .58, .07); }
  { // 아래 얼굴: 등 사이 얇은 흡기구, 범퍼 이음매, 안개등을 품은 검은 아래 흡기구
    const u = roundPoly([[-.50, .985], [.50, .985], [.52, 1.06], [-.52, 1.06]], .02); decal(s, raw(14), front, u, .004, .08); line(s, raw(190), front, [[-.51, 1.022], [.51, 1.022]], .012, .012); line(s, seam, front, [[-.50, 1.22], [.50, 1.22]], .008, .003);
    line(s, raw(20), front, [[-.985, .80], [-.60, .80], [-.53, .845], [.53, .845], [.60, .80], [.985, .80]], .011, .004);
    const l = roundPoly([[-.60, .45], [.60, .45], [.68, .61], [-.68, .61]], .04); decal(s, raw(14), front, l, .004, .06); for (const y of [.50, .555]) line(s, raw(80), front, [[-.60, y], [.60, y]], .014, .010); both(S => { decal(s, raw(14), front, roundPoly([[.76, .47], [.94, .47], [.955, .60], [.75, .60]].map(([a, b]) => [S * a, b]), .03), .004, .06); const z = front(S * .85, .535, .004); lathe(s, raw(120), z, [S * .4, 0, 1], [[0, .046], [.010, .042], [.004, .034, raw(200)], [.012, 0, raw(200)]], 12); });
    line(s, raw(24), front, [[-.99, SILL + .02], [.99, SILL + .02]], .05, .006); const z = front(0, .73, .012)[2]; box(s, plate, 0, .73, z, .52, .11, .014, .003); s.fine.add(s.id); box(s, raw(60), 0, .73, z + .008, .38, .05, .004, 0); s.fine.add(s.id);
  }
  for (const on of [front, rear]) { patch(s, raw(44), on, sym([0, .3, .6, ...arcs(W, .34, 6)]), [SILL, .425], .003); s.over.set(s.id, 0); }
  line(s, raw(208), front, [[-.60, .63], [.60, .63]], .020, .012); line(s, raw(208), front, [[-.90, 3.13], [.90, 3.13]], .016, .010);
  if (police) policeMarks(s, skin);
  if (route) { ledSign(s, front, rect(-.90, .90, 2.83, 3.06, .02)); both(S => ledSign(s, skin.side(S), rect(2.90, 4.36, 2.76, 2.97, .02))); }
  // 앞문(-x): 밖으로 밀려 열리는 한 짝 문, 긴 유리, 손잡이
  { const on = skin.side(-1), q = roundPoly([[door[0], .44], [door[1], .44], [door[1], 1.5], [5.33, 2.05], [5.0, Y1 + .02], [door[0], Y1 + .02]], [.04, .04, 0, 0, .06, .03]); bead(s, raw(14), on, q, .018, .006); const v = roundPoly([[door[0] + .05, 1.0], [door[1] - .06, 1.0], [door[1] - .06, 1.5], [5.26, 2.05], [4.96, Y1 - .04], [door[0] + .05, Y1 - .04]], [.05, .05, 0, 0, .05, .04]); decal(s, glassTone(1, 2.8, 88, 26), on, v, .007, .4); bead(s, C.black, on, v, -.016, .009); decal(s, raw(20), on, rect(door[0] + .06, door[0] + .22, .78, .86, .02), .005, .3); box(s, raw(120), -W - .002, .83, door[0] + .14, .016, .022, .12, .004); }
  // 뒤: 넓은 창, 엔진 덮개, 범퍼
  { const q = roundPoly([[-.84, 2.02], [.84, 2.02], [.80, 2.92], [-.80, 2.92]], .10); decal(s, glassTone(2.02, 2.92, 88, 28), rear, q, .006, .08); bead(s, C.black, rear, q, -.016, .008);
    const e = roundPoly([[-.72, .84], [.72, .84], [.72, 1.88], [-.72, 1.88]], .05); bead(s, raw(20), rear, e, .013, .004); decal(s, raw(14), rear, rect(-.60, .60, 1.16, 1.72, .03), .004, .1); for (let i = 0; i < 9; i++) line(s, raw(58), rear, [[-.585, 1.20 + i * .06], [.585, 1.20 + i * .06]], .024, .012); box(s, raw(30), 0, 1.02, rear(0, 1.02, .006)[2], .22, .05, .03, .008);
    line(s, raw(20), rear, [[-.985, .70], [.985, .70]], .012, .004); line(s, raw(208), rear, [[-.80, 1.955], [.80, 1.955]], .026, .010); line(s, raw(24), rear, [[-.99, SILL + .04], [.99, SILL + .04]], .08, .006); const z = rear(0, .92, .012)[2]; box(s, plate, 0, .92, z, .52, .12, .014, .003); s.fine.add(s.id); box(s, raw(60), 0, .92, z - .008, .38, .05, .004, 0); s.fine.add(s.id); box(s, C.red, 0, 3.02, rear(0, 3.02, .012)[2], .5, .03, .03, .006); both(S => cyl(s, raw(120), [S * .62, .38, -F + .3], [S * .62, .38, -F + .06], .045, 12)); }
  // 지붕 냉방기: 앞뒤가 비스듬한 넓은 덮개, 옆 흡기 살, 덮개 이음매, 송풍기 여섯. 앞뒤에 환기창(크기는 추정)
  { const h = .15, O = (w, h, z) => [[-w, H - .03], [w, H - .03], [w, H - .03 + h * .6], [w - .10, H - .03 + h], [-w + .10, H - .03 + h], [-w, H - .03 + h * .6]].map(([x, y]) => [x, y, z]); loft(s, P, [O(.86, .03, -3.2), O(.90, h, -2.75), O(.90, h, .55), O(.80, .03, 1.35)], true, 30);
    for (const z of [-2.1, -1.1, -.1]) both(S => { cyl(s, raw(40), [S * .40, H + .11, z], [S * .40, H + .132, z], .25, 14); lathe(s, raw(96), [S * .40, H + .132, z], [0, 1, 0], [[0, .07], [.008, 0]], 8); });
    for (const z of [-2.6, -1.6, -.6, .4]) prism(s, raw(60), [[-.904, 0], [.904, 0], [.904, h * .6], [.804, h + .004], [-.804, h + .004], [-.904, h * .6]].map(([x, y]) => [x, H - .03 + y]), 'z', z - .006, z + .006, 0), s.fine.add(s.id);
    both(S => { for (const z of [-2.1, -1.1, -.1]) box(s, raw(20), S * .899, H + .018, z, .012, .05, .78, 0); }); }
  for (const z of [2.6, -4.3]) { box(s, P, 0, H + .03, z, .8, .06, .8, .02); s.fine.add(s.id); box(s, raw(60), 0, H + .012, z, .84, .02, .84, 0); s.fine.add(s.id); }
  underbody(s, F, SILL + .05, W, [FA, RA]); part(g, 'body', s); return [];
}

// 경찰 버스의 띠 앞 끝, 글자, 앞 유리 위의 이름판, 경광등
function policeMarks(s, { front, rear, side }) {
  const WHITE = raw(214), shield = (z, y, k) => [[-.5, .5], [0, .62], [.5, .5], [.46, -.12], [.26, -.44], [0, -.62], [-.26, -.44], [-.46, -.12]].map(([a, b]) => [z + a * k * .82, y + b * k]).reverse(), mid = (BAND[1] + BAND[2]) / 2;
  both(S => {
    const on = side(S), word = (text, z, size) => { s.next(20); s.over.set(s.id, .014); letters(s, WHITE, text, size, (u, v) => ({ p: on(z - S * u, mid + v, .008), n: [S, 0, 0] }), { w: size * .15, gap: 1.12 }); };
    word('경찰', 2.05, .29); word('POLICE', -2.55, .25);
    decal(s, TRIM, on, shield(2.95, mid, .30), .006, .3); s.over.set(s.id, .010); decal(s, NAVY, on, shield(2.95, mid, .235), .009, .3); s.over.set(s.id, .016);
    if (S > 0) { // 운전석 쪽은 띠가 앞바퀴를 지나 앞 모서리로 휘어 내려간다. 문이 있는 쪽은 문 앞에서 끝난다
      const curve = (y0, y1, x1) => { const at = (y, t) => [4.598 + (x1 - 4.598) * t, y - .42 * t * t], T = lerp(0, 1, 8); return [...T.map(t => at(y0, t)), ...T.map(t => at(y1, 1 - t))]; };
      decal(s, TRIM, on, curve(BAND[0], BAND[3], 5.56), .003, .2); s.over.set(s.id, .006); decal(s, NAVY, on, curve(BAND[1], BAND[2], 5.56), .005, .2); s.over.set(s.id, .010);
    }
    // 경광등: 앞뒤 지붕 모서리의 빨강과 파랑
    for (const [z, y] of [[5.10, 3.475], [-5.62, 3.475]]) for (const x of [.34, .62]) { box(s, C.black, S * x, y - .02, z, .25, .05, .13, .008); box(s, x < .5 === S > 0 ? 0xcb1919 : 0x0a3cc3, S * x, y + .035, z, .22, .07, .10, .015); s.must.add(s.id); }
  });
  // 뒤 면(rear)의 좌표는 뒤에서 본 좌우라 글자를 뒤집지 않는다
  const board = rect(-.66, .66, 2.83, 3.05, .02), sign = (on, text, y, size, col, S) => { s.next(20); s.over.set(s.id, .02); letters(s, col, text, size, (u, v) => ({ p: on(u, y + v, .016), n: [0, 0, S] }), { w: size * .14, gap: 1.14 }); };
  decal(s, WHITE, front, board, .010, .1); bead(s, C.black, front, board, .010, .010); s.must.add(s.id); sign(front, '경찰기동대', 2.94, .15, raw(20), 1);
  decal(s, NAVY, rear, rect(-.72, .72, 1.755, 1.925, .02), .006, .1); sign(rear, 'POLICE', 1.84, .125, WHITE, -1);
}

// 행선판: 검은 바탕 위의 LED 면(교통 셰이더가 노선 번호와 이름을 그린다)
export function ledSign(s, on, q) { decal(s, raw(14), on, q, .010, .08); decal(s, 0x00ff00, on, inset(q, .02), .016, .08); s.must.add(s.id); }
