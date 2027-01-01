// the integer offset preserves both repeat textures and the façade's physical window grid.
// light-rate table and lit test live in night-windows-lit.js (main thread only) so the worker's shared chunk carries just the seed,uv helpers
export { WINDOW_LIGHT_RATES, restRates, windowRatesForHour, windowLightProbability, isWindowLit, occK } from './night-windows-lit.js';

export function windowBuildingSeed(cx, cz) {
  return (Math.floor(cx * 13.7 + cz * 17.3) & 31);
}
export function windowUvOffset(seed, office) {
  return (1 + seed * 2 + office) * 512 + 16;
}

// Same unsigned arithmetic and uniform 16-bit sample as sample() in night-windows-lit.js.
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
