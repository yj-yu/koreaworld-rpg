// Geumto A-3: four towers of 20 storeys, 317 homes of 84 m2 (public notice of June 2024). Under construction until early 2027, built here as finished.
// Known from the notice: 2 storeys below ground, homes by building and line, community rooms under 101 and 103, day care on the first floor of 104,
// the gate beside 101 and 102, steps west of 101 and east of 103, a sunken court north of 104, solar panels on every roof.
// Plan, place and turn of the towers: roofs and shadows in eight Sentinel-2 images of October and November 2026, about 5 m. Fronts, colours and levels are estimated.
import { along, offset, plant, fin, addBlob, GLASS, GLOW } from '../../site.mjs';
import { shopfront, stairs, solar, columns } from '../../facades.mjs';
import { wings, familyFront, familyBack, gable, roof, number, box, strip, court, patch, sunny } from './homes.mjs';

const LOW = 71.5, HIGH = 76.5, H = 2.85, FLOORS = 20, WALL = 0xe9e6df, TONE = 0xa39a8c, DARK = 0x5a5f63, BASE = 0xb5aa99, LAWN = 0x66804a;
const TOWERS = [
  { n: 101, y: LOW, line: [[9567, 17632.5], [9592.5, 17643.5], [9601.5, 17617.5]] },
  { n: 102, y: LOW, line: [[9632, 17631], [9657, 17649], [9672, 17632]] },
  { n: 103, y: LOW, line: [[9689, 17637], [9713.5, 17655.5], [9728, 17636]] },
  { n: 104, y: HIGH, line: [[9584, 17570], [9607, 17591], [9625, 17574]] },
];
// Site outline (OpenStreetMap contributors, ODbL), 4 m wider at the eastern corner to take in an old house of the map.
export const lot = [[9547.4, 17666.4], [9572, 17665], [9603, 17666], [9621, 17669], [9661, 17680], [9695, 17682], [9711, 17685], [9723.5, 17683], [9736, 17673.5], [9763, 17655], [9728, 17625], [9702.6, 17614.1], [9641.6, 17585.6], [9605.4, 17560.7], [9575.6, 17540.3], [9561.9, 17536.9], [9554.2, 17595.9]];
const COURT = [[9557, 17611], [9552, 17657], [9712, 17681], [9752, 17655], [9722, 17630], [9700, 17619], [9645, 17604]];
const UPPER = [[9561, 17562], [9557, 17611], [9645, 17604], [9641, 17591], [9604, 17566], [9572, 17547]];
export const trees = [];

function tower(a, { n, y, line }) {
  const top = y + .6 + FLOORS * H, rings = wings(line, 12);
  rings.forEach((ring, k) => {
    const joint = k ? 3 : 1;
    a.walls(ring, (e, i) => {
      if (i === joint) return;
      const o = { y0: y + .6, floors: FLOORS, h: H, units: 2, wall: WALL, tone: TONE };
      e.quad(a.b, 0, e.len, a.up(y) - 1, a.up(y) + .6, .05, DARK);
      if (i === 1 || i === 3) {
        gable(a, e, o); number(a, e, String(n), e.len * .29, top - 6, 2.9);
        return fin(a.b, e, 0, e.len, a.up(top) + 1.2, a.up(top) + 2.4, -1.2, .3, DARK);
      }
      (sunny(e) ? familyFront : familyBack)(a, e, o);
      // Stone cladding of the lowest three storeys, as a frame round the windows.
      for (let f = 0; f <= 3; f++) e.quad(a.b, 0, e.len, a.up(y + .6 + f * H) + (f < 3 ? .32 : -.25), a.up(y + .6 + f * H) + (f < 3 ? .62 : .1), .09, BASE);
      if (!sunny(e)) lobby(a, e, k ? 1.2 : e.len - 5.2, y, n === 104 && k);
    });
    roof(a, ring, top, WALL, { joint: [joint] });
    const [p, q] = k ? [line[1], line[2]] : [line[0], line[1]];
    solar(a, along(p, q, k ? .45 : .12, 3), along(p, q, k ? .88 : .55, 3), top + .2, { rows: 2, pitch: 3 });
    a.mass(ring, y - 3, top + 1.2, 0xd6d2ca, { wall: 1, roof: top });
  });
  // Lift and stair head at the elbow, under a pale frame.
  const c = strip(along(line[1], line[0], .16), along(line[1], line[2], .16), 6.4); box(a, c, top, top + 4.2, 0xc9c5bc, 0x9b9a95);
  const f = strip(along(line[1], line[0], .2, 0), along(line[1], line[2], .2, 0), 8.4); a.slab(f, top + 5, WALL); a.slab(f, top + 4.6, WALL, { down: true });
  a.walls(f, e => e.quad(a.b, 0, e.len, a.up(top) + 4.6, a.up(top) + 5, 0, WALL));
  a.cap(c, top, top + 4.2);
  // Stay on the slab when vertices round to centimetres.
  a.cap(offset(f, -.01), top + 4.6, top + 5);
  const [px, pz] = a.at(along(line[1], line[0], .33)); plant(a, px, pz, a.up(top), 2.4, 2.4, 1.8);
}
/** Entrance hall on the north side of a tower with a canopy. */
function lobby(a, e, s, y, care) {
  const Y = a.up(y); e.quad(a.b, s, s + 4, Y, Y + 3.1, .12, 0x7d7663, GLOW); fin(a.b, e, s - .5, s + 4.5, Y + 3.1, Y + 3.5, 0, 2.2, DARK);
  for (const t of [s - .3, s + 4.1]) fin(a.b, e, t, t + .25, Y, Y + 3.1, 0, 2, DARK);
  e.quad(a.d, s + 1.95, s + 2.05, Y, Y + 3.1, .16, DARK);
  if (care) { e.quad(a.b, s + 6, e.len - 1, Y + .3, Y + 2.7, .13, 0x50636c, GLASS); fin(a.b, e, s + 5.6, e.len - .6, Y + 2.7, Y + 3.1, 0, .9, 0xc98f3e); for (let t = s + 8; t < e.len - 1; t += 2) e.quad(a.d, t, t + .08, Y + .3, Y + 2.7, .17, DARK); }
}

