// The three areas round Itaewon Station. World metres, x east, z south.
//   north: north of Itaewon-ro (the food street behind the big hotel). west and east: south of it, on either side of Bogwang-ro.
export const BOX = [1040, 1780, 3410, 3850];
export const AREAS = ['north', 'west', 'east'];
const on = (L, v) => { let i = 1; while (i < L.length - 1 && v > L[i][0]) i++; const [a, b] = [L[i - 1], L[i]]; return a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0]); };
export const avenue = x => on([[1040, 3573], [1200, 3565], [1355, 3550], [1545, 3540], [1640, 3536], [1690, 3500], [1718, 3463], [1780, 3430]], x); // z of the middle of Itaewon-ro
export const bogwang = z => on([[3555, 1406], [3621, 1421], [3678, 1439], [3735, 1456], [3793, 1474], [3850, 1495]], z); // x of the middle of Bogwang-ro
export function areaOf(x, z) {
  if (x < BOX[0] || x > BOX[1] || z < BOX[2] || z > BOX[3]) return null;
  return z < avenue(x) ? 'north' : x < bogwang(z) ? 'west' : 'east';
}
