// Shapes of the Namsan cable car: both stations, two pylons, ropes (one mesh) and the cabin (two instances).
// Measures that no source gives are estimates (추정): cabin 2.6 x 4.8 x 2.5 m, its ivory and red paint, height and form of the pylons, the station halls.
import { HANG, GAP, rope } from './namsan-cable-rules.js';
const { hypot, atan2, max, min, ceil, sin, cos, PI } = Math;

export const HALL = { W: 5.9, dock: 12, edge: 9.4, tip: 15, roof: 7.4 }; // metres from the back wall towards the line
const F = '"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
const text = (c, s, x, y, px, color, w = 800, align = 'center') => { c.font = `${w} ${px}px ${F}`; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y); };
const fill = (c, w, h, color) => { c.fillStyle = color; c.fillRect(0, 0, w, h); };
const grain = (c, w, h, n, a) => { for (let i = 0; i < n; i++) { const v = (i * 7919 % 97) / 97; c.fillStyle = v > .5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; c.fillRect((i * 577 + i * i * 31) % w, (i * 911 + i * i * 17) % h, 1 + i % 3, 1 + i % 2); } };

export function sheet(Shape, THREE) {
  const s = new Shape(THREE, { w: 1024, h: 1024 }), C = {}, IN = '#64553d';
  const sign = ink => (c, w, h) => { fill(c, w, h, ink); text(c, '남산케이블카', w * .36, h * .52, h * .6, '#fff'); text(c, 'NAMSAN CABLE CAR', w * .8, h * .54, h * .2, '#ffe9d2', 700); };
  C.sign = s.cell(600, 84, sign('#9d1e17'), sign('#8e1c16'));
  C.fare = s.cell(256, 168, (c, w, h) => { fill(c, w, h, '#d8d4c8'); c.fillStyle = '#9d1e17'; c.fillRect(0, 0, w, 34); text(c, '이용 요금', w / 2, 18, 20, '#fff'); [['대인 왕복', '15,000원'], ['대인 편도', '12,000원'], ['소인 왕복', '11,500원'], ['소인 편도', '9,000원']].forEach(([a, b], i) => { text(c, a, 18, 54 + i * 23, 16, '#26231f', 600, 'left'); text(c, b, w - 18, 54 + i * 23, 16, '#26231f', 700, 'right'); }); text(c, '운행 10:00 ~ 23:00', w / 2, 151, 15, '#8a2019', 700); },
    (c, w, h) => { c.globalAlpha = .75; fill(c, w, h, '#d9d5c8'); c.fillStyle = '#9a231b'; c.fillRect(0, 0, w, 34); c.globalAlpha = 1; });
  C.end = s.cell(120, 84, (c, w, h) => { fill(c, w, h, '#c9c0a9'); c.fillStyle = '#9d1e17'; c.fillRect(0, h * .36, w, h * .3); c.fillStyle = '#6f6a60'; c.fillRect(0, h - 6, w, 6); for (const x of [.14, .86]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(w * x, h * .2, 7, 0, 7); c.fill(); } }, (c, w, h) => { fill(c, w, h, '#1b1512'); for (const x of [.14, .86]) { c.fillStyle = '#fff6dc'; c.beginPath(); c.arc(w * x, h * .2, 6, 0, 7); c.fill(); } });
  // side of the cabin: paint, the band with the name, the door in the middle
  C.side = s.cell(512, 110, (c, w, h) => { fill(c, w, h, '#c9c0a9'); c.fillStyle = '#9d1e17'; c.fillRect(0, h * .36, w, h * .3); c.fillStyle = '#6f6a60'; c.fillRect(0, h - 8, w, 8); text(c, '남산케이블카', w * .17, h * .515, 23, '#fff'); text(c, 'NAMSAN', w * .84, h * .515, 20, '#fff'); c.strokeStyle = '#5c574d'; c.lineWidth = 3; c.strokeRect(w * .36, -4, w * .28, h - 6); c.beginPath(); c.moveTo(w * .5, 0); c.lineTo(w * .5, h - 10); c.stroke(); grain(c, w, h, 160, .05); },
    (c, w, h) => { fill(c, w, h, '#1b1512'); c.fillStyle = '#3c0f0b'; c.fillRect(0, h * .36, w, h * .3); text(c, '남산케이블카', w * .17, h * .515, 23, '#c9b8a4'); });
  C.wall = s.cell(200, 200, (c, w, h) => { fill(c, w, h, '#968e7f'); grain(c, w, h, 900, .04); c.strokeStyle = '#6f685c'; c.lineWidth = 2; for (const x of [0, w / 2]) c.strokeRect(x, 0, w / 2, h / 2), c.strokeRect(x, h / 2, w / 2, h / 2); c.fillStyle = 'rgba(70,60,45,.09)'; for (let i = 0; i < 9; i++) c.fillRect((i * 47) % w, 0, 3 + i % 4, 30 + (i * 37) % 90); }, (c, w, h) => fill(c, w, h, '#0d0b08'));
  C.glass = s.cell(256, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7d929e'); g.addColorStop(.55, '#48595f'); g.addColorStop(1, '#2f3b41'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.13)'; c.beginPath(); c.moveTo(30, 0); c.lineTo(80, 0); c.lineTo(20, h); c.lineTo(-30, h); c.fill(); c.strokeStyle = '#aaa598'; c.lineWidth = 7; for (let i = 0; i < 4; i++) c.strokeRect(i * w / 4, 0, w / 4, h); },
    (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffe0a6'); g.addColorStop(1, '#8a6434'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = '#1a140c'; c.lineWidth = 7; for (let i = 0; i < 4; i++) c.strokeRect(i * w / 4, 0, w / 4, h); });
  C.ticket = s.cell(360, 128, (c, w, h) => { fill(c, w, h, '#968e7f'); c.fillStyle = '#2c3a42'; c.fillRect(20, 34, 230, 62); c.fillStyle = '#6f8794'; for (const x of [26, 102, 178]) c.fillRect(x, 40, 66, 50); c.fillStyle = '#f0ede4'; for (const x of [52, 128, 204]) { c.beginPath(); c.arc(x + 7, 80, 7, 0, 7); c.fill(); } c.fillStyle = '#9d1e17'; c.fillRect(20, 6, 230, 24); text(c, '매표소  TICKETS', 135, 19, 17, '#fff'); c.fillStyle = '#8d8778'; c.fillRect(14, 96, 242, 7); c.fillStyle = '#45535b'; c.fillRect(280, 22, 62, 106); c.strokeStyle = '#aaa598'; c.lineWidth = 4; c.strokeRect(280, 22, 62, 106); c.beginPath(); c.moveTo(311, 22); c.lineTo(311, h); c.stroke(); },
    (c, w, h) => { fill(c, w, h, '#1a150e'); c.fillStyle = '#ffdf9e'; for (const x of [26, 102, 178]) c.fillRect(x, 40, 66, 50); c.fillStyle = '#93211a'; c.fillRect(20, 6, 230, 24); text(c, '매표소  TICKETS', 135, 19, 17, '#fff'); c.fillStyle = '#c79c5c'; c.fillRect(284, 26, 25, 102); c.fillRect(313, 26, 25, 102); });
  C.floor = s.cell(128, 128, (c, w, h) => { fill(c, w, h, '#6c6a65'); grain(c, w, h, 700, .06); c.strokeStyle = '#55534e'; c.lineWidth = 2; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) c.strokeRect(i * 64, j * 64, 64, 64); }, (c, w, h) => fill(c, w, h, '#2a2115'));
  C.lamp = s.cell(128, 128, (c, w, h) => { fill(c, w, h, '#8f8a7d'); c.fillStyle = '#fffdf4'; c.fillRect(w * .42, 0, w * .16, h); c.strokeStyle = '#6f6a5f'; c.strokeRect(0, 0, w, h); }, (c, w, h) => { fill(c, w, h, '#4d3f27'); c.fillStyle = '#fff0cc'; c.fillRect(w * .42, 0, w * .16, h); });
  C.rubber = s.cell(64, 64, (c, w, h) => { fill(c, w, h, '#3a3b3d'); c.fillStyle = '#48494c'; for (let i = 0; i < 16; i++) { c.beginPath(); c.arc(8 + i % 4 * 16, 8 + (i >> 2) * 16, 4, 0, 7); c.fill(); } }, (c, w, h) => fill(c, w, h, '#2b2418'));
  C.inner = s.cell(64, 64, (c, w, h) => { fill(c, w, h, '#a8a08d'); c.fillStyle = '#7d7667'; c.fillRect(0, h - 10, w, 10); c.fillStyle = '#8f8878'; c.fillRect(0, 0, w, 4); }, (c, w, h) => fill(c, w, h, IN));
  C.frame = s.cell(16, 16, (c, w, h) => fill(c, w, h, '#b9b2a0'), (c, w, h) => fill(c, w, h, '#4a3f2c'));
  C.band = s.cell(16, 16, (c, w, h) => fill(c, w, h, '#b9b2a0'), (c, w, h) => fill(c, w, h, '#ffdfa2')); // light strip under the roof, so that the cabins show from the city at night
  C.steel = s.cell(16, 16, (c, w, h) => fill(c, w, h, '#b9b2a0')); // outdoors: stays dark at night
  C.stripe = s.cell(128, 16, (c, w, h) => { fill(c, w, h, '#e8b91c'); c.fillStyle = '#2b2a27'; for (let i = -1; i < 9; i++) { c.beginPath(); c.moveTo(i * 16, h); c.lineTo(i * 16 + 8, h); c.lineTo(i * 16 + 16, 0); c.lineTo(i * 16 + 8, 0); c.fill(); } }, (c, w, h) => fill(c, w, h, '#241c06'));
  C.red = s.cell(8, 8, (c, w, h) => fill(c, w, h, '#a8231c'), (c, w, h) => fill(c, w, h, '#ff2a1c'));
  C.gate = s.cell(200, 48, (c, w, h) => { fill(c, w, h, '#1f3f63'); text(c, '타는 곳  GATE', w / 2, h / 2 + 1, 24, '#fff'); }, (c, w, h) => { fill(c, w, h, '#16304d'); text(c, '타는 곳  GATE', w / 2, h / 2 + 1, 24, '#fff'); });
  return { s, C };
}

/** the cabin hangs from its own origin on the rope: floor at -HANG. x: across, z: along the line. Doors on both sides */
export function cabin(s, C) {
  const W = 1.3, L = 2.4, K = .5, Y = -HANG, sill = .92, head = 2.12, top = 2.5, T = .07;
  const ring = (w, l, k) => [[w, -l + k], [w, l - k], [w - k, l], [-w + k, l], [-w, l - k], [-w, -l + k], [-w + k, -l], [w - k, -l]], out = ring(W, L, K), inn = ring(W - T, L - T, K - .03);
  // a wall between two corners of the ring, seen from outside or from inside
  const face = (p, q, y0, y1, side, o) => { const nx = -(q[1] - p[1]), nz = q[0] - p[0], f = (nx * (p[0] + q[0]) + nz * (p[1] + q[1]) > 0) === side, [a, b] = f ? [p, q] : [q, p]; s.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], o); };
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8, p = out[i], q = out[j], a = inn[i], b = inn[j], long = i === 0 || i === 4;
    face(p, q, Y - .22, Y + sill, true, { cell: long ? C.side : C.end }); face(a, b, Y, Y + sill, false, { cell: C.inner });
    face(p, q, Y + head, Y + top, true, { cell: C.band, color: 0xf4efe2 }); face(a, b, Y + head, Y + top - .06, false, { cell: C.inner });
    // ledge and head of the window opening
    s.quad([a[0], Y + sill, a[1]], [b[0], Y + sill, b[1]], [q[0], Y + sill, q[1]], [p[0], Y + sill, p[1]], { cell: C.frame, color: 0x9a978f, normal: [0, 1, 0] });
    s.quad([p[0], Y + head, p[1]], [q[0], Y + head, q[1]], [b[0], Y + head, b[1]], [a[0], Y + head, a[1]], { cell: C.frame, color: 0x9a978f, normal: [0, -1, 0] });
    const n = long ? 4 : i === 2 || i === 6 ? 2 : 1; // posts: corners, both sides of the door, middle of the ends
    for (let k = 0; k < n; k++) { const f = k / n, x = p[0] + (q[0] - p[0]) * f, z = p[1] + (q[1] - p[1]) * f, g = 1 - T / 2 / hypot(x, z); s.box(x * g, Y + sill, z * g, k ? .06 : .09, head - sill, k ? .06 : .09, { cell: C.frame, color: k === 2 && long ? 0x8f8c84 : 0xffffff, skip: 'tb' }); }
    // rail to hold on to, a hand above the sill
    const c = ring(W - .2, L - .2, K - .06); if (i !== 0 && i !== 4) s.bar([c[i][0], Y + 1.02, c[i][1]], [c[j][0], Y + 1.02, c[j][1]], .018, { sides: 5, cell: C.frame, color: 0xd8c27a });
    else for (const [m, e] of [[0, .3], [.7, 1]]) s.bar([c[i][0], Y + 1.02, c[i][1] + (c[j][1] - c[i][1]) * m], [c[j][0], Y + 1.02, c[i][1] + (c[j][1] - c[i][1]) * e], .018, { sides: 5, cell: C.frame, color: 0xd8c27a });
  }
  const lid = (r, y, up, o) => { const v = r.map(([x, z]) => [x, y, z]), n = [0, up ? 1 : -1, 0]; for (const [a, b, c, d] of [[0, 1, 4, 5], [1, 2, 3, 4], [5, 6, 7, 0]]) { const q = [v[a], v[b], v[c], v[d]]; s.quad(...(up ? q.reverse() : q), { ...o, normal: n }); } };
  lid(inn, Y, true, { cell: C.rubber }); lid(out, Y - .22, false, { cell: C.steel, color: 0x55534e }); lid(inn, Y + top - .06, false, { cell: C.inner });
  for (const z of [-1.1, 1.1]) s.box(0, Y + top - .09, z, .34, .03, 1.7, { cell: C.lamp, skip: 't' });
  const crown = ring(W - .28, L - .3, K - .1); lid(crown, Y + top + .16, true, { cell: C.steel, color: 0xd9d4c6 });
  for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, p = out[i], q = out[j], a = crown[i], b = crown[j], f = -(q[1] - p[1]) * (p[0] + q[0]) + (q[0] - p[0]) * (p[1] + q[1]) > 0, v = [[p[0], Y + top, p[1]], [q[0], Y + top, q[1]], [b[0], Y + top + .16, b[1]], [a[0], Y + top + .16, a[1]]]; s.quad(...(f ? v : [v[1], v[0], v[3], v[2]]), { cell: C.steel, color: 0xe6e1d3 }); }
  // two bars with hand loops
  for (const x of [-.55, .55]) { s.bar([x, Y + 2.16, -1.9], [x, Y + 2.16, 1.9], .018, { sides: 5, cell: C.frame, color: 0xd6d6d6 }); for (const z of [-1.9, 0, 1.9]) s.bar([x, Y + 2.16, z], [x, Y + top - .06, z], .014, { sides: 4, cell: C.frame, color: 0xd6d6d6 }); for (let k = -3; k <= 3; k++) if (k) { s.box(x, Y + 1.98, k * .5, .012, .18, .03, { cell: C.frame, color: 0x3f4144 }); s.box(x, Y + 1.9, k * .5, .018, .08, .075, { cell: C.frame, color: 0xf2ead2 }); } }
  // hanger: one arm from the roof to the running gear, tilted to the middle slope of the line
  for (const z of [-.75, .75]) s.bar([0, Y + top + .1, z], [0, -.55, z * .16], .07, { cell: C.steel, color: 0x4e5a60 });
  for (const h of [1.1, 2.1]) s.bar([0, Y + top + h, -.75 + h * .19], [0, Y + top + h, .75 - h * .19], .04, { cell: C.steel, color: 0x4e5a60 });
  s.box(0, -.72, 0, .36, .3, .5, { cell: C.steel, color: 0x3c464b });
  const t = .24, at = (z, y) => [y * cos(t) + z * sin(t), z * cos(t) - y * sin(t)], bar = (x, z0, z1, y, r, color) => { const [a, b] = at(z0, y), [c, d] = at(z1, y); s.bar([x, a, b], [x, c, d], r, { cell: C.steel, color }); };
  for (const x of [-.36, .36]) { bar(x, -.95, .95, -.1, .07, 0x4e5a60); for (const z of [-.75, -.25, .25, .75]) { const [y, q] = at(z, .1); s.bar([x - .06, y, q], [x + .06, y, q], .15, { sides: 8, cell: C.steel, color: 0x2c3033 }); } }
  bar(0, -.6, .6, -.35, .08, 0x4e5a60); return s;
}

