// 고층, 상가, 교회 옥상 소품 여섯 가지(rooftop-props-meta.json 슬롯 0, 1, 2, 3, 19, 162)의 모양. L: 2 디테일, 1 일반, 0 멀리.
// 이전 모델과 크기, 바닥 면적, 원점, 앞(+Z)이 같다. 치수와 배치는 일반형 추정이며 실제 건물을 재지 않았다.
// 정점 색에는 뜻이 있다: meta.frag가 색과 높이로 밤 불빛을 고른다. LAMP(빨강), GREEN(초록), WARM(노란 빛)만 켜지게 두고
// 나머지 색은 scripts/bake-roof-props.mjs의 glow 검사를 통과해야 한다(높이 6.2 m 위의 흰색은 간판으로 보고 켠다).
import { kit, hex } from '../../../public/props/prop-kit.js';

const LAMP = [.956, .0097, .007], GREEN = [.0176, .871, .1195], WARM = [1, .93, .6];
const CONC = hex('#8f9292'), CONC2 = hex('#77797a'), PANEL = hex('#85898c'), PANEL2 = hex('#6d7276'), DARK = hex('#2f3337'), STEEL = hex('#7c8287'), LIGHT = hex('#a7adb1');
const GLASS = hex('#33424c'), PAINT = hex('#dfe2df'), URETHANE = hex('#55735f'), POST = hex('#3d4146'), DOOR = hex('#566066');
const TAU = Math.PI * 2;

/** 옥상 헬기장: 초록 방수 갑판 8.8 m, 흰 동그라미 안 H, 추락 방지망, 갑판 아래 기계실과 계단 */
export function helipad(L) {
  const K = kit(), Y = 3.66, D = 4.4;
  K.box(-2.8, -.36, -2.8, 2.8, .2, 2.8, CONC2);
  // 갑판 아래 방
  const R = 2.35;
  K.box(-R, .2, -R, R, 3.12, R, PANEL, 'bt');
  if (L) K.box(-R - .04, .2, -R - .04, R + .04, .42, R + .04, PANEL2);
  for (const f of ['f', 'k', 'l', 'r']) {
    const F = K.wall(f, R);
    if (f === 'f') { F.door(-1.9, .2, -.95, 2.3, DOOR, LIGHT, L); F.louver(-.4, 1.1, 1.9, 2.4, [0, 6, 10][L], PANEL2, DARK, L); }
    else F.louver(-1.8, 1.2, 1.8, 2.4, [0, 6, 10][L], PANEL2, DARK, L);
    if (L > 1) for (const a of [-2.3, 2.3]) F.box(a - .05, .42, 0, a + .05, 3.12, .05, PANEL2, 'kb');
  }
  // 갑판 받침: 모서리 경사 기둥, 보
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    K.bar([x * 2.45, .12, z * 2.45], [x * 3.85, 3.36, z * 3.85], .3, STEEL, { h: .24 });
    if (L) { K.bar([x * 2.4, 1.9, z * 2.4], [x * 3.1, 3.3, z * .9], .12, STEEL); K.bar([x * 2.4, 1.9, z * 2.4], [x * .9, 3.3, z * 3.1], .12, STEEL); K.box(x * 2.45 - .28, .2, z * 2.45 - .28, x * 2.45 + .28, .25, z * 2.45 + .28, POST); }
  }
  for (const t of L ? [-3.85, -1.3, 1.3, 3.85] : [-3.85, 3.85]) { K.box(-4.3, 3.12, t - .1, 4.3, 3.36, t + .1, STEEL, L ? 't' : 'tb'); K.box(t - .1, 3.12, -4.3, t + .1, 3.36, 4.3, STEEL, L ? 't' : 'tb'); }
  // 갑판 옆면과 밑면
  K.box(-D, 3.36, -D, D, Y, D, CONC2, 't');
  // 윗면: 표시를 겹치지 않고 면을 나눈다. 테두리 선, 동그라미, H
  const T = K.top(Y), sq = r => t => r / Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t))), ci = r => () => r, hw = 1.25, hh = 1.75;
  const rect = t => Math.min(hw / (Math.abs(Math.cos(t)) || 1e-9), hh / (Math.abs(Math.sin(t)) || 1e-9)), hc = Math.atan2(hh, hw);
  const n = [16, 32, 40][L], ang = [...Array.from({ length: n }, (_, i) => i * TAU / n), hc, Math.PI - hc, Math.PI + hc, TAU - hc].sort((a, b) => a - b);
  const ring = (ri, ro, c) => ang.forEach((a, i) => { const b = ang[(i + 1) % ang.length] || TAU, q = (r, t) => [Math.cos(t) * r(t), Math.sin(t) * r(t)]; T.shape([q(ri, a), q(ro, a), q(ro, b), q(ri, b)], c); });
  const sqr = (ri, ro, c) => { T.quad(-ro, ri, ro, ro, c); T.quad(-ro, -ro, ro, -ri, c); T.quad(-ro, -ri, -ri, ri, c); T.quad(ri, -ri, ro, ri, c); };
  sqr(4.24, D, URETHANE); sqr(4.02, 4.24, PAINT);
  ring(ci(3.62), sq(4.02), URETHANE); ring(ci(3.1), ci(3.62), PAINT); ring(rect, ci(3.1), URETHANE);
  const s = .46, m = .23;
  T.quad(-hw, -hh, -hw + s, hh, PAINT); T.quad(hw - s, -hh, hw, hh, PAINT); T.quad(-hw + s, -m, hw - s, m, PAINT); T.quad(-hw + s, m, hw - s, hh, URETHANE); T.quad(-hw + s, -hh, hw - s, -m, URETHANE);
  // 추락 방지망: 바깥으로 살짝 들린 틀과 줄
  for (const f of ['f', 'k', 'l', 'r']) {
    const F = K.wall(f, D), y0 = 3.42, y1 = 3.66, o = .6, w = L > 1 ? 9 : 5, line = L > 1 ? 4 : 2;
    K.bar(F.at(-4.3, y1, o), F.at(4.3, y1, o), .07, STEEL);
    for (let i = 0; i <= w; i++) { const a = -4.3 + 8.6 * i / w; if (L || i % 5 === 0 || i === 2 || i === 3) K.bar(F.at(a, y0, 0), F.at(a, y1, o), .05, STEEL); }
    for (let i = 1; i <= line; i++) { const k = i / (line + 1); K.bar(F.at(-4.3, y0 + (y1 - y0) * k, o * k), F.at(4.3, y0 + (y1 - y0) * k, o * k), L > 1 ? .018 : .03, STEEL); }
    if (L > 1) for (let i = 0; i < 27; i++) { const a = -4.14 + 8.28 * i / 26; K.bar(F.at(a, y0 + .01, .02), F.at(a, y1, o), .014, STEEL, { n: 3 }); }
    for (const a of [-2.7, 0, 2.7]) { const p = F.at(a, Y, -.27); K.box(p[0] - .09, Y, p[2] - .09, p[0] + .09, Y + .1, p[2] + .09, GREEN); if (L > 1) K.box(p[0] - .13, Y, p[2] - .13, p[0] + .13, Y + .03, p[2] + .13, POST); }
  }
  // 옥상에서 갑판 밑 출입구로 오르는 계단
  const steps = [6, 11, 14][L], z0 = 2.75, z1 = 3.5, A = [3.3, .05], B = [-.6, 3.12];
  for (const z of [z0, z1]) { K.bar([A[0], A[1], z], [B[0], B[1], z], .06, STEEL, { h: .24 }); if (L) { K.bar([A[0], A[1] + .95, z], [B[0] + .9, B[1] + .2, z], .05, LIGHT); for (let i = 0; i < 4; i++) { const k = i / 4.6; K.bar([A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, z], [A[0] + (B[0] + .9 - A[0]) * k, A[1] + .95 + (B[1] + .2 - A[1] - .95) * k, z], .04, LIGHT); } } }
  for (let i = 1; i < steps; i++) { const k = i / steps, x = A[0] + (B[0] - A[0]) * k, y = A[1] + (B[1] - A[1]) * k; K.box(x - .15, y, z0, x + .15, y + .04, z1, LIGHT, L ? 'lr' : 'blrk'); }
  // 옆 제어함과 소화 설비함, 배수관
  K.box(-3.35, .05, -1.5, -2.42, 1.75, .3, PANEL2, 'br'); if (L) { const F = K.wall('l', 3.35); F.louver(-1.3, 1, .1, 1.5, [0, 4, 7][L], LIGHT, DARK, L); F.quad(-.62, .15, -.6, .92, DARK, .004); }
  if (L) { K.box(2.4, .3, -1.7, 2.7, 1.3, -.9, hex('#a83a30'), 'bl'); for (const x of [-1, 1]) K.bar([x * 2.2, .2, -2.5], [x * 2.2, 3.36, -2.5], .11, STEEL, { n: L > 1 ? 8 : 4 }); }
  if (L > 1) { K.wall('r', 2.7).quad(.95, .9, 1.65, 1.2, hex('#c9c5ba'), .005); for (const f of ['f', 'k', 'l', 'r']) K.wall(f, D).quad(-4.4, 3.5, 4.4, 3.53, PANEL2, .004); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) K.beacon(x * 4.22, Y, z * 4.22, POST, LAMP, L);
  return K.done();
}

