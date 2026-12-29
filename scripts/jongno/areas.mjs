// The streets round Nakwon Arcade in Jongno, split into five areas. World metres, x east, z south.
// A building belongs to the area of its centre (the mean of its corners), a shop wall to the area of its middle.
// Lines: centre lines of Overture Maps 2026-12-16.0 (OpenStreetMap contributors, ODbL), shortened.
export const AREAS = ['nakwon', 'insadong', 'donhwamun', 'avenue', 'samga'];
export const BOX = [380, 1400, -1250, -150];
// Jongno 3-ga to 4-ga east of the four: Jongmyo's front, Seun Sangga and the first rows round the Jongno 4-ga crossing, down to the middle of Cheonggyecheon
export const SAMGA = [1400, 1800, -700];
export const stream = x => -235 - (x - 1548) * .139;
export const INSADONG_GIL = [[448.9, -996.9], [480.2, -975.1], [513.2, -926.8], [538.4, -896.6], [589.2, -850.5], [660.9, -787], [698, -756.8], [713.3, -739.5], [742.8, -694.7], [753.3, -676.1], [780.6, -612.3], [801.8, -562.6], [820.3, -525.9], [831.6, -519.1], [846.8, -518.4]];
// Behind the buildings on the east side of Samil-daero, then Donhwamun-ro 11-gil and Supyo-ro down to Jong-ro
const EAST = [[985, -1250], [985, -1112], [935, -1108], [935, -925], [892, -880], [885, -815], [918, -780], [942, -720], [942, -671], [957.5, -639.4], [979.5, -591.2], [989.7, -550.1], [1008.3, -459.9], [1011.1, -431]];
// Yulgok-ro, west to east. What lies north of it is no part of this work.
const NORTH = [[380, -1008], [449, -1005], [483, -1024], [519, -1034], [567, -1056], [661, -1111], [723, -1147], [784, -1181], [827, -1200], [1000, -1206], [1074, -1206], [1177, -1220], [1223, -1225], [1400, -1190]];
const TAPGOL = [846, 953, -604, -424]; // the park, down to the pavement of Jong-ro
const AVENUE = -487; // the first row on the north side of Jong-ro ends here

const eastOf = (line, x, z) => { for (let i = 1; i < line.length; i++) { const [a, b] = line[i - 1], [c, d] = line[i]; if (z >= b && z <= d && d > b) return x > a + (c - a) * (z - b) / (d - b); } return x > line.at(-1)[0]; };
const northOf = (x, z) => { const i = Math.max(1, NORTH.findIndex(p => p[0] >= x)), [a, b] = NORTH[i - 1], [c, d] = NORTH[i]; return z < b + (d - b) * (x - a) / (c - a); };
const near = (x, z) => { let best = [1e9, 0]; for (let i = 1; i < INSADONG_GIL.length; i++) { const [a, b] = INSADONG_GIL[i - 1], dx = INSADONG_GIL[i][0] - a, dz = INSADONG_GIL[i][1] - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz))), u = x - a - dx * t, v = z - b - dz * t, d = Math.hypot(u, v); if (d < best[0]) best = [d, dx * v - dz * u]; } return best; };

/** nakwon, insadong, donhwamun, avenue or samga. null outside, also north of Yulgok-ro. */
export function areaOf(x, z) {
  if (x > SAMGA[0]) return x <= SAMGA[1] && z >= SAMGA[2] && z < stream(x) ? 'samga' : null;
  if (!(x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3]) || northOf(x, z)) return null;
  if (x > TAPGOL[0] && x < TAPGOL[1] && z > TAPGOL[2] && z < TAPGOL[3]) return 'nakwon';
  if (z > AVENUE) return 'avenue';
  if (eastOf(EAST, x, z)) return 'donhwamun';
  const [d, side] = near(x, z); // side < 0: north east of Insadong-gil
  return side < 0 && d > 27 ? 'nakwon' : 'insadong';
}
