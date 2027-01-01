// 대형 화물차, 견인차, 크레인, 소방차, 굴착기. 일반형 모양이며 상표와 회사 표시는 없다. 치수는 국내 대형차의 흔한 값(추정).
// 정점색은 교통 셰이더(traffic-meta.json veh)가 부품을 가리는 데도 쓴다: 무채색 C.paint는 인스턴스 색이 칠하고, raw()는 제 색 그대로 남는다.
import {
  PI, C, raw, tone, mix, shade, solid, box, bar, tube, lathe, cyl, prism, loft, roundPoly, rect, circle, inset, surface, patch, decal, bead, line, glassTone, pane as paneCol, both, lerp, uniq, wheel,
} from './kit.js';
const { round, sin, cos, sqrt, abs, min, max, hypot, atan2 } = Math;
// 밝은 금속. 파란 기가 도는 은회색은 exterior.js가 도금으로 그린다(인스턴스 색도 지운다). GLOSS: 앞쪽(z 1.4 m 앞)에서 유광 검정이 되는 색
const METAL = 0xbac1c7, STEEL = 0x7b8087, GLOSS = C.void, WORN = 0xe0e0e0, DUST = 0xb5a68e, ALU = raw(152); // WORN: 인스턴스 색을 받지만 광택막이 없는 닳은 칠
// 위아래로만 고르게 밝아지는 유리(면을 적게 쓴다)
const skyTone = (y0, y1) => (x, y) => paneCol(round(26 + 50 * max(0, min(1, (y - y0) / (y1 - y0)))));
const sm = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); };
const arcU = (e, n = 5) => Array.from({ length: n + 1 }, (_, i) => e + (1 - e) * sin(i / n * PI / 2));
const sym = a => uniq([...a.map(v => -v), ...a]);

// 앞면과 모서리, 옆면을 한 곡면에서 뽑는 운전실 껍데기. 모든 유리, 문틈, 그릴은 이 곡면을 따라 붙는다.
export function cabSkin({ W, F, zr, yb, yt, belt, rr = .10, c = .20, cr = .16, rake = .10, tumble = .05, bow = .05, low = 0 }) {
  const roll = y => { const k = max(0, min(1, (y - (yt - rr)) / rr)); return 1 - sqrt(1 - k * k); };
  const w = y => W - tumble * sm((y - belt) / (yt - belt)) - rr * .85 * roll(y);
  const zf = y => F - max(0, y - belt) * rake - max(0, belt - y) * low - rr * 1.2 * roll(y);
  const zb = y => zr + rr * .6 * roll(y);
  const plan = (x, y) => { const W0 = w(y), X = min(abs(x), W0), t = max(0, (X - (W0 - c)) / c); return zf(y) - bow * (X / W0) ** 2 - cr * (1 - sqrt(max(0, 1 - t * t))); };
  const end = y => zf(y) - bow - cr;
  const front = surface((x, y) => [x, y, plan(x, y)], (x, y) => [max(0, abs(x) - w(y) + c) / c * Math.sign(x), .05, 1]);
  const frontU = surface((u, y) => [u * w(y), y, plan(u * w(y), y)], [0, .05, 1]);
  const side = S => surface((z, y) => [S * w(y), y, z], [S, .05, 0]);
  return { w, zf, zb, plan, end, front, frontU, side, roll, W, F, zr, yb, yt, belt, rr, c, cr };
}
const rollRows = (yt, rr) => [0, .35, .62, .82, .94, 1].map(k => yt - rr + rr * k);

// 운전실 몸통을 만든다. door: 운전석(+x) 문 구멍 [뒤 z, 앞 z, 아래 y, 위 y], 문짝은 d에 그린다. windscreen: 앞유리 구멍을 비우고 그 면을 ws에 담는다.
export function cabShell(s, K, paint, { door, both: two = false, ws, rows = [] } = {}) {
  const { yb, yt, rr, belt } = K, uE = 1 - K.c / K.W, ys = uniq([yb, belt, (yb + belt) / 2, ...lerp(belt, yt - rr, 3), ...rows, ...(door ? [door[2], door[3]] : []), ...(ws ? [ws[1], ws[2]] : []), ...rollRows(yt, rr)]);
  const us = sym([0, .3, .58, ...arcU(uE), ...(ws ? [ws[0]] : [])]);
  s.next(48);
  patch(s, paint, K.frontU, us, ys, 0, ws ? (u, y) => (abs(u) < ws[0] && y > ws[1] && y < ws[2] ? ws[3] : s) : null);
  const z1 = door ? door[1] : K.end(belt) - .3, z0 = door ? door[0] : K.zr + .3;
  for (const S of [-1, 1]) {
    // 옆면: 문 앞뒤 선은 곧은 z, 그 바깥은 앞 모서리와 뒤 모서리까지 늘인다
    const f = (t, y) => { const a = K.zb(y), e = K.end(y); return t < 1 ? a + (z0 - a) * t : t < 2 ? z0 + (z1 - z0) * (t - 1) : z1 + (e - z1) * (t - 2); };
    const on = surface((t, y) => [S * K.w(y), y, f(t, y)], [S, .02, 0]);
    patch(s, paint, on, [0, .5, 1, 1.25, 1.5, 1.75, 2, 2.5, 3], ys, 0, door && (two || S > 0) ? (t, y) => (t > 1 && t < 2 && y > door[2] && y < door[3] ? null : s) : null);
  }
  // 뒷벽과 지붕
  for (let i = 1; i < ys.length; i++) { const a = ys[i - 1], b = ys[i]; s.quad(paint, [K.w(a), a, K.zb(a)], [-K.w(a), a, K.zb(a)], [-K.w(b), b, K.zb(b)], [K.w(b), b, K.zb(b)]); }
  const crown = u => .035 * (1 - u * u);
  for (let i = 1; i < us.length; i++) { const q = [us[i - 1], us[i]].map(u => [u * K.w(yt), K.plan(u * K.w(yt), yt), crown(u)]);
    const zz = [K.zb(yt), 0, 1]; const pts = q.map(([x, zf, h]) => [[x, yt, zz[0]], [x, yt + h, zz[0] + .12], [x, yt + h, (zf + zz[0]) / 2], [x, yt + h, zf - .14], [x, yt, zf]]);
    for (let k = 1; k < 5; k++) s.quad(paint, pts[0][k - 1], pts[0][k], pts[1][k], pts[1][k - 1]); }
  s.quad(C.frame, [-K.w(yb), yb, K.zr], [K.w(yb), yb, K.zr], [K.w(yb), yb, K.end(yb)], [-K.w(yb), yb, K.end(yb)]);
}
// 문짝: 바깥판, 안쪽 카드, 테두리 두께. 좌표는 모델 좌표
export function doorLeaf(d, K, [z0, z1, y0, y1], paint, S = 1, inner = C.dark) {
  const on = K.side(S), ys = uniq([...lerp(y0, y1, 5), K.belt]); d.next(48); patch(d, paint, on, lerp(z0, z1, 3), ys);
  const P = (z, y, i) => [S * (K.w(y) - i), y, z], q = (c, ...v) => S > 0 ? d.quad(c, ...v) : d.quad(c, ...v.reverse()), t = .05; d.next(20);
  for (let i = 1; i < ys.length; i++) { const a = ys[i - 1], b = ys[i]; q(inner, P(z1, a, t), P(z0, a, t), P(z0, b, t), P(z1, b, t)); q(C.black, P(z0, a, t), P(z0, a, 0), P(z0, b, 0), P(z0, b, t)); q(C.black, P(z1, a, 0), P(z1, a, t), P(z1, b, t), P(z1, b, 0)); }
  q(C.black, P(z0, y0, t), P(z1, y0, t), P(z1, y0, 0), P(z0, y0, 0)); q(C.black, P(z0, y1, 0), P(z1, y1, 0), P(z1, y1, t), P(z0, y1, t));
}
export function glazing(s, on, poly, { off = .004, rim = .035, tone: tn, cell = .3, h = .01, trim = C.black } = {}) {
  const ys = poly.map(p => p[1]); decal(s, tn || glassTone(min(...ys), max(...ys)), on, inset(poly, rim * .5), off, cell); bead(s, trim, on, poly, rim, off + h);
}
// 문 안쪽으로 보이는 실내: 짙은 내벽, 바닥, 대시보드, 운전대, 좌석 둘
export function cabin(s, K, y0, { seatY = y0 + .42, sx = .62, top = K.yt - .12, col = raw(44), dash = K.belt - .12, wheel: steer = true, front = true } = {}) {
  const x = K.w(K.belt) - .07, z0 = K.zr + .06, z1 = K.end(K.belt) + K.cr * .28, zt = min(z1 - .1, K.end(top)); s.next(10);
  s.quad(raw(58), [-x, y0, z1], [x, y0, z1], [x, y0, z0], [-x, y0, z0]); s.quad(col, [-x, y0, z0], [x, y0, z0], [x * .95, top, z0], [-x * .95, top, z0]);
  s.quad(raw(70), [-x * .95, top, z0], [x * .95, top, z0], [x * .95, top, zt], [-x * .95, top, zt]); s.quad(col, [-x, y0, z1], [-x, y0, z0], [-x * .95, top, z0], [-x * .95, top, zt]);
  if (front) s.quad(col, [x, y0, z1], [-x, y0, z1], [-x, dash, z1], [x, dash, z1]);
  box(s, raw(40), 0, dash - .1, z1 - .1, x * 1.9, .24, .36, .04); box(s, raw(30), sx, dash + .06, z1 - .16, .42, .12, .22, .04);
  for (const S of [-1, 1]) { box(s, raw(62), S * sx, seatY, z1 - .92, .5, .15, .5, .05); s.at([S * sx, seatY + .36, z1 - 1.2], [-.16, 0, 0], q => { box(q, raw(62), 0, 0, 0, .48, .64, .13, .05); box(q, raw(52), 0, .42, 0, .27, .2, .1, .04); }); box(s, raw(34), S * sx, (seatY + y0) / 2 - .03, z1 - .92, .34, seatY - y0 - .08, .36, .02); }
  if (steer) s.at([sx, dash + .1, z1 - .42], [-.95, 0, 0], q => { const pts = circle(0, 0, .2, 16).map(([a, b]) => [a, b, 0]); pts.push(pts[0]); tube(q, C.black, pts, .015, 6, 0, false); cyl(q, raw(36), [0, 0, -.04], [0, 0, .02], .05, 10); for (const a of [.5, 2.64, 4.71]) bar(q, raw(36), [0, 0, -.01], [.19 * cos(a), .19 * sin(a), 0], .03, .014); cyl(q, raw(30), [0, 0, -.3], [0, 0, -.03], .03, 8); });
}
// 앞 범퍼: 앞면과 두 모서리, 바퀴 앞까지의 옆면이 한 장이다
function bumper(s, { W, F, za, R, y0 = .36, y1 = 1.12, col, c = .22, cr = .19, bow = .05, gap = .1, plain = false }) {
  const zs = za + R + gap, L = F - bow - cr - zs;
  const prof = y => { const h = .05, t = y < y0 + h ? (y0 + h - y) / h : y > y1 - h ? (y - y1 + h) / h : 0; return .045 * (1 - sqrt(max(0, 1 - t * t))); };
  const f = (u, y) => { const q = prof(y), a = abs(u), S = Math.sign(u) || 1, w = W - q; if (a > 1) return [S * w, y, F - bow - cr - q - (a - 1) * L]; const x = a * w, t = max(0, (x - (w - c)) / c); return [S * x, y, F - q - bow * a * a - cr * (1 - sqrt(max(0, 1 - t * t)))]; };
  const out = (u, y) => [abs(u) > 1 ? Math.sign(u) : max(0, abs(u) - .85) * 6 * Math.sign(u), 0, abs(u) > 1 ? 0 : 1], on = surface(f, out), us = sym([0, .4, ...arcU(1 - c / W), 1.5, 2]), ys = plain ? [y0, y0 + .03, y1] : [y0, y0 + .02, y0 + .05, (y0 + y1) / 2, y1 - .05, y1 - .02, y1];
  s.next(50); patch(s, col, on, us, ys);
  s.next(10); for (const y of [y0, y1]) for (let i = 1; i < us.length; i++) { const a = f(us[i - 1], y), b = f(us[i], y), m = v => [v[0] * .7, y, min(v[2], F - .4)]; s.quad(y === y0 ? C.black : col, a, b, m(b), m(a)); }
  const F2 = surface((x, y) => { const q = prof(y), w = W - q, X = min(abs(x), w), t = max(0, (X - (w - c)) / c); return [x, y, F - q - bow * (X / w) ** 2 - cr * (1 - sqrt(max(0, 1 - t * t)))]; }, (x, y) => [max(0, abs(x) - W + c) / c * Math.sign(x), 0, 1]);
  return { front: F2, wrap: on, side: S => surface((z, y) => [S * (W - prof(y)), y, z], [S, 0, 0]), zs, ze: F - bow - cr };
}
// 등: 검은 테 안에 렌즈. mirrored로 좌우 한 쌍
function lampPod(s, on, poly, lens, off = .004) {
  both(S => { const m = p => p.map(([a, b]) => [S * a, b]), P = m(poly); decal(s, C.black, on, P, off, .05); bead(s, raw(60), on, P, .012, off + .012);
    for (const [p, col] of lens) { decal(s, col, on, m(p), off + .006, .05); bead(s, raw(120), on, m(p), .006, off + .011); } });
}
export function plate(s, x, y, z, S = 1, w = .52, h = .11, yellow = true) {
  box(s, C.black, x, y, z, w + .03, h + .03, .02, .004); box(s, yellow ? 0xe2b23e : raw(222), x, y, z + S * .008, w, h, .014, .003);
  for (let i = 0; i < 7; i++) box(s, raw(40), x + (i - 3) * w * .125, y, z + S * .016, i === 2 ? w * .09 : w * .055, h * .5, .004, 0);
}
export function mirrorArm(s, S, x, y, z, { h = .62, w = .24, out = .2, col = C.black } = {}) {
  tube(s, col, [[S * (x - .02), y + h * .42, z], [S * (x + out), y + h * .46, z + .1], [S * (x + out), y - h * .46, z + .1], [S * (x - .01), y - h * .40, z]], .016, 6, .08);
  s.at([S * (x + out + .02), y, z + .1], [0, S * .18, 0], q => { box(q, col, 0, h * .13, .02, w, h * .62, .12, .035); q.must.add(q.id); box(q, raw(150), 0, h * .13, -.042, w - .05, h * .62 - .05, .008, .002); box(q, col, 0, -h * .34, .02, w, h * .26, .12, .035); q.must.add(q.id); box(q, raw(150), 0, -h * .34, -.042, w - .05, h * .26 - .04, .008, .002); });
}
export function handle(s, S, x, y, z, L = .2) { box(s, C.black, S * (x + .002), y, z, .012, .075, L + .04, .004); bar(s, raw(66), [S * (x + .03), y, z - L / 2], [S * (x + .03), y, z + L / 2], .02, .03); both(e => box(s, raw(66), S * (x + .012), y, z + e * L * .45, .035, .03, .03, .004)); }
function wiper(s, on, x0, y0, x1, y1) { const C = { black: GLOSS }; const a = on(x0, y0, .03), m = on(x0 + (x1 - x0) * .55, y0 + (y1 - y0) * .55, .045), e = on(x1, y1, .02), b = on(x0 + (x1 - x0) * .15, y0 + (y1 - y0) * .15, .02); cyl(s, C.black, on(x0, y0, 0), a, .02, 8); bar(s, C.black, a, m, .02, .014); bar(s, C.black, b, e, .012, .028); }
// 바퀴를 덮는 둥근 흙받이
export function fender(s, S, x0, x1, y, z, r, a0 = 5, a1 = 175, col = C.rubber, t = .018) {
  const n = 12, A = lerp(a0, a1, n).map(a => a * PI / 180), P = (a, x, q) => [S * x, y + (r + q) * sin(a), z + (r + q) * cos(a)]; s.next(40);
  const Q = (c, ...v) => S > 0 ? s.quad(c, ...v) : s.quad(c, ...v.reverse());
  for (let i = 0; i < n; i++) { const a = A[i], b = A[i + 1]; Q(col, P(a, x0, t), P(b, x0, t), P(b, x1, t), P(a, x1, t)); Q(col, P(a, x1, 0), P(b, x1, 0), P(b, x0, 0), P(a, x0, 0)); Q(col, P(a, x1, t), P(b, x1, t), P(b, x1, -.03), P(a, x1, -.03)); Q(col, P(a, x0, 0), P(b, x0, 0), P(b, x0, t), P(a, x0, t)); }
}
export function chassis(s, z0, z1, y = .92, w = .43) {
  both(S => { box(s, C.frame, S * w, y, (z0 + z1) / 2, .02, .26, z1 - z0, .004); for (const e of [-1, 1]) box(s, C.frame, S * (w - .035), y + e * .122, (z0 + z1) / 2, .085, .016, z1 - z0, .004); });
  for (let z = z0 + .12; z < z1; z += .95) box(s, C.frame, 0, y, z, w * 2 - .02, .16, .09, .01);
  cyl(s, raw(70), [0, y - .12, z0 + .3], [0, y - .06, z1 - .4], .055, 10);
}
export function rearAxle(s, z, R = .52, { x = .93, thick = .54, y = .92, rim } = {}) {
  cyl(s, C.dark, [-.7, R, z], [.7, R, z], .085, 12); lathe(s, C.dark, [0, R, z - .2], [0, 0, 1], [[0, 0], [0, .08], [.05, .17], [.16, .215], [.26, .19], [.4, .09], [.46, 0]], 14);
  both(S => { for (let k = 0; k < 4; k++) box(s, raw(44), S * .52, R + .15 + k * .024, z, .075, .02, 1.05 - (3 - k) * .2, .003); box(s, C.dark, S * .52, R + .1, z, .11, .1, .16, .01); bar(s, raw(60), [S * .60, R + .1, z + .1], [S * .56, y + .05, z + .22], .05); wheel(s, S * x, R, z, thick, S, 'rear', { rim }); });
}
export function frontAxle(s, z, R = .52, { x = 1.0, thick = .31, rim } = {}) {
  cyl(s, C.dark, [-.8, R - .06, z], [.8, R - .06, z], .06, 10); both(S => { box(s, raw(44), S * .45, R + .12, z, .08, .06, 1.1, .01); wheel(s, S * x, R, z, thick, S, 'front', { rim }); });
}
export function fuelTank(s, S, x, y, z, L, r = .3, col = raw(186)) {
  const q = roundPoly([[-r, -r], [r, -r], [r, r], [-r, r]], r * .45, 5).map(([a, b]) => [S * x + a, y + b]); prism(s, col, q, 'z', z - L / 2, z + L / 2, .02, [], 45);
  for (const e of [-.32, .32]) prism(s, C.black, inset(q, -.008), 'z', z + e * L - .03, z + e * L + .03, .004, [], 45); cyl(s, C.black, [S * (x + r * .3), y + r, z + L * .1], [S * (x + r * .3), y + r + .05, z + L * .1], .05, 12); box(s, C.frame, S * (x - r), y + r * .5, z, .12, .08, L * .8, .01);
}
export function toolBox(s, S, x, y, z, w, h, L, col = raw(58)) { box(s, col, S * x, y, z, w, h, L, .02); box(s, tone(col, 1.18), S * (x + w / 2), y, z, .012, h - .08, L - .08, .005); box(s, raw(150), S * (x + w / 2 + .01), y + h * .2, z, .016, .035, .1, .005); }
export function airTanks(s, S, x, y, z) { for (const e of [0, .26]) { lathe(s, raw(120), [S * x, y + e, z - .42], [0, 0, 1], [[0, 0], [.01, .06], [.05, .115], [.79, .115], [.83, .06], [.84, 0]], 14, 45); for (const k of [-.2, .2]) box(s, C.black, S * x, y + e, z + k, .24, .24, .03, .06); } }
export function sideGuard(s, S, x, z0, z1, y0 = .55, col = raw(186)) {
  for (const y of [y0, y0 + .28]) { box(s, col, S * x, y, (z0 + z1) / 2, .035, .11, z1 - z0, .012); } for (const z of [z0 + .25, (z0 + z1) / 2, z1 - .25]) bar(s, C.dark, [S * (x - .03), y0 - .05, z], [S * (x - .05), y0 + .55, z], .05, .04, [0, 0, 1]);
}
// 두께가 8 mm에서 23 mm 사이면 fleet-wheels.js의 바퀴 첫 면 판정(.96r, r .2에서 .55 m)에 걸려 바퀴로 돌 수 있다
export function mudflap(s, S, x, y, z, w = .5, h = .42) { box(s, C.rubber, S * x, y, z, w, h, .028, 0); box(s, raw(120), S * x, y - h / 2 + .03, z - .01, w, .05, .006, .002); }
// 뒤 하부: 충돌 방지대, 세 칸 등, 번호판
export function tailBar(s, z, W = 1.18, { y = .62, lampY = 1.0, tall = false, hang = true } = {}) {
  box(s, raw(132), 0, y, z, W * 2 - .06, .13, .09, .015); both(S => { bar(s, C.frame, [S * .43, y, z + .02], [S * .43, .9, z + .3], .07); if (hang) box(s, C.frame, S * (W - .28), lampY, z + .05, .5, .06, .05, .01); tailLamp(s, S, W - .26, lampY, z, tall); });
  // 뒤 반사판: 노랑 바탕에 주황 빗금(대형 화물차)
  both(S => { box(s, 0xe8c41a, S * (W - .33), y, z - .05, .50, .115, .012, 0); s.next(20); for (let i = 0; i < 4; i++) { const x = S * (W - .55 + i * .125), q = (a, b) => [x + S * a, y + b, z - .0585], v = [q(0, -.055), q(.055, -.055), q(.11, .055), q(.055, .055)]; s.quad(0xd45c10, ...(S > 0 ? v.reverse() : v)); } });
  plate(s, 0, y + .17, z - .03, -1);
}
export function tailLamp(s, S, x, y, z, tall = false) {
  const w = tall ? .16 : .46, h = tall ? .46 : .16; box(s, C.black, S * x, y, z + .015, w, h, .06, .015); const cell = (k, col) => { const [a, b] = tall ? [0, (k - 1) * .145] : [(1 - k) * .145, 0]; box(s, col, S * (x + a), y + b, z - .02, .125, .125, .03, .012); }; cell(0, C.red); cell(1, C.amber); cell(2, raw(226));
}
export function marker(s, S, x, y, z, col = C.amber) { box(s, C.black, S * x, y, z, .012, .05, .13, .004); box(s, col, S * (x + .008), y, z, .014, .032, .1, .005); }

