// 지방 선로 열차를 가까이서 볼 때 쓰는 정밀 모델(trains.js가 카메라 가까운 차에만 씀). 멀리서는 trains.js의 가벼운 한 덩어리를 쓴다.
//   길이, 폭, 높이, 대차 자리는 trains.js와 같고 치수와 색은 추정. 상표, 글자, 특정 운영사 도장은 넣지 않는다.
import { railKit, toGeometry, section, wall, curve, mat, label } from './rail-kit.js';
import { itx } from './train-models-itx.js';
export { kitMaterial as carMaterial } from './rail-kit.js';
const { sin, cos, abs, min, max, sqrt, PI } = Math;
// 칠
const WHITE = mat(.8, .81, .82, .32, .05), ROOF = mat(.2, .21, .225, .62, .1), ROOF2 = mat(.3, .31, .325, .6, .15), NAVY = mat(.028, .062, .19, .3, .1), DARK = mat(.022, .024, .027, .75, .1);
const IRON = mat(.055, .056, .06, .7, .3), FRAME = mat(.1, .105, .11, .6, .3), STEEL = mat(.42, .43, .44, .34, .85), WORN = mat(.2, .19, .18, .45, .7), TYRE = mat(.15, .125, .11, .55, .55), RUBBER = mat(.012, .012, .013, .85, 0), SHAFT = mat(.3, .3, .31, .3, .85);
const GLASS = mat(.02, .026, .031, .06, .25), PANE = mat(.05, .047, .042, .08, .15, 5), DOORPANE = mat(.045, .043, .04, .08, .15, 3.4), SEAT = mat(.028, .034, .05, .75, 0, 1.6), BLIND = mat(.15, .142, .125, .6, 0, 1.2);
const LAMP = mat(1, .95, .8, .1, 0, 1), REDLAMP = mat(.75, .02, .015, .15, 0, 1.4), CHROME = mat(.62, .63, .65, .15, .95), AMBER = mat(.8, .33, .03, .3), LED = mat(.95, .4, .05, .4, 0, 1.6), SIGN = mat(.014, .014, .015, .3, .1), MARK = mat(.05, .06, .075, .5), MARKW = mat(.72, .73, .74, .45), BROWN = mat(.17, .055, .03, .5), COPPER = mat(.32, .14, .06, .45, .6), YELLOW = mat(.78, .5, .03, .42);

