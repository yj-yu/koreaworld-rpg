// What a telescope shows of the planets: size of the disc, tilt of Saturn's rings, the four large moons of Jupiter. Radii: NASA planetary fact sheets; rings: NASA PDS
//   Ring-Moon Systems Node; poles: IAU. Moons of Jupiter: low accuracy method of J. Meeus, Astronomical Algorithms, chapter 44.
import { RAD, angleTo, dot, vector } from './almanac.js';

const { sin, cos, asin, atan, sqrt } = Math;
const AU = 149597870.7;
/** Equatorial and polar radius in km */
export const RADII = { '수성': [2439.7, 2439.7], '금성': [6051.8, 6051.8], '화성': [3396.2, 3376.2], '목성': [71492, 66854], '토성': [60268, 54364] };
/** Rings of Saturn from the outside: outer and inner edge in km, brightness (by eye, 추정) */
export const RINGS = [[136780, 122050, .62], [117570, 91975, .95], [91975, 74490, .16]];
const POLES = { '목성': vector(268.057, 64.495), '토성': vector(40.589, 83.537), '화성': vector(317.681, 52.887) };

/** Apparent radius in seconds of arc */
export const seconds = (km, au) => atan(km / (au * AU)) / RAD * 3600;

/** p: a planet of planetsAt() in lib/star-sky.js. tilt: how far its north pole leans towards us, axis: position angle of the pole */
export function discOf(p) {
  const [a, b] = RADII[p.name];
  const pole = POLES[p.name];
  return {
    a: seconds(a, p.dist), b: seconds(b, p.dist), lit: (1 + cos(p.phase * RAD)) / 2,
    tilt: pole ? asin(-dot(pole, p.v)) / RAD : 0, axis: pole ? angleTo(p.v, pole) : 0,
  };
}

const ORBITS = [ // name, longitude at J2000, degrees a day, radius in radii of Jupiter
  ['이오', 163.8069, 203.4058646, 5.9057], ['유로파', 358.414, 101.2916335, 9.3966], ['가니메데', 5.7176, 50.234518, 14.9883], ['칼리스토', 224.8092, 21.48798, 26.3627],
];
/** The moons as they stand beside Jupiter, in its equatorial radii: x to the west along its equator, y to its north, behind: beyond the planet */
export function jupiterMoons(at) {
  const d = at / 864e5 + 2440587.5 - 2451545;
  const S = x => sin(x * RAD);
  const C = x => cos(x * RAD);
  const v = 172.74 + .00111588 * d;
  const m = 357.529 + .9856003 * d;
  const n = 20.02 + .0830853 * d + .329 * S(v);
  const b = 5.555 * S(n) + .168 * S(2 * n);
  const k = 66.115 + .9025179 * d - .329 * S(v) + 1.915 * S(m) + .02 * S(2 * m) - b;
  const earth = 1.00014 - .01671 * C(m) - .00014 * C(2 * m);
  const r = 5.20872 - .25208 * C(n) - .00611 * C(2 * n);
  const dist = sqrt(r * r + earth * earth - 2 * r * earth * C(k));
  const psi = asin(earth / dist * S(k)) / RAD;
  const lon = 34.35 + .083091 * d + .329 * S(v) + b;
  const lean = 3.12 * S(lon + 42.8) - 2.22 * S(psi) * C(lon + 22) - 1.3 * (r - dist) / dist * S(lon - 100.5);
  const t = d - dist / 173; // light takes its time
  const u = ORBITS.map(o => o[1] + o[2] * t + psi - b);
  const g = 331.18 + 50.310482 * t;
  const h = 87.45 + 21.569231 * t;
  const [io, europa] = [2 * (u[0] - u[1]), 2 * (u[1] - u[2])];
  const drift = [.473 * S(io), 1.065 * S(europa), .165 * S(g), .843 * S(h)];
  const reach = [-.0244 * C(io), -.0882 * C(europa), -.0216 * C(g), -.1939 * C(h)];
  return ORBITS.map(([name, , , radius], i) => {
    const a = u[i] + drift[i];
    const q = radius + reach[i];
    return { name, x: q * S(a), y: -q * C(a) * S(lean), behind: C(a) < 0 };
  });
}
