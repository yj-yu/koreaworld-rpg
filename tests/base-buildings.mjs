// 경찰서, 지구대, 소방서, 응급실 병원의 건물 (public/data/base-buildings, traffic-ext/base-{rows,shapes,buildings}.js, scripts/fit-base-buildings.mjs)
//  1. 모든 거점에 건물 줄이 있고, 윤곽과 정면 벽이 바르고, 새 건물끼리 겹치지 않는다. 손으로 적은 열쇠는 목록에 있다
//  2. 모양: 가볍고(그리기 한 번에 모두 합쳐 2만 삼각형 아래), 유효하고, 셔터가 차고 안에 있고, 현관은 벽 밖이다
//  3. 실행: 건물이 오기 전에는 세우지 않고, 오면 세우고, 멀어지면 치운다. 여섯 곳까지. 다른 모듈은 같은 벽에 현관을 또 달지 않는다
//  4. 지방 칸: 고른 건물의 종류와 높이가 바뀌고 새 건물이 들어간다
// Run: node tests/base-buildings.mjs [region ...]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { REGIONS, KINDS } from '../public/traffic-ext/bases.js';
import { baseShape, entranceOf, frontOf, layout, garageWidth, SIGNS } from '../public/traffic-ext/base-shapes.js';
import { MODE, indexRows, freshIn, fitBases, fitChunk, addToChunk } from '../public/traffic-ext/base-rows.js';
import { createBaseBuildings } from '../public/traffic-ext/base-buildings.js';
import { decodeChunk } from '../src/chunk-decode.js';
import earcut from '../public/app-ext/earcut.js';
const json = f => JSON.parse(fs.readFileSync(f, 'utf8')), only = process.argv.slice(2), { hypot, abs, min, max } = Math;
const inside = (x, z, P) => { let c = false; for (let i = 0, n = P.length, j = n - 2; i < n; j = i, i += 2) if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
const boxOf = P => { const X = P.filter((_, i) => !(i & 1)), Z = P.filter((_, i) => i & 1); return [min(...X), min(...Z), max(...X), max(...Z)]; };
const shapeOf = (r, o = {}) => baseShape(r, { base: 9, floor: 10, top: 10 + r.h, roof: r.m === MODE.part ? null : earcut(r.p), slot: 0, open: r.r || 7, ...o });
const all = []; let big = 0, sum = 0, none = [];
for (const id of ['seoul', ...REGIONS.map(r => r.id)].filter(i => !only.length || only.includes(i))) {
  const src = json(id === 'seoul' ? 'public/data/seoul-bases.json' : `public/data/bases/${id}.json`), T = json(`public/data/base-buildings/${id}.json`), by = new Map(T.rows.map(r => [`${r.k}:${r.n}:${r.x}:${r.z}`, r])), hand = `data/base-buildings/${id}.json`;
  const want = KINDS.flatMap(k => src[k].map(b => `${k}:${b[0]}:${b[1]}:${b[2]}`)); assert.equal(want.length, T.rows.length, `${id}: run node scripts/fit-base-buildings.mjs ${id}`);
  for (const w of want) assert.ok(by.has(w), `${id} ${w}: run node scripts/fit-base-buildings.mjs ${id}`);
  if (fs.existsSync(hand)) { const H = json(hand), keys = new Set(T.rows.flatMap(r => [`${r.k}:${r.n}`, `${r.k}:${r.n}@${r.x},${r.z}`])); assert.ok(Array.isArray(H.sources), hand + ' needs sources'); for (const [k, h] of Object.entries(H.rows)) { assert.ok(keys.has(k), `${hand}: ${k} is not a base`); for (const c of ['wall', 'band']) if (h[c]) assert.match(h[c], /^#[0-9a-f]{6}$/, `${k} ${c}`); if (h.style) assert.ok(['window', 'ribbon', 'brick', 'glass'].includes(h.style), `${k} style`); } }
  for (const r of T.rows) {
    const at = `${id} ${r.k}:${r.n}`; assert.ok(r.m >= 0 && r.m <= 4, at);
    if (r.m === MODE.none) { none.push(at); continue; } if (r.m === MODE.model) { assert.ok(r.id, at); continue; }
    const n = r.p.length / 2, [x0, z0, x1, z1] = boxOf(r.p); assert.ok(n >= 3 && r.e < n && r.f >= 1 && r.f < 60 && r.h >= 2.5 && r.h < 260, at + ' numbers'); assert.ok(x1 - x0 > 2.5 && z1 - z0 > 2.5, at + ' size');
    assert.ok(max(0, x0, -x1) < 260 && max(0, z0, -z1) < 260, at + ' stands near its point');
    const F = frontOf(r), E = entranceOf(r); assert.ok(!inside(F.x + F.nx * .3, F.z + F.nz * .3, r.p) && inside(F.x - F.nx * .05, F.z - F.nz * .05, r.p), at + ' front looks out');
    assert.ok(!inside(E.x - r.x, E.z - r.z, r.p) && abs(hypot(E.nx, E.nz) - 1) < 1e-6, at + ' entrance is outside');
    const L = layout(r); if (L.garage) assert.ok(garageWidth(L.garage.bays) <= F.L + .11 && abs(L.garage.at) + L.garage.w / 2 < F.L / 2 + .4, at + ' garage fits its wall'); if (L.door != null) assert.ok(abs(L.door) < F.L / 2, at + ' door on its wall');
    const G = shapeOf(r), t = G.idx.length / 3, v = G.p.length / 3; assert.ok(G.p.every(Number.isFinite) && G.n.every(Number.isFinite) && G.t.every(u => u >= 0 && u <= 1) && G.idx.every(i => i >= 0 && i < v) && G.c.length === v * 3 && G.t.length === v * 2, at + ' mesh');
    assert.ok(t < 6000, `${at}: ${t} triangles`); big = max(big, t); sum += t;
    for (let i = 0; i < G.idx.length; i += 3 * 7) { const [a, b, c] = [0, 1, 2].map(k => new THREE.Vector3().fromArray(G.p, G.idx[i + k] * 3)), w = b.sub(a).cross(c.sub(a)), q = new THREE.Vector3().fromArray(G.n, G.idx[i] * 3); if (w.length() > 1e-4) assert.ok(w.dot(q) > 0, at + ' faces outwards'); }
    all.push({ ...r, id, at, box: [x0 + r.x, z0 + r.z, x1 + r.x, z1 + r.z], tris: t });
  }
}
assert.ok(none.length <= 1, 'bases without a building: ' + none.join(', '));
{ // 새 건물이 다른 거점 건물과 겹치지 않는다
  const N = all.filter(r => r.m === MODE.fresh), G = new Map(); for (const r of all) { const k = Math.floor(r.x / 400) + ',' + Math.floor(r.z / 400); (G.get(k) || G.set(k, []).get(k)).push(r); }
  for (const r of N) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const o of G.get((Math.floor(r.x / 400) + i) + ',' + (Math.floor(r.z / 400) + j)) || []) if (o !== r) assert.ok(!r.p.some((v, k) => !(k & 1) && inside(v + r.x - o.x, r.p[k + 1] + r.z - o.z, o.p)), `${r.at} stands in ${o.at}`);
  // 한 건물을 두 거점이 벽으로 나눠 쓰지 않고(손으로 적은 곳은 예외), 어느 거점이 빼는 윤곽(lot)을 다른 거점이 쓰지 않는다
  const box = r => { const X = r.p.filter((_, i) => !(i & 1)), Z = r.p.filter((_, i) => i & 1); return [Math.min(...X) + r.x, Math.min(...Z) + r.z, Math.max(...X) + r.x, Math.max(...Z) + r.z]; }, same = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < .6);
  for (const [, L] of G) for (const r of L) for (const o of L) if (o !== r && r.p && o.p) { if (r.m === MODE.wall && o.m === MODE.wall && !(r.q && o.q)) assert.ok(!same(box(r), box(o)), `${r.at} and ${o.at} share one building`); for (let j = 0; j < (r.lot?.length || 0); j += 4) assert.ok(!same(r.lot.slice(j, j + 4).map((v, i) => v + (i % 2 ? r.z : r.x)), box(o)), `${r.at} removes the building of ${o.at}`); }
  const heavy = new Map(); for (const [, L] of G) for (const r of L) { let t = r.tris; const near = [-2, -1, 0, 1, 2].flatMap(i => [-2, -1, 0, 1, 2].flatMap(j => G.get((Math.floor(r.x / 400) + i) + ',' + (Math.floor(r.z / 400) + j)) || [])).filter(o => o !== r && hypot(o.x - r.x, o.z - r.z) < 620).sort((a, b) => hypot(a.x - r.x, a.z - r.z) - hypot(b.x - r.x, b.z - r.z)).slice(0, SIGNS - 1); for (const o of near) t += o.tris; heavy.set(r.at, t); }
  const top = [...heavy].sort((a, b) => b[1] - a[1])[0]; assert.ok(top[1] < 20e3, `${top[0]}: ${top[1]} triangles at once`); console.log(`${all.length} buildings, ${N.length} new, mean ${Math.round(sum / all.length)} and at most ${big} triangles, busiest place ${top[0]} ${top[1]}`);
}
if (!only.length) { // 3
  const S = json('public/data/seoul-bases.json'), T = json('public/data/base-buildings/seoul.json').rows, r = T.find(r => r.n === '신림119안전센터'), P = r.p.map((v, i) => v + (i % 2 ? r.z : r.x)), [x0, z0, x1, z1] = boxOf(P);
  const ctx = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'measureText' ? () => ({ width: 40 }) : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : () => {}, set: (t, k, v) => (t[k] = v, true) });
  globalThis.document = { baseURI: 'http://x/', createElement: () => ({ getContext: () => ctx, style: {} }) };
  globalThis.fetch = async u => { const f = 'public/' + String(u).replace(/^http:\/\/x\//, ''); return { ok: fs.existsSync(f), json: async () => json(f) }; };
  const live = { pts: P, x0, z0, x1, z1, top: r.h, k: 3 }, extra = []; let there = false;
  const coll = { byChunk: new Map(), hits: (p, d, y) => there && inside(p.x, p.z, P), push: p => there && inside(p.x, p.z, P) ? { b: live } : null, addExtra: l => extra.push(...l), removeExtra: l => { for (const o of l) extra.splice(extra.indexOf(o), 1); } };
  const scene = new THREE.Scene(), base = { k: 'fire', name: r.n, x: r.x, z: r.z, kind: 'fire' }, F = createBaseBuildings({ THREE, scene, coll, ground: () => 0, night: () => 1, asset: null }, { bases: () => S.fire.map(([name, x, z]) => ({ kind: 'fire', name, x, z })) });
  await new Promise(q => setTimeout(q, 50)); let now = 0; const run = (n, x = r.x, z = r.z, dt = .5) => { for (let i = 0; i < n; i++) F.frame(dt, now += dt, x, z); };
  run(4); assert.equal(F.shown.size, 0, 'nothing before the tile'); const E = F.entrance(base); assert.ok(E, 'the entrance is known before'); assert.ok(F.entrance({ ...base }), 'a copy of the base will do'); assert.equal(F.entrance({ kind: 'fire', name: '없는 곳', x: 0, z: 0 }), null);
  there = true; run(12); assert.equal(F.shown.size, 1); const m = scene.getObjectByName('base-buildings'); assert.ok(m && scene.children.length === 1, 'one mesh'); assert.ok(globalThis.__koopGates.on(live), 'others keep off this wall');
  const g = F.gate(base); assert.ok(g && !inside(g.x + g.nx, g.z + g.nz, P) && extra.length === 1, 'a garage with a body'); const A = m.geometry.attributes.position, lowest = () => { const s = [...F.shown.values()][0]; return Math.min(...s.G.doors.map(([i]) => A.getY(s.at + i))); }, shut = lowest(); g.want = now + 5; run(8); assert.equal(g.open, 1); assert.ok(lowest() > shut + 3.5, 'the shutter goes up'); g.want = 0; run(10); assert.equal(g.open, 0); assert.ok(abs(lowest() - shut) < .01, 'and down');
  assert.ok(globalThis.__koopGates.spots.some(s => hypot(s.x - E.x, s.z - E.z) < 1), 'the door stays clear');
  run(3, r.x + 5000); assert.equal(F.shown.size, 0); assert.equal(scene.children.length, 0); assert.equal(extra.length, 0, 'the body goes too');
  globalThis.__koopRush = 1; run(6); assert.equal(F.shown.size, 0, 'nothing is built in fast flight'); globalThis.__koopRush = 0; run(6); assert.equal(F.shown.size, 1); F.dispose(); assert.equal(scene.children.length, 0);
}
{ // 4
  const sq = [-8, -6, 8, -6, 8, 6, -8, 6], R = [{ k: 'box', n: 'a', x: 100, z: 100, m: 0, f: 2, h: 7.5, e: 2, p: sq }, { k: 'box', n: 'b', x: 200, z: 200, m: 1, f: 2, h: 7.7, e: 2, p: sq }], I = indexRows(R), L = I.get('0,0'), P = sq.map((v, i) => v + 100.2), blds = [{ k: 3, h: 4, pts: P }, { k: 3, h: 4, pts: P.map(v => v + 60) }]; let paint = 0;
  assert.equal(L.length, 2); const N = freshIn(L, 0, 0); assert.equal(N.length, 1); assert.equal(N[0].cx, 200); assert.equal(freshIn(L, 1, 0).length, 0);
  fitBases(L, blds, () => paint++); assert.deepEqual([blds[0].k, blds[0].h, blds[1].k, paint], [4, 7.5, 3, 1]);
  const Q = indexRows([{ ...R[1], lot: [-60, -300, 60, 40] }]), yard = { k: 4, h: 17, pts: [140, -100, 260, -100, 260, 240, 140, 240] }, L2 = [yard, { k: 3, h: 4, pts: P }]; assert.ok(Q.get('0,-1') && Q.get('0,0'), 'both tiles of the yard know'); fitBases(Q.get('0,-1'), L2, () => {}); assert.equal(L2.length, 1, 'the yard outline goes');
}
{ // 5. 서울 칸: 저장된 형식과 배포 형식(SEO3, scripts/pack-chunks-v2.mjs) 모두 그 건물만 바뀐다
  const T = json('public/data/base-buildings/seoul.json').rows.filter(r => r.s && r.m === MODE.wall), by = new Map(); for (const r of T) { const k = r.s.join('_'); (by.get(k) || by.set(k, []).get(k)).push(r); }
  const pack = raw => { const dv = new DataView(raw.buffer, raw.byteOffset), n = dv.getUint16(10, true) + dv.getUint16(12, true), H = new Uint8Array(6 * n), P = [], zz = d => { let z = d < 0 ? -2 * d - 1 : 2 * d; while (z >= 128) { P.push(z & 127 | 128); z = Math.floor(z / 128); } P.push(z); }; let o = 20, fx = 0, fz = 0;
    for (let k = 0; k < n; k++) { for (let q = 0; q < 6; q++) H[q * n + k] = raw[o + q]; const m = dv.getUint16(o + 4, true); o += 6; let px = fx, pz = fz; for (let j = 0; j < m; j++, o += 4) { const x = dv.getInt16(o, true), z = dv.getInt16(o + 2, true); zz(x - px); zz(z - pz); if (!j) { fx = x; fz = z; } px = x; pz = z; } } const out = Uint8Array.from([...raw.subarray(0, 20), ...H, ...P]); out[3] = 51; return out.buffer; };
  let found = 0, tried = 0; const lost = [];
  for (const [k, list] of by) {
    const raw = fs.readFileSync(`public/chunks/c_${k}.bin`), copy = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), was = decodeChunk(copy.slice(0)).buildings, hit = fitChunk(copy, list), now = decodeChunk(copy).buildings; found += hit; if (hit < list.length) lost.push(...list.map(r => r.n));
    let changed = 0; now.forEach((b, i) => { if (b.k !== was[i].k || b.h !== was[i].h || b.flags !== was[i].flags) { changed++; assert.equal(b.k, 4); assert.ok(list.some(r => abs(r.h - b.h) < .06), k); } }); assert.ok(changed <= hit, k);
    if (tried < 12) { // 새 건물 둘을 더한다
      const cp = () => raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), r = { ...list[0], m: 1, h: 12.3, x: list[0].x + 40 }, two = [r, { ...r, z: r.z + 30 }], a = decodeChunk(addToChunk(cp(), two)), c = decodeChunk(cp()), q = a.buildings.at(-2);
      assert.deepEqual(decodeChunk(addToChunk(pack(raw), two)), { ...a, version: a.version }, k + ' both forms'); assert.deepEqual(a.roads, c.roads); assert.deepEqual(a.buildings.slice(0, -2), c.buildings); assert.ok(q.k === 4 && abs(q.h - 12.3) < .01 && abs(q.pts[0] - r.x - r.p[0]) < .06 && abs(q.pts[1] - r.z - r.p[1]) < .06);
    }
    if (tried++ < 12) { const p = pack(raw); assert.equal(fitChunk(p, list), hit, k + ' packed'); assert.deepEqual(decodeChunk(p).buildings, now, k + ' packed'); }
  }
  assert.ok(found > T.length * .95, `${lost.join(', ')}: the city data changed, run node scripts/fit-base-buildings.mjs seoul --again`);
}
console.log('[PASS] base-buildings');
