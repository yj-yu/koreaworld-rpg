// Global R&D Center, NHN Play Hub, Startup Campus, Korea Bio Park and Atec on mapped outlines (OpenStreetMap, ODbL; the Play Hub outline is traced).
// Heights and storeys are mapped except for the Play Hub (guessed from its shadow). Addresses come from the public list of lift buildings.
// Atec (dark stone, single windows and a few joined ones, glass foot, open frame on top), the Startup Campus (white walls with rows of narrow windows, an orange hall in front) and the
// bronze glass of Bio Park C were seen in the background of photographs of a neighbour (junglim.com). Roofs follow aerial photographs. All of them were looked at only.
// The walls of the Global R&D Center and the Play Hub, the back walls of all, levels, storey heights and entrances are estimates.
import { offset, along, fin, addBlob, GLASS } from '../../site.mjs';
import { shopfront } from '../../../lib/district/facades.mjs';
import { office, punched, uprights, roof } from '../../../lib/district/offices.mjs';
import { hull, plan, strips, patches, solarField } from './parts.mjs';

const rise = (a, ring, top) => top - a.groundSpan(ring)[1];
export const rnd = { lot: offset([[10886, 17726], [10874, 17734], [10874.5, 17741], [10885, 17752], [10899, 17762.5], [10921, 17777], [10942, 17793.5], [10958, 17804.5], [11012, 17816.5], [11019, 17802], [11020, 17789], [10976, 17778.5], [10953, 17769], [10946, 17750], [10950, 17736.5], [10972, 17722], [10972.5, 17715], [10958, 17698.5], [10905, 17703.5], [10896.5, 17710.5], [10908, 17723.5]], 1.5), build(a) {
  const G = 50.6, main = plan([10928.1, 17737.4]), east = plan([10988.4, 17796.4]), court = plan([10941.1, 17733.7], .8), link = plan([10953.4, 17785.4]), low = plan([10888.3, 17743.1]);
  const look = { G, wall: 0xb4b8b8, glass: 0x41606f, band: 1.2, out: .5, box: 0xa3afb3 }, six = G + 5 + 5 * 3.9;
  const top = strips(a, main, { ...look, floors: 6, h: 3.9, next: [[court, six], [link, six], [low, G + 9]], masses: [[[10897.5, 17710.8], [10905, 17704.8], [10935, 17700.2], [10957, 17699.4], [10971.6, 17717], [10969.9, 17722.2], [10910, 17725.5]], [[10891, 17729], [10895.6, 17745.2], [10920.9, 17776.1], [10932.9, 17740.6], [10918.5, 17726]], [[10920.9, 17776.1], [10941.8, 17792.4], [10950.6, 17776], [10946.7, 17761.4], [10932.9, 17740.6]]] });
  strips(a, east, { ...look, floors: 6, h: 3.9, next: [[link, six]], core: [[10975, 17789], [10972, 17800], [11000, 17805], [11003, 17794]], masses: [[[10960.3, 17784], [10958.2, 17803.7], [11012, 17815.4], [11018.4, 17802.1], [11019.3, 17792], [11017, 17788.1], [10963.5, 17776.2]]] });
  patches(a, top, [[0x74834f, [[10922, 17724.6], [10960, 17721.6], [10968.5, 17720.5], [10969, 17714], [10945, 17716.5], [10924, 17719.5]]], [0x74834f, [[10920, 17730.5], [10932, 17742], [10945.5, 17763], [10948, 17771], [10940, 17769], [10928, 17751], [10914, 17731]]],
    [0xd9dad6, [[10903, 17710], [10920, 17704.5], [10953, 17702], [10962, 17707], [10962, 17712.5], [10925, 17717], [10910, 17719]], 1.6], [0xd9dad6, [[10896, 17733], [10910, 17731.5], [10925, 17752], [10942, 17775], [10939, 17786], [10922, 17772], [10904, 17752]], 1.6]]);
  // Glass halls between the wings.
  const clear = (ring, next, masses) => {
    const lo = a.groundSpan(ring)[0] - 2; a.walls(ring, e => { const m = e.p(e.len / 2, 0), p = [m[0] + a.X, m[2] + a.Z]; if (next.some(r => r.some((q, i) => { const s = r[(i + 1) % r.length], t = Math.min(1, Math.max(0, ((p[0] - q[0]) * (s[0] - q[0]) + (p[1] - q[1]) * (s[1] - q[1])) / ((s[0] - q[0]) ** 2 + (s[1] - q[1]) ** 2))); return Math.hypot(p[0] - q[0] - (s[0] - q[0]) * t, p[1] - q[1] - (s[1] - q[1]) * t) < 1.4; }))) return; e.quad(a.b, 0, e.len, a.up(lo), a.up(six), 0, 0x6d909b, GLASS); fin(a.b, e, 0, e.len, a.up(six) - .6, a.up(six), 0, .3, 0xd9dcdc); for (let y = G + 5; y < six - 1; y += 3.9) e.quad(a.b, 0, e.len, a.up(y) - .08, a.up(y) + .08, .05, 0xc3cbcd); const n = Math.max(1, Math.round(e.len / 2.4)); for (let c = 0; c < n; c++) e.quad(a.b, c * e.len / n, c * e.len / n + .1, a.up(G), a.up(six), .06, 0xc3cbcd); });
    a.slab(ring, six, 0x8fa2a8); for (const m of masses) a.mass(hull(m), lo, six, 0x86a0a9);
  };
  clear(court, [main], [[[10919, 17726], [10931, 17739], [10947, 17740], [10967, 17723]], [[10931, 17739], [10945.6, 17758], [10944.4, 17751], [10947, 17740]]]);
  clear(link, [main, east], [[[10949.4, 17780.8], [10942.6, 17791.3], [10959.1, 17799.4], [10960.3, 17784], [10958.5, 17775], [10950, 17768]]]);
  strips(a, low, { ...look, lobby: 4.8, floors: 1, h: 4, next: [[main, 99]], floor: 0x74834f, masses: [[[10885, 17726.7], [10875, 17735], [10875.8, 17740.5], [10885.2, 17750.9], [10899.2, 17761.4], [10904.1, 17757.4], [10892.5, 17738], [10890.5, 17729]]] });
  return { h: rise(a, main, top) };
} };

