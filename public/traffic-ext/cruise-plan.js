// Measures of the large cruise ship (./cruise-ship.js draws and places it, ./cruise-hull.js the outside, ./cruise-rooms.js the inside).
// Size and order of the decks follow the largest class of ship that calls at Korean ports: 347.1 m long, 41.4 m wide in the hull, 49.4 m over the
// bridge wings, 8.8 m draught, 169,000 GT, 16 decks (sources: shipyard data sheet and public deck lists, see docs/ASSETS.md).
// Heights of the single decks, the exact place of every room and all furniture are estimates. No name, logo or livery of any company.
// Local axes as for every boat: +z bow, x across, y 0 at the water line, metres.
const { max, min, abs } = Math;
export const L = 347.1, HL = L / 2, HB = 20.7, DRAUGHT = 8.8, WING = 24.7;
/** floor height of every deck above the water, by deck number. Decks 7 to 13 are the balcony cabins, 2.8 m apart */
export const Y = { 3: 6.6, 4: 9.8, 5: 13.0, 6: 16.1, 7: 19.2, 8: 22.0, 9: 24.8, 10: 27.6, 11: 30.4, 12: 33.2, 13: 36.0, 14: 38.8, 15: 42.4 };
export const STEP = 2.8, CABINS = [7, 8, 9, 10, 11, 12, 13];
/** stair and lift lobbies: middle of each along the ship. They reach every deck from 3 to 15 */
export const CORES = [50, -80];
/** half length of a flight of stairs, half width of its casing */
export const FLIGHT = 2.5, CASE = 1.25;
/** boarding doors, both sides alike: side and ahead of the middle, height of the sill above the water, width. The deck inside is level with it */
export const DOORS = CORES.map(z => ({ x: HB, z, y: Y[3], w: 2.4 }));

const clamp = (v, a, b) => max(a, min(b, v));
export const stem = y => (y >= 0 ? 160 + 13.55 * clamp(y / 13, 0, 1) ** 0.9 : 160 - 1.2 * y / -DRAUGHT);
export const stern = y => -HL + (y < 3 ? (3 - y) * 0.9 : 0);
/** half breadth of the hull at height y, z ahead of the middle: straight sides, flared bow, round bilge */
export function halfAt(y, z) {
  const p = 1.7 + 1.5 * clamp(y / 13, 0, 1.1), z1 = stem(y), b = y < -3 ? Math.sqrt(max(0, 1 - ((-3 - y) / (DRAUGHT - 3)) ** 2 * 0.75)) : 1;
  const w = z <= 60 ? 1 : max(0, 1 - ((z - 60) / (z1 - 60)) ** p), a = z >= -150 ? 1 : 1 - 0.05 * ((-150 - z) / 24) ** 2;
  return HB * b * w * a;
}
/** rail of the hull above deck 5: 1.2 m bulwark round the bow */
export const railTop = z => Y[5] + 1.25 * clamp((z - 108) / 8, 0, 1);
/** half breadth of the house on decks 5 and 6, inside the open promenade */
export const HOUSE = { hw: 16.2, z0: -170, z1: 120 };
export const houseAt = z => (z <= 84 ? HOUSE.hw : HOUSE.hw * max(0, 1 - ((z - 84) / (HOUSE.z1 - 84)) ** 2.4));
/** cabin block, decks 7 to 13: straight sides to z 96, rounded front that steps back by RAKE a deck */
export const BLOCK = { hw: 20.6, wall: 18.9, z0: -160, z1: 96, front: 121, rake: 1.5 };
export const frontAt = (z, k) => { const f = BLOCK.front - BLOCK.rake * k; return z <= BLOCK.z1 ? BLOCK.hw : BLOCK.hw * max(0, 1 - ((z - BLOCK.z1) / (f - BLOCK.z1)) ** 2.6); };
/** outline of a curve hw(z) from z0 to its tip z1 as points of the +x side, denser towards the tip */
export const curve = (hw, z0, z1, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const z = z0 + (z1 - z0) * (1 - (1 - i / n) ** 1.9); return [i === n ? 0 : hw(z), z]; });
/** cabins with an open door: [side, middle along the ship]. The same ones on every deck from 7 to 13 */
export const PITCH = 3.2, OPEN = [[1, 33.6], [-1, 33.6], [1, -62.4], [-1, -62.4]];
/** decks 14 and 15: houses [z0, z1, half width], outdoor pool deck between them */
export const TOP = { dome: [66, 100, 17.6], fore: [38, 66, 17.6], indoor: [6, 38, 17.6], aftCore: [-92, -66, 17.6], buffet: [-156, -92, 17.6], ring: 12.4, court: [-134, -94, 13.5], funnel: [-64, -47, 5.2] };
/** the stair houses on deck 15 reach this far ahead of the middle of their lobby */
export const HUT = 6.4;
/** observation capsule: foot of the arm, length of the arm, angle at rest and raised (radians above the deck) */
export const ARM = { x: 0, y: 47.2, z: 4, len: 41, rest: 0.05, up: 1.2 };

/** closed ship for everything that only bumps into it (moving-solids.js) */
const slice = (y, z0, z1, low, top) => { const a = halfAt(y, z0), b = max(0.05, halfAt(y, z1)); return { low, top, pts: [[-a, z0], [a, z0], [b, z1], [-b, z1]] }; };
const box = (hw, z0, z1, low, top) => ({ low, top, pts: [[-hw, z0], [hw, z0], [hw, z1], [-hw, z1]] });
export const HULL_Z = [-173.5, -150, 60, 80, 98, 114, 128, 140, 151, 160, 167, 173];
export const CLOSED = [...HULL_Z.slice(1).map((z, i) => slice(z > 100 ? 9 : 6, HULL_Z[i], z, -9, Y[5])), box(16.2, -170, 104, 13, 19), box(20.6, -160, 100, 19, 38.8), box(14, 100, 116, 13, 38), box(WING, 104, 112, 33, 36.2),
  box(17.6, 6, 100, 38.8, 43.4), box(17.6, -156, -66, 38.8, 42.4), box(13.5, -134, -94, 42.4, 50), box(5.2, -64, -47, 38.8, 60)];
CLOSED.doors = DOORS;
/** which deck is at height y (the highest floor not above y + 0.6) */
export const deckAt = y => { let d = 3; for (const k in Y) if (Y[k] <= y + 0.6) d = +k; return d; };
export const near0 = v => abs(v) < 1e-6;
