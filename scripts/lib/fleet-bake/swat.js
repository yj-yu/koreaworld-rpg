// 경찰특공대 장갑차: 평평한 강판을 이어 붙인 무광 검정 4륜 장갑차. 공개된 출동 사진을 눈으로 보고 새로 그렸고, 제조사 표시와 엠블럼은 없다.
// 치수(길이 6.1, 폭 2.4, 지붕 2.5, 포탑까지 3.2 m)와 축 사이 3.5 m, 타이어 지름 1.0 m는 같은 급 장갑차의 흔한 값(추정).
import { PI, C, raw, solid, box, bar, tube, lathe, cyl, prism, loft, rect, circle, roundPoly, surface, decal, bead, line, pane, both, lerp, wheel } from './kit.js';
import { cabin, plate, handle, tailLamp, marker } from './trucks.js';
import { letters } from './letters.js';
const { sin, cos, max, min, round } = Math;
// 무광 검정은 푸른 기가 도는 어두운 색으로 적는다. 셰이더가 이 색만 밝히지 않는다(scripts/patches/car-coat.mjs의 matte black) 초록 바이트는 23 ~ 35: 그 밖이면 유리나 유광 검정으로 읽힌다(src/fleet/exterior.js)
const ARMOR = 0x1f2228, EDGE = 0x1b1e24, TRIM = 0x17191e, BLACK = 0x14171b, STEEL = raw(96), WHITE = raw(214), YELLOW = 0xd8b21c;
const sky = (y0, y1) => (x, y) => pane(round(40 + 62 * max(0, min(1, (y - y0) / (y1 - y0)))));

function text(s, str, size, place, gap) { s.next(20); s.fine.add(s.id); letters({ quad: (c, ...q) => s.quad(c, ...q.slice(0, 4)) }, WHITE, str, size, place, { gap, off: .006, w: size * .17 }); }

