// The road triangles near a point. A 20 m cell of the road grid holds up to 2,400 of them, and every question about the ground (pavement or
// asphalt here? how high?) went through the bounds of all, 100 on average where the streets are busy. So a cell is cut into 4 m squares
// at the first question. Each square lists the triangles that reach into it, in their old order: the answers stay the same.
const CUT = 5;
let ramp = Uint16Array.from({ length: 4096 }, (_, i) => i);

function squares(cell, B, size, x, z) {
  const n = B.length / 4, ox = Math.floor(x / size) * size, oz = Math.floor(z / size) * size, F = { n: cell.s.length, B, ox, oz, at: null, list: ramp, from: 0, to: n };
  if (n <= 8) return F;
  // The square of a bound and of a point come from the same sum, which never falls while its number rises: a point inside the bounds of
  // a triangle always finds it in its square.
  const at = new Uint32Array(CUT * CUT + 1), k = CUT / size, sq = v => v > 0 ? v < CUT ? v | 0 : CUT - 1 : 0;
  const each = f => {
    for (let t = 0, q = 0; t < n; t++, q += 4) {
      const i1 = sq((B[q + 1] - ox) * k), j0 = sq((B[q + 2] - oz) * k), j1 = sq((B[q + 3] - oz) * k);
      for (let i = sq((B[q] - ox) * k); i <= i1; i++) for (let j = j0; j <= j1; j++) f(i * CUT + j, t);
    }
  };
  each(c => { at[c + 1]++; });
  for (let c = 0; c < CUT * CUT; c++) at[c + 1] += at[c];
  const list = n > 65535 ? new Uint32Array(at[CUT * CUT]) : new Uint16Array(at[CUT * CUT]), next = at.slice();
  each((c, t) => { list[next[c]++] = t; });
  F.at = at; F.list = list;
  return F;
}

// Triangles list[from] to list[to - 1] of the cell may lie under x, z. B: their bounds, four numbers each (triBounds). The record belongs
// to the cell: read it before asking the same cell again.
export function trisNear(cell, bounds, size, x, z) {
  let F = cell.near;
  if (!F || F.n !== cell.s.length) F = cell.near = squares(cell, bounds(cell), size, x, z);
  if (F.at) {
    const k = CUT / size, u = (x - F.ox) * k, v = (z - F.oz) * k, c = (u > 0 ? u < CUT ? u | 0 : CUT - 1 : 0) * CUT + (v > 0 ? v < CUT ? v | 0 : CUT - 1 : 0);
    F.from = F.at[c]; F.to = F.at[c + 1];
  }
  return F;
}
