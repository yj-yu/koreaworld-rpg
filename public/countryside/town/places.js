// The free places of a town centre in public/data/country/towns.json: what each is for, how they are written down and which are near.
// A town is [name, x, z, numbers]: 'sido|county|town', the middle of its places, then three whole numbers for every place, metres east and south of that
// middle and, in one number, its role and its direction to the road (256 steps, as sculpt() turns +z).
const STEPS = 256;
const TURN = Math.PI * 2;
const AREA = 2000; // metres: side of the squares the towns are kept in
const WIDE = 600;  // metres from the middle of a town to its last place

/** What a place is for, and the free ground round its middle in metres. The order is part of the file format */
export const ROLES = [
  { id: 'notice', r: 2.6 },   // before the office: map of the town, electronic board, parcel lockers
  { id: 'crossing', r: 1.2 }, // on the pavement at a junction: the parasol
  { id: 'rest', r: 2.6 },     // bench with a roof
  { id: 'square', r: 4 },     // flowers in summer, lights in winter
  { id: 'clinic', r: 5 },     // before the health post: scooters, the bus for check-ups
  { id: 'lot', r: 6.5 },      // open ground for the rice purchase and the trade in the crop of the season
  { id: 'rental', r: 7.5 },   // farm machines for hire
  { id: 'memorial', r: 4 },   // monument to the war dead
  { id: 'march', r: 4 },      // monument to the independence movement of 1 March 1919
];
export const roleOf = id => ROLES.findIndex(r => r.id === id);

/** towns: [{ name, places: [{ x, z, yaw, role }] }] with role an id of ROLES */
export function encodeTowns(towns) {
  return towns.map(({ name, places }) => {
    const x = Math.round(places.reduce((s, p) => s + p.x, 0) / places.length);
    const z = Math.round(places.reduce((s, p) => s + p.z, 0) / places.length);
    const numbers = places.flatMap(p => {
      const turn = Math.round((p.yaw % TURN + TURN) % TURN / TURN * STEPS) % STEPS;
      return [Math.round(p.x) - x, Math.round(p.z) - z, roleOf(p.role) * STEPS + turn];
    });
    return [name, x, z, numbers];
  });
}

function decode([name, x, z, numbers]) {
  const [sido, county, town] = name.split('|');
  const places = [];
  for (let i = 0; i < numbers.length; i += 3) {
    const role = ROLES[Math.floor(numbers[i + 2] / STEPS)];
    places.push({ x: x + numbers[i], z: z + numbers[i + 1], yaw: numbers[i + 2] % STEPS / STEPS * TURN, role: role.id, r: role.r, sido, county: county.split(' ')[0], town });
  }
  return places;
}

/** near(x, z, r) answers the places whose circle comes within r metres: { x, z, yaw, role, r, sido, county, town }, always the same objects */
export function createPlaces(rows) {
  const areas = new Map();
  for (const row of rows) {
    const k = Math.floor(row[1] / AREA) + ',' + Math.floor(row[2] / AREA);
    if (!areas.has(k)) areas.set(k, []);
    areas.get(k).push({ row, places: null });
  }
  return {
    count: rows.reduce((n, row) => n + row[3].length / 3, 0),
    near(x, z, r) {
      const out = [];
      const far = r + WIDE;
      for (let i = Math.floor((x - far) / AREA); i <= Math.floor((x + far) / AREA); i++) {
        for (let j = Math.floor((z - far) / AREA); j <= Math.floor((z + far) / AREA); j++) {
          for (const t of areas.get(i + ',' + j) || []) {
            t.places ||= decode(t.row);
            for (const p of t.places) if (Math.hypot(p.x - x, p.z - z) < r + p.r) out.push(p);
          }
        }
      }
      return out;
    },
  };
}