/** 옥상 냉각탑: 기계실과 둥근 FRP 냉각탑 둘, 냉각수 배관, 공조기 */
export function cooling(L) {
  const K = kit(), body = hex('#b9beba'), rib = hex('#979d9b'), pipe = hex('#a3aaae'), roofY = 3.55; // body: 셰이더 FRP가 냉각탑마다 색과 물때를 입힌다
  K.box(-4.6, -.35, -4.3, 4.6, .25, 4.3, CONC2, 'bt'); K.top(.25).quad(-4.6, -4.3, 4.6, 4.3, hex('#8a877e'));
  // 기계실
  const x0 = -3.0, x1 = 1.35, Z = 2.62, cx = (x0 + x1) / 2, hw = (x1 - x0) / 2;
  K.box(x0, .25, -Z, x1, roofY, Z, PANEL, 'bt'); K.box(x0 - .06, .25, -Z - .06, x1 + .06, .5, Z + .06, PANEL2, L ? 'b' : 'bt');
  for (const f of ['f', 'k']) K.wall(f, Z, 0, cx).box(-hw - .12, roofY - .12, -.2, hw + .12, 3.86, .12, LIGHT, '-');
  for (const [f, d] of [['l', -x0], ['r', x1]]) K.wall(f, d).box(-Z + .2, roofY - .12, -.2, Z - .2, 3.86, .12, LIGHT, 'lr');
  K.top(roofY + .05).quad(x0 + .2, -Z + .2, x1 - .2, Z - .2, URETHANE);
  const F = K.wall('f', Z, 0, cx), B = K.wall('k', Z, 0, cx);
  F.door(-1.85, .25, -.98, 2.35, DOOR, LIGHT, L); F.door(-.9, .25, -.03, 2.35, DOOR, LIGHT, L); F.louver(.4, 1.1, 1.95, 2.7, [0, 7, 12][L], PANEL2, DARK, L);
  B.louver(-1.9, 1.1, -.2, 2.7, [0, 7, 12][L], PANEL2, DARK, L); B.louver(.2, 1.1, 1.9, 2.7, [0, 7, 12][L], PANEL2, DARK, L);
  if (L > 1) for (const Q of [F, B]) for (let i = 0; i < 6; i++) Q.quad(-hw + (i + .5) * hw / 3 - .012, .5, -hw + (i + .5) * hw / 3 + .012, roofY - .12, PANEL2, .004);
  // 공조기: 판넬 이음, 점검문, 옆 송풍구, 방으로 들어가는 덕트
  K.box(-4.4, .4, -2.3, -3.15, 1.95, 1.95, LIGHT); K.box(-4.36, .25, -2.2, -3.2, .4, 1.85, POST, 'bt');
  const A = K.wall('l', 4.4); A.louver(-2, .75, -.5, 1.65, [0, 6, 9][L], PANEL2, DARK, L);
  for (const a of L ? [-.3, .5, 1.25] : [-.3, .5]) A.quad(a, .42, a + .03, 1.93, PANEL2, .006);
  if (L) for (const a of [-.1, .75]) { A.rim(a, .6, a + .5, 1.75, .03, 0, .02, PANEL); A.box(a + .4, 1.1, 0, a + .46, 1.25, .05, POST); }
  K.box(-3.9, 1.95, -.8, -3.4, 2.75, .2, LIGHT, 'b'); K.box(-3.4, 2.25, -.8, x0, 2.75, .2, LIGHT, 'lr');
  // 옥상 덕트와 배기팬
  K.box(-2.3, 3.62, .5, .7, 4.3, 1.25, LIGHT, 'b'); K.box(.05, 3.62, -1.5, .7, 4.3, .5, LIGHT, 'bf');
  if (L) { for (const x of [-1.5, -.7, -.1]) K.box(x - .03, 3.6, .47, x + .03, 4.33, 1.28, PANEL, 'b'); K.wall('k', 1.5, 0, .375).louver(-.26, 3.75, .26, 4.2, L > 1 ? 5 : 3, LIGHT, DARK, L); }
  for (const z of [-1.7, -.7]) { K.lathe(-1.5, z, [[.24, 3.6], [.24, 3.95]], [6, 10, 14][L], STEEL); K.lathe(-1.5, z, [[.4, 3.95], [.42, 4.02], [.28, 4.2], [0, 4.26]], [6, 10, 14][L], LIGHT); if (L) K.lathe(-1.5, z, [[.24, 3.95], [.4, 3.95]].reverse(), [6, 10, 14][L], DARK); }
  // 냉각탑 받침 보
  for (const x of [2.45, 4.05]) { K.box(x - .1, .42, -3.55, x + .1, .66, 3.55, STEEL); for (const z of L ? [-3.3, -1.95, -.6, .6, 1.95, 3.3] : [-3.3, 0, 3.3]) K.box(x - .16, .25, z - .16, x + .16, .42, z + .16, CONC, 'bt'); }
  const n = [10, 16, 24][L];
  for (const z of [-1.95, 1.95]) {
    const X = 3.25, dark = DARK;
    // 물받이, 흡입구(살), 몸통, 어깨, 송풍통
    if (L) {
      K.lathe(X, z, [[1.02, .66], [1.16, .74], [1.19, 1.12]], n, [rib, body]);
      K.lathe(X, z, [[1.19, 1.12], [1.02, 1.14]], n, rib); K.lathe(X, z, [[1.02, 1.12], [1.02, 1.62]], n, dark);
      K.lathe(X, z, [[1.02, 1.6], [1.2, 1.62], [1.2, 1.72], [1.17, 1.74], [1.17, 2.2], [.86, 3.02], [.8, 3.1], [.83, 3.58]], n, [rib, rib, rib, body, body, rib, body]);
      K.lathe(X, z, [[.83, 3.58], [.87, 3.58], [.87, 3.66], [.76, 3.68], [.72, 3.25]], n, [rib, rib, rib, dark]);
    } else {
      K.lathe(X, z, [[1.19, .66], [1.19, 1.12]], n, body); K.lathe(X, z, [[1.04, 1.12], [1.04, 1.62]], n, dark);
      K.lathe(X, z, [[1.2, 1.62], [1.17, 2.2], [.82, 3.06], [.86, 3.66], [.74, 3.66], [.72, 3.25]], n, [body, body, body, rib, dark]);
    }
    K.top(3.25, X, z).shape(Array.from({ length: n }, (_, i) => [Math.cos(TAU * i / n) * .74, Math.sin(TAU * i / n) * .74]), dark);
    const p = (r, t, y) => [X + Math.cos(t) * r, y, z - Math.sin(t) * r], legs = [6, 12, 20][L];
    for (let i = 0; i < legs; i++) { const t = TAU * i / legs; K.bar(p(1.12, t, 1.1), p(1.12, t, 1.63), L > 1 ? .05 : .09, body); }
    if (L) for (const y of L > 1 ? [1.24, 1.36, 1.48] : [1.36]) K.lathe(X, z, [[1.13, y], [1.06, y + .07]], n, rib);
    // 날개 넷, 모터, 보호대
    for (let i = 0; i < 4; i++) { const t = TAU * i / 4 + .4; K.poly([p(.12, t - .5, 3.36), p(.7, t - .02, 3.36), p(.7, t + .36, 3.46), p(.12, t + .6, 3.44)], hex('#8d9498')); }
    K.lathe(X, z, [[.13, 3.3], [.13, 3.55], [0, 3.6]], L ? 8 : 4, STEEL);
    for (let i = 0; i < (L ? 4 : 2); i++) { const t = TAU * i / (L ? 8 : 4); K.bar(p(.82, t, 3.66), p(-.82, t, 3.66), .035, STEEL); }
    if (L) for (const r of L > 1 ? [.26, .4, .54, .68] : [.48]) for (let i = 0; i < n; i++) K.bar(p(r, TAU * i / n, 3.665), p(r, TAU * (i + 1) / n, 3.665), .018, STEEL, { n: 3 });
    // 몸통 세로 이음
    if (L) for (let i = 0; i < 8; i++) { const t = TAU * (i + .5) / 8; K.bar(p(1.175, t, 1.74), p(1.175, t, 2.2), .04, rib); K.bar(p(1.175, t, 2.2), p(.87, t, 3.0), .04, rib); }
    // 냉각수 배관: 아래에서 나와 방으로, 위에서 돌아온다
    const s = Math.sign(z), pn = [4, 8, 10][L], q = (pts, w) => K.path(pts, w, pipe, { n: pn });
    q([[2.25, 1.0, z - s * .55], [1.85, 1.0, z - s * .55], [1.85, .75, z - s * .55], [x1, .75, z - s * .55]], .24);
    q([[2.35, 2.05, z + s * .1], [1.75, 2.05, z + s * .1], [1.75, 2.5, z + s * .1], [x1, 2.5, z + s * .1]], .2);
    if (L) { for (const [x, y, zz, r] of [[1.42, .75, z - s * .55, .2], [2.1, 1, z - s * .55, .2], [1.42, 2.5, z + s * .1, .17], [2.1, 2.05, z + s * .1, .17]]) K.bar([x - .03, y, zz], [x + .03, y, zz], r * 2, STEEL, { n: pn, caps: true }); K.bar([1.6, .75, z - s * .55], [1.6, 1.08, z - s * .55], .05, POST); }
    if (L > 1) { K.lathe(1.6, z - s * .55, [[.15, 1.06], [.15, 1.1], [0, 1.1]], 10, hex('#8a3a32')); }
    if (L && z > 0) K.ladder(K.frame([4.42, 0, z], [0, 0, -1], [0, 1, 0]), 0, .66, 3.5, STEEL, L, .05);
  }
  K.beacon(-2.88, 3.86, 2.5, POST, LAMP, L); K.beacon(1.23, 3.86, -2.5, POST, LAMP, L);
  return K.done();
}

