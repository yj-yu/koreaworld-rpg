// 지도에 없거나 틀린 역사를 고친 자료: 건물 타일 고치기, 선로를 삼킨 토막 찾기, 자리 고르기, 저장된 자리.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { EditTiles, encode, KIND } from '../scripts/station-buildings/edit-tiles.mjs';
import { shedOver } from '../scripts/station-buildings/sheds.mjs';
import { beside, cover, rect, SIZE, under } from '../scripts/station-buildings/site.mjs';
import { axisAt, lanesAt } from '../scripts/regional-platforms/lanes.mjs';
import { area, centre, inside, trackDist } from '../scripts/small-stations/pick-building.mjs';
import { near as nearCells, railOf, segD } from '../scripts/lib/korea-cells.mjs';
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m}: ${a} vs ${b}`), track = (z, s = 0) => Array.from({ length: 40 }, (_, i) => [i * 10 - 200, z, i * 10 - 190, z, s]);
// 1) 타일 고치기: 바꾼 건물은 같은 번호, 새 건물은 끝에, 다른 칸과 간판 자료는 그대로
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tiles-')), key = '9_6'; fs.copyFileSync(`public/korea/m_${key}.bin`, `${dir}/m_${key}.bin`); const T = new EditTiles(dir), all = t => { const o = []; for (let a = 0; a < 32; a++) for (let b = 0; b < 32; b++) o.push(t.buildings(9 * 32 + a, 6 * 32 + b)); return o; }, old = all(T);
  const s = old.findIndex(B => B.length > 5), tx = 9 * 32 + (s >> 5), tz = 6 * 32 + (s & 31), P = [tx * 500 + 100, tz * 500 + 100, tx * 500 + 130, tz * 500 + 100, tx * 500 + 130, tz * 500 + 112, tx * 500 + 100, tz * 500 + 112];
  T.edit(tx, tz, { set: new Map([[2, encode(P, 7.5, tx, tz)]]), add: [encode(P.map((v, i) => v + (i & 1 ? 40 : 0)), 4.5, tx, tz)] }); const now = all(T), B = now[s]; assert.equal(B.length, old[s].length + 1); assert.deepEqual([B[2].h, B[2].kind, B[2].est], [7.5, KIND, 1]); P.forEach((v, i) => near(B[2].P[i], v, .01, 'corner'));
  const bare = b => JSON.stringify([b.P, b.kind, b.h, b.est]); old.forEach((q, i) => q.forEach((b, k) => { if (i !== s || k !== 2) assert.equal(bare(now[i][k]), bare(b)); })); assert.equal(B.at(-1).h, 4.5);
  const tail = m => { const sl = ((tz & 31) << 5) | (tx & 31), u = m; let o = u.readUInt32LE(4 + sl * 4); const n = u.readUInt16LE(o); o += 2; for (let k = 0; k < n; k++) { const nv = u.readUInt16LE(o) & 15; o += 4 + (nv ? nv * 4 : 6); } return u.subarray(o, o + 1 + 0)[0]; }; assert.equal(tail(T.map.get(key)), tail(zlib.inflateRawSync(fs.readFileSync(`public/korea/m_${key}.bin`))), 'the shop signs stay behind the buildings');
  assert.deepEqual(T.changed(), [key]); T.save(); assert.equal(all(new EditTiles(dir))[s].length, B.length); assert.throws(() => encode([0, 0, 900, 0, 900, 9], 5, 0, 0)); fs.rmSync(dir, { recursive: true });
}
// 2) 토막 찾기: 고가를 덮은 긴 지붕은 토막, 선로를 가로지르는 역사와 곁의 건물은 아니다
{
  const box = (x, z, w, d) => [x - w / 2, z - d / 2, x + w / 2, z - d / 2, x + w / 2, z + d / 2, x - w / 2, z + d / 2], up = track(0, 1); assert.ok(shedOver(box(0, 0, 180, 30), 12, up).up); assert.equal(shedOver(box(0, 0, 180, 30), 12, track(0)).up, 0); assert.equal(shedOver(box(0, 0, 30, 70), 12, up), null); assert.equal(shedOver(box(0, 40, 180, 30), 12, up), null); assert.equal(shedOver(box(0, 0, 180, 30), 58, up), null, 'a tower is a real building');
}
// 3) 자리: 고가 아래 가운데, 지상은 길 쪽 빈터
{
  const R = [...track(0), ...track(10)], ax = axisAt(R, 0, 0), L = lanesAt(R, ax, 80); near(Math.abs(centre(under(ax, L).P)[1] - 5), 0, 1e-6, 'below both tracks'); assert.equal(cover(ax, 0, 0, 10, 5).length, 15); near(Math.abs(area(rect(ax, 0, 20, 19, 9))), 171, 1e-6, 'size');
  const s = beside(ax, L, SIZE.small, P => P.every(p => p[1] > 10), (x, z) => Math.abs(z - 40)); assert.ok(centre(s.P)[1] > 18 && trackDist(s.P, R) > 5); assert.equal(beside(ax, L, SIZE.small, () => false, () => 0), null);
}
// 4) 저장된 자리: 타일에 옮겨져 있고, 지상 역사는 선로와 차도에 걸리지 않는다
execFileSync('node', ['scripts/bake-station-buildings.mjs', '--check'], { stdio: 'pipe' });
const S = JSON.parse(fs.readFileSync('data/transit/station-buildings.json', 'utf8')).s, small = new Map(JSON.parse(fs.readFileSync('public/data/small-stations.json', 'utf8')).s.map(s => [s[0], s])); assert.ok(S.length >= 30);
for (const { name, up, P, h } of S) {
  const [x, z] = centre(P), R = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) R.push(...railOf(Math.floor(x / 500) + a, Math.floor(z / 500) + b)); assert.ok(small.get(name)[5], `${name} is dressed`); assert.ok(Math.hypot(small.get(name)[2] - x, small.get(name)[3] - z) < 100, `${name} by its station`);
  if (up) { assert.equal(h, SIZE.under[2], name); assert.ok(R.filter(r => inside((r[0] + r[2]) / 2, (r[1] + r[3]) / 2, P)).every(r => r[4] === 1), `${name}: only viaducts above`); continue; }
  assert.ok(trackDist(P, R) > 4, `${name} ${trackDist(P, R)} m from the track`); for (let i = 0; i < P.length; i += 2) nearCells(P[i], P[i + 1], c => { for (const [hw, Q] of c.r) for (let k = 0; k + 3 < Q.length; k += 2) assert.ok(segD(P[i], P[i + 1], Q[k], Q[k + 1], Q[k + 2], Q[k + 3]) > hw, `${name} on a road`); return false; });
}
console.log(`[PASS] station buildings: ${S.length} corrected (${S.filter(s => s.was.length).length} blocks that swallowed the tracks), clear of tracks and roads`);
