// 정상 전망: 실은 지점마다 게임 지형(terrarium DEM, scripts/viewpoint-dem.mjs 가 게임과 같은 방식으로 표본)에서 isTop 을 넘을 수 있는가.
// view-top.js 에 구워 둔 정상 자리 높이와 둘레 150 m 8곳 높이로 네트워크 없이 확인. VIEW_DEM_ONLINE=1 이면 타일을 다시 읽어 --check 도.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const { VIEW_DATA } = await import('../public/journey/view-data.js');
const { VIEW_TOP } = await import('../public/journey/view-top.js');
const { createViewCore, RING_M, RISE_M, TOP_SLACK, NEAR_R } = await import('../public/journey/view-core.js');

// 1. 모든 지점에 정상 자리가 있고(빠진 지점 없음), 이름이 같음
assert.deepEqual(Object.keys(VIEW_TOP).sort(), VIEW_DATA.views.map(v => v[0]).sort());
const shipped = createViewCore(VIEW_DATA, toXZ, {}, VIEW_TOP).views;
assert.equal(shipped.length, VIEW_DATA.views.filter(v => VIEW_TOP[v[0]]).length);
assert.equal(shipped.length, VIEW_DATA.views.length, 'every listed spot has a reachable top: ' + Object.keys(VIEW_TOP).filter(k => !VIEW_TOP[k]).join(','));

// 구운 높이로 heightAt: 정상 자리와 둘레 8곳만 앎(1 m 안), 나머지는 NaN 이라 다른 자리를 읽으면 isTop 이 false
const demAt = (tx, tz, h0, ring) => (x, z) => {
  if (Math.hypot(x - tx, z - tz) < 1) return h0;
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; if (Math.hypot(x - tx - Math.cos(a) * RING_M, z - tz - Math.sin(a) * RING_M) < 1) return ring[i]; }
  return NaN;
};
const moveMax = { peak: 400, hill: 800, view: 300 }, one = { '보문산공원': 1800 };
for (const [name, kind, la, lo] of VIEW_DATA.views) {
  const [tla, tlo, h0, ring] = VIEW_TOP[name], [tx, tz] = toXZ(tla, tlo), [x, z] = toXZ(la, lo), core = createViewCore(VIEW_DATA, toXZ, {}, VIEW_TOP);
  assert.equal(ring.length, 8);
  const mean = ring.reduce((s, v) => s + v, 0) / 8;
  // 2. 규칙을 여유 있게 넘음(지형이 몇 m 달라도 버팀): 평균보다 RISE_M + 4 m, 가장 높은 둘레보다 TOP_SLACK - 1 m 이상 낮지 않음
  assert.ok(h0 - mean >= RISE_M + 4, `${name}: rise ${(h0 - mean).toFixed(1)} m`);
  assert.ok(h0 >= Math.max(...ring) - TOP_SLACK + 1, `${name}: over the ring`);
  assert.ok(core.isTop(tx, tz, demAt(tx, tz, h0, ring)), name + ' isTop at its top');
  // 3. 정상 자리에 서면 그 지점으로 잡힘(원래 좌표에서 멀어도), 옮긴 거리는 종류별 한도 안
  assert.equal(core.near(tx, tz)?.id, name, name + ' near at the top');
  assert.ok(Math.hypot(tx - x, tz - z) <= (one[name] || moveMax[kind]) + 1, name + ' moved within the limit');
  // 4. 걸어서 서서 한 바퀴 돌면 도장(실제 step)
  let ev = null;
  for (let i = 0; i <= 12 && !ev?.stamped; i++) ev = core.step({ x: tx, z: tz, walk: true, camYaw: i * 0.5 }, demAt(tx, tz, h0, ring), 1);
  assert.equal(ev.stamped?.id, name, name + ' stamp');
}
// 5. gpu-a 가 본 두류공원: 목록 좌표 둘레에서는 넘지 못했지만(평균보다 1.2 m), 정상 자리는 리드 좌표(35.8460,128.5580) 230 m 안의 두류산 쪽
const [dla, dlo] = VIEW_TOP['두류공원'], [dx, dz] = toXZ(dla, dlo), [lx, lz] = toXZ(35.8460, 128.5580);
assert.ok(Math.hypot(dx - lx, dz - lz) < 300, 'Duryu top near the lead coordinate');
assert.ok(NEAR_R.hill >= 0);
// 6. 게임 연결: city-discovery 가 VIEW_TOP 을 넘김
const cdSrc = fs.readFileSync(path.join(ROOT, 'public/journey/city-discovery.js'), 'utf8');
assert.ok(cdSrc.includes('createViewCore(VIEW_DATA, toXZ, core.saved, VIEW_TOP)'));
// 7. 네트워크로 다시 확인(선택): 게임과 같은 DEM 타일을 읽어 view-top.js 가 그대로인지
if (process.env.VIEW_DEM_ONLINE === '1') {
  const r = spawnSync(process.execPath, ['scripts/viewpoint-dem.mjs', '--check'], { cwd: ROOT, encoding: 'utf8', timeout: 600000 });
  assert.equal(r.status, 0, r.stdout + r.stderr);
}
console.log(`[PASS] view top terrain: all ${shipped.length} shipped viewpoints pass isTop on the game's DEM heights (baked from terrarium z14, checked at z12 too), near and stamp at the top, moves within limits${process.env.VIEW_DEM_ONLINE === '1' ? ', online re-check' : ''}`);