// 휘어진 짙은 해가리개: 지붕 앞 모서리에서 앞으로 나와 아래로 숙인 두께 있는 판
function sunVisor(s, K, half, y, out, drop, col = GLOSS) {
  const xs = lerp(-half, half, 8), P = (x, k, e) => { const q = abs(x) / half; return [x, y - k * drop - .02 * q ** 6 + e, K.plan(x, y - .02) - .01 + k * (out - .05 * q ** 4)]; };
  s.next(50); for (let i = 1; i < xs.length; i++) { const [a, b] = [xs[i - 1], xs[i]]; for (const [k0, k1] of [[0, .5], [.5, 1]]) { s.quad(col, P(a, k0, .014), P(a, k1, .014), P(b, k1, .014), P(b, k0, .014)); s.quad(col, P(a, k0, 0), P(b, k0, 0), P(b, k1, 0), P(a, k1, 0)); } s.quad(col, P(a, 1, .014), P(a, 1, 0), P(b, 1, 0), P(b, 1, .014)); }
}
const disc = (u, y, r, W, n = 12) => circle(0, 0, r, n).map(([a, b]) => [u + a / W, y + b]);
// 모서리를 감싸는 전조등. on(u, y): 앞 범퍼 곡면(u 1 = 앞 모서리). 검은 통 안에 둥근 렌즈 둘, 주간등 띠, 옆으로 도는 방향등
function wrapLamp(s, on, W, y, { u0 = .60, u1 = 1.22, r = .066 } = {}) {
  both(S => { const m = p => p.map(([a, b]) => [S * a, y + b]), P = m([[u0, -.09], [u0 + .2, -.125], [1, -.11], [u1, -.03], [u1, .10], [1, .135], [u0 + .02, .105]]);
    decal(s, C.black, on, P, .004, .07); bead(s, STEEL, on, P, .010, .010); const x0 = u0 * W + r + .035;
    for (const x of [x0, x0 + r * 2 + .022]) { const c = disc(x / W, -.02, r, W), d = disc(x / W, -.02, r + .014, W); decal(s, STEEL, on, m(d), .007, 1); decal(s, C.lamp, on, m(c), .013, 1); }
    decal(s, C.lamp, on, m([[u0 + .035, .078], [.97, .098], [.97, .116], [u0 + .035, .095]]), .013, .07); decal(s, C.amber, on, m([[.925, -.055], [u1 - .03, .0], [u1 - .03, .072], [.925, .066]]), .013, .06); });
}
// 대형 캡오버 운전실. F = 운전실 앞면 z, zr = 뒷면 z, za = 앞축 z. 문은 door-0(운전석 +x, 앞쪽 경첩)
export function heavyCab(g, s, o) {
  const { F, zr, za, R = .52, part, W = 1.2, paint = C.paint, yt = 3.0, yb = 1.13, belt = 1.88, visor = true, deflector = false, grille = 0, name = 'door-0' } = o, bc = o.bumper ?? paint, col2 = bc === C.paint ? 0xd2d2d2 : bc; // 범퍼는 광택이 죽은 칠
  const K = cabSkin({ W, F, zr, yb, yt, belt, rake: .085, bow: .06 }), Dr = [za - .38, za + .84, 1.24, yt - .2], d = solid();
  cabShell(s, K, paint, { door: Dr }); cabin(s, K, 1.22);
  doorLeaf(d, K, Dr, paint);
  // 옆창: 앞쪽 아래가 내려간 꼴. 양쪽 문에 같은 틈, 손잡이, 발판
  const pane = roundPoly([[Dr[0] + .07, belt + .04], [Dr[1] - .34, belt + .04], [Dr[1] - .05, belt - .01], [Dr[1] - .13, yt - .28], [Dr[0] + .07, yt - .28]], [.07, .06, .06, .09, .08]);
  for (const S of [1, -1]) {
    const q = S > 0 ? d : s, on = K.side(S); glazing(q, on, pane, { rim: .04, tone: skyTone(belt, yt - .2) }); handle(q, S, K.w(1.7), belt - .24, Dr[0] + .2);
    // 옆창 가운데 세로 틀, 문 아래 발판 덮개와 접힌 선
    line(q, C.black, on, [[Dr[1] - .36, belt + .04], [Dr[1] - .36, yt - .30]], .03, .012); line(q, tone(paint, .6), on, [[Dr[0] + .04, 1.50], [Dr[1] - .03, 1.50]], .012, .005); line(q, C.dark, on, [[Dr[0] + .03, 1.285], [Dr[1] - .03, 1.285]], .085, .006);
    bead(s, C.black, on, rect(Dr[0] - .010, Dr[1] + .010, Dr[2] - .010, Dr[3] + .010, .05), .018, .003);
    // 문 앞뒤의 손잡이 봉
    for (const z of [Dr[0] - .07, Dr[1] + .06]) if (z < K.end(1.5) - .02) tube(s, C.dark, [on(z, 1.42, 0), on(z, 1.42, .05), on(z, 2.35, .05), on(z, 2.35, 0)], .015, 6, .04);
    marker(s, S, K.w(1.3), 1.33, zr + .12); if (zr < Dr[0] - .55) glazing(s, on, rect(zr + .16, Dr[0] - .2, belt + .08, yt - .32, .07));
    // 앞 모서리 바람막이: 차체색 판과 양쪽의 깊은 틈
    const z = K.end(1.6) + .03; line(s, GLOSS, on, [[z - .02, 1.22], [z - .035, 1.80]], .028, .004); line(s, GLOSS, K.front, [[S * .985, 1.18], [S * 1.0, 1.50], [S * 1.0, belt - .10]], .034, .004);
  }
  const on = K.front, half = K.w(2.3);
  // 앞유리: 유광 검정 테가 와이퍼 자리까지 내려온다
  const ws = roundPoly([[-half + .055, belt + .05], [half - .055, belt + .05], [half - .11, yt - .22], [-half + .11, yt - .22]], .11);
  decal(s, GLOSS, on, roundPoly([[-half + .02, belt - .07], [half - .02, belt - .07], [half - .07, yt - .175], [-half + .07, yt - .175]], [.05, .05, .13, .13]), .010, .06); glazing(s, on, ws, { off: .016, cell: .08, rim: .02, trim: GLOSS, tone: skyTone(belt, yt - .2) });
  wiper(s, on, .16, belt - .03, .96, belt + .13); wiper(s, on, -.72, belt - .03, .06, belt + .14);
  // 그릴: 보닛 틈 아래로 한 단 들어간 유광 검정 판, 두꺼운 날개 살
  const gw = .90, gy0 = 1.165, gy1 = belt - .22, G = roundPoly([[-gw + .10, gy0], [gw - .10, gy0], [gw, gy1], [-gw, gy1]], .06);
  line(s, GLOSS, on, [[-.97, belt - .115], [.97, belt - .115]], .012, .002);
  decal(s, GLOSS, on, G, .004, .12); bead(s, tone(paint, .55), on, inset(G, -.012), .014, .012);
  const n = grille === 1 ? 3 : 4, dh = (gy1 - gy0 - .03) / n; for (let i = 0; i < n; i++) { const y = gy0 + .015 + dh * (i + .5), w = gw - .045 - .10 * (1 - (y - gy0) / (gy1 - gy0)); grilleBar(s, grille === 1 ? paint   : GLOSS, on, w, y, dh * (grille === 1 ? .62 : .56), .05); if (grille !== 1) grilleBar(s, STEEL, on, w - .02, y + dh * .12, .016, .056); }
  // 범퍼: 가운데와 양 끝 세 쪽, 아래 짙은 치마, 감싸는 등, 안개등, 흡기구, 발판
  const B = bumper(s, { W, F: F + .12, za, R, y0: .43, y1: 1.10, col: col2 }), bf = B.front; bumper(s, { W: W - .035, F: F + .075, za, R, y0: .29, y1: .45, col: GLOSS, plain: true });
  wrapLamp(s, B.wrap, W, .925);
  both(S => { line(s, GLOSS, bf, [[S * .665, .45], [S * .665, 1.085]], .014, .003); const f = rect(.74, .92, .50, .61, .03).map(([x, y]) => [S * x, y]); decal(s, GLOSS, bf, f, .004); decal(s, raw(196), bf, circle(S * .83, .555, .040, 10), .010, 1); });
  const up = roundPoly([[-.60, .80], [.60, .80], [.60, 1.0], [-.60, 1.0]], .03); decal(s, GLOSS, bf, up, .005, .15); bead(s, STEEL, bf, up, .010, .010); for (const y of [.85, .90, .95]) grilleBar(s, GLOSS, bf, .57, y, .026, .02);
  for (const x of [-.40, .40]) { box(s, raw(60), x, .53, F + .118, .13, .05, .03, .004); } // 견인 고리 덮개
  plate(s, 0, .675, F + .13);
  both(S => { const bs = B.side(S), a = B.zs + .03, b = B.ze - .10; for (const [y0, y1] of [[.47, .70], [.75, .80]]) { const q = rect(a, b, y0, y1, .02); decal(s, C.void, bs, q, .003); }
    for (const y of [.47, .775, 1.10]) { box(s, STEEL, S * (W - .02), y, (a + b) / 2, .10, .022, b - a - .02, .004); box(s, C.black, S * (W + .008), y + .010, (a + b) / 2, .05, .012, b - a - .08, 0); }
    // 바퀴집: 검은 아치 판과 도톰한 테
    const r = R + .075, arc = lerp(0, 180, 14).map(t => [za + r * cos(t * PI / 180), R + r * sin(t * PI / 180)]);
    prism(s, C.black, [[za + r, .5], [B.zs + .01, .5], [B.zs + .01, yb + .01], [zr + .1, yb + .01], [zr + .1, .78], [za - r - .02, .60], [za - r, R], ...arc.slice(1, -1).reverse()], 'x', S > 0 ? W - .40 : -W + .012, S > 0 ? W - .012 : -W + .40, .012); fender(s, S, W - .05, W + .022, R, za, r - .012, 4, 176, C.dark, .05); s.fine.add(s.id); });
  // 지붕: 해가리개, 차폭등, 바람막이, 조수석 앞 거울
  if (visor) { sunVisor(s, K, half - .07, yt - .10, .23, .13); }
  for (const x of [-.86, -.3, .3, .86]) if (!o.noMarkers) { const z = K.plan(x, yt) - .12; box(s, C.black, x, yt + .02, z, .15, .035, .08, .01); box(s, C.amber, x, yt + .035, z + .015, .11, .028, .06, .01); }
  if (deflector) {
    const z0 = zr + .03, z1 = K.plan(0, yt) - .30, h = deflector, prof = [[0, 0], [.12, .10], [.3, .30], [.55, .62], [.8, .90], [1, 1]], ring = prof.map(([t, k]) => { const z = z1 + (z0 - z1) * t, w = 1.0 - .06 * k, y = yt + .02 + h * k, c = .02 + .13 * k; return [[-w - .02, yt + .0, z], [-w, y - c, z], [-w + .04, y - c * .4, z], [-w + .14, y, z], [w - .14, y, z], [w - .04, y - c * .4, z], [w, y - c, z], [w + .02, yt + .0, z]]; }); loft(s, paint, ring, true, 45);
    // 운전실 뒤 옆 날개: 적재함과의 틈을 가린다
    both(S => { const x = W - .035; prism(s, paint, [[zr - .42, 1.22], [zr + .01, 1.16], [zr + .01, yt - .06], [zr - .36, yt - .12]], 'x', S > 0 ? x - .03 : -x, S > 0 ? x : -x + .03, .008); line(s, C.black, surface((z, y) => [S * (x + .001), y, z], [S, 0, 0]), [[zr - .40, 1.24], [zr - .355, yt - .14]], .035, .004); });
  }
  both(S => mirrorArm(s, S, K.w(2.35) + .01, 2.24, K.end(2.35) + .02, { out: .16, h: .74, col: GLOSS }));
  { const x = -.90, z = K.plan(x, yt - .2); tube(s, GLOSS, [[x, yt - .10, z - .02], [x, yt - .06, z + .20], [x, yt - .22, z + .24]], .014, 5, .05); box(s, GLOSS, x, yt - .30, z + .24, .20, .15, .09, .03); }
  const door = part(g, name, d, [W, (Dr[2] + Dr[3]) / 2, Dr[1]]); door.userData.side = 1; door.userData.mode = 'swing';
  return { K, half };
}
function grilleBar(s, col, on, w, y, h, dep = .028) { const xs = lerp(-w, w, w < .6 ? 4 : 8); s.next(40); if (col !== C.paint) s.fine.add(s.id); else { s.over.set(s.id, .013); s.must.add(s.id); } for (let i = 1; i < xs.length; i++) { const a = xs[i - 1], b = xs[i], p = (x, dy, o) => on(x, y + dy, o); const A = [p(a, -h / 2, .004), p(a, -h * .32, dep), p(a, h * .32, dep), p(a, h / 2, .004)], B = [p(b, -h / 2, .004), p(b, -h * .32, dep), p(b, h * .32, dep), p(b, h / 2, .004)]; for (let k = 1; k < 4; k++) s.quad(col, A[k - 1], B[k - 1], B[k], A[k]); } }
// 운전실 뒤: 흡기 굴뚝, 배기관, 공기호스, 받침
function backOfCab(s, zr, { snorkel = true, exhaust = false } = {}) {
  if (snorkel) { box(s, C.black, -.92, 1.7, zr - .1, .22, 1.5, .16, .03); s.at([-.92, 2.52, zr - .1], null, q => { box(q, C.black, 0, 0, 0, .3, .34, .24, .04); for (let i = 0; i < 5; i++) box(q, raw(52), 0, -.11 + i * .055, .0, .32, .018, .26, .004); }); }
  if (exhaust) { cyl(s, raw(140), [.86, 1.05, zr - .16], [.86, 2.55, zr - .16], .075, 14); tube(s, raw(120), [[.86, 2.5, zr - .16], [.86, 2.86, zr - .16], [.86, 2.98, zr - .3]], .05, 10, .1); for (let i = 0; i < 6; i++) box(s, raw(70), .86, 1.35 + i * .16, zr - .07, .14, .05, .02, .004); }
  for (const x of [-.12, 0, .12]) { const p = lerp(0, 1, 5).map(t => [x, 1.35 - .32 * sin(t * PI), zr - .02 - .42 * t]); tube(s, x ? raw(40) : raw(60), p, .016, 6, 0); }
}