// 바퀴 한 쌍: 답면, 플랜지, 오목한 판, 허브, 차축
function axle(k, z, r, plain) {
  if (k.lite) { k.sides(() => k.lathe([.68, r, z], [1, 0, 0], [[0, r], [.15, r], [.15, 0]], WORN)); return; }
  if (!plain) k.rod([-.8, r, z], [.8, r, z], .085, WORN, 12);
  if (k.fine) {
    k.sides(() => { k.lathe([.68, r, z], [1, 0, 0], [[0, .1], [0, r + .028], [.028, r + .03], [.04, r + .004], [.155, r - .012], [.16, r - .07], [.125, r - .085], [.105, r * .5], [.15, r * .36], [.2, r * .34], [.2, 0]], i => i < 4 ? SHAFT : i < 6 ? TYRE : i < 8 ? WORN : IRON, 28); k.lathe([.27, r, z], [1, 0, 0], [[0, .12], [0, .3], [.09, .3], [.09, .12]], SHAFT, 12); });
    return;
  }
  k.sides(() => k.lathe([.68, r, z], [1, 0, 0], [[0, r + .029], [.04, r + .004], [.155, r - .012], [.12, r - .08], [.14, r * .36], [.2, 0]], i => i < 2 ? SHAFT : i < 3 ? TYRE : i < 4 ? WORN : IRON, 16));
}
const spring = (k, x, z, y0, y1, r, m, turns = 5) => { const p = [[0, 0]]; for (let i = 0; i <= turns * 2; i++) p.push([(y1 - y0) * i / (turns * 2), r * (i % 2 ? .72 : 1)]); p.push([y1 - y0, 0]); k.lathe([x, y0, z], [0, 1, 0], p, m, 12, 70); };
// 객차 대차: 가운데가 낮은 용접 틀, 축상과 코일 스프링, 공기 스프링, 댐퍼, 디스크 제동
export function bogie(k, z, { r = .43, base = 2.5, x = 1.0, top = .98, m = FRAME, axles, air = true, damper = true, plain = false } = {}) {
  const A = axles || [-base / 2, base / 2], end = A.at(-1) + .42;
  k.at({ z }, () => {
    for (const a of A) axle(k, a, r, plain);
    k.sides(() => {
      const st = [[-end, .56, .74], [-end + .3, .53, .78]]; for (let i = 0; i + 1 < A.length; i++) { const l = A[i], q = A[i + 1], d = (q - l) / 2; st.push([l + .28, .54, .8], [l + d * .55, .33, .6], [q - d * .55, .33, .6], [q - .28, .54, .8]); }
      st.push([end - .3, .53, .78], [end, .56, .74]); k.plate(k.lite ? st.filter((_, i) => i !== 1 && i !== st.length - 2) : st, x - .08, x + .08, m); if (k.lite) return;
      for (const a of A) {
        k.box(x + .02, r, a, .2, .27, .34, m, .04); k.lathe([x + .1, r, a], [1, 0, 0], [[0, .135], [.05, .135], [.075, .1], [.075, .05], [.1, .045], [.1, 0]], i => i < 2 ? IRON : STEEL, 18);
        if (!plain) for (const s of [-.23, .23]) spring(k, x + .01, a + s, r + .02, .56, .075, WORN, 3);
        if (damper) k.rod([x + .13, r + .05, a + Math.sign(a || 1) * .2], [x + .13, .82, a + Math.sign(a || 1) * .24], .032, IRON, 8);
      }
      for (let i = 0; i + 1 < A.length; i++) { const c = (A[i] + A[i + 1]) / 2; if (air) k.lathe([x - .02, .58, c], [0, 1, 0], [[0, 0], [0, .24], [.07, .29], [.15, .3], [.24, .27], [.29, .22], [.29, 0]], i => i < 1 ? IRON : RUBBER, 18, 60); else for (const s of [-.17, .17]) spring(k, x, c + s, .36, .66, .11, WORN, 4); k.box(x + .1, .47, c, .07, .2, .5, IRON, .015); }
      if (damper) { k.rod([x + .16, .78, -.25], [x + .16, .82, .72], .04, WORN, 10); k.rod([x + .16, .82, .72], [x + .16, .83, .98], .024, SHAFT, 8); }
    });
    if (k.lite) { k.box(0, .7, 0, x * 2 - .1, .5, .9, DARK); return; }
    k.box(0, .58, 0, x * 2 - .1, .2, .5, m, .03); for (const s of [-end + .08, end - .08]) k.box(0, .65, s, x * 2 - .1, .11, .13, m, .02);
    k.box(0, .82, 0, .9, top - .74, .9, DARK, .03);
  });
}
// 화차 대차: 활 모양 주강 옆틀과 가운데 코일 스프링
function truck(k, z, r = .43) {
  k.at({ z }, () => {
    for (const a of [-.88, .88]) axle(k, a, r);
    k.box(0, .6, 0, 2.05, .26, .36, IRON, .04);
    k.sides(() => {
      k.plate([[-1.12, .4, .52], [-.72, .4, .58], [-.42, .6, .8], [0, .68, .84], [.42, .6, .8], [.72, .4, .58], [1.12, .4, .52]], .94, 1.08, FRAME);
      k.plate([[-.72, .4, .54], [-.4, .19, .32], [0, .17, .28], [.4, .19, .32], [.72, .4, .54]], .94, 1.08, FRAME);
      if (k.lite) return;
      for (const s of [-.24, .24]) k.box(1.01, .56, s * 1.16, .13, .3, .07, FRAME, .01);
      for (const s of [-.13, .13]) spring(k, 1.01, s, .27, .56, .1, WORN, 4);
      for (const a of [-.88, .88]) { k.box(1.02, r, a, .2, .24, .27, FRAME, .03); k.lathe([1.12, r, a], [1, 0, 0], [[0, .11], [.05, .11], [.07, .08], [.07, 0]], WORN, 14); }
      for (const a of [-.88, .88]) k.box(.75, r, a * .46, .14, .34, .06, WORN, .01);
    });
  });
}
// 연결기와 공기 호스(앞 끝 z)
export function coupler(k, z, y = .88) {
  k.box(0, y, z - .22, .2, .2, .5, IRON, .03); k.box(-.05, y, z + .1, .34, .3, .22, WORN, .05); k.box(.15, y, z + .22, .13, .28, .16, WORN, .05);
  k.sides(() => k.tube([[.42, y + .08, z - .28], [.42, y + .02, z - .1], [.4, y - .28, z + .02], [.3, y - .4, z + .06], [.2, y - .36, z + .08]], .026, RUBBER, 7));
}
// 옆면 차량 번호(z 자리, 높이 y): 양쪽 다 바르게 읽힌다. 번호는 지어낸 것
export const sideNo = (k, S, text, z, y, h, m) => { if (!k.lite) k.sides(sx => label(k, text, (u, v) => [S.side(y + v) + .013, y + v, z - sx * u], h, m, { flip: sx < 0 })); };
// 차 밑 기기 상자: 뚜껑 줄, 손잡이, 통풍창
export function under(k, items, x = 1.24) {
  k.sides(sx => { for (const [z, w, h, kind, side = 0] of items) { if (side && side !== sx) continue; const y = 1.0 - h / 2;
    if (kind === 'tank') { k.lathe([x - .3, y, z - w / 2], [0, 0, 1], [[0, 0], [.02, h * .3], [.08, h * .46], [w - .08, h * .46], [w - .02, h * .3], [w, 0]], WORN, 16, 45); for (const s of [-.3, .3]) k.box(x - .3, y + .05, z + s * w, h * 1.02, h, .05, IRON, .01); continue; }
    k.box(x - .36, y, z, .72, h, w, IRON, .03); if (k.lite) continue; const n = max(1, Math.round(w / .75)), p = w / n;
    for (let i = 0; i < n; i++) { const c = z - w / 2 + p * (i + .5); if (kind === 'vent') for (let j = 0, v = k.fine ? 6 : 3; j < v; j++) k.box(x + .004, y - h / 2 + h * (j + 1) / (v + 1), c, .02, h * .4 / v, p * .82, FRAME, .006); else { k.box(x + .006, y, c, .02, h * .84, p * .9, FRAME, .008); k.box(x + .024, y + h * .2, c, .02, .03, .12, STEEL, .006); } }
  } });
}
// 지붕 위 냉방기: 둥근 상자, 옆 통풍창, 송풍기 두 개
export function aircon(k, z, y, L = 2.6, W = 1.7, m = ROOF2, fans = 2, plain = false) {
  k.box(0, y + .1, z, W, .28, L, m, .07); k.sides(() => { if (!k.lite) for (let i = 0; i < 5; i++) { const c = z + L * (i - 2) * .18, q = W / 2 + .006; k.quad([q, y + .035, c + L * .07], [q, y + .035, c - L * .07], [q, y + .165, c - L * .07], [q, y + .165, c + L * .07], DARK); } });
  for (let i = 0; i < fans; i++) fan(k, 0, y + .24, z + (i - (fans - 1) / 2) * L / fans, .36, plain);
}
function fan(k, x, y, z, r, plain) { if (k.lite || plain) { const n = plain && !k.lite ? 12 : 6; k.fan(Array.from({ length: n }, (_, i) => [x + r * cos(-i * 2 * PI / n), y + .05, z + r * sin(-i * 2 * PI / n)]), DARK); return; } k.lathe([x, y, z], [0, 1, 0], [[0, r + .05], [.045, r + .04], [.045, r], [.008, r - .01], [.008, 0]], i => i < 3 ? FRAME : DARK, 22); for (let i = 0; i < 6; i++) { const a = i * PI / 3; k.tube([[x, y + .02, z], [x + cos(a) * r * .95, y + .024, z + sin(a) * r * .95]], .035, IRON, 4); } k.lathe([x, y + .01, z], [0, 1, 0], [[0, .08], [.04, .07], [.045, 0]], WORN, 10); }
const insulator = (k, x, y, z, h = .3, r = .075) => { const p = [[0, 0]]; for (let i = 0; i < 4; i++) p.push([h * i / 4, r * .55], [h * (i + .35) / 4, r], [h * (i + .6) / 4, r * .55]); p.push([h, r * .55], [h, 0]); k.lathe([x, y, z], [0, 1, 0], p, BROWN, 12, 40); };
// 외팔 집전장치: 바닥 틀, 애자, 아래 팔, 위 팔, 습판. up이면 전차선 높이 쪽으로 편다.
//   전차선은 레일 윗면 위 4.98 m(railways.js)이라 습판 윗면을 거기에 맞춘다. top을 주면 그 높이까지
export const WIRE = 4.98;
export function pantograph(k, z, y, reach = 1, up = true, top = WIRE) {
  const hy = up ? top - y - .042 : .58, ky = up ? .4 + (hy - .4) * .44 : .5;
  k.at({ z, y, sz: reach }, () => {
    if (k.lite) { k.box(0, .2, 0, 1.0, .3, 1.4, WORN); k.tube([[0, .4, -.45], [0, ky, 1.08], [0, hy, -.12]], .06, STEEL); return; }
    for (const s of [-.62, .62]) for (const x of [-.5, .5]) insulator(k, x, 0, s);
    k.sides(() => k.box(.5, .34, 0, .07, .07, 1.5, WORN, .012)); for (const s of [-.62, 0, .62]) k.box(0, .34, s, 1.06, .06, .07, WORN, .012);
    const kn = [0, ky, 1.08], hd = [0, hy, -.12];
    k.tube([[0, .4, -.45], kn], .055, STEEL, 10); k.tube([[.12, .4, -.25], [.08, kn[1] - .07, kn[2] - .02]], .02, WORN, 6); k.rod([-.14, .4, -.45], [.14, .4, -.45], .07, WORN, 12); k.rod([-.12, kn[1], kn[2]], [.12, kn[1], kn[2]], .05, WORN, 10);
    k.sides(() => k.tube([[.08, kn[1], kn[2]], [.32, hd[1] - .08, hd[2]]], .026, STEEL, 8)); k.rod([-.36, hd[1] - .08, hd[2]], [.36, hd[1] - .08, hd[2]], .025, STEEL, 8);
    for (const s of [-.17, .17]) { k.box(0, hd[1] + .02, hd[2] + s, 1.05, .035, .05, DARK, .008); k.sides(() => k.tube([[.52, hd[1] + .02, hd[2] + s], [.68, hd[1], hd[2] + s], [.8, hd[1] - .09, hd[2] + s], [.86, hd[1] - .2, hd[2] + s]], .016, STEEL, 6)); }
    k.sides(() => k.box(.4, hd[1] - .03, hd[2], .035, .05, .42, WORN, .008));
  });
}
// 지붕: 단면의 지붕 고리를 양쪽으로 이어 z를 따라 밀고, 처마에 물받이
function roofing(k, S, z0, z1, m, ribs = 0) {
  const half = k.lite ? S.roof.filter((_, i, a) => i % 2 === 0 || i === a.length - 1) : S.roof, ring = [...half.slice(0, -1).map(([x, y]) => [-x, y]), ...half.slice().reverse()], Z = [z0, z1]; // 왼쪽 처마에서 오른쪽 처마로
  k.grid(ring.map(([x, y]) => Z.map(z => [x, y, z]).reverse()), m);
  if (!k.lite) k.sides(() => k.box(S.side(S.yr) + .004, S.yr, (z0 + z1) / 2, .035, .045, z1 - z0, m, .01));
  for (let i = k.fine ? 1 : 2; i < ribs && !k.lite; i += k.fine ? 1 : 3) { const z = z0 + (z1 - z0) * i / ribs, q = ring.filter((_, j) => j % 2 === 0); k.tube(q.map(([x, y]) => [x * .998, y - .004, z]), .016, m, 3); }
}
export const outline = S => [...S.pts, ...S.pts.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
export const cap = (k, S, z, m) => k.fan(outline(S).filter((_, i) => !k.lite || i % 3 === 0).map(([x, y]) => [x, y, z]), m);
// 차와 차 사이 통로 주름막과 끝 벽의 문
export function gangway(k, z, w = 1.34, y0 = 1.05, y1 = 3.2, len = .4) {
  if (k.lite) k.box(0, (y0 + y1) / 2 + .05, z + len / 2, w + .2, y1 - y0 + .1, len, RUBBER); // 멀리서는 주름 없는 한 덩어리
  if (k.lite) return; const n = k.fine ? 7 : 4; for (let i = 0; i < n; i++) { const t = i % 2 ? .05 : 0, q = z + len * i / n; k.sides(() => k.box(w / 2 + .05 - t, (y0 + y1) / 2, q + .03, .12, y1 - y0, len / n * .92, RUBBER, .012)); k.box(0, y1 + .05 - t, q + .03, w + .2 - 2 * t, .12, len / n * .92, RUBBER, .012); }
  k.box(0, (y0 + y1) / 2, z + .03, w, y1 - y0, .04, IRON, .01); k.box(0, y0 - .02, z + len / 2, w, .05, len, WORN, .01);
}
const seatsIn = (z0, z1, pitch, m = SEAT) => { const o = []; for (let z = z0 + pitch * .4; z < z1; z += pitch) o.push([z, .44, .34, m]); return o; };
const windowRow = (from, to, n, y0, y1, o) => Array.from({ length: n }, (_, i) => { const p = (to - from) / n, z0 = from + i * p, z1 = z0 + p; return { z0, z1, y0, y1, draw: d => d.hole(z0, z1, y0, y1, { ...o, blind: o.blinds && (i * 7 + 3) % 5 < 2 ? [(y1 - y0) * (i % 3 === 0 ? .55 : .28), BLIND] : null, seats: o.pitch ? seatsIn(z0, z1, o.pitch) : null }) }; });
const wallsBetween = (cols, z0, z1) => { const o = []; let z = z0; for (const c of cols.slice().sort((a, b) => a.z0 - b.z0)) { if (c.z0 > z + .001) o.push({ z0: z, z1: c.z0 }); o.push(c); z = c.z1; } if (z < z1 - .001) o.push({ z0: z, z1 }); return o; };
// 옆으로 여는 한 짝 문: 얕게 들어간 문짝, 창, 손잡이, 발판
function leafDoor(z0, z1, y0, y1, m, { win = [2.0, 2.6], fill = m, r = .07, pane = DOORPANE, step = true, rail = false } = {}) {
  return { z0, z1, y0, y1, open: true, draw(d) {
    const [a, b] = win, off = d.k.lite ? 0 : -.035, x = y => d.X(z0, y)[0];
    if (!d.k.lite) d.hole(z0, z1, y0, y1, { r: .004, deep: .036, seg: 2 });
    d.band(z0, z1, y0, a, off); d.band(z0, z1, b, y1, off); d.hole(z0, z1, a, b, { fill, edge: { z: (z1 - z0) * .2, y: .012 }, r, off, rim: RUBBER, rimW: .022, lip: .006, deep: .02, glass: pane });
    d.k.box(x(a - .3) - .018, a - .3, z0 + .13, .035, .17, .04, CHROME, .01); d.k.box(x(y0) + .005, y0 - .01, (z0 + z1) / 2, .06, .03, z1 - z0, STEEL, .008);
    if (step) { for (let i = 0; i < 2; i++) d.k.box(x(y0) - .06, y0 - .16 - i * .24, (z0 + z1) / 2, .22, .035, z1 - z0 - .1, WORN, .01); for (const z of [z0 + .07, z1 - .07]) d.k.box(x(y0) - .07, y0 - .2, z, .2, .46, .025, IRON, .006); }
    if (rail) for (const z of [z0 - .07, z1 + .07]) handrail(d.k, x(2), z, y0 + .05, y0 + 1.3);
  } };
}
const handrail = (k, x, z, y0, y1, m = CHROME) => { k.tube([[x - .01, y0, z], [x + .06, y0 + .04, z], [x + .07, y0 + .1, z], [x + .07, y1 - .1, z], [x + .06, y1 - .04, z], [x - .01, y1, z]], .017, m, 8); };
const withKit = (k, cols) => cols.map(c => c.draw ? { ...c, draw: d => c.draw({ ...d, k }) } : c);
// 옆벽 통풍창: 들어간 틀 안의 비스듬한 날
const louver = (z0, z1, y0, y1, n, fill, m = IRON) => ({ z0, z1, y0, y1, draw(d) { d.hole(z0, z1, y0, y1, { fill, edge: .03, r: .03, deep: .045, rim: FRAME, rimW: .03, lip: .008, glass: d.k.lite ? m.map((v, i) => i < 3 ? v * .45 : v) : DARK, seg: 3 }); if (d.k.lite) return; const h = (y1 - y0 - .14) / n; for (let i = 0; i < n; i++) { const y = y0 + .07 + h * i, x = d.X(z0, y)[0]; d.k.quad([x - .036, y, z1 - .07], [x - .036, y, z0 + .07], [x - .004, y + h * .8, z0 + .07], [x - .004, y + h * .8, z1 - .07], m); d.k.quad([x - .004, y + h * .8, z1 - .07], [x - .004, y + h * .8, z0 + .07], [x - .04, y + h * .84, z0 + .07], [x - .04, y + h * .84, z1 - .07], m); } } });
export const lampUnit = (k, x, y, z, r, m, d = [0, 0, 1]) => { k.lathe([x, y, z], d, [[-.06, r + .025], [.02, r + .025], [.03, r + .005], [.012, r * .98]], CHROME, 22, 40); k.lathe([x, y, z], d, [[.012, r * .98], [.02, r * .6], [.026, 0]], m, 22, 60); };

// KTX 동력차: 몸통 뒤에서 코끝까지 한 곡면. 코는 단면을 줄이며 둥글게 닫고, 앞 유리와 전조등은 같은 곡면 위에 얹는다.
function ktxPower(k, tail) {
  const L = 22, nose = 4.8, zb = L / 2 - nose, B = [[.95, 1.2, WHITE], [1.2, 1.38, NAVY], [1.38, 2.0, WHITE], [2.0, 2.6, NAVY], [2.6, 3.45, WHITE]];
  const S = section(1.405, .95, 3.45, 4.05, { cuts: [1.2, 1.38, 2.0, 2.6], tuck: .2, n: k.lite ? 5 : 10 }), sn = k.lite ? 8 : k.fine ? 30 : 20, sm = k.lite ? 2 : k.fine ? 8 : 6;
  // 실물처럼 뭉툭한 코: 앞 유리는 45도쯤 서고, 짧은 덮개 아래에서 앞면이 거의 곧게 떨어진다. 폭은 끝까지 넓다
  const top = curve([[0, 4.05], [.1, 4.03], [.2, 3.93], [.27, 3.74], [.37, 3.27], [.46, 2.88], [.56, 2.73], [.7, 2.52], [.82, 2.29], [.92, 2.07], [1, 1.9]]), wid = curve([[0, 1], [.3, .99], [.5, .95], [.7, .88], [.86, .8], [1, .7]]), low = curve([[0, .95], [.45, .9], [.75, .8], [1, .78]]), rnd = curve([[0, 0], [.25, .06], [.5, .26], [.75, .52], [1, .7]]);
  const half = S.pts, len = [0]; for (let i = 1; i < half.length; i++) len.push(len[i - 1] + Math.hypot(half[i][0] - half[i - 1][0], half[i][1] - half[i - 1][1]));
  const T1 = len.map(l => { const a = (-62 + 152 * l / len.at(-1)) * PI / 180; return [max(0, cos(a)) ** .6, ((sin(a) + sin(62 * PI / 180)) / (1 + sin(62 * PI / 180))) ** .8]; });
  // u: 0 오른쪽 아래 .. n 꼭대기 .. 2n 왼쪽 아래(고리 번호), s: 0 몸통 .. 1 코끝
  const n = half.length - 1, ringPt = (i, s) => {
    const j = i <= n ? i : 2 * n - i, sg = i <= n ? 1 : -1, r = rnd(s), hw = S.hw * wid(s), yb = low(s), yt = top(s), x = hw * ((1 - r) * half[j][0] / S.hw + r * T1[j][0]), y = yb + (yt - yb) * ((1 - r) * (half[j][1] - S.y0) / (S.h - S.y0) + r * T1[j][1]);
    const q = s > .88 ? max(0, 1 - ((s - .88) / .12) ** 2.3) ** (1 / 2.3) : 1, yc = 1; return [sg * x * q, yc + (y - yc) * q, zb + nose * s];
  };
  // 유리와 등은 곡선이 아니라 실제로 그린 면 위에 앉힌다
  const lerp3 = (a, b, f) => a.map((v, c) => v + (b[c] - v) * f);
  const surf = (u, s) => { const i = max(0, min(2 * n - 1, Math.floor(u))), f = u - i; let j = 0; while (j < st.length - 2 && s > st[j + 1]) j++; const at = q => lerp3(ringPt(i, q), ringPt(i + 1, q), f); return lerp3(at(st[j]), at(st[j + 1]), (s - st[j]) / (st[j + 1] - st[j])); };
  const st = []; for (let i = 0; i <= sn; i++) st.push(.88 * i / sn); for (let i = 1; i <= sm; i++) st.push(.88 + .12 * sin(i / sm * PI / 2));
  const bandOf = j => { const q = j < n ? j : 2 * n - 1 - j, y = (half[q][1] + half[q + 1][1]) / 2; return y > 3.45 ? null : B.find(b => y < b[1])[2]; };
  // 행을 고리 방향으로 두어(오른쪽 아래에서 위로) 겉면이 바깥을 본다
  const R = []; for (let j = 2 * n; j >= 0; j--) R.push(st.map(s => ringPt(j, s)).reverse());
  k.grid(R, (i, j) => { const q = 2 * n - 1 - i, s = st[st.length - 2 - j]; const b = bandOf(q); return b === null ? (s < .06 ? ROOF : WHITE) : b === NAVY && s > .92 ? WHITE : b; }, { crease: 50 });
  k.grid([ringPt(2 * n, 0), ringPt(0, 0)].map((_, e) => st.map(s => ringPt(e ? 0 : 2 * n, s))), WHITE, { crease: 60 }); // 배
  // 곡면 위 조각: 가운데 (uc, sc), 반폭 (uh, sh), 둥근 모서리. 가장자리는 곡면 아래에서 솟는다
  const patch = (uc, uh, sc, sh, m, { rise = .014, round = .42, nu = 14, ns = 10, rim, rimW = .12, slant = 0 } = {}) => {
    if (k.lite) rise += .04; nu = k.lite ? 8 : nu; ns = k.lite ? 6 : ns;
    const row = p => Array.from({ length: ns + 1 }, (_, j) => { const q = -1 + 2 * j / ns, a = p * sqrt(1 - q * q * round), b = q * sqrt(1 - p * p * round), u = uc + a * uh, s = sc + b * sh + slant * a, e = .02, P = surf(u, s), U = surf(u + .3, s).map((v, c) => v - surf(u - .3, s)[c]), V = surf(u, s + e).map((v, c) => v - surf(u, s - e)[c]), N = [V[1] * U[2] - V[2] * U[1], V[2] * U[0] - V[0] * U[2], V[0] * U[1] - V[1] * U[0]], l = Math.hypot(...N) || 1, edge = max(abs(p), abs(q)), h = edge > .999 ? -.012 : edge > 1 - rimW ? rise : rise - .003; return P.map((v, c) => v - N[c] / l * h); });
    const g = []; for (let i = 0; i <= nu; i++) g.push(row(1 - 2 * i / nu).reverse()); k.grid(g, (i, j) => { const a = max(abs(1 - 2 * (i + .5) / nu), abs(1 - 2 * (j + .5) / ns)); return rim && a > 1 - rimW * 1.3 ? rim : m; }, { crease: 60 });
  };
  const iu = y => { let i = 0; while (half[i + 1][1] < y) i++; return i + (y - half[i][1]) / (half[i + 1][1] - half[i][1]); };
  const wide = n - iu(3.2); for (const s of [1, -1]) patch(n + s * wide * .5, wide * .535, .362, .083, GLASS, { rim: RUBBER, round: .035, nu: 12, ns: 12, rise: .018, rimW: .09 }); // 두 장짜리 앞 유리
  patch(n, wide * 1.02, .464, .012, DARK, { round: .1, nu: 24, ns: 4, rise: .022 }); // 유리 밑 검은 띠
  for (const s of [1, -1]) {
    const U = u => s > 0 ? u : 2 * n - u; patch(U(iu(2.98)), .8, .25, .06, GLASS, { rim: RUBBER, round: .2, rise: .014, slant: -.03 }); // 옆 창
    const g = (n - iu(3.45)) / 10, ul = n - 6.1 * g; patch(U(ul), 3.1 * g, .84, .054, DARK, { rim: CHROME, round: .7, rise: .016, rimW: .08, slant: s * .04, nu: 20 }); // 전조등 덮개
    for (const [d, r] of [[-.75, .1], [.95, .085]]) { const q = surf(U(ul + d * g), .84 + d * .014), nx = s * .3; const o = k.lite ? .04 : 0; k.lathe([q[0] + nx * (o - .02), q[1] + o * .7, q[2] - .02 + o], [nx, .55, .78], [[0, r + .012], [.045, r + .012], [.05, r], [.052, r * .6], [.056, 0]], i => i < 2 ? CHROME : tail ? REDLAMP : LAMP, 18, 60); }
  }
  if (!k.lite) for (let i = -3; i <= 3; i++) { const a = surf(n + i * .32, .81), b = surf(n + i * .32, .87); k.tube([[a[0], a[1] + .006, a[2]], [b[0], b[1] + .006, b[2]]], .018, DARK, 4); } // 전조등 사이 통풍 줄
  // 코끝 연결기 덮개 줄, 앞 유리 닦개, 코 아래로 이어지는 치마
  k.tube(Array.from({ length: 25 }, (_, i) => surf(2 * n * i / 24, .905).map((v, c) => c === 2 ? v + .004 : v * 1.002)), .008, DARK, 5);
  k.sides(() => { const a = surf(n - .5, .44), b = surf(n - 2.6, .37); k.tube([[a[0], a[1] + .03, a[2] + .02], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .055, (a[2] + b[2]) / 2 + .03], [b[0], b[1] + .04, b[2] + .02]], .014, RUBBER, 6); });
  const js = iu(1.2), ss = st.filter(s => s > .56), edge = [...ss.map(s => surf(2 * n - js, s)), ...ss.slice(0, -1).reverse().map(s => surf(js, s))];
  k.grid(edge.map(([x, y, z]) => [[x * .5, .36, z - .5], [x * .9, .36, z - .16], [x * .97, .46, z - .05], [x, .74, z + .004], [x * 1.003, y, z + .006]]), (i, j) => j < 2 ? DARK : ROOF2, { crease: 50 });
  // 몸통: 기계실 통풍창, 승무원 문, 벽
  const z0 = -L / 2, vents = [[-9.2, -7.6], [-4.4, -2.9], [-2.7, -1.2], [-1.0, .5]].map(([a, b]) => louver(a, b, 2.68, 3.32, 8, WHITE, ROOF2));
  const cols = wallsBetween([...vents, leafDoor(-6.95, -6.15, 1.12, 3.05, WHITE, { win: [2.0, 2.6], fill: NAVY, rail: true }), leafDoor(2.9, 3.62, 1.12, 3.05, WHITE, { win: [2.0, 2.6], fill: NAVY, rail: true })], z0, zb);
  k.sides(() => wall(k, S, withKit(k, cols), B)); roofing(k, S, z0, zb, ROOF);
  k.at({ sz: -1 }, () => { cap(k, S, L / 2, DARK); gangway(k, L / 2, 1.2, 1.1, 3.0, .38); });
  sideNo(k, S, tail ? '02' : '01', -5.55, 2.3, .26, MARKW);
  for (const [z, w] of [[-8.6, 2.2], [1.6, 2.6]]) { k.box(0, 4.06, z, 1.7, .16, w, ROOF2, .05); for (const s of [-w / 4, w / 4]) fan(k, 0, 4.14, z + s, .4); }
  pantograph(k, -4.4, 4.02, -1); k.tube([[.35, 4.2, -5.6], [.35, 4.26, -6.4], [.2, 4.22, -7.2]], .03, COPPER, 7); insulator(k, .35, 4.0, -5.6, .24); insulator(k, .2, 4.0, -7.2, .24);
  k.box(0, .92, -3.2, 2.5, .1, 15.4, DARK, .02); under(k, [[-2.2, 3, .52, 'vent'], [1, 2.2, .52, 'box'], [2.9, 1, .42, 'tank']]);
  for (const z of [-6.5, 6.5]) bogie(k, z, { r: .46, base: 3, x: 1.02 });
}
// 객차 공통: 문, 창 줄, 지붕, 끝 벽
export function coachBody(k, { L, W, h, y0 = 1.0, yr, bands, w0, w1, cuts, doorM, doorW = .95, glassFill, roof = ROOF, n, pitch, blinds, r = .09, rim, ribs = 0, tuck = .12, extra = [], door = {}, doorWin, edge = { z: .14, y: .05 } }) {
  const S = section(W / 2, y0, yr, h, { cuts, tuck }), a = L / 2;
  const D = [[-a + .22, -a + .22 + doorW], [a - .22 - doorW, a - .22]].map(([p, q]) => leafDoor(p, q, y0 + .06, w1 + .32, doorM, { win: doorWin, fill: glassFill, ...door }));
  const cols = wallsBetween([...D, ...windowRow(-a + doorW + .62, a - doorW - .62, n, w0, w1, { fill: glassFill, edge, r, rim, rimW: .024, lip: .006, deep: .028, glass: PANE, pitch, blinds }), ...extra], -a, a);
  k.sides(() => wall(k, S, withKit(k, cols), bands)); roofing(k, S, -a, a, roof, ribs); k.box(0, y0 - .02, 0, W - .3, .08, L - .1, DARK, .02);
  k.ends(() => cap(k, S, a, DARK)); return S;
}
function ktxCoach(k, first, last) {
  const L = 18.7, S = coachBody(k, { L, W: 2.9, h: 3.5, yr: 3.0, w0: 1.72, w1: 2.58, cuts: [1.32, 1.46, 1.72, 2.58], bands: [[1.0, 1.32, WHITE], [1.32, 1.46, NAVY], [1.46, 1.72, WHITE], [1.72, 2.58, NAVY], [2.58, 3.0, WHITE]], doorM: WHITE, glassFill: NAVY, doorWin: [1.72, 2.58], n: 9, pitch: .93, blinds: true, rim: RUBBER, tuck: .18 });
  k.ends(() => gangway(k, L / 2, 1.3, 1.08, 3.0, .4)); sideNo(k, S, first ? '2' : last ? '7' : '4', -L / 2 + 1.47, 2.8, .2, NAVY);
  aircon(k, 0, S.h - .06, 3.2, 1.6, ROOF2, 3); for (const z of [-6.4, 6.4]) k.box(0, S.h + .01, z, 1.3, .1, 1.5, ROOF2, .04); k.sides(() => k.tube([[.62, S.h - .03, -8.9], [.62, S.h - .03, 8.9]], .028, WORN, 6));
  under(k, [[-3.6, 2.6, .5, 'box'], [-.6, 2.4, .5, 'vent'], [2.4, 2.8, .5, 'box'], [4.9, 1.2, .4, 'tank']], 1.2);
  // 관절 대차: 객차 사이 이음 바로 아래에 하나. 끝 객차는 동력차 쪽에 제 대차를 둔다
  if (first) bogie(k, L / 2 - 2.3, { r: .46, base: 3, x: 1.02 }); if (last) bogie(k, -L / 2 + 2.3, { r: .46, base: 3, x: 1.02 }); else bogie(k, -L / 2 - .4, { r: .46, base: 3, x: 1.02 });
}
function mugunghwa(k, tail) {
  const L = 23.5, C = mat(.7, .67, .57, .42, .05), B = mat(.27, .25, .21, .4, .05), R = mat(.32, .035, .03, .4, .05);
  const S = coachBody(k, { L, W: 3.18, h: 3.95, yr: 3.4, w0: 1.86, w1: 2.72, cuts: [1.32, 1.46, 1.78, 2.8], bands: [[1.0, 1.32, C], [1.32, 1.46, R], [1.46, 1.78, C], [1.78, 2.8, B], [2.8, 3.4, C]], doorM: C, glassFill: B, doorWin: [1.78, 2.8], n: 11, pitch: 1.0, blinds: true, rim: STEEL, r: .12, ribs: 20, roof: ROOF, doorW: .88, door: { rail: true } });
  k.sides(() => { for (const y of [1.6, 1.68, 3.0, 3.08]) k.box(S.side(y) + .002, y, 0, .018, .022, L - 2.5, C, .006); });
  k.ends(sz => { gangway(k, L / 2, 1.34, 1.05, 3.2, .36); coupler(k, L / 2 + .12); k.sides(() => { lampUnit(k, 1.2, 3.02, L / 2 + .03, .075, tail && sz < 0 ? REDLAMP : mat(.3, .02, .02, .2)); handrail2(k, 1.32, 1.3, 2.5, L / 2); }); });
  sideNo(k, S, tail ? '12086' : '12043', -L / 2 + 2.3, 1.62, .13, MARK);
  aircon(k, -6.2, S.h - .08, 3, 1.8); aircon(k, 6.2, S.h - .08, 3, 1.8); for (const z of [-2.6, 0, 2.6]) { k.lathe([0, S.h - .04, z], [0, 1, 0], [[0, .2], [.1, .2], [.12, .28], [.17, .27], [.2, .1], [.2, 0]], ROOF2, 16, 30); }
  under(k, [[-4.6, 2.4, .55, 'box'], [-1.6, 2.6, .55, 'vent'], [1.6, 2.2, .6, 'tank'], [4.6, 2.4, .55, 'box']], 1.36);
  for (const z of [-L / 2 + 3.2, L / 2 - 3.2]) bogie(k, z, { base: 2.3, x: 1.02 });
}
const handrail2 = (k, x, y0, y1, z) => k.tube([[x, y0, z - .01], [x, y0 + .05, z + .07], [x, y1 - .05, z + .07], [x, y1, z - .01]], .017, CHROME, 7);

