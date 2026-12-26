// What the time of the year does at the entrance of a village: fallen leaves of the shade tree by species and latitude, the straw rope, flowers at the stone, things that dry.
// The end of autumn follows public/lib/tree-season.js, which the street trees of the game use, 3 days a degree of latitude.
// Rites with a straw rope (금줄) are held at the first full moon of the lunar year, in February or early March (Encyclopedia of Korean Culture, E0030608).
// ESTIMATED: the days by which the species differ, the colours, how long the paper stays on a rope.
const SEOUL = 37.5665;

/** Latitude of a place, from two points of the map */
export function latitude(env, z) {
  const a = env.xz(38, 127)[1];
  const b = env.xz(34, 127)[1];
  return 38 + (z - a) / (b - a) * -4;
}

// turn of the species: days before the common end of autumn that its leaves are down
const FALL = {
  zelkova: { off: 8, col: [.5, .31, .17] },
  hackberry: { off: 4, col: [.52, .42, .2] },
  ginkgo: { off: 14, col: [.88, .7, .18] },
};
const NEEDLES = { carpet: .3, fallen: [.42, .3, .18] };

const ramp = (day, from, to) => Math.max(0, Math.min(1, (day - from) / (to - from)));

/** Leaves on the ground: { carpet: 0 to 1, fallen: their colour }. The leaves on the tree follow the trees of the game. day: 0 to 365 */
export function litter(species, day, lat) {
  const s = FALL[species];
  if (!s) return NEEDLES;
  const south = Math.max(-6, Math.min(14, Math.round((SEOUL - lat) * 3)));
  const end = 335 + south - s.off;
  // raked and blown away in the five weeks after the last ones are down
  return { carpet: ramp(day, end - 14, end) * (1 - .8 * ramp(day, end + 5, end + 35)), fallen: s.col };
}

/** White paper on the rope: fresh from the first full moon of the year, gone with the rains of summer */
export const papers = day => day > 38 && day < 170;
/** Azaleas at the foot of the stone, from the end of April in the middle of the country */
export const azaleas = (day, lat) => Math.abs(day - 118 + Math.round((SEOUL - lat) * 3.7)) < 11;
/** Red peppers in the sun from the middle of August to the end of September, by day */
export const peppers = (day, hour) => day > 225 && day < 273 && hour > 8 && hour < 18.5;
/** Mats lie on the platform in the warm months */
export const mats = day => day > 150 && day < 260;
