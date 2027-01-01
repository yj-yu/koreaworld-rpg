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

// The game clock may be several months ahead of the device. December
// through February, using the same zero-based calendar as village flowers.
export function winter(day, year) {
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  return day < (leap ? 60 : 59) || day >= (leap ? 335 : 334);
}

/** White paper on the rope: fresh from the first full moon of the year, gone with the rains of summer */
export const papers = day => day > 38 && day < 170;
/** Azaleas at the foot of the stone, from the end of April in the middle of the country */
export const azaleas = (day, lat) => Math.abs(day - 118 + Math.round((SEOUL - lat) * 3.7)) < 11;
/** Red peppers in the sun from the middle of August to the end of September, by day */
export const peppers = (day, hour) => day > 225 && day < 273 && hour > 8 && hour < 18.5;
/** Mats lie on the platform in the warm months */
export const mats = day => day > 150 && day < 260;

// A shared place may have a second platform, which never dries peppers.
// Only track changes that alter the geometry laid out on this actual site.
export function phase(site, day, cold, drying) {
  if (!site.from) {
    if (site.customs.gate.kind === 'stone') return azaleas(day, site.lat) ? 2 : +cold;
    return papers(day) ? (day < 100 ? 2 : 1) : 0;
  }
  const tree = site.customs.tree;
  let state = tree.rope && papers(day) ? 1 : 0;
  if (site.canDry && drying) state += 2;
  if (tree.seat === 'platform' && mats(day) && (!(state & 2) || site.secondPlatform)) state += 4;
  if (tree.seat !== 'ring' && tree.species !== 'pine') {
    const { carpet } = litter(tree.species, day, site.lat);
    if (carpet > .15) state += 8 * Math.round(carpet * 1000);
  }
  return state;
}