// 디젤 기관차: 양쪽 운전실이 살짝 뒤로 누운 상자 차체, 기계실 통풍창과 문, 연료 탱크, 3축 대차
function loco(k) {
  const L = 19.5, W = 3.1, a = L / 2, B = mat(.03, .055, .135, .34, .08), Y = YELLOW, SK = mat(.022, .035, .08, .4, .08);
  const S = section(W / 2, 1.05, 3.72, 4.1, { cuts: [1.4, 1.62], tuck: .05, lean: .03, round: .62 }), bands = [[1.05, 1.4, SK], [1.4, 1.62, Y], [1.62, 3.72, B]], ze = a - .62;
  const cab = z => [leafDoor(z - .42, z + .42, 1.14, 3.32, B, { win: [2.3, 3.1], rail: true }), { z0: z + .55, z1: z + 1.75, y0: 2.3, y1: 3.2, draw: d => d.hole(d.z0, d.z1, d.y0, d.y1, { fill: B, edge: .05, r: .09, rim: RUBBER, rimW: .035, lip: .012, deep: .04, glass: GLASS }) }];
  const half = cab(a - 2.75), rear = [leafDoor(-a + 2.33, -a + 3.17, 1.14, 3.32, B, { win: [2.3, 3.1], rail: true }), { z0: -a + 1.0, z1: -a + 2.2, y0: 2.3, y1: 3.2, draw: d => d.hole(d.z0, d.z1, d.y0, d.y1, { fill: B, edge: .05, r: .09, rim: RUBBER, rimW: .035, lip: .012, deep: .04, glass: GLASS }) }];
    const vents = [[-5.9, -4.5], [-4.35, -2.95], [2.95, 4.35], [4.5, 5.9]].map(([p, q]) => louver(p, q, 2.25, 3.3, 11, B, SK)), port = [-1.9, 0, 1.9].map(z => louver(z - .75, z + .75, 2.85, 3.3, 4, B, SK));
  k.sides(() => { wall(k, S, withKit(k, wallsBetween([...half, ...rear, ...vents, ...port], -ze, ze)), bands); for (const z of [-3.6, -1, 1, 3.6]) k.box(S.side(2) + .004, 1.92, z, .012, .42, .012, SK, .003); });
  roofing(k, S, -ze, ze, ROOF); sideNo(k, S, '7318', 0, 2.2, .3, MARKW);
  k.ends(sz => {
    // 앞면: 아래는 곧고 유리부터 뒤로 눕는다. 모서리는 비스듬히 깎음
    const lean = y => y > 2.25 ? (y - 2.25) * .24 : 0, half2 = y => S.side(min(y, 3.72)), prof = (y, i) => { const x = half2(y), f = a - lean(y); return [[x, y, ze], [x - .08, y, f - .26], [x - .24, y, f - .07], [x - .46, y, f], [-(x - .46), y, f], [-(x - .24), y, f - .07], [-(x - .08), y, f - .26], [-x, y, ze]][i]; };
    const ys = [1.05, 1.4, 1.62, 2.25, 2.36, 3.2, 3.36, 3.72], bm = [SK, Y, B, B, B, B, B];
    const rows = []; for (let i = 7; i >= 0; i--) rows.push(ys.map(y => prof(y, i))); k.grid(rows.slice().reverse().reverse(), (i, j) => bm[j], { crease: 50 });
    // 지붕 앞 처마
    const R = S.roof, pts = [...R.slice(0, -1).map(([x, y]) => [-x, y]), ...R.slice().reverse()], front = pts.map(([x, y]) => { const t = 1 - abs(x) / half2(3.72); return [x * .985, 3.72 + (y - 3.72) * .25, ze + (a - lean(3.72) - ze) * min(1, t * 3.2) ** .5]; }), mid = pts.map(([x, y], i) => [(x + front[i][0]) / 2, 3.72 + (y - 3.72) * .86, ze + (front[i][2] - ze) * .55]);
    k.grid(pts.map((p, i) => [front[i], mid[i], [p[0], p[1], ze]]), ROOF, { crease: 60 }); k.fan([...front.map(p => [p[0], p[1], p[2]]).reverse()], B);
    // 앞 유리 두 장
    k.sides(() => { const g = (x, y, o) => [x, y, a - lean(y) + o], f = (x0, x1, y0, y1, r, o) => { const q = []; for (const [cx, cy, s] of [[x1 - r, y0 + r, 1.5], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, .5], [x0 + r, y0 + r, 1]]) for (let i = 0, c = k.fine ? 5 : 2; i <= c; i++) { const t = (s + .5 * i / c) * PI; q.push(g(cx + r * cos(t), cy + r * sin(t), o)); } return q; };
      const O = f(.04, 1.05, 2.42, 3.18, .1, .001), O2 = f(.04, 1.05, 2.42, 3.18, .1, .035), I = f(.085, 1.005, 2.465, 3.135, .07, .035), G = f(.09, 1.0, 2.47, 3.13, .07, .014); if (!k.lite) k.grid([O2, G].map(q => [...q, q[0]].reverse()), RUBBER); k.fan(k.lite ? O2 : G, GLASS);
      k.tube([g(.2, 2.38, .04), g(.45, 2.75, .05), g(.62, 3.0, .04)], .012, RUBBER, 6); k.box(.33, 2.68, a - lean(2.68) + .045, .02, .5, .02, RUBBER, .004);
      for (const [x, m] of [[.78, LAMP], [1.06, null]]) lampUnit(k, x, 1.98, a - .01, .1, m && sz > 0 ? LAMP : m ? mat(.5, .5, .48, .15, .3) : sz > 0 ? mat(.3, .02, .02, .2) : REDLAMP);
      handrail2(k, 1.32, 1.18, 2.1, a - .05); k.tube([[.35, 1.3, a - .01], [.35, 1.33, a + .06], [1.0, 1.33, a + .06], [1.0, 1.3, a - .01]], .016, CHROME, 7);
      for (let i = 0; i < 4; i++) k.box(1.18, .42 + i * .2, a - .32, .5, .035, .26, WORN, .01); });
    label(k, '7318', (u, v) => [u, 1.84 + v, a + .012], .2, MARKW, { flip: sz < 0 });
    k.box(0, 3.46, a - lean(3.46) + .01, .84, .2, .05, DARK, .02); lampUnit(k, -.14, 3.46, a - lean(3.46) + .04, .065, sz > 0 ? LAMP : mat(.5, .5, .48, .15, .3)); lampUnit(k, .14, 3.46, a - lean(3.46) + .04, .065, sz > 0 ? LAMP : mat(.5, .5, .48, .15, .3));
    // 배장기: 가운데가 앞으로 나온 쟁기꼴
    k.box(0, .96, a - .25, 2.9, .2, .5, DARK, .03); k.sides(() => { k.quad([0, .24, a + .12], [1.4, .24, a - .28], [1.4, .86, a - .06], [0, .86, a + .02], Y); k.quad([1.4, .24, a - .28], [1.4, .24, a - .4], [1.4, .86, a - .4], [1.4, .86, a - .06], DARK); for (let i = 0; i < 3; i++) { const p = (x, t) => [x, .24 + .62 * t, a + .12 - .1 * t - x * (.4 - .343 * t) / 1.4 + .006], x = .14 + i * .42; k.quad(p(x, 0), p(x + .2, 0), p(x + .3, 1), p(x + .1, 1), DARK); } });
    coupler(k, a + .15, .92);
  });
  // 지붕: 냉각팬 덮개, 배기구, 경적
  k.box(0, 4.12, 0, 2.0, .2, 9.2, ROOF, .06); for (const z of [-3.6, -2.5, -1.4]) fan(k, 0, 4.22, z, .46); for (const z of [1.0, 2.0]) { k.box(0, 4.26, z, .62, .16, .42, WORN, .04); k.box(0, 4.35, z, .5, .02, .3, DARK, .005); } for (let i = 0; i < 8; i++) k.box(0, 4.235, 3.0 + i * .16, 1.5, .03, .07, IRON, .008);
  for (const z of [-7.6, 7.6]) aircon(k, z, 4.0, 1.2, 1.3, ROOF2, 1); k.sides(sx => { for (const s of [0, .16]) k.lathe([sx > 0 ? .7 + s : .7 + s, 4.12, 6.2], [0, .06, 1], [[0, 0], [0, .03], [.2, .035], [.3, .075], [.3, .05], [.24, 0]], CHROME, 12); });
  // 연료 탱크와 대차
  k.box(0, .92, 0, 2.7, .28, L - 1.2, DARK, .03); k.box(0, .52, 0, 2.6, .66, 4.4, mat(.03, .034, .045, .5, .1), .16); k.sides(() => { for (const z of [-1.5, 0, 1.5]) k.box(1.31, .52, z, .03, .56, .06, IRON, .008); k.lathe([1.28, .66, .75], [1, 0, 0], [[0, .07], [.06, .07], [.06, 0]], YELLOW, 12); k.lathe([1.12, .98, 3.3], [0, 0, 1], [[0, 0], [.02, .12], [.1, .15], [1.0, .15], [1.08, .12], [1.1, 0]], WORN, 14, 45); });
  for (const z of [-6.2, 6.2]) bogie(k, z, { r: .5, axles: [-1.75, 0, 1.75], x: 1.06, air: false, damper: false, m: IRON });
}
// 컨테이너 평판차: 배부른 대들보, 가로보, 40피트 컨테이너의 골판과 문
function wagonFrame(k, L = 13.6) {
  k.sides(() => { k.plate([[-L / 2, .98, 1.2], [-4.6, .98, 1.2], [-3.2, .76, 1.2], [3.2, .76, 1.2], [4.6, .98, 1.2], [L / 2, .98, 1.2]], 1.16, 1.3, IRON); k.plate([[-L / 2, .94, 1.2], [L / 2, .94, 1.2]], .2, .36, IRON); for (let i = 0; i < 9; i++) k.box(1.305, 1.0, -4.8 + i * 1.2, .02, .38, .06, FRAME, .005); });
  if (k.lite) k.box(0, 1.08, 0, 2.4, .3, L - .6, IRON); else for (let i = 0, c = k.fine ? 11 : 6; i <= c; i++) k.box(0, 1.08, -L / 2 + .3 + i * (L - .6) / c, 2.4, .2, .14, IRON, .012);
  k.ends(() => { const a = L / 2; k.box(0, 1.05, a - .05, 2.6, .3, .12, IRON, .02); coupler(k, a + .1, .88); k.sides(() => { k.tube([[1.22, .5, a - .28], [1.22, 1.2, a - .28]], .018, YELLOW, 6); k.tube([[1.22, .5, a - .7], [1.22, 1.2, a - .7]], .018, YELLOW, 6); for (const y of [.55, .78]) k.box(1.22, y, a - .49, .05, .03, .42, YELLOW, .008); k.tube([[.75, 1.02, a + .02], [.75, 1.06, a + .08], [1.15, 1.06, a + .08], [1.15, 1.02, a + .02]], .014, YELLOW, 6); }); });
  k.lathe([.4, .74, -2.2], [0, 0, 1], [[0, 0], [.03, .16], [.1, .19], [.9, .19], [.97, .16], [1, 0]], WORN, 14, 45); k.box(-.45, .74, 1.5, .4, .3, .5, IRON, .04); k.tube([[.75, .8, -5.6], [.75, .74, -2], [.75, .74, 3], [.75, .82, 5.6]], .022, WORN, 6);
  for (const z of [-4.6, 4.6]) truck(k, z);
}
// 금속성이 음수인 칠만 인스턴스 색(컨테이너 색)을 받는다
function wagonBox(k) {
  wagonFrame(k); const P = mat(.86, .86, .86, .5, -.05); if (k.lite) { k.box(0, 2.525, 0, 2.42, 2.59, 12.2, P); return; }
  const Q = mat(.7, .7, .7, .5, -.05), l = 6.1, w = 1.22, y0 = 1.23, y1 = 3.82, n = k.fine ? 42 : 24, d = .036, pr = [];
  for (let i = 0; i <= n; i++) { const z = -l + .16 + (2 * l - .32) * i / n, p = (2 * l - .32) / n; if (i < n) pr.push([z, 0], [z + p * .3, 0], [z + p * .5, d], [z + p * .8, d]); else pr.push([z, 0]); }
  k.sides(() => { k.grid(pr.slice().reverse().map(([z, q]) => [[w - .012 - q, y0 + .16, z], [w - .012 - q, y1 - .1, z]]), P, { crease: 20 }); k.box(w - .03, y0 + .08, 0, .08, .16, 2 * l - .3, Q, .01); k.box(w - .03, y1 - .05, 0, .08, .1, 2 * l - .3, Q, .012); for (const z of [-l + .09, l - .09]) k.box(w - .07, (y0 + y1) / 2, z, .16, y1 - y0 - .2, .18, Q, .015); k.ends(() => { for (const y of [y0 + .06, y1 - .06]) { k.box(w - .08, y, l - .09, .18, .13, .19, FRAME, .012); k.box(w + .012, y, l - .09, .006, .06, .09, DARK, .002); } }); });
  k.grid([-w + .02, w - .02].map(x => pr.map(([z, q]) => [x, y1 - .012 - q * .6, z]).reverse()), P, { crease: 20 });
  // 앞은 골판 벽, 뒤는 두 짝 문과 잠금 봉
  const e = []; for (let i = 0; i <= 8; i++) { const x = -w + .16 + (2 * w - .32) * i / 8, p = (2 * w - .32) / 8; if (i < 8) e.push([x, 0], [x + p * .3, 0], [x + p * .5, d], [x + p * .8, d]); else e.push([x, 0]); }
  k.grid(e.map(([x, q]) => [[x, y0 + .16, l - .02 - q], [x, y1 - .1, l - .02 - q]]), P, { crease: 20 }); k.box(0, y0 + .08, l - .04, 2 * w - .3, .16, .1, Q, .01); k.box(0, y1 - .06, l - .04, 2 * w - .3, .12, .1, Q, .01);
  k.at({ sz: -1 }, () => { k.box(0, y0 + .05, l - .04, 2 * w - .3, .1, .1, Q, .01); k.box(0, y1 - .05, l - .04, 2 * w - .3, .1, .1, Q, .01); k.sides(() => { k.box(.53, (y0 + y1) / 2, l - .03, 1.04, y1 - y0 - .22, .05, P, .02); for (let i = 0; i < 4; i++) k.box(.53, y0 + .45 + i * .56, l - .004, .9, .36, .012, Q, .004); for (const x of [.24, .8]) { k.rod([x, y0 + .05, l + .02], [x, y1 - .05, l + .02], .018, STEEL, 8); for (const y of [.12, .5, 1.6, 2.44]) k.box(x, y0 + y, l + .015, .09, .07, .05, STEEL, .008); k.box(x + .1, y0 + 1.02, l + .035, .26, .035, .02, STEEL, .005); } }); });
}
// 시멘트 탱크차: 접시꼴 끝, 테 이음, 위 발판과 투입구 셋, 사다리, 아래 배출구
function wagonTank(k) {
  wagonFrame(k); const T = mat(.5, .51, .5, .42, .25), T2 = mat(.4, .41, .41, .45, .25), r = 1.35, y = 2.62, l = 6.05;
  const pr = [[-l, 0]]; for (let i = 1; i <= 7; i++) { const a = i / 7 * PI / 2; pr.push([-l + .42 * (1 - cos(a)), r * sin(a)]); } const all = [...pr, ...pr.map(([z, q]) => [-z, q]).reverse()]; k.lathe([0, y, 0], [0, 0, 1], all, T, k.fine ? 44 : 24, 40);
  if (!k.lite) for (const z of [-5.55, -3.7, -1.85, 0, 1.85, 3.7, 5.55]) k.lathe([0, y, z - .04], [0, 0, 1], [[0, r - .01], [.04, r + .026], [.08, r - .01]], T2, k.fine ? 44 : 24, 80);
  for (const z of [-4.6, 4.6]) { k.box(0, 1.33, z, 2.3, .3, .9, IRON, .03); k.sides(() => k.plate([[z - .42, 1.2, 1.95], [z + .42, 1.2, 1.95]], .98, 1.06, IRON)); }
  for (const z of [-3, 0, 3]) { k.lathe([0, y + r - .03, z], [0, 1, 0], [[0, .34], [.16, .34], [.17, .4], [.22, .4], [.26, .34], [.3, .12], [.3, 0]], i => i < 2 ? T2 : WORN, 24, 35); for (let i = 0; i < 6; i++) { const a = i * PI / 3; k.box(.39 * cos(a), y + r + .16, z + .39 * sin(a), .07, .1, .07, IRON, .012); } }
  k.sides(() => { k.box(.62, y + r - .02, 0, .42, .035, 10.4, WORN, .006); for (let i = 0; i < 9; i++) k.box(.62, y + r - .1, -4.8 + i * 1.2, .36, .16, .04, IRON, .006); k.tube([[.84, y + r + .55, -5.1], [.84, y + r + .55, 5.1]], .02, YELLOW, 7); for (let i = 0; i < 9; i++) k.tube([[.84, y + r - .1, -5.1 + i * 1.275], [.84, y + r + .55, -5.1 + i * 1.275]], .016, YELLOW, 6); });
  k.at({ sz: 1 }, () => { k.sides(() => k.tube([[.22, 1.2, l + .16], [.22, y + .95, l + .16], [.22, y + r + .1, l - .35]], .02, YELLOW, 7)); for (let i = 0; i < 8; i++) k.tube([[-.22, 1.42 + i * .3, l + .16], [.22, 1.42 + i * .3, l + .16]], .014, YELLOW, 6); });
  for (const z of [-1.9, 1.9]) { k.lathe([0, .62, z], [0, 1, 0], [[0, 0], [0, .13], [.12, .15], [.75, .55]], T2, 20, 40); k.tube([[0, .62, z], [.7, .58, z], [1.24, .58, z]], .07, WORN, 12); k.lathe([1.2, .58, z], [1, 0, 0], [[0, .1], [.08, .1], [.08, 0]], STEEL, 14); }
}
// 광역전철: 스테인리스 골판 차체, 한쪽 문 4개. head 1이면 +z 끝이 운전실, 0이면 양 끝 통로
//   o: 길이, 폭, 대차 자리, 노선색, 행선 글자. both면 양 끝이 운전실인 한 량짜리
function emu(k, head, tail, { L = 19.5, W = 3.12, bog = L / 2 - 3.2, line, sign = '일반', no = '391206', both = false, city = false, wire = true } = {}) {
  // 역 밖 길에서 올려다보는 도시철도는 지붕 팬과 안 보이는 굴대, 문틀 안쪽을 덜어 낸다
  const plain = city && !k.fine, a = L / 2, SS = mat(.66, .67, .685, .3, .4), SD = mat(.55, .56, .575, .34, .4), BL = line || mat(0, .089, .371, .35, .05), w0 = 1.95, w1 = 2.78, ze = head ? a - .55 : a, zb = both ? ze : a;
  const S = section(W / 2, 1.0, 3.35, 3.8, { cuts: [1.3, 1.45], tuck: .04, lean: .03, n: plain ? 6 : 10 }), bands = [[1.0, 1.3, SS], [1.3, 1.45, BL], [1.45, 3.0, SS], [3.0, 3.08, BL], [3.08, 3.35, SS]], doors = Array.from({ length: 4 }, (_, i) => -a + 2.3 + i * (L - 4.6) / 3);
  const door = c => ({ open: true, z0: c - .72, z1: c + .72, y0: 1.06, y1: 3.0, draw(d) {
    d.hole(d.z0, d.z1, d.y0, d.y1, { fill: SS, edge: .05, r: .05, deep: .05, seg: plain ? 1 : 3 });
    if (k.lite) { d.strip(d.z0, d.z1, 1.06, 1.3, SD); d.strip(d.z0, d.z1, 1.3, 1.45, BL); d.strip(d.z0, d.z1, 1.45, 1.72, SD); d.strip(d.z0, d.z1, 2.8, 3.0, SD); for (const [p, q] of [[d.z0, c], [c, d.z1]]) d.hole(p, q, 1.72, 2.8, { fill: SD, edge: { z: .13, y: .02 }, glass: DOORPANE }); return; }
    for (const [p, q] of [[c - .67, c - .006], [c + .006, c + .67]]) { d.strip(p, q, 1.11, 1.3, SD, -.045); d.strip(p, q, 1.3, 1.45, BL, -.045); d.strip(p, q, 1.45, 1.72, SD, -.045); d.strip(p, q, 2.8, 2.95, SD, -.045); d.hole(p, q, 1.72, 2.8, { fill: SD, edge: { z: .1, y: .02 }, r: .08, off: -.045, rim: RUBBER, rimW: .02, lip: .006, deep: .018, glass: DOORPANE }); }
    k.box(d.X(c, 2)[0] - .038, 2.03, c, .014, 1.84, .03, RUBBER, .004); k.box(d.X(c, 1.03)[0] + .01, 1.03, c, .06, .04, 1.36, STEEL, .01); if (plain) k.box(d.X(c, 3.16)[0], 3.17, c, .04, .06, .06, AMBER); else k.lathe([d.X(c, 3.16)[0], 3.17, c], [1, 0, 0], [[0, .04], [.02, .036], [.03, 0]], AMBER, 12);
  } });
  const wins = []; const win = (p, q) => ({ z0: p, z1: q, y0: w0, y1: w1, draw: d => d.hole(p, q, w0, w1, { fill: SS, edge: { z: .06, y: .02 }, r: .1, rim: RUBBER, rimW: .028, lip: .008, deep: .03, glass: PANE, seats: seatsIn(p, q, .5, SEAT).map(([z, w, , m]) => [z, .4, .2, m]) }) });
  for (let i = 0; i < 3; i++) { const p = doors[i] + .95, q = doors[i + 1] - .95, m = (p + q) / 2; if (city) wins.push(win(p, q)); else wins.push(win(p, m), win(m, q)); } if (both) wins.push(leafDoor(-a + .74, -a + 1.44, 1.06, 2.95, SS, { win: [1.95, 2.75], rail: true, step: false })); else wins.push(win(-a + .55, doors[0] - .9)); if (!head) wins.push(win(doors[3] + .9, a - .55)); else wins.push(leafDoor(a - 1.44, a - .74, 1.06, 2.95, SS, { win: [1.95, 2.75], rail: true, step: false }));
  k.sides(() => { wall(k, S, withKit(k, wallsBetween([...doors.map(door), ...wins], -zb, ze)), bands);
    // 창 아래 가로 골
    const seg = []; let z = -zb + .2; for (const c of doors) { seg.push([z, c - .76]); z = c + .76; } seg.push([z, ze - (head ? 1.0 : .2)]); if (!k.lite) for (const [p, q] of seg) if (q - p > .2) for (const y of city ? [1.2, 1.6, 1.74] : [1.12, 1.2, 1.56, 1.65, 1.74, 1.83]) { const x = S.side(y) + .008; k.quad([x, y - .015, q], [x, y - .015, p], [x, y + .015, p], [x, y + .015, q], SD); } });
  roofing(k, S, -zb, ze, ROOF2, city && !k.fine ? 0 : 22);
  sideNo(k, S, no, both ? 0 : -a + 1.0, 1.67, .13, MARK); k.box(0, .98, -.1, W - .35, .08, L - .4, DARK, .02);
  if (!both) k.at({ sz: -1 }, () => { cap(k, S, a, city ? DARK : SD); gangway(k, a, 1.3, 1.06, 3.1, city ? .15 : .4); if (!city) coupler(k, a + .1, .82); });
  if (!head) { cap(k, S, a, SD); gangway(k, a, 1.3, 1.06, 3.1, .4); }
  else for (const sz of both ? [1, -1] : [1]) k.at({ sz }, () => {
    // 앞면: 둥근 테 안의 검은 유리 판, 아래 파란 띠, 전조등
    const ring = o => { const q = []; for (const [x, y] of outline(S)) q.push([x * o.x, 1.0 + (y - 1.0) * o.y + (o.d || 0), o.z + (o.b || 0) * (y > 2 ? -(y - 2) * .1 : 0)]); return q; }, R0 = ring({ x: 1, y: 1, z: ze }), R1 = ring({ x: .995, y: .998, z: a - .2, b: .5 }), R2 = ring({ x: .965, y: .985, d: .008, z: a - .05, b: 1 }), R3 = ring({ x: .9, y: .955, d: .03, z: a, b: 1 });
    k.grid([R0, R1, R2, R3].map(q => [...q, q[0]].reverse()), i => i < 1 ? SS : WHITE, { crease: 60 }); const zf = y => a - (y > 2 ? (y - 2) * .1 : 0); k.fan(R3, WHITE);
    const wx = W / 3.12, pn = k.lite ? 1 : k.fine ? 7 : 4, panel = (x0, x1, y0, y1, r, m, o, t = .02) => { x0 *= wx; x1 *= wx; const q = (d, e) => { const v = []; for (const [cx, cy, s] of [[x1 - r, y0 + r, 1.5], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, .5], [x0 + r, y0 + r, 1]]) for (let i = 0; i < pn; i++) { const w = (s + (pn > 1 ? i / (pn - 1) * .5 : .25)) * PI, x = cx + (r - d) * cos(w), y = cy + (r - d) * sin(w); v.push([x, y, zf(y) + e]); } return v; }; const A = q(0, o - .03), B = q(0, o), C = q(t, o + .006); if (!k.lite) k.grid([A, C].map(v => [...v, v[0]].reverse()), m, { crease: 50 }); k.fan(C, m); };
    panel(-1.32, 1.32, 1.98, 3.34, .22, mat(.012, .013, .015, .25, .1), .03); panel(-1.22, 1.22, 2.08, 2.94, .1, GLASS, .05); if (k.lite) panel(-.5, .5, 3.05, 3.23, .05, mat(.36, .15, .025, .4, 0, 1.3), .05); else { panel(-.74, .74, 3.02, 3.27, .04, SIGN, .046); label(k, sign, (u, v) => [u, 3.145 + v, zf(3.145 + v) + .058], .165, LED, { flip: sz < 0, bold: .1 }); } k.box(0, 2.5, zf(2.5) + .062, .07, .86, .02, RUBBER, .006);
    panel(-1.36, 1.36, 1.3, 1.5, .05, BL, .02); panel(-1.36, 1.36, 1.03, 1.27, .06, DARK, .014);
    const T = both ? tail === (sz > 0) : tail; k.sides(() => { panel(.72, 1.34, 1.6, 1.86, .1, DARK, .035); lampUnit(k, 1.18 * wx, 1.73, a + .045, .085, T ? mat(.5, .5, .48, .15, .3) : LAMP); lampUnit(k, .92 * wx, 1.73, a + .045, .07, T ? REDLAMP : mat(.3, .02, .02, .2)); k.tube([[.28, 2.06, zf(2.06) + .08], [.55, 2.4, zf(2.4) + .085], [.8, 2.62, zf(2.62) + .08]], .012, RUBBER, 6); k.quad([.0, .3, a + .06], [1.35 * wx, .3, a - .18], [1.35 * wx, .86, a - .12], [0, .86, a + .02], DARK); });
    label(k, no, (u, v) => [u, 1.73 + v, a + .014], .15, MARK, { flip: sz < 0 });
    k.box(0, .95, a - .16, 2.8 * wx, .16, .3, DARK, .03); coupler(k, a + .2, .72);
  });
  const f = L / 19.5; aircon(k, -4.6 * f, S.h - .07, 3.0, 1.8, ROOF2, 2, plain); aircon(k, (head ? 1.4 : 4.6) * f, S.h - .07, 3.0, 1.8, ROOF2, 2, plain);
  if (head && wire) pantograph(k, city ? 4.3 : 5.6, S.h - .03, 1);
  under(k, city ? [[-2.6, 2, .52, 'box'], [-.2, 2.2, .52, 'vent'], [2, 1.7, .52, 'box'], [3.4, .8, .42, 'tank']] : [[-4.2, 2.2, .52, 'box'], [-1.6, 2.6, .52, 'vent'], [1.2, 2.4, .52, 'box'], [3.8, 1.5, .44, 'tank']], W / 2 - .26);
  for (const z of [-bog, bog]) bogie(k, z, { base: 2.1, x: 1.02, plain, damper: !plain });
}
// 서울 지상 구간을 달리는 도시철도(metro/metro-street.js): 16 m 두 량을 등지게 붙인다. 폭 2.92 m, 대차 자리는 그 파일과 같고 치수와 번호는 추정
//   이름 뒤 '@2,00a84d,1' = 노선 번호, 노선색(sRGB), 전차선 있음(0이면 제3궤조라 집전장치 없음)
const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const city = (k, tag, tail, both) => { const [id = '', hex = '0052a4', wire = '1'] = (tag || '').split(','), c = parseInt(hex, 16); emu(k, 1, tail, { L: 16, W: 2.92, bog: 5.42, city: true, both, wire: wire === '1', no: (/^[1-9]$/.test(id) ? id : '3') + (tail ? '10' : '01') + '24', sign: /^[1-9]$/.test(id) ? id + '호선' : '일반', line: mat(lin((c >> 16) / 255), lin((c >> 8 & 255) / 255), lin((c & 255) / 255), .35, .05) }); };
// trains.js가 고르는 이름. 값은 [만드는 함수, trains.js 차종 번호]
export const MODELS = {
  ktxHead: [k => ktxPower(k, false), 0], ktxTail: [k => ktxPower(k, true), 0], ktxFirst: [k => ktxCoach(k, true, false), 1], ktxCoach: [k => ktxCoach(k, false, false), 1], ktxLast: [k => ktxCoach(k, false, true), 1],
  loco: [loco, 2], mugunghwa: [k => mugunghwa(k, false), 3], mugunghwaTail: [k => mugunghwa(k, true), 3], container: [wagonBox, 4], tank: [wagonTank, 5], emuHead: [k => emu(k, 1, false), 6], emuMid: [k => emu(k, 0, false), 6], emuTail: [k => emu(k, 1, true), 6],
  itxHead: [(k, t) => itx(k, 1, false, t), 7], itxMid: [(k, t) => itx(k, 0, false, t), 7], itxTail: [(k, t) => itx(k, 1, true, t), 7],
  cityHead: [(k, t) => city(k, t, false), 6], cityTail: [(k, t) => city(k, t, true), 6], cityBoth: [(k, t) => city(k, t, false, true), 6],
};
// level: 'fine' 디테일한 버전, 없으면 일반 버전, 'lite' 먼 거리용. 셋 다 같은 설계에서 나온다
export const carData = (name, level) => { const k = railKit({ [level]: true }), [n, tag] = name.split('@'); MODELS[n][0](k, tag); return k.data(); };
export const carGeometry = (T, name, level) => toGeometry(T, carData(name, level));
