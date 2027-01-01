// public/data/rail-tunnels.bin, written by scripts/build-rail-tunnels.mjs. No imports: the build, the page and the tests
// share this file. One tunnel: { nm, w (inner width, m), kind, tracks: [[[x, z], ...], ...], leads: [[a, b], ...] }, tracks
// from mouth to mouth. The first a and the last b points of a track repeat the piece of the map that reaches into the tube.
const { round, floor } = Math;
const MAGIC = 0x4e545251; // 'QRTN'
export const SURVEYED = 0; // both mouths, the line and the width from the digital topographic map
export const CURVED = 1;   // both mouths from the map of the tracks, the line in between a curve (estimate)
export const ROUTED = 3;   // both mouths from a passenger line that runs through, its path between them a smoothed copy (estimate)
export const MOUTH = 2;    // one mouth, where it leads is not known: the line ends inside the hill

export function encodeBores(list) {
  const out = [], text = new TextEncoder(), names = [...new Set(list.map(t => t.nm || ''))];
  const u = v => { while (v > 127) { out.push(v % 128 | 128); v = floor(v / 128); } out.push(v); };
  const z = v => u(v < 0 ? -2 * v - 1 : 2 * v);
  for (let i = 0; i < 4; i++) out.push(MAGIC >>> 8 * i & 255);
  u(names.length);
  for (const n of names) { const b = text.encode(n); u(b.length); out.push(...b); }
  u(list.length);
  let px = 0, pz = 0;
  for (const t of list) {
    u(t.kind); u(names.indexOf(t.nm || '')); u(round(t.w * 10)); u(t.tracks.length);
    for (const [i, P] of t.tracks.entries()) {
      const lead = t.leads?.[i] || [0, 0];
      u(P.length); u(lead[0]); u(lead[1]);
      let x = px, y = pz;
      P.forEach(([a, b], i) => { const X = round(a * 10), Z = round(b * 10); z(X - x); z(Z - y); x = X; y = Z; if (!i) { px = X; pz = Z; } });
    }
  }
  return Uint8Array.from(out);
}

export function decodeBores(buffer) {
  const b = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer), text = new TextDecoder();
  let o = 4, px = 0, pz = 0;
  const u = () => { let v = 0, s = 1, c; do { c = b[o++]; if (c === undefined) throw Error('Truncated rail tunnels'); v += (c & 127) * s; s *= 128; } while (c & 128); return v; };
  const z = () => { const v = u(); return v % 2 ? -(v + 1) / 2 : v / 2; };
  if ((b[0] | b[1] << 8 | b[2] << 16 | b[3] << 24) !== MAGIC) throw Error('Not a rail tunnel table');
  const names = Array.from({ length: u() }, () => { const n = u(); return text.decode(b.subarray(o, o += n)); });
  const list = Array.from({ length: u() }, (_, id) => {
    const kind = u(), nm = names[u()], w = u() / 10;
    const leads = [], tracks = Array.from({ length: u() }, () => {
      let x = px, y = pz;
      const n = u(); leads.push([u(), u()]);
      return Array.from({ length: n }, (_, i) => { x += z(); y += z(); if (!i) { px = x; pz = y; } return [x / 10, y / 10]; });
    });
    return { id, kind, nm, w, tracks, leads };
  });
  if (o !== b.length) throw Error('Unexpected rail tunnel data');
  return list;
}
