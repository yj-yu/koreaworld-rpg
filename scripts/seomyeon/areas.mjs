// The four areas of Seomyeon, Busan. World metres, x east, z south. The two avenues that cross at the rotary are the borders.
//   youth: between Jungang-daero and Dongcheon-ro, south of the avenue (Youth Street, the alleys behind the old department store)
//   first: west of Jungang-daero, south of the avenue (Seomyeon 1-beonga, the food alleys, the clinics of Seomyeon-ro)
//   jeonpo: east of Dongcheon-ro (Jeonpo cafe street). north: north of Gaya-daero and Seojeon-ro
export const BOX = [183270, 184300, 266900, 268100];
export const AREAS = ['youth', 'first', 'jeonpo', 'north'];
export const cross = () => 267255; // z of the middle of Gaya-daero and Seojeon-ro
export const jungang = z => z < 267200 ? 183647 + (267200 - z) * .55 : 183637; // x of the middle of Jungang-daero
export const dongcheon = z => 183914 + (z - 266900) * .012; // x of the middle of Dongcheon-ro
export function areaOf(x, z) {
  if (x < BOX[0] || x > BOX[1] || z < BOX[2] || z > BOX[3]) return null;
  return z < cross(x) ? 'north' : x < jungang(z) ? 'first' : x < dongcheon(z) ? 'youth' : 'jeonpo';
}
