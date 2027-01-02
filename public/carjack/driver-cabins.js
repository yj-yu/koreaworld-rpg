// 1인칭 운전석의 실내. 차종마다 앞유리, 창턱, 지붕 자리는 그 차의 모델에서 잰 값이고, 대시보드와 핸들, 계기, 장비의 모양은
// 같은 급의 차에서 흔한 구성을 따른 추정이다. 특정 회사의 실내나 상표를 옮기지 않는다.
// 좌표: x 오른쪽(차 가운데 0), y 위(눈높이 0), z 뒤(눈 0). 앞은 -z. 보닛과 바깥 거울은 그 차의 실제 외장에서 잘라 쓴다.
import { kit, decals, span } from '../app-ext/interior-kit.js';
import { createCluster, createScreens, revs, CELLS, SCREEN } from './driver-gauges.js';
const { PI, min, max, abs, round, sin, cos, exp } = Math;

// glass: [윗변 앞뒤, 윗변 높이, 아랫변 앞뒤, 아랫변 높이](좌석 z에서 앞으로, 노면에서 위로 m), sill 옆창 아래, roof 천장, eye 눈높이, back 좌석 z에서 눈까지 뒤로,
// narrow: 지붕 폭 / 창턱 폭. ink: [대시보드 위, 장식, 아래, 시트, 천장, 금속]
const CAR = { back: .17, narrow: .74, post: .034, wheel: { r: .18, spokes: 3 }, lean: .36, gear: 'lever', vents: 'slats', gauge: { w: .33, h: .12 } };
export const CABINS = {
  sedan_c: { glass: [.15, 1.28, .90, .90], sill: .95, roof: 1.37, eye: 1.21, ink: [0x34383e, 0x8f979f, 0x23262b, 0x3b3f46, 0xb9b7b0, 0xb8c0c7],
    face: ['wide', 512, 192, { on: '#5fb8ff', top: 180 }], mount: 'slab', gauge: { w: .33, h: .118 }, screens: { main: 'map' }, screen: { x: -.02, w: .27, h: .125, join: true }, gear: 'lever', extra: ['climate', 'cups'] },
  sedan_l: { glass: [.15, 1.31, .90, .93], sill: .98, roof: 1.40, eye: 1.23, ink: [0x3a2a20, 0x7a4a26, 0xb59572, 0xc3a582, 0xd8cfbf, 0xd9c79a], trim: .075,
    face: ['lounge', 576, 192, { on: '#e2b56a', top: 220 }], mount: 'slab', gauge: { w: .36, h: .12 }, screens: { main: 'map' }, screen: { x: 0, w: .30, h: .125, join: true, on: '#e2b56a' }, wheel: { r: .183, spokes: 2, rim: 0x6b3f20 }, gear: 'column', extra: ['clock', 'armrest', 'cups', 'climate'] },
  sedan_mid: { glass: [.15, 1.29, .90, .91], sill: .97, roof: 1.38, eye: 1.22, ink: [0x4b4a47, 0x6d665c, 0xa79e8f, 0xa39a8b, 0xc9c5bb, 0xaeb4b8],
    face: ['twin', 512, 192, { on: '#cfe9ff', top: 200 }], mount: 'hood', screens: { main: 'map', a: 'meter' }, screen: { x: 0, w: .215, h: .13, y: -.36 }, extra: ['meter', 'phone', 'climate', 'cups', 'card'] },
  police_ev: { narrow: .86, glass: [.30, 1.47, 1.10, 1.02], sill: 1.02, roof: 1.53, eye: 1.32, ink: [0x272c33, 0x3c4a63, 0x1c2026, 0x2a2f37, 0x9a9da0, 0x9aa4ad],
    face: ['volt', 512, 192, { on: '#59a7ff', top: 200 }], mount: 'slab', screens: { main: 'map', a: 'siren', b: 'radio' }, screen: { x: .05, w: .25, h: .165, y: -.27, stand: true }, gear: 'dial', extra: ['siren', 'radio', 'mic', 'cage'] },
  suv_c: { glass: [.10, 1.53, .75, 1.12], sill: 1.05, roof: 1.58, eye: 1.38, ink: [0x2f3336, 0x56646b, 0x24282a, 0x4a5054, 0xb7b6b0, 0xb4bcc2],
    face: ['twin', 512, 192, { on: '#ffb35c', top: 200, needle: '#ff9a3c' }], mount: 'hood', screens: { main: 'map' }, screen: { x: 0, w: .235, h: .135, y: -.31, stand: true }, vents: 'tall', gear: 'dial', extra: ['knobs', 'cups', 'grab'] },
  suv_mid: { glass: [.12, 1.55, .87, 1.04], sill: 1.08, roof: 1.61, eye: 1.36, ink: [0x2b2a2c, 0x9b8a72, 0x6d5442, 0x7c6150, 0xcfc8ba, 0xc9c2b2], trim: .06,
    face: ['wide', 576, 192, { on: '#ffc98a', top: 200 }], mount: 'slab', gauge: { w: .35, h: .117 }, screens: { main: 'map' }, screen: { x: 0, w: .30, h: .125, join: true, on: '#ffc98a' }, wheel: { r: .186, spokes: 4 }, gear: 'column', extra: ['bridge', 'cups', 'climate', 'grab'] },
  kcar_box: { glass: [.55, 1.60, 1.12, 1.03], sill: 1.02, roof: 1.64, eye: 1.33, ink: [0xd9d6cb, 0x6fb3a8, 0x8d9a98, 0x7e8c8a, 0xd9d8d2, 0xe6e6e0], trim: .085, post: .028, narrow: .86,
    face: ['single', 416, 224, { on: '#7fe0cd', top: 160 }], mount: 'pod', gauge: { w: .235, h: .1265 }, screens: { main: 'map' }, screen: { x: .03, w: .2, h: .12, y: -.35, on: '#7fe0cd' }, wheel: { r: .178, spokes: 3, rim: 0x3a4041, face: 0xd9d6cb }, vents: 'round', gear: 'fascia', extra: ['tray', 'knobs', 'quarter'] },
  truck_1t: { glass: [.68, 1.78, 1.12, 1.02], sill: 1.12, roof: 1.90, eye: 1.52, ink: [0x55585a, 0x6b6f71, 0x3f4244, 0x54606b, 0xb9bab5, 0x9da3a6], narrow: .9, post: .036,
    face: ['heavy', 576, 192, { top: 160, on: '#dff0e2' }], mount: 'hood', gauge: { w: .36, h: .12 }, screens: { main: 'map' }, screen: { x: .04, w: .19, h: .12, y: -.40 }, wheel: { r: .2, spokes: 2, thin: true }, lean: .8, gear: 'manual', extra: ['knobs', 'tray', 'phone', 'grab', 'papers', 'bench'] },
  suv_ev: { glass: [.12, 1.49, .92, 1.02], sill: 1.03, roof: 1.55, eye: 1.31, ink: [0xc9ccca, 0xe2e4e1, 0x8b9296, 0xbfc4c4, 0xdedfdb, 0xdfe5e8], trim: .05,
    face: ['volt', 512, 192, { on: '#35c6b4', top: 220, face: '#eef2f3', ink: '#1b2a33' }], mount: 'slab', bezel: 0xf0f1ee, screens: { main: 'map' }, screen: { x: 0, w: .29, h: .125, join: true, on: '#35c6b4', back: '#dfe7ea' }, wheel: { r: .182, spokes: 2, rim: 0x6d7578, face: 0xa9b0b2, flat: .84 }, gear: 'column', vents: 'line', extra: ['floating', 'cups'] },
  pickup_ev: { narrow: .9, post: .03, glass: [0, 1.72, 1.55, 1.20], sill: 1.27, roof: 1.76, eye: 1.45, ink: [0x3b3d3f, 0xb9bcbd, 0x55585a, 0x8a8c8c, 0xa9aaa8, 0xc9cdcf], trim: .03,
    face: ['strip', 768, 128, { on: '#ffffff', top: 220 }], mount: 'strip', gauge: { w: .46, h: .0767 }, screens: { main: 'map' }, screen: { x: .06, w: .36, h: .21, y: -.33, stand: true, on: '#ffffff' }, wheel: { r: .185, spokes: 2, square: true, rim: 0x25282a, face: 0x303336 }, gear: 'none', vents: 'line', extra: ['slabdash', 'cups', 'armrest'] },
  cab_2s: { glass: [0, 1.29, .93, .87], sill: .89, roof: 1.31, eye: 1.17, ink: [0xe4e2da, 0xd2b98c, 0xb8b3a6, 0xcabf9f, 0xe9e7e0, 0xd9d4c4], trim: .03,
    face: ['volt', 768, 192, { on: '#e6a04a', top: 160, face: '#181a1e' }], mount: 'slab', gauge: { w: .48, h: .12 }, screens: { main: 'map' }, screen: { x: 0, w: .44, h: .12, join: true, on: '#e6a04a' }, wheel: null, gear: 'none', vents: 'line', extra: ['lounge', 'glow'] },
  roadster: { glass: [.10, 1.08, 1.10, .77], sill: .80, roof: 1.11, eye: .965, ink: [0x26282c, 0xb3201c, 0x2b2e33, 0x3a3d42, 0x1c1d1f, 0x9aa0a5], trim: .018, post: .042, narrow: .68,
    face: ['sport', 512, 192, { on: '#e6edf5', top: 280 }], mount: 'hood', gauge: { w: .29, h: .109 }, screens: { main: 'map' }, screen: { x: 0, w: .13, h: .17, y: -.315, tall: true, stand: true, on: '#ff4b3e' }, wheel: { r: .172, spokes: 3, flat: .72, rim: 0x1b1c1e, mark: 0xd8281f }, gear: 'buttons', vents: 'round', extra: ['spine', 'bucket'] },
  roadster_open: { glass: [.30, 1.24, 1.08, .86], sill: .90, roof: 1.30, eye: 1.03, ink: [0x3b2418, 0xc9cdd0, 0x9a5b32, 0xa4643a, 0x2a2523, 0xd3d7da], trim: .05, narrow: .8,
    face: ['three', 576, 192, { top: 280 }], mount: 'hood', gauge: { w: .33, h: .11 }, screens: { main: 'map' }, screen: { x: 0, w: .19, h: .115, y: -.32 }, wheel: { r: .18, spokes: 3, rim: 0x5a3320, metal: true, thin: true }, gear: 'gate', vents: 'round', extra: ['knobs', 'bows', 'bucket'] },
  ambulance: { glass: [.70, 1.75, 1.55, 1.04], sill: 1.14, roof: 1.84, eye: 1.42, ink: [0x5a5f63, 0xd9632b, 0x7c8286, 0x4e5a66, 0xd7d9d6, 0xb6bdc1], narrow: .86,
    face: ['twin', 512, 192, { on: '#ffd0a0', top: 160 }], mount: 'hood', screens: { main: 'map', a: 'siren', b: 'radio' }, screen: { x: .06, w: .23, h: .145, y: -.31, stand: true }, wheel: { r: .19, spokes: 4 }, lean: .5, gear: 'fascia', extra: ['siren', 'radio', 'mic', 'bulkhead', 'gloves', 'grab'] },
  snowplow: { glass: [1.06, 2.71, 1.28, 1.79], sill: 1.8, roof: 2.68, eye: 2.32, back: .1, ink: [0x38434d, 0xf67612, 0x151c24, 0x38434d, 0xcbd2d6, 0x82909a], narrow: .94, post: .05,
    face: ['heavy', 576, 192, { top: 60, needle: '#ffae27' }], mount: 'hood', gauge: { w: .38, h: .1267 }, screens: { main: 'map', a: 'switches', b: 'radio' }, screen: { x: .02, w: .22, h: .14, y: -.42, stand: true }, wheel: { r: .21, spokes: 2, thin: true }, lean: .95, gear: 'fascia', extra: ['switches', 'radio', 'grab', 'visorbar'] },
  firetruck: { glass: [.66, 2.30, .78, 1.50], sill: 1.52, roof: 2.42, eye: 2.0, back: .1, ink: [0x3d4043, 0x8c2119, 0x2c2f31, 0x3a4149, 0xc4c5c0, 0x9aa1a5], narrow: .97, post: .05,
    face: ['heavy', 576, 192, { top: 120, needle: '#ff4a2a' }], mount: 'hood', gauge: { w: .38, h: .1267 }, screens: { main: 'map', a: 'switches', b: 'radio' }, screen: { x: .02, w: .22, h: .14, y: -.42, stand: true }, wheel: { r: .225, spokes: 2, thin: true }, lean: .95, gear: 'fascia', extra: ['switches', 'radio', 'mic', 'engine', 'valves', 'grab', 'visorbar'] },
  swat: { glass: [.52, 2.26, .92, 1.80], sill: 1.76, roof: 2.40, eye: 2.03, back: .1, ink: [0x24282a, 0x394034, 0x2b302c, 0x32383a, 0x2d3230, 0x6e7678], narrow: .95, post: .07,
    face: ['heavy', 576, 192, { top: 140, on: '#a6e08a', back: '#121512', needle: '#e9f2df' }], mount: 'frame', gauge: { w: .33, h: .11 }, screens: { main: 'camera', a: 'switches', b: 'radio' }, screen: { x: .02, w: .22, h: .14, y: -.40, stand: true }, wheel: { r: .2, spokes: 4, thin: true }, lean: .7, gear: 'manual', extra: ['switches', 'radio', 'mic', 'armour', 'grab'] },
  shuttle: { glass: [1.18, 2.78, 1.28, 1.22], sill: 1.24, roof: 2.86, eye: 1.80, back: .1, ink: [0x6b7276, 0x2f6f9f, 0x50575b, 0x3f5d78, 0xd5d7d3, 0xa8b0b4], narrow: .97, post: .055,
    face: ['volt', 576, 192, { on: '#6fd0ff', top: 120 }], mount: 'hood', gauge: { w: .36, h: .12 }, screens: { main: 'map', a: 'doors', b: 'radio' }, screen: { x: -.12, w: .2, h: .125, y: -.40, turn: .5 }, wheel: { r: .23, spokes: 2, thin: true }, lean: 1.02, gear: 'buttons', extra: ['doors', 'farebox', 'rail', 'visorbar', 'fan'] },
};
/** 표에 없는 차는 크기로 어림한 준중형 실내를 쓴다 */
export function cabinDesign(id, sp, seat) {
  const d = CABINS[id], bus = sp.kind === 'bus';
  if (d) return { ...CAR, ...d };
  const h = sp.height, eye = seat ? min(h - .13, seat[1] + (bus ? .86 : .76)) : bus ? 1.78 : h * .78;
  return { ...CAR, ...CABINS[bus ? 'shuttle' : 'sedan_c'], ...(bus ? {} : { glass: [.15, min(h - .09, eye + .2), .9, eye - .3], sill: eye - .26, roof: h - .05, eye }) };
}
// 새기는 명암: 위에서 드는 빛, 무릎께로 갈수록 어둡다
const shade = (p, n, k) => { const l = (.74 + .28 * n[1] + .14 * n[2] + .05 * abs(n[0])) * max(.55, min(1, 1.12 + p[1] * .75)); return k.map(v => v * l + .011); }; // 어두운 내장재도 형태가 보이게 사방에서 드는 빛을 조금 더한다
const DARK = 0x14171b, SOFT = 0x1c2025;

