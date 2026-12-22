// 페달과 운전자 성향(public/traffic-ext/driving.js), 군중의 출발 시간차와 깜빡이는 보행등(public/npc/ambient-crowd.js).
// node tests/driving.mjs
import assert from 'node:assert/strict';
import { EASE, temper, pedal, createDriving } from '../public/traffic-ext/driving.js';
import { createAmbientSim } from '../public/npc/ambient-crowd.js';
import { kerbDelay } from '../public/npc/walk-style.js';

const dt = 1 / 60;
// 정지에서 시속 50 km까지: 처음에 발을 천천히 얹고, 목표 가까이에서 가속이 줄고, 넘어서지 않는다
{
  const d = { a: 0, v: 0 }; let v = 0, a0 = 0, jerk = 0, top = 0, t = 0;
  while (v < 13.8 && t < 20) { const n = pedal(d, v, 13.9, dt, 2.6), a = (n - v) / dt; jerk = Math.max(jerk, Math.abs(a - a0) / dt); top = Math.max(top, a); a0 = a; v = n; t += dt; }
  assert.ok(t > 5 && t < 9, `0 to 50 km/h in ${t.toFixed(1)} s`);
  assert.ok(top <= 2.6 + 1e-6 && jerk <= EASE.jerkOff + .1, `acceleration ${top}, jerk ${jerk}`);
  for (let k = 0; k < 300; k++) { v = pedal(d, v, 13.9, dt, 2.6); assert.ok(v <= 13.9 + 1e-6); }
}
// 정지선 접근(차 규칙의 sqrt(5 d)): 선을 넘지 않고, 5 m/s²를 넘게 밟지 않는다 (마지막 0.5 m의 덜컥거림도 없다)
{
  const d = { a: 0, v: 13.9 }; let v = 13.9, gap = 45, worst = 0;
  for (let k = 0; k < 900; k++) { const n = pedal(d, v, Math.min(13.9, gap < .5 ? 0 : Math.sqrt(5 * gap)), dt, 2.6); worst = Math.max(worst, (v - n) / dt); v = n; gap -= v * dt; }
  assert.ok(gap > -.1 && gap < 1.2, `stops ${gap.toFixed(2)} m before the line`);
  assert.ok(worst < 5, `brakes at ${worst.toFixed(1)}`);
}
// 갑자기 막히면 예전만큼 바로 선다
{
  const d = { a: 1, v: 10 }; let v = 10, s = 0;
  for (let k = 0; k < 60; k++) { v = pedal(d, v, 0, dt, 2.6); s += v * dt; }
  assert.ok(v < .01 && s < 1, `emergency stop in ${s.toFixed(2)} m`);
}
// 한순간만 막혔다가 풀리면 바로 브레이크를 놓는다 (예전 판은 1초 넘게 더 밟아 고속도로 평균이 절반이 됐다)
{ const d = { a: 0, v: 25 }; let v = pedal(d, 25, 23, dt, 2.6); const v1 = v; for (let k = 0; k < 60; k++) v = pedal(d, v, 25, dt, 2.6); assert.ok(v1 - v < .1 && v > v1, `lost ${(25 - v).toFixed(2)} m/s`); }
// 다른 코드가 속도를 바꾸면(사고, 새로 나타남) 옛 가속을 이어 가지 않는다
{ const d = { a: -9, v: 10 }; assert.ok(pedal(d, 3, 3, dt, 2.6) === 3); }
// 성향: 사람마다 다르지만 범위 안, 평균은 예전 규칙 근처
{
  const T = Array.from({ length: 400 }, (_, i) => temper(i)), avg = k => T.reduce((s, t) => s + t[k], 0) / T.length;
  assert.ok(Math.abs(avg('pace') - .995) < .01 && Math.abs(avg('gap') - .99) < .015 && Math.abs(avg('side')) < .02);
  assert.ok(T.every(t => t.pace >= .92 && t.pace <= 1.07 && t.gap >= .84 && t.gap <= 1.14 && Math.abs(t.side) <= .25));
  assert.ok(new Set(T.map(t => t.pace.toFixed(3))).size > 80);
}
// 경적: 까닭 없이 선 앞차에만. 신호나 정체에 막힌 앞차, 버스에는 누르지 않는다
{
  const lead = { motion: [0, 0, 20] }, me = { motion: [0, 0, 0, 0, 0, 0, 0], _wr: lead, honkCd: 0 }, D = createDriving([lead, me]);
  let n = 0; const run = (w, jam = 0) => { n = 0; me._wr = w; me.honkCd = 0; for (let t = 0; t < 30; t += .1) { me.honkCd -= .1; D.dawdle(me, .1, jam, () => n++, 0, 0); } return n; };
  assert.ok(run(lead) >= 1 && n <= 4, `${n} horns in 30 s`);
  assert.equal(run({ motion: [0, 0, 0] }), 0);
  assert.equal(run({ motion: [0, 0, 20], isBus: true }), 0);
  assert.equal(run(lead, .5), 0);
}
// 보행자: 신호가 켜져도 한꺼번에 떠나지 않고, 깜빡이면 재촉한다
{
  for (let i = 0; i < 200; i++) assert.ok(kerbDelay(i) >= .3 && kerbDelay(i) <= 1.5);
  let sd = 7; const rand = () => ((sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0) / 4294967296);
  const chain = p => ({ p, u: [0, Math.hypot(p[2] - p[0], p[3] - p[1])], l: Math.hypot(p[2] - p[0], p[3] - p[1]), c: 2, v: 1, zn: 'commercial', tx: 0, tz: 0, x: (p[0] + p[2]) / 2, z: 0, y0: 0, y1: 0, n0: [], n1: [] });
  const W = chain([-70, 0, -11, 0]), B = chain([11, 0, 70, 0]);
  W.n1.push([B, 0, true]); B.n0.push([W, 1, true]);
  const sim = createAmbientSim(60, rand); let T = 0;
  const on = () => T % 60 >= 40 && T % 60 < 50, lit = () => T % 60 >= 40 && T % 60 < 55; // 10초 켜짐, 5초 깜빡임(꺼진 순간으로 단순화)
  const E = { nets: [{ chs: [W, B] }], px: 0, pz: 0, ok: () => true, density: () => .4, ground: () => 0, walk: on, red: () => !on() };
  const st = new Uint8Array(60), starts = [];
  for (let f = 0; f < 30 * 600; f++) {
    T += 1 / 30; sim.frame(1 / 30, E);
    for (let i = 0; i < 60; i++) { if (st[i] === sim.STATES.WAIT && sim.st[i] === sim.STATES.CROSS) { starts.push(T % 60 - 40); assert.ok(lit()); } st[i] = sim.st[i]; }
  }
  const lag = starts.filter(t => t < 3.5).sort((a, b) => a - b);
  assert.ok(starts.length > 15, `${starts.length} crossings`);
  assert.ok(lag[0] > .25 && lag.at(-1) - lag[0] > 1, `starts spread ${lag[0].toFixed(2)} to ${lag.at(-1).toFixed(2)} s after the light`);
  assert.ok(sim.stats.hurried > 0, 'nobody hurried on the blinking light');
  assert.equal(sim.stats.redStarts, 0);
  console.log(`[driving] ${starts.length} crossings, first steps ${lag[0].toFixed(2)} to ${lag.at(-1).toFixed(2)} s after the light, ${sim.stats.hurried} hurried`);
}
console.log('[PASS] driving: smooth pedals, varied drivers, horn only for an idle car, staggered start at the kerb');
