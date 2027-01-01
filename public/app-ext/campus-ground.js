// The ground of a mapped campus: lawns, planting beds, car parks and courts with their real outlines, and where trees stand.
//
// The terrain is drawn from points 10 m apart, which turns a lawn between two footpaths into a blur. scripts/build-campus-ground.py cuts
// the OpenStreetMap outlines to those same triangles, and shapeGround() puts the pieces into the tile before it goes to the graphics
// card. They are part of the terrain mesh: same material (grass, winter, rain and snow included), no draw call, nothing to do per frame.
// The colour of a vertex is all the terrain shader needs to know what grows or lies there.
const SITES = [{ id: 'kaist', tiles: ['33,132', '34,132', '33,133', '34,133'] }];
const PAVED = 6, WOOD = 1, LAWN = 32, BED = 5, SIDE = 100, CELL = 10;
// Metres above the bare ground, so that no two layers share a plane. Turf on Korean campuses lies a few centimetres higher than the paving.
const lift = c => c === LAWN ? .06 : c === BED ? .045 : c === PAVED ? 0 : c === WOOD ? .015 : .03;
// Nobody paves a bank steeper than this (height of the unit normal, about 20 degrees). It is drawn as grass, an estimate.
const BANK = .94;
export const KINDS = ['zelk', 'pine', 'gink'];

// The work is cut into short turns: a phone would stand still for a tenth of a second if a tile were done in one go.
const TURN = 3;
async function inTurns(steps) {
  for (let t = performance.now(); ;) {
    const { done, value } = steps.next();
    if (done) return value;
    if (performance.now() - t > TURN) { await new Promise(go => setTimeout(go)); t = performance.now(); }
  }
}
const atOnce = steps => { let r; do r = steps.next(); while (!r.done); return r.value; };

export const readGround = bytes => atOnce(reading(bytes));
function* reading(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.length), out = new Map();
  if (v.getUint32(0, true) !== 0x3147434b) throw new Error('campus ground: unknown file');
  let o = 8;
  for (let n = v.getUint16(4, true); n--;) {
    const tx = v.getInt16(o, true), tz = v.getInt16(o + 2, true), points = v.getUint16(o + 4, true), tris = v.getUint16(o + 6, true), trees = v.getUint16(o + 8, true), lots = v.getUint16(o + 10, true);
    const tile = { tx, tz, points: [], tris: [], trees: [], lots: [] };
    o += 12;
    for (let i = 0; i < points; i++, o += 3) tile.points.push([v.getUint16(o, true), bytes[o + 2]]);
    for (let i = 0; i < tris; i++) {
      if (!(i & 127)) yield;
      const t = { t: v.getUint16(o, true), base: bytes[o + 2], cut: [] };
      const cuts = bytes[o + 3]; o += 4;
      for (let k = 0; k < cuts; k++) {
        const c = bytes[o], corners = bytes[o + 1] * 2, faces = bytes[o + 2] * 3;
        t.cut.push({ c, uv: bytes.subarray(o + 3, o + 3 + corners), f: bytes.subarray(o + 3 + corners, o + 3 + corners + faces) });
        o += 3 + corners + faces;
      }
      tile.tris.push(t);
    }
    for (let i = 0; i < trees; i++, o += 6) tile.trees.push([tx * 1000 + v.getUint16(o, true) / 50, tz * 1000 + v.getUint16(o + 2, true) / 50, bytes[o + 4] / 10, bytes[o + 5]]);
    for (let i = 0; i < lots; i++, o += 3) tile.lots.push([tx * 8 + bytes[o] % 8, tz * 8 + (bytes[o] >> 3), bytes[o + 1], bytes[o + 2]]);
    out.set(tx + ',' + tz, tile);
  }
  return out;
}

