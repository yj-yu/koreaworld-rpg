// Pangyo Seven Venture Valley 1, Pangyo-ro 228beon-gil 15: four offices of 10 storeys round a garden deck, 3 storeys below, 67,377 m2, 2009 (building register).
// Mapped outlines (OpenStreetMap, ODbL; the map calls two of them "Seven Venture Valley 2", but that is the lot south of here, number 17). Names, deck, paths and the
// oval openings follow the site plan of the register. After photographs seen earlier (data/pangyo-lots.json): ivory frames before clear glass, and warm grey panels in a shallow
// grid at NS Home Shopping. Roof gardens and white service blocks follow an aerial picture. Storey and deck height, stairs, wall details of the parts not seen and lights are estimates.
import { ShapeUtils, Vector2 } from 'three';
import { groundSpan, offset, addBlob } from '../../site.mjs';
import { office, ribbons } from '../../../lib/district/offices.mjs';
import { lattice, stairs, shopfront, rail, prism } from '../../../lib/district/facades.mjs';
import { machines, part, pergola, high } from './parts.mjs';

const H = 4.4, BASE = 45.1, IVORY = 0xd9d5c9, DECK = 50.4;
const frames = { bay: 2.8, post: .5, band: .7, out: .1, depth: .4, wall: IVORY, glass: 0x4a6b7c, sill: .5, lit: .08 };
/** Green roof with a white block and machines along one side; spots are [u0, u1, v0, v1] shares of the roof. */
function garden(a, r, top, { block, green, units, shade }) {
  const b = part(r, ...block); a.walls(b, e => e.quad(a.b, 0, e.len, a.up(top), a.up(top + 3.8), 0, 0xe6e6e2)); a.slab(b, top + 3.8, 0xeeeeec); a.mass(b, top, top + 3.8, 0xdddcd7, { wall: 10, open: true });
  a.slab(part(r, ...green), top + .1, 0x7c8450); machines(a, part(r, ...units), top, 4, { size: 2 }); pergola(a, part(r, ...shade), top + 1.6, 9, { w: .5, rim: .2, h: .15, hex: 0x5d6360 });
}
const tower = (ring, roofed, lot, spec = {}) => ({ lot, build(a) {
  const top = office(a, ring, { base: BASE, lobby: 5.3, floors: 9, h: H, back: 1.8, posts: 8.1, front: { lit: .3, bay: 3.6 }, skin: lattice, spec: { ...frames, ...spec }, hex: IVORY, soffit: 0xbdbab0, core: null });
  garden(a, roofed.r, top, roofed); return { h: high(a, ring, top + 1.2) };
} });
const box = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

export const three = tower([[10825, 18273.5], [10859, 18274], [10859, 18300], [10823, 18300]], { r: box(10825, 10858, 18275, 18299), block: [.42, .97, .03, .34], green: [.03, .97, .4, .84], units: [.04, .4, .1, .26], shade: [.02, .7, .88, .97] }, [[10820, 18270], [10861, 18270], [10861, 18302], [10820, 18303]]);
export const cs = tower(box(10903, 10927, 18316, 18354), { r: box(10904, 10926, 18317, 18353), block: [.03, .4, .04, .5], green: [.45, .97, .05, .9], units: [.05, .4, .6, .75], shade: [.45, .97, .92, .98] }, box(10900, 10931, 18313, 18364));
export const two = { lot: box(10834, 10890, 18324, 18366), build(a) {
  const out = tower(box(10837, 10883, 18326, 18354), { r: box(10838, 10882, 18327, 18353), block: [.36, .8, .04, .34], green: [.03, .97, .42, .84], units: [.03, .33, .1, .26], shade: [.02, .75, .88, .97] }).build(a);
  // Three low storeys along the street south of the two towers.
  for (const r of [box(10846, 10883, 18354.2, 18360.5), box(10903, 10928, 18354.2, 18361)]) { const t = office(a, r, { base: BASE - .6, lobby: 5, floors: 1, h: 4.4, back: .8, skin: lattice, spec: frames, hex: IVORY, core: null }); a.slab(offset(r, -.6), t + .1, 0x7c8450); }
  return out;
} };

