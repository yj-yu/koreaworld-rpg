// Ground heights outside Seoul exactly as the game builds them (public/app-ext/korea-stream.js buildTerrain: radar bumps cut, streams,
// lakes), for generators that seat models on that ground. Map tiles come from MVT_DIR when set (x_y.pbf), else the live host;
// elevation tiles are kept in TERRARIUM_CACHE. natural: without the level ground of landmarks (regional-landmarks/bespoke), so that a
// generator that cuts a terrace gets the same terrace on every run. Returns { H(x, z), cover(x, z), kr } in world metres.
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
export async function koreaGround(x0, z0, x1, z1, { chunks: withChunks = false, natural = false } = {}) {
  const TC = process.env.TERRARIUM_CACHE || '/tmp/terrarium-cache', MV = process.env.MVT_DIR, net = globalThis.fetch;
  fs.mkdirSync(TC, { recursive: true });
  const answer = b => ({ ok: true, status: 200, json: async () => JSON.parse(b), text: async () => b.toString('utf8'), arrayBuffer: async () => ab(b), blob: async () => new Blob([b]) });
  globalThis.createImageBitmap = async blob => { const p = PNG.sync.read(Buffer.from(await blob.arrayBuffer())); return { data: p.data, close() {} }; };
  globalThis.OffscreenCanvas = class { getContext() { let d = new Uint8ClampedArray(262144); return { clearRect() { d.fill(0); }, drawImage(b) { d = new Uint8ClampedArray(b.data); }, getImageData() { return { data: d }; } }; } };
  globalThis.fetch = async url => {
    const s = String(url), t = s.match(/terrarium\/(\d+)\/(\d+)\/(\d+)\.png/), v = s.match(/(\d+)\/(\d+)\/(\d+)\.pbf/);
    if (t) { const f = path.join(TC, `${t[1]}_${t[2]}_${t[3]}.png`); if (!fs.existsSync(f)) { const { execFileSync } = await import('node:child_process'); execFileSync('curl', ['-sfL', '-o', f, s]); } return answer(fs.readFileSync(f)); }
    if (s.includes('openfreemap')) {
      if (!MV) return net(url);
      if (!v) return answer(Buffer.from(JSON.stringify({ tiles: ['https://tiles.openfreemap.org/planet/x/{z}/{x}/{y}.pbf'], minzoom: 0, maxzoom: 14 })));
      const f = path.join(MV, `${v[2]}_${v[3]}.pbf`); if (!fs.existsSync(f)) throw Error('no map tile ' + f); return answer(fs.readFileSync(f));
    }
    const f = path.join('public', s.replace(/^\.?\//, '').split('?')[0]);
    if (natural && f.endsWith('korea-atlas.json')) { const a = JSON.parse(fs.readFileSync(f, 'utf8')); a.cfg.pads = a.cfg.pads.filter(p => p[7] == null); return answer(Buffer.from(JSON.stringify(a))); }
    return fs.existsSync(f) ? answer(fs.readFileSync(f)) : { ok: false, status: 404, json: async () => { throw Error(s); }, arrayBuffer: async () => { throw Error(s); } };
  };
  try {
    await import('./world-static.mjs');
    const { createKoreaStreamer } = await import('../../src/korea-stream.js'), { decodeTerrainTile } = await import('../../src/chunk-decode.js');
    const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
    const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await kr.readyP;
    const T = new Map(), f = Math.floor;
    for (let a = f(x0 / 1000); a <= f(x1 / 1000); a++) for (let b = f(z0 / 1000); b <= f(z1 / 1000); b++) T.set(a + ',' + b, decodeTerrainTile(await kr.buildTerrain(a, b, undefined, false), 1));
    const tile = (x, z) => T.get(f(x / 1000) + ',' + f(z / 1000));
    const H = (x, z) => { const t = tile(x, z), fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell, i = f(fx), j = f(fz), u = fx - i, v = fz - j, g = (a, b) => t.heights[b * t.n + a];
      return u + v <= 1 ? g(i, j) + (g(i + 1, j) - g(i, j)) * u + (g(i, j + 1) - g(i, j)) * v : g(i + 1, j + 1) + (g(i, j + 1) - g(i + 1, j + 1)) * (1 - u) + (g(i + 1, j) - g(i + 1, j + 1)) * (1 - v); };
    const cover = (x, z) => { const t = tile(x, z); return t.cover[Math.round((z - t.z0) / t.cell) * t.n + Math.round((x - t.x0) / t.cell)]; };
    // roads { c, w, bridge, pts } and buildings { pts, h } of the 500 m chunks over the box, heroes already cut out
    let chunks = null;
    if (withChunks) {
      const { decodeChunk } = await import('../../src/chunk-format.js'); chunks = { roads: [], buildings: [] };
      for (let a = f(x0 / 500); a <= f(x1 / 500); a++) for (let b = f(z0 / 500); b <= f(z1 / 500); b++) {
        const raw = (await kr.buildChunk(a, b))?.raw; if (!raw) continue;
        const d = decodeChunk(raw), pairs = p => Array.from({ length: p.length >> 1 }, (_, i) => [p[2 * i], p[2 * i + 1]]);
        for (const r of d.roads) chunks.roads.push({ c: r.c, w: r.w, bridge: r.flags & 1, pts: pairs(r.pts) });
        for (const q of d.buildings) chunks.buildings.push({ h: q.h, pts: pairs(q.pts) });
      }
    }
    return { H, cover, kr, manifest, chunks };
  } finally { globalThis.fetch = net; }
}