const HUB = [[11037, 17804], [11018.7, 17828.9], [11068.1, 17863.5], [11080.2, 17847.3], [11073, 17831]];
export const hub = { lot: offset(HUB, 2), build(a) {
  const top = office(a, HUB, { base: 50, floors: 5, h: 4.2, lobby: 5.2, back: 1.2, skin: uprights, spec: { bay: 1.8, post: .22, out: .35, group: 1, band: .7, wall: 0xb4babd, glass: 0x4a6775 }, hex: 0xaab0b3, core: null });
  // Pale vaults in rows over most of the roof, machines and a dark field at the south end.
  const at = (u, v) => along(along(HUB[0], HUB[1], v), along([11073, 17831], [11055, 17854.3], v), u);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) patches(a, top + .9, [[0xe2dfc9, [at(.03 + i * .24, .05 + j * .31), at(.24 + i * .24, .05 + j * .31), at(.24 + i * .24, .32 + j * .31), at(.03 + i * .24, .32 + j * .31)], 1.3]]);
  solarField(a, top + .9, [[11073.5, 17838], [11077.5, 17847], [11068, 17860.5], [11059.5, 17855]], 5);
  return { h: rise(a, HUB, top + 1.2) };
} };

const KIDS = [[11396.1, 18004.1], [11397.5, 18013.5], [11399.5, 18015.6], [11415.1, 18015.6], [11418, 18013.7], [11418.1, 18000.7]];
export const startup = { lot: offset([[11228.5, 17936], [11248, 17957.5], [11268, 17957], [11261, 17969.5], [11272, 17986.5], [11287, 17976], [11301.6, 17973], [11314, 17978], [11333, 18001], [11346, 18009.5], [11363, 18017.5], [11385, 18017.5], [11385, 18002], [11339, 17967], [11326, 17948], [11339.5, 17929], [11331, 17900], [11328.5, 17896.8], [11302.8, 17899.3], [11276.7, 17905.8], [11247.4, 17920.7]], 1.2), build(a) {
  const G = 53, one = plan([11286.7, 17928]), mid = plan([11300.8, 17963.8], .8), three = plan([11352.2, 17994.9], .8), deck = G + 11.6;
  const top = strips(a, one, { G, floors: 7, h: 3.9, band: 1.7, out: .3, wall: 0xbcc0c1, glass: 0x36474f, fins: 1.9, finW: .75, floor: 0x9a8d7c, next: [[mid, deck]], core: [[11283, 17921], [11286, 17934], [11309, 17926], [11305, 17913]], box: 0xaeb8ba, masses: [[[11228.5, 17936], [11248, 17956.8], [11270, 17955.5], [11312.8, 17943.4], [11338.4, 17929.1], [11331, 17903], [11328.5, 17897.8], [11302.8, 17900.3], [11276.7, 17906.8], [11247.4, 17921.7]]] });
  solarField(a, top, [[11247, 17924], [11272, 17911], [11280, 17926], [11254, 17953]], 9); patches(a, top, [[0x4f7a92, [[11256, 17935], [11276, 17927], [11279, 17938], [11258, 17942]], .9, GLASS]]);
  solarField(a, top, [[11312, 17903], [11321, 17901.5], [11327, 17920], [11318, 17923]], 6);
  // Low orange hall between the two wings, a planted deck on its roof.
  strips(a, mid, { G: 51.6, lobby: 5, floors: 2, h: 3.9, band: 2.5, out: .4, wall: 0xb5613a, glass: 0x3e4d52, next: [[one, 99], [three, 99]], floor: 0x74834f, box: 0x9c5f42, masses: [[[11270, 17955.5], [11262.1, 17969.3], [11267, 17979.2], [11272.1, 17985.3], [11287, 17972.5], [11290, 17951]], [[11290, 17951], [11287, 17972.5], [11301.6, 17971.4], [11314.4, 17976.4], [11324.5, 17949.3], [11312.8, 17943.4]], [[11314.4, 17976.4], [11319.3, 17983.8], [11337.9, 17965.6], [11324.5, 17949.3]]] });
  for (const [x, z] of [[11279, 17966], [11296, 17959], [11312, 17958], [11321, 17968]]) addBlob(a.b, { x: x - a.X, y: a.up(deck + 1.5), z: z - a.Z, rx: 1.8, ry: 1.1, rz: 1.8, hex: 0x5f7a45, sub: 0, seed: x % 97 });
  const low = strips(a, three, { G: 53.4, floors: 4, h: 3.9, band: 1.7, out: .3, wall: 0xbcc0c1, glass: 0x36474f, fins: 1.9, finW: .75, floor: 0x8d877c, next: [[mid, deck]], box: 0xaeb8ba, masses: [[[11337, 17967.1], [11319.3, 17983.8], [11333.5, 18000.2], [11345.9, 18008.6], [11363.3, 18016.3], [11384.3, 18016.6], [11382.1, 18000.1]]] });
  // Landing pad and solar field on the south wing.
  solarField(a, low, [[11342, 17973], [11380, 18001], [11381, 18013], [11334, 17990]], 9); patches(a, low, [[0x5d9a77, [[11336.5, 17969.5], [11343, 17974.5], [11334, 17986.5], [11327.5, 17981.5]], .7]]);
  const c = a.at([11335.2, 17978]), y = a.up(low - .16), ringAt = (i, r) => [c[0] + r * Math.cos(i * Math.PI / 6), y, c[1] + r * Math.sin(i * Math.PI / 6)]; for (let i = 0; i < 12; i++) a.b.pushQuad(0, ringAt(i, 3), ringAt(i, 3.4), ringAt(i + 1, 3.4), ringAt(i + 1, 3), 0xe4e6e2, [0, 1, 0]);
  return { h: rise(a, one, top) };
} };
export const kids = { lot: offset(KIDS, 2), build(a) {
  const G = 56.4, lo = a.groundSpan(KIDS)[0] - 2; a.walls(KIDS, (e, i) => { if (e.len < 4) return e.quad(a.b, 0, e.len, a.up(lo), a.up(G + 8), 0, 0xe9e4d8); e.quad(a.b, 0, e.len, a.up(lo), a.up(G + .1), 0, 0xa9a59b); punched(a, e, { y0: G, floors: 2, h: 4, bay: 3, win: .6, tall: .6, wall: 0xe9e4d8, glass: 0x4a6470 }); for (let c = 0; c < e.len - 3; c += 6) e.quad(a.b, c + .6, c + 1.2, a.up(G), a.up(G + 8), .06, [0xd9a441, 0x6fa05a, 0xc8694a][(i + c / 6) % 3]); });
  roof(a, KIDS, G + 8, { hex: 0xe9e4d8, core: null }); a.mass(KIDS, lo, G + 9, 0xd9d4c8, { roof: G + 8 }); return { h: G + 9 - a.groundSpan(KIDS)[1] };
} };