// 획으로 그린 글자(컨테이너 번호). 한 줄이 한 조각이다. on(u, y)에서 u는 읽는 방향
const GLYPH = { 0: '02 62 68 08 02', 1: '14 38 32', 2: '07 18 58 67 65 02 62', 3: '08 68 35 65 62 02', 4: '52 58 04 64', 5: '68 08 05 65 62 02', 6: '68 08 02 62 65 05', 7: '08 68 22', 8: '02 62 68 08 02|05 65', 9: '65 05 08 68 62 02', A: '02 38 62|14 54', C: '68 08 02 62', E: '68 08 02 62|05 55', G: '68 08 02 62 65 35', K: '02 08|68 05 62', M: '02 08 35 68 62', N: '02 08 62 68', O: '02 62 68 08 02', R: '02 08 68 65 05 62', S: '68 08 05 65 62 02', T: '08 68|38 32', U: '08 02 62 68', X: '08 62|02 68', '소': '14 38 54|33 31|01 61', '방': '08 05 35 38|06 36|58 54|56 76|24 54 62 51 21 12 24' };
function lettering(s, col, on, text, u, y, h, off = .006) {
  s.next(20); s.fine.add(s.id); const w = h * .12, k = h / 6, wx = .60, fl = on.flip(u, y);
  for (const ch of text) { if (h < .06) { s.next(20); s.fine.add(s.id); } for (const run of (GLYPH[ch] || '').split('|')) { const p = run.split(' ').filter(Boolean).map(q => [u + q[0] * k * wx, y + (q[1] - 2) * k]);
    for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], l = hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / l * w * .8, (b[1] - a[1]) / l * w * .8], n = [-e[1], e[0]], v = [[a, -1, -1], [b, 1, -1], [b, 1, 1], [a, -1, 1]].map(([c, d, m]) => on(c[0] + e[0] * d + n[0] * m, c[1] + e[1] * d + n[1] * m, off)); s.quad(col, ...(fl ? v.reverse() : v)); } } u += (ch === ' ' ? .5 : ch === '1' ? .66 : .80) * h; }
}
// 노랑 바탕 검정 빗금 띠. on의 u 방향으로 n칸
function hazard(s, on, u0, u1, y0, y1, n, off = .006) { decal(s, 0xe8b81a, on, [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], off, 9); const w = (u1 - u0) / n, k = min(w * .5, y1 - y0), fl = on.flip(u0, y0); s.next(20); s.fine.add(s.id); for (let i = 0; i < n; i++) { const a = u0 + i * w, v = [[a, y0], [a + w * .45, y0], [min(u1, a + w * .45 + k), y1], [a + k, y1]].map(p => on(p[0], p[1], off + .004)); s.quad(raw(26), ...(fl ? v.reverse() : v)); } }
// 불규칙한 얼룩(굳은 콘크리트, 벗겨진 칠). ph로 모양이 달라진다
function splat(s, col, on, u, y, a, b, ph = 0, off = .008, base = WORN) { const n = 9, P = Array.from({ length: n }, (_, i) => { const t = i / n * 2 * PI, k = .72 + .28 * sin(t * 3 + ph) * cos(t * 2 + ph * 1.7); return on(u + a * k * cos(t), y + b * k * sin(t), off); }), m = on(u, y, off), fl = on.flip(u, y), c = [col, base, base]; s.next(50); s.fine.add(s.id); for (let i = 0; i < n; i++) { const [p, q] = [P[i], P[(i + 1) % n]]; fl ? s.tri(c, m, q, p) : s.tri(c, m, p, q); } }
// 아래에서 위로(또는 위에서 아래로) 옅어지는 먼지, 녹물 자국. c0은 y0의 색, c1은 y1의 색
function fade(s, on, u0, u1, y0, y1, c0, c1, off = .006) { const v = [on(u0, y0, off), on(u1, y0, off), on(u1, y1, off), on(u0, y1, off)], c = [c0, c0, c1, c1]; s.next(50); s.fine.add(s.id); on.flip((u0 + u1) / 2, (y0 + y1) / 2) ? s.quad([c0, c1, c1, c0], v[0], v[3], v[2], v[1]) : s.quad(c, ...v); }

