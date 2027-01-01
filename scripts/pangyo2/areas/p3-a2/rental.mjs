// Geumto A-2: 633 small rental homes (195 permanent, 438 national rental), homes ready in January 2027, built here as finished.
// The plan is not published. Blocks, turns and heights were read from roofs and shadows in eight Sentinel-2 images of October and November 2026
// (about 5 m and two storeys). Fronts, colours, levels, low buildings and the garden are estimated.
import { along, offset, plant, fin, addBlob, GLOW } from '../../site.mjs';
import { shopfront, stairs, solar } from '../../facades.mjs';
import { wings, smallFront, corridor, gable, roof, box, strip, court, patch, sunny } from '../p3-a3/homes.mjs';

const LOW = 68, HIGH = 73, H = 2.8, WALL = 0xe6e6e2, TONE = 0xb4b7b6, DARK = 0x565c61, ACCENT = [0x7fa08a, 0xc9a45c, 0x6f8fa6], LAWN = 0x66804a;
// Centre line, ground and storeys of each wing.
const BLOCKS = [
  { y: HIGH, line: [[9451, 17328], [9474, 17331.5], [9472, 17362]], floors: [9, 9] },
  { y: LOW, line: [[9494, 17367], [9508, 17337], [9530, 17332.5], [9549, 17331]], floors: [10, 10, 14] },
  { y: LOW, line: [[9579, 17323], [9620, 17285]], floors: [12] },
  { y: LOW, line: [[9606.5, 17336], [9638, 17306.5]], floors: [12] },
];
export const lot = [[9441, 17308], [9486, 17312], [9612, 17269], [9634, 17272], [9669, 17329], [9602, 17388], [9560, 17398], [9444, 17393]];
const COURT = [[9484, 17316], [9612, 17273], [9631, 17277], [9664, 17329], [9601, 17384], [9560, 17394], [9484, 17392]];
const UPPER = [[9445, 17312], [9484, 17316], [9484, 17392], [9447, 17388]];
export const trees = [];

function block(a, { y, line, floors }) {
  const rings = wings(line, 11.5), tops = floors.map(f => y + .8 + f * H);
  rings.forEach((ring, k) => {
    const top = tops[k], next = { 1: tops[k + 1], 3: tops[k - 1] };
    a.walls(ring, (e, i) => {
      const o = { y0: y + .8, floors: floors[k], h: H, wall: WALL, tone: TONE, accent: ACCENT }, by = next[i];
      if (by !== undefined) { if (by < top) e.quad(a.b, 0, e.len, a.up(by), a.up(top), 0, WALL); return; }
      e.quad(a.b, 0, e.len, a.up(y) - 1, a.up(y) + .8, .06, DARK);
      if (i === 1 || i === 3) return gable(a, e, { ...o, tone: ACCENT[(k + floors.length) % 3] });
      (sunny(e) ? smallFront : corridor)(a, e, o);
      if (sunny(e)) return;
      const s = e.len / 2 - 2, Y = a.up(y); e.quad(a.b, s, s + 4, Y, Y + 3, .16, 0x7d7663, GLOW); fin(a.b, e, s - .5, s + 4.5, Y + 3, Y + 3.4, 0, 2.2, DARK);
      for (const t of [s - .3, s + 4.1]) fin(a.b, e, t, t + .25, Y, Y + 3, 0, 2, DARK);
    });
    // The next wing hides the parapet between two roofs of the same height.
    roof(a, ring, top, WALL, { joint: [1, 3].filter(i => next[i] >= top) });
    const p = line[k], q = line[k + 1], c = strip(along(p, q, .42), along(p, q, .42 + 6 / Math.hypot(q[0] - p[0], q[1] - p[1])), 6); box(a, c, top, top + 3.6, 0xcfcfca, 0x9b9a95);
    // Keep the rounded outline just inside the six metre box.
    a.cap(offset(c, -.01), top, top + 3.6);
    solar(a, along(p, q, .08, 2.5), along(p, q, .36, 2.5), top + .2, { rows: 2, pitch: 3 }); const [x, z] = a.at(along(p, q, .75)); plant(a, x, z, a.up(top), 2.6, 2.6, 1.7);
    a.mass(ring, y - 3, top + 1.2, 0xd3d4d1, { wall: 1, roof: top });
  });
}
/** Low building with a glazed front: community rooms, day care, shops. */
function low(a, ring, y, h, fronts) {
  a.walls(ring, (e, i) => { if (fronts.includes(i)) shopfront(a, e, { low: y, top: y + h, o: 0, bay: 3.2, head: .7, wall: WALL }); else e.quad(a.b, 0, e.len, a.up(y), a.up(y + h), 0, TONE); });
  roof(a, ring, y + h, 0xf0f0ec, { h: .6, hex: 0xe9e9e4 }); a.mass(ring, y, y + h, 0xe2e2de);
}

