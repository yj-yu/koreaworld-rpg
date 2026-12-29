// The three areas of Dongseongno, Daegu. World metres, x east, z south. The borders run across the pedestrian street.
//   north: Gyodong and the streets towards Daegu Station. middle: round the bandstand square and the old department store. south: the club alleys, Samdeok-dong and Yasigolmok down to Dalgubeol-daero's side
export const BOX = [142540, 143115, 187690, 188705];
export const AREAS = ['north', 'middle', 'south'];
export function areaOf(x, z) {
  if (x < BOX[0] || x > BOX[1] || z < BOX[2] || z > BOX[3]) return null;
  return z < 188100 ? 'north' : z < 188400 ? 'middle' : 'south';
}
