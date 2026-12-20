// Offline sampling. Interpolate on the renderer's actual diagonal, including
// the extra midpoints in narrow streams. No water is painted onto dry paths.
const CELL = 10;
const bin = n => Math.floor(n / CELL);
const key = (x, z) => x + ',' + z;

export function surfaceAt({ pos, idx }) {
  const cells = new Map();
  for (let i = 0; i < idx.length; i += 3) {
    const a = 3*idx[i], b = 3*idx[i+1], c = 3*idx[i+2];
    const x = pos[a], z = pos[a+2];
    const u = pos[b]-x, v = pos[c]-x, w = pos[b+2]-z, l = pos[c+2]-z;
    const det = u*l-v*w;
    if (!Number.isFinite(det)) throw Error('invalid surface triangle');
    if (!det) continue;
    const triangle = { x, z, u, v, w, l, det, a:pos[a+1], b:pos[b+1], c:pos[c+1] };
    const xmin = bin(Math.min(x, pos[b], pos[c])), xmax = bin(Math.max(x, pos[b], pos[c]));
    const zmin = bin(Math.min(z, pos[b+2], pos[c+2])), zmax = bin(Math.max(z, pos[b+2], pos[c+2]));
    // Include exact tile edges, even when a lookup falls into the next bin.
    for (let j = zmin; j <= zmax; j++) for (let k = xmin; k <= xmax; k++) {
      const id = key(k, j);
      if (!cells.has(id)) cells.set(id, []);
      cells.get(id).push(triangle);
    }
  }
  return (x, z) => {
    for (const t of cells.get(key(bin(x), bin(z))) || []) {
      const r = x-t.x, s = z-t.z;
      const f = (r*t.l-s*t.v)/t.det, k = (s*t.u-r*t.w)/t.det;
      if (f >= -1e-6 && k >= -1e-6 && f+k <= 1.000001) return t.a*(1-f-k)+t.b*f+t.c*k;
    }
    return null;
  };
}

// UV0.x is water height minus the visible bed, in metres. It is a visual
// estimate. UV0.y distinguishes the surveyed mesh from distant dry terrain.
// Interpolation makes the shore exactly zero on shared triangle boundaries.
export function shoreChannels(tile) {
  if (!tile.lake?.idx?.length) return {};
  const ground = surfaceAt(tile), water = surfaceAt(tile.lake);
  function build({ pos }, sample, sign) {
    const uv = new Float32Array(pos.length / 3 * 2);
    for (let i = 0, j = 0; i < pos.length; i += 3, j += 2) {
      const opposite = sample(pos[i], pos[i+2]);
      if (Number.isFinite(opposite)) {
        uv[j] = sign*(pos[i+1]-opposite);
        uv[j+1] = 1;
      } else {
        uv[j] = -2;
      }
    }
    return uv;
  }
  return { land: build(tile, water, -1), stream: build(tile.lake, ground, 1) };
}
