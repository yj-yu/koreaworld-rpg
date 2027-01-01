// The three areas round Seongsu Station. World metres, x east, z south.
//   station: Achasan-ro and the lanes north west of it, down to the middle of Seongsuil-ro 6-gil and Yeonmujang 5ga-gil. yeonmu: Yeonmujang-gil and the lanes round it. east: everything east of Yeonmujang 11-gil.
export const BOX = [6600, 7285, 2370, 2880];
export const AREAS = ['station', 'yeonmu', 'east'];
export function areaOf(x, z) {
  if (x < BOX[0] || x > BOX[1] || z < BOX[2] || z > BOX[3]) return null;
  return x > 7010 - (z - 2585) * .36 ? 'east' : z < 2540 + (x - 6740) * .36 ? 'station' : 'yeonmu';
}
