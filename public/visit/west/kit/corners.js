// Corners that are alike in every way (place, normal, colour, picture, bone) are kept once and named by an index: about a third less to hold.
export function shareCorners(THREE, geo) {
  const parts = Object.values(geo.attributes), n = parts[0].count, bytes = parts.map(a => new Uint8Array(a.array.buffer, a.array.byteOffset, a.array.byteLength)), size = bytes.map(b => b.length / n);
  const seen = new Map(), first = [], index = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    let key = ''; bytes.forEach((b, k) => { for (let j = i * size[k]; j < (i + 1) * size[k]; j++) key += String.fromCharCode(b[j]); });
    let at = seen.get(key); if (at === undefined) { seen.set(key, at = first.length); first.push(i); } index[i] = at;
  }
  for (const [name, a] of Object.entries(geo.attributes)) {
    const w = a.itemSize, less = new a.array.constructor(first.length * w); first.forEach((i, at) => { for (let j = 0; j < w; j++) less[at * w + j] = a.array[i * w + j]; });
    geo.setAttribute(name, new THREE.BufferAttribute(less, w, a.normalized));
  }
  geo.setIndex(new THREE.BufferAttribute(first.length < 65536 ? new Uint16Array(index) : index, 1));
}