function steering(d) {
  const w = d.wheel, K = kit((p, n, k) => { const l = .55 + .28 * n[1] + .3 * max(0, n[2]); return k.map(v => v * l + .011); }), R = w.r, rim = w.rim ?? 0x22262b, t = w.thin ? .0135 : .0175, N = 44;
  // 테: 아래가 평평한 것(flat), 네모에 가까운 것(square)
  const at = a => { const x = sin(a), y = cos(a); if (w.square) { const q = (abs(x) ** 3.4 + abs(y) ** 3.4) ** (-1 / 3.4); return [x * q * R, y * q * R * .8]; } return [x * R, w.flat ? max(y, -w.flat) * R : y * R]; };
  const turn = Array.from({ length: N }, (_, i) => at(i / N * 2 * PI)), rings = turn.map((p, i) => {
    const a = turn[(i + N - 1) % N], b = turn[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]), o = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    return span(0, 2 * PI, 9).slice(0, 9).map(q => { const n = [o[0] * cos(q), o[1] * cos(q), sin(q)]; return K.vertex([p[0] + n[0] * t, p[1] + n[1] * t, n[2] * t], n, rim); });
  });
  rings.forEach((A, i) => { const Q = rings[(i + 1) % N]; for (let j = 0; j < 9; j++) { const k = (j + 1) % 9; K.idx.push(A[j], A[k], Q[k], A[j], Q[k], Q[j]); } });
  K.box(0, at(0)[1] - .009, .004, .02, .02, .032, w.mark ?? 0xbcc4cc);
  const face = w.face ?? 0x2c3138, metal = d.ink[5], big = w.thin ? .062 : .058;
  K.tube([[0, 0, -.03], [0, 0, .016]], v => big * (v ? .86 : 1), face, 18); K.knob([0, 0, .016], [0, 0, 1], .017, .003, metal, 12);
  const arms = { 2: [PI / 2 + .12, -PI / 2 - .12], 3: [PI / 2, -PI / 2, PI], 4: [PI / 2 - .12, .12 - PI / 2, PI * .78, -PI * .78] }[w.spokes];
  for (const a of arms) {
    const e = at(a), wide = w.thin ? .015 : .022, l = Math.hypot(...e), u = [e[0] / l, e[1] / l], v = [-u[1] * wide, u[0] * wide], p = (r, s) => [u[0] * r + v[0] * s, u[1] * r + v[1] * s, .004];
    const col = w.metal ? metal : face; K.face(p(.04, -1.2), p(l - .008, -.8), p(l - .008, .8), p(.04, 1.2), col, [0, 0, 1]); K.face(p(.04, -1.2), p(l - .008, -.8), p(l - .008, .8), p(.04, 1.2), DARK, [0, 0, -1]);
    if (w.metal) for (const r of [.075, .1, .125]) K.knob([u[0] * r, u[1] * r, .0045], [0, 0, 1], .0065, .0006, DARK, 8);
    else if (!w.thin && abs(a) < 2) { K.box(u[0] * .105, u[1] * .105 - .011, .006, .044, .022, .005, DARK); for (const q of [-.012, .004]) K.box(u[0] * .105 + q, u[1] * .105 - .004, .011, .009, .008, .002, 0x7c8791); }
  }
  return K;
}
/** 실내 덩어리 하나와 화면이 놓일 자리 */
function shell(d, sp) {
  const K = kit(shade), S = decals(), has = k => d.extra.includes(k), [up, trim, low, seat, head, metal] = d.ink, B = d.back, E = d.eye;
  const zc = -(d.glass[2] + B), yc = d.glass[3] - E, zh = -(d.glass[0] + B), yh = d.glass[1] - E, sill = d.sill - E, roof = d.roof - E, floor = max(.2, d.eye - 1.05) - E;
  const W = sp.width / 2 - .075, T = W * d.narrow, ex = d.ex, tall = d.lean > .6;
  const yt = tall ? max(-.44, min(yc - .005, -.3)) : min(yc - .005, d.mount === 'strip' ? -.2 : -.235), zd = tall ? -.74 : -.70, end = B + .28;
  const g = d.gauge, pz = d.mount === 'strip' ? -.86 : -.70, py = d.mount === 'strip' ? yt + g.h * .5 + .008 : tall ? max(yt - .03, -.335) : yt + g.h * .5 - .045;
  // 대시보드: 앞유리 밑에서 운전자 쪽으로. 계기 자리는 조금 솟는다
  const X = span(-W, W, 24), bump = tall ? max(.02, -.31 - yt) : d.mount === 'hood' || d.mount === 'pod' ? .022 : 0, lift = x => bump * exp(-(((x - ex) / (tall ? .3 : .2)) ** 4)), ends = x => -.012 * (abs(x) / W) ** 6;
  const row = (z, y, k = 1, bow = 0) => X.map(x => [x, y + (lift(x) + ends(x)) * k, z - bow * (1 - (x / W) ** 2)]), facing = p => [0, .5, 1], over = () => [0, 1, .1], flat = has('slabdash') || has('lounge') ? .02 : 0;
  K.patch([row(zc - .03, yc - .012, 0, .05), row((zc + zd) / 2 - .04, (yc + yt) / 2 + .002, .4), row(zd - .06, yt, 1), row(zd - .015, yt - .008, 1), row(zd + .012, yt - .032, .6)], up, over);
  const th = d.trim ?? .035, y1 = yt - .032, y2 = y1 - .045 - flat, y3 = y2 - th, y4 = yt - .27;
  K.patch([row(zd + .012, y1, .6), row(zd + .002, y2)], up, facing); K.patch([row(zd + .008, y2), row(zd + .012, y2 - th * .5), row(zd + .006, y3)], trim, facing);
  K.patch([row(zd + .002, y3), row(zd + .02, y3 - .05), row(zd - .01, y4), row(zd - .16, y4 - .14)], low, facing);
  K.box(0, y2 - .003, zd + .012, 2 * W - .02, .004, .006, metal, 'fbt');
  if (has('glow')) K.box(0, y3 - .006, zd + .016, 2 * W - .04, .004, .004, 0xffd9a0, 'f');
  // 글러브 박스 틈과 손잡이
  const gx = -ex; K.box(gx, y3 - .06, zd + .024, .36, .003, .004, DARK, 'f'); K.box(gx, y3 - .165, zd + .014, .36, .003, .004, DARK, 'f'); K.soft(gx, y3 - .092, zd + .022, .07, .014, .008, .003, metal);
  // 송풍구
  const vent = (x, y, w, h) => {
    const z = zd + .016;
    if (d.vents === 'round') { K.knob([x, y, z - .012], [0, .1, 1], .038, .016, metal, 16); K.knob([x, y, z], [0, .1, 1], .032, .006, DARK, 16); K.box(x, y - .003, z + .006, .056, .006, .004, 0x59626a); K.box(x, y - .026, z + .006, .006, .052, .004, 0x59626a); return; }
    K.box(x, y - h / 2, z - .01, w, h, .016, metal, 'f'); K.box(x, y - h / 2 + .004, z - .008, w - .008, h - .008, .016, DARK, 'f');
    const n = max(1, round(h / .014)); for (let i = 0; i < n; i++) K.box(x, y - h / 2 + (i + .7) * h / (n + .4), z + .002, w - .012, .0028, .01, 0x3d444b, 'f');
  };
  const line = d.vents === 'line', vh = line ? .016 : d.vents === 'tall' ? .085 : .04, vw = line ? .2 : d.vents === 'tall' ? .046 : .105, vy = d.vents === 'tall' ? y1 - .05 : y1 - .024, sc = d.screen;
  for (const x of [-W + .09, W - .09]) vent(x, vy, line ? .13 : vw, vh);
  for (const s of [-1, 1]) if (!has('lounge')) vent((sc?.x ?? 0) + s * ((sc && !sc.join ? sc.w / 2 + .035 : .06) + (d.vents === 'tall' || sc?.join ? 0 : vw / 2 - .02)), sc?.join ? y3 - .026 : vy, sc?.join ? .1 : vw, vh);

  // 계기판 틀
  const tilt = d.lean > .6 ? -.5 : -.3, rot = (p, a) => [p[0], py + (p[1] - py) * cos(a) - (p[2] - pz) * sin(a), pz + (p[1] - py) * sin(a) + (p[2] - pz) * cos(a)], tip = p => rot(p, tilt), bez = d.bezel ?? DARK;
  if (d.mount === 'slab') { K.soft(ex, py - g.h / 2 - .008, pz - .012, g.w + .016, g.h + .016, .018, .006, bez, tip); K.box(ex, py - g.h / 2 - .05, pz - .03, .12, .06, .03, SOFT); }
  else if (d.mount === 'strip') K.soft(ex, py - g.h / 2 - .006, pz - .012, g.w + .012, g.h + .012, .018, .005, bez, tip);
  else if (d.mount === 'frame') { K.soft(ex, py - g.h / 2 - .022, pz - .03, g.w + .044, g.h + .044, .052, .004, trim, tip); for (const x of [-1, 1]) for (const y of [-1, 1]) K.knob(tip([ex + x * (g.w / 2 + .011), py + y * (g.h / 2 + .011), pz - .004]), [0, .3, 1], .006, .004, metal, 6); }
  else { // 차양이 있는 틀
    K.soft(ex, py - g.h / 2 - .014, pz - .026, g.w + .03, g.h + .026, .044, .012, DARK, tip);
    const arch = d.mount === 'pod' ? .06 : .12, A = span(-1, 1, 14), brow = (o, z) => A.map(q => tip([ex + q * (g.w / 2 + .02), py + g.h / 2 + .01 + o - arch * g.h * q * q * (d.mount === 'pod' ? 1 : .6 + .4 * q ** 6), z]));
    K.patch([brow(.006, pz - .09), brow(.012, pz - .02), brow(.006, pz + .035)], up, over); K.patch([brow(.006, pz + .035), brow(-.002, pz + .036)], up, facing); K.patch([brow(-.002, pz + .036), brow(0, pz - .004)], DARK, () => [0, -1, .2]);
    for (const s of [-1, 1]) K.soft(ex + s * (g.w / 2 + .014), py - g.h / 2 - .014, pz - .01, .014, g.h * (d.mount === 'pod' ? .62 : .98), .05, .005, up, tip);
  }
  // 가운데 화면. join: 계기판과 한 판으로 이어진 넓은 화면
  const put = (cell, x, y, z, w, h, turn = 0, a = -.2, frame = DARK, crop = 1) => {
    const [u, v, cw, ch] = CELLS[cell], P = (i, j, k = 0) => { const X0 = i * w / 2, Y0 = j * h / 2, Y = Y0 * cos(a) - k * sin(a), Z = Y0 * sin(a) + k * cos(a); return [x + X0 * cos(turn) + Z * sin(turn), y + Y, z - X0 * sin(turn) + Z * cos(turn)]; };
    const warp = ([p, q, r]) => P((p - x) / w * 2, (q - y) / h * 2, r - z);
    if (frame != null) K.soft(x, y - h / 2 - .007, z - .014, w + .014, h + .014, .02, .005, frame, warp);
    const m = .004, k = (1 - crop) / 2; S.add([P(-1, -1, m), P(1, -1, m), P(1, 1, m), P(-1, 1, m)], [(u + cw * k + 1) / SCREEN, (v + 1) / SCREEN, (u + cw * (1 - k) - 1) / SCREEN, (v + ch - 1) / SCREEN]);
  };
  let cx = sc?.x ?? 0;
  if (sc) {
    const y = sc.join ? py : sc.y; if (sc.join) cx = ex + g.w / 2 + .012 + sc.w / 2;
    put('main', cx, y, sc.join ? pz + .016 : zd + (sc.stand ? .045 : .03), sc.w, sc.h, sc.join ? -.06 : -(sc.turn ?? (tall ? .22 : .1)), sc.join ? tilt : -.16, bez, sc.tall ? .62 : 1);
    if (sc.stand) K.soft(cx, y - sc.h / 2 - .05, zd - .01, .09, .1, .03, .008, SOFT);
  }
  const con = sc && !sc.join ? sc.x : 0, yb = sc && !sc.join ? min(y3, sc.y - sc.h / 2) : y3 - .03; // 화면 아래 조작부
  if (has('climate')) { for (let i = -3; i <= 3; i++) K.soft(con + i * .031, yb - .052, zd + .026, .026, .017, .014, .003, i % 3 ? 0x3b4249 : 0x59636c); for (const s of [-1, 1]) K.knob([con + s * .128, yb - .043, zd + .016], [0, .1, 1], .016, .022, metal, 14); }
  if (has('knobs')) for (const i of [-1, 0, 1]) { K.knob([con + i * .066, yb - .05, zd + .012], [0, .1, 1], .026, .012, DARK, 16); K.knob([con + i * .066, yb - .05, zd + .024], [0, .1, 1], .02, .014, i ? metal : trim, 16); K.box(con + i * .066, yb - .046, zd + .038, .003, .014, .003, 0xffffff); }
  if (has('clock')) { K.knob([cx, y2 - .036, zd + .008], [0, 0, 1], .02, .012, metal, 20); K.knob([cx, y2 - .036, zd + .02], [0, 0, 1], .016, .001, 0xf4efe2, 20); K.box(cx, y2 - .036, zd + .0215, .002, .012, .001, DARK); K.box(cx + .004, y2 - .037, zd + .0215, .009, .002, .001, DARK); }
  if (has('tray')) { K.box(gx, y1 - .012, zd - .02, .4, .006, .11, low); K.box(gx, y1 - .008, zd + .03, .4, .02, .006, low); }
  if (has('papers')) { K.box(gx + .05, yt + .001, zd - .13, .21, .012, .15, 0xe9e6da); K.box(gx + .04, yt + .013, zd - .13, .2, .003, .14, 0xc9a15a); K.soft(gx - .2, yt - .002, zd - .11, .06, .05, .06, .01, 0xb8452f); }
  // 가운데 콘솔과 변속기
  const wide = min(.115, abs(ex) - .19), console_ = (y, z0, z1, col, w = wide) => K.soft(0, floor, (z0 + z1) / 2, w * 2, y - floor, z1 - z0, .018, col);
  const cy = -.62 - (tall ? .12 : 0) + (d.eye < 1.1 ? .12 : 0);
  if (has('bridge')) { K.prism([[zd + .02, y4 + .05], [zd + .02, y4 - .02], [-.3, cy + .02], [end, cy - .02], [end, cy + .06], [-.32, cy + .085]], -wide - .02, wide + .02, .015, low); for (const s of [-1, 1]) K.tube([[s * (wide + .012), y4 + .02, zd + .05], [s * (wide + .02), cy + .15, -.42], [s * (wide + .012), cy + .1, -.26]], .012, metal, 8); }
  else if (has('floating')) { K.soft(0, cy + .02, -.25, wide * 2, .05, .62, .015, up); K.soft(0, floor, .05, wide * 1.5, cy + .02 - floor, .3, .015, low); }
  else if (has('spine')) { K.prism([[zd + .01, y3 - .09], [zd + .01, y4 - .2], [end, y4 - .3], [end, cy + .06], [-.38, cy + .05]], -wide, wide, .014, up); K.box(0, cy + .058, -.1, .012, .005, .5, trim); }
  else if (has('engine')) K.prism([[zd + .06, floor], [end + .3, floor], [end + .3, cy + .16], [-.3, cy + .2], [zd + .06, cy + .06]], -.3, .3, .03, low);
  else if (!has('bench') && !has('rail') && !has('slabdash')) console_(cy, zd + .03, end, low);
  else if (has('slabdash')) console_(cy, -.42, end, low, wide * 1.15);
  if (has('bench')) K.prism([[-.3, cy], [-.32, cy - .1], [end, cy - .12], [end, cy - .01]], -.15, .17, .02, seat);
  const top = cy + (has('bridge') ? .085 : has('floating') ? .072 : has('engine') ? .2 : has('spine') ? .055 : 0), sx = has('engine') ? -.12 : 0, sz = -.4;
  if (d.gear === 'lever') { K.box(0, top, sz, .07, .003, .12, metal); K.tube([[0, top, sz], [0, top + .06, sz + .01]], .008, metal, 8); K.soft(0, top + .05, sz + .012, .036, .055, .044, .012, DARK); }
  if (d.gear === 'dial') { K.knob([0, top, sz], [0, 1, 0], .036, .008, DARK, 20); K.knob([0, top + .008, sz], [0, 1, 0], .03, .02, metal, 20); }
  if (d.gear === 'column') { K.tube([[ex + .06, py - .15, -.6], [ex + .2, py - .13, -.57]], .009, DARK, 8); K.soft(ex + .21, py - .142, -.57, .04, .024, .024, .008, metal); }
  if (d.gear === 'fascia') { K.soft(con - .0, yb - .15, zd + .016, .075, .075, .02, .006, DARK); K.tube([[con, yb - .115, zd + .02], [con - .005, yb - .1, zd + .085]], .008, metal, 8); K.knob([con - .005, yb - .1, zd + .08], [0, .2, 1], .019, .03, DARK, 12); }
  if (d.gear === 'manual') { const m = [sx + .02, cy - .02, -.52]; K.tube([[m[0], floor + .1, m[2] - .1], m], v => (v ? .012 : .06), DARK, 10); K.tube([m, [m[0] - .02, cy + .16, -.44]], .008, metal, 8); K.knob([m[0] - .02, cy + .15, -.44], [0, 1, .1], .023, .036, DARK, 14); }
  if (d.gear === 'gate') { K.box(0, top, sz, .075, .004, .1, metal); K.box(0, top + .004, sz, .05, .001, .006, DARK); for (const i of [-1, 0, 1]) K.box(i * .02, top + .004, sz, .006, .001, .07, DARK); K.tube([[0, top, sz], [0, top + .09, sz + .008]], .006, metal, 8); K.knob([0, top + .085, sz + .008], [0, 1, 0], .02, .03, metal, 16); }
  if (d.gear === 'buttons') for (const i of [0, 1, 2]) K.soft(sx + (has('rail') ? ex + .3 : 0), (has('rail') ? y3 - .05 : top) - (has('rail') ? i * .034 : .004), has('rail') ? zd + .024 : sz + i * .042, .05, has('rail') ? .024 : .012, has('rail') ? .014 : .03, .003, i ? 0x4a525a : trim);
  if (has('cups')) for (const z of [-.2, -.11]) { K.knob([0, top - .002, z], [0, 1, 0], .038, .005, metal, 16); K.knob([0, top + .003, z], [0, 1, 0], .033, .0008, 0x07080a, 16); }
  if (has('armrest')) K.soft(0, top - .01, .1, wide * 1.9, .075, .3, .025, seat);
  if (has('tray') && !has('bench')) K.soft(0, top - .002, -.12, .1, .02, .16, .006, DARK);
  // 직업마다 다른 장비
  if (has('meter')) { put('a', .02, yt + .035, zd - .03, .13, .062, -.2, -.15); K.box(.02, yt - .02, zd - .045, .05, .03, .03, SOFT); }
  if (has('card')) { K.soft(.19, yt - .02, zd + .02, .07, .1, .02, .005, 0x2a3036, p => [p[0], p[1], p[2] - (p[1] - yt) * .4]); K.box(.19, yt + .01, zd + .024, .05, .035, .003, 0x86b7d8); }
  const fx = con + (has('bench') ? .2 : .17);
  if (has('phone')) { K.tube([[fx, yt - .01, zd - .02], [fx, yt + .05, zd + .01]], .006, DARK, 6); K.soft(fx, yt + .02, zd + .016, .072, .145, .009, .004, DARK); K.box(fx, yt + .027, zd + .021, .064, .13, .001, 0x3f6f9a); }
  if (has('siren')) put('a', con, yb - .072, zd + .032, .17, .1, 0, -.12, SOFT);
  if (has('switches')) put('a', con, yb - .085, zd + .034, .24, .13, 0, -.12, SOFT);
  if (has('doors')) put('a', ex + .33, y2 - .02, zd + .06, .15, .11, -.5, -.3, SOFT);
  if (has('radio')) { const far = has('siren') ? 0 : .27; put('b', con + far, has('siren') ? yb - .19 : y2 - .03, zd + .036, .15, .1, 0, -.12, SOFT); }
  if (has('mic')) { const mx = con - .125, my = yb - .11, mz = zd + .05; K.soft(mx, my, mz, .036, .06, .026, .008, DARK); K.tube(span(0, 1, 26).map(i => [mx + .012 * sin(i * 60) + i * .06, my - .1 * sin(i * PI) - .002, mz + .012 * cos(i * 60)]), .0035, DARK, 5); }
  if (has('valves')) for (const i of [0, 1, 2]) { K.knob([.62 + i * .11, y2 - .05, zd + .01], [0, .1, 1], .036, .014, metal, 18); K.knob([.62 + i * .11, y2 - .05, zd + .024], [0, .1, 1], .031, .001, 0xf3f1ea, 18); K.box(.62 + i * .11 + .006, y2 - .052, zd + .0265, .022, .003, .001, 0xc22a1c); }
  if (has('farebox')) { K.soft(.33, floor + .02, -.72, .24, .68, .26, .02, 0x9aa3a8); K.soft(.33, floor + .7, -.72, .16, .16, .06, .012, DARK); K.box(.33, floor + .73, -.688, .12, .09, .002, 0x4fb0dd); K.tube([[.16, floor, -.35], [.16, -.35, -.35], [.16, -.35, .5]], .016, 0xe3b52c, 10); }
  if (has('fan')) { K.knob([-W + .2, yh - .16, zh + .12], [.4, -.1, 1], .075, .035, DARK, 16); K.knob([-W + .216, yh - .164, zh + .157], [.4, -.1, 1], .03, .012, metal, 12); }
  if (has('gloves')) { K.soft(W - .2, yt - .004, zd - .12, .2, .075, .12, .012, 0x3f7fb5); K.box(W - .2, yt + .071, zd - .12, .09, .002, .04, 0xeef2f3); }
  if (has('armour')) { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) K.knob([s * (W - .01), sill - .05 - i * .1, -.55 + i * .11], [-s, 0, 0], .011, .008, metal, 6); K.box(0, (yc + yh) / 2 - (yh - yc) / 2 - .02, (zc + zh) / 2, .12, 0.02, .1, up); K.tube([[0, yc - .03, zc + .02], [0, yh + .03, zh + .02]], .055, up, 4, false); }

  // 문: 창턱, 팔걸이, 손잡이, 창 단추
  for (const s of [-1, 1]) {
    const x = s * W, into = () => [-s, .15, 0], Z = [zc + .02, zd, -.3, .1, end], line_ = (y, dx) => Z.map((z, i) => [x + s * dx - s * (i ? 0 : .02), y + (i ? 0 : min(0, yc - sill)), z]);
    K.patch([line_(sill, .045), line_(sill - .004, -.004)], up, () => [0, 1, 0]); K.patch([line_(sill - .004, -.004), line_(sill - .07, -.02), line_(sill - .13, 0)], up, into);
    K.patch([line_(sill - .13, 0), line_(sill - .16, .004)], trim, into); K.patch([line_(sill - .16, .004), line_(sill - .42, .012), line_(floor, -.03)], low, into);
    if (has('rail') && s > 0) continue; // 버스 오른쪽은 문
    const ay = min(sill - .2, -.5); K.prism([[-.58, ay - .03], [-.5, ay - .06], [end, ay - .06], [end, ay], [-.5, ay]], min(x, x - s * .07), max(x, x - s * .07), .012, d.bezel ?? seat);
    K.soft(x - s * .036, ay, -.44, .034, .007, s < 0 ? .17 : .06, .003, DARK); for (let i = 0; i < (s < 0 ? 4 : 1); i++) K.box(x - s * .036, ay + .007, -.5 + i * .036, .018, .006, .018, 0x8b959d);
    K.soft(x - s * .012, sill - .115, -.36, .012, .024, .1, .004, metal); K.knob([x - s * .004, max(floor + .12, ay - .2), -.62], [-s, 0, 0], .06, .006, DARK, 18);
    // 앞유리 기둥, 옆창 위 테, 문 뒤 기둥
    const P0 = [x, yc, zc + .01], P1 = [s * T, yh + .01, zh], back = [s * T, roof - .03, end];
    K.tube([P0, P0.map((v, i) => (v + P1[i]) / 2 + (i === 1 ? .012 : 0)), P1], d.post, head, 8, false); K.tube([P1, [s * T, (roof + yh) / 2 + .005, zh * .4], back], .03, head, 8, false);
    if (has('quarter') || has('bulkhead')) K.tube([[x, sill - .01, zd - .1], [s * T, yh, zh + .02]], .011, head, 6);
    K.prism([[end - .09, sill], [end + .1, sill], [end + .1, roof], [end - .04, roof]], min(s * W, s * T) - .02, max(s * W, s * T) + .02, .01, head);
    if (has('grab')) K.tube([[s * (T - .03), (yh + roof) / 2 - .02, -.18], [s * (T - .06), (yh + roof) / 2 - .06, -.14], [s * (T - .06), (yh + roof) / 2 - .06, .0], [s * (T - .03), (yh + roof) / 2 - .02, .04]], .009, DARK, 7);
  }
  // 천장, 햇빛 가리개, 실내 거울
  const R = span(-T, T, 8), ceil = (z, y) => R.map(x => [x, y - .025 * (x / T) ** 2, z]), under = () => [0, -1, .1];
  K.patch([ceil(zh - .02, yh + .015), ceil(zh + .05, yh + .012), ceil(zh * .35, max(yh, (yh + roof) / 2 + .012)), ceil(end + .1, roof)], head, under);
  if (has('bows')) for (const z of [zh * .4, B]) K.box(0, z === B ? roof - .035 : (yh + roof) / 2 - .02, z, 2 * T, .02, .03, 0x4a4542);
  const vis = min(.36, T * .8); for (const s of [-1, 1]) K.soft(s * (T * .52), yh - .002, zh + .085, vis, .014, .13, .006, has('bows') || has('spine') ? SOFT : head);
  if (has('visorbar')) { K.box(0, yh - .1, zh + .04, 2 * T, .1, .02, DARK); K.box(0, yh - .012, zh + .055, 2 * T, .012, .02, metal); }
  if (!has('engine') && !has('rail') && !has('armour') && !has('bulkhead')) { K.tube([[0, yh, zh + .01], [0, yh - .03, zh + .03]], .007, DARK, 6); K.soft(0, yh - .085, zh + .035, .23, .058, .022, .01, DARK); K.box(0, yh - .08, zh + .047, .214, .047, .001, 0x74838e); K.soft(0, yh - .012, zh + .1, .12, .02, .09, .006, SOFT); }
  // 조수석, 바닥, 페달
  const by = cy - .01, sw = min(.235, W - abs(ex) + .02 + abs(ex) * .02), bucket = has('bucket') ? .05 : 0;
  if (!has('rail')) {
    K.prism([[-.34, by + .02], [-.37, by - .05], [-.3, floor + .1], [B, floor + .08], [B, by - .02]], gx - sw, gx + sw, .035, seat);
    K.prism([[B - .06, by - .06], [B + .1, by - .06], [B + .26, by + .52], [B + .17, by + .56], [B + .1, by + .5]], gx - sw + .015, gx + sw - .015, .035, seat); K.soft(gx, by + .55, B + .21, .24, .16, .09, .035, seat);
    for (const s of [-1, 1]) { K.box(gx + s * sw * .55, by + .012, -.12, .006, .005, .36, SOFT); if (bucket) K.prism([[-.3, by], [B, by - .04], [B, by + .07], [-.2, by + .05]], gx + s * sw - .03, gx + s * sw + .03, .015, trim); }
  }
  if (has('cage')) { const z = B + .42; K.box(0, by + .02, z, 2 * W, .02, .02, metal); for (let i = -8; i <= 8; i++) K.box(i * W / 8.5, by, z, .008, roof - by, .008, 0x59626a); }
  if (has('bulkhead')) K.box(0, floor, B + .45, 2 * W, roof - floor, .03, 0xe4e6e3, 'fbt');
  K.face([-W, floor, zc], [W, floor, zc], [W, floor, end + .2], [-W, floor, end + .2], 0x1f2225, [0, 1, 0]); K.face([-W, floor, zd - .3], [W, floor, zd - .3], [W, yc - .02, zc], [-W, yc - .02, zc], 0x15181a, [0, 0, 1]);
  if (d.wheel) for (const [dx, w, h] of d.gear === 'manual' ? [[-.13, .06, .07], [-.02, .065, .07], [.1, .05, .13]] : [[-.03, .11, .06], [.1, .05, .13]]) K.soft(ex + dx, floor + .1, zd - .12, w, h, .014, .004, 0x3f464c, p => [p[0], p[1], p[2] - (p[1] - floor - .1) * .5]);
  return { K, S, panel: [ex, py, pz, tilt], g };
}
/** 테가 계기판을 가리지 않는 핸들 높이: 테 꼭대기를 계기판 아래 모서리로 가는 시선보다 낮춘다 */
function hang(d, [, py, pz], g) {
  const z = d.lean > .6 ? -.46 : -.474, R = d.wheel.r * (d.wheel.square ? .8 : 1) + .02, low = (py - g.h / 2 * cos(.3)) / (abs(pz) - g.h * .2) - .035;
  // 도는 네모 핸들은 모서리가 가장 높다
  const top = d.wheel.square ? d.wheel.r * 1.06 + .02 : R;
  return [d.ex, low * (abs(z) + top * sin(d.lean)) - top * cos(d.lean), z];
}

