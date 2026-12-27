// Four-ball carom: the table and the balls, how they run, kiss and leave the cushions, what a shot is worth, and the game wired to the hall's menu.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as P from '../public/interact/pool-core.js';

const still = (x, y) => ({ x, y, vx: 0, vy: 0 }), run = b => { let t = 0; const seen = new Set(); while (t < 60 && P.step(b, 1 / 240, 0, seen)) t += 1 / 240; return { t, seen }; };
// ---- the table: twice as long as wide, four balls on it, none touching
assert.ok(Math.abs(P.LONG - 2 * P.SHORT) < 1e-9 && Math.abs(P.R * 2 - 0.0655) < 1e-9);
{ const b = P.setUp(); assert.equal(b.length, 4); for (const q of b) assert.ok(q.x > P.R && q.x < P.LONG - P.R && q.y > P.R && q.y < P.SHORT - P.R); for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) assert.ok(Math.hypot(b[i].x - b[j].x, b[i].y - b[j].y) > 4 * P.R); }
// ---- one ball: it stops, a hard stroke crosses the long table three to five times, a soft one does not reach the far cushion twice
{ const b = [still(0.2, 0.4)]; P.strike(b, 0, 0, 1); let d = 0, px = b[0].x; while (P.step(b, 1 / 240)) { d += Math.abs(b[0].x - px); px = b[0].x; } assert.ok(d > 3 * P.LONG && d < 5 * P.LONG, `hard: ${d.toFixed(1)} m`); assert.ok(Math.abs(b[0].y - 0.4) < 1e-9, 'straight along the table'); }
{ const b = [still(0.2, 0.4)]; P.strike(b, 0, 0, 0); let d = 0, px = b[0].x; while (P.step(b, 1 / 240)) { d += Math.abs(b[0].x - px); px = b[0].x; } assert.ok(d > 0.2 && d < P.LONG, `soft: ${d.toFixed(2)} m`); }
// a cushion: the ball comes back slower, at nearly the angle it came in, and never leaves the table
{ const b = [still(1, 0.3)]; b[0].vx = 1; b[0].vy = -1; const seen = new Set(); while (b[0].vy <= 0) P.step(b, 1 / 240, 0, seen); assert.ok(seen.has('rail')); const out = Math.atan2(b[0].vy, b[0].vx) * 57.3; assert.ok(out > 30 && out < 46, `out at ${out.toFixed(0)} degrees`); assert.ok(Math.hypot(b[0].vx, b[0].vy) < Math.SQRT2); }
{ let s = 3; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, b = P.setUp(); for (let i = 0; i < 300; i++) { P.strike(b, 0, rnd() * 6.283, rnd()); let e = Infinity; for (let t = 0; t < 60; t += 1 / 240) { const more = P.step(b, 1 / 240), now = b.reduce((n, q) => n + q.vx * q.vx + q.vy * q.vy, 0); assert.ok(now <= e + 1e-9, 'energy only falls'); e = now; if (!more) break; }
  for (const q of b) assert.ok(q.x >= P.R - 1e-9 && q.x <= P.LONG - P.R + 1e-9 && q.y >= P.R - 1e-9 && q.y <= P.SHORT - P.R + 1e-9 && Number.isFinite(q.x + q.y)); for (let a = 0; a < 4; a++) for (let c = a + 1; c < 4; c++) assert.ok(Math.hypot(b[a].x - b[c].x, b[a].y - b[c].y) >= 2 * P.R - 1e-6, 'no ball inside another'); } }
// a full kiss: the cue ball nearly stops and the other takes its speed; a thin one sends both off
{ const b = [still(0.5, 0.6), still(1.0, 0.6)]; b[0].vx = 2; while (!b[1].vx) P.step(b, 1 / 240); assert.ok(b[1].vx > 1.5 && Math.abs(b[0].vx) < 0.15 && Math.abs(b[1].vy) < 1e-9); }
{ const b = [still(0.5, 0.6), still(1.0, 0.6 + P.R * 1.5)]; b[0].vx = 2; while (!b[1].vx) P.step(b, 1 / 240); assert.ok(b[0].vy < -0.1 && b[1].vy > 0.1 && b[0].vx > 0.3); }
// ---- the rule
const J = (...a) => P.judge(new Set(a), P.WHITE);
assert.deepEqual(J('b2', 'b3'), { pts: 1, why: 'point' }); assert.deepEqual(J('b2', 'b3', 'rail'), { pts: 1, why: 'point' }); assert.deepEqual(J('b2'), { pts: 0, why: 'one' }); assert.deepEqual(J(), { pts: 0, why: 'miss' }); assert.deepEqual(J('b1', 'b2', 'b3'), { pts: -1, why: 'foul' });
assert.equal(P.judge(new Set(['b0']), P.YELLOW).why, 'foul');
// a made shot: the white ball goes through one red into the other
{ let made = 0, fouls = 0; for (let k = 0; k < 720; k++) { const b = P.setUp(); P.strike(b, 0, k * Math.PI / 360, 0.7); const w = P.judge(P.play(b, 0)).why; if (w === 'point') made++; if (w === 'foul') fouls++; } assert.ok(made >= 8 && made < 200, `from the break ${made} of 720 lines score`); assert.ok(fouls > 0); }
{ const b = [still(0.4, 0.6), still(1.0, 0.6), still(2.0, 0.3), still(2.0, 0.9)]; P.strike(b, 0, 0, 0.5); assert.equal(P.judge(P.play(b, 0)).why, 'foul'); }
// the aiming line names what the cue ball meets first
{ const b = P.setUp(), c = b[0], r = b[2], t = P.sight(b, 0, Math.atan2(r.y - c.y, r.x - c.x)); assert.equal(t.hit, 2); assert.ok(Math.abs(Math.hypot(t.x - r.x, t.y - r.y) - 2 * P.R) < 1e-6); const w = P.sight(b, 0, 0); assert.equal(w.hit, -1); assert.ok(Math.abs(w.x - (P.LONG - P.R)) < 1e-9); }
// the same stroke gives the same table
{ const a = P.setUp(), b = P.setUp(); P.strike(a, 0, 2.9, 0.7); P.strike(b, 0, 2.9, 0.7); P.play(a, 0); P.play(b, 0); assert.deepEqual(a, b); }

// ---- wired
const C = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url), 'utf8')), src = fs.readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8');
assert.deepEqual(C.menu.pool[0].slice(1), [12000, 'pool']); assert.ok(C.t.pool.includes('{n}') && C.t.pool.includes('{s}') && C.t.poolStop.includes('{n}'));
assert.ok(/fx === 'pool'\) return poolGame\(\)/.test(src) && /import\('\.\/pool-game\.js'\)/.test(src) && !/^import .*pool/m.test(src), 'loaded on demand');
assert.ok(fs.readFileSync(new URL('../public/ui/things-to-do.js', import.meta.url), 'utf8').includes("['당구',"));
console.log('pool ok');
