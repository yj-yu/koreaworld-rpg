import { pointIndex } from '../compact.js';

// The free places of a town centre in public/data/country/towns.json: what each is for, how they are written down and which are near.
// A town is [name, x, z, numbers]: 'sido|county|town', the middle of its places, then three whole numbers for every place, metres east and south of that
// middle and, in one number, its role and its direction to the road (256 steps, as sculpt() turns +z).
const STEPS = 256;
const TURN = Math.PI * 2;
const AREA = 2000; // metres: side of the squares the towns are kept in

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

function decode([name, x, z, numbers], start = 0, end = numbers.length) {
  const [sido, county, town] = name.split('|');
  const district = county.split(' ')[0];
  const places = [];
  for (let i = start; i < end; i += 3) {
    const role = ROLES[Math.floor(numbers[i + 2] / STEPS)];
    places.push({ x: x + numbers[i], z: z + numbers[i + 1], yaw: numbers[i + 2] % STEPS / STEPS * TURN, role: role.id, r: role.r, sido, county: district, town });
  }
  return places;
}

// The live game keeps only 32 decoded groups. Release the JSON arrays between
// visits, retaining each name, the metre coordinates and the signed offsets.
// The coverage test checks the on-disk values against the packed widths.
function packedReader(rows, size) {
  const names = new Array(rows.length);
  const centres = new Int32Array(rows.length * 3 + 1);
  const steps = new Int16Array(size);
  let offset = 0;
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i], at = i * 3;
    names[i] = row[0];
    centres[at] = offset;
    centres[at + 1] = row[1];
    centres[at + 2] = row[2];
    steps.set(row[3], offset);
    offset += row[3].length;
  }
  centres[rows.length * 3] = offset;
  const get = i => {
    const at = i * 3;
    return decode([names[i], centres[at + 1], centres[at + 2], steps], centres[at], centres[at + 3]);
  };
  // A directory lookup must not decode distant towns into the live cache.
  const boards = visit => {
    for (let i = 0, at = 0; i < names.length; i++, at += 3) {
      for (let j = centres[at]; j < centres[at + 3]; j += 3) {
        if (steps[j + 2] >= STEPS) continue; // notice is role zero
        visit(names[i], centres[at + 1] + steps[j], centres[at + 2] + steps[j + 1]);
      }
    }
  };
  return { get, boards, x: i => centres[i * 3 + 1], z: i => centres[i * 3 + 2] };
}

function directReader(rows) {
  return { get: i => decode(rows[i]), x: i => rows[i][1], z: i => rows[i][2] };
}

/** Leave the terrain survey compact until the player approaches a town. */
export function createPlaces(rows, limit = Infinity) {
  // Bound each group by the furthest packed offset on either axis,
  // including the role radius. Keep the grid in town-centre order.
  const spans = new Float64Array(rows.length);
  let widest = 0, count = 0;
  for (let n = 0; n < rows.length; n++) {
    const numbers = rows[n][3];
    let span = 0;
    for (let i = 0; i < numbers.length; i += 3) {
      const role = ROLES[Math.floor(numbers[i + 2] / STEPS)];
      span = Math.max(span, Math.max(Math.abs(numbers[i]), Math.abs(numbers[i + 1])) + role.r);
    }
    spans[n] = span;
    widest = Math.max(widest, span);
    count += numbers.length / 3;
  }
  const reader = Number.isFinite(limit) ? packedReader(rows, count * 3) : directReader(rows);
  const index = pointIndex(rows.length, AREA, reader.x, reader.z, reader.get, limit);
  return {
    count, boards:reader.boards,
    clear: index.clear, retained: index.retained,
    near(x, z, r) {
      const out = [];
      const far = r + widest;
      for (let i = Math.floor((x - far) / AREA); i <= Math.floor((x + far) / AREA); i++) {
        for (let j = Math.floor((z - far) / AREA); j <= Math.floor((z + far) / AREA); j++) {
          for (let n = index.first(i, j); n >= 0; n = index.next(n)) {
            const bound = r + spans[n];
            if (Math.abs(reader.x(n) - x) > bound || Math.abs(reader.z(n) - z) > bound) continue;
            const places = index.get(n);
            for (const p of places) {
              const dx = p.x - x, dz = p.z - z, reach = r + p.r;
              if (Math.abs(dx) < reach && Math.abs(dz) < reach && Math.hypot(dx, dz) < reach) out.push(p);
            }
          }
        }
      }
      return out;
    },
  };
}

const events = {
  flowers:['꽃탑', 'Flower tower'], lights:['광장 조명', 'Square lights'],
  rice:['쌀 매입장', 'Rice collection'], cabbage:['김장 배추', 'Kimchi cabbage'],
  onion:['양파 수확물', 'Onion harvest'], garlic:['마늘 수확물', 'Garlic harvest'],
  fertiliser:['비료와 퇴비', 'Fertiliser and compost'], seedlings:['모종 판매대', 'Seedling stall'],
  rest:['마을 쉼터', 'Rest bench'],
};
const compass = [
  ['북','북동','동','남동','남','남서','서','북서'],
  ['N','NE','E','SE','S','SW','W','NW'],
];

// Called only on an explicit tap. Use the current local site list, not a
// second lookup of the country data. Each activity gets at most one line.
export function boardLines(board, marker, nearby, markers, lang) {
  const best = new Map();
  for (const site of nearby) {
    const p = site.place, town = board.place;
    if (p.town !== town.town || p.county !== town.county || p.sido !== town.sido) continue;
    const at = markers.get('town:' + site.k);
    if (!at || !events[at.kind]) continue;
    const dx = at.x-marker.x, dz = at.z-marker.z, d = Math.hypot(dx, dz);
    if (d < 12 || d > 150 || (best.get(p.role)?.d ?? Infinity) <= d) continue;
    const dir = compass[lang][(Math.round(Math.atan2(dx, -dz) * 4 / Math.PI) + 8) % 8];
    best.set(p.role, { d, text:events[at.kind][lang] + '  ' + dir + ' ' + Math.round(d) + ' m' });
  }
  if (!best.size) return [lang ? 'No nearby activities to show right now.' : '지금은 주변에 표시할 활동이 없어요.'];
  return [lang ? 'Straight-line distances from this board' : '안내판에서 잰 직선거리',
    ...[...best.values()].sort((a,b) => a.d - b.d).map(row => row.text)];
}
