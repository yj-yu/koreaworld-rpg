// 절, 서원, 고택 경내의 전국 건물이 단층 기와집이 되는지 검사 (node tests/regional-temple-precincts.mjs)
//   원 = public/data/korea-atlas.json cfg.hanok 중 넷째 값 1. 규칙 = public/app-ext/korea-stream.js PRECINCT_A, PRECINCT_H
//   1. 원은 모두 경기, 전라, 제주, 경상, 충청 안, 반지름 15 ~ 250 m
//   2. 구례 화엄사(산), 제주 불탑사(제주 지붕색 규칙보다 뒤에 와야 함) 청크: 원 안 작은 건물은 k 2, 먹기와(8), 5.7 m(단층 처마 높이) 이하, 높이 추정 표시
//   2b. 낙안읍성과 성읍민속마을(넷째 값 3): 작은 집은 처마 3 m 이하, 기와 번호가 아님(워커 기와 우진각 대신 초가 지붕을 얹음), 초가 지붕 색과 용마름
//   3. 같은 청크의 원 밖 건물은 규칙을 안 받음(넷째 값을 지운 자료로 만든 것과 같음)
//   4. 벽 판(public/props/precinct-walls.js): 구역 안 k 2 집에만, 판은 벽 바깥 0.1 m 안, 폭 0.3 ~ 4.1 m, 처마 위로 안 나옴, 절은 칸 0, 1, 3, 서원은 2, 3, 초가 마을은 4 ~ 7과 3
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import * as THREE from 'three';
import * as sp from '../src/street-props.js';
import { make, MAX } from '../public/props/precinct-walls.js';
import { createKoreaStreamer, folkGround } from '../src/korea-stream.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), O = manifest.origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const ATLAS = JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8'));
const P = ATLAS.cfg.hanok.filter(c => c[3]);
assert.ok(P.length >= 20, `precincts ${P.length}`);
for (const [la, lo, r] of P) assert.ok(la > 33.1 && la < 38.4 && lo > 126 && lo < 129.6 && r >= 15 && r <= 350, `${la},${lo},${r}`);

