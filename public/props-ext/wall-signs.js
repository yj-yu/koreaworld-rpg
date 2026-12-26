// Shop boards and projecting signs that hang on the walls now, for whatever is hung there next to them: outdoor units of air conditioners
//   (alley-life.js, shop-ac.js, props/wall-units.js) and ducts. Nobody hangs a unit over a name board.
//   Boards: userData.rects of the street sign meshes (src/signs.js), seven numbers each [x, z, y0, y1, half width, nx, nz], and the same list
//   of floor-signs.js and of the church fronts (props/church-blocks.js) and nurseries (nurseries.js). Blades: userData.blades, four numbers [x, z, y0, y1]; they stand out from the wall at that point.
const OUT = 1.2, BLADE = .15, C = 8, key = (i, j) => i * 65536 + j;
let last = null;
// What wallSigns() would find now. Changes when a sign mesh comes or a street tile is replaced.
const part = v => v == null ? '' : '' + v; // same as Array.prototype.join, without the array
export const signsRev = st => part(st?.signRev) + ',' + part(st?.committedCount) + ',' + part(globalThis.__floorSigns?.rev) + ',' + part(globalThis.__churchFronts?.rev) + ',' + part(globalThis.__nurseries?.rev);
// The grid keeps no small array per sign: source lists in src (board flag in sB), every sign an index into sI (list) and sO (offset),
//   sorted by cell (cell c holds cS[c] to cS[c + 1]); cells maps the cell key to c.
export function wallSigns(st) {
  const rev = signsRev(st), root = st?.root;
  if (last && last.rev === rev && last.root === root) return last;
  const src = [], sB = [];
  let N = 0, reach = 0;
  const take = (r, board) => { const k = (r?.length || 0) / (board ? 7 : 4) | 0; if (k) { src.push(r); sB.push(board); N += k; } };
  for (const g of root?.children || []) for (const { userData: { rects, blades } } of g.children) { take(rects, true); take(blades, false); }
  take(globalThis.__floorSigns?.rects, true);
  take(globalThis.__churchFronts?.rects, true);
  take(globalThis.__nurseries?.rects, true);
  const cells = new Map(), cellOf = new Int32Array(N), cnt = [], sI = new Int32Array(N), sO = new Int32Array(N);
  for (let s = 0, t = 0; s < src.length; s++) {
    const r = src[s], board = sB[s], w = board ? 7 : 4;
    for (let i = 0; i + w - 1 < r.length; i += w, t++) {
      if (board) reach = Math.max(reach, r[i + 4]);
      const k = key(Math.floor(r[i] / C), Math.floor(r[i + 1] / C));
      let c = cells.get(k);
      if (c === undefined) { cells.set(k, c = cnt.length); cnt.push(0); }
      cnt[c]++; cellOf[t] = c;
    }
  }
  const cS = new Int32Array(cnt.length + 1);
  for (let c = 0; c < cnt.length; c++) cS[c + 1] = cS[c] + cnt[c];
  const fill = cS.slice(0, cnt.length);
  for (let s = 0, t = 0; s < src.length; s++) {
    const r = src[s], w = sB[s] ? 7 : 4;
    for (let i = 0; i + w - 1 < r.length; i += w, t++) { const q = fill[cellOf[t]]++; sI[q] = s; sO[q] = i; }
  }
  return last = {
    rev, root,
    // Is there a sign within hw m along the wall of the point x, z of a wall that faces nx, nz, between the heights y0 and y1? skip: a list of boards not to count.
    hit(x, z, nx, nz, y0, y1, hw, skip) {
      const n = Math.ceil((Math.max(OUT, reach) + hw) / C), a = Math.floor(x / C), b = Math.floor(z / C);
      for (let i = a - n; i <= a + n; i++) for (let j = b - n; j <= b + n; j++) {
        const c = cells.get(key(i, j));
        if (c === undefined) continue;
        for (let q = cS[c], qe = cS[c + 1]; q < qe; q++) {
          const s = sI[q], r = src[s], o = sO[q], board = sB[s];
          if (r === skip || y0 >= r[o + 3] || y1 <= r[o + 2]) continue;
          // a board counts along its own wall, so one round the corner keeps its end free too
          const dx = x - r[o], dz = z - r[o + 1], px = board ? r[o + 5] : nx, pz = board ? r[o + 6] : nz;
          if (Math.abs(dx * px + dz * pz) < OUT && Math.abs(dx * pz - dz * px) < hw + (board ? r[o + 4] : BLADE)) return true;
        }
      }
      return false;
    },
  };
}
