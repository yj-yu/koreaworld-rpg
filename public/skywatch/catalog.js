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
