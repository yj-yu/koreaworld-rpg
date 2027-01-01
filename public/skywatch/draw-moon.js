// The Moon in the eyepiece, pixel by pixel: the point of the globe that faces us by libration, the light of the Sun on it, dark seas and the relief of large craters.
//   Seas: IAU Gazetteer of Planetary Nomenclature by way of fourmilab.ch; craters: the Lunar 100 of Sky & Telescope (latitude, longitude, km).
//   ESTIMATED: seas as rounds with a ragged edge, depth of the craters, rays. The small craters between them are scattered at random.
import { RAD } from './almanac.js';
import { cloud, noise, seeded } from './field.js';

const { sin, cos, sqrt, atan2, asin, max, min, exp, hypot } = Math;
const KM = 1737.4;
const EARTHLIGHT = [.0012, .0013, .0018]; // on the dark side
// latitude, longitude, km across, squeezed from north to south, darkness
const SEAS = [
  [-10, -23.1, 376, 1, .8], [17, 59.1, 480, .8, 1], [-7.8, 51.3, 760, 1.15, .85], [56, 1.4, 1500, .24, .6], [56.8, 81.5, 273, 1, .7], [-24.4, -38.6, 389, 1, 1],
  [32.8, -15.6, 1123, 1, 1], [7.5, -30.9, 513, 1, .8], [13.3, 86.1, 420, 1, .5], [-15.2, 35.5, 333, 1, .9], [-21.3, -16.6, 715, .9, .8], [18.4, -57.4, 1300, 1.35, .9],
  [28, 17.5, 690, 1, 1], [1.3, 87.5, 373, 1, .6], [1.1, 65.1, 139, 1, .7], [8.5, 31.4, 873, .85, 1], [6.8, 68.4, 243, .7, .6], [13.3, 3.6, 245, 1, .9],
  [51.6, -9.4, 101, 1, .9], [-5.5, -68.3, 170, 1, 1], // floor of Plato, the dark middle of Grimaldi
];
// latitude, longitude, km across, brightness of its rays
const CRATERS = [
  [9.7, -20.1, 93, .7], [-43.4, -11.1, 85, 1], [-13.2, 24, 99, .1], [-58.8, -14.1, 225, 0], [23.7, -47.4, 40, .8], [16.1, 46.8, 28, .5], [-17.6, -40.1, 101, 0],
  [45, -32, 260, 0], [-25.1, 60.4, 177, 0], [51.6, -9.4, 101, 0], [29.7, -4, 83, 0], [31.8, 29.9, 95, 0], [-21.5, 33.2, 124, 0], [-44.3, -55.3, 227, 0],
  [-8.9, 60.9, 132, .4], [-5.5, 4.8, 150, 0], [-45.4, 39.3, 190, 0], [-27, 80.9, 207, 0], [-29.8, -13.5, 97, 0], [46.7, 44.4, 87, 0], [-49.6, -60.2, 84, 0],
  [-66.5, -69.1, 303, 0], [-42, 14, 114, 0], [-28, -.6, 124, 0],
];
const point = (lat, lon) => [cos(lat * RAD) * cos(lon * RAD), cos(lat * RAD) * sin(lon * RAD), sin(lat * RAD)];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function relief() {
  const random = seeded('moon');
  const small = Array.from({ length: 340 }, () => {
    const lat = asin(random() * 2 - 1) / RAD;
    return [lat, random() * 180 - 90, 14 + 62 * random() ** 3.2, 0];
  });
  return [...CRATERS, ...small].map(([lat, lon, km, ray]) => ({ c: point(lat, lon), r: km / 2 / KM, ray }));
}
const seaOf = ([lat, lon, km, squeeze, dark]) => ({ lat, lon, r: km / 2 / KM / RAD, squeeze, dark, cos: cos(lat * RAD) });

/** Share of dark lava at a place, 0 to 1 */
function lava(seas, lat, lon) {
  let most = 0;
  const ragged = (cloud(lon * .11, lat * .11 + 40) - .5) * .8 + (noise(lon * .7, lat * .7) - .5) * .1;
  for (const s of seas) {
    const q = hypot((lon - s.lon) * s.cos, (lat - s.lat) / s.squeeze) / s.r + ragged;
    if (q < 1.1) most = max(most, s.dark * min(1, (1.1 - q) * 5));
  }
  return most;
}

/** F: field, m: moonAt() of almanac.js */
export function* drawMoon(F, m) {
  const radius = asin(KM / m.dist) / RAD * 3600;
  const [sa, ca] = [sin(m.axis * RAD), cos(m.axis * RAD)];
  const [sb, cb] = [sin(m.seenLat * RAD), cos(m.seenLat * RAD)];
  const sun = point(m.sunLat, m.sunLon);
  const eye = point(m.seenLat, m.seenLon);
  const seas = SEAS.map(seaOf);
  const pits = relief().filter(p => dot(p.c, eye) > -.1 && dot(p.c, sun) > -.12);
  // craters by bands of height on the disc, so that a pixel asks only those near it
  const bands = Array.from({ length: 24 }, () => []);
  const across = p => {
    const lon = atan2(p.c[1], p.c[0]) - m.seenLon * RAD;
    const q = sqrt(1 - p.c[2] ** 2);
    return p.c[2] * cb - q * cos(lon) * sb;
  };
  for (const p of pits) {
    const h = across(p);
    const reach = p.r * (p.ray ? 14 : 1.9);
    for (let b = 0; b < 24; b++) if ((b + 1) / 12 - 1 > h - reach && b / 12 - 1 < h + reach) bands[b].push(p);
  }
  yield* F.sweep(radius, (e, k, x, y) => {
    const u = -(e * ca - k * sa) / radius; // to lunar east
    const v = (e * sa + k * ca) / radius;
    const q = u * u + v * v;
    if (q >= 1) return;
    const w = sqrt(1 - q);
    const z = v * cb + w * sb;
    const lon = m.seenLon * RAD + atan2(u, w * cb - v * sb);
    const flat = sqrt(1 - z * z);
    const p = [flat * cos(lon), flat * sin(lon), z];
    let high = dot(p, sun);
    if (high < -.12) return F.add(x, y, ...EARTHLIGHT);
    const lat = asin(z) / RAD;
    let ray = 0;
    for (const c of bands[min(23, Math.floor((v + 1) * 12))]) {
      const d = sqrt(max(0, 2 - 2 * dot(p, c.c))) / c.r;
      if (d < 1.8) {
        const slope = d < 1 ? .5 * d ** 3 * (1 - exp((d - 1) * 9)) : -.42 * exp((1 - d) * 4) * (1 - exp((1 - d) * 9));
        const away = [p[0] - c.c[0], p[1] - c.c[1], p[2] - c.c[2]];
        const long = hypot(...away) || 1;
        high -= slope * dot(away, sun) / long;
      }
      if (c.ray && d < 14) {
        const angle = atan2(p[2] - c.c[2], p[1] - c.c[1]);
        ray += c.ray * exp(-d / 5) * (1 - d / 14) * (.25 + .75 * noise(angle * 5 + c.r * 99, 3) ** 2);
      }
    }
    high += (noise(lon * 60, lat * 1.05) - .5) * .05;
    if (high <= 0) return F.add(x, y, ...EARTHLIGHT);
    const dark = lava(seas, lat, lon / RAD);
    const albedo = (.9 + (cloud(lon * 14, lat * .25) - .5) * .22) * (1 - .6 * dark) + ray * .75;
    const lit = albedo * 1.25 * high / (high + w + .05) * min(1, high * 9 + .15);
    F.add(x, y, lit * 1.03, lit, lit * .93);
  });
}
