// Every kind of piece by its name in public/data/industry: how it is built, how high it stands and what the player bumps into.
import { maker, gallery } from './kit.js';
import { chimney, flare } from './stack.js';
import { goliath, jib, SILL } from './crane.js';
import { ship } from './ship.js';
import { dock, block, carrier, store as plates } from './yard.js';
import { column, sphere, tank, rack, furnace, reactor as cracker, cooler } from './refinery.js';
import { blast, coke, quench, sinter, pile, stacker, torpedo, store, shed } from './steel.js';
const { max } = Math;
// name: [builder, height over the ground, plan [width across, length along] in the piece's own axes]
export const KINDS = {
  stack: [
    chimney,
    a => a[0],
    a => {
      const r = (a[1] / 2 + 2) * 1.5;
      return [r * 2, r * 2];
    },
  ],
  flare: [flare, a => a[0], () => [12, 12]],
  goliath: [goliath, a => a[1], a => [a[0] + 14, a[1] * SILL * 2 + 8]],
  jib: [jib, a => a[0] + a[1] * 0.62, () => [12, 16]],
  dock: [dock, () => 2, a => [a[1] + 4, a[0] + 8]],
  ship: [ship, a => (a[4] ? a[3] - a[5] + (a[4] > 2 ? 32 : 4) : 3), a => [a[2], a[4] === 1 ? a[1] * 0.55 : a[1]]],
  block: [block, a => a[3] + 2, a => [a[2], a[1]]],
  carrier: [carrier, a => a[2] + 2, a => [a[0] * 1.5, a[1] * 1.05 + a[3]]],
  plates: [plates, () => 3, a => [a[1], a[0]]],
  column: [column, a => a[0], a => [a[1] + 3, a[1] + 3]],
  sphere: [sphere, a => a[0] + 3, a => [a[0], a[0]]],
  tank: [tank, a => a[1], a => [a[0], a[0]]],
  rack: [rack, a => 5 + a[1] * 3, a => [9, a[0]]],
  furnace: [furnace, a => a[0], () => [14, 21]],
  cracker: [cracker, a => a[0], () => [15, 18]],
  cooler: [cooler, () => 14, a => [15, a[0] * 13]],
  blast: [blast, a => a[0], () => [60, 90]],
  coke: [coke, () => 34, a => [30, a[0] + 32]],
  quench: [quench, a => a[0], () => [12, 16]],
  sinter: [sinter, a => a[0], () => [54, 76]],
  pile: [pile, a => a[2], a => [a[1], a[0]]],
  stacker: [stacker, () => 21, a => [8, 12 + a[1]]],
  torpedo: [torpedo, () => 5, a => [4, 100 + a[0]]],
  dome: [store, a => a[1], a => [a[0], a[0]]],
  shed: [shed, a => a[2], a => [a[1] + 2, a[0]]],
  gallery: [(S, [l, y0, y1], lod) => gallery(S, [0, y0, -l / 2], [0, y1, l / 2], lod), a => max(a[1], a[2]) + 4, a => [5, a[0]]],
};
/** Things a player walks through or under: no solid box. Hulls, tanks and the like stop him */
export const OPEN = new Set(['goliath', 'jib', 'rack', 'dock', 'gallery', 'carrier', 'stacker', 'torpedo']);
/** Pieces that stand in the sea: their foot is the drawn water. Filled by public/powersites/kinds.js, which also adds its kinds to the tables above */
export const AFLOAT = new Set();
/** What is dropped when the map of the running game has a building there that the plan did not know; tall and rare things stay */
export const LIGHT = new Set(['column', 'sphere', 'tank', 'rack', 'furnace', 'cracker', 'cooler', 'block', 'plates', 'pile', 'gallery']);
/** Triangles of a piece in its own axes; `runs` marks the moving parts */
export function sculptPiece(kind, args, lod) {
  const S = maker();
  KINDS[kind][0](S, args, lod);
  return S.end();
}
