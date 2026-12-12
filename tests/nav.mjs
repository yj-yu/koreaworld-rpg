// 걷는 길 찾기(public/nav/nav.js) 시험: 가짜 세상(건물 벽, 보도, 차도, 횡단보도 판)에서
// 1) 경로가 건물을 지나지 않는다 2) 차도를 건널 때 횡단보도 판 쪽으로 돌아간다 3) 목적지가 건물 안이면 그 앞까지 간다
// 4) 걷기 도우미가 가상 W와 카메라 방향으로 실제 도착한다 (막힘 없이)
import assert from 'node:assert/strict';
globalThis.document = { baseURI: 'http://x/' };
globalThis.fetch = async () => ({ ok: false });
globalThis.requestAnimationFrame = f => setTimeout(f, 0);
const { plan, walker, cellOf, warm, _q } = await import('../public/nav/nav.js');

// 세상: x 0..200, z 0..120. 건물 벽 x 90..110, z -200..80 (남쪽은 막힘, 북쪽 z 80..120으로 돌아가야 함)
// 차도: z 40..60 (가로 띠), 보도: z 36..40, 60..64. 횡단보도 판: x 150..154, z 40..60
const bld = { pts: [90, -200, 110, -200, 110, 80, 90, 80], x0: 90, z0: -200, x1: 110, z1: 80, top: 30 };
const tri = []; const det = []; const pos = [];
const quad = (x0, z0, x1, z1, d) => { const b = pos.length / 3; pos.push(x0, 0, z0, x1, 0, z0, x1, 0, z1, x0, 0, z1); det.push(d, d, d, d); tri.push(b, b + 1, b + 2, b, b + 2, b + 3); };
quad(0, 40, 200, 60, 0); quad(0, 36, 200, 40, 1); quad(0, 60, 200, 64, 1); quad(150, 40, 154, 60, 2);
// 같은 칸에 겹치면 먼저 그린 것이 남는 규칙이 아니라 보도 > 횡단보도 > 차도라서 순서는 상관없다
const norm = new Float32Array(pos.length); for (let i = 1; i < norm.length; i += 3) norm[i] = 1;
const pk = { pos: new Float32Array(pos), norm, idx: new Uint32Array(tri), detail: new Float32Array(det) };
const collider = { byChunk: new Map([['0,0', [bld]]]), extra: [], quads: b => [b], _p: new Map([[0 * 65536 + 0, pk]]) };
const keys = new Set();
const G = { streamer: { collider }, heightAt: () => 0, coverAt: () => 0, keys, st: { mode: 'walk', pos: { x: 20, z: 20 }, camYaw: 0 } };
const inB = (x, z) => x > 90 && x < 110 && z > -200 && z < 80;

// 1) 건물 돌아가기
let r = await plan(G, 20, 20, 180, 20);
assert.ok(r.ok, 'path found');
for (let i = 1; i < r.pts.length; i++) { const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i]; for (let t = 0; t <= 1; t += .02) assert.ok(!inB(ax + (bx - ax) * t, az + (bz - az) * t), 'path enters building'); }
assert.ok(r.pts.some(([, z]) => z > 80), 'goes around the north side of the building');

// 2) 길 건너기: (20, 30) -> (20, 70). 바로 건너면 20m 차도(4.5배), 횡단보도는 130m 옆. 짧으면 그냥 건너고(무단횡단 비용이 더 싸다),
//    목적지가 횡단보도 가까이 있으면 판을 지난다
r = await plan(G, 140, 30, 160, 70);
const g = r.grid; let onXw = 0, onRoad = 0;
for (let i = 1; i < r.pts.length; i++) { const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], L = Math.hypot(bx - ax, bz - az); for (let s = 0; s < L; s += .5) { const c = cellOf(g, ax + (bx - ax) * s / L, az + (bz - az) * s / L); if (g.kind[c] === 3) onXw++; if (g.kind[c] === 1) onRoad++; } }
assert.ok(onXw > 20 && onRoad < 6, `crosses on the crosswalk (xw ${onXw}, road ${onRoad})`);

// 3) 목적지가 건물 안: 벽 앞 칸까지
r = await plan(G, 20, 20, 100, 40);
const [ex, ez] = r.end; assert.ok(!inB(ex, ez) && Math.hypot(ex - 100, ez - 40) < 12, 'ends in front of the building');

