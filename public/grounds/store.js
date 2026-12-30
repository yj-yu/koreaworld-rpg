// The tiles of one group of grounds round the player: fetched when the player comes near, dropped when far away. No request is made for a tile that was never written.
import { TILE, tileName, tileRows } from './format.js';

const AHEAD = 1500;  // metres before the edge of a tile at which it is fetched
const KEEP = 6000;   // metres behind it at which it is dropped
const AGAIN = 20000; // ms until a failed request is tried again
const SQUARE = 500;
const AT_ONCE = 300; // rows read before other work gets its turn: the largest tiles hold over 16,000, too many for one frame of a phone

// Each batch gives the event loop a turn. Chaining timers can add
// several frames of delay on dense tiles even when decoding is cheap.
function yieldBatch() {
  if (globalThis.scheduler?.yield) return globalThis.scheduler.yield();
  return new Promise(done => (globalThis.setImmediate || setTimeout)(done));
}

let index;
const INDEX = 'data/grounds/index.json'; // which tiles there are; the tiles stand beside it
const root = () => new URL(INDEX, globalThis.document?.baseURI ?? 'http://localhost/');

export async function fetchFile(name, signal) {
  const r = await fetch(new URL(name, root()), signal ? { signal } : undefined);
  if (!r.ok) throw new Error(name + ' ' + r.status);
  return name.endsWith('.json') ? r.json() : new Uint8Array(await r.arrayBuffer());
}

// Two signed 15-bit indices fit in a small integer even on 32-bit V8.
// Outside that range keep the pair intact rather than wrapping an axis.
const key = (i, j) => i >= -16384 && i < 16384 && j >= -16384 && j < 16384
  ? i * 32768 + j + 16384 : i + ',' + j;

const squareOf = (x, z) => key(Math.floor(x / SQUARE), Math.floor(z / SQUARE));

/** Store a single site directly. Only crowded squares need a list, in source order. */
function put(tile, s) {
  const k = squareOf(s.x, s.z);
  const old = tile.of.get(k);
  if (!old) tile.of.set(k, Array.isArray(s) ? [s] : s);
  else if (Array.isArray(old)) old.push(s);
  else tile.of.set(k, [old, s]);
  tile.most = Math.max(tile.most, s.r);
}

/**
 * decode(row, x, z, i): a site { x, z, r, ... } from the numbers of a row, whose middle is x, z in metres.
 * near(x, z, r): the sites of the tiles that have come, whose circle reaches within r. Always the same objects while their tile is kept.
 */
export function createStore(group, decode, { get = fetchFile, clock = Date.now, indexTile } = {}) {
  const tiles = new Map();
  let known = null;
  let asked = false;
  let failedAt;

  const list = async () => {
    index ||= get('index.json').catch(e => {
      index = null;
      throw e;
    });
    const all = (await index).groups[group] || [];
    known = new Set();
    for (let i = 0; i < all.length; i += 2) known.add(key(all[i], all[i + 1]));
  };

  async function load(gx, gz, k, tile) {
    try {
      // Only the tile belongs to this store. The shared index must survive
      // another group leaving, even while its response body is in flight.
      const name = tileName(group, gx, gz);
      let bytes;
      if (get === fetchFile && typeof AbortController === 'function') {
        tile.request = new AbortController();
        try {
          bytes = await get(name, tile.request.signal);
        } finally {
          tile.request = null;
        }
      } else {
        bytes = await get(name);
      }
      const current = () => tiles.get(k) === tile;
      if (!current()) return;
      if (indexTile) {
        const result = await indexTile(bytes, gx * TILE, gz * TILE, squareOf, decode, current);
        if (current()) Object.assign(tile, result);
        return;
      }
      const read = { of: new Map(), most: 0 };
      let i = 0;
      for (const row of tileRows(bytes)) {
        if (i && i % AT_ONCE === 0) await yieldBatch();
        if (!current()) return; // dropped while it was on its way
        const s = decode(row, gx * TILE + row[0] / 10, gz * TILE + row[1] / 10, i++);
        if (s) put(read, s);
      }
      Object.assign(tile, read);
    } catch {
      if (tiles.get(k) === tile) tile.failed = clock();
    }
  }

  // Remove the owner before signalling cancellation. A delayed response,
  // including one from a client that ignores abort, cannot publish again.
  function retire(k, tile) {
    tiles.delete(k);
    tile.request?.abort();
  }

  const gap = (v, g) => Math.max(g * TILE - v, v - (g + 1) * TILE, 0);
  // A readiness poll must request and retire the same tiles as a visit,
  // but it must not open any lazy squares or collect nearby sites.
  function prepare(x, z) {
    if (!known) {
      if (!asked && (failedAt === undefined || clock() - failedAt >= AGAIN)) {
        asked = true;
        failedAt = undefined;
        list().catch(() => {
          failedAt = clock();
          asked = false;
        });
      }
      return false;
    }
    const [gx, gz] = [Math.floor(x / TILE), Math.floor(z / TILE)];
    for (let i = gx - 1; i <= gx + 1; i++) {
      for (let j = gz - 1; j <= gz + 1; j++) {
        const k = key(i, j);
        if (!known.has(k) || Math.hypot(gap(x, i), gap(z, j)) > AHEAD) continue;
        const old = tiles.get(k);
        if (old && (old.failed === undefined || clock() - old.failed <= AGAIN)) continue;
        const tile = { i, j };
        tiles.set(k, tile);
        load(i, j, k, tile);
      }
    }
    for (const [k, tile] of tiles) {
      if (Math.hypot(gap(x, tile.i), gap(z, tile.j)) > KEEP) retire(k, tile);
    }
    return true;
  }

  return {
    tiles,
    /** True once each nearby tile has arrived or failed. */
    ready(x, z) {
      if (!prepare(x, z)) return failedAt !== undefined;
      for (const t of tiles.values()) {
        if (!t.of && t.failed === undefined && Math.hypot(gap(x, t.i), gap(z, t.j)) <= AHEAD) return false;
      }
      return true;
    },
    near(x, z, r) {
      const out = [];
      if (!prepare(x, z)) return out;
      for (const tile of tiles.values()) {
        if (!tile.of) continue;
        const far = r + tile.most;
        for (let i = Math.floor((x - far) / SQUARE); i <= Math.floor((x + far) / SQUARE); i++) {
          for (let j = Math.floor((z - far) / SQUARE); j <= Math.floor((z + far) / SQUARE); j++) {
            const bucket = tile.of.get(key(i, j));
            if (!bucket) continue;
            if (Array.isArray(bucket)) {
              for (const s of bucket) {
                // A square often holds hundreds of bucket. Only check the circle inside its bounds.
                const limit = r + s.r;
                const dx = s.x - x;
                if (Math.abs(dx) >= limit) continue;
                const dz = s.z - z;
                if (Math.abs(dz) < limit && Math.hypot(dx, dz) < limit) out.push(s);
              }
            } else if (Math.hypot(bucket.x - x, bucket.z - z) < r + bucket.r) out.push(bucket);
          }
        }
      }
      return out;
    },
    clear() {
      for (const [k, tile] of tiles) retire(k, tile);
    },
  };
}