// 1. 덤프트럭 (약 8.0 m, 앞 1축 뒤 2축)
export function dump(g, tools) {
  const { part } = tools, s = solid(), zr = 2.0, F = 3.92, za = 2.62, P = C.paint, W = 1.2;
  heavyCab(g, s, { F, zr, za, part, yt: 2.92, grille: 1, bumper: P }); backOfCab(s, zr, { snorkel: false, exhaust: true });
  chassis(s, -3.7, 3.3); frontAxle(s, za); rearAxle(s, -1.45); rearAxle(s, -2.80);
  fuelTank(s, 1, .82, .82, .95, .95, .3, ALU); toolBox(s, -1, .84, .84, 1.25, .5, .46, .5); airTanks(s, -1, .8, .7, .45);
  // 적재함: 아래 모서리를 꺾은 두꺼운 U 단면, 바깥 갈비, 윗테, 앞벽과 운전실 덮개, 뒷문
  const B = WORN, z0 = -3.86, z1 = 1.80, y0 = 1.24, y1 = 2.56, U = [[-.92, y0], [.92, y0], [W - .02, y0 + .3], [W - .02, y1], [W - .08, y1], [W - .08, y0 + .33], [.88, y0 + .08], [-.88, y0 + .08], [-W + .08, y0 + .33], [-W + .08, y1], [-W + .02, y1], [-W + .02, y0 + .3]];
  prism(s, B, U, 'z', z0 + .1, z1, .008, [], 25);
  both(S => {
    box(s, B, S * (W - .045), y1 + .03, (z0 + z1) / 2 + .02, .11, .10, z1 - z0 - .08, .02); box(s, B, S * (W - .005), y0 + .33, (z0 + z1) / 2, .05, .07, z1 - z0 - .3, .012);
    for (let i = 0; i < 8; i++) { const z = z0 + .32 + i * (z1 - z0 - .6) / 7; prism(s, B, [[z - .075, y0 + .33], [z + .075, y0 + .33], [z + .05, y1 + .02], [z - .05, y1 + .02]], 'x', S > 0 ? W - .025 : -W - .035, S > 0 ? W + .035 : -W + .025, .02); bar(s, B, [S * .9, y0 + .02, z], [S * (W - .01), y0 + .31, z], .1, .06); }
    box(s, C.frame, S * .43, y0 - .09, (z0 + z1) / 2, .14, .16, z1 - z0 - .3, .012); for (let i = 0; i < 5; i++) marker(s, S, W + .012, y0 + .2, -3.3 + i * 1.12);
    // 뒷문 걸쇠와 경첩
    cyl(s, raw(120), [S * (W - .06), y1 + .1, z0 + .06], [S * (W + .02), y1 + .1, z0 + .06], .06, 12); bar(s, raw(110), [S * (W + .01), y0 + .2, z0 + .3], [S * (W + .01), y0 + .1, z0 + .02], .03, .06);
  });
  for (let z = z0 + .4; z < z1; z += .62) box(s, C.frame, 0, y0 - .02, z, 1.86, .06, .1, .01);
  // 앞벽은 위로 갈수록 앞으로 기울고 덮개가 운전실 지붕 위로 나온다
  bar(s, B, [0, y0 + .02, z1 - .02], [0, 3.03, z1 + .14], W * 2 - .04, .07, [0, 0, 1], .02); for (const x of [-.75, 0, .75]) bar(s, B, [x, y0 + .1, z1 + .035], [x, 3.0, z1 + .19], .09, .06, [0, 0, 1], .015);
  prism(s, B, roundPoly([[-W + .04, 1.9], [W - .04, 1.9], [W - .10, 2.82], [-W + .10, 2.82]], .06), 'y', 3.03, 3.08, .015); both(S => bar(s, B, [S * (W - .07), 3.09, 1.92], [S * (W - .12), 3.12, 2.78], .05, .08)); box(s, B, 0, 3.10, 2.79, W * 1.8, .09, .05, .015); for (const x of [-.6, 0, .6]) box(s, B, x, 3.10, 2.35, .06, .05, .85, .012);
  s.at([0, (y0 + y1) / 2 + .02, z0 + .10], [.03, 0, 0], q => { box(q, B, 0, 0, 0, W * 2 - .07, y1 - y0 - .02, .05, 0); const h = (y1 - y0) / 2 - .02, rib = (x, w, d, m) => { q.next(20); if (m) q.must.add(q.id); const P = (e, f, k) => [x + e * (w / 2 - f * .018), k * h, -.024 - f * d]; for (const [a, b] of [[P(1, 0), P(1, 1)], [P(1, 1), P(-1, 1)], [P(-1, 1), P(-1, 0)]]) q.quad(B, [a[0], -h, a[2]], [b[0], -h, b[2]], [b[0], h, b[2]], [a[0], h, a[2]]); };
    for (const x of [-1.09, -.65, -.22, .22, .65, 1.09]) rib(x, .10, .085, true); for (const y of [-h + .05, h - .06]) box(q, B, 0, y, -.055, W * 2 - .09, .10, .075, 0), q.must.add(q.id); });
  // 적재함 닳은 자리: 윗테의 맨 쇠, 옆판 아래의 마른 흙, 접힌 덮개 천과 팔
  both(S => { const os = surface((z, y) => [S * (W - .015), y, z], [S, 0, 0]); box(s, raw(118), S * (W - .045), y1 + .083, (z0 + z1) / 2 + .1, .075, .008, z1 - z0 - .5, 0);
    for (let i = 0; i < 7; i++) { const p = (z1 - z0 - .6) / 7, z = z0 + .32 + i * p, c = z + p * .55, h = .42 + .16 * sin(i * 2.3); fade(s, os, z + .06, c, y0 + .36, y0 + .36 + h, DUST, WORN); fade(s, os, c, z + p - .06, y0 + .36, y0 + .30 + h * .8, DUST, WORN); splat(s, 0x8a8074, os, z + .3 + .08 * cos(i * 3), y1 - .26 - .16 * sin(i), .15, .05, i, .007); fade(s, os, z + .1 + .1 * sin(i * 5) ** 2, z + .2 + .1 * sin(i * 5) ** 2, y1 - .55, y1 - .02, WORN, 0xa89c8a, .009); }
    tube(s, raw(66), [[S * (W + .055), y1 - .62, -.62], [S * (W + .055), y1 + .22, 1.10], [S * (W - .02), 3.17, 1.72]], .026, 6, .1); cyl(s, raw(60), [S * W, y1 - .62, -.62], [S * (W + .08), y1 - .62, -.62], .075, 12); });
  cyl(s, raw(48), [-W + .05, 3.17, 1.74], [W - .05, 3.17, 1.74], .085, 12); // 말아 둔 덮개 천
  // 골재 더미
  { const nx = 10, nz = 22, H = (x, z) => 1.98 + .42 * (1 - (x / 1.1) ** 2) * (.72 + .28 * cos((z + 1) * 2.1)) * min(1, (z1 - z) / .7, (z - z0) / .7) + .035 * sin(x * 23 + z * 17) * sin(z * 29 - x * 11), X = lerp(-1.1, 1.1, nx), Z = lerp(z0 + .14, z1 - .05, nz); s.next(35); s.even.add(s.id); for (let i = 1; i <= nx; i++) for (let j = 1; j <= nz; j++) { const q = (a, b) => [X[a], H(X[a], Z[b]), Z[b]]; s.quad(raw(96 + (i * 7 + j * 13) % 17), q(i - 1, j - 1), q(i - 1, j), q(i, j), q(i, j - 1)); } }
  // 유압 기둥, 흙받이, 사다리
  cyl(s, raw(90), [0, .95, 1.55], [0, 1.6, 1.66], .12, 14); cyl(s, C.chrome, [0, 1.6, 1.66], [0, 2.4, 1.78], .09, 14);
  both(S => { fender(s, S, .66, 1.2, .52, -1.45, .60, 40, 178); fender(s, S, .66, 1.2, .52, -2.80, .60, 2, 140); mudflap(s, S, .93, .58, -3.46); sideGuard(s, S, 1.14, -.72, .42, .55, ALU); });
  for (let i = 0; i < 4; i++) bar(s, raw(140), [W + .07, 1.35 + i * .3, 1.45], [W + .07, 1.35 + i * .3, 1.72], .03); for (const z of [1.45, 1.72]) bar(s, raw(140), [W + .07, 1.28, z], [W + .07, 2.6, z], .03);
  tailBar(s, -3.78, 1.18, { y: .66, lampY: .98 }); part(g, 'body', s); return [];
}

// 2. 컨테이너 트럭 (약 16.6 m): 골이 진 40피트 상자, 네 모서리 주물, 잠금 막대, 골격 트레일러
export function corrugated(s, z0, z1, y0, y1, W, col, { pitch = .278, dep = .036, door = -1, ribs = false } = {}) {
  const n = Math.round((z1 - z0 - .36) / pitch), a0 = z0 + .18, p = (z1 - z0 - .36) / n, f = tone(col, .94);
  const post = (x, z) => box(s, col, x, (y0 + y1) / 2, z, .15, y1 - y0, .16, .015);
  both(S => {
    post(S * (W - .075), z0 + .08); post(S * (W - .075), z1 - .08); box(s, col, S * (W - .035), y1 - .05, (z0 + z1) / 2, .07, .1, z1 - z0 - .3, .012); box(s, col, S * (W - .04), y0 + .08, (z0 + z1) / 2, .08, .16, z1 - z0 - .3, .012);
    for (const z of [z0 + .089, z1 - .089]) for (const y of [y0 + .06, y1 - .06]) { box(s, tone(col, .9), S * (W - .08), y, z, .17, .125, .185, .008); decalBox(s, S * (W + .006), y, z, .07, .05); }
    s.next(20); const y = [y0 + .15, y1 - .09], P = (z, d, k) => [S * (W - .012 - d), y[k], z], q = (c, a, b, e, h) => S > 0 ? s.quad(c, b, a, h, e) : s.quad(c, a, b, e, h);
    for (let i = 0; i < n; i++) { const z = a0 + i * p, k = [[0, 0], [.27, 0], [.50, dep], [.77, dep], [1, 0]]; for (let j = 1; j < 5; j++) { const [ta, da] = k[j - 1], [tb, db] = k[j], za = z + ta * p, zb = z + tb * p; q(j === 3 ? tone(col, .95) : j === 1 ? col : f, P(za, da, 0), P(zb, db, 0), P(zb, db, 1), P(za, da, 1)); } }
  });
  // 지붕 골
  s.next(20); for (let i = 0; i < n; i += ribs ? 2 : 1) { const z = a0 + i * p, k = [[0, 0], [.35, 0], [.5, -.02], [.85, -.02], [1, 0]].map(([a, b]) => [a * (ribs ? min(2, n - i) : 1), b]); for (let j = 1; j < 5; j++) { const [ta, da] = k[j - 1], [tb, db] = k[j]; s.quad(col, [-W + .06, y1 - .01 + da, z + ta * p], [-W + .06, y1 - .01 + db, z + tb * p], [W - .06, y1 - .01 + db, z + tb * p], [W - .06, y1 - .01 + da, z + ta * p]); } }
  s.quad(f, [-W + .05, y0 + .1, z0 + .2], [W - .05, y0 + .1, z0 + .2], [W - .05, y0 + .1, z1 - .2], [-W + .05, y0 + .1, z1 - .2]);
  for (const e of [z0 + .1, z1 - .1]) { box(s, col, 0, y1 - .06, e, W * 2 - .3, .11, .14, .012); box(s, col, 0, y0 + .08, e, W * 2 - .3, .16, .14, .012); }
  // 앞벽(골), 뒷문 두 짝과 잠금 막대
  const zf = door < 0 ? z1 : z0, zd = door < 0 ? z0 : z1, sg = door < 0 ? 1 : -1; s.next(20); const m = 9, wx = (W - .15) * 2 / m;
  for (let i = 0; i < m; i++) { const x = -W + .15 + i * wx, k = [[0, 0], [.27, 0], [.5, .036], [.77, .036], [1, 0]]; for (let j = 1; j < 5; j++) { const [ta, da] = k[j - 1], [tb, db] = k[j], v = (t, d, y) => [x + t * wx, y, zf - sg * (.02 + d)]; const Q = [v(ta, da, y0 + .15), v(tb, db, y0 + .15), v(tb, db, y1 - .1), v(ta, da, y1 - .1)]; s.quad(col, ...(sg > 0 ? Q : Q.reverse())); } }
  both(S => { const w = W - .15, h = y1 - y0 - .28; box(s, col, S * w / 2, (y0 + y1) / 2 + .02, zd + sg * .05, w - .012, h, .05, .012); bead2(s, S * w / 2, (y0 + y1) / 2 + .02, zd + sg * .02, w - .02, h - .01, sg);
    if (ribs) for (let k = 0; k < 5; k++) prism(s, col, [[y0 + .33 + k * .47, .035], [y0 + .41 + k * .47, -.004], [y0 + .57 + k * .47, -.004], [y0 + .65 + k * .47, .035]].map(([y, d]) => [zd + sg * d, y]), 'x', S > 0 ? .06 : -w + .06, S > 0 ? w - .06 : -.06, 0);
    else for (let k = 0; k < 4; k++) box(s, f, S * w / 2, y0 + .32 + k * (h - .3) / 3, zd + sg * .022, w - .14, (h - .5) / 5, .012, .005);
    for (const t of [.24, .72]) { const x = S * w * t; cyl(s, C.steel, [x, y0 + .12, zd - sg * .015], [x, y1 - .1, zd - sg * .015], .018, 8); for (const y of [y0 + .25, y0 + 1.15, y0 + 1.7, y1 - .25]) box(s, C.steel, x, y, zd - sg * .008, .08, .05, .05, .006); bar(s, C.steel, [x, y0 + 1.02, zd - sg * .035], [x + S * .26, y0 + 1.0, zd - sg * .035], .035, .012); box(s, C.grey, x + S * .24, y0 + 1.0, zd - sg * .02, .06, .1, .04, .008); }
    for (let k = 0; k < 4; k++) box(s, f, S * (W - .13), y0 + .35 + k * (h - .4) / 3, zd - sg * .004, .1, .08, .04, .008); });
  function decalBox(q, x, y, z, w, h) { box(q, C.void, x, y, z, .006, h, w, .002); }
  function bead2(q, x, y, z, w, h, sg2) { for (const e of [-1, 1]) { box(q, C.black, x + e * w / 2, y, z - sg2 * .002, .025, h, .02, .003); box(q, C.black, x, y + e * h / 2, z - sg2 * .002, w, .025, .02, .003); } }
}
export function container(g, { part }) {
  const s = solid(), zr = 6.02, F = 8.2, za = 6.86, W = 1.2;
  heavyCab(g, s, { F, zr, za, part, yt: 3.06, deflector: .62 }); backOfCab(s, zr);
  chassis(s, 1.75, 7.6); frontAxle(s, za); rearAxle(s, 3.71); rearAxle(s, 2.37); // 6x4 견인차 축거 3.15 m, 연결판은 컨테이너 앞에서 1 m 안쪽
  fuelTank(s, 1, .84, .80, 5.80 - .02, .62, .29, ALU); toolBox(s, -1, .86, .8, 5.78, .5, .5, .55); both(S => { fender(s, S, .66, 1.2, .52, 3.71, .59, 8, 130); fender(s, S, .66, 1.2, .52, 2.37, .59, 50, 176); mudflap(s, S, .93, .6, 1.73); });
  // 연결판
  prism(s, raw(60), roundPoly([[-.48, 2.57], [.48, 2.57], [.48, 3.52], [-.48, 3.52]], .16), 'y', 1.06, 1.12, .012); box(s, raw(70), 0, 1.1, 2.49, .9, .06, .3, .02);
  // 트레일러: I형 세로보, 가로보, 받침 다리, 뒤 2축
  const z0 = -8.15, z1 = 4.05;
  both(S => { box(s, C.dark, S * .48, 1.06, -2.4, .14, .02, 11.3, .004); box(s, C.dark, S * .48, 1.28, -2.05, .14, .02, 12.0, .004); box(s, C.dark, S * .48, 1.17, -2.4, .02, .22, 11.3, .003); for (let i = 0; i < 9; i++) box(s, raw(66), S * .50, 1.17, -7.4 + i * 1.2, .05, .20, .03, 0);
    for (const z of [1.2]) { box(s, raw(76), S * .82, .72, z, .13, .95, .13, .012); box(s, raw(120), S * .82, .42, z, .1, .5, .1, .01); box(s, raw(60), S * .82, .16, z, .26, .04, .26, .012); bar(s, C.dark, [S * .82, .6, z], [S * .5, 1.1, z - .6], .06); }
    sideGuard(s, S, 1.12, -4.4, .75, .52, ALU); for (let i = 0; i < 6; i++) marker(s, S, 1.17, 1.24, -7.4 + i * 1.9); box(s, C.rubber, S * .93, .72, -7.72, .5, .5, .016, .004); fender(s, S, .66, 1.2, .52, -5.85, .59, 45, 172); fender(s, S, .66, 1.2, .52, -7.10, .59, 8, 135); });
  bar(s, C.dark, [-.82, .55, 1.2], [.82, .55, 1.2], .05); for (let z = -8.0; z < 3.9; z += .98) box(s, C.dark, 0, 1.24, z, 2.32, .1, .08, .008); toolBox(s, 1, .82, .82, .2 - .9, .42, .4, .9);
  rearAxle(s, -5.85, .52, { y: 1.1 }); rearAxle(s, -7.10, .52, { y: 1.1 });
  corrugated(s, z0, z1, 1.32, 3.92, W, WORN, { ribs: true });
  // 번호와 무게 글자(꾸며 낸 번호, 확인 숫자는 규격대로 계산한 값), 옆면 끝에도 같은 번호
  const ink = raw(224), back = surface((u, y) => [-u, y, z0 - .0], [0, 0, -1]); lettering(s, ink, back, 'KOOU 412307', .19, 3.50, .085, .012); lettering(s, ink, back, '5', 1.0, 3.36, .085, .012); lettering(s, ink, back, '42G1', .19, 3.36, .085, .012);
  ['MAX GROSS 30480 KG', 'TARE 3720 KG', 'NET 26760 KG', 'CU CAP 67 CU M'].forEach((q, i) => lettering(s, ink, back, q, .19, 2.72 - i * .10, .055, .012));
  both(S => { const e = surface((u, y) => [S * (W - .012), y, S > 0 ? z0 + 2.75 - u : z1 - 2.75 + u], [S, 0, 0]), f = surface((u, y) => [S * (W - .012), y, S > 0 ? z1 - .35 - u : z0 + .35 + u], [S, 0, 0]); lettering(s, ink, e, 'KOOU 412307 5', .8, 3.55, .15); lettering(s, ink, e, '42G1', 1.75, 3.30, .15); lettering(s, ink, f, 'KOOU 412307 5', .1, 3.55, .15);
    const os = surface((z, y) => [S * (W - .012), y, z], [S, 0, 0]); for (let i = 0; i < 9; i++) { const z = z0 + .5 + i * 1.3 + .5 * sin(i * 4.1), w = .05 + .05 * sin(i * 2.7) ** 2; fade(s, os, z, z + w, 3.83 - .5 - .5 * sin(i * 1.9) ** 2, 3.83, WORN, 0xa89a88); fade(s, os, z + .3, z + .3 + w * 2, 1.47, 1.8 + .3 * sin(i) ** 2, 0xb0a390, WORN); }
    // 네 모서리 잠금쇠, 옆 배선, 흙받이 앞 등
    for (const z of [z0 + .10, z1 - .10, z0 + 6.1]) { box(s, raw(96), S * 1.08, 1.295, z, .16, .06, .20, .01); } });
  tailBar(s, -8.2, 1.18, { y: .58, lampY: .98 }); part(g, 'body', s); return [];
}

