// 나혜석거리. World metres, x east and z south.
export const BOX = [4770, 5140, 33435, 33750];
export const AREAS = ['nahye'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? AREAS[0] : null;
}