/** 고층 옥상 구조물: 모서리 기둥과 이중 띠보, 세로 살, 기계실, 안테나 기둥, 외벽 청소 곤돌라 */
export function crown(L) {
  const K = kit(), frame = hex('#596069'), pale = hex('#a3abb3'), roof = hex('#646a6c');
  K.box(-4.7, -.34, -4.7, 4.7, .3, 4.7, frame, 'bt'); K.top(.3).quad(-4.7, -4.7, 4.7, 4.7, roof);
  // 기둥과 띠보
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    K.box(x * 4.27 - .4, .3, z * 4.27 - .4, x * 4.27 + .4, 6.83, z * 4.27 + .4, frame);
    if (L) for (const y of [2.3, 4.2]) K.box(x * 4.27 - .415, y, z * 4.27 - .415, x * 4.27 + .415, y + .05, z * 4.27 + .415, hex('#444a52'), 'bt');
  }
  for (const f of ['f', 'k', 'l', 'r']) {
    const F = K.wall(f, 4.25);
    F.box(-3.87, 4.23, -.22, 3.87, 4.67, .22, frame, 'lr'); F.box(-3.87, 6.2, -.22, 3.87, 6.8, .22, pale, 'lr');
    if (L) { F.box(-3.87, 6.34, .22, 3.87, 6.4, .26, frame, 'klr'); F.box(-3.87, 4.67, -.05, 3.87, 4.72, .28, pale, 'lrb'); }
    // 세로 살
    const n = 11; for (let i = 0; i < n; i++) { const a = -3.5 + 7 * i / (n - 1); if (L) F.box(a - .07, 4.67, -.16, a + .07, 6.2, .2, pale, 'tb'); else { F.quad(a - .08, 4.67, a + .08, 6.2, pale, .2); F.box(a - .07, 4.67, -.16, a + .07, 6.2, .2, pale, 'ftb'); } }
    // 아래 칸 가새
    if (f === 'l' || f === 'r') { K.bar(F.at(-3.9, .4, 0), F.at(3.9, 4.2, 0), .13, STEEL); K.bar(F.at(3.9, .4, 0), F.at(-3.9, 4.2, 0), .13, STEEL); if (L) F.box(-.25, 2.05, -.08, .25, 2.55, .08, STEEL, '-'); }
    // 유리 난간
    else if (L) { for (let i = 0; i <= 5; i++) F.box(-3.8 + 1.52 * i - .03, .3, -.03, -3.8 + 1.52 * i + .03, 1.4, .03, pale, 'b'); F.box(-3.87, 1.38, -.04, 3.87, 1.45, .04, pale, 'lr'); F.box(-3.87, .85, -.02, 3.87, .89, .02, pale, 'lr'); }
  }
  for (const t of [-2.1, 0, 2.1]) K.box(-4.1, 6.4, t - .12, 4.1, 6.66, t + .12, frame, 'lr');
  if (L) for (const t of [-1.05, 1.05]) K.box(t - .06, 6.45, -4.1, t + .06, 6.6, 4.1, frame, 'fk');
  // 기계실
  const C = 2.55;
  K.box(-C, .3, -C, C, 3.55, C, PANEL, 'bt'); K.box(-C - .12, 3.45, -C - .12, C + .12, 3.78, C + .12, pale, 'b');
  for (const f of ['f', 'k', 'l', 'r']) { const F = K.wall(f, C); if (f === 'f') { F.door(-2, .3, -1.05, 2.4, DOOR, pale, L); F.louver(-.5, 1.2, 2.1, 2.9, [0, 7, 12][L], PANEL2, DARK, L); } else F.louver(-2.1, 1.2, 2.1, 2.9, [0, 7, 12][L], PANEL2, DARK, L); if (L > 1) for (const a of [-2.4, 2.4]) F.box(a - .06, .3, 0, a + .06, 3.45, .05, PANEL2, 'kb'); }
  if (L) { K.box(-2.2, 3.78, 1.3, -1.9, 4.1, 2.2, LIGHT); K.box(.5, 3.78, .9, 2.1, 4.25, 2.1, LIGHT); K.wall('f', 2.1).louver(.7, 3.85, 1.9, 4.15, 3, LIGHT, DARK, L); }
  // 안테나 기둥 둘: 위로 가늘어지고 중계기 판과 막대 안테나가 달린다
  const mast = (x, z, y1, arms) => {
    const m = 3.78 + (y1 - 3.78) * .5, n = [4, 6, 10][L];
    K.lathe(x, z, [[.15, 3.78], [.14, m], [.09, m + .05], [.07, y1]], n, pale); if (L) K.box(x - .3, 3.78, z - .3, x + .3, 3.84, z + .3, frame);
    for (const [y, r] of arms) for (let i = 0; i < 3; i++) {
      const t = TAU * i / 3 + .3, d = [Math.cos(t), 0, Math.sin(t)], u = [-d[2], 0, d[0]], o = [x + d[0] * r, y, z + d[2] * r];
      if (L) for (const h of [.2, .75]) K.bar([x, y + h, z], [o[0], y + h, o[2]], .04, frame);
      else K.bar([x, y + .5, z], [o[0], y + .5, o[2]], .05, frame);
      const F = K.frame(o, [-u[0], 0, -u[2]], [0, 1, 0]); F.box(-.13, 0, -.05, .13, 1.0, .06, pale, L ? '-' : 'tb');
      if (L > 1) { F.box(-.09, -.35, -.06, .09, -.08, .03, LIGHT, '-'); K.path([F.at(0, 0, 0), F.at(0, -.08, 0)], .03, DARK); }
    }
    for (let i = 0; i < 3 && L; i++) { const t = TAU * i / 3 + 1.2; K.bar([x, m, z], [x + Math.cos(t) * .95, 3.82, z + Math.sin(t) * .95], .025, STEEL, { n: 3 }); }
    if (L > 1) for (let y = 4.1; y < m; y += .35) K.bar([x - .22, y, z], [x + .22, y, z], .025, frame);
    K.lathe(x, z, [[.17, y1], [.19, y1 + .22], [.15, y1 + .36], [0, y1 + .4]], L ? 8 : 4, LAMP); if (L) K.lathe(x, z, [[.21, y1 - .05], [.21, y1], [0, y1]], 8, POST);
  };
  mast(-1.35, .85, 12.54, [[8.9, .5]]); mast(1.45, -.95, 10.34, [[7.6, .45]]);
  if (L) { K.bar([-1.35, 10.8, .85], [-.75, 10.8, .85], .03, frame); K.bar([-.75, 10.5, .85], [-.75, 11.4, .85], .035, pale); K.bar([-1.35, 10.4, .85], [-1.95, 10.4, .85], .03, frame); K.bar([-1.95, 10.1, .85], [-1.95, 11, .85], .035, pale); }
  // 곤돌라: 앞쪽 레일 위 받침, 기둥, 꺾인 팔
  const y0 = 6.83; for (const z of [2.75, 3.35]) K.box(-4.1, 6.66, z - .06, 4.1, 6.8, z + .06, STEEL, 'lr');
  K.box(1.6, 6.8, 2.6, 2.9, 7.15, 3.5, hex('#8f979d')); K.box(1.75, 7.15, 2.75, 2.35, 7.75, 3.35, LIGHT); K.bar([2.6, 7.1, 3.05], [2.6, 8.3, 3.05], .3, pale); K.bar([3.3, 8.15, 2.75], [.1, 8.65, 4.1], .22, pale, { caps: true });
  K.box(2.95, 7.85, 2.45, 3.6, 8.25, 2.95, DARK, L ? '-' : 'b');
  if (L) { K.bar([2.6, 7.6, 3.05], [1.5, 8.38, 3.5], .1, STEEL); for (const x of [-.1, .3]) K.bar([x, 8.6, 4.05], [x, 6.85, 4.05], .02, DARK, { n: 3 }); K.bar([-.35, 8.6, 3.95], [.5, 8.6, 4.2], .09, STEEL, { caps: true }); }
  if (L > 1) { for (const x of [1.75, 2.75]) for (const z of [2.75, 3.35]) K.bar([x - .06, 6.86, z], [x + .06, 6.86, z], .16, DARK, { n: 8, caps: true }); K.wall('f', 3.35).louver(1.85, 7.25, 2.25, 7.65, 4, LIGHT, DARK, 2); }
  K.beacon(-4.25, y0, -4.25, POST, LAMP, L); K.beacon(4.25, y0, 4.25, POST, LAMP, L);
  return K.done();
}

