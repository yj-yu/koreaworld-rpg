// The shared queue of the street builders (public/lib/build-turn.js): together they stay inside one share of a frame, everyone
// gets a turn, nothing is lost or run twice, and behind the loading screen nobody waits.
// Run: node tests/build-turn.mjs
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

// A clock and frames of our own: the results must not depend on how busy this computer is.
let now = 0, frames = [], shown = 'none', errors = [];
performance.now = () => now;
globalThis.requestAnimationFrame = f => frames.push(f);
globalThis.reportError = e => errors.push(e.message);
const cover = { isConnected: true, style: { get display() { return shown; } } };
globalThis.document = { getElementById: id => id === 'loading' ? cover : null };
const { nextTurn, dropTurn, SHARE } = await import('../public/lib/build-turn.js');
const S = globalThis.__buildTurns, frame = () => { const f = frames; frames = []; for (const g of f) g(now); return f.length; };

// A builder as the street modules write them: a few ms of work, then it asks again.
const builder = (ms, times) => { const b = { ran: 0, at: [] }; const step = () => { now += ms; b.ran++; b.at.push(turn); if (b.ran < times) b.raf = nextTurn(step); }; b.raf = nextTurn(step); return b; };
let turn = 0;
const run = n => { const spent = []; for (let i = 0; i < n; i++) { turn++; const t0 = now; if (!frame()) break; spent.push(now - t0); } return spent; };

// Twelve builders at once, 2 ms each. Before: 24 ms in every frame.
{
  const all = Array.from({ length: 12 }, () => builder(2, 10)), spent = run(200);
  assert.ok(spent.every(ms => ms <= SHARE + 2), 'over the share: ' + Math.max(...spent));
  assert.deepEqual(all.map(b => b.ran), Array(12).fill(10));
  assert.equal(spent.length, 12 * 10 * 2 / SHARE, 'no empty frames in between');
  // everyone in turn: nobody waits longer than one round
  for (const b of all) for (let i = 1; i < b.at.length; i++) assert.ok(b.at[i] - b.at[i - 1] <= 12 * 2 / SHARE + 1, 'a gap of ' + (b.at[i] - b.at[i - 1]));
  assert.equal(frame(), 0, 'no frame is asked for when nobody waits');
}
// One alone works as with a frame of its own, also when it takes more than the share.
{
  const one = builder(7, 5), spent = run(20);
  assert.equal(one.ran, 5); assert.deepEqual(spent, Array(5).fill(7));
}
// Jobs that work for 3 ms do not start when only a little of the share is left: one of them a frame, not two.
{
  const all = [builder(3, 4), builder(3, 4)], spent = run(20);
  assert.deepEqual(all.map(b => b.ran), [4, 4]); assert.ok(spent.every(ms => ms === 3), 'spent ' + spent);
}
// A long one does not hold up the short ones for more than its own turn.
{
  const long = builder(9, 6), short = Array.from({ length: 3 }, () => builder(.5, 6)); run(40);
  assert.equal(long.ran, 6);
  for (const b of short) { assert.equal(b.ran, 6); for (let i = 1; i < 6; i++) assert.ok(b.at[i] - b.at[i - 1] <= 2); }
}
// Asking again inside a step waits for the next frame, even with time left.
{
  let n = 0; const step = () => { if (++n < 3) nextTurn(step); }; nextTurn(step);
  frame(); assert.equal(n, 1); frame(); assert.equal(n, 2); frame(); assert.equal(n, 3); assert.equal(frame(), 0);
}
// Taken out of the queue: before its frame, from within another step, twice, and with no number at all.
{
  const seen = []; let b;
  const a = nextTurn(() => { seen.push('a'); dropTurn(b); }); b = nextTurn(() => seen.push('b')); const c = nextTurn(() => seen.push('c')), d = nextTurn(() => seen.push('d'));
  dropTurn(c); dropTurn(c); dropTurn(0); dropTurn(undefined);
  assert.ok(a && new Set([a, b, c, d]).size === 4, 'numbers that count as true: the modules test them');
  frame(); assert.deepEqual(seen, ['a', 'd']); assert.equal(S.waiting, 0); dropTurn(a);
}
// Someone taken out in the middle does not give another one a second turn in the same frame.
{
  let n = 0, b; const again = () => { n++; if (n < 5) nextTurn(again); }; nextTurn(() => dropTurn(b)); nextTurn(again); b = nextTurn(() => 0);
  frame(); assert.equal(n, 1); for (let i = 2; i < 6; i++) { frame(); assert.equal(n, i); }
}
// One broken builder is reported and does not stop the others.
{
  const seen = []; nextTurn(() => { throw new Error('no roof'); }); nextTurn(() => seen.push(1)); frame();
  assert.deepEqual(errors, ['no roof']); assert.deepEqual(seen, [1]);
}
// Behind the loading screen everyone works in every frame.
{
  shown = 'flex'; const all = Array.from({ length: 12 }, () => builder(2, 4)), spent = run(20);
  assert.deepEqual(spent, Array(4).fill(24)); assert.ok(all.every(b => b.ran === 4)); shown = 'none';
}
// A page whose frame function is replaced (a test, a headset) still gets served.
{
  let n = 0; nextTurn(() => n++); const lost = frames; frames = []; const other = [];
  globalThis.requestAnimationFrame = f => other.push(f); nextTurn(() => n++);
  for (const f of other.splice(0)) f(now); for (const f of lost) f(now);
  assert.equal(n, 2);
}
// The builders of the streets use it: none of them keeps a frame or a short timer of its own for a job that is cut into steps.
{
  const dir = new URL('../public/props-ext/', import.meta.url); let users = 0;
  for (const f of readdirSync(dir)) {
    if (!f.endsWith('.js')) continue;
    const s = readFileSync(new URL(f, dir), 'utf8');
    if (!s.includes('/build-turn.js')) continue;
    users++;
    assert.ok(!/requestAnimationFrame\((?:pump|run|step|loop)\)|setTimeout\((?:pump|run|step|loop), ?\d+\)|cancelAnimationFrame\(raf\)/.test(s), f + ' still asks for a frame of its own');
    assert.ok(/nextTurn\(/.test(s), f);
  }
  assert.ok(users >= 28, users + ' builders');
}
console.log('PASS build-turn', { share: SHARE });