export const ns = { lot: [[10863, 18246], [10931, 18246], [10931, 18304], [10900, 18304], [10900, 18366], [10888, 18366], [10888, 18323], [10865, 18323], [10865, 18302], [10862, 18302]], build(a) {
  const R = [[10888, 18249], [10927, 18249], [10927, 18275], [10922, 18275], [10922, 18286], [10926, 18286], [10926, 18300], [10888, 18300]], WARM = 0xb1aca2, lo = groundSpan(R)[0] - 2;
  const top = office(a, R, { base: BASE, lobby: 5.6, floors: 9, h: H, back: 1.6, posts: 8.4, front: { lit: .3, bay: 3.6 }, solid: false, skin: lattice, spec: { bay: 3, post: .66, band: .95, out: .06, depth: .22, wall: WARM, glass: 0x43565f, lit: .08 }, hex: 0xc4c0b7, soffit: 0x9b978e, core: null });
  a.mass(box(10888, 10927, 18249, 18300), lo, top + 1.2, 0x9c988f);
  const r = box(10889, 10926, 18250, 18299); garden(a, r, top, { r, block: [.2, .7, .5, .7], green: [.04, .96, .74, .92], units: [.05, .6, .3, .42], shade: [.03, .97, .94, .98] });
  machines(a, part(r, .08, .4, .06, .22), top, 2, { size: 5, h: 2.4 }); pergola(a, part(r, .45, .96, .04, .24), top + 1.6, 2, { hex: 0xc4c0b7 });
  const wing = office(a, box(10880, 10887.8, 18249, 18268), { base: BASE, lobby: 5.2, floors: 2, h: 4.6, back: .5, skin: ribbons, spec: { band: .35, out: .08, wall: 0x8f979a, glass: 0x4d6a78, lit: .25 }, hex: 0x9aa1a3, core: null });
  a.slab(box(10881, 10887, 18250, 18267), wing + .1, 0x8d938f);
  court(a); return { h: high(a, R, top + 1.2) };
} };