// 3. 레미콘 (약 9.5 m): 기울어진 드럼, 구동 고리와 받침 롤러, 투입구, 배출 홈통, 물탱크, 사다리
export function mixer(g, { part }) {
  const s = solid(), zr = 2.42, F = 4.62, za = 3.28, P = C.paint, dk = raw(140);
  heavyCab(g, s, { F, zr, za, part, yt: 2.98, bumper: P }); backOfCab(s, zr, { snorkel: true });
  chassis(s, -4.35, 4.0); frontAxle(s, za); rearAxle(s, -1.70); rearAxle(s, -3.02);
  both(S => { box(s, dk, S * .5, 1.13, -1.1, .12, .14, 6.4, .012); fender(s, S, .66, 1.2, .52, -1.70, .60, 40, 178); fender(s, S, .66, 1.2, .52, -3.02, .60, 2, 140); mudflap(s, S, .93, .6, -3.68); sideGuard(s, S, 1.14, -.96, 1.0, .55, ALU); });
  fuelTank(s, 1, .82, .82, 1.62, .8, .3, ALU); toolBox(s, -1, .84, .84, 1.7, .5, .46, .5);
  // 드럼: 축 (z 1.55, y 2.06) -> (z -4.02, y 2.98)
  const A = [0, 2.06, 1.62], D = [0, .92, -5.57], L = hypot(D[1], D[2]), prof = [[0, 0], [0, .42], [.05, .60], [.16, .74], [.55, .93], [1.05, 1.08], [1.55, 1.155], [2.05, 1.18], [2.7, 1.18], [3.2, 1.13], [3.9, .96], [4.5, .78], [5.0, .64], [L - .1, .60], [L - .06, .64], [L, .64], [L, .5], [L - .5, .42], [L - .5, 0]];
  lathe(s, P, A, D, prof.map((q, i) => i > 14 ? [...q, raw(60)] : q), 40, 50);
  // 용접 이음, 나선 띠, 구동 고리, 굴림 고리
  const ringAt = (t, r, w, h, c) => lathe(s, c, [A[0], A[1] + D[1] / L * (t - w / 2), A[2] + D[2] / L * (t - w / 2)], D, [[0, r - .02], [0, r + h], [w, r + h], [w, r - .02]], 40, 20);
  ringAt(1.55, 1.155, .025, .006, raw(196)); ringAt(2.7, 1.178, .025, .006, raw(196)); ringAt(4.42, .80, .14, .05, raw(120)); ringAt(.2, .75, .1, .04, raw(80));
  { const d = [0, D[1] / L, D[2] / L], u = [1, 0, 0], v = [0, d[2], -d[1]], rad = t => { for (let i = 1; i < 14; i++) if (t <= prof[i][0]) { const a = prof[i - 1], b = prof[i]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0] || 1); } return .6; };
    for (const ph of [0, PI]) { s.next(40); s.over.set(s.id, .01); const N = 64, Q = (i, o) => { const t = .9 + 3.2 * i / N + o, a = ph + i / N * 3.4 * PI, r = rad(t) + .016; return [r * (cos(a) * u[0] + sin(a) * v[0]), A[1] + d[1] * t + r * sin(a) * v[1], A[2] + d[2] * t + r * sin(a) * v[2]]; }; for (let i = 0; i < N; i++) s.quad(raw(92), Q(i, 0), Q(i + 1, 0), Q(i + 1, .2), Q(i, .2)); } }
  // 굳은 콘크리트 얼룩: 드럼 입구 둘레, 투입구, 홈통
  { const dr = surface((t, a) => { let q = .6; for (let i = 1; i < 14; i++) if (t <= prof[i][0]) { const p = prof[i - 1], n = prof[i]; q = p[1] + (n[1] - p[1]) * (t - p[0]) / (n[0] - p[0] || 1); break; } const d = [0, D[1] / L, D[2] / L]; return [q * cos(a), A[1] + d[1] * t + q * sin(a) * d[2] * -1, A[2] + d[2] * t + q * sin(a) * d[1]]; }, (t, a) => [cos(a), sin(a), 0]);
    // 드럼 입구에서 아래로 갈수록 옅어지는 굳은 시멘트 물. 끝선은 들쭉날쭉하다
    s.next(50); s.over.set(s.id, .01); const N = 20, at = (i, e) => { const a = i / N * 2 * PI, t = e ? 5.50 : 4.60 + .22 * sin(i * 2.3) ** 2; return dr(t, a, .010); }, CEM = 0xa39f96; for (let i = 0; i < N; i++) { const v = [at(i, 0), at(i, 1), at(i + 1, 1), at(i + 1, 0)], c = [P, CEM, CEM, P]; dr.flip(4.8, i / N * 6.28) ? s.quad([c[0], c[3], c[2], c[1]], v[0], v[3], v[2], v[1]) : s.quad(c, ...v); } }
  // 앞 감속기 받침, 뒤 롤러 받침
  prism(s, P, [[-.62, 1.2], [.62, 1.2], [.34, 2.42], [-.34, 2.42]], 'z', 1.68, 1.82, .02); cyl(s, raw(70), [0, 2.05, 1.6], [0, 2.02, 2.02], .3, 18); box(s, raw(80), 0, 1.5, 1.98, .6, .42, .3, .03);
  both(S => { bar(s, P, [S * .62, 1.2, -2.6], [S * .66, 2.1, -2.78], .14, .16); bar(s, P, [S * .62, 1.2, -3.5], [S * .66, 2.1, -2.9], .12, .12); cyl(s, raw(110), [S * .52, 2.14, -2.70], [S * .52, 2.18, -2.90], .14, 16); });
  bar(s, P, [-.66, 2.06, -2.84], [.66, 2.06, -2.84], .12, .1);
  // 투입구, 배출구와 홈통
  const hop = (y, w, z0, z1) => [[-w, y, z0], [w, y, z0], [w, y, z1], [-w, y, z1]]; loft(s, WORN, [hop(3.70, .62, -4.42, -3.58), hop(3.30, .5, -4.36, -3.75), hop(3.0, .26, -4.2, -3.92)], false, 20); loft(s, raw(70), [hop(3.0, .24, -4.18, -3.94), hop(3.30, .48, -4.34, -3.77), hop(3.69, .60, -4.40, -3.60)], true, 20); both(S => bar(s, P, [S * .6, 1.25, -4.0], [S * .56, 3.32, -4.05], .08, .1)); bar(s, P, [-.6, 2.35, -4.05], [.6, 2.35, -4.05], .08);
  const gut = (p, w) => { const n = 7; return Array.from({ length: n }, (_, i) => { const a = PI * (1 + i / (n - 1)); return [p[0] + w * cos(a), p[1] + w * .8 * sin(a), p[2]]; }); };
  const chute = (a, b, wa, wb, c) => { s.next(50); const A1 = gut(a, wa), B1 = gut(b, wb); for (let i = 1; i < 7; i++) s.quad(c, A1[i - 1], A1[i], B1[i], B1[i - 1]); both(S => bar(s, c, [a[0] + S * wa, a[1], a[2]], [b[0] + S * wb, b[1], b[2]], .03)); };
  chute([0, 2.78, -4.18], [0, 1.95, -4.62], .42, .24, WORN); chute([0, 1.95, -4.55], [.0, 1.28, -4.86], .22, .19, raw(120)); cyl(s, raw(80), [0, 1.0, -4.5], [0, 1.66, -4.54], .05, 10); box(s, P, 0, 1.18, -4.35, 1.5, .1, .5, .02);
  { const hs = surface((x, y) => [x, y, -4.42 + (3.70 - y) * .15 + (y < 3.3 ? (3.3 - y) * .38 : 0)], [0, 0, -1]); for (let i = 0; i < 7; i++) splat(s, i % 2 ? 0x9a968c : 0xaaa69c, hs, -.42 + i * .14, 3.44 + .10 * sin(i * 2.1), .09, .22 + .06 * cos(i * 1.7), i, .012);
    const cs = surface((x, y) => [x, y, -4.18 - (2.78 - y) * .53 - .02], [0, -.4, -1]); for (const y of [1.3]) tube(s, raw(150), Array.from({ length: 7 }, (_, i) => { const a = PI * (1 + i / 6), w = y < 1.5 ? .20 : .25; return [w * cos(a), y + w * .8 * sin(a), -4.86 + (y - 1.28) * .46]; }), .018, 5, 0); }
  // 물탱크, 사다리와 발판, 호스
  lathe(s, P, [-1.02, 1.52, -1.0], [0, 0, 1], [[0, 0], [.02, .12], [.07, .2], [1.13, .2], [1.18, .12], [1.2, 0]], 18, 45); for (const z of [-.75, 0]) box(s, C.dark, -1.0, 1.32, z, .3, .16, .05, .01);
  for (const x of [.78, 1.12]) { bar(s, raw(170), [x, 1.0, -4.32], [x, 3.25, -4.12], .035); s.fine.add(s.id); } for (let i = 0; i < 8; i++) { const y = 1.15 + i * .28; bar(s, raw(170), [.78, y, -4.32 + (y - 1) * .09], [1.12, y, -4.32 + (y - 1) * .09], .025); } box(s, raw(120), .82, 2.62, -4.0, .5, .03, .42, .01);
  both(S => { for (let i = 0; i < 3; i++) marker(s, S, 1.17, 1.14, -2.4 + i * 1.7); });
  tailBar(s, -4.62 - .05, 1.18, { y: .66, lampY: .98 }); part(g, 'body', s); return [];
}

// 4. 견인차 (약 7.6 m): 공구함이 달린 몸통, 붐과 윈치, 아래 들어올림 팔, 지붕 황색 막대등
export { tow } from './tow-truck.js';