const loads = new Map(), lots = new Map();
// How a 125 m square of a campus is paved, [direction, material] for src/lot-grid.js: its buildings are one model there, not lots.
export const lotOf = (gx, gz) => lots.get(gx + ',' + gz);
// The ground of a 1 km terrain tile, or null. Without the file the plain terrain stays.
export function groundOf(tx, tz) {
  const site = SITES.find(s => s.tiles.includes(tx + ',' + tz));
  if (!site) return null;
  let task = loads.get(site.id);
  if (!task) {
    // The PC conversion runs this in Node, without a page to resolve against.
    const name = `data/campus-ground-${site.id}.bin`;
    loads.set(site.id, task = fetch(globalThis.document?.baseURI ? new URL(name, document.baseURI) : name).then(async r => {
      if (!r.ok) throw new Error('campus ground ' + r.status);
      const tiles = await inTurns(reading(new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())));
      for (const t of tiles.values()) for (const [gx, gz, ...how] of t.lots) lots.set(gx + ',' + gz, how);
      return tiles;
    }));
    task.catch(e => { console.warn(e); setTimeout(() => loads.delete(site.id), 1e4); });
  }
  return task.then(m => m.get(tx + ',' + tz) || null, () => null);
}

// Cover of the 10 m points (105 x 105 with two points of margin): steps, plants and sounds follow it. Water stays water.
export function coverGround(tile, cover) {
  for (const [q, c] of tile.points) {
    const at = ((q / 101 | 0) + 2) * 105 + q % 101 + 2;
    if (cover[at] !== 3) cover[at] = c;
  }
}

// Broad, slow changes of tone instead of a new one at every point: a cut edge must not show in the colour.
const tone = (x, z) => .97 + .03 * Math.sin(x * .071 + Math.sin(z * .043) * 2) + .025 * Math.sin(z * .093 + x * .031);

// `mesh` is a finished terrain tile { tx, tz, pos, norm, col, idx }. Its triangles on the campus take the mapped surfaces.
export const shapeGround = (tile, mesh, colours) => atOnce(shaping(tile, mesh, colours));
function* shaping(tile, mesh, colours) {
  const { pos, norm, col, idx } = mesh, W = SIDE + 1, x0 = tile.tx * 1000, z0 = tile.tz * 1000;
  const P = [], N = [], C = [], I = [], shared = new Map(), seam = new Map(), first = pos.length / 3, base = idx.slice();
  const put = (x, y, z, nx, ny, nz, c) => {
    const k = tone(x, z), [r, g, b] = colours[c];
    P.push(x, y + lift(c), z); N.push(nx, ny, nz); C.push(r * k, g * k, b * k);
    return first + P.length / 3 - 1;
  };
  const corner = (q, c) => {
    if (c === PAVED) { const k = tone(pos[q * 3], pos[q * 3 + 2]); for (let m = 0; m < 3; m++) col[q * 3 + m] = colours[c][m] * k; return q; } // bare paving keeps the point it has
    const key = q * 64 + c; let v = shared.get(key);
    if (v === undefined) shared.set(key, v = put(pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2], norm[q * 3], norm[q * 3 + 1], norm[q * 3 + 2], c));
    return v;
  };
  let n = 0;
  for (const { t, base: whole, cut } of tile.tris) {
    if (!(++n & 63)) yield;
    const cell = t >> 1, i = cell % SIDE, j = cell / SIDE | 0, a = j * W + i, b = a + 1, c = a + W, d = c + 1, at = cell * 6 + (t & 1) * 3;
    // Banks are split along the other diagonal (quadFlip in src/chunk-decode.js), and a cut-out has no triangle.
    if (t & 1 ? idx[at] !== b || idx[at + 1] !== c : idx[at] !== a || idx[at + 2] !== b) continue;
    const steep = whole === PAVED && (norm[a * 3 + 1] + norm[b * 3 + 1] + norm[c * 3 + 1] + norm[d * 3 + 1]) / 4 < BANK;
    for (let k = 0; k < 3; k++) base[at + k] = corner(idx[at + k], steep ? BED : whole);
    if (steep) continue;
    const [A, B, D] = t & 1 ? [d, c, b] : [a, b, c]; // from the right angle: along x, along z
    for (const { c: cls, uv, f } of cut) {
      const at = [];
      for (let k = 0; k < uv.length; k += 2) {
        // Pieces of neighbouring triangles share the points on the line between them.
        const key = ((j * 255 + uv[k + 1]) * 25501 + i * 255 + uv[k]) * 64 + cls, old = seam.get(key);
        if (old !== undefined) { at.push(old); continue; }
        const u = uv[k] / 255, v = uv[k + 1] / 255, s = t & 1 ? 1 - u : u, w = t & 1 ? 1 - v : v;
        const mix = (m, n) => m[A * 3 + n] * (1 - s - w) + m[B * 3 + n] * s + m[D * 3 + n] * w;
        const made = put(x0 + (i + u) * CELL, mix(pos, 1), z0 + (j + v) * CELL, mix(norm, 0), mix(norm, 1), mix(norm, 2), cls);
        seam.set(key, made); at.push(made);
      }
      for (let k = 0; k < f.length; k += 3) {
        const [p, q, r] = [f[k] * 2, f[k + 1] * 2, f[k + 2] * 2];
        const up = (uv[q + 1] - uv[p + 1]) * (uv[r] - uv[p]) - (uv[q] - uv[p]) * (uv[r + 1] - uv[p + 1]) > 0;
        I.push(at[f[k]], at[f[up ? k + 1 : k + 2]], at[f[up ? k + 2 : k + 1]]);
      }
    }
  }
  yield;
  const join = (a, b) => { const o = new Float32Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
  mesh.pos = join(pos, P); mesh.norm = join(norm, N); mesh.col = join(col, C);
  mesh.idx = new (first + P.length / 3 > 65535 ? Uint32Array : Uint16Array)(base.length + I.length);
  mesh.idx.set(base); mesh.idx.set(I, base.length);
  mesh.bs[3] += .1;
  return mesh;
}

