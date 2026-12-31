// Giant Digger, Lotte World Adventure Busan. The map stores track pieces without names.
// The full-size coaster in this footprint has a linear motor and five four-seat cars per train
// (https://rcdb.com/17317.htm). Use the park's advertised maximum of 105 km/h
// (https://www.nbntv.kr/news/articleView.html?idxno=275981), RCDB lists 100 km/h.
// Only facts used. The colour-independent bounds allow a repaint without changing the drive.
export function giantDigger(site) {
  return (site.kind === 'cars' || site.kind === 'station' || (site.kind === 'track' && site.type === 0))
    && site.x > 197210 && site.x < 197325 && site.z > 262720 && site.z < 262900;
}

export const CARS = 5;
const FAST = 105 / 3.6;
const ROLL = 5; // estimated approach speed in m/s

/** Estimated launch on the baked first hill. Its slope and height are estimates, so taper back
 * to the original crest speed before the gravity run. This keeps the energy of the following
 * banked turns and loop unchanged. Interpolate squared speed for constant acceleration. */
export function launchSpeed(distance, start, end, crest) {
  const part = (distance - start) / (end - start);
  if (part <= 0) return ROLL;
  if (part >= 1) return crest;
  if (part < .46) return Math.sqrt(ROLL ** 2 + (FAST ** 2 - ROLL ** 2) * part / .46);
  if (part < .51) return FAST;
  return Math.sqrt(crest ** 2 + (FAST ** 2 - crest ** 2) * (1 - part) / .49);
}
