// 교각 거부 목록 굽기: 워커의 onGround는 자기 청크 도로만 알아서, 이웃 청크에만 저장된 지상 차도 위에 교각을 세운다.
// 모든 청크를 실제 워커로 지어 지상 차도(c<=4, 교량 아님)와 상판을 모은 뒤, 기둥 자리가 이웃 청크 차도 위인 상판 꼭짓점을 적는다.
// 실행: node scripts/build-pier-veto.mjs (약 3분). 청크를 다시 구운 뒤 다시 돌린다. 출력: public/data/pier-veto.json
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), CH = ROOT + '/public/chunks';
const { decodeTerrainTile, decodeTerrainOverview, ROOF_PALETTE } = await import(ROOT + '/src/chunk-format.js');
const { WORKER_TABLES } = await import(ROOT + '/src/worker-tables.js');
const { HAN_BRIDGE_PACKED } = await import(ROOT + '/src/han-geo.js');
const { setHanRiverData } = await import(ROOT + '/src/hanriver.js');
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);
const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
setHanRiverData(JSON.parse(fs.readFileSync(ROOT + '/public/data/han-river.json', 'utf8')));
let lastMsg = null;
globalThis.self = { postMessage: m => { lastMsg = m; }, location: { href: pathToFileURL(ROOT + '/src/chunk-worker.js').href } };
await import(pathToFileURL(ROOT + '/src/chunk-worker.js').href);
const send = m => { lastMsg = null; self.onmessage({ data: m }); return lastMsg; };
const manifest = JSON.parse(fs.readFileSync(CH + '/manifest.json', 'utf8'));
const OV = decodeTerrainOverview(ab(ROOT + '/public/' + manifest.terrain.overview));
send({ type: 'init', grid: manifest.grid, overview: OV, hanBridges: [], roofPalette: ROOF_PALETTE, tables: WORKER_TABLES });
const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L)) : 0; return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const dir = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l, l]; };
const files = fs.readdirSync(CH).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f));
const G = new Map(), DK = [];
for (const f of files) {
  const [, tx, tz] = f.match(/c_(-?\d+)_(-?\d+)/).map(Number);
  const ttx = Math.floor(tx / 2), ttz = Math.floor(tz / 2), ndx = (tx & 1) ? 1 : -1, ndz = (tz & 1) ? 1 : -1;
  const loadT = (a, b) => { const p = `${CH}/height_${ttx + a}_${ttz + b}.bin`; return fs.existsSync(p) ? ab(p) : null; };
  let res; try { res = send({ type: 'build', id: 1, key: `${tx},${tz}`, lod: 'near', buffer: ab(`${CH}/${f}`), demBuf: loadT(0, 0), extraDemBufs: [[ndx, 0], [0, ndz], [ndx, ndz]].map(([a, b]) => loadT(a, b)).filter(Boolean) }); } catch (e) { continue; }
  if (!res?.roadSegs) continue;
  const decks = res.roadSegs.filter(s => s.ys && s.bridge), ground = res.roadSegs.filter(s => s.c <= 4 && !s.bridge).map(r => ({ w: r.w, pts: r.pts.map(p => [p[0], p[1]]) }));
  G.set(`${tx},${tz}`, ground); if (decks.length) DK.push([tx, tz, decks.map(s => ({ w: s.w, pts: s.pts.map(p => [p[0], p[1]]), ys: Array.from(s.ys) }))]);
}
const VETO = {}; let vN = 0;
for (const [tx, tz, decks] of DK) {
  const ground = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) ground.push(...(G.get(`${tx + a},${tz + b}`) || []));
  const own = G.get(`${tx},${tz}`) || [];
  const onG = (x, z, pad, L) => L.some(r => r.pts.some((p, i) => i && segD(x, z, r.pts[i - 1], p) < r.w * .5 + pad));
  const v = [];
  for (const s of decks) {
    const P = s.pts, w = s.w;
    for (let i = 1; i + 1 < P.length; i++) {
      const [px, pz] = P[i], two = w > 16, [ux, uz] = dir(P[i - 1], P[i + 1]), nx = -uz, nz = ux, cols = two ? [-w * .22, w * .22] : [0];
      const pts = cols.map(co => [px + nx * co, pz + nz * co]);
      if (pts.some(([x, z]) => onG(x, z, 1.4, ground)) && !pts.some(([x, z]) => onG(x, z, 1.4, own))) v.push(Math.round(px * 2), Math.round(pz * 2));
    }
  }
  if (v.length) { VETO[`${tx},${tz}`] = v; vN += v.length / 2; }
}
fs.writeFileSync(ROOT + '/public/data/pier-veto.json', JSON.stringify(VETO));
console.log('veto vertices', vN, 'chunks', Object.keys(VETO).length, 'bytes', JSON.stringify(VETO).length);
process.exit(0);
