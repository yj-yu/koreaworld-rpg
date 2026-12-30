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

// A road pack covers 1,024 cells. Keep byte positions for surveyed cells,
// leaving the 96-cell page cache responsible for decoded road profiles.
export function indexWalks(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  if (bytes.length < 5 || new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true) !== WALK_MAGIC)
    throw Error('Not a footway pack');
  let pos = 4;
  function uint() {
    // Most distances and run lengths occupy a single byte.
    const first = bytes[pos++];
    if (first < 128) return first;
    if (first === undefined) throw Error('Truncated footway pack');
    let value = first & 127;
    for (let shift = 7; shift <= 28; shift += 7) {
      const c = bytes[pos++];
      if (c === undefined) throw Error('Truncated footway pack');
      if (shift === 28 && c > 15) throw Error('Invalid footway integer');
      value |= (c & 127) << shift;
      if (c < 128) return value >>> 0;
    }
  }

  // Count fields and optional cycle tracks use the same cursor in both
  // passes. Scanning a pack allocates no arrays for roads, runs or nodes.
  function readCell(decode) {
    const key = (bytes[pos] | bytes[pos+1] << 8 | bytes[pos+2] << 16 | bytes[pos+3] << 24) >>> 0;
    pos += 4;
    const count = uint();
    const roads = decode ? new Array(count) : null;
    let i = 0;
    for (let r = 0; r < count; r++) {
      i += uint();
      const sides = decode ? [null, null] : null;
      for (let side = 0; side < 2; side++) {
        let s = 0;
        const runs = uint();
        if (decode) sides[side] = new Array(runs);
        for (let j = 0; j < runs; j++) {
          const nodes = uint();
          const run = decode ? new Array(nodes) : null;
          for (let k = 0; k < nodes; k++) {
            const v = uint();
            if (decode) {
              s += v >>> 1;
              const w = bytes[pos] / 10;
              run[k] = v & 1 ? [s, w, bytes[pos+1] / 10, bytes[pos+2] / 10] : [s, w, 0, 0];
            }
            pos += v & 1 ? 3 : 1;
          }
          if (decode) sides[side][j] = run;
        }
      }
      if (decode) roads[r] = { i, sides };
    }
    if (decode) return { key, roads };
  }

  // Small packs store one pair per cell. Use direct lookup in dense
  // towns, where scanning the slot list for every visit would cost more.
  const count = uint();
  if (count > 1024) throw Error('Invalid footway slot count');
  const slots = new Uint16Array(count), dense = count >= 128;
  const Offset = bytes.length < 65536 ? Uint16Array : Uint32Array;
  const offsets = new Offset(dense ? 1024 : count);
  if (!dense) slots.fill(1024);
  for (let i = 0; i < count; i++) {
    const slot = uint();
    if (slot >= 1024 || (dense ? offsets[slot] : slots.includes(slot)))
      throw Error('Invalid footway slot');
    slots[i] = slot;
    offsets[dense ? slot : i] = pos;
    readCell(false);
  }
  if (pos !== bytes.length) throw Error('Unexpected footway data');
  return {
    keys: () => slots.values(),
    get(slot) {
      if (!Number.isInteger(slot) || slot < 0 || slot >= 1024) return;
      const start = offsets[dense ? slot : slots.indexOf(slot)];
      if (!start) return;
      pos = start;
      return readCell(true);
    },
  };
}

// Builders and offline audits still consume the complete map.
export function decodeWalks(buffer) {
  const index = indexWalks(buffer);
  const cells = new Map();
  for (const slot of index.keys()) cells.set(slot, index.get(slot));
  return cells;
}
