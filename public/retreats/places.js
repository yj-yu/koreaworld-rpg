// The places of public/data/country/retreats.json: recreational forests, camp sites, hot spring towns and famous stands of trees outside Seoul.
// Every place has a middle and pieces: free ground for one thing each, found on the map of the game by scripts/bake-retreats.mjs.
// A piece is three whole numbers in the file: metres east and south of the middle, then its role and its direction in 256 steps, as sculpt() turns +z.
// For the roof of a bath house the last number holds its height in metres instead of a direction.
const STEPS = 256;
const TURN = Math.PI * 2;

/** What a piece of ground is for and its free radius in metres. The order is part of the file format */
export const ROLES = [
  { id: 'gate', r: 6 },      // over the road at the entrance; +z looks down the road
  { id: 'booth', r: 2.2 },   // where the fee is paid
  { id: 'board', r: 1 },     // name, opening hours, fee
  { id: 'barrier', r: 4 },   // across a forest road
  { id: 'cabin', r: 5 },     // 숲속의집
  { id: 'lodge', r: 9 },     // 휴양관
  { id: 'deck', r: 3.2 },    // camping platform
  { id: 'kitchen', r: 3.6 }, // roof over sinks
  { id: 'play', r: 7 },      // paddling pool
  { id: 'stand', r: 11 },    // group of the trees the place is known for
  { id: 'pitch', r: 4.5 },   // gravel pitch for a tent and a car
  { id: 'van', r: 4.5 },     // caravan that stays
  { id: 'bins', r: 1.6 },    // sorted waste
  { id: 'bath', r: 5 },      // foot bath
  { id: 'drain', r: .5 },    // manhole of the spring water main, in the road
  { id: 'vent', r: .5 },     // roof of a bath house
  { id: 'mark', r: 1 },      // sign of a hot spring on a pole
];
/** The file format for a list of roles like the one above: { roleOf, encode, createPlaces }. public/gardens uses it with roles of its own */
export function pieceFormat(ROLES) {
  const roleOf = id => ROLES.findIndex(r => r.id === id);

  /** pieces: [{ role, x, z, yaw, high }] round the whole metres (x, z) */
  const encode = (pieces, x, z) => pieces.flatMap(p => {
    const turn = p.role === 'vent' ? Math.min(STEPS - 1, Math.round(p.high)) : Math.round((p.yaw % TURN + TURN) % TURN / TURN * STEPS) % STEPS;
    return [Math.round(p.x) - x, Math.round(p.z) - z, roleOf(p.role) * STEPS + turn];
  });

  function decode(place) {
    const { x, z, at } = place;
    const out = [];
    const count = {};
    for (let i = 0; i < at.length; i += 3) {
      const { id: role, r } = ROLES[Math.floor(at[i + 2] / STEPS)];
      count[role] = (count[role] || 0) + 1;
      const [px, pz] = [x + at[i], z + at[i + 1]];
      out.push({ role, r, n: count[role] - 1, x: px, z: pz, yaw: at[i + 2] % STEPS / STEPS * TURN, high: at[i + 2] % STEPS, seed: Math.abs(px * 31 + pz), place });
    }
    return out;
  }

  /** near(x, z, r) answers the places whose middle comes within r metres, always the same objects, each with its pieces */
  function createPlaces({ places }) {
    return {
      all: places,
      near(x, z, r) {
        const out = [];
        for (const p of places) {
          if (Math.abs(p.x - x) > r + p.wide || Math.abs(p.z - z) > r + p.wide || Math.hypot(p.x - x, p.z - z) > r + p.wide) continue;
          p.pieces ||= decode(p);
          out.push(p);
        }
        return out;
      },
    };
  }
  return { roleOf, encode, createPlaces };
}
export const { roleOf, encode, createPlaces } = pieceFormat(ROLES);
