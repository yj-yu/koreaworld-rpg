// Corners that several triangles share are kept once. shapes() of rig.js writes three corners for each triangle; for a big mesh that is
// twice the memory it takes. The order of the triangles stays, so a draw range counted in corners is the same range of the index.

/** generator: the same geometry with an index. Pauses now and then */
export function* weld(THREE, g) {
  const list = Object.entries(g.attributes), n = g.attributes.position.count, bits = list.map(([, a]) => new Uint8Array(a.array.buffer, a.array.byteOffset, a.array.byteLength)), step = list.map(([, a]) => a.array.BYTES_PER_ELEMENT * a.itemSize);
  let size = 1; while (size < n * 2) size *= 2;
  const table = new Int32Array(size).fill(-1), index = new Uint32Array(n), first = new Uint32Array(n); let kept = 0;
  const same = (a, b) => { for (let k = 0; k < bits.length; k++) { const B = bits[k], s = step[k]; for (let i = a * s, j = b * s, e = i + s; i < e; i++, j++) if (B[i] !== B[j]) return false; } return true; };
  for (let v = 0; v < n; v++) {
    let h = 2166136261; for (let k = 0; k < bits.length; k++) { const B = bits[k], s = step[k]; for (let i = v * s, e = i + s; i < e; i++) h = Math.imul(h ^ B[i], 16777619); }
    let at = (h ^ h >>> 15) & size - 1; while (table[at] >= 0 && !same(first[table[at]], v)) at = at + 1 & size - 1;
    if (table[at] < 0) { first[kept] = v; table[at] = kept++; } index[v] = table[at];
    if (v % 9000 === 8999) yield;
  }
  for (const [name, a] of list) { const k = a.itemSize, out = new a.array.constructor(kept * k); for (let i = 0; i < kept; i++) for (let c = 0, f = first[i] * k; c < k; c++) out[i * k + c] = a.array[f + c]; g.setAttribute(name, new THREE.BufferAttribute(out, k, a.normalized)); }
  g.setIndex(new THREE.BufferAttribute(kept < 65536 ? new Uint16Array(index) : index, 1)); return g;
}