// 5. 이동식 크레인 트럭: 아웃리거 4개, 회전 받침, 조종실, 평형추, 3단 붐(높이 세움), 갈고리
//  교통 셰이더 판정 때문에 2.7 m 위는 |x| <= 1.2, |z| <= 4.8 안에 둔다(tests/site-big-vehicles.mjs).
export const YEL = 0xe8a70a;
export function crane(g, { part }) {
  const s = solid(), zr = 2.36, F = 4.56, za = 3.22, P = C.paint, W = 1.2, dk = raw(70);
  heavyCab(g, s, { F, zr, za, part, yt: 2.92, bumper: P, noMarkers: true }); chassis(s, -4.6, 3.9, .92, .43); frontAxle(s, za); rearAxle(s, -1.72); rearAxle(s, -3.04);
  // 하부 갑판: 바퀴집이 파인 상자, 무늬강판
  const arc = z => lerp(20, 160, 9).map(t => [z + .64 * cos(t * PI / 180), .52 + .64 * sin(t * PI / 180)]).filter(p => p[1] > 1.0).reverse();
  both(S => { prism(s, P, [[-4.62, 1.0], ...arc(-3.04), ...arc(-1.72), [2.2, 1.0], [2.2, 1.5], [-4.62, 1.5]], 'x', S > 0 ? .55 : -W, S > 0 ? W : -.55, .02); toolBox(s, S, .98, .82, .95, .42, .34, .9); fender(s, S, W - .02, W + .012, .52, -1.72, .61, 50, 150, C.black, .03); fender(s, S, W - .02, W + .012, .52, -3.04, .61, 30, 130, C.black, .03); for (let i = 0; i < 5; i++) marker(s, S, W + .002, 1.42, -4.2 + i * 1.45); });
  prism(s, raw(110), rect(-W + .01, W - .01, -4.6, 2.18), 'y', 1.495, 1.52, .006); for (let i = 0; i < 14; i++) { const z = -4.3 + i * .48; s.next(60); s.fine.add(s.id); s.quad(raw(130), [-1.1, 1.53, z + .015], [1.1, 1.53, z + .015], [1.1, 1.53, z - .015], [-1.1, 1.53, z - .015]); }
  // 옆 난간 고리, 빗금 띠, 갑판 아래 가로 배관, 오르는 발판
  both(S => { const os = surface((z, y) => [S * W, y, z], [S, 0, 0]); for (let i = 0; i < 6; i++) decal(s, 0xd8a818, os, rect(-4.5 + i * 1.12, -3.6 + i * 1.12, 1.04, 1.095), .004, 9); for (const [z0, z1] of [[-.95, -.05], [.05, .95]]) { bead(s, raw(70), os, rect(z0, z1, 1.14, 1.42, .02), .012, .004); box(s, raw(60), S * (W + .008), 1.29, (z0 + z1) / 2, .02, .04, .12, 0); } fade(s, os, -4.55, 2.15, 1.10, 1.24, 0xc2b7a6, 0xe4e4e4, .003); for (const y of [.62, .86]) box(s, raw(110), S * 1.10, y, 1.30, .16, .03, .42, 0); for (const z of [1.10, 1.50]) box(s, raw(90), S * 1.10, .82, z, .05, .44, .03, 0); });
  // 아웃리거
  for (const z of [1.72, -4.22]) { box(s, dk, 0, 1.12, z, 2.42, .3, .36, .02); both(S => { box(s, YEL, S * 1.72, 1.12, z, 1.1, .2, .24, .015); box(s, YEL, S * 2.26, .95, z, .2, .62, .2, .015); cyl(s, C.chrome, [S * 2.26, .12, z], [S * 2.26, .7, z], .055, 8); for (const e of [-1, 1]) hazard(s, surface((x, y) => [S * x, y, z + e * .121], [0, 0, e]), 1.30, 2.14, 1.03, 1.21, 4, .003); box(s, raw(96), S * 2.26, .02, z, .62, .04, .62, .01); tube(s, C.black, [[S * 1.24, 1.26, z], [S * 1.8, 1.29, z], [S * 2.2, 1.29, z], [S * 2.26, 1.24, z + .10], [S * 2.26, .72, z + .11]], .018, 4, 0); s.fine.add(s.id); lathe(s, dk, [S * 2.26, .0, z], [0, 1, 0], [[0, 0], [0, .3], [.05, .3], [.09, .12], [.14, .09]], 12); }); }
  // 회전체
  lathe(s, dk, [0, 1.52, -2.4], [0, 1, 0], [[0, .78], [.08, .8], [.1, .72], [.2, .72], [.22, .76], [.28, .76]], 20);
  prism(s, YEL, [[-4.3, 1.82], [-1.2, 1.82], [-1.2, 2.02], [-1.9, 2.18], [-3.0, 2.95], [-3.55, 2.95], [-3.9, 2.4], [-4.3, 2.4]], 'x', -.40, -.31, .015); prism(s, YEL, [[-4.3, 1.82], [-1.2, 1.82], [-1.2, 2.02], [-1.9, 2.18], [-3.0, 2.95], [-3.55, 2.95], [-3.9, 2.4], [-4.3, 2.4]], 'x', .31, .40, .015); box(s, dk, 0, 1.86, -2.7, 1.5, .1, 3.0, .02);
  for (let i = 0; i < 3; i++) { box(s, i === 2 ? YEL : raw(58), 0, 1.98 + i * .22, -4.38, 2.2, .2, .62, .04); both(S => box(s, raw(110), S * .72, 1.98 + i * .22, -4.70, .10, .10, .04, .01)); } hazard(s, surface((x, y) => [-x, y, -4.692], [0, 0, -1]), -1.0, 1.0, 2.36, 2.47, 8);
  both(S => { tube(s, raw(150), [[S * 1.05, 2.5, -4.6], [S * 1.05, 2.95, -4.6], [S * 1.05, 2.95, -4.15], [S * 1.05, 2.5, -4.15]], .018, 5, .05); s.fine.add(s.id); }); lathe(s, raw(90), [-.3, 2.62, -3.98], [1, 0, 0], [[0, 0], [0, .25], [.03, .25], [.03, .17, raw(120)], [.57, .17, raw(120)], [.57, .25], [.6, .25], [.6, 0]], 14);
  // 조종실 (왼쪽 +x)
  { const x0 = .46, x1 = 1.16, w = roundPoly([[-2.6, 1.86], [-1.12, 1.86], [-1.0, 2.2], [-1.28, 3.12], [-2.6, 3.12]], .1); prism(s, P, w, 'x', x0, x1, .03, [], 45); const on = surface((z, y) => [x1, y, z], [1, 0, 0]), oi = surface((z, y) => [x0, y, z], [-1, 0, 0]);
    const pane = roundPoly([[-2.42, 2.2], [-1.16, 2.2], [-1.36, 3.0], [-2.42, 3.0]], .07); glazing(s, on, pane); glazing(s, oi, pane.map(p => p).reverse()); bead(s, C.black, on, rect(-2.5, -1.62, 1.92, 3.05, .06), .012, .012);
    const of = surface((x, t) => { const a = [1.0 + .2, 0]; const y = 2.24 + t * .82; return [x, y, -1.012 - (y - 2.2) * .304]; }, [0, .3, 1]); glazing(s, of, rect(x0 + .06, x1 - .06, 0, 1, .06)); }
  box(s, raw(86), -.85, 2.2, -2.6, .62, .62, 1.3, .04); for (let i = 0; i < 6; i++) box(s, C.black, -1.165, 2.02 + i * .07, -2.6, .012, .03, 1.0, .003), s.fine.add(s.id);
  // 붐: 옆면이 살짝 꺾인 육각 단면 3단. 가운데 줄에 정점을 두지 않는다(택시등 판정)
  const p0 = [0, 2.78, -3.25], p3 = [0, 12.35, 4.05], at = t => p0.map((v, i) => v + (p3[i] - v) * t), dir = atan2(p3[1] - p0[1], p3[2] - p0[2]), L = hypot(p3[1] - p0[1], p3[2] - p0[2]);
  s.at(p0, [-dir, 0, 0], q => { const sec = (k, z) => [[-.26 * k, -.34 * k, z], [.26 * k, -.34 * k, z], [.31 * k, -.22 * k, z], [.31 * k, .30 * k, z], [.26 * k, .36 * k, z], [-.26 * k, .36 * k, z], [-.31 * k, .30 * k, z], [-.31 * k, -.22 * k, z]]; const seg = (k, a, b, c) => { loft(q, c, [sec(k, a), sec(k, b)], true, 20); loft(q, raw(80), [sec(k * 1.09, b - .16), sec(k * 1.09, b)], true, 20); }; seg(1, -.4, 5.2, YEL); seg(.86, 5.1, 8.6, YEL); seg(.73, 8.5, L - .1, YEL);
    for (const z of [1.2, 2.4, 3.6]) both(S => box(q, 0xd99a08, S * .315, 0, z, .02, .44, .05, .006)); both(S => prism(q, raw(80), [[L - .35, -.25], [L + .12, -.42], [L + .2, -.2], [L + .05, .3], [L - .35, .28]], 'x', S > 0 ? .26 : -.32, S > 0 ? .32 : -.26, .01)); cyl(q, raw(110), [-.25, -.28, L + .06], [.25, -.28, L + .06], .16, 12);
    // 붐 위 와이어와 받침, 옆 호스, 글자, 이음판의 닳은 기름때
    for (const x of [-.05, .05]) bar(q, raw(56), [x, .43, .3], [x * 2, .40, L - .1], .016); for (const [z, k] of [[.3, 1], [5.12, 1], [8.52, .86]]) box(q, raw(70), 0, .39 * k + .02, z, .24, .10, .08, .01); both(S => { bar(q, C.black, [S * .335, -.12, .2], [S * .335, -.12, 5.0], .035, .05); q.fine.add(q.id); const os = surface((a, y) => [S * .312, y, a], [S, 0, 0]); lettering(q, raw(30), surface((u, y) => [S * .312, y, S > 0 ? 4.6 - u : 1.6 + u], [S, 0, 0]), '25 TON', .3, .02, .26, .006); for (const [z, k] of [[5.22, .86], [8.62, .73]]) fade(q, surface((a, y) => [S * .312 * k, y, a], [S, 0, 0]), z, z + .7, -.18 * k, .26 * k, 0x8f7430, 0xb98a1c, .004); }); });
  // 기복 실린더, 줄, 갈고리
  { const a = [0, 2.0, -1.45], b = at(.36).map((v, i) => v + (i === 1 ? -.28 : i === 2 ? .2 : 0)), m = a.map((v, i) => v + (b[i] - v) * .55); cyl(s, dk, a, m, .15, 14); cyl(s, C.chrome, m, b, .09, 10); }
  const hz = 4.18; for (const x of [-.3, .3]) { tube(s, raw(80), [[x * .5, 12.0, hz], [x * .5, 5.5, hz]], .014, 5, 0); s.must.add(s.id); }
  both(S => { prism(s, YEL, roundPoly([[hz - .22, 4.75], [hz + .22, 4.75], [hz + .24, 5.5], [hz - .24, 5.5]], .08), 'x', S > 0 ? .10 : -.17, S > 0 ? .17 : -.10, .01); }); cyl(s, raw(70), [-.1, 5.25, hz], [.1, 5.25, hz], .2, 14); cyl(s, raw(110), [0, 4.55, hz], [0, 4.85, hz], .06, 10); tube(s, raw(60), [[0, 4.58, hz], [0, 4.42, hz], [0, 4.28, hz + .13], [0, 4.14, hz], [0, 4.22, hz - .14], [0, 4.32, hz - .14]], .04, 6, .08);
  both(S => mudflap(s, S, .93, .6, -3.7)); tailBar(s, -4.72, 1.18, { y: .66, lampY: .98 }); part(g, 'body', s); return [];
}