/** 아파트 박공 지붕: 슁글 지붕, 양 끝 박공벽, 가운데 승강기 탑과 흰 문형 틀, 지붕창 넷 */
export function gable(L) {
  const K = kit(), cream = hex('#d5cfc3'), cream2 = hex('#bdb6a9'), slate = ['#4d555d', '#484f57', '#515961'].map(s => hex(s)), brick = hex('#8a5a4b'), rib = hex('#3c434a');
  const Y0 = .68, YR = 3.62, ZE = 4.82, X = 9.3, slope = (YR - Y0) / ZE, yAt = z => YR - Math.abs(z) * slope;
  K.box(-9.8, -.3, -4.8, 9.8, .46, 4.8, cream2, 'bt'); K.box(-9.98, .44, -4.97, 9.98, .68, 4.97, cream, L ? '-' : 'b');
  if (L) K.box(-9.86, .36, -4.86, 9.86, .44, 4.86, brick, 'bt');
  // 지붕면: 슁글 줄을 띠로 나눠 색을 조금씩 바꾼다. 줄 끝에는 얇은 턱
  const rows = [6, 6, 12][L];
  for (const s of [-1, 1]) for (let i = 0; i < rows; i++) {
    const a = ZE * (1 - i / rows), b = ZE * (1 - (i + 1) / rows), e = L > 1 ? .025 : 0, pa = [yAt(a) + e, s * a], pb = [yAt(b), s * b], c = slate[(L > 1 ? i >> 1 : i) % 3].map(v => v * (L > 1 && i % 2 ? .94 : 1));
    const q = [[-X, ...pa], [X, ...pa], [X, ...pb], [-X, ...pb]]; K.poly(s > 0 ? q : q.reverse(), c);
    if (L > 1 && i) { const r = [[-X, yAt(a), s * a], [X, yAt(a), s * a], [X, yAt(a) + e, s * a], [-X, yAt(a) + e, s * a]]; K.poly(s > 0 ? r : r.reverse(), rib); }
  }
  // 용마루, 처마 홈통, 눈막이
  for (const s of [-1, 1]) { const q = [[-X, yAt(.42) + .07, s * .42], [X, yAt(.42) + .07, s * .42], [X, YR + .12, 0], [-X, YR + .12, 0]]; K.poly(s > 0 ? q : q.reverse(), brick); if (L) { const r = [[-X, yAt(.42), s * .42], [X, yAt(.42), s * .42], [X, yAt(.42) + .07, s * .42], [-X, yAt(.42) + .07, s * .42]]; K.poly(s > 0 ? r : r.reverse(), rib); K.box(-9.75, .68, s * 4.86 - .07, 9.75, .82, s * 4.86 + .07, cream2, 'blr'); for (const x of [-9.0, -3.2, 3.2, 9.0]) K.bar([x, .7, s * 4.93], [x, -.3, s * 4.93], .1, cream2, { n: L > 1 ? 8 : 4 }); } }
  for (const x of [-7.95, -3.3, 3.3, 7.95]) for (const s of [-1, 1]) if (L) K.bar([x, yAt(4.5) + .03, s * 4.5], [x, yAt(.5) + .03, s * .5], .06, rib);
  // 양 끝 박공벽: 흰 테두리, 가운데 환기창
  for (const f of ['l', 'r']) {
    const F = K.wall(f, 9.62), B = K.wall(f, 9.24), t = .5, g = (o) => [[-4.85 + o, .68], [4.85 - o, .68], [4.85 - o, .8], [0, 3.92 - o * .62], [-4.85 + o, .8]];
    F.shape(g(.4), cream2);
    // 테두리(두께 0.36 m): 앞면, 윗면, 안쪽 뒷면
    for (const s of [-1, 1]) {
      const o = [s * 4.85, .68], p = [0, 3.92], u = [0, 3.92 - t], v = [s * (4.85 - t * 1.4), .68], ord = a => s > 0 ? a : a.reverse();
      F.shape(ord([o, p, u, v]), cream, .18); B.shape(ord([p, o, v, u].map(([a, b]) => [-a, b])), cream, 0);
      K.poly(ord([F.at(...o, .18), F.at(...o, -.38), F.at(...p, -.38), F.at(...p, .18)]), cream); K.poly(ord([F.at(...v, .18), F.at(...u, .18), F.at(...u, 0), F.at(...v, 0)]), cream2);
    }
    const Q = K.frame(B.at(0, 0), f === 'l' ? [0, 0, -1] : [0, 0, 1], [0, 1, 0]); Q.shape([[-4.85, .68], [4.85, .68], [0, 3.92]], cream2);
    if (L) { F.rim(-.75, 1.2, .75, 2.5, .1, 0, .08, cream); F.louver(-.62, 1.33, .62, 2.37, [0, 6, 9][L], LIGHT, DARK, Math.min(L, 1), .01); for (const a of [-2.1, 2.1]) F.window(a - .35, 1.0, a + .35, 1.7, 1, cream, GLASS, L); }
    else { F.louver(-.65, 1.3, .65, 2.4, 0, LIGHT, DARK, 0); for (const a of [-2.1, 2.1]) F.quad(a - .35, 1.0, a + .35, 1.7, GLASS, .01); }
  }
  // 가운데 탑: 벽, 창, 처마. 양옆 문형 틀
  K.box(-2.3, 1.2, -2.35, 2.3, 4.2, 2.35, cream2, 'bt'); K.box(-2.5, 4.19, -2.52, 2.5, 4.41, 2.52, cream, L ? '-' : 'b');
  for (const f of ['f', 'k']) { const F = K.wall(f, 2.35); for (const a of [-1.35, 0, 1.35]) F.window(a - .5, 2.75, a + .5, 3.75, L > 1 ? 2 : 1, cream, GLASS, L); if (L) F.box(-2.3, 2.5, 0, 2.3, 2.6, .07, cream, 'klr'); }
  if (L) { K.box(-1.2, 4.41, -1.2, 1.2, 4.55, 1.2, cream2); for (const x of [-1, 1]) K.wall(x > 0 ? 'r' : 'l', 2.3).louver(-.7, 3.2, .7, 3.95, [0, 4, 6][L], LIGHT, DARK, 1); }
  for (const x of [-2.6, 2.6]) {
    for (const s of [-1, 1]) { K.box(x - .22, .6, s * 4.22 - .24, x + .22, 4.12, s * 4.22 + .24, cream); if (L) K.box(x - .3, .68, s * 4.22 - .32, x + .3, .95, s * 4.22 + .32, cream2); }
    K.box(x - .22, 3.76, -3.98, x + .22, 4.12, 3.98, cream, 'fk');
  }
  for (const s of [-1, 1]) { K.box(-2.38, 3.84, s * 4.22 - .2, 2.38, 4.23, s * 4.22 + .2, cream, 'lr'); if (L) for (const x of [-1.2, 0, 1.2]) K.box(x - .07, 3.9, Math.min(s * 2.5, s * 4.05), x + .07, 4.1, Math.max(s * 2.5, s * 4.05), cream, 'fk'); }
  // 지붕창 넷: 벽, 창, 작은 맞배 지붕
  for (const x of [-5.6, 5.6]) for (const f of ['f', 'k']) {
    const F = K.wall(f, 0, 0, x), zf = 3.62, h = 2.45, p = 2.95;
    F.shape([[-1.05, 1.3], [1.05, 1.3], [1.05, h], [0, p], [-1.05, h]], cream, zf);
    for (const s of [-1, 1]) { const a = [F.at(s * 1.05, 1.3, zf), F.at(s * 1.05, 1.3, 1.6), F.at(s * 1.05, h, 1.6), F.at(s * 1.05, h, zf)]; K.poly(s > 0 ? a : a.reverse(), cream2); const r = [F.at(s * 1.28, h - .1, 3.8), F.at(s * 1.28, h - .1, 1.75), F.at(0, p + .06, 1.05), F.at(0, p + .06, 3.8)]; K.poly(s > 0 ? r : r.slice().reverse(), brick); if (L) { const e = [F.at(s * 1.28, h - .2, 3.8), F.at(s * 1.28, h - .1, 3.8), F.at(0, p + .06, 3.8), F.at(0, p - .05, 3.8)]; K.poly(s > 0 ? e : e.reverse(), cream); const u = [F.at(s * 1.28, h - .2, 3.8), F.at(0, p - .05, 3.8), F.at(0, p - .05, zf), F.at(s * 1.28, h - .2, zf)]; K.poly(s > 0 ? u : u.reverse(), cream2); } }
    F.window(-.72, 1.62, .72, 2.35, 2, cream, GLASS, L, zf); if (L) F.box(-.85, 1.46, zf, .85, 1.56, zf + .12, cream, 'k');
  }
  if (L > 1) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) for (const m of [-1, 1]) { const x = m * (3.6 + i * .66), z = s * 4.35; K.box(x - .05, yAt(z), z - .05, x + .05, yAt(z) + .14, z + .05, rib); }
  for (const x of [-8.85, 8.85]) K.beacon(x, 3.74, 0, POST, LAMP, L);
  return K.done();
}

