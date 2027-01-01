// Which ready-made pieces may hang on the wall of an ordinary building. The walls of the game already draw their own shop fronts (glass, doors,
//   boards and cloth awnings, bay by bay), and entrances where a building has one. A piece that stands in front of these without a door of its own
//   behind it reads as glued on (reported 2027-01). Used by trim-glued-fronts.mjs on the baked rows.
// host: null where no ordinary wall stands within reach, else { k: building kind, rise: metres from the ground to the roof edge, shop: has drawn shop fronts, yard: a school yard within 85 m, area: m2 }
// k: 1 apartment, 2 villa, 3 shop, 4 school, 5 place of worship, 6 workshop, 7 office
const TOWER_TOP = 5.45; // the brick of a villa stair entrance, TOWER in fit-stair-entries.mjs
export function frontFits(name, host) {
  const { k, rise, shop, yard, area } = host || {};
  switch (name) {
    // Five and a half metres wide, over bays of about 4.5 m: always across two shops, or over the windows of a home. The convenience stores
    //   with a name in the shop register have a bay, a board and a lit room of their own.
    case 'seoul-convenience-front': return false;
    // A terrace with posts and planters: over windows without a door, or a second awning before a shop
    case 'commercial-awning': return false;
    // public/props-ext/civic-fronts.js sets a glazed door under it, at buildings of these kinds without shop fronts. Flats have theirs at the
    //   stairs, a school beside its yard in the block with the clock (public/props/school-blocks.js).
    case 'building-glass-canopy': return !shop && (k === 7 && area >= 45 || k === 4 && area >= 110 && !yard || k === 3 && area >= 45 || k === 6 && rise >= 15 && area >= 45);
    // The hanok of the game are models with gates of their own. What is left are brick and plaster houses.
    case 'hanok-gate': return false;
    case 'villa-stair-entry': return !host || rise >= TOWER_TOP;
  }
  return true;
}
export const areaOf = P => { let a = 0; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) a += P[j] * P[i + 1] - P[i] * P[j + 1]; return Math.abs(a) / 2; };