/**
 * 차 한 대의 운전석. seat: 모델의 운전석 [x, y, z](앞 +z). 돌려주는 grp은 차의 root에 붙이고 눈을 원점에 둔다.
 * step({ car, steer, siren, fare, hour, night(0 낮 ~ 1 밤), dt })는 계기를 고친다
 */
export function createCabin(T, D, id, sp, seat) {
  const d = cabinDesign(id, sp, seat), bus = sp.kind === 'bus';
  d.ex = seat ? -abs(seat[0]) : -.21 * sp.width; if (d.ex > -.3) d.ex = -.3;
  const z = (seat ? -seat[2] : bus ? -.4 * sp.length : -.06 * sp.length) + d.back, { K, S, panel, g } = shell(d, sp), own = [];
  const keep = o => (own.push(o), o), grp = new T.Group(), body = keep(new T.MeshBasicMaterial({ vertexColors: true })), mesh = (geo, mat, name) => { const m = new T.Mesh(keep(geo), mat); m.name = name; m.position.x = -d.ex; return m; };
  grp.name = 'driver-cabin'; grp.userData.triangles = K.triangles; grp.add(mesh(K.geometry(T), body, 'dashboard'));
  let wheel = null;
  if (d.wheel) { const W = steering(d), at = hang(d, panel, g); grp.userData.triangles += W.triangles; wheel = mesh(W.geometry(T), body, 'steering-wheel'); wheel.position.set(0, at[1], at[2]); grp.add(wheel); }
  const glow = (w, h, make) => {
    const cv = D.createElement('canvas'), live = make(cv), map = live && keep(new T.CanvasTexture(cv));
    if (map) { map.colorSpace = T.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = T.LinearFilter; }
    return { live, map, mat: keep(new T.MeshBasicMaterial(map ? { map } : { color: 0x171d27 })) };
  };
  const [style, fw, fh, fo] = d.face, dial = glow(fw, fh, cv => createCluster(cv, fw, fh, style, fo));
  const plate = mesh(new T.PlaneGeometry(g.w, g.h), dial.mat, 'instrument-panel'); plate.position.set(0, panel[1], panel[2] + .003); plate.rotation.x = panel[3]; grp.add(plate);
  const side = glow(SCREEN, SCREEN, cv => createScreens(cv, d.screens, { on: d.screen.on || fo.on || '#5fb8ff', back: d.screen.back, ink: d.screen.back ? '#22333c' : '#eef4f8', tall: d.screen.tall }));
  if (S.count) grp.add(mesh(S.geometry(T), side.mat, 'cabin-screens'));
  let wait = 0, tone = -1;
  function step({ car, steer = 0, siren = false, fare = 0, hour = 12, night = 0, dt = .016 }) {
    globalThis.__game?.weather?.winter?.glass(grp,d,sp,dt,car.speed||0);
    if (wheel) wheel.rotation.set(-d.lean, 0, steer * 3.2);
    const kmh = round((car.speed || 0) * 3.6), ev = !!car.ev, level = max(0, min(1, ev ? car.batt / car.cap : car.fuel / car.tank)), h = ((hour % 24) + 24) % 24;
    const r = { kmh, ev, level: Number.isFinite(level) ? level : 1, rpm: revs(kmh, d.lean > .6 ? 3 : 6), air: .78, siren, fare, clock: String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor(h % 1 * 60)).padStart(2, '0') };
    if (dial.live?.paint(r)) dial.map.needsUpdate = true;
    if ((wait -= dt) <= 0) {
      wait = .5; const m = D.getElementById?.('minic');
      r.map = m?.width > 1 ? m : null; r.yaw = -(car.yaw || 0); r.at = round((car.pos?.x || 0) / 3) + ',' + round((car.pos?.z || 0) / 3);
      if (side.live?.paint(r)) side.map.needsUpdate = true;
      // 밤에는 내장재가 어두워지고 화면만 밝다
      const t = 1 - .7 * night; if (abs(t - tone) > .01) { tone = t; body.color.setScalar(t); const q = .72 + .28 * t; dial.mat.map && dial.mat.color.setScalar(q); side.mat.map && side.mat.color.setScalar(q); }
    }
  }
  return { grp, wheel, design: d, eye: [d.ex, d.eye, z], step, dispose() { grp.parent?.remove(grp); for (const o of own) o.dispose(); } };
}

