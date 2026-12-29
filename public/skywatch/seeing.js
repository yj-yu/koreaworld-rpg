// What the eye makes out at a telescope of a given aperture under a given sky. Brightness of the sky: public/lib/star-sky.js (lights of the towns, Moon, twilight).
//   Faintest star: the light gathered against a pupil of 7 mm. Extended things: they have to stand out from the sky, whatever the aperture. Powers: at least one that
//   lets all the light into the pupil, at most what the air allows. ESTIMATED: the contrast, the calm of the air and the eyepiece.
import { extinct, nelm, skySqm } from '../lib/star-sky.js';
import { surface } from './catalog.js';

const { log10, max, min } = Math;
const PUPIL = 7; // mm
const VIEW = 52; // degrees across the field of an ordinary eyepiece
const AIR = 400; // times, on a calm night
const CONTRAST = 3.5; // magnitudes below the sky at which a glow is still seen

/** moon: { up, alt, frac } or null. Answers { sqm, eye: faintest star without a telescope } */
export function darkness(lat, lon, moon, sunAlt) {
  const sqm = skySqm(lat, lon, moon, sunAlt);
  return { sqm, eye: nelm(sqm) };
}
/** Faintest star at the eyepiece, straight up */
export const faintest = (sky, mm) => sky.eye + 5 * log10(mm / PUPIL);

const GLOWS = new Set(['nebula', 'galaxy', 'ring', 'dumbbell']);
export const glows = kind => GLOWS.has(kind);
/** How far a thing stands out: above 0 it is seen. Clusters count by their stars, some three magnitudes fainter than the whole (추정) */
export function stands(o, sky, mm, alt) {
  const dim = extinct(alt);
  if (glows(o.kind)) return sky.sqm + CONTRAST - surface(o) - dim;
  return faintest(sky, mm) - dim - o.mag - (o.kind === 'open' || o.kind === 'globular' ? 6 : 1);
}

/** Width in minutes of arc of the field in which an operator would show something of this size, and the power it takes */
export function field(size, mm) {
  const least = mm / PUPIL;
  const most = min(AIR, mm * 1.5);
  const power = max(least, min(most, VIEW * 60 / (size * 1.5)));
  return { power, minutes: VIEW * 60 / power };
}