export function build(a) {
  for (const t of TOWERS) tower(a, t);
  court(a, COURT, LOW, { skip: [6], open: [[1, 58, 76], [2, 26, 32]] });
  court(a, UPPER, HIGH, { open: [[1, 66, 71]] });
  // Community rooms show under tower 103, where the street falls away to the east.
  a.walls(COURT, (e, i) => {
    if (i === 1) shopfront(a, e, { s0: 112, s1: e.len - .5, low: LOW - 4.4, top: LOW - .5, o: .06, bay: 3.2, lit: .6 });
    if (i === 2) shopfront(a, e, { s0: .5, s1: 22, low: LOW - 4.4, top: LOW - .5, o: .06, bay: 3.2, lit: .6 });
    if (i === 2) shopfront(a, e, { s0: 33.5, s1: e.len - .8, low: LOW - 4.4, top: LOW - .5, o: .06, bay: 3.2, lit: .6 });
    if (i === 1) for (let s = 113; s < e.len; s += 9.6) fin(a.b, e, s, s + .5, a.up(LOW) - 6, a.up(LOW) - .2, 0, .5, BASE);
  });
  // Steps: up to 104, and down to the street east of 103.
  const S = along(COURT[2], COURT[3], 29 / 47.7, -1), foot = along(COURT[2], COURT[3], 29 / 47.7, -15), side = a.ground(...foot);
  stairs(a, foot, S, side, LOW, 5); stairs(a, [9626, 17619], [9625, 17606], LOW, HIGH, 4.4);
  // Gate, gatehouse and the way down to the car park, beside 101 and 102.
  const g = t => along(COURT[1], COURT[2], t / 161.8, 3), [p, q] = [g(58), g(75)];
  columns(a, [p, q], LOW, LOW + 5.2, .45, DARK); box(a, strip(p, q, 3), LOW + 5, LOW + 5.6, DARK); a.slab(strip(p, q, 3), LOW + 5, DARK, { down: true });
  const house = strip(g(65.4), g(67.6), 4); box(a, house, LOW, LOW + 2.8, WALL, DARK); a.mass(house, LOW, LOW + 2.8, 0xc9c5bc, { box: false });
  a.walls(house, e => e.quad(a.b, .3, e.len - .3, a.up(LOW) + 1, a.up(LOW) + 2.4, .03, 0x50636c, GLASS));
  const ramp = strip([9621, 17640], [9617, 17655], 7); box(a, ramp, LOW, LOW + 2.9, 0x8f9698, 0x9ba7a6); a.mass(ramp, LOW, LOW + 2.9, 0x8f9698, { box: false });
  a.walls(ramp, (e, i) => { if (i === 1) e.quad(a.b, .5, e.len - .5, a.up(LOW) + .05, a.up(LOW) + 2.5, .04, 0x1c2023); else if (i !== 3) e.quad(a.b, .4, e.len - .4, a.up(LOW) + .7, a.up(LOW) + 2.6, .04, 0x5d7480, GLASS); });
  // Shops beside the gate.
  const shop = strip(along(COURT[1], COURT[2], 38 / 161.8, 5), along(COURT[1], COURT[2], 55 / 161.8, 5), 7); box(a, shop, LOW, LOW + 4.4, WALL, 0xaaa79f); a.mass(shop, LOW, LOW + 4.4, 0xd6d2ca);
  a.walls(shop, (e, i) => { if (i !== 0) shopfront(a, e, { low: LOW, top: LOW + 4.1, o: .06, bay: 3.4 }); });
  // Lawns, paths and the two playgrounds near 102, 103 and 104.
  patch(a, [[9612, 17665], [9627, 17667.3], [9628, 17657], [9622, 17655.5], [9613.5, 17655.5]], LOW, 0x6d6f70); patch(a, [[9604, 17620], [9600, 17634], [9611, 17655], [9628, 17657], [9630, 17640], [9622, 17620]], LOW, 0x97928a);
  const green = (r, y) => patch(a, r, y, LAWN);
  green([[9558, 17614], [9556, 17628], [9584, 17638], [9590, 17618]], LOW); green([[9634, 17607], [9631, 17626], [9655, 17642], [9668, 17628], [9676, 17616]], LOW);
  green([[9680, 17618], [9688, 17630], [9712, 17648], [9722, 17634], [9700, 17622]], LOW); green([[9556, 17645], [9554.5, 17655.5], [9586, 17660], [9584, 17651]], LOW);
  green([[9668, 17652], [9676, 17672], [9708, 17677.5], [9704, 17661], [9688, 17648]], LOW); green([[9563, 17566], [9560, 17604], [9596, 17601], [9580, 17578]], HIGH); green([[9586, 17560], [9606, 17580], [9618, 17579], [9604, 17569]], HIGH);
  const play = (ring, y, [x, z], hex) => {
    patch(a, ring, y, hex, .07); const [u, v] = a.at([x, z]), Y = a.up(y);
    for (const [i, j] of [[-2, -1.5], [2, -1.5], [-2, 1.5], [2, 1.5]]) box(a, [[x + i - .1, z + j - .1], [x + i + .1, z + j - .1], [x + i + .1, z + j + .1], [x + i - .1, z + j + .1]], y, y + 3.2, 0xd8a63c);
    box(a, [[x - 2.4, z - 1.9], [x + 2.4, z - 1.9], [x + 2.4, z + 1.9], [x - 2.4, z + 1.9]], y + 1.5, y + 1.65, 0x4f7fa3); a.b.pushQuad(0, [u - 2.8, Y + 3.2, v - 2.2], [u, Y + 4.4, v - 2.2], [u, Y + 4.4, v + 2.2], [u - 2.8, Y + 3.2, v + 2.2], 0xc0622f, [-.4, 1, 0]); a.b.pushQuad(0, [u + 2.8, Y + 3.2, v - 2.2], [u, Y + 4.4, v - 2.2], [u, Y + 4.4, v + 2.2], [u + 2.8, Y + 3.2, v + 2.2], 0xc0622f, [.4, 1, 0]);
    a.b.pushQuad(0, [u + 2.4, Y + 1.6, v - .5], [u + 5.6, Y + .1, v - .5], [u + 5.6, Y + .1, v + .5], [u + 2.4, Y + 1.6, v + .5], 0xd8a63c, [.4, 1, 0]);
  };
  play([[9640, 17612], [9638, 17624], [9654, 17632], [9660, 17618]], LOW, [9647, 17621], 0xb87d5a); play([[9566, 17572], [9564, 17588], [9580, 17590], [9576, 17574]], HIGH, [9570, 17581], 0x7fa08a);
  for (const [x, z, y] of [[9560, 17619, LOW], [9575, 17620, LOW], [9560, 17651, LOW], [9574, 17655, LOW], [9666, 17621, LOW], [9684, 17621, LOW], [9708, 17630, LOW], [9678, 17660, LOW], [9692, 17668, LOW], [9732, 17660, LOW], [9566, 17598, HIGH], [9582, 17597, HIGH], [9594, 17566, HIGH], [9636, 17597, HIGH]]) trees.push([x, z, 6 + (x + z) % 3, 'zelk', y]);
  for (let i = 0; i < 26; i++) { const [x, z] = a.at(along([9560, 17613.5], [9620, 17609], i / 25)); addBlob(a.d, { x, y: a.up(LOW) + .4, z, rx: 1.2, ry: .7, rz: .8, hex: 0x587043, sub: 0, seed: i + 1 }); }
  return { h: HIGH + .6 + FLOORS * H + 5 - LOW };
}