export function swat(g, spec, finish, { part }) {
  const tr = finish === 'tr', em = tr ? 0xcb1919 : 0xff2a2a, blue = tr ? 0x0a3cc3 : 0x2a6bff;
  const s = solid(), r = solid(), b = solid(), d = solid();
  const W = 1.09, R = .50, za = 1.95, zb = -1.55, z0 = -2.96, y0 = .78, roof = 2.42, wx = .985;
  g.userData.wheelContact = { front: za, rear: zb, track: 2 * wx };
  const at = S => surface((z, y) => [S * W, y, z], [S, 0, 0]);

  // 옆판: 앞은 앞유리와 나란히 눕고, 뒤 바퀴 자리는 사다리꼴로 잘린다
  const side = [[z0, y0], [zb - .72, y0], [zb - .48, 1.14], [zb + .48, 1.14], [zb + .74, y0], [1.24, y0], [1.24, 1.76], [.70, roof], [z0, roof]];
  const D = [[.12, .96], [1.10, .96], [1.10, 1.80], [.70, 2.28], [.12, 2.28]], D0 = D.map(([z, y]) => [z + (z < .5 ? .008 : -.008), y + (y < 1 ? .008 : -.008)]);
  prism(s, ARMOR, side, 'x', W - .06, W, .008, [[...D].reverse()], 20); prism(s, ARMOR, side, 'x', -W, -W + .06, .008, [], 20);
  prism(d, ARMOR, D0, 'x', W - .055, W + .002, .006, [], 20);
  bead(s, BLACK, at(-1), D, .014, .004);
  // 지붕과 뒷벽, 앞유리 틀: 모서리를 비스듬히 깎는다
  const RT = [[-W, roof], [-W + .10, roof + .075], [W - .10, roof + .075], [W, roof]]; s.next(20);
  for (let i = 1; i < 4; i++) { const [a, q] = [RT[i - 1], RT[i]]; s.quad(ARMOR, [a[0], a[1], .70], [q[0], q[1], .70 - (q[1] > roof ? .06 : 0)], [q[0], q[1], z0], [a[0], a[1], z0]); }
  s.next(20); s.quad(ARMOR, [W, y0, z0], [-W, y0, z0], [-W, roof, z0], [W, roof, z0]); s.quad(ARMOR, [W, roof, z0], [-W, roof, z0], [-W + .1, roof + .075, z0], [W - .1, roof + .075, z0]);
  s.quad(TRIM, [-W, y0, z0], [W, y0, z0], [W, y0, 1.24], [-W, y0, 1.24]);
  // 앞유리 판: (x, t) t는 아래에서 위로 잰 높이
  const ws = surface((x, y) => [x, y, 1.24 - (y - 1.76) * .54 / .66], [0, .6, .8]), top = roof;
  s.next(20); s.quad(ARMOR, [-W, 1.70, 1.24], [W, 1.70, 1.24], [W, 1.76, 1.24], [-W, 1.76, 1.24]); s.quad(ARMOR, [-W, 1.76, 1.24], [W, 1.76, 1.24], [W, top, .70], [-W, top, .70]);
  s.next(20); s.quad(ARMOR, [-W, top, .70], [W, top, .70], [W - .1, top + .075, .64], [-W + .1, top + .075, .64]);
  both(S => { const p = [[.05, 1.815], [.94, 1.815], [.90, 2.335], [.05, 2.335]].map(([x, y]) => [S * x, y]), q = S > 0 ? p : p.reverse(); decal(s, BLACK, ws, q.map(([x, y]) => [x + (Math.abs(x) < .1 ? -S : S) * .03, y + (y < 2 ? -.025 : .025)]), .005, .5); decal(s, sky(1.8, 2.4), ws, q, .012, .2);
    // 와이퍼
    const h = ws(S * .50, 2.36, .03), k = ws(S * .22, 2.20, .035), e = ws(S * .72, 2.16, .03); cyl(s, BLACK, ws(S * .50, 2.36, 0), h, .022, 8); bar(s, BLACK, h, [(k[0] + e[0]) / 2, (k[1] + e[1]) / 2, (k[2] + e[2]) / 2], .018, .014); bar(s, BLACK, k, e, .014, .026); });

  // 실내와 운전석 문. 뒤칸과는 벽으로 막혀 있다
  cabin(s, { w: () => W, belt: 1.72, zr: -.10, end: y => 1.22 - max(0, y - 1.76) * .82, cr: 0, yt: roof }, .97, { seatY: 1.38, sx: .50, top: 2.36, dash: 1.60 });
  s.next(10); s.quad(raw(26), [W - .061, .97, 1.2], [W - .061, .97, -.05], [W - .061, .80, -.05], [W - .061, .80, 1.2]);
  for (const S of [1, -1]) {
    const q = S > 0 ? d : s, on = at(S), glass = (P, o = q) => { decal(o, BLACK, on, P.map(([z, y]) => { const m = P.reduce((a, v) => [a[0] + v[0] / P.length, a[1] + v[1] / P.length], [0, 0]); return [z + Math.sign(z - m[0]) * .035, y + Math.sign(y - m[1]) * .035]; }), .006, .6); decal(o, sky(1.7, 2.3), on, P, .014, .4); };
    glass([[.24, 1.74], [.98, 1.74], [.94, 1.84], [.66, 2.17], [.24, 2.17]]); handle(q, S, W, 1.55, .28, .16);
    for (const y of [1.14, 1.64]) box(s, TRIM, S * (W + .014), y, 1.135, .03, .13, .05, .004);
    // 뒤칸: 작은 방탄유리 둘과 둥근 총안
    glass([[-.62, 1.86], [-.14, 1.86], [-.14, 2.16], [-.62, 2.16]], s); glass([[-2.66, 1.90], [-2.10, 1.90], [-2.10, 2.18], [-2.66, 2.18]], s);
    for (const z of [-1.82, -.84]) lathe(s, TRIM, [S * W, 2.02, z], [S, 0, 0], [[0, .10], [.022, .095], [.024, .062], [.010, .058, raw(20)], [.014, .03, STEEL], [.03, .022, STEEL], [.03, 0, STEEL]], 12);
    const word = (y, z) => (u, v) => ({ p: [S * W, y + v, z - S * u], n: [S, 0, 0] });
    text(s, 'POLICE SOU', .125, word(1.70, -1.55), .92); text(s, '경찰특공대', .135, word(1.50, -1.55), 1.12);
    // 뒤 모서리의 발디딤과 지붕 난간
    for (const y of [1.02, 1.32, 1.62]) { bar(s, TRIM, [S * (W + .055), y, -2.88], [S * (W + .055), y, -2.62], .028, .028); for (const z of [-2.88, -2.62]) box(s, TRIM, S * (W + .025), y, z, .07, .03, .03, 0); }
    tube(s, BLACK, [[S * (W - .12), roof + .06, .42], [S * (W - .12), roof + .16, .30], [S * (W - .12), roof + .16, -2.70], [S * (W - .12), roof + .06, -2.82]], .022, 6, .06); for (const z of [-.45, -1.2, -1.95]) cyl(s, BLACK, [S * (W - .12), roof + .05, z], [S * (W - .12), roof + .16, z], .018, 6);
    // 바퀴 위의 각진 넓은 흙받이와 옆 발판
    const arch = (z, a, c) => [[z + a[0], .60], [z + a[1], 1.25], [z + a[2], 1.25], [z + c[0], c[1]], [z + c[0], c[1] - .20], [z + .60, c[1] - .20], [z + .40, 1.12], [z - .38, 1.12], [z - .66, .60]].reverse();
    prism(s, EDGE, arch(zb, [-.80, -.46, .46], [.80, .86]), 'x', S > 0 ? W - .05 : -1.195, S > 0 ? 1.195 : -W + .05, .012, [], 20); prism(s, EDGE, arch(za, [-.80, -.46, .50], [.76, 1.02]), 'x', S > 0 ? .84 : -1.195, S > 0 ? 1.195 : -.84, .012, [], 20);
    for (const [z, y] of [[zb - .62, 1.02], [za + .30, 1.185], [za - .56, 1.10]]) marker(s, S, 1.19, y, z);
    box(s, TRIM, S * 1.07, .56, .175, .24, .05, 1.90, .01); for (let i = 0; i < 8; i++) box(s, i % 2 ? WHITE : YELLOW, S * 1.193, .56, -.70 + i * .25, .006, .036, .245, 0); for (const z of [-.5, .85]) bar(s, TRIM, [S * .70, .74, z], [S * 1.04, .57, z], .05);
    // 큰 거울
    tube(s, BLACK, [[S * (W - .01), 1.80, 1.14], [S * 1.17, 1.82, 1.24], [S * 1.17, 1.62, 1.24], [S * (W - .01), 1.60, 1.14]], .018, 6, .05); box(s, TRIM, S * 1.235, 1.76, 1.27, .20, .34, .11, .03); box(s, raw(150), S * 1.235, 1.76, 1.212, .165, .30, .008, 0);
    box(s, C.rubber, S * wx, .40, zb - .74, .36, .42, .028, 0);
  }

  // 앞 엔진룸: 앞으로 낮아지는 각진 덮개
  const ring = (z, w, y1, y2, wt) => [[-w, 1.11, z], [w, 1.11, z], [w, y1, z], [wt, y2, z], [-wt, y2, z], [-w, y1, z]];
  loft(s, ARMOR, [ring(1.23, 1.0, 1.60, 1.80, .86), ring(2.38, .97, 1.52, 1.68, .80), ring(2.74, .93, 1.45, 1.55, .77)], true, 15);
  const hood = surface((x, z) => [x, z < 2.38 ? 1.80 - (z - 1.23) * .12 / 1.15 : 1.68 - (z - 2.38) * .13 / .36, z], [0, 1, 0]);
  line(s, BLACK, hood, [[-.62, 1.34], [-.58, 2.36]], .012); line(s, BLACK, hood, [[.62, 1.34], [.58, 2.36]], .012); box(s, TRIM, 0, 1.80, 1.75, .62, .05, .42, .015);
  both(S => { tube(s, BLACK, [[S * .66, 1.72, 2.05], [S * .66, 1.80, 2.05], [S * .42, 1.80, 2.10], [S * .42, 1.72, 2.10]], .014, 6, .03); for (let i = 0; i < 4; i++) box(s, BLACK, S * 1.0, 1.36 + i * .05, 1.36, .02, .02, .22, 0); });
  text(s, 'POLICE', .10, (u, v) => ({ p: hood(u, 2.55 - v), n: [0, .94, .34] }), 1.0);
  // 앞면: 가로살 그릴, 살 뒤의 둥근 전조등, 격자 안의 작은 빨강과 파랑 등
  box(s, EDGE, 0, 1.27, 2.72, 1.84, .40, .10, .015); const f = surface((x, y) => [x, y, 2.772], [0, 0, 1]);
  decal(s, C.void, f, rect(-.50, .50, 1.10, 1.44), .003, 1); for (let i = 0; i < 5; i++) box(s, EDGE, 0, 1.115 + i * .076, 2.79, 1.0, .034, .05, 0);
  both(S => {
    decal(s, C.void, f, rect(.56, .89, 1.10, 1.44).map(([x, y]) => [S * x, y]), .003, 1); for (let i = 0; i < 5; i++) for (const [a, c] of i > 0 && i < 4 ? [[.56, .63], [.83, .89]] : [[.56, .89]]) box(s, EDGE, S * (a + c) / 2, 1.115 + i * .076, 2.79, c - a, .030, .05, 0);
    lathe(s, BLACK, [S * .73, 1.267, 2.775], [0, 0, 1], [[0, .098], [.045, .098], [.045, .084, STEEL], [.018, .078, STEEL]], 14); decal(s, C.lamp, surface((x, y) => [x, y, 2.795], [0, 0, 1]), circle(S * .73, 1.267, .076, 12), .002, 1);
    const q = S > 0 ? r : b; box(q, S > 0 ? em : blue, S * .26, 1.385, 2.835, .15, .042, .03, 0); box(s, BLACK, S * .26, 1.385, 2.815, .18, .06, .02, 0);
    box(s, C.amber, S * .905, 1.27, 2.785, .03, .12, .02, 0);
  });
  // 두꺼운 앞 범퍼: 가운데가 나온 각진 판, 견인 고리와 안개등 구멍, 윈치 줄과 갈고리
  const B = (y, o = 0) => [[-1.13, y, 2.50], [1.13, y, 2.50], [1.13, y, 2.74 - o], [.70, y, 3.03 - o], [-.70, y, 3.03 - o], [-1.13, y, 2.74 - o]];
  loft(s, EDGE, [B(.56, .07), B(.64), B(.94), B(1.03, .10)].map(q => q.reverse()), true, 15);
  const bf = surface((x, y) => [x, y, 3.03 - max(0, Math.abs(x) - .70) * .29 / .43], (x) => [Math.sign(x) * .3, 0, 1]);
  both(S => { decal(s, C.void, bf, circle(S * .87, .80, .082, 12), .004, 1); lathe(s, STEEL, bf(S * .87, .80, 0), [S * .55, 0, 1], [[.0, .10], [.012, .098], [.012, .082]], 12);
    box(s, STEEL, S * .56, .80, 3.035, .035, .14, .02, 0); tube(s, STEEL, [[S * .52, .84, 3.03], [S * .52, .74, 3.045], [S * .60, .74, 3.045], [S * .60, .84, 3.03]], .013, 5, .02); bar(s, EDGE, [S * .44, 1.0, 2.90], [S * .36, 1.42, 2.83], .05, .03); });
  box(s, C.void, 0, .66, 3.03, .34, .08, .03, 0); cyl(s, STEEL, [-.13, .66, 3.045], [.13, .66, 3.045], .02, 8); tube(s, STEEL, [[0, .66, 3.045], [0, .58, 3.045], [.035, .56, 3.045]], .016, 5, .01); plate(s, 0, .845, 3.032, 1, .52, .11, false);
  // 차대, 바퀴
  box(s, BLACK, 0, .84, 1.95, 1.24, .56, 1.5, .02); both(S => { box(s, TRIM, S * .45, .66, -.3, .09, .20, 5.0, .01); box(s, raw(44), S * .5, R + .12, za, .08, .06, 1.0, .01); box(s, raw(44), S * .5, R + .12, zb, .08, .06, 1.1, .01); }); prism(s, BLACK, rect(zb - .60, zb + .60, .74, 1.13), 'x', -.80, .80, .01);
  for (const z of [za, zb]) { cyl(s, C.dark, [-.8, R, z], [.8, R, z], .07, 10); lathe(s, C.dark, [.1, R, z - .18], [0, 0, 1], [[0, 0], [0, .08], [.16, .19], [.34, .10], [.36, 0]], 12); } cyl(s, raw(60), [W - .30, .52, -2.4], [W - .30, .52, -2.95], .045, 10);
  for (const z of [za, zb]) both(S => wheel(s, S * wx, R, z, .33, S, 'front', { rim: raw(34) }));

  // 뒤: 양쪽 여닫이문, 세 칸 등, 발판
  const back = surface((x, y) => [x, y, z0], [0, 0, -1]); both(S => { const p = rect(.02, .84, .92, 2.30, .04).map(([x, y]) => [S * x, y]); bead(s, BLACK, back, S > 0 ? p : p.reverse(), .014, .004); const w = rect(.24, .64, 1.78, 2.10).map(([x, y]) => [S * x, y]); decal(s, BLACK, back, w.map(([x, y]) => [x + Math.sign(x - S * .44) * .035, y + Math.sign(y - 1.94) * .035]), .006, 1); decal(s, sky(1.7, 2.2), back, w, .014, .4);
    box(s, STEEL, S * .12, 1.38, z0 - .03, .05, .24, .05, .006); for (const y of [1.12, 1.60, 2.14]) box(s, TRIM, S * .88, y, z0 - .015, .12, .07, .04, 0); tailLamp(s, S, .93, 1.32, z0 - .015, true); tube(s, BLACK, [[S * .99, 1.62, z0], [S * .99, 1.62, z0 - .06], [S * .99, 2.2, z0 - .06], [S * .99, 2.2, z0]], .014, 6, .04); });
  text(s, 'POLICE', .115, (u, v) => ({ p: [-u, 1.65 + v, z0], n: [0, 0, -1] }), 1.05);
  box(s, TRIM, 0, .58, z0 - .03, 1.9, .06, .11, .01); for (let i = 0; i < 8; i++) box(s, i % 2 ? WHITE : YELLOW, -.84 + i * .24, .58, z0 - .087, .235, .036, .006, 0); plate(s, 0, .74, z0 - .012, -1, .52, .11, false); both(S => bar(s, TRIM, [S * .45, .66, z0 + .1], [S * .45, .58, z0 - .02], .07));

  // 포탑: 벌어진 팔각 방탄판, 앞 방패와 총안, 뒤로 젖힌 둥근 덮개
  const tz = -.42, oct = (r0, y) => Array.from({ length: 8 }, (_, i) => { const a = (i + .5) * PI / 4; return [r0 * cos(a) * .92, y, tz + r0 * sin(a)]; }), lip = roof + .075;
  lathe(s, BLACK, [0, lip - .01, tz], [0, 1, 0], [[0, .70], [.05, .69], [.05, .52], [.02, .50, raw(16)], [.02, 0, raw(16)]], 18);
  { const lo = oct(.60, lip + .04), hi = oct(.72, lip + .34), li = oct(.575, lip + .04), hh = oct(.695, lip + .34); for (let i = 0; i < 8; i++) { if (i === 1) continue; const j = (i + 1) % 8; s.next(10); s.quad(ARMOR, lo[j], lo[i], hi[i], hi[j]); s.quad(raw(28), li[i], li[j], hh[j], hh[i]); s.quad(EDGE, hi[j], hi[i], hh[i], hh[j]); if (i === 0) s.quad(EDGE, lo[j], hi[j], hh[j], li[j]); if (i === 2) s.quad(EDGE, lo[i], li[i], hh[i], hi[i]); } }
  s.at([0, lip + .06, tz + .74], [-.10, 0, 0], q => { prism(q, ARMOR, rect(-.50, .50, 0, .52), 'z', -.012, .012, .004, [roundPoly([[-.07, .26], [-.07, .44], [.07, .44], [.07, .26]], .04)], 20); box(q, TRIM, 0, .45, .03, .20, .05, .05, 0); both(e => bar(q, TRIM, [e * .30, .10, -.01], [e * .30, .02, -.20], .04)); for (let i = 0; i < 6; i++) box(q, STEEL, -.40 + i * .16, .06, .014, .022, .022, .008, 0); });
  s.at([0, lip + .06, tz - .74], [.22, 0, 0], q => { const o = roundPoly([[-.44, 0], [.44, 0], [.44, .60], [-.44, .60]], [.05, .05, .30, .30]); prism(q, ARMOR, o, 'z', -.03, .012, .008, [], 25); prism(q, TRIM, o.map(([x, y]) => [x * .80, .06 + y * .80]), 'z', .010, .028, .004, [], 25); bar(q, STEEL, [-.12, .30, .045], [.12, .30, .045], .03); both(e => box(q, TRIM, e * .28, .02, .01, .09, .10, .08, .01)); });

  // 앞유리 위의 작은 경광등 줄과 뒤 모서리의 경광등
  box(s, BLACK, 0, roof + .105, .60, 1.56, .05, .12, .01);
  both(S => { const q = S > 0 ? r : b, e = S > 0 ? em : blue; for (const x of [.13, .30, .47]) box(q, e, S * x, roof + .155, .60, .145, .062, .09, 0); for (const x of [.61, .72]) box(s, C.amber, S * x, roof + .155, .60, .07, .055, .08, 0); box(q, e, S * .84, roof + .125, z0 + .10, .15, .09, .09, 0); box(s, BLACK, S * .84, roof + .075, z0 + .10, .18, .02, .12, 0); });
  cyl(s, BLACK, [-.86, roof + .06, -.05], [-.86, roof + .72, -.09], .007, 5);

  const door = part(g, 'door-0', d, [W, 1.62, 1.10]); door.userData.side = 1; door.userData.mode = 'swing';
  part(g, 'body', s); part(g, 'em-red', r); part(g, 'em-blue', b);
  return [[-.50, .95, .28], [.50, .95, .28]];
}