/**
 * 옥상 광고판: 판 9.5 × 4.1 m, 뒤 도금 철골(기둥과 기운 뒷다리를 살로 엮은 틀 넷, 가로보, X 가새), 골진 도금 강판 뒷면, 격자 발판, 조명 팔.
 * 화면은 한 장(SHEET 색)이다. 인쇄 그림, 이음, 때, 밤 조명은 public/app-ext/rooftops.js BOARD 셰이더가 광고판마다 다르게 그리고
 * 글자는 public/props-ext/sign-extras.js가 얹는다. 도안과 치수는 일반형 추정이다.
 */
export const SHEET = [.012, .06, .13];
export function billboard(L) {
  const K = kit(), truss = hex('#8d959a'), dark = hex('#3a4045'), rim = hex('#b9bfc2'), zinc = [hex('#9aa1a5'), hex('#8f969a'), hex('#a1a8ab')], plate = hex('#6d6a63');
  const xs = [-3.95, -1.35, 1.35, 3.95], back = y => -1.5 + (y - .1) * .3; // 기운 뒷다리의 z
  for (const x of xs) {
    for (const [z, y] of [[.02, .16], [-1.52, .13]]) K.box(x - .23, -.35, z - .22, x + .23, y, z + .22, CONC2, 'b');
    // H형강 기둥: 플랜지 둘과 웨브
    if (L > 1) { K.box(x - .09, .1, .08, x + .09, 5.45, .11, truss, 'b'); K.box(x - .09, .1, -.09, x + .09, 5.45, -.06, truss, 'b'); K.box(x - .015, .1, -.06, x + .015, 5.45, .08, truss, 'bfk'); }
    else K.box(x - .09, .1, -.09, x + .09, 5.45, .11, truss, L ? 'b' : 'bt');
    K.bar([x, .1, -1.5], [x, 4.95, back(4.95)], .12, truss);
    // 옆면 살: 수평재와 갈지자 사재
    const ys = [.2, 1.27, 2.2, 3.1, 4.0, 4.75], w = L > 1 ? .06 : .07;
    if (L) for (let i = 1; i < 5; i++) K.bar([x, ys[i], back(ys[i])], [x, ys[i], -.08], w, truss);
    else { K.bar([x, 1.27, -1.1], [x, 1.27, -.04], .09, truss); K.bar([x, 3.1, -.56], [x, 3.1, -.04], .09, truss); }
    if (L) for (let i = 0; i < (L > 1 ? 5 : 4); i++) { const [a, b] = i % 2 ? [ys[i + 1], ys[i]] : [ys[i], ys[i + 1]]; K.bar([x, a, back(a)], [x, b, -.09], w * .85, truss); }
    if (L) { K.box(x - .17, .16, -.16, x + .17, .2, .18, plate); K.box(x - .15, .13, -1.65, x + .15, .17, -1.36, plate); }
    if (L > 1) {
      for (const [z, y] of [[.02, .2], [-1.52, .17]]) for (const a of [-1, 1]) for (const b of [-1, 1]) K.box(x + a * .13 - .02, y, z + b * .11 - .02, x + a * .13 + .02, y + .05, z + b * .11 + .02, dark);
      for (const y of [1.27, 3.1]) K.box(x + .055, y - .16, back(y) - .05, x + .07, y + .16, back(y) + .2, truss, '-'); // 거싯판
    }
  }
  // 가로보(ㄷ형강)와 뒷다리를 잇는 띠장, X 가새
  for (const y of [1.28, 3.1, 4.88]) K.box(-4.05, y - .08, -.2, 4.05, y + .08, -.09, dark, L ? 'b' : 'bflr');
  if (L) for (const y of [1.27, 3.1]) K.bar([-3.95, y, back(y) - .05], [3.95, y, back(y) - .05], .08, truss);
  for (let i = 0; i < 3; i++) for (const [a, b] of [[1.32, 3.06], [3.14, 4.84]]) { K.bar([xs[i], a, -.14], [xs[i + 1], b, -.14], .08, truss); if (L) K.bar([xs[i + 1], a, -.14], [xs[i], b, -.14], .08, truss); }
  if (L > 1) for (const i of [0, 2]) { K.bar([xs[i], .2, back(.2)], [xs[i + 1], 1.25, back(1.25)], .055, truss); K.bar([xs[i + 1], .2, back(.2)], [xs[i], 1.25, back(1.25)], .055, truss); }
  // 점검 발판: 틀, 격자 바닥(디테일은 살 사이가 비어 보인다), 발끝막이, 난간
  const top = 2.35;
  if (L > 1) {
    for (const z of [-.95, -.25]) K.box(-4.4, 1.34, z - .02, 4.4, 1.42, z + .02, truss, '-');
    for (let i = 0; i < 44; i++) { const x = -4.38 + i * .2; K.box(x, 1.375, -.93, x + .1, 1.4, -.27, zinc[1], 'fkblr'); K.poly([[x, 1.375, -.27], [x, 1.375, -.93], [x + .1, 1.375, -.93], [x + .1, 1.375, -.27]].reverse(), dark); }
    K.box(-4.4, 1.42, -.965, 4.4, 1.53, -.95, truss, 'b');
  } else K.box(-4.4, 1.36, -.95, 4.4, 1.41, -.25, truss, '-');
  K.bar([-4.4, top, -.93], [4.4, top, -.93], .055, truss); if (L) K.bar([-4.4, 1.92, -.93], [4.4, 1.92, -.93], .04, truss);
  const posts = L > 1 ? 7 : 5; for (let i = 0; i <= posts; i++) K.bar([-4.38 + 8.76 * i / posts, 1.41, -.93], [-4.38 + 8.76 * i / posts, top, -.93], .05, truss);
  if (L) K.ladder(K.frame([3.4, 0, -.8], [-1, 0, 0], [0, 1, 0]), 0, .05, 2.3, truss, L, .1);
  if (L > 1) K.ladder(K.frame([-2.6, 0, -.22], [-1, 0, 0], [0, 1, 0]), 0, 1.42, 5.6, truss, 1, .08, .4);
  // 판 뒷면: 골진 도금 강판 여섯 장. 옆면은 어둡게
  K.box(-4.75, 1.63, .04, 4.75, 5.69, .46, dark, 'fk');
  const B = K.wall('k', -.04), n = 6, step = 9.5 / n;
  for (let i = 0; i < n; i++) {
    const x0 = -4.75 + step * i, x1 = x0 + step, c = zinc[i * 2 % 3], g = [0, 2, 4][L];
    B.quad(x0, 1.63, x1, 5.69, c, 0);
    for (let k = 0; k < g; k++) { const x = x0 + step * (k + .5) / g; L > 1 ? B.box(x - .05, 1.63, 0, x + .05, 5.69, .035, c, 'kbt') : B.quad(x - .06, 1.63, x + .06, 5.69, c.map(v => v * .8), .01); }
    if (L && i) B.box(x0 - .012, 1.63, 0, x0 + .012, 5.69, .012, dark, 'kbtlr');
  }
  const F = K.wall('f', .46);
  F.box(-4.78, 5.55, 0, 4.78, 5.75, .14, rim); F.box(-4.78, 1.59, 0, 4.78, 1.79, .14, rim, L ? 'k' : 'kb'); for (const s of [-1, 1]) F.box(s > 0 ? 4.58 : -4.78, 1.79, 0, s > 0 ? 4.78 : -4.58, 5.55, .14, rim, 'ktb');
  F.quad(-4.58, 1.79, 4.58, 5.55, SHEET, .03);
  // 아래에서 비추는 조명 다섯: 팔은 아래 보에서 나와 사재로 받친다
  for (const x of [-3.8, -1.9, 0, 1.9, 3.8]) {
    K.bar([x, 1.62, .4], [x, 1.32, 1.0], .045, dark); if (L > 1) K.bar([x, 1.36, .06], [x, 1.33, .98], .035, dark);
    const H = K.frame([x, 1.34, 1.02], [-1, 0, 0], [0, .53, .848]); // n = 위 뒤쪽(판 쪽)
    H.box(-.2, -.09, -.1, .2, .09, 0, dark, L ? 'f' : 'fk'); H.quad(-.18, -.07, .18, .07, WARM, .001); if (L) H.rim(-.2, -.09, .2, .09, .02, 0, .02, dark);
  }
  if (L > 1) {
    K.bar([-4.3, 1.3, .98], [4.3, 1.3, .98], .035, dark); // 조명 전선관
    K.path([[-4.3, .2, -.2], [-4.3, 1.7, -.2], [-4.3, 1.7, .04]], .05, dark, { n: 6 }); K.box(-3.75, .5, -.35, -3.3, 1.15, -.12, rim, '-'); K.wall('k', .35).louver(3.35, .6, 3.7, .8, 4, truss, dark, 1);
    for (const s of [-1, 1]) for (const y of [1.69, 5.65]) for (let i = 0; i < 5; i++) F.box(s * (.9 + i * .85) - .02, y - .02, .14, s * (.9 + i * .85) + .02, y + .02, .15, dark);
  }
  return K.done();
}

