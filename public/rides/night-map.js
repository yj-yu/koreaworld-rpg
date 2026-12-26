// The light of moving rides after dark, as one small colour map.
const FLOOD = .12; // share of the floodlights in the glow of a bulb (estimate)
/** Compute uv and bulb colours, restoring vertex alpha before upload */
export function lampData(color, index, n) {
  // After dark the bulbs (alpha 0 in the file) glow and floodlights show the rides in their own colours: a small map holds the colours of each
  // connected piece side by side, so that a face between two shades never runs over the colours of another piece.
  const uv = new Float32Array(n * 2), of = i => (color[4 * i] << 16 | color[4 * i + 1] << 8 | color[4 * i + 2]) * 2 + (color[4 * i + 3] ? 0 : 1);
  const up = Uint16Array.from({ length: n }, (_, i) => i), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < index.length; i += 3) { up[root(index[i + 1])] = root(index[i]); up[root(index[i + 2])] = root(index[i]); }
  const pieces = new Map(), strips = new Map(), row = [];
  for (let i = 0; i < n; i++) { const r = root(i), own = pieces.get(r) || pieces.set(r, []).get(r); if (!own.includes(of(i))) own.push(of(i)); }
  for (const own of pieces.values()) { const key = own.sort((a, b) => a - b).join(); if (!strips.has(key)) { strips.set(key, row.length); row.push(...own); } own.start = strips.get(key); }
  const glow = new Uint8Array(row.length * 4); row.forEach((c, i) => glow.set(c % 2 ? [255, 170, 72, 255] : [c >> 17, c >> 9 & 255, c >> 1 & 255].map(v => Math.round(v * FLOOD)).concat(255), i * 4));
  for (let i = 0; i < n; i++) { const own = pieces.get(root(i)); uv[2 * i] = (own.start + own.indexOf(of(i)) + .5) / row.length; uv[2 * i + 1] = .5; }
  for (let i = 0; i < n; i++) color[4 * i + 3] = 255;
  return { uv, glow };
}

// Regional rides have already assigned the strips on the shared worker.
export function nightMap(THREE, geo, n, lamps) {
  const { uv, glow } = lamps ?? lampData(geo.attributes.color.array, geo.index.array, n);
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); const night = new THREE.DataTexture(glow, glow.length / 4, 1); night.needsUpdate = true; return night;
}