/** everything that stands still. w(s, l): metres along and to the left of the line to [x, z]. ends: the two halls, sup: rope supports */
export function* still(s, C, { w, yaw, ground, ends, sup, pylons }) {
  const { W, edge, tip, roof } = HALL, steel = 0x5d7168, dark = 0x3f4a48;
  for (const o of ends) {
    const { y, at, low } = o, B = (t, l, y0, dt, dl, h, m = {}) => { const [x, z] = at(t, l); s.box(x, y0, z, dl, h, dt, { yaw, ...m }); }, P = (t, l, h) => { const [x, z] = at(t, l); return [x, h, z]; };
    const line = o.dir > 0 ? 's' : 'n', back = o.dir > 0 ? 'n' : 's'; // faces towards the line and away from it
    B(edge / 2, 0, y - .5, edge, W * 2, .5, { cell: C.wall, top: C.floor, tile: 1.6, skip: '' });
    B((edge + tip) / 2, 0, y - .4, tip - edge, 3.3, .4, { cell: C.wall, top: C.floor, tile: 1.65, skip: '' });
    for (const l of [-1, 1]) { B(edge - .12, l * 3.7, y + .004, .24, 4.1, .012, { cell: C.stripe }); B((edge + tip) / 2, l * 1.53, y + .004, tip - edge, .24, .012, { cell: C.stripe }); }
    // columns down to the ground, the two at the tip carry the roof as well
    for (const l of [-W + .3, W - .3]) for (const t of [.4, edge - .5, tip - .7]) { const [x, z] = at(t, l), g = ground(x, z) - .6; s.box(x, g, z, .5, y - .5 - g + (t > edge ? 1 : 0), .5, { yaw, cell: C.wall, tile: 2, skip: 'tb' }); }
    if (!low) { const [x, z] = at(tip - 1, 0), g = ground(x, z) - .6; s.box(x, g, z, .6, y - .4 - g, .6, { yaw, cell: C.wall, tile: 2, skip: 'tb' }); }
    // side walls with a band of windows, open where the stairs come in
    for (const l of [-W, W]) {
      const spans = Math.sign(l) === o.side ? (o.gap[0] > .8 ? [[0, o.gap[0]], [o.gap[1], tip]] : [[o.gap[1], tip]]) : [[0, tip]];
      for (const [a, b] of spans) { const m = (a + b) / 2, d = b - a; B(m, l, y - .5, d, .2, 1.5, { cell: C.wall, tile: 1.9 }); B(m, l, y + 1, d, .12, 2.4, { cell: C.glass, tile: 4.8, tileY: 2.4, skip: 'tb' }); }
      B(tip / 2, l, y + 3.4, tip, .2, roof - 3.4, { cell: C.wall, tile: 1.9, skip: 't' });
      const [x, z] = at(tip / 2 + .6, l + Math.sign(l) * .16); s.box(x, y + 4.5, z, .1, 1.5, 10.6, { yaw, cell: C.sign, skip: 'bnst' + (l > 0 ? 'w' : 'e') });
    }
    yield;
    B(.1, 0, y, .2, W * 2 - .2, roof, { cell: C.wall, tile: 1.9, skip: 'tb' });
    B(.24, 0, y + .02, .08, 2, 2.2, { cell: C.glass, skip: 'bt' }); B(.26, 0, y + 2.5, .08, 2.6, .62, { cell: C.gate, skip: 'bt' }); B(.26, -3.6, y + 1.1, .08, 2.4, 1.58, { cell: C.fare });
    B(tip / 2 + .1, 0, y + roof, tip + .8, W * 2 + .8, .32, { cell: C.wall, tile: 3.2, skip: 'b' }); { const c = [[tip, W], [tip, -W], [0, -W], [0, W]].map(([t, l]) => P(t, l, y + roof - .01)); s.wall(...(o.dir > 0 ? c : c.reverse()), { cell: C.lamp, tile: 2.95, normal: [0, -1, 0] }); }
    B(tip - .1, 0, y + 6.75, .35, W * 2, roof - 6.75, { cell: C.wall, tile: 1.9 }); B(tip + .12, 0, y + 6.72, .08, 5.6, .8, { cell: C.sign, skip: 'btew' + back });
    // saddles, deflection wheels at the back wall
    for (const l of [-GAP, GAP]) { const p = P(1.1, l, y + HANG - .35); s.bar([p[0], p[1] - .12, p[2]], [p[0], p[1] + .12, p[2]], .62, { sides: 14, cell: C.red }); B(.6, l, y + HANG - .3, .9, 1.1, .5, { cell: C.steel, color: dark, skip: '' }); B(tip - .5, l, y + HANG - .2, .8, .9, .14, { cell: C.steel, color: dark, skip: '' }); for (const k of [-.4, .4]) { const a = P(tip - .5, l + k, y + HANG - .1), b = P(tip - .5, l + k, y + roof); s.bar(a, b, .05, { sides: 4, cell: C.steel, color: dark }); } }
    yield;
    // rails: platform edge and round the island
    const rail = (a, b, h0 = y, h1 = y) => { for (const h of [.55, 1.08]) s.bar(P(...a, h0 + h), P(...b, h1 + h), .026, { sides: 5, cell: C.steel, color: 0xb9bcbd }); const n = max(1, ceil(hypot(a[0] - b[0], a[1] - b[1]) / 1.5)); for (let i = 0; i <= n; i++) { const f = i / n, t = a[0] + (b[0] - a[0]) * f, l = a[1] + (b[1] - a[1]) * f, h = h0 + (h1 - h0) * f; s.bar(P(t, l, h), P(t, l, h + 1.08), .026, { sides: 4, cell: C.steel, color: 0xb9bcbd }); } };
    for (const l of [-1, 1]) { rail([edge - .1, l * 1.6], [edge - .1, l * (W - .2)]); rail([edge - .1, l * 1.6], [11, l * 1.6]); rail([13, l * 1.6], [tip - .1, l * 1.6]); }
    rail([tip - .1, -1.6], [tip - .1, 1.6]);
    yield;
    // stairs: treads between two stringers
    const { a, b, c, d } = o.stair, n = ceil((y - o.foot) / .17), rise = (y - o.foot) / n; // a, b: middle of the high and the low edge, c: half width [t, l], d: landing or null
    for (let i = 1; i < n; i++) { const f = (i - .5) / (n - 1), t = a[0] + (b[0] - a[0]) * f, l = a[1] + (b[1] - a[1]) * f, run = hypot(b[0] - a[0], b[1] - a[1]) / (n - 1), h = y - rise * i; if (c[0]) B(t, l, h - .16, c[0] * 2, run + .03, .16, { cell: C.wall, top: C.floor }); else B(t, l, h - .16, run + .03, c[1] * 2, .16, { cell: C.wall, top: C.floor }); }
    for (const k of [-1, 1]) { const p = [a[0] + c[0] * k, a[1] + c[1] * k], q = [b[0] + c[0] * k, b[1] + c[1] * k]; s.bar(P(...p, y - .2), P(...q, o.foot - .1), .09, { sides: 4, cell: C.steel, color: dark }); rail(p, q, y, o.foot); }
    if (d) { B(d[0], d[1], y - .3, d[2], d[3], .3, { cell: C.wall, top: C.floor, tile: 1.2, skip: '' }); rail([d[0] - d[2] / 2, W + .1], [d[0] - d[2] / 2, W + d[3]]); rail([d[0] - d[2] / 2, W + d[3]], [d[0] + d[2] / 2, W + d[3]]); const [x, z] = at(d[0] - d[2] / 2 + .2, W + d[3] - .2), g = ground(x, z) - .5; s.box(x, g, z, .3, y - .3 - g, .3, { yaw, cell: C.wall, skip: 'tb' }); }
    if (low) { // ticket office under the platform
      const [x, z] = at(4.4, .6), g = o.g - 1.2, h = y - .5 - g; s.box(x, g, z, 10.2, h, 8, { yaw, cell: C.wall, tile: 1.9, skip: 'tb' + line }); const q = (l, h) => P(8.4, l, h);
      s.quad(q(-4.5, g), q(5.7, g), q(5.7, o.g), q(-4.5, o.g), { cell: C.wall }); s.quad(q(-4.5, o.g), q(5.7, o.g), q(5.7, o.g + 3.4), q(-4.5, o.g + 3.4), { cell: C.ticket }); s.quad(q(-4.5, o.g + 3.4), q(5.7, o.g + 3.4), q(5.7, y - .5), q(-4.5, y - .5), { cell: C.wall });
      for (const l of [-2.6, 2.6]) B(8.95, l, y - .56, .5, 2.6, .05, { cell: C.lamp, skip: 't' });
    }
    yield;
  }
  // lattice pylons: wide feet, a slim neck between the passing cabins, one cross arm with a saddle on each side
  for (const [d, top] of pylons) {
    const [px, pz] = w(d, 0), neck = top - 8.5, half = h => { const f = min(1, max(0, (h - lo) / (neck - lo))); return 3.1 - 2.05 * f; };
    let lo = Infinity; for (const [i, j] of [[-3, -3], [3, -3], [3, 3], [-3, 3]]) { const p = w(d + i, j); lo = min(lo, ground(...p)); } lo -= .8;
    const V = (i, j, h) => { const r = half(h), p = w(d + i * r, j * r); return [p[0], h, p[1]]; }, ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]], lv = [lo]; for (let k = 1; k <= 5; k++) lv.push(lo + (neck - lo) * (1 - (1 - k / 5) ** 1.25 * 1)); lv.push(neck + 4, top - .9);
    for (const [i, j] of ring) { s.bar(V(i, j, lo), V(i, j, neck), .15, { cell: C.steel, color: steel, sides: 5 }); s.bar(V(i, j, neck), V(i, j, top - .9), .12, { cell: C.steel, color: steel, sides: 5 }); const p = V(i, j, lo); s.box(p[0], ground(p[0], p[2]) - .7, p[2], 1.1, 1.1, 1.1, { yaw, cell: C.wall }); }
    for (let k = 0; k < lv.length - 1; k++) for (let e = 0; e < 4; e++) { const p = ring[e], q = ring[(e + 1) % 4], O = { cell: C.steel, color: steel, sides: 3 }; s.bar(V(...p, lv[k]), V(...q, lv[k + 1]), .06, O); s.bar(V(...q, lv[k]), V(...p, lv[k + 1]), .06, O); s.bar(V(...p, lv[k + 1]), V(...q, lv[k + 1]), .06, O); }
    for (const e of [-.8, .8]) { const a = w(d + e, -GAP - 1), b = w(d + e, GAP + 1); s.box((a[0] + b[0]) / 2, top - .9, (a[1] + b[1]) / 2, GAP * 2 + 2, .5, .3, { yaw, cell: C.steel, color: steel, skip: '' }); }
    for (const l of [-GAP, GAP]) for (const k of [-.36, .36]) { const p = w(d, l + k * 1.0); s.box(p[0], top - .4, p[1], .16, .32, 2.6, { yaw, cell: C.steel, color: dark, skip: '' }); }
    s.box(px, top - .4, pz, 1.6, .1, 2.2, { yaw, cell: C.steel, color: dark, skip: '' }); s.bar([px, top - .3, pz], [px, top + 1.5, pz], .05, { cell: C.steel, color: steel }); s.box(px, top + 1.5, pz, .3, .35, .3, { cell: C.red });
    yield;
  }
  // ropes: two to run on and one to pull on each side
  const step = [], a = sup[0][0], b = sup.at(-1)[0]; for (let i = 1; i < sup.length; i++) { const L = sup[i][0] - sup[i - 1][0], n = L > 200 ? 15 : L > 40 ? 6 : 1; for (let k = 0; k < n; k++) step.push(sup[i - 1][0] + L * k / n); } step.push(b); void a;
  for (const l of [-GAP, GAP]) for (const [k, dy, r] of [[-.36, 0, .04], [.36, 0, .04], [0, -.35, .025]]) for (let i = 1; i < step.length; i++) { const p = w(step[i - 1], l + k), q = w(step[i], l + k); s.bar([p[0], rope(sup, step[i - 1]) + dy, p[1]], [q[0], rope(sup, step[i]) + dy, q[1]], r, { sides: 3, cell: C.steel, color: 0x33373a }); }
}
