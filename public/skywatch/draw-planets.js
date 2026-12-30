// Planets in the eyepiece: disc with its phase and dark edge, belts of Jupiter and its four moons, Saturn in its ring. ESTIMATED: colours, belts by eye.
import { RAD } from './almanac.js';
import { RINGS, discOf, jupiterMoons, seconds } from './planets.js';

const { sin, cos, sqrt, abs, max, hypot } = Math;
const HUE = { '수성': [.86, .8, .74], '금성': [1, .97, .86], '화성': [1, .6, .36], '목성': [1, .92, .78], '토성': [1, .9, .66] };
// belts of Jupiter: middle latitude, half width, depth
const BELTS = [[14, 5, .55], [-14, 6, .5], [32, 3, .2], [-33, 4, .2], [58, 14, .25], [-58, 14, .28]];
const GRID = [[-.25, -.25], [.25, -.25], [-.25, .25], [.25, .25]];

function shine(name, lat) {
  if (name === '목성') return 1 - BELTS.reduce((s, [at, w, k]) => s + k * max(0, 1 - ((lat - at) / w) ** 2), 0);
  if (name === '토성') return 1 - .12 * max(0, 1 - ((lat - 18) / 9) ** 2) - .12 * max(0, 1 - ((lat + 18) / 9) ** 2);
  return 1;
}

/** p: planet of planetsAt() with the phase, toSun: position angle of the Sun, at: ms */
export function* drawPlanet(F, p, toSun, at) {
  const d = discOf(p);
  const [sa, ca] = [sin(d.axis * RAD), cos(d.axis * RAD)];
  const [st, ct] = [sin(d.tilt * RAD), cos(d.tilt * RAD)];
  // Sun as seen from the planet: ahead of us by the phase angle, on the side of the Sun
  const side = sin(p.phase * RAD);
  const sun = [side * sin(toSun * RAD), side * cos(toSun * RAD), cos(p.phase * RAD)];
  const hue = HUE[p.name];
  const flat = d.b / d.a;
  const rings = p.name === '토성' ? RINGS.map(([out, inner, k]) => [seconds(out, p.dist), seconds(inner, p.dist), k]) : [];
  const reach = rings.length ? rings[0][0] : d.a;
  const step = 1 / F.scale;
  yield* F.sweep(reach + step, (e0, k0, x, y) => {
    let r = 0;
    let g = 0;
    let b = 0;
    for (const [dx, dy] of GRID) {
      const e = e0 + dx * step;
      const k = k0 + dy * step;
      const u = e * ca - k * sa;
      const v = e * sa + k * ca;
      let light = 0;
      const h = v / flat;
      const q = (u * u + h * h) / (d.a * d.a);
      if (q < 1) {
        const w = sqrt(1 - q);
        const lat = Math.asin(max(-1, Math.min(1, h / d.a * ct + w * st))) / RAD;
        const lit = (e * sun[0] + k * sun[1]) / d.a + w * sun[2];
        light = lit > 0 ? shine(p.name, lat) * (.35 + .65 * sqrt(lit)) : 0;
      }
      if (rings.length && abs(st) > .01) {
        const far = hypot(u, v / st);
        const before = v * st < 0; // the near half of the ring lies on the side to which the pole is turned away
        for (const [out, inner, k2] of rings) if (far < out && far > inner && (q >= 1 || before)) light = q < 1 && k2 < .3 ? light * .8 : k2;
      }
      r += light * hue[0];
      g += light * hue[1];
      b += light * hue[2];
    }
    if (g) F.add(x, y, r * .15, g * .15, b * .15);
  }, 2);
  if (p.name === '목성') {
    for (const m of jupiterMoons(at)) {
      if (m.behind && hypot(m.x, m.y) < 1) continue;
      const west = m.x * d.a;
      const north = m.y * d.a;
      F.star(-west * ca + north * sa, west * sa + north * ca, 1.3, [1, .97, .9], .8);
    }
  }
}