async function build(atlas, spots) {
  const orig = globalThis.fetch;
  globalThis.fetch = async url => {
    const s = String(url);
    if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
    if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => structuredClone(atlas) };
    const i = s.indexOf('korea/'), f = i >= 0 && path.join('public', s.slice(i));
    if (!f || !fs.existsSync(f)) return new Response(null, { status: 404 });
    const b = fs.readFileSync(f); return { ok: true, status: 200, arrayBuffer: async () => ab(b) };
  };
  try {
    const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
    await kr.readyP;
    const out = [];
    for (const [x, z] of spots) for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) {
      const tx = Math.floor(x / CHUNK_SIZE) + dx, tz = Math.floor(z / CHUNK_SIZE) + dz;
      out.push(...decodeChunk((await kr.buildChunk(tx, tz)).raw).buildings);
    }
    return out;
  } finally { globalThis.fetch = orig; }
}
const spots = [[35.2572, 127.4972], [36.2522, 129.3184], [35.9298, 128.3274], [33.5294, 126.5985], [34.9068, 127.34], [33.3867, 126.8014], [36.9275, 128.5823]].map(([a, b]) => toXZ(a, b));
const plain = structuredClone(ATLAS); plain.cfg.hanok = plain.cfg.hanok.filter(c => !c[3]);
const now = await build(ATLAS, spots), was = await build(plain, spots);
assert.equal(now.length, was.length);
// Seonbichon: a cell of grass (2) or field (11) between the houses is earth only with the fifth value 3, water (3) and woods (1) stay
for (const [bare, want] of [[true, [12, 12, 3, 1, 12]], [false, [2, 11, 3, 1, 12]]]) { const c = Uint8Array.of(2, 11, 3, 1, 0); const g = new Uint8Array(25); g.set(c, 10); folkGround(5, 1, 0, 0, g, [{ id: 'earth-yard', bare, x: 2, z: 2, r: 9, poly: [-9, -9, 9, -9, 9, 9, -9, 9] }]); assert.deepEqual([...g.slice(10, 15)], want); }
const C = P.map(([a, b, r, k]) => [...toXZ(a, b), r, k]);
let inside = 0, changed = 0, straw = 0;
now.forEach((b, i) => {
  const o = was[i], Q = b.pts, n = Q.length; let mx = 0, mz = 0, A = 0;
  for (let k = 0; k < n; k += 2) { mx += Q[k]; mz += Q[k + 1]; A += Q[k] * Q[(k + 3) % n] - Q[(k + 2) % n] * Q[k + 1]; }
  mx /= n / 2; mz /= n / 2; A = Math.abs(A) / 2;
  // 좌표를 0.1 m 안팎으로 줄여 담으므로 원 둘레 1 m, 넓이 상한 근처는 건너뜀
  const d = Math.min(...C.map(([x, z, r]) => Math.hypot(mx - x, mz - z) - r));
  if (d > 1) assert.deepEqual([b.h, b.k, b.flags], [o.h, o.k, o.flags], 'outside the precincts nothing changes');
  else if (d < -1 && A < 1690 && o.h < 59) {
    inside++; if (o.k !== b.k || o.h !== b.h) changed++;
    const thatch = C.some(([x, z, r, k]) => k === 3 && Math.hypot(mx - x, mz - z) < r);
    if (thatch && A > 250 && A < 270) return;
    if (thatch && A < 260) { straw++; assert.ok(b.k === 2 && b.h <= 3.01 && b.flags >> 2 === 7, JSON.stringify([b.k, b.h, b.flags])); return; }
    assert.ok(b.k === 2 && b.h <= 5.7 && b.h <= o.h + .05 && b.flags >> 2 === 8, JSON.stringify([b.k, b.h, o.h, b.flags]));
  }
});
assert.ok(inside >= 30 && changed >= 20 && straw >= 150, `inside ${inside}, changed ${changed}, thatched ${straw}`);
// 4. 벽 판
const W = make({ THREE, ...sp }), all = W.zonesOf({ streamer: { korea: { atlas: ATLAS } }, manifest }), zones = all.filter(z => !z.hall);
assert.equal(zones.length, P.length);
const box = (x, z, w, d, top, more) => ({ pts: [x, z, x + w, z, x + w, z + d, x, z + d], x0: x, z0: z, x1: x + w, z1: z + d, top, k: 2, ...more });
for (const q of [zones.find(z => !z.plain), zones.find(z => z.plain && !z.thatch), zones.find(z => z.thatch === 1), zones.find(z => z.thatch === 2)]) {
  const x = q.x, z = q.z, house = box(x, z, 14, 8, 4.2), gw = box(x + 20, z, 12, 8, 6, { gw: true });
  const list = [house, gw, box(x, z + 20, 9, 9, 12), box(x + 20, z + 20, 9, 9, 4, { k: 3 }), box(x + q.r + 40, z, 9, 9, 4)];
  const A = W.place({ coll: list, H: () => 0, zones });
  assert.ok(A.length >= 30 && A.length < 80, `${A.length} panels`);
  for (const it of A) {
    const b = [house, gw].find(b => it.x > b.x0 - .2 && it.x < b.x1 + .2 && it.z > b.z0 - .2 && it.z < b.z1 + .2);
    assert.ok(b && !sp.pip(it.x, it.z, b.pts), 'panel just outside a precinct house');
    assert.ok(sp.pip(it.x - Math.sin(it.yaw) * .3, it.z - Math.cos(it.yaw) * .3, b.pts), 'panel faces away from the house');
    assert.ok(it.s[0] > .3 && it.s[0] < 4.1 && it.y + it.s[1] / 2 <= b.top - (b.gw ? 1.2 : 0) + 1e-6, 'panel width, top under the eave');
    assert.ok((q.thatch ? [3, 2 + q.thatch * 2, 3 + q.thatch * 2] : q.plain ? [2, 3] : [0, 1, 3]).includes(it.c), `cell ${it.c}`);
  }
}
const lay = THREE.ShaderLib.lambert, sh = { vertexShader: lay.vertexShader, fragmentShader: lay.fragmentShader };
W.patch(sh);
assert.ok(sh.fragmentShader.includes('vColor.r * 8.0') && MAX >= 2000);
console.log(`[PASS] regional-temple-precincts ${P.length} precincts, houses checked ${inside}, changed ${changed}, thatched ${straw}`);
