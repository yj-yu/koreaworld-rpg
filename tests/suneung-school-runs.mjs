// 수능일 아침 시험장 앞 부모 차(public/traffic-ext/school-runs.js suneungRun, snSite, SN_SITE, SN_CAR; 추정):
//  1) 시간 모양: 6:30 전과 입실 마감 8:10 뒤는 0, 7:12~7:54는 1
//  2) 학교 열 곳 중 한 곳 남짓이 시험장(해시, 2,000곳 표본 8~16 %)
//  3) 가짜 길 하나와 학교 마당 여럿으로 update를 돌림: 수능일(__game.suneung, 방학 아님) 7:30에는 시험장 학교 앞에만 차가 오고
//     승합차는 없음(평일 등교 창 밖), 수능일 아닌 날 같은 시각엔 아무것도 없음
import assert from 'node:assert/strict';
import { suneungRun, snSite, SN_SITE, createSchoolRuns } from '../public/traffic-ext/school-runs.js';
assert.equal(suneungRun(6.4), 0); assert.equal(suneungRun(7.5), 1); assert.equal(suneungRun(8.2), 0); assert.ok(suneungRun(8) > 0 && suneungRun(8) < 1);
{ let n = 0; for (let i = 0; i < 2000; i++) if (snSite((i * 37) + ',' + (i * 53 - 900))) n++; assert.ok(n / 2000 > SN_SITE - .04 && n / 2000 < SN_SITE + .04, 'site share ' + n / 2000); }
// 가짜 길: 학교 마당마다 그 옆을 지나는 400 m 직선 차도(동서), 마당은 길 북쪽 30 m
const yards = [], edges = [];
for (let i = 0; i < 60; i++) { const x0 = i * 1000; yards.push({ x: x0 + 200, z: 30, Lx: 60, D: 34, ux: 1, uz: 0 }); edges.push({ id: i, kr: 1, c: 3, L: 400, pts: [x0, 0, x0 + 400, 0], cumLen: [0, 400], u: 2 * i, v: 2 * i + 1, dx0: 1, dz0: 0, dx1: 1, dz1: 0 }); }
const ctx = { yards: () => yards, edgesNear: (x) => edges.filter(e => Math.abs(e.pts[0] + 200 - x) < 600), laneCount: () => 1, laneOff: () => 1.6, at: (e, s, off) => [e.pts[0] + s, off], unseen: () => true, launched: [], launch(kind, path, s, run) { this.launched.push([kind, run.g.k]); return {}; } };
const run = g => { globalThis.__game = g; const R = createSchoolRuns(); ctx.launched = []; for (const px of yards.map(y => y.x)) for (let t = 0; t < 120; t++) R.update(1, t, px, 0, 7.5, ctx); return R; };
{ const R = run({ suneung: true, schoolBreak: false }), ks = new Set(ctx.launched.map(l => l[1]));
  assert.ok(R.stats.gates === 60, 'gates ' + R.stats.gates); assert.ok(ctx.launched.length > 0 && ctx.launched.every(l => l[0] === 'car'), 'parents cars only');
  assert.ok([...ks].every(snSite) && ks.size >= 3, 'only at exam-site schools: ' + ks.size); }
{ run({ suneung: false, schoolBreak: false }); assert.equal(ctx.launched.length, 0, 'no runs at 7:30 on another day'); }
delete globalThis.__game;
console.log('[PASS] suneung school runs: parents drive to exam sites until 8:10');
