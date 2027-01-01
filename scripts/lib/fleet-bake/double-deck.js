// 2층 광역버스. 일반형 모양, 상표 없음. 길이 12.99, 폭 2.49, 높이 3.995 m와 앞문 폭 1.105, 가운데 문 폭 1.265 m는 국내 2층 전기버스 제원.
// 바퀴 자리(3축), 창 나눔, 층 높이, 등 배치는 추정이다. 자리(m)는 public/traffic-ext/bus-forms.js FORMS.double과 같다.
import { C, raw, solid, box, tube, lathe, cyl, prism, loft, roundPoly, rect, patch, decal, bead, line, both, wheel, glassTone } from './kit.js';
import { arcs, body, underbody, wipers, ledSign, sym, PLATE } from './buses.js';
import { marker, mudflap } from './trucks.js';
import { archLip } from './light-truck.js';
const { max, min } = Math, clamp = t => max(0, min(1, t));

export const DECK = { W: 1.245, F: 6.495, H: 3.995, R: .478, axles: [3.795, -2.205, -3.555], gates: [[4.80, 5.905], [-.43, .835]], lower: [1.08, 2.06], upper: [2.66, 3.62] };
export function doubleDeck(g, { part }) {
  const { W, F, H, R, axles, gates, lower: [L0, L1], upper: [U0, U1] } = DECK, SILL = .32, P = C.paint, s = solid(), r = R + .07, seam = raw(46), [FA, RA, TA] = axles;
  g.userData.wheelContact = { front: FA, rear: RA, track: 2.08 };
  const skin = body(s, { W, F, H, sill: SILL, axles, R, belt: 1.3, rows: [2.1, 2.6, 3.2], tumble: .035, paint: () => P, c: .27, cr: .20, bow: .06, rr: .19,
    cuts: axles.flatMap(z => [z - r - .002, z + r + .002]), zf: y => F - .008 - .20 * clamp((y - 1.0) / 2.9) ** 1.35, zb: y => F - .008 - .07 * clamp((y - 1.6) / 2.2) });
  const { front, rear } = skin, za = -F + .34, zc = F - .34, low = glassTone(L0, L1, 80, 26), high = glassTone(U0, U1, 90, 28), a = -5.3, k = 1.3886;
  both(S => {
    const on = skin.side(S), band = (x0, x1, y0, y1, glass) => { const q = rect(x0, x1, y0, y1, .06); decal(s, glass, on, q, .005, .5); bead(s, C.black, on, q, -.014, .007, true, .002); };
    // 위층 창: 앞에서 뒤까지 이어진 짙은 유리. 창살 자리는 교통 셰이더의 커튼, 좌석과 맞춘다(z -5.3부터 1.3886 m)
    band(za + .10, zc - .02, U0, U1, high); for (let z = a; z < zc - .3; z += k) line(s, raw(8), on, [[z, U0 + .01], [z, U1 - .01]], .016, .009);
    // 아래층 창: 뒤 차축 앞까지만. 그 뒤는 배터리와 기계실이라 창이 없다(추정)
    for (const [x0, x1] of S < 0 ? [[-1.52, gates[1][0] - .06], [gates[1][1] + .06, gates[0][0] - .06]] : [[-1.52, 4.62], [4.70, zc - .02]]) { band(x0, x1, L0, L1, low); for (let z = a; z < x1 - .2; z += k) if (z > x0 + .2) line(s, raw(8), on, [[z, L0 + .01], [z, L1 - .01]], .016, .009); }
    // 두 층 사이 이음, 허리선, 치마 판
    for (const y of [2.13, 2.58, 3.72]) line(s, seam, on, [[za, y], [zc, y]], .008, .004);
    const flap = (x0, x1, y0 = .44, y1 = 1.0) => { bead(s, raw(18), on, rect(x0, x1, y0, y1, .025), .011, .004); for (const z of [x0 + .10, x1 - .10]) box(s, C.black, S * (W + .001), y0 + .07, z, .008, .045, .045, 0); };
    for (const [x0, x1] of S > 0 ? [[-1.52, -.40], [-.38, .80], [.82, 2.02], [2.04, 3.16], [4.42, 5.70]] : [[.98, 2.02], [2.04, 3.16]]) flap(x0, x1);
    // 뒤 옆구리: 큰 점검 문과 흡기 살
    flap(-6.02, -4.22, .44, 1.98); { const q = rect(-5.86, -4.40, 1.16, 1.84, .03); decal(s, raw(14), on, q, .005, .6); s.flat.add(s.id); for (let i = 0; i < 9; i++) line(s, raw(58), on, [[-5.84, 1.205 + i * .073], [-4.42, 1.205 + i * .073]], .026, .012); }
    flap(-3.98, -1.60, 1.14, 1.98);
    for (const [p, q] of [[za, TA - r], [RA + r, S < 0 ? gates[1][0] - .04 : FA - r], ...(S < 0 ? [[gates[1][1] + .04, FA - r]] : [[FA + r, zc]])]) line(s, raw(30), on, [[p, SILL + .02], [q, SILL + .02]], .05, .004);
    for (const z of [-5.9, -4.75, -1.4, 1.4, 2.9, ...(S > 0 ? [5.6] : [])]) marker(s, S, W, .39, z);
    for (const z of axles) archLip(s, S, W - .004, R, z, r, raw(30), 0, 180, .03, .008);
    wheel(s, S * 1.04, R, FA, .28, S, 'front', { rim: raw(200), n: 18 }); wheel(s, S * .99, R, RA, .50, S, 'rear', { rim: raw(200), n: 18 }); wheel(s, S * 1.04, R, TA, .28, S, 'front', { rim: raw(200), n: 18 }); mudflap(s, S, .98, .36, TA - .62, .48, .34);
    // 옆 행선판: 두 층 사이, 앞문 뒤
    ledSign(s, on, rect(2.86, 4.44, 2.235, 2.475, .02));
    // 거울: 아래 앞창 위 모서리에서 앞으로 내민 팔
    tube(s, raw(24), [[S * 1.10, 2.36, F - .20], [S * 1.30, 2.36, F + .02], [S * 1.40, 2.24, F + .20], [S * 1.40, 2.02, F + .21]], .030, 8, .14); s.must.add(s.id); s.fine.delete(s.id);
    s.at([S * 1.40, 1.76, F + .21], [0, S * .10, 0], m => { const O = (w, h, z) => roundPoly([[-w * .85, -h], [w * .85, -h], [w, h], [-w, h]], .05, 3).map(([u, v]) => [u, v, z]); loft(m, raw(24), [O(.07, .22, .09), O(.11, .27, .04), O(.115, .28, -.05)], true, 50); box(m, raw(170), 0, .06, -.056, .17, .34, .008, 0); box(m, raw(170), 0, -.20, -.056, .15, .09, .008, 0); });
    const m = v => v.map(([u, y]) => [S * u, y]);
    { // 앞 등: 검은 판 속 둥근 등 둘, 위 주간등, 바깥 방향등
      const q = m(roundPoly([[.52, .60], [.90, .58], [.975, .66], [.975, .98], [.90, 1.0], [.60, .88]], [.05, .05, .05, .04, .04, .06])); decal(s, C.black, front, q, .006, .04); bead(s, raw(70), front, q, S * .006, .010);
      for (const [u, y, d] of [[.68, .715, .060], [.845, .735, .064]]) { const z = front(S * u, y, .004); lathe(s, raw(150), z, [S * (u > .8 ? .25 : .1), 0, 1], [[0, d], [.018, d * .97], [.004, d * .86, raw(110)], [.006, d * .66, C.lamp], [.022, d * .36, C.lamp], [.025, 0, C.lamp]], 14); s.over.set(s.id, .012); s.must.add(s.id); }
      line(s, C.lamp, front, m([[.63, .85], [.90, .945], [.955, .94]]), .020, .014); line(s, C.amber, front, m([[.60, .625], [.93, .615]]), .022, .014);
    }
    { // 뒤 등: 세로로 네 칸
      const q = m(rect(-.972, -.80, .62, 1.50, .035)); decal(s, C.black, rear, q, .006, .04); const c = (col, y0, y1) => decal(s, col, rear, m(rect(-.955, -.818, y0, y1, .02)), .013, .05);
      c(C.red, 1.29, 1.47); c(C.red, 1.09, 1.27); c(C.amber, .90, 1.07); c(raw(214), .77, .88); c(C.red, .65, .75);
    }
    box(s, C.amber, S * .88, 3.86, F - .33, .10, .03, .05, .008); box(s, C.red, S * .88, 3.86, -F + .13, .10, .03, .04, .008);
  });
  { // 앞얼굴: 아래 운전석 창, 행선판, 위층 앞창이 한 장의 검은 유리처럼 이어진다
    const q = roundPoly([[-.95, 1.06], [.95, 1.06], [.99, 1.22], [.99, 3.70], [-.99, 3.70], [-.99, 1.22]], [.10, .10, .10, .13, .13, .10], 5); decal(s, raw(14), front, q, .004, .08); bead(s, C.black, front, q, -.014, .008);
    decal(s, glassTone(1.1, 2.15, 84, 22), front, roundPoly([[-.92, 1.10], [.92, 1.10], [.965, 1.25], [.965, 2.15], [-.965, 2.15], [-.965, 1.25]], [.09, .09, .1, .04, .04, .1], 4), .008, .08);
    decal(s, glassTone(2.62, 3.65, 92, 26), front, rect(-.965, .965, 2.60, 3.65, .08), .008, .08); line(s, raw(8), front, [[0, 2.61], [0, 3.64]], .016, .012);
    ledSign(s, front, rect(-.90, .90, 2.235, 2.525, .02)); wipers(s, front, 1.16, .62, .56, .08);
    line(s, seam, front, [[-.985, 1.02], [-.62, 1.02], [-.52, .96], [.52, .96], [.62, 1.02], [.985, 1.02]], .010, .004);
    const u = roundPoly([[-.46, .74], [.46, .74], [.50, .86], [-.50, .86]], .03); decal(s, raw(14), front, u, .004, .08); for (const y of [.78, .82]) line(s, raw(90), front, [[-.46, y], [.46, y]], .012, .012);
    line(s, raw(20), front, [[-.985, .54], [.985, .54]], .010, .004); const l = roundPoly([[-.56, .375], [.56, .375], [.60, .47], [-.60, .47]], .03); decal(s, raw(14), front, l, .004, .06); line(s, raw(80), front, [[-.56, .42], [.56, .42]], .012, .010);
    const z = front(0, .63, .012)[2]; box(s, PLATE, 0, .63, z, .52, .11, .014, .003); s.fine.add(s.id); box(s, raw(60), 0, .63, z + .008, .38, .05, .004, 0); s.fine.add(s.id);
  }
  for (const on of [front, rear]) { patch(s, raw(44), on, sym([0, .3, .6, ...arcs(W, .27, 6)]), [SILL, .40], .003); s.over.set(s.id, 0); }
  // 문: 앞문과 가운데 문은 두 짝이 안으로 접힌다
  for (const [z0, z1] of gates) {
    const on = skin.side(-1), top = 2.12, m = (z0 + z1) / 2; bead(s, raw(14), on, rect(z0, z1, .35, top, .03), .018, .006);
    for (const [p, q] of [[z0 + .035, m - .012], [m + .012, z1 - .035]]) { const v = rect(p, q, .50, top - .05, .05); decal(s, glassTone(.5, 2.0, 80, 24), on, v, .007, .4); bead(s, C.black, on, v, -.014, .010); line(s, raw(34), on, [[p + .01, 1.12], [q - .01, 1.12]], .030, .012); }
    line(s, raw(16), on, [[m, .36], [m, top]], .030, .012); box(s, raw(150), -W - .002, .345, m, .03, .022, z1 - z0 - .02, .006);
  }
  { // 뒤: 위층 창, 기계실 덮개와 흡기 살, 번호판
    const q = rect(-.82, .82, 2.72, 3.52, .10); decal(s, glassTone(2.72, 3.52, 88, 28), rear, q, .006, .08); bead(s, C.black, rear, q, -.016, .008);
    for (const [y0, y1] of [[.66, 1.62], [1.68, 2.52]]) bead(s, raw(20), rear, rect(-.74, .74, y0, y1, .05), .013, .004);
    decal(s, raw(14), rear, rect(-.62, .62, 1.80, 2.40, .03), .004, .1); s.flat.add(s.id); for (let i = 0; i < 9; i++) line(s, raw(58), rear, [[-.605, 1.84 + i * .064], [.605, 1.84 + i * .064]], .024, .012);
    line(s, raw(20), rear, [[-.985, .56], [.985, .56]], .012, .004); const z = rear(0, .84, .012)[2]; box(s, PLATE, 0, .84, z, .52, .12, .014, .003); s.fine.add(s.id); box(s, raw(60), 0, .84, z - .008, .38, .05, .004, 0); s.fine.add(s.id); box(s, C.red, 0, 3.66, rear(0, 3.66, .012)[2], .5, .03, .03, .006);
  }
  // 지붕: 얕은 냉방 덮개와 비상 탈출구 둘. 전체 높이 3.995 m 안에 든다고 보고 낮게 둔다
  prism(s, raw(196), roundPoly([[-.80, -.03], [.80, -.03], [.74, .035], [-.74, .035]], [.01, .01, .03, .03]).map(([x, y]) => [x, y + H]), 'z', -4.9, -2.6, .03); for (const z of [2.6, -.6]) { box(s, raw(200), 0, H + .02, z, .78, .05, .78, .02); s.fine.add(s.id); }
  both(S => cyl(s, raw(60), [S * .40, H + .034, -3.75], [S * .40, H + .046, -3.75], .26, 14));
  underbody(s, F, SILL + .05, W, axles); part(g, 'body', s); return [];
}
