// Doksan Usijang and Starlight Nam-Mun Market: fronts on their walls, boards with words, the way stays free, hours, a counter to buy at, and nobody's telephone number.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ARMS, EDGE, OX, SHOPS, SIGNS, WALLS } from '../public/markets/usijang-signs.js';
import { SHEETS, build, frame } from '../public/markets/usijang-build.js';
import { counter, isOpen, taken } from '../public/markets/usijang.js';
import { SHOPS as LANE_SHOPS } from '../public/markets/nammun-signs.js';
import { GATES, LINE, isOpen as laneOpen, lane, taken as laneTaken } from '../public/markets/nammun.js';
import { GOODS } from '../public/markets/yongmun-shops.js';
import { BULL } from '../public/markets/usijang-bull.js';
import { loadTable } from '../public/markets/kit/sheets.js';
import { cut } from '../public/markets/kit/row.js';
import { MARKETS } from '../public/markets/list.js';
import { LANES } from '../public/props-ext/market-lanes.js';
import { decodeChunk } from '../src/chunk-format.js';

// every wall lies on a house of the map, and looks away from it
const chunk = decodeChunk(fs.readFileSync(new URL('../public/chunks/c_-15_22.bin', import.meta.url))), inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
const built = (x, z) => chunk.buildings.some(b => b.h > 2 && inside(b.pts, x, z));
for (const [k, w] of Object.entries(WALLS)) { const F = frame(w, 0), [a, , b] = F.at(0, 0, -1.2), [c, , d] = F.at(0, 0, 1.2); assert.ok(built(a, b), `${k}: no house behind`); assert.ok(!built(c, d), `${k}: a house before it`); assert.ok(taken(c, d, 1), `${k}: the map may still put things there`); }
// shops side by side on their walls, boards on them
for (const k of Object.keys(WALLS)) { const S = SHOPS.filter(s => s[0] === k).sort((a, b) => a[1] - b[1]); S.forEach((s, i) => { assert.ok(s[1] >= -WALLS[k].w / 2 - .3 && s[2] <= WALLS[k].w / 2 + .3 && s[2] - s[1] > 1.5, `${k} ${s[1]}`); assert.ok(!i || s[1] >= S[i - 1][2] - 1e-6, `${k} ${s[1]} overlaps`); }); }
for (const s of [...SIGNS, ...ARMS]) { assert.ok(WALLS[s[0]] && s.at(-1).length, s[0]); }
for (const list of [SIGNS, ARMS, SHOPS, LANE_SHOPS]) for (const m of JSON.stringify(list).matchAll(/\d{2,3}-\d{3,4}-\d{4}|\d{3,4}-\d{4}/g)) assert.match(m[0], /^(02-)?000-/, m[0]);
assert.ok(isOpen(9, 1) && isOpen(17.9, 6) && !isOpen(18, 1) && !isOpen(12, 0) && !isOpen(8.9, 3));

// built on flat ground: everybody stands outside the houses and every solid too, buyers stand before the counters
for (const n of SHEETS) await loadTable(n);
const B = build(() => 28); assert.ok(B.M.triangles > 2e4 && B.M.triangles < 6e4, `${B.M.triangles} triangles`); assert.ok([...B.M.arrays().position].every(Number.isFinite));
for (const [F, r, f] of B.people) { const [x, , z] = F.at(r, 0, f); assert.ok(!built(x, z), `somebody stands in a house at ${x}, ${z}`); }
const buy = B.stalls.filter(s => s[4].buy); assert.ok(buy.length >= 10); for (const s of buy) { const { q, P } = counter(s), [x, z] = P.at(0, 1.95); assert.ok(q.name && !built(x, z), q.name); assert.ok(!B.solids.some(b => inside(b.pts.flat(), x, z)), `${q.name}: the place of the buyer is filled`); }
// the lanes stay free for cars: nothing solid within 2.3 m of the middle of a street
for (const b of B.solids) for (const r of chunk.roads) if (r.c < 6) for (let i = 2; i < r.pts.length; i += 2) { const [ax, az, bx, bz] = [r.pts[i - 2], r.pts[i - 1], r.pts[i], r.pts[i + 1]], l = (bx - ax) ** 2 + (bz - az) ** 2; for (const [x, z] of b.pts) { const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l)); assert.ok(Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)) > Math.min(2.3, r.w / 2 - .1), `something stands on the street at ${x}, ${z}`); } }
// the ox stands life-size and outside the houses; the edge of the car park has its way in
assert.ok(!built(OX.x, OX.z)); const v = new Int16Array(Uint8Array.from(Buffer.from(BULL.v, 'base64')).buffer), i = new Uint16Array(Uint8Array.from(Buffer.from(BULL.i, 'base64')).buffer); let top = 0; for (let k = 1; k < v.length; k += 3) top = Math.max(top, v[k] / 16e3); assert.ok(top > 1.4 && top < 1.9 && i.length % 3 === 0 && Math.max(...i) < v.length / 3); assert.ok(EDGE.gap[1] - EDGE.gap[0] > 2.5);
// the support centre stands where its site was cleared
assert.ok(built(-7279, 11038));

// Starlight Nam-Mun Market: under the roof of its lane, shops in order, the way stays free, a gate before both mouths
assert.deepEqual(LINE, LANES.find(l => l.id === 'nammun').line); assert.ok(LANE_SHOPS.length > 75);
for (const side of [-1, 1]) LANE_SHOPS.filter(s => s[0] === side).forEach((s, n, A) => { assert.ok(s[3] === 'shut' || GOODS[s[3]], s[3]); assert.ok(s[2] - s[1] > 2 && (!n || s[1] >= A[n - 1][2] - 1e-6), s[4].name); });
const C = cut(lane(false)); assert.ok(C.length > 75); for (const s of C) assert.ok(s.front - s.out >= 1.45 - 1e-6, `${s.sign.name}: the way is narrow`);
for (const n of ['보금당', '고향뜰한우집', '기백수산', '진영수산', '낙원떡집']) assert.ok(LANE_SHOPS.some(s => s[4].name === n), n);
for (const g of GATES) assert.ok(laneTaken(g.x, g.z, 1)); assert.deepEqual(GATES.map(g => g.no), [6, 1]); assert.ok(!laneOpen(7.9) && laneOpen(8) && !laneOpen(21));
for (const id of ['market-usijang', 'market-nammun']) assert.ok(MARKETS.some(m => m[0] === id), id);
console.log(`usijang: ${SHOPS.length} fronts, ${SIGNS.length + ARMS.length} boards, ${buy.length} counters; nammun: ${C.length} shops, ok`);
