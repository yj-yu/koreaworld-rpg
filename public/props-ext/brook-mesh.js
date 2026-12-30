// Seongbukcheon in two draws: the stones, seats, railings and reeds near the viewer join the mesh of its walls (a second draw is the
// water). The walls of the whole stream stay in view, in long pieces away from the viewer. cheonggye-stream.js makes the parts.
const { max, min, abs, floor, cos, sin, hypot, PI } = Math;
export const FINE = 80, LOOSE = .35, CLOSE = 34; // metres of full detail each way, how far a long piece may leave the true line, reeds with three bent cards

// Samples a long piece may skip: every corner of every strip between a and b lies within LOOSE of the straight line.
// Walls and copings end at every bridge, so they keep a list of their own (cut).
export function coarse(pos, lay, cut = false) {
  const { n, strips } = lay, P = (j, k, e, c) => pos[((j * 2 * n) + k * 2 + e) * 3 + c], keep = [0], stops = new Set([n - 1]), own = strips.map((f, j) => !!f.open === cut ? j : -1).filter(j => j >= 0);
  if (cut) for (const f of strips) if (f.open) for (let k = 1; k < n; k++) if (f.open[k] !== f.open[k - 1]) stops.add(k);
  const near = (a, b) => { for (const j of own) for (const e of [0, 1]) { const A = [0, 1, 2].map(c => P(j, a, e, c)), B = [0, 1, 2].map(c => P(j, b, e, c)), u = B[0] - A[0], v = B[2] - A[2], L = u * u + v * v || 1; for (let k = a + 1; k < b; k++) { const x = P(j, k, e, 0) - A[0], z = P(j, k, e, 2) - A[2], t = (x * u + z * v) / L; if (abs(x * v - z * u) / Math.sqrt(L) > LOOSE || abs(P(j, k, e, 1) - A[1] - (B[1] - A[1]) * t) > LOOSE) return false; } } return true; };
  for (let a = 0; a < n - 1;) { let b = min(n - 1, a + 12); for (let k = a + 1; k < b; k++) if (stops.has(k)) { b = k; break; } while (b > a + 1 && !near(a, b)) b--; keep.push(a = b); }
  return keep;
}
// Triangles of the static strips for a viewer at s metres (sample number per metre: step)
export function strips(lay, far, s, step, fine = FINE) {
  const lo = (s - fine) / step, hi = (s + fine) / step, lists = far.map(F => { const K = []; let f = 0; for (let k = 0; k < lay.n; k++) { while (F[f] < k) f++; if (F[f] === k || lay.I[k] >= lo && lay.I[k] <= hi) K.push(k); } return K; });
  const out = []; lay.strips.forEach((q, j) => { const K = lists[q.open ? 1 : 0]; for (let i = 1; i < K.length; i++) { if (q.open?.[K[i - 1]]) continue; const a = j * 2 * lay.n + K[i - 1] * 2, b = j * 2 * lay.n + K[i] * 2; out.push(a, b, a + 1, a + 1, b, b + 1); } });
  for (const i of lay.ends) out.push(i); return out;
}
// Reeds as crossed cards: [x, y, z, turn, width, height, card, shade], away = metres from the viewer along the stream
export function reeds(list, range) {
  const pos = [], nor = [], uv = [], col = [], idx = [];
  for (const [away, [x, y, z, t, w, h0, card, shade]] of list) {
    const u = min(1, max(0, (away / range - .72) / .25)), size = 1 - u * u * (3 - 2 * u); if (size < .05) continue;
    const near = away < CLOSE, cards = near ? 3 : 2, rows = near ? 2 : 1, h = h0 * size, W = w * size;
    for (let k = 0; k < cards; k++) {
      const a = t + k * PI / cards + .2, c = cos(a), s = sin(a), o = pos.length / 3;
      for (let j = 0; j <= rows; j++) for (const e of [-1, 1]) { const v = j / rows, b = .1 * v * v * W; pos.push(x + c * e * .5 * W - s * b, y + v * h, z + s * e * .5 * W + c * b); nor.push(c * e * 57, 108, s * e * 57, 0); uv.push((card + (e < 0 ? .012 : .988)) * .25, v); col.push(min(255, shade * 200), 255, 255, 180); }
      for (let j = 0; j < rows; j++) { const q = o + j * 2; idx.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); }
    }
  }
  return { n: pos.length / 3, pos, nor, uv, col, idx };
}
// The mesh of the walls with room for what comes and goes behind its own vertices
export function fold(T, group, step) {
  const parts = group.children.map(mesh => { const g = mesh.geometry, lay = mesh.userData.lay; return { mesh, lay, base: g.attributes.position.count, far: [false, true].map(cut => coarse(g.attributes.position.array, lay, cut)) }; }), stone = parts.find(p => p.mesh.name === 'cgc-stone');
  let room = 0, count = 0;
  const grow = need => { // a new geometry only when the old one is too small
    if (need <= room) return; room = Math.ceil(need * 1.25 / 1024) * 1024; const g = stone.mesh.geometry, to = new T.BufferGeometry(), all = stone.base + room;
    for (const [k, A, n, unit] of [['position', Float32Array, 3], ['normal', Int8Array, 4, true], ['uv', Float32Array, 2], ['color', Uint8Array, 4, true]]) { const a = new A(all * n), old = g.attributes[k]; a.set(old.array.subarray(0, stone.base * n)); const b = new T.BufferAttribute(a, n, !!unit); b.setUsage(T.DynamicDrawUsage); to.setAttribute(k, b); }
    to.boundingSphere = g.boundingSphere; g.dispose(); stone.mesh.geometry = to;
  };
  const index = (p, list) => { const g = p.mesh.geometry, size = Math.max(list.length, 1), a = g.index; if (!a || a.array.length < size || !(a.array instanceof Uint32Array)) { g.setIndex(new T.BufferAttribute(new Uint32Array(Math.ceil(size * 1.25)), 1)); } g.index.array.set(list); g.index.clearUpdateRanges(); g.index.addUpdateRange(0, size); g.index.needsUpdate = true; g.setDrawRange(0, list.length); };
  return {
    parts, get triangles() { return count; },
    // s: the viewer along the stream, near: whether the banks are dressed, list: { n, pos, nor, uv, col, idx }
    set(s, list, fine = FINE) {
      const n = list.reduce((t, v) => t + v.n, 0); grow(n); let o = stone.base; const g = stone.mesh.geometry, A = g.attributes, tail = [];
      for (const v of list) { A.position.array.set(v.pos, o * 3); A.uv.array.set(v.uv, o * 2); A.color.array.set(v.col, o * 4); if (v.nor.length === v.n * 4) A.normal.array.set(v.nor, o * 4); else for (let i = 0; i < v.n; i++) for (let c = 0; c < 3; c++) A.normal.array[(o + i) * 4 + c] = v.nor[i * 3 + c] * 127; for (let i = 0; i < v.idx.length; i++) tail.push(v.idx[i] + o); o += v.n; }
      if (n) for (const a of Object.values(A)) { a.clearUpdateRanges(); a.addUpdateRange(stone.base * a.itemSize, n * a.itemSize); a.needsUpdate = true; }
      count = 0; for (const p of parts) { const own = strips(p.lay, p.far, s, step, fine); for (const i of p === stone ? tail : []) own.push(i); index(p, own); count += own.length / 3; }
    },
  };
}
