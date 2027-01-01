// One look through the eyepiece: picks power and field for the target and has it painted in small steps.
import { angleTo, dot, sunAt, RAD } from './almanac.js';
import { extinct } from '../lib/star-sky.js';
import { drawDeep } from './draw-deep.js';
import { drawMoon } from './draw-moon.js';
import { drawPlanet } from './draw-planets.js';
import { createField } from './field.js';
import { discOf } from './planets.js';
import { faintest, field } from './seeing.js';

const { min, max } = Math;

/** Width in minutes of arc of what is to be shown */
function sizeOf(o) {
  if (o.kind === 'moon') return 31;
  if (o.kind === 'planet') return discOf(o).a / 30 * (o.name === '목성' || o.name === '토성' ? 6 : 1.2);
  if (o.kind === 'double') return 5;
  return o.long || 9;
}
export const lookAt = (o, mm) => field(sizeOf(o), mm);

/** Stars of the catalogue around a direction: east and north in seconds of arc */
export function around(rows, v, minutes) {
  const found = [];
  const reach = Math.cos(minutes / 120 * RAD);
  for (let i = 0; i < rows.length; i += 4) {
    const [ra, dec] = [rows[i] * RAD, rows[i + 1] * RAD];
    const s = [Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)];
    const c = dot(v, s);
    if (c < reach) continue;
    const far = Math.acos(min(1, c)) / RAD * 3600;
    const angle = angleTo(v, s) * RAD;
    found.push({ e: far * Math.sin(angle) || 0, n: far * Math.cos(angle) || 0, mag: rows[i + 2], k: rows[i + 3], far });
  }
  return found.sort((a, b) => a.far - b.far);
}

/** n: pixels, o: target of sights(), night: all that sights() answered, dome: { mm, type }, at: ms, stars: rows of the star catalogue. Returns { data, power, minutes } */
export function* picture(n, o, night, dome, at, stars) {
  const { power, minutes } = lookAt(o, dome.mm);
  const F = createField(n, minutes, o.zenith);
  const bright = o.kind === 'moon' || o.kind === 'planet';
  if (o.kind === 'moon') yield* drawMoon(F, o);
  else if (o.kind === 'planet') yield* drawPlanet(F, o, angleTo(o.v, sunAt(at).v), at);
  else {
    const near = o.kind === 'double' ? [] : around(stars, o.v, max(minutes, o.kind === 'star' ? 20 : 0));
    yield* drawDeep(F, o, { limit: faintest(night.sky, dome.mm) - extinct(o.alt), dim: extinct(o.alt), spikes: dome.type === 'reflector' }, near);
  }
  // high power spreads the light of the sky as well
  const glare = bright ? .0004 : min(.12, 10 ** (-.4 * (night.sky.sqm - 19.6)) * .02 * (dome.mm / 7 / power) ** 2);
  return { data: yield* F.develop(glare), power, minutes };
}
