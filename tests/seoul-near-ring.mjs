// 서울 가까운 자리 (src/traffic/index.js NEAR_P, NEAR_R, FAR_SEOUL): 서울 승용차가 다시 나타날 때 60%는 고리 안쪽 300 m까지만 고르고,
// 화면 밖에서 470 m 넘게 멀어지면 되돌린다. 고리(60 ~ 420 m)와 차 수는 그대로, 지방과 북쪽은 550 m 그대로.
// 차 수를 늘리지 않고 플레이어 곁 큰길을 채우는 단순화다. 브라우저에서 잰 값 (200 m 안 차, 한낮, 8번 평균, docs/street-log.md):
//   강남대로 구간 8 ~ 10 -> 19 ~ 22대, 테헤란로 구간 10 ~ 17 -> 20 ~ 22대, 신림, 종로, 홍대는 흔들림 안 (교차로는 원래 신호 대기 줄이 있다)
// 먼 큰길의 차를 지키는 규칙은 tests/traffic-visibility.mjs (도착 때 300 m 밖 차가 6분의 1 이상)가 본다.
// Run: node tests/seoul-near-ring.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
const tr = fs.readFileSync(new URL('../src/traffic/index.js', import.meta.url), 'utf8');
const num = n => { const m = new RegExp(`\\b${n} = ([0-9.* ]+)[,;]`).exec(tr); assert.ok(m, n); return Function(`return ${m[1]}`)(); };
const P = num('NEAR_P'), R = num('NEAR_R'), FS = num('FAR_SEOUL'), FK = num('FAR_KR');
assert.ok(tr.includes('const SPAWN_R = [60, 420],'), 'the ring itself is unchanged');
// 카메라 앞 220 m 안에는 새로 나타나지 않는다 (48400 = 220^2): 안쪽 자리가 그보다 넓어야 화면 앞쪽에서도 들어올 자리가 있다
assert.ok(R >= 280 && R < 420 && tr.includes('return anyView || d2 > 48400 ||'), 'room beyond the 220 m no-spawn cone');
// 넓이로 보면 300 m 밖 고리는 전체의 절반이다: 온 고리에서 고르는 몫(1 - NEAR_P)의 절반이 6분의 1을 넘어야 먼 차가 남는다
const outer = (420 ** 2 - 300 ** 2) / (420 ** 2 - 60 ** 2);
assert.ok(P > .4 && P < 1 && (1 - P) * outer > 1 / 6, 'distant traffic stays ' + ((1 - P) * outer).toFixed(2));
// 되돌리는 거리는 고리 밖: 고리 끝에서 태어나 밖으로 달리는 차가 곧바로 사라지지 않는다. 화면 안의 차는 되돌리지 않는다
// (높이가 3 픽셀 남짓보다 작아 보이는 먼 차만 예외: traffic-ext/ahead.js gone, tests/traffic-ahead.mjs)
assert.ok(Math.sqrt(FS) - 420 >= 40 && FS < FK && FK === 302500);
// The same camera decision protects the trip on both sides of inShot.
// traffic-ahead.mjs checks the actual assignment, return and release.
assert.ok(tr.includes('const outside = ahOn && !ag.isBus && !ag.hw && AH.gone(d2, ag);'), 'pass the current driver to the camera check');
const recycle = tr.slice(tr.indexOf('(d2 > far || nightOff || retire > 1 ||')).split('{', 1)[0];
assert.ok(recycle.includes('|| outside ||') && recycle.trimEnd().endsWith('&& (!inShot(ag) || outside && !ag.pursuit && !ag.sr))'),
  'a visible car stays unless it is beyond the camera limit and neither pursuing nor using its siren');
// 서울 승용차에만: 지방 그래프(krN), 버스, 고속버스, 구역 차는 예전 그대로
assert.ok(tr.includes('const local = !krN && !wantBus && !hw && !zn && ring === SPAWN_R;\n    const lo2 = ring[0] ** 2, hi2 = (local && nearSp && hashSeed(salt, 47) < NEAR_P ? NEAR_R : ring[1]) ** 2,') && /nearSp = ag\.spawnN > 0 \? 1 : 0; [^\n]*spawnAgent\(ag, px, pz, i \+ 1 \+ Mfloor\(simTime\)[^\n]*; nearSp = 0;/.test(tr));
assert.ok(tr.includes('const far = ag.isBus || ag.hw ? 490000 : ag.pursuit || ag.run ? 810000 : !north && !krN ? FAR_SEOUL : FAR_KR;'), 'buses, coaches and chases keep their distances');
console.log(`[PASS] Seoul near spawns: ${P * 100}% of car respawns within ${R} m, unseen cars go back beyond ${Math.sqrt(FS)} m (regional ${Math.sqrt(FK)} m)`);
// 급각 갈림길의 두 일방로는 각 이등분선까지만 쓴다 (왕십리 겹침, docs/street-log.md 2차).
const rg = fs.readFileSync(new URL('../src/traffic/road-graph.js', import.meta.url), 'utf8');
assert.ok(rg.includes('const half = -sn / (1 - d);') && rg.includes('e.forkEnd = Mmin(e.forkEnd ?? 1, half);') && rg.includes('c.forkStart = Mmin(c.forkStart ?? 1, half);'), 'one-way forks share the bisector');
