// Where the Sun and the Moon stand, how the Moon is lit and which way round everything hangs in the sky. Published low precision formulas:
//   Moon: "Low precision formulae for geocentric coordinates of the Moon" of The Astronomical Almanac (0.3 degrees), Sun: the same book (0.01 degrees),
//   libration and bright limb: J. Meeus, Astronomical Algorithms, chapters 48 and 53 (optical libration only). tests/skywatch-almanac.mjs compares them with a
//   full ephemeris. Stars and planets come from the sky of the game itself (public/lib/star-sky.js), so that a dome points at what is seen outside.
import { skyRot } from '../lib/star-sky.js';

export const RAD = Math.PI / 180;
const { sin, cos, asin, acos, atan2, floor, max, min } = Math;
const EPS = 23.4393 * RAD;
const MOON_TILT = 1.54242 * RAD; // of the equator of the Moon to the ecliptic
const EARTH = 6378.14; // km

export const turn = a => ((a % 360) + 360) % 360;
/** Julian centuries since J2000 */
const centuries = at => (at / 864e5 + 2440587.5 - 2451545) / 36525;
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = v => { const l = Math.hypot(...v); return v.map(q => q / l); };

/** Equatorial unit vector of a right ascension and a declination in degrees */
export const vector = (ra, dec) => [cos(dec * RAD) * cos(ra * RAD), cos(dec * RAD) * sin(ra * RAD), sin(dec * RAD)];
const fromEcliptic = (lon, lat) => {
  const [x, y, z] = [cos(lat) * cos(lon), cos(lat) * sin(lon), sin(lat)];
  return [x, y * cos(EPS) - z * sin(EPS), y * sin(EPS) + z * cos(EPS)];
};

/** at: ms. v: direction, dist: km */
export function sunAt(at) {
  const n = centuries(at) * 36525;
  const g = (357.528 + .9856003 * n) * RAD;
  const lon = 280.46 + .9856474 * n + 1.915 * sin(g) + .02 * sin(2 * g);
  return { v: fromEcliptic(lon * RAD, 0), lon: turn(lon), dist: (1.00014 - .01671 * cos(g) - .00014 * cos(2 * g)) * 149597870.7 };
}

// degrees and degrees per century: [amplitude, phase, rate]
const LON = [[6.29, 135, 477198.87], [-1.27, 259.3, -413335.36], [.66, 235.7, 890534.22], [.21, 269.9, 954397.74], [-.19, 357.5, 35999.05], [-.11, 186.5, 966404.03]];
const LAT = [[5.13, 93.3, 483202.02], [.28, 228.2, 960400.89], [-.28, 318.3, 6003.15], [-.17, 217.6, -407332.21]];
const PARALLAX = [[.0518, 135, 477198.87], [.0095, 259.3, -413335.36], [.0078, 235.7, 890534.22], [.0028, 269.9, 954397.74]];
const series = (rows, T, f) => rows.reduce((s, [a, p, w]) => s + a * f((p + w * T) * RAD), 0);

/** The Moon from the middle of the Earth. frac: lit part of the disc, limb: position angle of the middle of the bright limb, axis: that of its north pole (from
 *  north over east), seenLon, seenLat: the point of the Moon that faces us, sunLon, sunLat: the point under the Sun (selenographic degrees) */
export function moonAt(at) {
  const T = centuries(at);
  const lon = (218.32 + 481267.881 * T + series(LON, T, sin)) * RAD;
  const lat = series(LAT, T, sin) * RAD;
  const parallax = (.9508 + series(PARALLAX, T, cos)) * RAD;
  const dist = EARTH / sin(parallax);
  const v = fromEcliptic(lon, lat);
  const sun = sunAt(at);
  const apart = acos(max(-1, min(1, dot(v, sun.v))));
  const phase = atan2(sun.dist * sin(apart), dist - sun.dist * cos(apart));
  const node = (125.0445 - 1934.1363 * T) * RAD;
  const arg = (93.272 + 483202.0175 * T) * RAD; // mean distance from the node
  const facing = (l, b) => {
    const w = l - node;
    const a = atan2(sin(w) * cos(b) * cos(MOON_TILT) - sin(b) * sin(MOON_TILT), cos(w) * cos(b));
    return [turn((a - arg) / RAD + 180) - 180, asin(-sin(w) * cos(b) * sin(MOON_TILT) - sin(b) * cos(MOON_TILT)) / RAD];
  };
  const [seenLon, seenLat] = facing(lon, lat);
  const far = dist / sun.dist;
  const [sunLon, sunLat] = facing(sun.lon * RAD + Math.PI + far * cos(lat) * sin(sun.lon * RAD - lon), far * lat);
  // the pole of the Moon leans away from the pole of the ecliptic towards the descending node of its orbit
  const pole = fromEcliptic(node + Math.PI / 2, Math.PI / 2 - MOON_TILT);
  return { v, dist, frac: (1 + cos(phase)) / 2, waxing: turn(lon / RAD - sun.lon) < 180, elong: apart / RAD, limb: angleTo(v, sun.v), axis: angleTo(v, pole), seenLon, seenLat, sunLon, sunLat };
}

/** Position angle in degrees, from north over east, in which a direction b lies as seen at a */
export function angleTo(a, b) {
  const east = unit([-a[1], a[0], 0]);
  const north = [a[1] * east[2] - a[2] * east[1], a[2] * east[0] - a[0] * east[2], a[0] * east[1] - a[1] * east[0]];
  return turn(atan2(dot(b, east), dot(b, north)) / RAD);
}

/** Height and azimuth in degrees of a direction, as the sky of the game turns it. zenith: position angle of the zenith there */
export function place(v, at, lat, lon) {
  const m = skyRot(at, lat, lon);
  const [x, y, z] = [dot(m.slice(0, 3), v), dot(m.slice(3, 6), v), dot(m.slice(6, 9), v)];
  return { alt: asin(max(-1, min(1, y))) / RAD, az: turn(atan2(x, -z) / RAD), zenith: angleTo(v, m.slice(3, 6)) };
}

/** Seen from the ground the Moon stands lower than from the middle of the Earth, by up to a degree */
export const lowered = (alt, dist) => alt - asin(EARTH / dist * cos(alt * RAD)) / RAD;

/** The moment that a clock of the game shows: the hours after midnight belong to the night that began the evening before (as in src/sun-pos.js) */
export function momentOf(now, hour) {
  const day = 864e5;
  const local = now + 9 * 36e5;
  const late = hour < 6 && local % day >= day / 2;
  return floor(local / day) * day - 9 * 36e5 + (late ? hour + 24 : hour) * 36e5;
}

