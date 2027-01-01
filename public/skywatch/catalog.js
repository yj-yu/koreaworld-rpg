// Showpieces that the public observatories of Korea turn to when no planet is up: Messier objects, a double star, the bright stars.
//   Magnitude, size, distance and place (J2000): Messier catalogue of astropixels.com, checked against OpenNGC. Beta Cygni: Wikipedia. Stars: the places are those of
//   data/stars-bsc5.json, so a dome points at the star that the sky of the game shows.
import { vector } from './almanac.js';

// id, name, kind, right ascension, declination in degrees, magnitude, length and width in minutes of arc, distance in light years
const DEEP = [
  ['M42', '오리온 대성운', 'nebula', 83.82, -5.39, 4, 85, 60, 1600],
  ['M45', '플레이아데스성단', 'open', 56.87, 24.11, 1.6, 110, 110, 380],
  ['M31', '안드로메다은하', 'galaxy', 10.68, 41.27, 3.4, 178, 63, 2.5e6],
  ['M13', '헤르쿨레스자리 구상성단', 'globular', 250.42, 36.46, 5.8, 16.6, 16.6, 25100],
  ['M57', '고리성운', 'ring', 283.4, 33.03, 8.8, 1.4, 1, 2300],
  ['M44', '프레세페성단', 'open', 130.09, 19.67, 3.7, 95, 95, 577],
  ['M27', '아령성운', 'dumbbell', 299.9, 22.72, 7.4, 8, 5.7, 1250],
  ['M22', '궁수자리 구상성단', 'globular', 279.1, -23.9, 5.1, 24, 24, 10400],
  ['M5', '뱀자리 구상성단', 'globular', 229.64, 2.08, 5.6, 17.4, 17.4, 24500],
  ['M3', '사냥개자리 구상성단', 'globular', 205.55, 28.38, 6.2, 16.2, 16.2, 33900],
  ['M15', '페가수스자리 구상성단', 'globular', 322.49, 12.17, 6.2, 12.3, 12.3, 33600],
  ['M11', '야생오리성단', 'open', 282.77, -6.27, 6.3, 14, 14, 6000],
  ['M35', '쌍둥이자리 산개성단', 'open', 92.27, 24.34, 5.3, 28, 28, 2800],
  ['M37', '마차부자리 산개성단', 'open', 88.08, 32.55, 6.2, 24, 24, 4400],
];
/** Two suns, gold and blue: 35.3 seconds of arc apart at position angle 54 */
const DOUBLE = { id: 'albireo', name: '알비레오', kind: 'double', v: vector(292.68, 27.96), mag: 3.1, pair: { mags: [3.2, 5.1], gap: 35.3, angle: 54, hues: ['#ffd9a0', '#a9c8ff'] } };
const STARS = [
  ['시리우스', 101.29, -16.72], ['아르크투루스', 213.92, 19.18], ['직녀성', 279.23, 38.78], ['카펠라', 79.17, 46], ['리겔', 78.63, -8.2], ['프로키온', 114.83, 5.23],
  ['베텔게우스', 88.79, 7.41], ['견우성', 297.7, 8.87], ['알데바란', 68.98, 16.51], ['스피카', 201.3, -11.16], ['안타레스', 247.35, -26.43], ['데네브', 310.36, 45.28],
];
export const SHOWPIECES = [
  ...DEEP.map(([id, name, kind, ra, dec, mag, long, wide, ly]) => ({ id, name, kind, ra, dec, v: vector(ra, dec), mag, long, wide, ly })),
  DOUBLE,
];
export const BRIGHT = STARS.map(([name, ra, dec]) => ({ id: name, name, kind: 'star', ra, dec, v: vector(ra, dec) }));

/** Mean brightness of the surface in magnitudes for each square second of arc */
export const surface = o => o.mag + 2.5 * Math.log10(Math.PI / 4 * o.long * o.wide * 3600);

// Extra fields for comparative viewing. Coordinates (J2000), apparent
// magnitude, angular diameter in arcminutes and approximate distance in ly
// from https://www.astropixels.com/messier/messiercat.html, converted to
// decimal degrees. The existing eyepiece estimates the unresolved stars.
// Use Messier numbers in both languages, including for neighbouring fields
// in the same constellation that have no individual common names.
const OPEN = [
  ['M6', 265.025, -32.217, 4.2, 25, 1600],
  ['M7', 268.475, -34.817, 3.3, 80, 800],
  ['M21', 271.15, -22.5, 6.5, 13, 4250],
  ['M23', 269.2, -19.017, 6.9, 27, 2150],
  ['M25', 277.9, -19.25, 6.5, 40, 2000],
  ['M26', 281.3, -9.4, 8, 15, 5000],
  ['M29', 305.975, 38.533, 7.1, 7, 4000],
  ['M34', 40.5, 42.783, 5.5, 35, 1400],
  ['M36', 84.025, 34.133, 6.3, 12, 4100],
  ['M38', 82.175, 35.833, 7.4, 21, 4200],
  ['M39', 323.05, 48.433, 4.6, 32, 825],
  ['M41', 101.75, -20.733, 4.6, 38, 2300],
  ['M46', 115.45, -14.817, 6, 27, 5400],
  ['M47', 114.15, -14.5, 5.2, 30, 1600],
  ['M48', 123.45, -5.8, 5.5, 54, 1500],
  ['M50', 105.8, -8.333, 6.3, 16, 3000],
  ['M52', 351.05, 61.583, 7.3, 13, 5000],
  ['M93', 116.15, -23.867, 6, 22, 3600],
  ['M103', 23.3, 60.7, 7.4, 6, 8500],
];
const GLOBULAR = [
  ['M2', 323.375, -.817, 6.5, 12.9, 37900],
  ['M4', 245.9, -26.533, 5.6, 26.3, 7200],
  ['M10', 254.275, -4.1, 6.6, 15.1, 14400],
  ['M12', 251.8, -1.95, 6.7, 14.5, 16000],
  ['M28', 276.125, -24.867, 6.8, 11.2, 18600],
  ['M53', 198.225, 18.167, 7.6, 12.6, 59700],
  ['M56', 289.15, 30.183, 8.3, 7.1, 32900],
  ['M71', 298.45, 18.783, 8.2, 7.2, 12700],
  ['M80', 244.25, -22.983, 7.3, 8.9, 32600],
  ['M92', 259.275, 43.133, 6.4, 11.2, 26700],
];
export const CLUSTERS = [];
for (const [kind, rows] of [['open', OPEN], ['globular', GLOBULAR]]) {
  for (const [id, ra, dec, mag, size, ly] of rows) {
    CLUSTERS.push({ id, name: id, kind, ra, dec, v: vector(ra, dec), mag, long: size, wide: size, ly });
  }
}
