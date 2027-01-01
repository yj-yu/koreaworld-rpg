// The reduced copy of the fetched ways that is kept in the repository (data/roads/osm-maxspeed-kr.bin.gz), so that the
// bake and its --check run without the network: limit, kind of road and the line in whole game metres. No names, no tags.
// Layout (gzip): 'KSM1', then per way: limit / 10, kind, point count (varint), first point and steps (zigzag varints).
import { gunzipSync, gzipSync } from 'node:zlib';

const MAGIC = 'KSM1';

export function encodeSnapshot(ways) {
  const out = [...Buffer.from(MAGIC)];
  const u = v => { while (v > 127) { out.push(v % 128 | 128); v = Math.floor(v / 128); } out.push(v); };
  const s = v => u(v < 0 ? -2 * v - 1 : 2 * v);
  for (const w of ways) {
    // whole metres; a point that rounds onto the one before it adds nothing
    const P = [];
    for (let i = 0; i + 1 < w.pts.length; i += 2) { const x = Math.round(w.pts[i]), z = Math.round(w.pts[i + 1]); if (!P.length || x !== P.at(-2) || z !== P.at(-1)) P.push(x, z); }
    if (P.length < 4) continue;
    out.push(w.kmh / 10, w.kind); u(P.length / 2);
    for (let i = 0; i < P.length; i += 2) { s(P[i] - (i ? P[i - 2] : 0)); s(P[i + 1] - (i ? P[i - 1] : 0)); }
  }
  return gzipSync(Uint8Array.from(out), { level: 9 });
}

export function decodeSnapshot(bytes) {
  const b = gunzipSync(bytes), ways = [];
  if (b.subarray(0, 4).toString() !== MAGIC) throw Error('Not a maxspeed snapshot');
  let o = 4;
  const u = () => { let v = 0, m = 1, k; do { if (o >= b.length) throw Error('Truncated maxspeed snapshot'); k = b[o++]; v += (k & 127) * m; m *= 128; } while (k & 128); return v; };
  const s = () => { const v = u(); return v % 2 ? -(v + 1) / 2 : v / 2; };
  while (o < b.length) {
    const kmh = b[o++] * 10, kind = b[o++], n = u(), pts = new Array(n * 2);
    for (let i = 0; i < n * 2; i += 2) { pts[i] = s() + (i ? pts[i - 2] : 0); pts[i + 1] = s() + (i ? pts[i - 1] : 0); }
    ways.push({ kmh, kind, pts });
  }
  return ways;
}