/** 교회 십자가: 격자 철탑 3 m와 십자가. 앞뒤 면 가장자리를 붉은 관이 두른다 */
export function cross(L) {
  const K = kit(), S = hex('#cfd1d3'), edge = hex('#a4a8ab'), D = hex('#6c7074');
  const V = .24, Q = .15, HY = 7.2, HW = 1.4, Y0 = 3.1, Y1 = 9.2, A = HY - V, B = HY + V;
  // 받침 철탑: 기둥은 옥상 속 0.3 m까지, 위로 갈수록 좁아진다
  const r = y => .6 - .1 * Math.max(0, y) / 3, P = (i, y) => { const [a, b] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i % 4]; return [a * r(y), y, b * r(y)]; };
  const bars = [.05, 1, 2, 2.92];
  for (let i = 0; i < 4; i++) {
    K.bar(P(i, -.3), P(i, 3), .1, D);
    for (const y of L ? bars : bars.slice(1, 3)) K.bar(P(i, y), P(i + 1, y), .06, D);
    for (let k = 0; k < 3; k++) { K.bar(P(i + k % 2, bars[k]), P(i + 1 - k % 2, bars[k + 1]), .045, D); if (L > 1) K.bar(P(i + 1 - k % 2, bars[k]), P(i + k % 2, bars[k + 1]), .035, D); }
    if (L) { const [x, , z] = P(i, 0); K.box(x - .1, -.02, z - .1, x + .1, .05, z + .1, D); }
  }
  K.box(-.62, 3, -.62, .62, 3.1, .62, D, L ? '-' : 'b');
  if (L) for (let i = 0; i < 4; i++) { const t = TAU * (i + .5) / 4; K.bar([Math.cos(t) * .55, 3.1, Math.sin(t) * .55], [Math.cos(t) * .2, 3.7, Math.sin(t) * .13], .05, D); }
  // 십자가 몸: 앞뒤 면을 한 장의 십자로, 옆면은 둘레를 따라
  const out = [[-V, Y0], [V, Y0], [V, A], [HW, A], [HW, B], [V, B], [V, Y1], [-V, Y1], [-V, B], [-HW, B], [-HW, A], [-V, A]];
  for (const f of ['f', 'k']) { const F = K.wall(f, Q); F.quad(-V, Y0, V, Y1, S); F.quad(-HW, A, -V, B, S); F.quad(V, A, HW, B, S); }
  const F = K.wall('f', Q); out.forEach((p, i) => { const q = out[(i + 1) % 12]; if (i) K.poly([F.at(...p, 0), F.at(...p, -2 * Q), F.at(...q, -2 * Q), F.at(...q, 0)], edge); });
  // 붉은 관: 십자 둘레를 6 cm 안쪽에서 따라간다
  const e = .075, w = L ? .05 : .06, ins = out.map(([x, y], i) => { const sx = Math.sign(x), top = y >= Y1 - .01, bot = y <= Y0 + .01; return [x - sx * e, bot ? y + .2 : top ? y - e : y + (y > HY ? -e : e)]; });
  for (const f of ['f', 'k']) { const G = K.wall(f, Q); for (let i = 1; i < 12; i++) {
    const [x0, y0] = ins[i], [x1, y1] = ins[(i + 1) % 12], h = w / 2, ex = Math.abs(x1 - x0) > Math.abs(y1 - y0);
    const [a0, a1, b0, b1] = ex ? [Math.min(x0, x1) - h, Math.max(x0, x1) + h, y0 - h, y0 + h] : [x0 - h, x0 + h, Math.min(y0, y1) + h, Math.max(y0, y1) - h];
    if (L) G.box(a0, b0, .015, a1, b1, .055, LAMP, ex ? '-' : 'ktb'); else G.quad(a0, b0, a1, b1, LAMP, .02);
    if (L > 1) { const n = Math.max(1, Math.round((ex ? a1 - a0 : b1 - b0) / 1.2)); for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = a0 + (a1 - a0) * (ex ? t : .5), y = b0 + (b1 - b0) * (ex ? .5 : t); G.box(x - .02, y - (ex ? .045 : .02), 0, x + .02, y + (ex ? .045 : .02), .03, POST); } }
  } }
  K.box(-.3, 1.05, .5, .15, 1.6, .75, edge); // 전원함
  if (L) {
    // 판 이음새, 전선, 사다리
    for (const y of [4.6, 5.9, 8.2]) for (const f of ['f', 'k']) K.wall(f, Q).quad(-V, y, V, y + .015, edge, .003);
    K.path([[.0, 1.6, .62], [.0, 3.0, .45]], .035, D);
    K.ladder(K.frame([.0, 0, -.58], [-1, 0, 0], [0, 1, 0]), 0, 0, 3, D, L, .04, .36);
  }
  if (L > 1) { K.wall('f', .75, 0, -.075).rim(-.18, 1.1, .18, 1.55, .02, 0, .01, D); K.lathe(0, 0, [[.02, Y1], [.012, Y1]], 6, D); for (let i = 0; i < 4; i++) for (const y of [1, 2]) { const p = P(i, y); K.box(p[0] - .075, y - .075, p[2] - .075, p[0] + .075, y + .075, p[2] + .075, D, 'bt'); } }
  return K.done();
}

export const MODELS = { 'roof-helipad': helipad, 'roof-hvac-tower': cooling, 'roof-crown-frame': crown, 'apt-gable-crown': gable, 'seoul-rooftop-sign': billboard, 'church-cross': cross };
