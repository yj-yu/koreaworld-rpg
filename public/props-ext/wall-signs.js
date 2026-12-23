// Shop boards and projecting signs that hang on the walls now, for whatever is hung there next to them: outdoor units of air conditioners
//   (alley-life.js, shop-ac.js, props/wall-units.js) and ducts. Nobody hangs a unit over a name board.
//   Boards: userData.rects of the street sign meshes (src/signs.js), seven numbers each [x, z, y0, y1, half width, nx, nz], and the same list
//   of floor-signs.js. Blades: userData.blades, four numbers [x, z, y0, y1]; they stand out from the wall at that point.
const OUT = 1.2, BLADE = .15, C = 8, key = (i, j) => i * 65536 + j;
let last = null;
// What wallSigns() would find now. Changes when a sign mesh comes or a street tile is replaced.
export const signsRev = st => [st?.signRev, st?.committedCount, globalThis.__floorSigns?.rev].join();
export function wallSigns(st) {
  const rev = signsRev(st), root = st?.root;
  if (last && last.rev === rev && last.root === root) return last;
  const grid = new Map(), none = [];
  let reach = 0;
  const add = (x, z, r) => { const k = key(Math.floor(x / C), Math.floor(z / C)), c = grid.get(k); if (c) c.push(r); else grid.set(k, [r]); };
  const boards = r => { for (let i = 0; i + 6 < (r?.length || 0); i += 7) { reach = Math.max(reach, r[i + 4]); add(r[i], r[i + 1], [r, i, true]); } };
  for (const g of root?.children || []) for (const { userData: { rects, blades: b } } of g.children) {
    boards(rects);
    for (let i = 0; i + 3 < (b?.length || 0); i += 4) add(b[i], b[i + 1], [b, i, false]);
  }
  boards(globalThis.__floorSigns?.rects);
  return last = {
    rev, root,
    // Is there a sign within hw m along the wall of the point x, z of a wall that faces nx, nz, between the heights y0 and y1?
    hit(x, z, nx, nz, y0, y1, hw) {
      const n = Math.ceil((Math.max(OUT, reach) + hw) / C), a = Math.floor(x / C), b = Math.floor(z / C);
      for (let i = a - n; i <= a + n; i++) for (let j = b - n; j <= b + n; j++) for (const [r, o, board] of grid.get(key(i, j)) || none) {
        if (y0 >= r[o + 3] || y1 <= r[o + 2]) continue;
        // a board counts along its own wall, so one round the corner keeps its end free too
        const dx = x - r[o], dz = z - r[o + 1], px = board ? r[o + 5] : nx, pz = board ? r[o + 6] : nz;
        if (Math.abs(dx * px + dz * pz) < OUT && Math.abs(dx * pz - dz * px) < hw + (board ? r[o + 4] : BLADE)) return true;
      }
      return false;
    },
  };
}