/** 운전석에서 내다보이는 보닛과 바깥 거울: 그 차의 외장에서 해당 면만 고른 새 메시들(정점은 함께 쓴다) */
export function outside(T, source, root, design, sp, seatZ) {
  const small = sp.width < 2.3 && design.lean < .6, out = [], hood = seatZ + design.glass[2] - .04, cowl = design.glass[3], half = sp.width / 2 + (small ? -.05 : .06), // 승용차는 거울 알까지, 큰 차는 차체 옆면을 빼고 거울만
     v = new T.Vector3(), inv = root.matrixWorld.clone().invert();
  source.updateWorldMatrix(true, true);
  source.traverse(o => {
    const P = o.isMesh && o.geometry?.attributes?.position, I = P && o.geometry.index; if (!I || o.material.transparent || o.name === 'windscreen') return;
    const M = inv.clone().multiply(o.matrixWorld), at = M.clone(), n = P.count, kind = new Uint8Array(n);
    if (o.isInstancedMesh) at.multiply(new T.Matrix4().fromArray(o.instanceMatrix.array));
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i).applyMatrix4(at); const f = -v.z; if (f > hood && v.y > cowl - .42 && v.y < cowl + .09) kind[i] = 1; else if (abs(v.x) > half - .05 && f > seatZ + .1 && f < seatZ + design.glass[2] + .5 && v.y > design.sill - (small ? .17 : 0)) kind[i] = 2; }
    const pick = [], ball = new T.Box3(); for (let t = 0; t < I.count; t += 3) { const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2); if (kind[a] && kind[b] && kind[c]) { pick.push(a, b, c); for (const i of [a, b, c]) ball.expandByPoint(v.fromBufferAttribute(P, i)); } }
    if (!pick.length) return;
    const geo = new T.BufferGeometry(); for (const k in o.geometry.attributes) geo.setAttribute(k, o.geometry.attributes[k]); geo.setIndex(pick); geo.boundingSphere = ball.getBoundingSphere(new T.Sphere());
    let m;
    if (o.isInstancedMesh) { m = new T.InstancedMesh(geo, o.material, 1); m.instanceMatrix = o.instanceMatrix; m.instanceColor = o.instanceColor; m.frustumCulled = false; } else m = new T.Mesh(geo, o.material);
    m.name = 'seen-from-inside'; m.matrixAutoUpdate = false; m.matrix.copy(M); m.userData.of = o; m.userData.geo = o.geometry; out.push(m);
  });
  return out;
}