// ---- trees ----
// They wait for their tile, because only its mesh knows how high the ground is, and are planted again when a finer tile replaces it.
const standing = new Map(), planters = new Set();
function footed(tile, mesh) {
  const x0 = tile.tx * 1000, z0 = tile.tz * 1000, W = SIDE + 1, y = q => mesh.pos[q * 3 + 1];
  return tile.trees.map(([x, z, h, kind]) => {
    const fx = Math.min(SIDE - .001, (x - x0) / CELL), fz = Math.min(SIDE - .001, (z - z0) / CELL), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, a = j * W + i;
    const foot = u + v <= 1 ? y(a) + (y(a + 1) - y(a)) * u + (y(a + W) - y(a)) * v : y(a + W + 1) + (y(a + W) - y(a + W + 1)) * (1 - u) + (y(a + 1) - y(a + W + 1)) * (1 - v);
    return [x, z, h, KINDS[kind], foot];
  });
}
// Called for every finished terrain tile outside Seoul, returns at once when it holds no campus.
export async function dressTile(mesh, colours) {
  if (mesh.empty) return mesh;
  const tile = await groundOf(mesh.tx, mesh.tz);
  if (!tile) return mesh;
  const key = mesh.tx + ',' + mesh.tz, points = footed(tile, mesh);
  await inTurns(shaping(tile, mesh, colours));
  standing.set(key, points);
  for (const plant of planters) plant(key, points);
  return mesh;
}
// plant(key, points) runs for each tile that is there and each that comes. Returns the way to stop it.
export function onTrees(plant) {
  planters.add(plant);
  for (const [key, points] of standing) plant(key, points);
  return () => planters.delete(plant);
}

