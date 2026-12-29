// Cheonghak market and Taejong-ro, Busan. World metres, x east and z south.
export const BOX = [183541, 183988, 273868, 274270];
export const AREAS = ['market'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'market' : null;
}
