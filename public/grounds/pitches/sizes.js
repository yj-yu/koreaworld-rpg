// Sizes of courts, pitches and tracks in metres, by the rules of each sport. Shared by the bake (scripts/lib/grounds/pitches) and the game.
export const LANE = 1.22; // World Athletics, technical rule 14: lanes of 1.22 m

/** Courts that lie side by side in one mapped ring. least: share of the full size down to which a court is still laid, ends and sides: free ground between two */
export const COURTS = {
  tennis: { long: 23.77, wide: 10.97, ends: 8, sides: 3.66, least: .9 },    // ITF rule 1, lines of the doubles court
  basketball: { long: 28, wide: 15, ends: 2, sides: 1.5, least: .6 },       // FIBA article 2; outdoor courts of schools are often smaller
  badminton: { long: 13.4, wide: 6.1, ends: 1.2, sides: .9, least: .9 },    // BWF law 1
  volleyball: { long: 18, wide: 9, ends: 3, sides: 2, least: .85 },         // FIVB rule 1
  beach: { long: 16, wide: 8, ends: 3, sides: 3, least: .85 },              // FIVB beach rule 1
  jokgu: { long: 15, wide: 6.5, ends: 3, sides: 2, least: .9 },             // foot volleyball as the Korean association lays it, from memory: ESTIMATED
  gateball: { long: 20, wide: 15, ends: 3, sides: 3, least: .9 },           // World Gateball Union: 20 x 15 to 25 x 20 inside the inner line
};

/** Pitches that fill their ring. most: the largest lines, margin: ground outside them */
export const FIELDS = {
  soccer: { long: 105, wide: 68, margin: 1.5 },   // IFAB law 1, the size used for matches between countries
  yard: { long: 90, wide: 55, margin: 4 },        // the dirt yard of a school with two goals: ESTIMATED
  futsal: { long: 40, wide: 20, margin: 1 },      // FIFA futsal law 1
  handball: { long: 40, wide: 20, margin: 1 },    // IHF rule 1
  hockey: { long: 91.4, wide: 55, margin: 2 },    // FIH rule 1
};

/** [width, height, depth of the net] of the goal of a pitch whose lines are so long */
export function goalOf(kind, long) {
  if (kind === 'futsal' || kind === 'handball') return [3, 2, 1];
  if (kind === 'hockey') return [3.66, 2.14, 1.2];
  if (long >= 90) return [7.32, 2.44, 2];
  return long >= 45 ? [5, 2, 1.5] : [3, 2, 1]; // small sided games of the KFA: ESTIMATED for other small pitches
}

/** Metres from base to base: men, and the smaller diamonds of children and softball */
export const baseOf = radius => (radius >= 80 ? 27.43 : radius >= 62 ? 22.86 : 18.29);
/** Plate of the pitcher from home, 18.44 m on the full diamond */
export const moundOf = base => 18.44 * base / 27.43;
/** Home lies this share of the radius inside the corner of a ball park: ESTIMATED */
export const HOME = .12;
/** The middle of a ball park lies this share of its radius from its corner, and it reaches so far round that */
export const FAN = { middle: .6, reach: .72 };

/** A track is measured .3 m outside the inner edge (World Athletics) */
export const lapOf = (straight, radius) => 2 * straight + 2 * Math.PI * (radius + .3);
export const radiusFor = (lap, straight) => (lap - 2 * straight) / (2 * Math.PI) - .3;
export const STANDARD = { lap: 400, straight: 84.39, radius: 36.5 };
/** Laps of Korean school and city tracks and their usual number of lanes: the numbers of lanes are ESTIMATED */
export const LAPS = [[400, 8], [300, 6], [200, 5], [150, 4]];

/** Korean archery (gukgung) shoots over 145 m, the Olympic kind over 70 m and less */
export const ARROW = long => (long >= 150 ? 145 : [70, 50, 30, 18].find(d => d + 8 <= long) || 0);
