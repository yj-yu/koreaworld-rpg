// [BLDG-A5cy] T45 night window occupancy (main thread, tests): split from night-windows.js so the worker bundle does not carry it. Re-exported there.
export const WINDOW_LIGHT_RATES = {
  noon: [0, 0, 0, 0.20], sunset: [0.48, 0.15, 0.72, 0.90],
  night: [0.40, 0.30, 0.32, 0.86], morning: [0.14, 0.06, 0.54, 0.62],
};

function sample(seed, bay, floor) {
  let h = Math.imul(seed + 1, 73856093) ^ Math.imul(bay, 19349663) ^ Math.imul(floor, 83492791);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  return ((h ^ (h >>> 15)) & 65535) / 65536;
}

export function windowLightProbability(kind, tod, seed) {
  const [base, spread, office, retail] = WINDOW_LIGHT_RATES[tod] ?? WINDOW_LIGHT_RATES.noon;
  if (kind === 'office') return office;
  if (kind === 'retail') return retail;
  return base + spread * sample(seed, 0, -17);
}

/** Use the building footprint vertex-average for the seed and the accumulated perimeter UV bay. */
export function isWindowLit(kind, tod, seed, bay, floor) {
  return sample(seed, bay, floor) < windowLightProbability(kind, tod, seed);
}
