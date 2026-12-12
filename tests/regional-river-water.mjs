// 강변 소품이 물 위에 서지 않는지 검사 (node tests/regional-river-water.mjs)
// shots-1212-z 2: 태화강 중류(35.5537, 129.3058) 강물 가운데 난간,가로등,의자 줄 = public/props/promenades.js 강 선(public/traffic-ext/bike-paths.json 추정 둑길이 215 m 물속)
// 런타임 지형(src/korea-stream.js buildTerrain, 오프라인) cover로 배치(건물,길 없이, 물 판정만 봄):
//  1. 물 검사 없이(cover 없음) 그 자리 둘레 600 m에 물 위 산책로 소품이 20개 이상(검사가 문제를 잡는지)
//  2. cover = 런타임 지형 cover: 강 선 청크 전부에서 산책로 소품(기둥,가로대 가운데,의자,가로등)과 강변 공원 소품,길 조각 가운데가 물 칸 0, 태화강 중류 둘레에 소품이 남음(둑 쪽)
//  3. 해변 선(해운대,광안리)은 물 검사를 하지 않음: cover가 모두 물이어도 해변 소품 수 그대로
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { decodeTerrainTile } from '../src/chunk-decode.js';

const ROOT = process.cwd();
globalThis.fetch = async url => {
  const s = String(url);
  if (!/^https?:/.test(s)) { const fp = path.join(ROOT, 'public', s.replace(/^\.?\//, '')); if (fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } }
  return new Response(null, { status: 404 });
};
const kr = createKoreaStreamer({ scene: null, manifest: JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
await kr.readyP;
const T = new Map();
const tileOf = async (x, z) => { const tx = Math.floor(x / 1000), tz = Math.floor(z / 1000), k = tx + ',' + tz; if (!T.has(k)) T.set(k, decodeTerrainTile(await kr.buildTerrain(tx, tz, undefined, false), 1)); return T.get(k); };
// 배치 함수는 동기 cover를 받음: 쓰는 타일을 먼저 다 만들어 둠
const cover = (x, z) => { const t = T.get(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)); if (!t) throw new Error('tile not prepared ' + x + ',' + z); return t.cover[Math.round((z - t.z0) / t.cell) * t.n + Math.round((x - t.x0) / t.cell)]; };
const sp = await import('../src/street-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg };
const PR = (await import('../public/props/promenades.js')).make(L), RP = (await import('../public/props/river-parks.js')).make(L);
const prom = JSON.parse(fs.readFileSync('public/props/promenades.json', 'utf8')), bike = JSON.parse(fs.readFileSync('public/traffic-ext/bike-paths.json', 'utf8')), parks = JSON.parse(fs.readFileSync('public/props/river-parks.json', 'utf8'));
const lines = PR.linesOf(prom, bike), samples = PR.samplesOf(lines), P = RP.prepare(parks, bike);
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 }, xz = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
// 강 선(산책로 강 선 + 강변 공원 선)이 지나는 500 m 청크 전부, 그 둘레 지형 타일
const keysOf = Ls => { const K = new Set(); for (const Pts of Ls) for (let i = 1; i < Pts.length; i++) { const [ax, az] = Pts[i - 1], [bx, bz] = Pts[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 50); for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; K.add(Math.floor(x / 500) + ',' + Math.floor(z / 500)); } } return K; };
const promKeys = keysOf(lines.filter(l => l.kind === 'river').map(l => l.P)), parkKeys = keysOf(P.lines.map(l => l.P));
for (const k of new Set([...promKeys, ...parkKeys])) { const [tx, tz] = k.split(',').map(Number); for (const [a, b] of [[-0.1, -0.1], [1.1, -0.1], [-0.1, 1.1], [1.1, 1.1]]) await tileOf((tx + a) * 500, (tz + b) * 500); }
const none = { bAt: () => [], rd: () => false, H: () => 0 };
// 1
const [sx, sz] = xz(35.5537, 129.3058);
let wetBefore = 0, nearAfter = 0;
for (const k of promKeys) {
  const [tx, tz] = k.split(',').map(Number);
  if (Math.hypot((tx + 0.5) * 500 - sx, (tz + 0.5) * 500 - sz) > 900) continue;
  for (const it of PR.place({ tx, tz, ...none, samples })) if (Math.hypot(it.x - sx, it.z - sz) < 600 && cover(it.x, it.z) === 3) wetBefore++;
  for (const it of PR.place({ tx, tz, ...none, samples, cover })) if (Math.hypot(it.x - sx, it.z - sz) < 600) nearAfter++;
}
assert.ok(wetBefore >= 20, `without the water check ${wetBefore} promenade items stand in the Taehwa water`);
assert.ok(nearAfter >= 50, `promenade items still on the banks near the spot ${nearAfter}`);
// 2
let nProm = 0, nPark = 0, wetProm = 0, wetPark = 0;
for (const k of promKeys) { const [tx, tz] = k.split(',').map(Number); for (const it of PR.place({ tx, tz, ...none, samples, cover })) { nProm++; if (cover(it.x, it.z) === 3) wetProm++; } }
for (const k of parkKeys) { const [tx, tz] = k.split(',').map(Number); for (const it of RP.place({ tx, tz, ...none, ...P, cover })) { nPark++; if (cover(it.x, it.z) === 3) wetPark++; } }
assert.ok(nProm > 1000 && nPark > 5000, `items ${nProm} promenade, ${nPark} river parks`);
assert.equal(wetProm, 0, `promenade items on water ${wetProm}`);
assert.equal(wetPark, 0, `river-park items on water ${wetPark}`);
// 3
const [hx, hz] = xz(35.1587, 129.1604), htx = Math.floor(hx / 500), htz = Math.floor(hz / 500);
const beach = PR.place({ tx: htx, tz: htz, ...none, samples }).length, beachWet = PR.place({ tx: htx, tz: htz, ...none, samples, cover: () => 3 }).length;
assert.ok(beach > 100 && beachWet === beach, `beach promenade unchanged by the water check ${beach} -> ${beachWet}`);
console.log(`[PASS] regional-river-water Taehwa mid-river: ${wetBefore} promenade items on water without the check, ${nearAfter} kept on the banks | ${promKeys.size} promenade river chunks ${nProm} items, ${parkKeys.size} river-park chunks ${nPark} items: 0 on water | Haeundae beach ${beach} unchanged`);