// 4) 걷기: 간단한 움직임(카메라 방향으로 W) + 벽 밀어내기 흉내
const W = walker(G, { budget: 1e9 }); G.st.pos = { x: 20, z: 20 };
let res = null; W.go(180, 20, { r: 2 }).then(x => { res = x; });
let wallHits = 0;
for (let f = 0; f < 6000 && !res; f++) {
  await new Promise(r2 => setTimeout(r2, 0));
  W.step(1 / 30);
  if (keys.has('KeyW')) { const a = G.st.camYaw + Math.PI, nx = G.st.pos.x + Math.sin(a) * 4.2 / 30, nz = G.st.pos.z + Math.cos(a) * 4.2 / 30; if (inB(nx, nz)) wallHits++; else { G.st.pos.x = nx; G.st.pos.z = nz; } }
}
assert.equal(res, 'arrived'); assert.ok(wallHits < 5, `walked into the wall ${wallHits} frames`);

// 5) 보행 신호: 처음 10초는 빨강. 연석(보도)에서 기다렸다가 초록이 되면 건넌다
let tSim = 0; G.traffic = { pedGo: () => tSim > 10 };
const W2 = walker(G, { budget: 1e9 }); G.st.pos = { x: 152, z: 30 }; G.st.camYaw = 0;
res = null; W2.go(152, 72, { r: 2 }).then(x => { res = x; });
let waited = 0, onRoadRed = 0;
for (let f = 0; f < 6000 && !res; f++) {
  await new Promise(r2 => setTimeout(r2, 0));
  W2.step(1 / 30); tSim += 1 / 30; if (W2.waiting) waited += 1 / 30;
  if (keys.has('KeyW')) { const a = G.st.camYaw + Math.PI; G.st.pos.x += Math.sin(a) * 4.2 / 30; G.st.pos.z += Math.cos(a) * 4.2 / 30; }
  if (tSim < 10 && G.st.pos.z > 40.5 && G.st.pos.z < 59.5) onRoadRed++;
}
assert.equal(res, 'arrived'); assert.ok(waited > 4, `waited ${waited.toFixed(1)} s at the red light`); assert.equal(onRoadRed, 0, 'stepped onto the road on red');

// 7) 초록불이어도 다가오는 차는 보내고 건넌다: 차가 x=200에서 서쪽으로 초속 10m, 건널 자리(x=152) 앞을 지난다
{
  let tc = 0; const ag = { active: true, len: 4.6, motion: new Float64Array(14) };
  const put = () => { ag.motion[4] = 200 - 10 * tc; ag.motion[6] = 50; ag.motion[9] = -Math.PI / 2; ag.motion[1] = 10; };
  put(); G.traffic = { pedGo: () => true, agents: [ag] };
  const W3 = walker(G, { budget: 1e9 }); G.st.pos = { x: 152, z: 30 }; G.st.camYaw = 0;
  let res3 = null, yielded = 0, hit = 0; W3.go(152, 72, { r: 2 }).then(x => { res3 = x; });
  for (let f = 0; f < 6000 && !res3; f++) {
    await new Promise(r2 => setTimeout(r2, 0));
    W3.step(1 / 30); tc += 1 / 30; put(); if (W3.yielding) yielded += 1 / 30;
    if (keys.has('KeyW')) { const a = G.st.camYaw + Math.PI; G.st.pos.x += Math.sin(a) * 4.2 / 30; G.st.pos.z += Math.cos(a) * 4.2 / 30; }
    if (Math.abs(G.st.pos.x - ag.motion[4]) < 3 && Math.abs(G.st.pos.z - 50) < 1.6) hit++;
  }
  assert.equal(res3, 'arrived'); assert.ok(yielded > .5, `yielded ${yielded.toFixed(1)} s`); assert.equal(hit, 0, 'walked into the car');
}

// 6) 청크 칸 지도 캐시: 미리 그린 칸 지도로 붙인 길이 바로 그린 길과 같다 (막힘, 칸 값이 경계에서 어긋나지 않는다)
const cold = await plan(G, 20, 20, 180, 20, { cache: false, w: 1 });
warm(G, -50, -50, 250, 150);
for (let k = 0; k < 2000 && (_q().n || _q().p); k++) await new Promise(r2 => setTimeout(r2, 0));
const ST = {}, hot = await plan(G, 20, 20, 180, 20, { stats: ST, w: 1 });
assert.ok(ST.cached, 'route used the tile cache');
assert.equal(JSON.stringify(hot.pts.map(p => p.map(Math.round))), JSON.stringify(cold.pts.map(p => p.map(Math.round))));
for (const id of [cellOf(hot.grid, 100, 50), cellOf(hot.grid, 152, 50), cellOf(hot.grid, 60, 38), cellOf(hot.grid, 89.7, 20)]) {
  const [x, z] = [hot.grid.x0 + id % hot.grid.nx, hot.grid.z0 + Math.floor(id / hot.grid.nx)], c = cellOf(cold.grid, x, z);
  assert.equal(hot.grid.cost[id], cold.grid.cost[c], `cost at ${x},${z}`); assert.equal(hot.grid.blk[id], cold.grid.blk[c], `blocked at ${x},${z}`);
}
console.log('nav ok');
