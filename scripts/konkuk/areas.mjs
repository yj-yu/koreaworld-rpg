// The three areas round Konkuk Univ. Station. World metres, x east, z south.
//   food: north of Achasan-ro, the food streets of Hwayang-dong. rodeo: south of it with Common Ground. lamb: Dongil-ro 18-gil, the lamb skewer street, and what lies south of it.
export const BOX = [7690, 8340, 2440, 3200];
export const AREAS = ['food', 'rodeo', 'lamb'];
export const achasan = x => 2763 + (x - 7740) * .428; // z of the middle of Achasan-ro, under the line 2 viaduct
export const lamb = x => 3028 + (x - 7740) * .42; // z of the middle of Dongil-ro 18-gil
export function areaOf(x, z) {
  if (x < BOX[0] || x > BOX[1] || z < BOX[2] || z > BOX[3]) return null;
  return z < achasan(x) ? 'food' : z < lamb(x) - 22 ? 'rodeo' : 'lamb';
}