// Satellite classes for school grounds and sports pitches. A 16 km raster has
// 1,600 rows of 25 blocks. Most blocks are all zero outside cities. Keep
// the same six cached rasters, with one shared empty block per raster.
export function packGroundClasses(u8) {
  const words = new Uint32Array(u8.buffer, u8.byteOffset + 8, 640000);
  const blocks = new Uint16Array(40000);
  let next = 1;
  for (let i = 0; i < words.length; i += 16) {
    for (let j = i; j < i + 16; j++) {
      if (!words[j]) continue;
      blocks[i >>> 4] = next++;
      break;
    }
  }
  if (blocks.byteLength + next * 64 >= u8.byteLength) return { bytes: u8, blocks: null };
  const packed = new Uint32Array(next * 16);
  for (let k = 0; k < blocks.length; k++) {
    if (!blocks[k]) continue;
    const src = k * 16, dst = blocks[k] * 16;
    for (let j = 0; j < 16; j++) packed[dst + j] = words[src + j];
  }
  return { bytes: new Uint8Array(packed.buffer), blocks };
}

// Eviction before idle must release the raster.
function compactWhenIdle(ref) {
  const current = ref.deref();
  if (current) Object.assign(current, packGroundClasses(current.bytes));
}

export function schoolRaster(u8) {
  if (typeof requestIdleCallback !== 'function' || typeof WeakRef !== 'function') return packGroundClasses(u8);
  const raster = { bytes: u8, blocks: null };
  requestIdleCallback(compactWhenIdle.bind(null, new WeakRef(raster)), { timeout: 3000 });
  return raster;
}

// SKSP is the deployment-only counterpart of SKSG. Each of the 40,000
// bits marks one non-empty 64-cell run. Count the set bits preceding a
// run in its word to locate its data without allocating a dense raster.
function count16(n) {
  n -= (n >>> 1) & 0x5555;
  n = (n & 0x3333) + ((n >>> 2) & 0x3333);
  return (((n + (n >>> 4)) & 0x0f0f) * 257 >>> 8) & 31;
}

export function packedSchoolRaster(u8) {
  if (u8.byteLength < 5008 || (u8.byteLength - 5008) % 64) throw Error('Invalid school blocks');
  const header = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (header.getUint32(0, true) !== 0x50534b53 || header.getUint16(4, true) !== 1600 ||
      header.getUint16(6, true) !== 10) throw Error('Invalid school header');
  const masks = new Uint16Array(2500), blocks = new Uint16Array(2500);
  let base = 0;
  for (let i = 0; i < masks.length; i++) {
    const bits = header.getUint16(8 + i * 2, true);
    masks[i] = bits;
    blocks[i] = base;
    base += count16(bits);
  }
  if (5008 + base * 64 !== u8.byteLength) throw Error('School block count mismatch');
  return { bytes: u8.subarray(5008), masks, blocks };
}

// Both grids are aligned at 10 m. Clip the halo at each macro boundary.
export function copySchoolGround({ bytes, blocks, masks }, x, z, out, n) {
  const start = Math.max(0, -x), end = Math.min(n, 1600 - x);
  let any = false;
  for (let j = Math.max(0, -z); j < n && z + j < 1600; j++) {
    const row = (z + j) * 1600 + x;
    for (let i = start; i < end;) {
      const q = row + i;
      let src = q + 8, stop = end;
      if (blocks) {
        stop = Math.min(end, i + 64 - (q & 63));
        if (masks) {
          const word = q >>> 10, bits = masks[word], flag = 1 << ((q >>> 6) & 15);
          if (!(bits & flag)) { i = stop; continue; }
          src = (blocks[word] + count16(bits & (flag - 1))) * 64 + (q & 63);
        } else {
          const b = blocks[q >>> 6];
          if (!b) { i = stop; continue; }
          src = b * 64 + (q & 63);
        }
      }
      for (; i < stop; i++) {
        const v = bytes[src++];
        if (v) { out[j * n + i] = v; any = true; }
      }
    }
  }
  return any;
}