// 작업등: 검은 통에 둥근 렌즈, 앞을 본다
function worklamp(s, x, y, z, k = 1) { box(s, raw(26), x, y, z, .16 * k, .12 * k, .08, .015); const on = surface((a, b) => [a, b, z + .04], [0, 0, 1]); decal(s, C.black, on, rect(x - .075 * k, x + .075 * k, y - .055 * k, y + .055 * k), .003, 1); decal(s, C.lamp, on, circle(x, y, .044 * k, 10), .008, 1); }
// 6. 소형 굴착기: 고무 궤도, 배토판, 둥근 운전실, 휜 붐과 버킷
export function excavator(g, { part }) {
  const s = solid(), Y = 0xe8a70a, Y2 = 0xd0940a, dk = raw(44), st = raw(120);
  both(S => {
    // 궤도: 둥근 고리 단면 + 돌기, 안쪽 틀과 굴림바퀴
    const r = .27, L = .86, n = 10, loop = []; for (let i = 0; i <= n; i++) { const a = -PI / 2 + i / n * PI; loop.push([L + r * cos(a), .285 + r * sin(a)]); } for (let i = 0; i <= n; i++) { const a = PI / 2 + i / n * PI; loop.push([-L + r * cos(a), .285 + r * sin(a)]); }
    const x0 = .56, x1 = .90, lo = S > 0 ? x0 : -x1, hi = S > 0 ? x1 : -x0; prism(s, raw(30), loop, 'x', lo, hi, .012, [inset(loop, .045).reverse()], 40);
    const per = []; let acc = 0; for (let i = 0; i < loop.length; i++) { const a = loop[i], b = loop[(i + 1) % loop.length]; per.push([acc, a, b]); acc += hypot(b[0] - a[0], b[1] - a[1]); } const N = 46;
    for (let k = 0; k < N; k++) { const t = k / N * acc, e = per.findLast(v => v[0] <= t), l = hypot(e[2][0] - e[1][0], e[2][1] - e[1][1]) || 1, u = (t - e[0]) / l, dz = (e[2][0] - e[1][0]) / l, dy = (e[2][1] - e[1][1]) / l, z = e[1][0] + (e[2][0] - e[1][0]) * u, y = e[1][1] + (e[2][1] - e[1][1]) * u; bar(s, raw(26), [lo + .01, y - dz * .010, z + dy * .010], [hi - .01, y - dz * .010, z + dy * .010], .055, .032, [0, -dz, dy], .006); }
    const xm = S * .73; box(s, dk, xm, .30, 0, .16, .2, 1.5, .03); for (const z of [-L, L]) { lathe(s, z < 0 ? st : raw(90), [xm - .09, .285, z], [1, 0, 0], [[0, 0], [0, .215], [.05, .225], [.13, .225], [.18, .215], [.18, 0]], 18); both(e => lathe(s, Y, [xm + e * .088, .285, z], [e, 0, 0], [[0, .13], [.022, .12], [.03, .05], [.03, 0]], 14)); } for (const z of [-.45, -.15, .15, .45]) cyl(s, raw(80), [xm - .1, .13, z], [xm + .1, .13, z], .07, 12); cyl(s, raw(80), [xm - .07, .48, .1], [xm + .07, .48, .1], .045, 10); for (let i = 0; i < 11; i++) { const a = i / 11 * 2 * PI; box(s, st, xm, .285 + .235 * sin(a), -L + .235 * cos(a), .05, .045, .045, 0); } { const of = surface((z, y) => [xm + S * .081, y, z], [S, 0, 0]); splat(s, 0x8d8069, of, -.3, .27, .4, .07, 1, .004, raw(44)); splat(s, 0x85775f, of, .38, .26, .34, .06, 3, .004, raw(44)); }
  });
  box(s, dk, 0, .46, 0, 1.0, .22, .8, .05); both(S => bar(s, dk, [S * .4, .44, .1], [S * .62, .38, .42], .16, .14)); lathe(s, dk, [0, .56, -.05], [0, 1, 0], [[0, .42], [.04, .46], [.12, .46], [.14, .40], [.18, .40], [.18, 0]], 24);
  // 배토판: 오목하게 휜 판
  { const cur = lerp(0, 1, 6).map(t => [1.40 + .16 * (2 * t - 1) ** 2 - .04, .10 + .40 * t]), back = cur.map(([z, y]) => [z - .045, y]).reverse(); prism(s, Y, [...cur, ...back], 'x', -.95, .95, .008); box(s, STEEL, 0, .10, 1.55, 1.9, .07, .05, .01); { const ob = surface((x, y) => [x, y, 1.40 + .16 * (2 * (y - .10) / .40 - 1) ** 2 - .04], [0, 0, 1]); fade(s, ob, -.90, .90, .135, .215, 0x9d9484, 0xc0922a, .010); } both(S => { box(s, Y, S * .93, .3, 1.46, .04, .42, .22, .015); bar(s, Y, [S * .42, .32, 1.38], [S * .40, .40, .45], .1, .13); }); cyl(s, dk, [0, .5, .55], [0, .44, .9], .055, 12); cyl(s, C.chrome, [0, .44, .9], [0, .36, 1.34], .032, 10); }
  // 상부 회전체: 둥근 뒤 평형추, 엔진 덮개, 배기관
  const tail = Array.from({ length: 13 }, (_, i) => { const a = PI + i / 12 * PI; return [.88 * cos(a), -.10 + 1.02 * sin(a)]; });
  prism(s, Y, [[.88, .70], [.35, .86], [-.62, .86], [-.88, .70], ...tail], 'y', .74, .96, .03, [], 40); prism(s, raw(58), [[.88, -.12], [-.88, -.12], ...tail.slice(1, -1)], 'y', .96, 1.34, .05, [], 40); prism(s, Y, [[.84, -.12], [-.84, -.12], ...tail.slice(1, -1).map(([x, z]) => [x * .95, z * .96])], 'y', 1.34, 1.52, .06, [], 40);
  { const on = surface((a, y) => [.89 * cos(a), y, -.10 + 1.03 * sin(a)], a => [cos(a), 0, sin(a)]); for (let i = 0; i < 6; i++) line(s, C.void, on, lerp(4.35, 5.07, 6).map(a => [a, 1.03 + i * .045]), .02, .012); }
  { const ok = surface((a, y) => [-.868 * cos(a) * -1, y, -.10 + .985 * sin(a)], a => [cos(a), 0, sin(a)]); hazard(s, surface((u, y) => { const a = 4.712 - u; return [.88 * cos(a), y, -.10 + 1.02 * sin(a)]; }, u => [cos(4.712 - u), 0, sin(4.712 - u)]), -.5, .5, .79, .90, 9, .004); both(S => { const a = 4.712 + S * .62; s.at([.88 * cos(a), .85, -.10 + 1.02 * sin(a)], [0, S * -.62 + PI, 0], q => { box(q, C.black, 0, 0, .0, .16, .07, .03, 0); box(q, 0xb42a1a, 0, 0, .014, .13, .045, .02, 0); }); }); }
  box(s, Y, -.60, 1.12, .32, .52, .34, .8, .05); box(s, Y2, -.60, 1.31, .30, .44, .04, .66, .015); cyl(s, raw(60), [-.55, 1.5, -.55], [-.55, 1.78, -.55], .04, 12); tube(s, raw(60), [[-.55, 1.74, -.55], [-.55, 1.84, -.55], [-.55, 1.88, -.65]], .035, 10, .05);
  // 운전실: 둥근 모서리 짙은 틀에 넓은 유리(앞 위아래, 문, 뒤 옆, 뒤), 지붕 앞 작업등 둘
  { const x0 = -.10, x1 = .86, fr = raw(30), zf = y => y < 1.35 ? .80 + (y - .96) * .154 : .86 - (y - 1.35) * .216, sec = roundPoly([[-.44, .96], [.80, .96], [.86, 1.35], [.62, 2.46], [-.44, 2.46]], [.05, .06, .1, .14, .12]); prism(s, fr, sec, 'x', x0, x1, .05, [], 45);
    const tint = { off: .006, rim: .022, trim: fr };
    for (const [x, S] of [[x1, 1], [x0, -1]]) { const on = surface((z, y) => [x, y, z], [S, 0, 0]), q = p => glazing(s, on, p, { ...tint, tone: glassTone(1.05, 2.4) });
      q(roundPoly([[.02, 1.56], [.755, 1.56], [.575, 2.37], [.02, 2.37]], .06)); q(roundPoly([[.02, 1.10], [.74, 1.10], [.775, 1.36], [.762, 1.50], [.02, 1.50]], .05)); q(rect(-.38, -.05, 1.56, 2.37, .06));
      if (S > 0) { const D = roundPoly([[-.015, 1.02], [.79, 1.02], [.83, 1.36], [.60, 2.42], [-.015, 2.42]], .06); bead(s, C.black, on, D, .014, .010); handle(s, S, x, 1.53, .10, .14); for (const y of [1.2, 2.25]) box(s, raw(60), x + .02, y, -.02, .04, .10, .05, .01); tube(s, raw(140), [on(-.10, 1.12, 0), on(-.10, 1.12, .07), on(-.10, 1.95, .07), on(-.10, 1.95, 0)], .014, 5, .04); } }
    const of = surface((x, y) => [x, y, zf(y)], [0, .1, 1]); glazing(s, of, rect(x0 + .055, x1 - .055, 1.44, 2.37, .07), { ...tint, tone: glassTone(1.05, 2.4) }); glazing(s, of, rect(x0 + .055, x1 - .055, 1.05, 1.32, .05), tint); wiper(s, of, .7, 1.46, .28, 2.1); const ob = surface((x, y) => [x, y, -.44], [0, 0, -1]); glazing(s, ob, rect(x0 + .08, x1 - .08, 1.6, 2.36, .07), tint);
    prism(s, Y, roundPoly([[x0 - .01, -.46], [x1 + .01, -.46], [x1 + .01, .66], [x0 - .01, .66]], .1), 'y', 2.46, 2.54, .035); for (const x of [.08, .68]) worklamp(s, x, 2.585, .60); lathe(s, C.black, [.38, 2.53, -.2], [0, 1, 0], [[0, 0], [0, .06], [.03, .06], [.03, .05, 0xe08a1e], [.10, .045, 0xe08a1e], [.115, 0, 0xe08a1e]], 10); tube(s, C.black, [[x1, 1.9, .72], [x1 + .12, 1.95, .8], [x1 + .12, 1.75, .8]], .01, 5, .03); box(s, C.black, x1 + .13, 1.85, .8, .13, .22, .05, .015); box(s, raw(150), x1 + .13, 1.85, .772, .10, .18, .006, 0); }
  // 붐, 암, 버킷: 옆에서 본 윤곽을 밀어낸 상자 구조
  const bx = -.34, plate2 = (c, pts, w, b = .02) => prism(s, c, pts, 'x', bx - w, bx + w, b, [], 30);
  both(S => prism(s, dk, [[.62, .84], [1.12, .92], [1.14, 1.24], [.98, 1.30], [.62, 1.2]], 'x', bx + (S > 0 ? .10 : -.17), bx + (S > 0 ? .17 : -.10), .01));
  plate2(Y, roundPoly([[.90, 1.02], [1.12, 1.02], [1.36, 1.72], [1.78, 2.30], [2.42, 2.46], [2.42, 2.62], [1.66, 2.62], [1.12, 2.02]], [.05, .05, .2, .25, .06, .06, .25, .2], 4), .09);
  plate2(Y, roundPoly([[2.16, 2.66], [2.40, 2.72], [2.56, 2.46], [3.04, 1.18], [2.92, 1.12], [2.70, 1.40]], .06), .075);
  const pin = (z, y, r = .055, w = .12) => cyl(s, raw(90), [bx - w, y, z], [bx + w, y, z], r, 14), ram = (a, b, r = .05) => { const m = [a[0] + (b[0] - a[0]) * .56, a[1] + (b[1] - a[1]) * .56]; cyl(s, dk, [bx, a[1], a[0]], [bx, m[1], m[0]], r, 12); cyl(s, C.chrome, [bx, m[1], m[0]], [bx, b[1], b[0]], r * .58, 10); };
  pin(1.02, 1.12, .07, .18); pin(2.40, 2.54, .07); pin(2.98, 1.16, .05); pin(1.06, .98, .04, .14); ram([1.10, .98], [1.50, 1.80], .055); plate2(Y2, [[1.40, 1.66], [1.56, 1.70], [1.52, 1.94], [1.42, 1.9]], .11, .01); pin(1.50, 1.80, .04);
  { ram([1.52, 2.68], [2.24, 2.80], .05); plate2(Y2, [[1.42, 2.55], [1.62, 2.58], [1.56, 2.74], [1.46, 2.74]], .05, .008); ram([2.52, 2.62], [2.98, 1.62], .042); bar(s, dk, [bx - .1, 1.62, 2.98], [bx - .1, 1.42, 2.82], .03, .06); bar(s, dk, [bx + .1, 1.62, 2.98], [bx + .1, 1.42, 2.82], .03, .06); bar(s, dk, [bx, 1.62, 2.98], [bx, 1.18, 3.16], .08, .05); }
  { const outer = [[2.90, 1.22], [3.22, 1.24], [3.28, 1.02], [3.22, .74], [3.02, .56], [2.76, .54], [2.60, .66]], inn = inset(outer, -.03); s.next(35); const bw = .34, c = raw(56), wear = y => raw(Math.round(62 + 78 * max(0, min(1, (1.0 - y) / .42)) ** 1.5));
    const P = (p, x) => [bx + x, p[1], p[0]]; for (let i = 1; i < outer.length; i++) { const a = outer[i - 1], b = outer[i], ia = inn[i - 1], ib = inn[i]; s.quad([wear(a[1]), wear(a[1]), wear(b[1]), wear(b[1])], P(a, bw), P(a, -bw), P(b, -bw), P(b, bw)); s.quad(raw(96), P(ia, -bw), P(ia, bw), P(ib, bw), P(ib, -bw)); }
    both(S => prism(s, c, outer, 'x', bx + (S > 0 ? bw - .02 : -bw - .005), bx + (S > 0 ? bw + .005 : -bw + .02), .004)); for (let i = 0; i < 5; i++) { const x = bx + (i - 2) * .15; prism(s, STEEL, [[2.66, .56], [2.72, .68], [2.58, .74], [2.40, .755]], 'x', x - .04, x + .04, .008); } prism(s, STEEL, [[2.70, .55], [2.76, .60], [2.64, .72], [2.56, .70]], 'x', bx - bw - .015, bx + bw + .015, .008); both(S => { box(s, raw(118), bx + S * (bw + .012), .78, 2.66, .03, .20, .10, 0); for (const y of [.62, .72]) prism(s, raw(150), [[2.86, y], [3.20, y + .14], [3.20, y + .165], [2.86, y + .025]], 'x', bx + S * (bw + .009) - .004, bx + S * (bw + .009) + .004, 0); }); }
  for (const x of [-.18, .18]) bar(s, raw(70), [bx + x, .78, 3.245], [bx + x, 1.0, 3.285], .05, .02, [0, 0, 1]);
  worklamp(s, bx + .16, 2.22, 1.62, .9); box(s, dk, bx + .11, 2.22, 1.60, .06, .05, .05, 0);
  for (const S of [-1, 1]) { tube(s, C.black, [[bx + S * .10, 2.56, 2.30], [bx + S * .13, 2.72, 2.52], [bx + S * .12, 2.30, 2.70], [bx + S * .09, 1.95, 2.80]], .013, 5, .12); tube(s, C.black, [[bx + S * .12, 1.0, .80], [bx + S * .15, 1.35, .78], [bx + S * .13, 1.5, 1.08], [bx + S * .11, 1.62, 1.22]], .013, 5, .1); const os = surface((u, y) => [bx + S * .092, y, S > 0 ? 2.36 - u : 1.62 + u], [S, 0, 0]); lettering(s, raw(30), os, 'KO 35', .1, 2.50, .10, .004); for (const [z, y] of [[1.22, 1.45], [1.58, 2.18]]) { box(s, dk, bx + S * .095, y, z, .02, .08, .06, 0); } }
  for (const o of [-.05, .05]) tube(s, C.black, [[bx + o, 1.34, .95], [bx + o, 1.9, 1.08], [bx + o, 2.55, 1.5], [bx + o, 2.72, 1.9], [bx + o, 2.72, 2.35]], .014, 5, .15);
  part(g, 'body', s); return [];
}

