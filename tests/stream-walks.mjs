// 청계천 산책로: 수로 양쪽 산책로 가운데로 먼 군중의 보행 선이 생기고(yardChains), 길 위 인도로 뛰어오르지 않고, 다리 밑(지면이 다리 높이)에서 끊긴다
import assert from 'node:assert/strict';
import fs from 'node:fs';
const { streamArea, streamWalks, STREAM_K, walkwayY } = await import('../public/npc/stream-walks.js');
const { yardChains } = await import('../public/npc/ambient-crowd.js');
const D = JSON.parse(fs.readFileSync('public/data/cheonggyecheon.json', 'utf8'));

// 1. 선: 청계광장 청크(0,-1)에 양쪽 한 줄씩, 점은 산책로 가운데(벽에서 walk/2), 높이는 산책로 바닥
const fw = streamWalks(D, 0, -1, 500);
assert.equal(fw.length, 2);
for (const f of fw) {
  assert.ok(f.low === 1 && f.c === 7 && f.pk === STREAM_K && f.pts.length === f.ys.length && f.pts.length > 60);
  for (let i = 0; i < f.pts.length; i += 7) {
    const [x, z] = f.pts[i]; let bd = 1e9, bi = 0; D.s.forEach((s, k) => { const d = Math.hypot(s[0] - x, s[1] - z); if (d < bd) { bd = d; bi = k; } });
    const s = D.s[bi]; assert.ok(Math.abs(bd - (s[2] - D.walk / 2)) < .6 || Math.abs(bd - (s[3] - D.walk / 2)) < .6, `walkway middle at ${x},${z}: ${bd}`);
    assert.ok(Math.abs(f.ys[i] - (s[4] - D.depth + .4)) < .2);
  }
}
assert.equal(streamWalks(D, 5, 8, 500).length, 0, 'no stream, no lines');
// 산책로 높이: 선 위 어디서나 (다리 밑 포함) 선의 높이와 같고, 수로 밖은 NaN
const wy = walkwayY(D);
for (const f of fw) f.pts.forEach(([x, z], i) => assert.ok(Math.abs(wy(x, z) - f.ys[i]) < .15, `walkway height at ${x},${z}`));
assert.ok(Number.isNaN(wy(0, 0)) && Number.isNaN(wy(140, -330)));
assert.ok(STREAM_K > 2 && STREAM_K < 6);

// 2. 체인: 인도 체인이 바로 위(3 m 옆)에 있어도 산책로 선은 남고(low), 인도로 오르는 연결(hp)은 없고, 구역은 공원, 방문객 바닥 배수를 가진다.
//    지면이 다리 높이인 구간(x 200 ~ 230)에서는 끊긴다.
const f0 = fw[0], yOf = (x, z) => { let bi = 0, bd = 1e9; f0.pts.forEach((p, k) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) { bd = d; bi = k; } }); return f0.ys[bi]; };
const pave = { p: Float32Array.from(f0.pts.slice(0, 60).flatMap(([x, z]) => [x, z - 3])), zn: 'commercial', v: .8 };
pave.u = [0]; for (let k = 2; k < pave.p.length; k += 2) pave.u.push(pave.u.at(-1) + Math.hypot(pave.p[k] - pave.p[k - 2], pave.p[k + 1] - pave.p[k - 1]));
pave.x = pave.p[60]; pave.z = pave.p[61];
const A = { CS: 500, ground: () => 40, groundLow: (x, z) => x > 200 && x < 230 ? 40 : yOf(x, z), foot: () => false };
const chains = yardChains({ tx: 0, tz: -1, chs: [pave], fw: [f0] }, A);
assert.ok(chains.length >= 3, `chains ${chains.length}`);
for (const c of chains) {
  assert.ok(c.low === 1 && c.zn === 'park' && c.pkK === STREAM_K && !c.hp0 && !c.hp1, 'low park chain without a hop to the pavement');
  for (let k = 0; k < c.p.length; k += 2) assert.ok(!(c.p[k] > 201 && c.p[k] < 229), 'no chain under the bridge');
}
assert.ok(!pave._pz, 'the pavement chain does not send passers down the wall');
// 보통 보행로(low 아님)는 그대로: 발 디딜 곳이 아니면(foot false) 체인이 없다
assert.equal(yardChains({ tx: 0, tz: -1, chs: [pave], fw: [{ pts: f0.pts, c: 7, w: 3 }] }, A).length, 0);

// 3. 연결: npc.js가 네트에 선을 더하고 낮은 길의 지면과 밀도를 쓴다
const npc = fs.readFileSync('public/npc/npc.js', 'utf8');
assert.ok(/cgcD\.flatMap\(d => streamWalks\(d, n\.tx, n\.tz, CS\)\)/.test(npc) && /groundLow: lowY/.test(npc) && /d\.map\(walkwayY\)/.test(npc) && /c\.pkK \? ambPkM \* c\.pkK/.test(npc));

// Reuse the channel index that collision and terrain already built. Compare
// with the exhaustive path, including mouths, shared edges and empty tiles.
const { cgcWalks, setCheonggyeData } = await import('../src/cheonggyecheon.js');
const B = JSON.parse(fs.readFileSync('public/data/seongbukcheon.json', 'utf8'));
setCheonggyeData(D, B);
const banks = cgcWalks(), visits = [];
const streams = streamArea(banks, assert.fail, d => visits.push(d));
for (const [i, raw] of [D, B].entries()) {
  const bank = banks[i], y = walkwayY(bank), slowY = walkwayY(raw);
  assert.equal(bank.s, raw.s);
  assert.ok(bank.walkGrid instanceof Map && bank.walkGrid.size);
  assert.ok(raw.s.every(p => Math.max(p[2], p[3]) < 25));
  for (let tx = -1; tx <= 14; tx++) for (let tz = -7; tz <= 4; tz++) {
    const paths = streamWalks(raw, tx, tz);
    assert.deepEqual(streamWalks(bank, tx, tz), paths);
    if (paths.length) assert.ok(streams.byStream({ tx, tz }));
    for (const path of paths) for (const p of path.pts) assert.equal(y(...p), slowY(...p));
  }
}
const far = [{ tx: -2, tz: 5 }], plaza = [{ tx: 0, tz: -1 }], north = [{ tx: 7, tz: -4 }];
streams.visit(far);
assert.equal(visits.length, 0);
streams.visit(plaza);
streams.visit(plaza, false);
streams.visit(north);
streams.leave();
streams.visit(north, false);
streams.visit(far);
assert.deepEqual(visits, [banks, null, banks, null]);
setCheonggyeData();

// A standalone crowd may leave before either download finishes, then
// re-enter before the old promises resolve. Only the new pair can attach.
const jobs = [], loaded = [];
const fallback = streamArea(null, signal => new Promise(resolve => jobs.push({ signal, resolve })), d => loaded.push(d));
fallback.visit(far);
assert.equal(jobs.length, 0);
fallback.visit(plaza);
fallback.visit(north);
assert.equal(jobs.length, 1);
fallback.visit(far);
assert.ok(jobs[0].signal.aborted);
fallback.visit(north);
jobs[0].resolve([D, B]);
await Promise.resolve();
assert.deepEqual(loaded, [null]);
assert.ok(!jobs[1].signal.aborted);
const current = [D, B];
jobs[1].resolve(current);
await Promise.resolve();
assert.equal(loaded[1], current);
fallback.leave();
assert.deepEqual(loaded, [null, current, null]);

console.log(`PASS stream-walks ${JSON.stringify({ lines: fw.map(f => f.pts.length), chains: chains.map(c => Math.round(c.l)) })}`);