const BRONZE = { wall: 0x7b726b, glass: 0x4f5458, band: 1.05, out: .16, floors: 8, h: 4.25, fins: 4.8, finW: .12, finHex: 0x5d5650, floor: 0x63a68c, box: 0x6e6964, line: 0x5d5650 };
export const bioA = { lot: offset([[11166.8, 17941.8], [11147.3, 17946.9], [11173.2, 17983], [11178, 17986.5], [11209, 17979.5], [11223.5, 17975.8], [11213, 17959.3], [11186, 17964]], 2), build(a) {
  const r = plan([11183.4, 17966.7]), top = strips(a, r, { ...BRONZE, G: 51.4, core: [[11189, 17968], [11187, 17978], [11208, 17973], [11204, 17965]], masses: [[[11166.8, 17941.8], [11147.3, 17946.9], [11173.2, 17983], [11178, 17985.8], [11185, 17964.9]], [[11185, 17964.9], [11178, 17985.8], [11223.5, 17975.5], [11213, 17959.3]]] });
  return { h: rise(a, r, top) };
} };
export const bioB = { lot: offset([[11209, 17981], [11187.4, 18002.5], [11198, 18017.5], [11226, 18006], [11232, 18014], [11211.5, 18029.2], [11218.8, 18040.3], [11252, 18019], [11254.5, 18012], [11235.9, 17985.7], [11228, 17976.5]], 1.5), build(a) {
  const r = plan([11224, 18008.3]), low = [[11209, 17979], [11213.6, 17990.4], [11228.4, 17984.2], [11233.2, 17984.1], [11227.5, 17974.2]];
  const top = strips(a, r, { ...BRONZE, G: 49.4, next: [[low, 58.6]], core: [[11231, 17990], [11224, 17994], [11240, 18016], [11247, 18012]], masses: [[[11228.4, 17984.2], [11187.4, 18002.5], [11198, 18017.5], [11228, 18004], [11235, 17985]], [[11228, 18004], [11234.7, 18013.9], [11253.4, 18013], [11235, 17985]], [[11234.7, 18013.9], [11211.5, 18029.2], [11218.8, 18040.3], [11252, 18018], [11253.6, 18013.1]]] });
  a.walls(low, (e, i) => { if (i === 0 || i === 3) shopfront(a, e, { low: 46, top: 58.6, lit: .5, wall: 0x7b726b }); }); a.slab(low, 58.6, 0x71824f); a.mass(hull(low), 46, 58.6, 0x6e6964);
  return { h: rise(a, r, top) };
} };
export const bioC = { lot: offset([[11231.3, 18044.5], [11214.6, 18055.8], [11224.4, 18078.8], [11229, 18086], [11237.3, 18090.2], [11277, 18090.3], [11276.7, 18070.4], [11246, 18070]], 1.8), build(a) {
  const r = plan([11244.3, 18073.8]), top = strips(a, r, { ...BRONZE, G: 47, core: [[11250, 18074], [11250, 18086], [11270, 18086], [11270, 18074]], masses: [[[11231.3, 18044.5], [11214.6, 18055.8], [11224.4, 18078.8], [11229, 18086], [11244, 18070]], [[11244, 18070], [11229, 18086], [11237.3, 18090.2], [11277, 18090.3], [11276.7, 18070.4]]] });
  return { h: rise(a, r, top) };
} };
const ATEC = [[11281, 18068.2], [11281, 18091.6], [11324.4, 18091.6], [11324.3, 18068.2]];
export const atec = { lot: offset(ATEC, 1.9), build(a) {
  const G = 46.5, STONE = 0x57504a, y0 = G + 8.6, H = 4.3;
  const skin = (b, e, o) => {
    punched(b, e, { ...o, floors: 8, bay: 2.9, win: .5, tall: .66, wall: STONE, glass: 0x6f938c, joint: 0x47413c });
    const n = Math.round(e.len / 2.9), w = e.len / n; // here and there two or three windows are one wide pane
    for (let f = 0; f < 8; f++) { const c = 1 + Math.floor(a.rnd() * (n - 3)); if (a.rnd() < .75) e.quad(a.b, (c + .25) * w, (c + 1.75) * w, a.up(y0 + f * H) + .81, a.up(y0 + f * H) + 3.64, .03, 0x7fa39b, GLASS); }
  };
  const top = office(a, ATEC, { base: G, floors: 8, h: H, lobby: 8.6, back: 1, skin, hex: STONE, soffit: 0x6b645d, core: null, solid: false, front: { wall: STONE } });
  // The walls go on one storey above the roof as an open frame, with a set back top floor behind it.
  a.walls(ATEC, e => { const n = Math.round(e.len / 5.8), w = e.len / n; for (let c = 0; c <= n; c++) { const s = Math.min(e.len - .7, Math.max(0, c * w - .35)); e.quad(a.b, s, s + .7, a.up(top), a.up(top + 4.2), 0, STONE); e.quad(a.b, s, s + .7, a.up(top), a.up(top + 4.2), -.7, 0x4a443f); } fin(a.b, e, 0, e.len, a.up(top + 3.4), a.up(top + 4.2), -.7, 0, STONE); });
  const back = [[11284, 18069.5], [11284, 18080], [11322, 18080], [11322, 18069.5]]; a.walls(back, e => e.quad(a.b, 0, e.len, a.up(top), a.up(top + 3.8), 0, 0x55686a, GLASS)); a.slab(back, top + 3.8, 0x8b8880); a.mass(back, top, top + 3.8, STONE, { box: false });
  a.mass(ATEC, a.groundSpan(ATEC)[0] - 2, top + 1.2, 0x5f5852);
  return { h: rise(a, ATEC, top + 4.2) };
} };
