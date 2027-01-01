// Real enforcement cameras: reading the rows of the standard data and standing them on the roads of the game.
import assert from 'node:assert/strict';
import { SIGNAL, SPEED, kindOf, readRow, reduce, roadOf, sidoOf } from '../scripts/enforcement/parse.mjs';
import { REACH, mergeSites, snap } from '../scripts/enforcement/snap.mjs';
import { partialProvinces } from '../scripts/enforcement/build.mjs';
import { SIDO } from '../scripts/lib/power-plants-province.mjs';

const raw = o => ({ REGLT_SE: '1', LATITUDE: '35.2', LONGITUDE: '128.07', CTPRVN_NM: '경상남도', SIGNGU_NM: '진주시', LMTT_VE: '50', PRTCAREA_TYPE: '99', REGLT_SCTN_LC_SE: '', ROAD_KND: '시도', MNLSS_REGLT_CAMERA_MANAGE_NO: 'G1', REFERENCE_DATE: '2026-01-01', ...o });
assert.deepEqual(['1', '01', '2', '01+02', '1+2', '3', '04', '99', '', null].map(kindOf), [SPEED, SPEED, SIGNAL, 3, 3, 0, 0, 0, 0, 0]);
assert.deepEqual([sidoOf('전남광주통합특별시', '광산구'), sidoOf('전남광주통합특별시', '여수시'), sidoOf('전라남도', '광양시')].map(i => SIDO[i]), ['광주', '전남', '전남']);
assert.equal(sidoOf('없음', ''), -1); assert.deepEqual(['고속국도', '일반국도', '시도'].map(roadOf), [0, 1, 2]);
assert.deepEqual(readRow(raw({ PRTCAREA_TYPE: '02', LMTT_VE: '30' })).row, [35.2, 128.07, SPEED, 30, 2, 2, SIDO.indexOf('경남'), 0]);
assert.ok(readRow(raw({ REGLT_SE: '4' })).drop); assert.ok(readRow(raw({ LATITUDE: '0' })).drop); assert.ok(readRow(raw({ LMTT_VE: '0' })).drop, 'a speed camera needs a limit');
assert.equal(readRow(raw({ REGLT_SE: '2', LMTT_VE: '0' })).row[3], 0, 'a signal camera does not'); assert.ok(readRow(raw({ LMTT_VE: '55' })).drop, 'not a posted limit');
{ // one camera from the police and from the city: the newer row. The same number far away is another camera
  const r = reduce([raw(), raw({ LMTT_VE: '40', REFERENCE_DATE: '2026-05-01' }), raw({ LATITUDE: '35.3' })]);
  assert.equal(r.rows.length, 2); assert.equal(r.rows[0][3], 40); assert.equal(r.dropped['listed twice'], 1); assert.equal(r.newest, '2026-05-01');
}

// roads: [half width, points, class, bridge]
const main = [10, [-200, 0, 200, 0], 2, 0], side = [3, [20, -200, 20, 200], 4, 0], deck = [12, [-200, 4, 200, 4], 0, 1], cam = (x, z, road = 2) => ({ x, z, road });
{ const s = snap(cam(-50, 13), [main, side]); assert.deepEqual([s.x, s.z, s.c, s.half], [-50, 0, 2, 10]); assert.ok(Math.abs(Math.sin(s.yaw)) > .999, 'the road runs east'); }
assert.equal(snap(cam(-50, 10 + REACH + 1), [main]), null, 'too far from the kerb'); assert.ok(snap(cam(-50, 10 + REACH - 1), [main]));
assert.equal(snap(cam(24.5, 12), [main, side]).c, 2, 'a pole on the corner reads the main road'); assert.equal(snap(cam(20, 40), [main, side]).c, 4);
assert.equal(snap(cam(-50, 5), [deck, main]).c, 2, 'a street camera under a viaduct'); assert.equal(snap(cam(-50, 5), [deck]), null);
{ const s = snap(cam(-50, 5, 0), [deck, main]); assert.deepEqual([s.c, s.deck], [0, true], 'an expressway camera'); } assert.equal(snap(cam(-50, 5, 0), [main]), null);
assert.equal(snap(cam(0, 0), [[5, [0, 0, 0, 0], 2, 0]]), null, 'a road without length');
{ // lanes of one gantry are one site, the crossing road and the far side are not
  const c = o => ({ x: 0, z: 0, yaw: Math.PI / 2, limit: 50, speed: true, signal: false, zone: 0, fast: false, ...o });
  const m = mergeSites([c({}), c({ x: 6, limit: 60, signal: true, yaw: -Math.PI / 2 }), c({ x: 3, yaw: 0 }), c({ x: 60 }), c({ x: 2, fast: true })]);
  assert.deepEqual(m.map(s => s.units), [2, 1, 1, 1]); assert.deepEqual([m[0].limit, m[0].signal], [60, true]);
}
{ const n = SIDO.map(() => 100), p = SIDO.map(() => 1e6); n[3] = 20; assert.deepEqual(partialProvinces(n, p), [SIDO[3]]); }
console.log('[PASS] enforcement-cameras-snap');
