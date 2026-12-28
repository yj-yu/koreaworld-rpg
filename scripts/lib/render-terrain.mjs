// 런타임이 실제로 그리는 지방 지형 cover(물 3 등)를 노드에서 같은 코드로 만든다: src/korea-stream.js buildTerrain을 그대로 부르고,
// 브라우저가 받는 온라인 자료(openfreemap MVT 바다,물 면, terrarium DEM, korea-atlas.json cfg.urls)를 같이 받는다(키 없음).
// 노드엔 OffscreenCanvas, createImageBitmap이 없어 DEM이 빠지고 2 km 개요 높이로 대신하므로(항구 바다가 50 m로 떠서 땅이 됨) pngjs로 대신 푼다.
// 캐시(raw/는 .gitignore):
//   raw/terrain-cache/<sha1(url)>: 받은 온라인 타일(타일 묶음 이름이 날짜판이라 처음 받은 tilejson을 계속 씀, 지우면 새 판을 받음)
//   raw/terrain-cover/<tx>_<tz>_<key>.bin: 만든 1 km 타일 cover. key = korea-stream.js, chunk-decode.js와 그 칸 m_, r_, lc_ 파일 내용의 sha1
// 사용: const { coverAt } = await renderTerrain(); await coverAt(x, z) (src/streamer.js coverAt처럼 가장 가까운 10 m 칸)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { PNG } from 'pngjs';

const ROOT = path.resolve(import.meta.dirname, '../..'), NET = path.join(ROOT, 'raw/terrain-cache'), COV = path.join(ROOT, 'raw/terrain-cover');
const sha = b => crypto.createHash('sha1').update(b).digest('hex');
let ready = null;

export function renderTerrain({ offline = false } = {}) {
  return ready ||= (async () => {
    fs.mkdirSync(NET, { recursive: true }); fs.mkdirSync(COV, { recursive: true });
    globalThis.createImageBitmap ||= async blob => { const p = PNG.sync.read(Buffer.from(await blob.arrayBuffer())); return { width: p.width, height: p.height, data: p.data, close() {} }; };
    globalThis.OffscreenCanvas ||= class { constructor(w, h) { this.d = new Uint8ClampedArray(w * h * 4); } getContext() { const c = this; return { clearRect() { c.d.fill(0); }, drawImage(b) { c.d.set(b.data.subarray(0, c.d.length)); }, getImageData() { return { data: c.d }; } }; } };
    const realFetch = globalThis.fetch, ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
    const stats = { net: 0, cached: 0, built: 0, coverHit: 0 };
    globalThis.fetch = async url => {
      const s = String(url);
      if (/^https?:/.test(s)) {
        if (offline) return new Response(null, { status: 404 });
        const f = path.join(NET, sha(s));
        if (fs.existsSync(f + '.404')) return new Response(null, { status: 404 });
        if (!fs.existsSync(f)) {
          stats.net++;
          let r;
          for (let k = 0; k < 4; k++) {
            try {
              r = await realFetch(s);
              // tests/helpers/rendered-terrain.mjs deliberately blocks online requests with 599.
              if (r.ok || r.status === 404 || r.status === 599) break;
            } catch { r = null; }
            if (k < 3) await new Promise(z => setTimeout(z, 1500 * (k + 1)));
          }
          if (!r?.ok) { if (r?.status === 404) fs.writeFileSync(f + '.404', ''); else throw new Error(`[render-terrain] fetch failed ${s}`); return new Response(null, { status: 404 }); }
          fs.writeFileSync(f, Buffer.from(await r.arrayBuffer()));
        } else stats.cached++;
        return new Response(fs.readFileSync(f), { status: 200 });
      }
      const fp = path.join(ROOT, 'public', s.replace(/^\.?\//, ''));
      if (fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => ab(b) }; }
      return new Response(null, { status: 404 });
    };
    const { createKoreaStreamer } = await import('../../src/korea-stream.js');
    const { decodeTerrainTile } = await import('../../src/chunk-decode.js');
    const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8'));
    const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
    await kr.readyP;
    const codeKey = sha(fs.readFileSync(path.join(ROOT, 'public/app-ext/korea-stream.js')) + fs.readFileSync(path.join(ROOT, 'src/chunk-decode.js')) + (offline ? 'off' : 'on'));
    const fileKey = new Map(), fk = f => { if (!fileKey.has(f)) { const p = path.join(ROOT, 'public/korea', f); fileKey.set(f, fs.existsSync(p) ? sha(fs.readFileSync(p)) : '-'); } return fileKey.get(f); };
    const mem = new Map();
    const tileOf = async (tx, tz) => {
      const k = tx + '_' + tz; if (mem.has(k)) return mem.get(k);
      // 1 km 지형 타일 = 500 m 칸 2x2, 16 km 매크로 칸 하나 안(1 km 경계는 16 km 경계와 맞음), lc는 같은 16 km 칸
      const gx = (tx * 2) >> 5, gz = (tz * 2) >> 5, key = sha(codeKey + fk(`m_${gx}_${gz}.bin`) + fk(`r_${gx}_${gz}.bin`) + fk(`lc_${gx}_${gz}.bin`)).slice(0, 16), f = path.join(COV, `${k}_${key}.bin`);
      let t;
      if (fs.existsSync(f)) { const b = fs.readFileSync(f); t = { n: b.readUInt16LE(0), cover: b.subarray(2) }; stats.coverHit++; }
      else {
        const buf = await kr.buildTerrain(tx, tz, undefined, false);
        if (!buf) t = { n: 0, cover: null };
        else {
          const d = decodeTerrainTile(buf, 1);
          t = { n: d.n, cover: d.cover };
          // The streamer can still draw provisional ground after a failed DEM
          // or vector request. A later run must get another chance to build it.
          // Confirmed 404s are resolved sources, as in the offline renderer.
          if (!kr.demMissed(tx, tz)) {
            const b = Buffer.alloc(2 + d.cover.length);
            b.writeUInt16LE(d.n, 0);
            Buffer.from(d.cover).copy(b, 2);
            fs.writeFileSync(f, b);
          }
        }
        stats.built++;
      }
      t.x0 = tx * 1000 - 20; t.z0 = tz * 1000 - 20;
      if (mem.size > 600) mem.delete(mem.keys().next().value); mem.set(k, t); return t;
    };
    const look = (t, x, z) => { if (!t.cover) return -1; const i = Math.round((x - t.x0) / 10), j = Math.round((z - t.z0) / 10); return t.cover[j * t.n + i]; };
    return {
      stats, tileOf,
      // The disk cache stores cover alone. Quay ramps need the same
      // triangulated elevations as the client, only for the landing tile.
      async fullTile(tx, tz) {
        const bytes = await kr.buildTerrain(tx, tz, undefined, false);
        if (!bytes) throw Error('Missing terrain tile ' + [tx, tz]);
        return decodeTerrainTile(bytes, 1);
      },
      coverAt: async (x, z) => look(await tileOf(Math.floor(x / 1000), Math.floor(z / 1000)), x, z),
      // 이미 받은 타일에서만(없으면 -1)
      coverNow: (x, z) => { const t = mem.get(Math.floor(x / 1000) + '_' + Math.floor(z / 1000)); return t ? look(t, x, z) : -1; },
    };
  })();
}
