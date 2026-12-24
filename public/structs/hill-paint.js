// Gamcheon hillside village in Busan: which buildings belong to it and how they are painted.
//   Area: the outline of the village in OpenStreetMap (ODbL), a little simplified. Paint: pastel walls and coloured flat roofs, picked by the
//   position of the house. The mix of colours is an estimate by eye, not a record of each house.
// Used by app-ext/korea-stream.js (storeys), road-structs.js (paint in the city worker), props/roof-life.js and props-ext/gamcheon.js.
const lin = c => c.map(v => v ** 2.2);
const hex = h => lin([h >> 16, h >> 8 & 255, h & 255].map(v => v / 255));
export const HILL = [[179003, 274097], [179056, 274139], [179097, 274185], [179118, 274241], [179083, 274241], [179081, 274288], [179113, 274300], [179110, 274363], [179130, 274399], [179218, 274430], [179269, 274378], [179300, 274301], [179340, 274146], [179305, 274089], [179308, 273980], [179366, 273936], [179336, 273868], [179382, 273864], [179327, 273780], [179308, 273723], [179194, 273720], [179139, 273786], [179125, 273846], [179054, 273928], [179060, 273946], [179115, 273988], [179107, 274041], [179033, 274078]];
const X0 = 179003, X1 = 179382, Z0 = 273720, Z1 = 274430;
export const hillTile = (x, z, s = 500) => x + s > X0 && x < X1 && z + s > Z0 && z < Z1;
export function hillHome(x, z) {
  if (x < X0 || x > X1 || z < Z0 || z > Z1) return false;
  let c = false;
  for (let i = 0, j = HILL.length - 1; i < HILL.length; j = i++) { const [a, b] = HILL[i], [d, e] = HILL[j]; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c; }
  return c;
}
// The child and the fox on the parapet of the upper lane (statue point of OpenStreetMap) look south-east over the roofs. On the real slope the
//   houses below stand on terraces under the lane. The game's ground has no such steps, so the row right below is left out (simplification).
export const VIEW = { x: 179175, z: 273905, ux: .72, uz: .69 };
export function hillView(x, z) {
  const dx = x - VIEW.x, dz = z - VIEW.z, f = dx * VIEW.ux + dz * VIEW.uz, s = Math.abs(dx * VIEW.uz - dz * VIEW.ux);
  return f < 0 || f > 60 ? 0 : f < 17 && s < 9 + f * .5 ? 2 : s < 14 + f * .7 ? 1 : 0;
}
// walls: white and cream first, then sky blue, mint, pink, butter, apricot, lilac
export const WALLS = [0xeeeae0, 0xe6e2d6, 0xf0e6cc, 0xa9cfe2, 0x8fbfd9, 0xbfe0ea, 0xa7d8c8, 0xbfe0c4, 0xf0bfc0, 0xeba9a6, 0xf4dc93, 0xefcf7a, 0xf2b98c, 0xc9bfe0, 0x7fb0cf, 0xe9e4da].map(hex);
export const ROOFS = [0x5287a5, 0x47789a, 0x6f9fb5, 0x659a88, 0x7dab96, 0xb8735a, 0xc78b69, 0xb9bcb8, 0xcfcdc4, 0xa8aaa8, 0xc9ad72, 0x9a9c98].map(hex);
export const GABLE = [0x4d8fb8, 0x3f7fae, 0xb9684f, 0xc47a5a, 0x5fa58f, 0x6d7278].map(hex);
export const hillHash = (x, z, s = 0) => { let h = Math.imul(Math.round(x * 4) + s * 7919, 374761393) + Math.imul(Math.round(z * 4) - s * 104729, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
// the slopes beside the village (Ami-dong, lower Gamcheon) have the same small painted houses, only fewer of them: share by eye
const beside = (x, z) => x > 178880 && x < 179760 && z > 273560 && z < 274560;
// long: metres along the building. Schools and flats of more than 24 m on these slopes get plain cream walls, never a pastel of the houses.
export function paintHill(wall, roof, x, z, h = 3, long = 0) {
  if (long > 24) {
    if (!beside(x, z)) return false;
    const m = Math.max(.3, (wall[0] + wall[1] + wall[2]) / 3);
    wall[0] = m * 1.05; wall[1] = m; wall[2] = m * .9;
    return true;
  }
  if (h < 9 && beside(x, z) && !hillHome(x, z) && hillHash(x, z, 3) < .6) {
    const w = WALLS[Math.floor(hillHash(x, z) * WALLS.length)], r = ROOFS[Math.floor(hillHash(x, z, 1) * ROOFS.length)];
    for (let i = 0; i < 3; i++) { wall[i] = wall[i] * .25 + w[i] * .7; roof[i] = roof[i] * .3 + r[i] * .65; }
    return true;
  }
  if (h >= 9 || !hillHome(x, z)) return false;
  const w = WALLS[Math.floor(hillHash(x, z) * WALLS.length)], r = ROOFS[Math.floor(hillHash(x, z, 1) * ROOFS.length)], k = .86 + hillHash(x, z, 2) * .16;
  for (let i = 0; i < 3; i++) { wall[i] = w[i] * k; roof[i] = r[i] * k; }
  roof.home = hillHash(x, z, 4) < .8; // plain walls down to the lane, one house in five keeps a shop front
  return true;
}
