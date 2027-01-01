// everland.bin: one line of JSON, the shapes, the ways and their times.
/** Reads everland.bin: the shapes and the ways */
export function unpack(buf) {
  const bytes = new Uint8Array(buf), cut = bytes.indexOf(10) + 1, head = JSON.parse(new TextDecoder().decode(bytes.subarray(0, cut))), { n, i } = head; let o = cut;
  const take = (Type, count) => { const a = new Type(buf.slice(o, o + count * Type.BYTES_PER_ELEMENT)); o += count * Type.BYTES_PER_ELEMENT; return a; };
  const pos = take(Int16Array, n * 4), normal = take(Int8Array, n * 4), color = take(Uint8Array, n * 4), index = take(Uint16Array, i), ways = {};
  for (const w of head.ways) { const raw = take(Int16Array, w.n * 7), times = take(Uint16Array, w.m), rows = new Float32Array(w.n * 7); for (let k = 0; k < w.n * 7; k++) rows[k] = k % 7 < 3 ? raw[k] / 200 * (w.unit || 1) : raw[k] / 32767; ways[w.name] = { ...w, rows, times: Float32Array.from(times, v => v / 250) }; }
  return { head, pos, normal, color, index, ways, end: o };
}