// 7. 소방 펌프차 (제원 8.6 x 2.45 x 3.05 m): 두 줄 운전실, 알루미늄 셔터 7칸, 펌프 조작판, 사다리, 호스 릴
export function firetruck(g, spec, finish, { part }) {
  const tr = finish === 'tr', em = tr ? 0xcb1919 : 0xff2a2a, emB = em /* 119 경광등은 양쪽 다 빨강 */, RED = tr ? 0xc42008 : 0xc4170c, WH = raw(238), LOW = 0xb61c08, L = spec.length / 2, LL = L - .205, W = 1.225, R = .52;
  const REAR2 = -1.24 / LL; // 뒤 두 축 사이 1.3 m: 국내 6x4 차대의 흔한 값(추정). 바퀴 지름 1.04 m보다 넓어야 서로 닿지 않는다
  const s = solid(), r = solid(), b = solid(), za = .66 * LL, F = 4.18, zr = 1.72, yt = 2.52, belt = 1.62, yb = 1.10; g.userData.wheelContact = { front: za, rear: -.62 * LL, track: 2 * (W - .20) };
  const K = cabSkin({ W, F, zr, yb, yt, belt, rr: .09, c: .18, cr: .15, rake: .06, tumble: .03 }), D1 = [za - .42, za + .66, 1.16, yt - .17], D2 = [zr + .1, za - .5, 1.16, yt - .17], d = solid();
  cabShell(s, K, RED, { door: D1 }); cabin(s, K, 1.14, { seatY: 1.42, dash: 1.55, top: yt - .1 }); doorLeaf(d, K, D1, RED);
  const fp = roundPoly([[D1[0] + .07, belt + .04], [D1[1] - .30, belt + .04], [D1[1] - .06, belt - .10], [D1[1] - .13, yt - .26], [D1[0] + .07, yt - .26]], .06), bp = rect(D2[0] + .08, D2[1] - .07, belt + .04, yt - .26, .06), gt = { tone: skyTone(belt, yt - .2) };
  for (const S of [1, -1]) { const q = S > 0 ? d : s, on = K.side(S); glazing(q, on, fp, gt); glazing(s, on, bp, gt); handle(q, S, W, belt - .16, D1[0] + .2); handle(s, S, W, belt - .16, D2[0] + .2); for (const D of [D1, D2]) bead(s, 0x50100a, on, rect(D[0] - .006, D[1] + .006, D[2] - .006, D[3] + .006, .05), .014, .003);
    for (const D of [D1, D2]) line(D === D1 ? q : s, C.dark, on, [[D[0] + .02, 1.20], [D[1] - .02, 1.20]], .05, .005);
    line(s, WH, on, [[zr + .03, 1.36], [D2[0] - .02, 1.36]], .1, .004); line(s, WH, on, [[D2[0] + .02, 1.36], [D2[1] - .02, 1.36]], .1, .004); line(q, WH, on, [[D1[0] + .02, 1.36], [D1[1] - .02, 1.36]], .1, .004);
    for (const z of [D2[0] - .04, D1[0] - .045]) tube(s, C.chrome, [on(z, 1.5, 0), on(z, 1.5, .05), on(z, 2.2, .05), on(z, 2.2, 0)], .013, 6, .04); mirrorArm(s, S, K.w(2) + .005, 2.02, K.end(2) + .02, { out: .12, h: .6, w: .2, col: GLOSS }); }
  const on = K.front, half = K.w(2), wsP = roundPoly([[-half + .06, belt + .02], [half - .06, belt + .02], [half - .09, yt - .19], [-half + .09, yt - .19]], .1);
  decal(s, GLOSS, on, roundPoly([[-half + .02, belt - .07], [half - .02, belt - .07], [half - .05, yt - .155], [-half + .05, yt - .155]], [.05, .05, .12, .12]), .009, .06); glazing(s, on, wsP, { off: .014, cell: .08, rim: .02, trim: GLOSS, tone: skyTone(belt, yt - .2) }); wiper(s, on, .12, belt - .035, .88, belt + .10); wiper(s, on, -.72, belt - .035, .04, belt + .11); sunVisor(s, K, half - .07, yt - .085, .20, .10);
  const gw = .74, G = roundPoly([[-gw, 1.135], [gw, 1.135], [gw + .05, 1.47], [-gw - .05, 1.47]], .05); decal(s, GLOSS, on, G, .006, .12); bead(s, METAL, on, G, .026, .016); for (let i = 0; i < 4; i++) { const y = 1.185 + i * .08; grilleBar(s, GLOSS, on, gw - .05, y, .045, .035); grilleBar(s, METAL, on, gw - .06, y + .012, .013, .042); }
  both(S => { const q = [[.80, 1.36], [1.0, 1.36], [1.12, 1.36]].map(([x, y]) => [S * x, y]); line(s, WH, on, q, .1, .004); });
  // 튀어나온 크롬 범퍼와 전조등
  const B = bumper(s, { W: W + .005, F: L - .012, za, R, y0: .42, y1: .74, col: METAL, cr: .26 }), V = bumper(s, { W: W - .03, F: F + .02, za, R, y0: .31, y1: .44, col: GLOSS, plain: true }), U = bumper(s, { W: W - .015, F: F + .03, za, R, y0: .74, y1: 1.12, col: LOW });
  wrapLamp(s, U.wrap, W, .93, { u0: .58, u1: 1.2, r: .064 }); line(s, GLOSS, U.front, [[-.62, .77], [-.62, 1.10]], .012, .003); line(s, GLOSS, U.front, [[.62, .77], [.62, 1.10]], .012, .003);
  { const q = rect(-.52, .52, .50, .66, .03); decal(s, GLOSS, B.front, q, .005, .1); for (const y of [.54, .58, .62]) grilleBar(s, GLOSS, B.front, .50, y, .02, .02); } both(S => { decal(s, GLOSS, B.front, rect(.66, .86, .49, .67, .03).map(([x, y]) => [S * x, y]), .005); decal(s, STEEL, B.front, circle(S * .76, .58, .072, 12), .008, 1); decal(s, C.lamp, B.front, circle(S * .76, .58, .058, 12), .012, 1); }); plate(s, 0, .94, F + .05, 1, .5, .11, false);
  both(S => { const rr2 = R + .08, arc = lerp(0, 180, 14).map(t => [za + rr2 * cos(t * PI / 180), R + rr2 * sin(t * PI / 180)]); prism(s, C.black, [[za + rr2, .46], [U.zs + .02, .46], [U.zs + .02, yb + .02], [zr + .04, yb + .02], [zr + .04, .5], [za - rr2, .5], ...arc.slice(1, -1).reverse()], 'x', S > 0 ? W - .42 : -W + .008, S > 0 ? W - .008 : -W + .42, .012); fender(s, S, W - .02, W + .02, R, za, rr2 - .01, 8, 172, METAL, .035);
    for (const [z0, z1] of [[zr + .1, za - rr2 - .06]]) { box(s, STEEL, S * (W - .02), .66, (z0 + z1) / 2, .1, .03, z1 - z0, .008); decal(s, C.void, surface((z, y) => [S * (W - .007), y, z], [S, 0, 0]), rect(z0, z1, .70, 1.0, .03), .004); box(s, raw(150), S * (W - .02), .86, (z0 + z1) / 2, .07, .025, z1 - z0, .006); } });
  chassis(s, -LL + .1, F - .4); { cyl(s, C.dark, [-.8, R - .06, za], [.8, R - .06, za], .06, 10); const T = .30, xw = W - .20; both(S => { for (const [a, st, th] of [[.66, 'front', T], [REAR2, 'rear', .44], [-.62, 'rear', .44]]) wheel(s, S * xw, R, a * LL, th, S, st, { rim: raw(200) }); }); for (const a of [REAR2, -.62]) cyl(s, C.dark, [-.7, R, a * LL], [.7, R, a * LL], .09, 12); }
  // 장비 차체
  const z0 = -LL, z1 = zr - .07, y0 = 1.02, y1 = 2.62, zz = [REAR2 * LL, -.62 * LL], Bd = [], rA = R + .075, arc2 = (zc, a, bb) => lerp(a, bb, 8).map(t => [zc + rA * cos(t * PI / 180), R + rA * sin(t * PI / 180)]);
  both(S => { prism(s, LOW, [[z0 + .02, .52], [zz[1] - rA - .01, .52], ...arc2(zz[1], 180, 0), ...arc2(zz[0], 180, 0), [zz[0] + rA + .01, .52], [z1, .52], [z1, 1.17], [z0 + .02, 1.17]], 'x', S > 0 ? .2 : -W, S > 0 ? W : -.2, .012, [], 25); prism(s, RED, rect(z0 + .02, z1, 1.165, y1), 'x', S > 0 ? .2 : -W, S > 0 ? W : -.2, .012, [], 25);
    const os = surface((z, y) => [S * W, y, z], [S, 0, 0]), xs = [z0 + .14, -3.02, -1.98, -.80, .18, 1.02]; fender(s, S, W - .02, W + .015, R, zz[0], rA - .015, 0, 180, C.black, .03); fender(s, S, W - .02, W + .015, R, zz[1], rA - .015, 0, 180, C.black, .03);
    // 셔터: 알루미늄 살, 옆 레일, 아래 손잡이 봉
    for (let i = 1; i < xs.length; i++) shutter(s, S, W, xs[i - 1] + .05, xs[i] - .05, i === 1 || i === 2 || i === 3 ? 1.24 : 1.02, 2.36, raw(176));
    for (const [a, bb] of [[xs[3] + .20, xs[4] - .05], [xs[4] + .05, xs[5] - .05]]) { const q = rect(a, bb, .60, .94, .03); bead(s, 0x50100a, os, q, .012, .003); box(s, C.chrome, S * (W + .012), .86, (a + bb) / 2, .02, .05, .14, .008); }
    // 글자: 앞문 119, 옆 윗단 소방
    lettering(S > 0 ? d : s, WH, surface((u, y) => [S * W, y, S > 0 ? D1[1] - .12 - u : D1[0] + .14 + u], [S, 0, 0]), '119', .06, 1.42, .15, .008);
    // 펌프 조작판: 계기, 밸브 손잡이, 급수구
    const pz = 1.33; decal(s, raw(140), os, rect(1.08, 1.60, .62, 2.36, .02), .004, .5); bead(s, C.chrome, os, rect(1.08, 1.60, .62, 2.36, .02), .02, .012); for (const [dz, y, q] of [[-.13, 2.14, .075], [.12, 2.14, .075], [-.14, 1.94, .05], [0, 1.94, .05], [.14, 1.94, .05]]) { lathe(s, C.chrome, [S * (W + .004), y, pz + dz], [S, 0, 0], [[0, q], [.02, q], [.022, q * .86], [.012, q * .84, raw(236)], [.012, 0, raw(236)]], 16); bar(s, 0xc02010, [S * (W + .02), y, pz + dz], [S * (W + .02), y + q * .6, pz + dz + q * .3], .008, .006); }
    for (let i = 0; i < 3; i++) { box(s, raw(60), S * (W + .01), 1.74, pz - .15 + i * .15, .02, .05, .07, .004); cyl(s, [0xc02010, raw(40), 0x5060a8][i], [S * (W + .02), 1.74, pz - .15 + i * .15], [S * (W + .07), 1.70, pz - .15 + i * .15], .018, 8); } for (const [dz, y, q] of [[-.12, 1.36, .07], [.13, 1.36, .07], [0, 1.0, .11]]) { lathe(s, C.chrome, [S * W, y, pz + dz], [S, 0, 0], [[0, q * 1.2], [.02, q * 1.2], [.02, q], [.08, q], [.08, q * 1.12], [.12, q * 1.12], [.12, 0, raw(60)]], 18); both(e => box(s, C.chrome, S * (W + .1), y, pz + dz + e * q * 1.18, .03, .04, .03, .006)); }
    line(s, WH, os, [[z0 + .06, .975], [zz[1] - .5, .975]], .09, .004); for (let i = 0; i < 9; i++) if (i % 2 < 1) line(s, 0xe8c81a, os, [[z0 + .1 + i * .0, .56], [z0 + .3, .56]], .05, .005); line(s, 0xe8c81a, os, [[z0 + .06, 2.425], [z1 - .04, 2.425]], .03, .004); box(s, METAL, S * (W + .008), y1 - .02, (z0 + z1) / 2, .02, .05, z1 - z0 - .06, .006); lettering(s, WH, surface((u, y) => [S * W, y, S > 0 ? .55 - u : -1.6 + u], [S, 0, 0]), '119 소방', .3, 2.455, .125, .006); for (const z of [-3.6, -2.3, .9]) { box(s, C.black, S * (W + .006), 2.57, z, .016, .06, .2, .006); box(s, raw(228), S * (W + .014), 2.57, z, .014, .04, .16, .004); } mudflap(s, S, 1.0, .58, zz[1] - .72, .42); });
  prism(s, RED, rect(-W + .02, W - .02, z0 + .04, z1 - .02), 'y', y1 - .06, y1 + .01, .01); for (let i = 0; i < 11; i++) box(s, raw(168), 0, y1 + .012, z0 + .4 + i * .44, 2.2, .01, .36, .003); both(S => { box(s, RED, S * (W - .05), y1 + .06, (z0 + z1) / 2, .07, .14, z1 - z0 - .08, .015); });
  // 뒤: 셔터, 발판, 등, 사다리
  const ob = surface((x, y) => [x, y, z0 + .02], [0, 0, -1]); s.at([0, 0, z0 + .02], [0, PI / 2, 0], q => shutter(q, 1, 0, -.72, .72, 1.12, 2.30)); box(s, raw(150), 0, .47, z0 - .10, 2.3, .05, .3, .012); for (let i = 0; i < 9; i++) box(s, raw(120), -1.0 + i * .25, .50, z0 - .10, .12, .01, .22, .002); box(s, C.chrome, 0, .60, z0 - .03, 2.3, .12, .08, .015);
  both(S => { box(s, C.black, S * 1.02, 1.0, z0 - .0, .19, .62, .05, .02); box(s, C.red, S * 1.02, 1.17, z0 - .03, .145, .2, .03, .015); box(s, C.amber, S * 1.02, .97, z0 - .03, .145, .15, .03, .015); box(s, raw(226), S * 1.02, .80, z0 - .03, .145, .13, .03, .015); tube(s, C.chrome, [[S * .84, 1.0, z0 + .02], [S * .84, 1.0, z0 - .07], [S * .84, 2.2, z0 - .07], [S * .84, 2.2, z0 + .02]], .014, 6, .05); for (let i = 0; i < 4; i++) bar(s, 0xe8c81a, [S * (.14 + i * .2), .72, z0 + .008], [S * (.26 + i * .2), 1.02, z0 + .008], .07, .012, [0, 0, 1]); }); plate(s, 0, .85, z0 - .02, -1, .5, .11, false);
  // 지붕 사다리 받침과 2단 사다리, 호스 릴, 방수포
  const ly = 2.93; for (const [dy, hw, a, bb] of [[0, .36, -LL - .12, 1.35], [.085, .29, -LL + .25, 1.62]]) { both(S => { bar(s, raw(214), [S * hw, ly + dy, a], [S * hw, ly + dy, bb], .03, .075); }); for (let z = a + .12; z < bb; z += .3) cyl(s, raw(200), [-hw, ly + dy, z], [hw, ly + dy, z], .016, 8); }
  for (const z of [-3.4, -1.2, 1.0]) { box(s, raw(110), 0, 2.76, z, .9, .05, .08, .01); both(S => box(s, raw(110), S * .40, 2.83, z, .06, .14, .08, .01)); }
  both(S => { cyl(s, raw(210), [S * .80, 2.72, -3.3], [S * .80, 2.72, -.6], .06, 14); for (const z of [-3.1, -1.9, -.8]) box(s, C.black, S * .8, 2.70, z, .15, .13, .04, .02); });
  lathe(s, C.dark, [-.98, 2.80, .55], [1, 0, 0], [[0, 0], [0, .15], [.03, .15], [.03, .13, 0x9a2a18], [.33, .13, 0x9a2a18], [.33, .15], [.36, .15], [.36, 0]], 20); cyl(s, raw(90), [.85, 2.64, .7], [.85, 2.8, .7], .07, 12); cyl(s, RED, [.85, 2.84, .45], [.85, 2.88, 1.15], .05, 12); 
  // 뒤 난간의 말린 소방 호스와 관창
  both(S => { lathe(s, 0xe0d2a8, [S * .60, 2.70, -3.62], [S, 0, 0], [[-.05, .05], [-.05, .17], [.05, .17], [.05, .05]], 12); cyl(s, METAL, [S * .60 - .06, 2.70, -3.62], [S * .60 + .06, 2.70, -3.62], .05, 10); });
  // 경광등 막대와 뒤 경광등
  const lz = F - .62; box(s, C.black, 0, yt + .055, lz, 1.92, .045, .34, .02); both(S => { box(s, raw(60), S * .62, yt + .02, lz, .1, .08, .2, .01); const q = S < 0 ? r : b, e = S < 0 ? em : emB; for (const x of [.24, .55, .83]) lensBox(q, e, S * x, yt + .14, lz, x < .3 ? .27 : .29, .125, .28); for (const x of [.395, .69]) box(s, raw(40), S * x, yt + .135, lz, .02, .115, .24, 0); box(s, raw(120), S * .97, yt + .125, lz, .02, .09, .22, 0); lensBox(q, e, S * W * .8, y1 + .20, z0 + .12, .2, .14, .16); box(s, C.black, S * W * .8, y1 + .12, z0 + .12, .24, .03, .2, 0); }); box(s, raw(60), 0, yt + .14, lz, .16, .10, .24, .02); decal(s, GLOSS, surface((x, y) => [x, y, lz + .121], [0, 0, 1]), rect(-.06, .06, yt + .11, yt + .17), .003, 1);
  const door = part(g, 'door-0', d, [W, (D1[2] + D1[3]) / 2, D1[1]]); door.userData.side = 1; door.userData.mode = 'swing';
  part(g, 'body', s); part(g, 'em-red', r); part(g, 'em-blue', b);
  return [[-W * .5, .95, (F + zr) / 2 + .6], [W * .5, .95, (F + zr) / 2 + .6]];
}
// 경광등 칸: 세로 골이 진 렌즈 앞뒤 면, 어깨가 둥근 덮개
function lensBox(q, col, x, y, z, w, h, d) {
  const n = 4, D = d / 2, X = lerp(-w / 2, w / 2, n * 2), y0 = y - h / 2, y1 = y + h * .30, y2 = y + h / 2, rim = i => (i % 2 ? 0 : .014); q.next(20);
  for (const e of [-1, 1]) for (let i = 1; i < X.length; i++) { const P = (k, yy, o) => [x + X[k], yy, z + e * (D - o)], a = i - 1, v = [P(a, y0, rim(a)), P(i, y0, rim(i)), P(i, y1, rim(i)), P(a, y1, rim(a))], u = [v[3], v[2], P(i, y2, .05), P(a, y2, .05)]; for (const f of [v, u]) q.quad(col, ...(e > 0 ? f : [...f].reverse())); }
  const T = [[-w / 2, y2, D - .05], [w / 2, y2, D - .05], [w / 2, y2, -D + .05], [-w / 2, y2, -D + .05]].map(([a, b, c]) => [x + a, b, z + c]); q.quad(col, ...T);
  for (const S of [-1, 1]) { const p = [[y0, D - .014], [y0, -D + .014], [y1, -D + .014], [y2, -D + .05], [y2, D - .05], [y1, D - .014]].map(([b, c]) => [x + S * w / 2, b, z + c]); for (let i = 1; i < 5; i++) S > 0 ? q.tri(col, p[0], p[i], p[i + 1]) : q.tri(col, p[0], p[i + 1], p[i]); }
}
// 알루미늄 롤러 셔터: x = S*W 면, 살 사이 골이 파인 물결 단면
export function shutter(s, S, W, z0, z1, y0, y1, col = raw(196)) {
  const n = Math.round((y1 - y0) / .06), h = (y1 - y0) / n, P = (z, y, o) => [S * (W + o), y, z], q = (c, ...v) => S > 0 ? s.quad(c, ...v) : s.quad(c, ...v.reverse()); s.next(35); s.even.add(s.id); s.flat.add(s.id);
  for (let i = 0; i < n; i++) { const y = y0 + i * h; for (const [a, b, oa, ob, c] of [[0, .14, .004, .016, tone(col, .72)], [.14, .84, .016, .016, col], [.84, 1, .016, .004, tone(col, .85)]]) q(c, P(z1, y + a * h, oa), P(z0, y + a * h, oa), P(z0, y + b * h, ob), P(z1, y + b * h, ob)); }
  for (const z of [z0 - .015, z1 + .015]) box(s, raw(150), S * (W + .008), (y0 + y1) / 2, z, .04, y1 - y0 + .04, .035, .006); box(s, raw(150), S * (W + .01), y1 + .03, (z0 + z1) / 2, .045, .07, z1 - z0 + .06, .01); bar(s, raw(90), [S * (W + .035), y0 + .06, z0 + .06], [S * (W + .035), y0 + .06, z1 - .06], .02, .03);
}