export function build(a) {
  for (const t of BLOCKS) block(a, t);
  court(a, COURT, LOW, { skip: [6], open: [[3, 67, 79]] }); court(a, UPPER, HIGH, { open: [[1, 60, 65]] });
  stairs(a, [9497, 17378.5], [9484, 17378.5], LOW, HIGH, 4.6);
  low(a, [[9508, 17360], [9529, 17360], [9529, 17380], [9508, 17380]], LOW, 5, [0, 1]);
  low(a, strip([9628, 17346.5], [9652, 17326.5], 9.5), LOW, 4.6, [0, 2]);
  const car = strip([9581, 17352], [9592, 17344], 7); box(a, car, LOW, LOW + 2.9, 0x8f9698, 0x9ba7a6); a.mass(car, LOW, LOW + 2.9, 0x8f9698, { box: false }); // way down to the car park
  a.walls(car, (e, i) => { if (i === 3) e.quad(a.b, .5, e.len - .5, a.up(LOW) + .05, a.up(LOW) + 2.5, .04, 0x1c2023); });
  patch(a, [[9603, 17381], [9612, 17373.5], [9596, 17352], [9584, 17340], [9574, 17348], [9588, 17362]], LOW, 0x6d6f70);
  { // Way in from the lane, a short slope down to its level.
    const p = along(COURT[3], COURT[4], 73 / 83.6), out = along(COURT[3], COURT[4], 73 / 83.6, -5), lo = a.ground(...out) + .05, w = 6, l = Math.hypot(COURT[4][0] - COURT[3][0], COURT[4][1] - COURT[3][1]), t = [(COURT[4][0] - COURT[3][0]) / l * w, (COURT[4][1] - COURT[3][1]) / l * w];
    const v = ([x, z], k, y) => { const [m, n] = a.at([x + t[0] * k, z + t[1] * k]); return [m, a.up(y), n]; };
    a.b.pushQuad(0, v(p, -1, LOW), v(p, 1, LOW), v(out, 1, lo), v(out, -1, lo), 0x6d6f70, [0, 1, 0]); a.ramp(p, out, LOW, lo, w * 2);
    for (const k of [-1, 1]) a.b.pushQuad(0, v(p, k, LOW), v(out, k, lo), v(out, k, lo - 2), v(p, k, LOW - 2), 0x9a968d, [t[0] * k, 0, t[1] * k]);
  }
  const green = (r, y) => patch(a, r, y, LAWN);
  green([[9518, 17342], [9516, 17357], [9546, 17357], [9546, 17341]], LOW); green([[9536, 17364], [9536, 17386], [9562, 17388], [9584, 17378], [9574, 17362]], LOW);
  green([[9590, 17325], [9596, 17331], [9630, 17299], [9625, 17293]], LOW); green([[9617, 17338], [9622, 17343], [9648, 17321], [9642, 17315]], LOW);
  green([[9566, 17314], [9572, 17318], [9608, 17284], [9606, 17280]], LOW); green([[9488, 17319], [9488, 17336], [9498, 17336], [9503, 17325], [9520, 17319]], LOW);
  green([[9449, 17342], [9450, 17378], [9462, 17380], [9463, 17342]], HIGH);
  // Playground with a coloured floor and a climbing frame.
  patch(a, [[9544, 17366], [9544, 17380], [9560, 17381], [9564, 17368]], LOW, 0xb87d5a, .07);
  for (const [x, z] of [[9549, 17371], [9553, 17371], [9549, 17374], [9553, 17374]]) box(a, [[x - .1, z - .1], [x + .1, z - .1], [x + .1, z + .1], [x - .1, z + .1]], LOW, LOW + 3, 0xd8a63c);
  box(a, [[9548.6, 17370.6], [9553.4, 17370.6], [9553.4, 17374.4], [9548.6, 17374.4]], LOW + 1.5, LOW + 1.65, 0x4f7fa3); box(a, [[9548.4, 17370.4], [9553.6, 17370.4], [9553.6, 17374.6], [9548.4, 17374.6]], LOW + 3, LOW + 3.2, 0x7fa08a);
  { const [u, v] = a.at([9553.4, 17372.5]), Y = a.up(LOW); a.b.pushQuad(0, [u, Y + 1.6, v - .5], [u + 3.2, Y + .1, v - .5], [u + 3.2, Y + .1, v + .5], [u, Y + 1.6, v + .5], 0xd8a63c, [.4, 1, 0]); }
  for (const [x, z, y] of [[9522, 17349, LOW], [9540, 17350, LOW], [9571, 17374, LOW], [9540, 17383, LOW], [9568, 17383, LOW], [9601, 17322, LOW], [9618, 17306, LOW], [9628, 17334, LOW], [9640, 17323, LOW], [9576, 17309, LOW], [9596, 17291, LOW], [9493, 17324, LOW], [9456, 17349, HIGH], [9456, 17364, HIGH], [9457, 17376, HIGH]]) trees.push([x, z, 5 + (x + z) % 3, 'zelk', y]);
  for (let i = 0; i < 20; i++) { const [x, z] = a.at([9486, 17320 + i * 2.7]); addBlob(a.d, { x, y: a.up(LOW) + .4, z, rx: .8, ry: .7, rz: 1.2, hex: 0x587043, sub: 0, seed: i + 1 }); }
  return { h: LOW + .8 + 14 * H + 3.6 - LOW };
}
