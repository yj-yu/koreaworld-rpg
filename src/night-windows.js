// T45: the integer offset preserves both repeat textures and the façade's physical window grid.
export const WINDOW_LIGHT_RATES = {
  noon: [0, 0, 0, 0.20], sunset: [0.48, 0.15, 0.72, 0.90],
  night: [0.40, 0.30, 0.32, 0.86], morning: [0.14, 0.06, 0.54, 0.62],
};

export function windowBuildingSeed(cx, cz) {
  return (Math.floor(cx * 13.7 + cz * 17.3) & 31);
}
export function windowUvOffset(seed, office) {
  return (1 + seed * 2 + office) * 512 + 16;
}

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

// Same unsigned arithmetic and uniform 16-bit sample as sample().
export const WINDOW_LIGHT_GLSL = `
uniform vec4 uWindowRates;
float t45Sample(int seed, int bay, int row) {
  uint h = uint(seed + 1) * 73856093u ^ uint(bay) * 19349663u ^ uint(row) * 83492791u;
  h = (h ^ (h >> 16u)) * 0x7feb352du;
  return float((h ^ (h >> 15u)) & 65535u) / 65536.0;
}
ivec4 t45Cell(vec2 uv) {
  ivec2 ij = ivec2(floor(uv));
  int block = ij.y >> 9;
  int tag = max(0, block - 1);
  return ivec4(tag >> 1, ij.x, block > 0 ? ij.y - block * 512 - 16 : ij.y, tag & 1);
}
float t45Lit(ivec4 cell, int kind) {
  float rate = kind == 2 ? uWindowRates.w : kind == 1 ? uWindowRates.z
    : uWindowRates.x + uWindowRates.y * t45Sample(cell.x, 0, -17);
  return 1.0 - step(rate, t45Sample(cell.x, cell.y, cell.z));
}`;
