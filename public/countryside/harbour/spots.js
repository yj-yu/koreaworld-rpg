// The places at the water side of public/data/country/harbours.json: how they are written down and which are near.
// A place is three whole numbers: metres east and south of the place before it, then in one number its
// direction to the sea (256 steps, as sculpt() turns +z), its flags and its county.
const STEPS = 256;
const TURN = Math.PI * 2;
const AREA = 1000; // metres: side of the squares the places are kept in

export const PORT = 1; // moored fishing boats beside it
export const OPEN = 2; // nothing but water ahead: it takes the waves
export const MOLE = 4; // water behind it as well: a breakwater or a spit
const FLAGS = 8;

/** spots: [{ x, z, yaw, flags, county }] -> { counties, at } */
export function encodeSpots(spots) {
  const at = [];
  const counties = [...new Set(spots.map(s => s.county))].sort();
  let px = 0;
  let pz = 0;
  for (const { x, z, yaw, flags, county } of spots) {
    const qx = Math.round(x);
    const qz = Math.round(z);
    const turn = Math.round((yaw % TURN + TURN) % TURN / TURN * STEPS) % STEPS;
    at.push(qx - px, qz - pz, (counties.indexOf(county) * FLAGS + flags) * STEPS + turn);
    px = qx;
    pz = qz;
  }
  return { counties, at };
}

/** near(x, z, r) answers the places within r metres: { x, z, yaw, port, open, mole, county }, always the same objects */
export function createSpots({ counties, at }) {
  const areas = new Map(); // "i,j" -> the numbers of its places, or the places once somebody has come near
  let x = 0;
  let z = 0;
  for (let i = 0; i < at.length; i += 3) {
    x += at[i];
    z += at[i + 1];
    const k = Math.floor(x / AREA) + ',' + Math.floor(z / AREA);
    if (!areas.has(k)) areas.set(k, { raw: [], list: null });
    areas.get(k).raw.push([x, z, at[i + 2]]);
  }
  const read = ([sx, sz, code]) => {
    const flags = Math.floor(code / STEPS) % FLAGS;
    return { x: sx, z: sz, yaw: code % STEPS / STEPS * TURN, port: !!(flags & PORT), open: !!(flags & OPEN), mole: !!(flags & MOLE), county: counties[Math.floor(code / STEPS / FLAGS)] };
  };
  const open = area => {
    area.list ||= area.raw.map(read);
    area.raw = null;
    return area.list;
  };
  return {
    count: at.length / 3,
    near(px, pz, r) {
      const out = [];
      for (let i = Math.floor((px - r) / AREA); i <= Math.floor((px + r) / AREA); i++) {
        for (let j = Math.floor((pz - r) / AREA); j <= Math.floor((pz + r) / AREA); j++) {
          const area = areas.get(i + ',' + j);
          if (area) for (const s of area.list || open(area)) if (Math.hypot(s.x - px, s.z - pz) < r) out.push(s);
        }
      }
      return out;
    },
  };
}
