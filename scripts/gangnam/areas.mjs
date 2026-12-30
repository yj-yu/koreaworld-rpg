// The three areas round Gangnam Station. World metres, x east, z south.
//   east: east of Gangnam-daero, north of Teheran-ro. west: west of Gangnam-daero, north of Seocho-daero. south: south of both.
export const BOX = [4060, 4800, 6940, 8000];
export const AREAS = ['east', 'west', 'south'];
export const avenue = z => 4165 + (z - 7038) * .382; // x of the middle of Gangnam-daero
export const cross = x => 7600 - (x - 4380) * .37; // z of the middle of Teheran-ro and Seocho-daero
export function areaOf(x, z) {
  if (x < BOX[0] || x > BOX[1] || z < BOX[2] || z > BOX[3]) return null;
  return z > cross(x) ? 'south' : x > avenue(z) ? 'east' : 'west';
}
