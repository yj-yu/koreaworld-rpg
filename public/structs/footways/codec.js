// Packs of surveyed footways outside Seoul, public/data/regional-footways/<gx>_<gz>.bin, on the 16 km grid of the road tiles.
// Built by scripts/build-regional-footways.mjs. No imports: the page, the builder and the tests share it.
export const WALK_MAGIC = 0x314b4c57; // 'WLK1'

// cells: [{ tx, tz, key, roads: [{ i, sides: [runs, runs] }] }], sides left and right of the road's own direction.
// A run is a list of nodes [s, w, at, track]: metres along the road, then the width of the paved band, where the cycle track
// starts from the kerb and how wide it is, all to 0.1 m. A run of width 0 has no pavement. Between runs nothing was measured.
export function encodeWalks(cells) {
  const out = [], u = v => { if (!(v >= 0 && Number.isInteger(v))) throw Error('Not a whole number: ' + v); while (v > 127) { out.push(v & 127 | 128); v >>>= 7; } out.push(v); }, d = v => out.push(Math.max(0, Math.min(255, Math.round(v * 10))));
  for (let i = 0; i < 4; i++) out.push(WALK_MAGIC >>> 8 * i & 255);
  u(cells.length);
  for (const { tx, tz, key, roads } of cells) {
    u((tz & 31) << 5 | tx & 31);
    for (let i = 0; i < 4; i++) out.push(key >>> 8 * i & 255);
    u(roads.length);
    let last = 0;
    for (const { i, sides } of roads) {
      u(i - last); last = i;
      for (const runs of sides) {
        u(runs.length);
        let s = 0;
        for (const run of runs) {
          u(run.length);
          for (const [at, w, off, track] of run) { u((at - s) * 2 + (track ? 1 : 0)); s = at; d(w); if (track) { d(off); d(track); } }
        }
      }
    }
  }
  return Uint8Array.from(out);
}

// Gives cells by their place in the pack: number -> { key, roads }.
export function decodeWalks(buffer) {
  const b = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let o = 4;
  if ((b[0] | b[1] << 8 | b[2] << 16 | b[3] << 24) !== WALK_MAGIC) throw Error('Not a footway pack');
  const u = () => { let v = 0, k = 0, c; do { c = b[o++]; if (c === undefined) throw Error('Truncated footway pack'); v += (c & 127) * 2 ** k; k += 7; } while (c & 128); return v; };
  const list = f => Array.from({ length: u() }, f), cells = new Map();
  for (let n = u(); n--;) {
    const at = u(), key = (b[o] | b[o + 1] << 8 | b[o + 2] << 16 | b[o + 3] << 24) >>> 0;
    o += 4;
    let i = 0;
    cells.set(at, { key, roads: list(() => {
      i += u();
      return { i, sides: [0, 1].map(() => { let s = 0; return list(() => list(() => { const v = u(); s += v >> 1; const w = b[o++] / 10; return v & 1 ? [s, w, b[o++] / 10, b[o++] / 10] : [s, w, 0, 0]; })); }) };
    }) });
  }
  if (o !== b.length) throw Error('Unexpected footway data');
  return cells;
}
