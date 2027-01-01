// Real parking lots in the parked vehicle pool (public/traffic-ext/parking-lots.js as public/traffic-ext/parked-spots.js calls it), on
// the real Suncheon tile: stalls fill by the lot's hours, the real record overrides the roadside estimate, far tiles are let go,
// and the fee board reads the source values. Runs in node with a stand-in for the pool's context.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { xz } from '../scripts/lib/korea-cells.mjs';
import { TILE, Q } from '../public/traffic-ext/parking-lots-tile.js';
import * as PL from '../public/traffic-ext/parking-lots.js';

const hash = (a, b) => { let h = (Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663)) >>> 0; h = Math.imul(h ^ (h >>> 16), 0x7feb352d) >>> 0; return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
// 순천 금당 제1공영주차장: 68 bays, weekdays 08:00 to 20:00 only, 60 min 500 won, then 500 won per 30 min, day ticket 8000 won
const [lx, lz] = xz(127.5251, 34.95306), X = Math.floor(lx / TILE), Z = Math.floor(lz / TILE);
const buf = fs.readFileSync(`public/data/parking-std/p_${X}_${Z}.bin`), view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
const pkT = new Map([[`parking-std${X},${Z}`, view], [`parking-std${X + 3},${Z}`, view], [`parking-kr${X + 3},${Z}`, view]]);
const ctx = hr => ({ px: lx, pz: lz, hr, hashSeed: hash, pkT });

globalThis.__game = { weekday: 3, clockH: 10, interact: { register: p => { globalThis.__game.provider = p; } }, toast: s => { globalThis.__game.said = s; } };
assert.equal(PL.near(lx, lz), null, 'no lot is known before a tile is handed over');
PL.tile(view, X, Z); PL.tile(view, X + 3, Z);
PL.begin(ctx(12));
assert.ok(pkT.has(`parking-std${X},${Z}`) && !pkT.has(`parking-std${X + 3},${Z}`) && pkT.has(`parking-kr${X + 3},${Z}`), 'only real lot tiles more than one tile away are let go');
const hit = PL.near(lx, lz); assert.equal(hit?.lot.name, '금당 제1공영주차장'); assert.ok(hit.d < 0.2);
assert.equal(PL.near(lx + 500, lz + 500, 5), null);

// its stalls: about three in four hold a car on a weekday noon, about one in ten on a Sunday (the lot is closed then)
const { lot } = hit, stalls = [];
for (let i = lot.s0; i < lot.s0 + lot.n; i++) stalls.push([i, X * TILE + view.getUint16(8 + i * 6, true) * Q, Z * TILE + view.getUint16(10 + i * 6, true) * Q]);
assert.equal(stalls.length, 32); assert.ok(stalls.every(([, x, z]) => Math.hypot(x - lx, z - lz) < 60), 'stalls stand around the lot point');
const filled = hr => stalls.filter(([i, x, z]) => PL.keep(view, X, Z, i, x, z, ctx(hr))).length;
const noon = filled(12); assert.ok(noon >= 14 && noon <= 28, `weekday noon: ${noon} of 32`);
assert.ok(filled(3) < noon, 'closed at 03:00');
globalThis.__game.weekday = 0; PL.begin(ctx(12));
const sunday = filled(12); assert.ok(sunday <= 8 && sunday < noon, `Sunday noon: ${sunday} of 32`);
globalThis.__game.weekday = 3; PL.begin(ctx(12));
assert.equal(PL.keep(new DataView(new ArrayBuffer(16)), X, Z, 0, lx, lz, ctx(12)), false, 'a tile without lots holds no car');

// override: a roadside estimate 1 m from a real lot's car goes; one 100 m away and a non roadside candidate stay
const [, sx, sz] = stalls[0], real = [0, sx, sz, 0, undefined, 0, undefined, true, false, true];
const best = [[real, [1, sx + 1, sz, 0, undefined, 0, undefined, true, false], [2, sx + 100, sz + 100, 0, undefined, 0, undefined, true, false]], [[3, sx + 0.5, sz, 0, undefined, 0, undefined, false, false]]];
PL.override(best, ctx(12));
assert.deepEqual(best.map(a => a.map(c => c[0])), [[0, 2], [3]]);

// fee board through the E prompt provider (walk mode), read at 10:00 on a weekday
const out = []; globalThis.__game.provider.near(lx + 3, lz, out);
assert.equal(out.length, 1); assert.equal(out[0].name, '금당 제1공영주차장'); assert.equal(out[0].icon, '🅿️'); assert.equal(out[0].low, 1);
await out[0].run();
assert.equal(globalThis.__game.said, '🅿️ 금당 제1공영주차장: 주차 68대, 오늘 운영 08:00 ~ 20:00, 지금 운영 중, 기본 60분 500원, 추가 30분마다 500원, 1일 주차권 8000원, 월 정기권 80000원, 1시간 주차 500원');
assert.match(PL.boardText(lot, 600, 2), /오늘은 운영하지 않음/);
const far = []; globalThis.__game.provider.near(lx + 40, lz, far); assert.equal(far.length, 0);
console.log(`[PASS] parking lots runtime: Suncheon lot fills ${noon}/32 at weekday noon and ${sunday}/32 on Sunday, roadside estimate overridden, far tile released, fee board from source values`);
