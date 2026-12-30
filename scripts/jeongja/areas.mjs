// 정자카페거리. World metres, x east and z south.
export const BOX = [11050, 11450, 21300, 22050];
export const AREAS = ['cafe'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? AREAS[0] : null;
}
