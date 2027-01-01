// What is heard on Magic Island: it follows the motion of the rides, riders are only heard when there are some, files and credits are in step, and the player on a make-believe audio context.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { LENGTH, STAY, drop, swing, bungee, boat, stage } from '../public/rides/ride-motion.js';
import { FILES, NEAR, createRideSound, due, events, moving, rush, take } from '../public/rides/ride-sound.js';
import { createVisitors } from '../public/rides/visitors.js';

const root = new URL('../', import.meta.url), KINDS = Object.keys(LENGTH);
// ---- files ----
const dir = new URL('public/rides/sounds/', root), files = readdirSync(dir).filter(f => f.endsWith('.mp3'));
assert.deepEqual(files.sort(), FILES.map(f => f + '.mp3').sort());
assert.ok(files.reduce((n, f) => n + statSync(new URL(f, dir)).size, 0) < 240e3, 'at most 240 KB on the way to the island');
const licence = readFileSync(new URL('LICENSE.txt', dir), 'utf8'), docs = readFileSync(new URL('docs/ASSETS.md', root), 'utf8'), script = readFileSync(new URL('scripts/sfx/build_ride_sounds.py', root), 'utf8');
const used = [...script.slice(script.indexOf('SOURCES'), script.indexOf('}')).matchAll(/(\d+): '/g)].map(m => m[1]); assert.equal(used.length, 12);
for (const id of used) assert.ok(licence.includes(id + '  ') && docs.includes(`freesound.org/s/${id}/`), 'credit for ' + id);
for (const f of FILES) assert.ok(licence.includes(f.split('_')[0]), f);

// ---- in step with the motion ----
for (const kind of KINDS) {
  const E = events(kind), T = LENGTH[kind]; assert.ok(E.length < 40 && E[0].name === 'lock' && E[0].t < 0 && E.at(-1).name === 'air' && E.at(-1).t > T, kind);
  assert.ok(E.some(e => e.voice), 'riders on ' + kind); for (const e of E) for (let n = -3; n < 9; n++) assert.ok([...FILES, 'splash'].includes(take(e, n)), e.name);
  const still = moving(kind, 0); assert.equal(still.work + still.speed, 0);
  for (let t = 0; t <= T; t += .25) { const m = moving(kind, t); for (const v of Object.values(m)) assert.ok(Number.isFinite(v)); assert.ok(m.work >= 0 && m.work <= 1 && m.rate > .5 && m.rate < 1.6 && m.speed < 30, `${kind} at ${t}`); }
}
const fall = events('drop').find(e => e.name === 'fall').t; assert.ok(drop(fall - .4).y > 59.5 && drop(fall + 1).y < 59, 'they scream as the drop tower lets go');
assert.ok(moving('drop', 20).work > .9 && moving('drop', fall).work === 0 && moving('drop', fall + 1.5).work === 0, 'the hoist is silent in the fall');
assert.ok(rush(3) === 0 && rush(moving('drop', fall + 2.3).speed) > .9);
const strokes = events('swing').filter(e => e.name === 'shriek'); assert.ok(strokes.length >= 6); for (const e of strokes) assert.ok(Math.abs(swing(e.t).a) > .5, 'near the end of a stroke');
const leaps = events('bungee').filter(e => e.voice); assert.ok(leaps.length >= 3 && leaps.length <= 5, leaps.length + ' leaps'); for (const e of leaps) assert.ok(bungee(e.t + .6).y < bungee(e.t).y);
// every sound of a run is heard once, whatever the frame rate; a long stall is not made up for
for (const step of [.05, .21]) { let n = 0; for (let t = -3; t < LENGTH.swing + 2; t += step) n += due('swing', t, t + step).length; assert.equal(n, events('swing').length); }
assert.equal(due('swing', 5, 60).length + due('swing', 60, 5).length, 0);

// ---- who sits there ----
const parts = JSON.parse(readFileSync(new URL('public/rides/magic-island.bin', root)).toString('latin1').split('\n')[0]), by = Object.fromEntries(parts.parts.map(p => [p.name, p])); let hour = 15;
const crew = createVisitors({ X: 0, Y: 0, Z: 0, walk: parts.walk, phone: false, hour: () => hour, mine: () => null, parts: { drop: by.drop, swing: by.disc, bungee: by.bungee, chairs: by.chairs, spin: by.spin }, tours: Object.fromEntries(['boat', 'boat2', 'rail', 'rail2'].map(k => [k, { seats: k[0] === 'b' ? 6 : 18, size: 6, out: () => true }])), seat: () => null });
assert.ok(KINDS.every(k => crew.aboard(k, 1.8e9) >= 2)); hour = 23; assert.ok(KINDS.every(k => crew.aboard(k, 1.8e9) === 0));

// ---- the player ----
let now = 1.8e9, running = 0; const real = Date.now; Date.now = () => now * 1000;
const param = () => ({ value: 0, setTargetAtTime(v) { assert.ok(Number.isFinite(v)); this.value = v; } });
const node = kind => () => ({ kind, connect(n) { return n; }, disconnect() {}, start() { running++; }, stop() { running--; }, gain: param(), frequency: param(), playbackRate: param(), pan: param() });
const ctx = { state: 'running', get currentTime() { return now; }, createGain: node('gain'), createBiquadFilter: node('filter'), createStereoPanner: node('pan'), createBufferSource: node('src'), decodeAudioData: async () => ({ duration: 3 }) };
const asked = [], fetch0 = globalThis.fetch; globalThis.fetch = async (u, { signal }) => { asked.push({ u, signal }); return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) }; };
let people = 5, room = false; const sfx = globalThis.__koopSfx = { on: true, port: () => ({ ctx, out: {}, edges: () => [0, 3], sample: () => ({ duration: 9 }) }) };
const S = createRideSound({ url: u => '/' + u, X: 0, Y: 0, Z: 0, at: { drop: [57, 51], swing: [-15, 101] }, ways: { boat: t => boat(t).p }, now: k => stage(k, now), crowd: () => 1, riders: () => people, mine: () => null, room: () => room });
const P = { x: 20, y: 2, z: 60 }, play = async sec => { for (let i = 0; i < sec * 10; i++) { now += .1; S.update(.1, P, [1, 0]); } };
P.x = NEAR + 200; await play(1); assert.equal(asked.length, 0, 'nothing is fetched far away'); P.x = 20;
await play(.2); await new Promise(r => setTimeout(r, 20)); assert.equal(asked.length, FILES.length);
await play(200); const loud = S.stats.shots; assert.ok(loud > 20 && Object.keys(S.beds).length >= 1); people = 0; await play(200); assert.ok(S.stats.shots - loud < loud / 2, 'empty seats do not scream');
room = true; await play(.2); assert.equal(Object.keys(S.beds).length, 0, 'silent in a room'); room = false; await play(1); assert.ok(Object.keys(S.beds).length);
sfx.on = false; await play(.2); assert.equal(Object.keys(S.beds).length, 0, 'the sound switch holds');
assert.equal(running, 0, 'one-shots and loops both stop');
sfx.on = true; await play(3); assert.ok(running > 0);
S.dispose(); assert.equal(running, 0); assert.ok(asked.every(r => r.signal.aborted));
await play(1); assert.equal(running, 0, 'an old update cannot restart audio');
Date.now = real; globalThis.fetch = fetch0; assert.match(readFileSync(new URL('public/sfx/sfx.js', root), 'utf8'), /port: \(\) => \(on && ensure\(\)/);
console.log('magic-island-sound', KINDS.map(k => k + ' ' + events(k).length).join(', '));
