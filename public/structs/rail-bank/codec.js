// public/data/rail-crossings.bin (scripts/build-rail-crossings.mjs): places where a regional track on the ground meets a
// road. No imports: the build, the page and the tests share this file. One entry: { x, z, r }, metres, r the half width of
// the stretch of track that has to stay on the ground.
const MAGIC = 0x4e425251; // 'QRBN'
const { floor, round } = Math;

export function encodeCrossings(list) {
  const out = [], u = v => { while (v > 127) { out.push(v % 128 | 128); v = floor(v / 128); } out.push(v); }, s = v => u(v < 0 ? -2 * v - 1 : 2 * v);
  for (let i = 0; i < 4; i++) out.push(MAGIC >>> 8 * i & 255);
  u(list.length);
  let px = 0, pz = 0;
  for (const c of list) { const x = round(c.x), z = round(c.z); s(x - px); s(z - pz); u(round(c.r)); px = x; pz = z; }
  return Uint8Array.from(out);
}

export function decodeCrossings(buffer) {
  const b = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  if ((b[0] | b[1] << 8 | b[2] << 16 | b[3] << 24) !== MAGIC) throw Error('Not a rail crossing table');
  let o = 4, x = 0, z = 0;
  const u = () => { let v = 0, m = 1, c; do { c = b[o++]; if (c === undefined) throw Error('Truncated rail crossings'); v += (c & 127) * m; m *= 128; } while (c & 128); return v; }, s = () => { const v = u(); return v % 2 ? -(v + 1) / 2 : v / 2; };
  const list = Array.from({ length: u() }, () => { x += s(); z += s(); return { x, z, r: u() }; });
  if (o !== b.length) throw Error('Unexpected rail crossing data');
  return list;
}
