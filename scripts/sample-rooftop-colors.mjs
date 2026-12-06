#!/usr/bin/env node
/**
 * Seoul World RPG — Rooftop Color Sampling & Calibration Pipeline (T14)
 *
 * Modes:
 *   1. --ortho-dir=<dir>
 *      Samples real RGB pixels inside each building footprint from orthoimage PNG tiles
 *      (worldfile .pgw/.wld or chunk-aligned ortho_{tx}_{tz}.png), maps to nearest
 *      ROOF_PALETTE index, packs into b.flags bits 2..7 (0-byte chunk overhead), and
 *      records rooftopSource: "ortho-measured" in public/chunks/manifest.json.
 *
 *   2. --calibrate-chunks
 *      Deterministic Seoul architectural typology calibration (Korean green urethane
 *      waterproofing, weathered concrete, Hanok charcoal giwa, steel mechanical decks,
 *      terracotta, industrial blue metal). Explicitly records rooftopSource:
 *      "calibrated-estimate" per CLAUDE.md §2 (never labeled as ortho-measured).
 *
 * Options:
 *   --dry-run           Inspect & compute stats without writing chunk files or manifest
 *   --limit=<N>         Process at most N chunks (for fast smoke testing)
 *   --chunks-dir=<dir>  Override chunks directory (default: public/chunks)
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {
  CHUNK_SIZE, BFLAG_GLASS, ROOF_PALETTE,
  decodeChunk, encodeChunk, packRoofFlags, unpackRoofIndex, nearestRoofPaletteIndex,
} from '../src/chunk-format.js';

const args = process.argv.slice(2);
const getArg = (prefix) => {
  const hit = args.find(a => a.startsWith(prefix + '='));
  return hit ? hit.slice(prefix.length + 1) : null;
};
const hasFlag = (name) => args.includes(name);

const ORTHO_DIR = getArg('--ortho-dir');
const CALIBRATE = hasFlag('--calibrate-chunks');
const DRY_RUN = hasFlag('--dry-run');
const LIMIT = Number(getArg('--limit') || 0);
const CHUNKS_DIR = path.resolve(getArg('--chunks-dir') || 'public/chunks');

if (!ORTHO_DIR && !CALIBRATE) {
  console.error('Usage: node scripts/sample-rooftop-colors.mjs (--ortho-dir=<dir> | --calibrate-chunks) [--dry-run] [--limit=N]');
  process.exit(1);
}

// Deterministic hash [0, 1) matching chunk-worker.js
function rnd(a, b) {
  let h = Math.imul((a * 73856093) ^ (b * 19349663), 2654435761);
  h ^= h >>> 13; h = Math.imul(h, 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// ── Minimal zero-dependency 8-bit RGB/RGBA PNG decoder for --ortho-dir ──
function decodePngRgb(buf) {
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  for (let i = 0; i < 8; i++) {
    if (buf[i] !== sig[i]) throw new Error('Invalid PNG signature');
  }
  let width = 0, height = 0, bitDepth = 0, colorType = 0;
  const idatParts = [];
  let o = 8;
  while (o + 8 <= buf.length) {
    const len = buf.readUInt32BE(o);
    const type = buf.toString('ascii', o + 4, o + 8);
    const data = buf.subarray(o + 8, o + 8 + len);
    o += 12 + len;
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === 'IDAT') {
      idatParts.push(data);
    } else if (type === 'IEND') {
      break;
    }
  }
  if (bitDepth !== 8 || (colorType !== 2 && colorType !== 6)) {
    throw new Error(`Unsupported PNG format (bitDepth=${bitDepth}, colorType=${colorType}); expected 8-bit RGB/RGBA`);
  }
  if (width <= 0 || height <= 0) {
    throw new Error(`Invalid PNG dimensions (${width}x${height})`);
  }
  const bpp = colorType === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idatParts));
  const stride = width * bpp;
  if (raw.length < height * (stride + 1)) {
    throw new Error(`Truncated PNG image data (${raw.length} < ${height * (stride + 1)})`);
  }
  const out = new Uint8Array(width * height * bpp);

  const paeth = (a, b, c) => {
    const p = a + b - c;
    const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
    return (pa <= pb && pa <= pc) ? a : (pb <= pc ? b : c);
  };

  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const rowIn = y * (stride + 1) + 1;
    const rowOut = y * stride;
    for (let x = 0; x < stride; x++) {
      const val = raw[rowIn + x];
      const a = x >= bpp ? out[rowOut + x - bpp] : 0;
      const b = y > 0 ? out[rowOut - stride + x] : 0;
      const c = (x >= bpp && y > 0) ? out[rowOut - stride + x - bpp] : 0;
      let recon = val;
      if (filter === 1) recon = (val + a) & 255;
      else if (filter === 2) recon = (val + b) & 255;
      else if (filter === 3) recon = (val + ((a + b) >> 1)) & 255;
      else if (filter === 4) recon = (val + paeth(a, b, c)) & 255;
      out[rowOut + x] = recon;
    }
  }
  return { width, height, bpp, data: out };
}

function loadOrthoTiles(orthoDir) {
  const tiles = [];
  if (!fs.existsSync(orthoDir)) {
    throw new Error(`Ortho directory not found: ${orthoDir}`);
  }
  const entries = fs.readdirSync(orthoDir).filter(f => /\.png$/i.test(f));
  for (const fn of entries) {
    const fullPath = path.join(orthoDir, fn);
    const base = fn.replace(/\.png$/i, '');
    const wfPath = ['.pgw', '.wld', '.pngw'].map(ext => path.join(orthoDir, base + ext)).find(p => fs.existsSync(p));
    let world = null;
    if (wfPath) {
      const lines = fs.readFileSync(wfPath, 'utf8').trim().split(/\r?\n/).map(Number);
      if (lines.length >= 6 && lines.every(Number.isFinite)) {
        // Worldfile in local Seoul meter coordinates: [pxSizeX, rotY, rotX, pxSizeZ(neg), originX, originZ]
        world = { dx: lines[0], dz: lines[3], x0: lines[4], z0: lines[5] };
      }
    } else {
      const m = /^ortho_(-?\d+)_(-?\d+)$/i.exec(base);
      if (m) {
        const tx = Number(m[1]), tz = Number(m[2]);
        world = { tx, tz, chunkAligned: true };
      }
    }
    if (!world) continue;
    let png;
    try {
      png = decodePngRgb(fs.readFileSync(fullPath));
    } catch (err) {
      console.warn(`[sample-rooftop-colors] Skipping corrupt/unsupported ortho tile ${fn}: ${err.message}`);
      continue;
    }
    if (world.chunkAligned) {
      world.dx = CHUNK_SIZE / png.width;
      world.dz = CHUNK_SIZE / png.height;
      world.x0 = world.tx * CHUNK_SIZE;
      world.z0 = world.tz * CHUNK_SIZE;
    }
    const minX = Math.min(world.x0, world.x0 + world.dx * png.width);
    const maxX = Math.max(world.x0, world.x0 + world.dx * png.width);
    const minZ = Math.min(world.z0, world.z0 + world.dz * png.height);
    const maxZ = Math.max(world.z0, world.z0 + world.dz * png.height);
    tiles.push({ fn, png, world, minX, maxX, minZ, maxZ });
  }
  return tiles;
}

function sampleOrthoColor(tiles, pts, cx, cz) {
  for (const tile of tiles) {
    if (cx < tile.minX || cx > tile.maxX || cz < tile.minZ || cz > tile.maxZ) continue;
    const { png, world } = tile;
    const samples = [[cx, cz]];
    const n = pts.length >> 1;
    // Sample centroid + up to 4 interior points halfway toward polygon vertices
    const step = Math.max(1, Math.floor(n / 4));
    for (let i = 0; i < n && samples.length < 5; i += step) {
      samples.push([(cx + pts[i * 2]) * 0.5, (cz + pts[i * 2 + 1]) * 0.5]);
    }
    let sr = 0, sg = 0, sb = 0, cnt = 0;
    for (const [wx, wz] of samples) {
      const px = Math.floor((wx - world.x0) / world.dx);
      const py = Math.floor((wz - world.z0) / world.dz);
      if (px < 0 || py < 0 || px >= png.width || py >= png.height) continue;
      const off = (py * png.width + px) * png.bpp;
      sr += png.data[off];
      sg += png.data[off + 1];
      sb += png.data[off + 2];
      cnt++;
    }
    if (cnt > 0) {
      return nearestRoofPaletteIndex(sr / (cnt * 255), sg / (cnt * 255), sb / (cnt * 255));
    }
  }
  return 0;
}

// ── Seoul architectural typology rooftop calibration (calibrated-estimate) ──
function pickWeighted(r, pairs) {
  let acc = 0;
  for (const [idx, w] of pairs) {
    acc += w;
    if (r < acc) return idx;
  }
  return pairs[pairs.length - 1][0];
}

function calibrateSeoulRoofIndex(b, cx, cz, area) {
  const h = b.h;
  const k = b.k;
  const isGlass = !!(b.flags & BFLAG_GLASS);
  const r = rnd(Math.round(cx * 3) + 17, Math.round(cz * 3) + 31);

  // Historic central Seoul Hanok zone heuristic (Bukchon / Seochon / Ikseon / Eunpyeong)
  const inHistoricCore = cx > -2200 && cx < 2400 && cz > -2800 && cz < 600;

  if (k === 5) {
    // Religious / temple / church: dark giwa, brown heritage, slate metal, terracotta
    return pickWeighted(r, [[8, 0.38], [15, 0.24], [9, 0.22], [6, 0.16]]);
  }
  if (k === 6) {
    // Industrial / warehouse: blue industrial metal, slate metal, cool steel, dark asphalt
    return pickWeighted(r, [[11, 0.34], [9, 0.28], [10, 0.22], [5, 0.16]]);
  }
  if (k === 7) {
    // Civic / government / hospital: cool steel deck, light concrete, roof garden, grey concrete
    return pickWeighted(r, [[10, 0.32], [4, 0.26], [12, 0.16], [3, 0.16], [14, 0.10]]);
  }
  if (k === 4) {
    // School / university: green urethane, light concrete, ochre gravel, terracotta
    return pickWeighted(r, [[1, 0.34], [2, 0.22], [4, 0.20], [7, 0.14], [6, 0.10]]);
  }
  if (k === 1) {
    // Apartments (아파트): weathered/light concrete slabs, high-rise mechanical decks, green urethane
    if (h >= 36) {
      return pickWeighted(r, [[4, 0.34], [3, 0.26], [14, 0.18], [10, 0.14], [1, 0.08]]);
    }
    return pickWeighted(r, [[3, 0.30], [4, 0.24], [1, 0.22], [2, 0.14], [5, 0.10]]);
  }
  if (k === 2) {
    // Low-rise residential / villa / Hanok
    if (h <= 6.2 && area <= 260 && inHistoricCore && r < 0.62) {
      return 8; // Hanok dark charcoal giwa
    }
    if (h <= 6.0 && area <= 190 && r < 0.18) {
      return 8; // Scattered traditional giwa houses
    }
    // Iconic Seoul residential green urethane waterproofing + terracotta + concrete
    return pickWeighted(r, [
      [1, 0.32],  // Seoul green urethane
      [2, 0.20],  // Weathered green urethane
      [6, 0.16],  // Terracotta / reddish waterproof
      [3, 0.14],  // Weathered concrete
      [5, 0.08],  // Dark asphalt/concrete
      [7, 0.06],  // Warm beige/ochre
      [15, 0.04], // Dark brown shingle
    ]);
  }
  // k === 3 (commercial / office / mixed) and k === 0 (default)
  if (isGlass || h >= 32) {
    // High-rise glass / office towers: cool steel mechanical decks, concrete slabs, dark roof
    return pickWeighted(r, [[10, 0.34], [4, 0.24], [3, 0.20], [5, 0.12], [12, 0.10]]);
  }
  if (h >= 14) {
    // Mid-rise commercial: concrete, green urethane, slate metal, dark concrete
    return pickWeighted(r, [[3, 0.28], [1, 0.24], [2, 0.16], [5, 0.14], [9, 0.10], [4, 0.08]]);
  }
  // Low-rise neighborhood commercial (근린생활시설): strong Seoul green urethane presence
  return pickWeighted(r, [[1, 0.34], [2, 0.20], [3, 0.18], [6, 0.12], [5, 0.10], [13, 0.06]]);
}

function main() {
  const t0 = Date.now();
  const manifestPath = path.join(CHUNKS_DIR, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`manifest.json not found in ${CHUNKS_DIR}`);
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const orthoTiles = ORTHO_DIR ? loadOrthoTiles(path.resolve(ORTHO_DIR)) : [];
  if (ORTHO_DIR && orthoTiles.length === 0) {
    throw new Error(`No georeferenced PNG ortho tiles found in ${ORTHO_DIR}`);
  }

  let files = fs.readdirSync(CHUNKS_DIR)
    .filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f))
    .sort();
  if (LIMIT > 0) files = files.slice(0, LIMIT);

  const hist = new Array(ROOF_PALETTE.length).fill(0);
  let chunksProcessed = 0;
  let chunksModified = 0;
  let buildingsTotal = 0;
  let buildingsUpdated = 0;
  let totalByteDelta = 0;

  for (const fn of files) {
    const fullPath = path.join(CHUNKS_DIR, fn);
    const origBuf = fs.readFileSync(fullPath);
    const ab = origBuf.buffer.slice(origBuf.byteOffset, origBuf.byteOffset + origBuf.byteLength);
    const ch = decodeChunk(ab);
    let dirty = false;

    for (const b of ch.buildings) {
      buildingsTotal++;
      const P = b.pts;
      const n = P.length >> 1;
      if (n < 3) continue;
      let cx = 0, cz = 0, area2 = 0;
      for (let i = 0; i < n; i++) {
        const x = P[i * 2], z = P[i * 2 + 1];
        const j = (i + 1) % n;
        cx += x; cz += z;
        area2 += x * P[j * 2 + 1] - P[j * 2] * z;
      }
      cx /= n; cz /= n;
      const area = Math.abs(area2) * 0.5;

      let roofIdx = 0;
      if (ORTHO_DIR) {
        roofIdx = sampleOrthoColor(orthoTiles, P, cx, cz);
      } else {
        roofIdx = calibrateSeoulRoofIndex(b, cx, cz, area);
      }

      if (roofIdx > 0) {
        const nextFlags = packRoofFlags(b.flags, roofIdx);
        if (nextFlags !== b.flags) {
          b.flags = nextFlags;
          dirty = true;
          buildingsUpdated++;
        }
        hist[roofIdx]++;
      } else {
        hist[unpackRoofIndex(b.flags)]++;
      }
    }

    chunksProcessed++;
    if (dirty) {
      const encoded = encodeChunk(ch.tx, ch.tz, ch.buildings, ch.roads);
      const delta = encoded.byteLength - origBuf.byteLength;
      if (delta !== 0) {
        throw new Error(`Chunk ${fn} byte size changed by ${delta} B (expected 0-byte overhead!)`);
      }
      totalByteDelta += delta;
      chunksModified++;
      if (!DRY_RUN) {
        fs.writeFileSync(fullPath, Buffer.from(encoded));
      }
    }
  }

  const source = ORTHO_DIR ? 'ortho-measured' : 'calibrated-estimate';
  if (!DRY_RUN) {
    manifest.rooftopMeta = {
      source,
      updatedAt: new Date().toISOString(),
      chunksProcessed,
      chunksModified,
      buildingsTotal,
      buildingsUpdated,
      paletteSize: ROOF_PALETTE.length - 1,
      byteDelta: totalByteDelta,
    };
    fs.writeFileSync(manifestPath, JSON.stringify(manifest));
  }

  const ms = Date.now() - t0;
  console.log(`Rooftop color pipeline complete (${source}${DRY_RUN ? ', DRY-RUN' : ''}) in ${ms}ms`);
  console.log(`  chunks:    ${chunksProcessed} processed, ${chunksModified} modified, byteDelta=${totalByteDelta} B`);
  console.log(`  buildings: ${buildingsTotal.toLocaleString()} total, ${buildingsUpdated.toLocaleString()} updated`);
  const top = hist
    .map((cnt, idx) => ({ idx, cnt, pct: buildingsTotal ? +(cnt * 100 / buildingsTotal).toFixed(1) : 0 }))
    .filter(x => x.cnt > 0)
    .sort((a, b) => b.cnt - a.cnt);
  console.log('  palette distribution:', top.map(x => `#${x.idx}:${x.pct}%`).join(', '));
}

main();
