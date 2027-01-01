// The places of public/data/country/crafts.json: museums, craft villages and training centres outside Seoul where pots are fired, paper is lifted, cloth is woven
// and dyed, brass is forged, bamboo is split, and pastes and liquor ripen in jars.
// Every place has a middle and pieces, free ground for one thing each, found on the map of the game by scripts/bake-workshops-kr.mjs.
// A piece in the file is [role, metres east, metres south, direction in 256 steps as sculpt() turns +z].

/** What a piece of ground is for and its free radius in metres. +z of a piece is its front */
export const ROLES = [
  { id: 'board', r: 1 },      // name, craft, what is being done today
  { id: 'kiln', r: 7.5 },     // chambered climbing kiln under its roof
  { id: 'tunnel', r: 11.5 },  // long onggi kiln
  { id: 'wood', r: 2.2 },     // split pine for the kiln
  { id: 'wheel', r: 2.7 },    // potter's wheel under a small roof
  { id: 'ware', r: 2.2 },     // pots on boards and racks
  { id: 'jars', r: 3.4 },     // big raw jars drying
  { id: 'steamer', r: 2.4 },  // stalks of mulberry or hemp are steamed here
  { id: 'bark', r: 2.6 },     // fibre and bark hung over poles
  { id: 'vat', r: 4 },        // paper vat, screen and press
  { id: 'sheets', r: 2.4 },   // sheets brushed on boards to dry
  { id: 'dyevat', r: 3.2 },   // indigo jars under a roof
  { id: 'lines', r: 4.6 },    // dyed cloth in the wind
  { id: 'indigo', r: 3.6 },   // bed of indigo plants
  { id: 'loom', r: 3.2 },     // Korean floor loom in its hut
  { id: 'culms', r: 2.8 },    // cut bamboo leaning in its frame
  { id: 'weaver', r: 2.6 },   // platform where bamboo is split and woven
  { id: 'forge', r: 3.8 },    // hearth and anvil of the brass smiths
  { id: 'terrace', r: 6 },    // jars with pastes and soy sauce
  { id: 'meju', r: 2.4 },     // rack of hanging soybean blocks
  { id: 'still', r: 2.9 },    // cauldron and earthen still
  { id: 'brew', r: 2.9 },     // rice mat and fermenting jars
];
const STEPS = 256;
const TURN = Math.PI * 2;
export const radiusOf = Object.fromEntries(ROLES.map(r => [r.id, r.r]));

/** pieces: [{ role, x, z, yaw }] round the whole metres (x, z) */
export const encode = (pieces, x, z) => pieces.map(p => [p.role, Math.round(p.x) - x, Math.round(p.z) - z, Math.round((p.yaw % TURN + TURN) % TURN / TURN * STEPS) % STEPS]);

const decode = place => place.at.map(([role, u, v, turn]) => {
  const [x, z] = [place.x + u, place.z + v];
  return { id: `${role}${x},${z}`, role, r: radiusOf[role], x, z, yaw: turn / STEPS * TURN, seed: Math.abs(x * 31 + z), place };
});

/** near(x, z, r) answers the places whose ground comes within r metres, always the same objects, each with its pieces */
export function createPlaces({ places }) {
  return {
    all: places,
    near(x, z, r) {
      const out = [];
      for (const p of places) {
        if (Math.hypot(p.x - x, p.z - z) > r + p.wide) continue;
        p.pieces ||= decode(p);
        out.push(p);
      }
      return out;
    },
  };
}