/** Garden deck between the four offices, one storey up, with two oval openings to the level below. */
function court(a) {
  const D = [[10859.2, 18274], [10880, 18274], [10880, 18268.2], [10887.8, 18268.2], [10887.8, 18300.2], [10902.8, 18300.2], [10902.8, 18354], [10883.2, 18354], [10883.2, 18325.8], [10869, 18325.8], [10869, 18300.2], [10859.2, 18300.2]], lo = groundSpan(D)[0] - 2;
  const oval = (x, z, rx, rz) => Array.from({ length: 10 }, (_, i) => [x + rx * Math.cos(i * Math.PI / 5), z + rz * Math.sin(i * Math.PI / 5)]), holes = [oval(10876.5, 18286, 3.6, 3), oval(10893.5, 18342, 3.6, 3.2)];
  a.slab(D, DECK, 0xb98b72, { holes });
  // Carry the two cuts in the slab through the landing surface. The
  // planting beds at the bottom of the openings belong to the lower level.
  const sides = [box(10859.2, 10887.8, 18274, 18289), box(10883.2, 10902.8, 18325.8, 18354)];
  const vectors = ring => ring.map(p => new Vector2(...p));
  sides.forEach((side, i) => {
    const pts = side.concat(holes[i]);
    for (const tri of ShapeUtils.triangulateShape(vectors(side), [vectors(holes[i])])) {
      a.cap(tri.map(j => pts[j]), DECK - .9, DECK);
    }
  });
  for (const h of holes) { a.slab(h, BASE + .1, 0x66794a); a.walls(h, e => { const at = s => e.p(s, a.up(DECK), 0); a.b.pushQuad(0, e.p(0, a.up(BASE), 0), at(0), at(e.len), e.p(e.len, a.up(BASE), 0), 0xc9c6bd, e.p(0, 0, -1).map((v, k) => v - e.p(0, 0, 0)[k])); rail(a, [at(0), at(e.len)], { gap: 3 }); }); }
  for (const [x0, x1, z0, z1] of [[10859.2, 10887.8, 18274, 18282.6], [10859.2, 10872.6, 18282.6, 18300.2], [10880.4, 10887.8, 18268.2, 18300.2], [10869, 10902.8, 18289.4, 18325.8], [10883.2, 10902.8, 18325.8, 18338.4], [10883.2, 10889.6, 18338.4, 18354], [10897.4, 10902.8, 18338.4, 18354], [10883.2, 10902.8, 18345.6, 18354]]) if (!(x1 === 10902.8 && z0 === 18289.4)) a.floor(box(x0, x1, z0, z1), DECK);
  a.floor(box(10869, 10887.8, 18289.4, 18325.8), DECK); a.floor(box(10887.8, 10902.8, 18300.2, 18325.8), DECK);
  // Open edges: north, west with a stair from the lane, east and south with a stair from the street.
  const side = (p, q, gap) => a.walls([p, q, [(p[0] + q[0]) / 2 + (q[1] - p[1]), (p[1] + q[1]) / 2 - (q[0] - p[0])]], (e, i) => {
    if (i) return; shopfront(a, e, { low: lo, top: DECK + .1, bay: 2.8, head: .8, wall: IVORY });
    for (const [s, t] of gap ? [[0, gap[0]], [gap[1], e.len]] : [[0, e.len]]) if (t - s > .4) rail(a, [e.p(s, a.up(DECK), -.2), e.p(t, a.up(DECK), -.2)]);
  });
  side([10880, 18274], [10859.2, 18274]); side([10880, 18268.4], [10880, 18274]); side([10859.2, 18300.2], [10869, 18300.2]); side([10869, 18325.8], [10883.2, 18325.8]); side([10902.8, 18316], [10902.8, 18300.2]); side([10883.2, 18354], [10902.8, 18354], [6.8, 12.8]); side([10869, 18300.2], [10869, 18325.8], [8, 14]);
  function podium(side, hole) {
    a.mass(side, lo, BASE + .1, 0x9d8f80, { box: false });
    const [[x0, z0], , [x1, z1]] = side;
    const xs = hole.map(p => p[0]), zs = hole.map(p => p[1]);
    // Keep straight shop walls at street level. The deck triangles
    // stop at the underside of the slab to avoid seams in the walls.
    for (const r of [box(x0, x1, z0, Math.min(...zs)), box(x0, x1, Math.max(...zs), z1),
      box(x0, Math.min(...xs), z0, z1), box(Math.max(...xs), x1, z0, z1)]) {
      a.mass(r, BASE + .1, DECK - .9, 0x9d8f80, { box: false, open: true });
    }
  }
  podium(sides[0], holes[0]);
  a.mass(box(10869, 10902.8, 18300.2, 18325.8), lo, DECK, 0x9d8f80);
  podium(sides[1], holes[1]);
  stairs(a, [10858.4, 18311.2], [10869, 18311.2], a.ground(10858.4, 18311.2), DECK, 5.4); stairs(a, [10893, 18364.4], [10893, 18354], a.ground(10893, 18364.4), DECK, 5.4);
  // Lawns along the winding path, a glass skylight.
  for (const [x, z, rx, rz] of [[10882.5, 18296, 4.4, 3.6], [10874.5, 18318, 4, 5.4], [10895.5, 18308, 5, 5], [10888, 18330, 3.2, 5.4]]) { a.slab(oval(x, z, rx, rz), DECK + .12, 0x6d8050); const [u, v] = a.at([x, z]); for (const [i, j] of [[-.4, .3], [.35, -.3]]) addBlob(a.b, { x: u + rx * i, y: a.up(DECK) + .7, z: v + rz * j, rx: 1.3, ry: 1, rz: 1.2, hex: 0x4f6a3a, sub: 0, seed: Math.round(x + i * 10) }); }
  const skylight = box(10884, 10888, 18311, 18315);
  prism(a, skylight, DECK, DECK + 1.1, 0x7f97a0, { roof: 0x9cb4bd });
  a.cap(skylight, DECK, DECK + 1.1);
}
