// The sounds of a street that reacts: horns by vehicle and mood with a limit, deafness after a blast, car alarms, voices by the number of
// people near, murmur of onlookers, running feet, silence when off or before a gesture. Fake WebAudio. Run: node tests/street-reacts-sound.mjs
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import * as R from '../public/sfx/street-reacts.js';
import { createStreet } from '../public/sfx/street.js';
import { createStreetEvents, KINDS } from '../public/npc/street-events.js';

// ---- numbers ----
assert.equal(R.hornOf({ kind: 'blueBus', isBus: true }), 'big'); assert.equal(R.hornOf('dump'), 'big'); assert.equal(R.hornOf('bus'), 'big'); assert.equal(R.hornOf('truck'), 'van');
assert.equal(R.hornOf('delivery'), 'moto'); assert.equal(R.hornOf('scooter'), 'moto'); assert.equal(R.hornOf('kcar_box'), 'small'); assert.equal(R.hornOf('sedan_l'), 'sedan'); assert.equal(R.hornOf(null), 'sedan');
assert.equal(R.beeps('tap').length, 1); assert.equal(R.beeps('double').length, 2); assert.ok(R.beeps('long', 0)[0][1] > 5 * R.beeps('tap', 1)[0][1], 'an angry horn is much longer');
for (const s of ['tap', 'double', 'long']) for (const r of [0, .5, 1]) { let end = 0; for (const [a, b] of R.beeps(s, r)) { assert.ok(a >= end && b > a + .08); end = b + .04; } }
assert.ok(R.alarmBeeps(8).length > 8 && R.alarmBeeps(8).at(-1)[1] <= 8);
assert.equal(R.crowdGain(0), 0); assert.ok(R.crowdGain(20) > 2 * R.crowdGain(2) && R.crowdGain(500) === 1);
assert.ok(R.deafen(5) > .9 && R.deafen(60) < .4 && R.deafen(100) === 0 && R.deafen(5, 1, true) < R.deafen(5));
for (const k in KINDS) assert.ok(R.VOICE[k], k + ' has a sound rule');

// ---- fake WebAudio ----
let t = 1, now = 1000, plays = [], ctxState = 'running';
const param = v => ({ value: v ?? 0, ev: [], setTargetAtTime(v, at, tau) { assert.ok(Number.isFinite(v) && at >= t - 1e-9 && tau > 0); this.value = v; this.ev.push(['t', v, at]); }, setValueAtTime(v, at) { assert.ok(at >= t - 1e-9); this.ev.push(['s', v, at]); }, linearRampToValueAtTime(v, at) { this.ev.push(['r', v, at]); }, cancelScheduledValues() {} });
const node = kind => () => ({ kind, to: new Set(), connect(n) { this.to.add(n); return n; }, disconnect(n) { n ? this.to.delete(n) : this.to.clear(); }, start(at) { this.at = at; plays.push(this); }, stop(at) { this.end = Math.min(this.end ?? 1e9, at ?? t); }, gain: param(1), frequency: param(), playbackRate: param(1), pan: param(), threshold: param(), ratio: param(), attack: param(), release: param() });
const ctx = { sampleRate: 8000, get state() { return ctxState; }, get currentTime() { return t; }, createGain: node('gain'), createBiquadFilter: node('filter'), createStereoPanner: node('pan'), createDynamicsCompressor: node('comp'), createBufferSource: node('src'), createConvolver: node('echo'), createBuffer: (c, n) => ({ duration: n / 8000, sampleRate: 8000, getChannelData: () => new Float32Array(n) }) };
const LEN = { crowd: 9, gasp: 1, shock: 4.3, fright: 3.5, step_run: .3 }, bufs = {}, missing = new Set(), sample = n => missing.has(n) ? null : bufs[n] ||= { name: n, duration: LEN[n] || 1, sampleRate: 8000, getChannelData: () => new Float32Array(100).fill(.1) };
const list = createStreetEvents(() => t), g = { st: { pos: { x: 0, y: 0, z: 0 }, mode: 'walk' }, hour: 14, heightAt: () => 0, camera: { matrixWorld: { elements: [1, 0, 0] } }, weather: { mode: 'clear' }, npc: { active: [], crowd: [] }, traffic: { agents: [], parked: [] } };
let s0 = 5; const rnd = () => (s0 = s0 * 16807 % 2147483647) / 2147483647;
const make = o => { const r = R.createReacts({ ctx, out: {}, sample, list, rnd, clock: () => t, ...o }), s = createStreet({ ctx, out: r.amb, sample, edges: b => [0, b.duration], load: async () => null, rnd, running: r.running }); r.attach(s); r.set(true); return [r, s]; };
const [r, s] = make(), run = (sec, f) => { for (let i = 0; i < sec * 20; i++) { t += .05; now += 50; for (const p of plays) if (!p.over && p.end <= t) { p.over = true; p.onended?.(); } f?.(i); s.update(g, now, {}); r.update(g, now); } };
const heard = (name, from = 0) => plays.slice(from).filter(p => p.buffer?.name === name), mark = () => plays.length;
run(.5);

// ---- quiet street ----
{ const m = mark(); let made = 0; const old = ctx.createGain; ctx.createGain = () => (made++, old()); run(5); ctx.createGain = old; assert.equal(plays.slice(m).filter(p => !['roar', 'avenue', 'crowd'].includes(p.buffer?.name)).length, 0); assert.equal(made, 0, 'nothing is built while nothing happens'); assert.equal(r.wet, null); }

// ---- horns ----
const H = globalThis.__koopHorn; assert.equal(typeof H, 'function');
{ const m = mark(); assert.equal(H(6, 0, { style: 'long', kind: 'bus' }), true); const [h] = heard('horn_big', m); assert.ok(h && h.end - h.at > 1.2 && h.loopEnd - h.loopStart > .2 && globalThis.__koopHonk.x === 6);
  assert.equal(H(7, 0, { style: 'long', kind: 'bus' }), true); assert.equal(plays.length - m, 1, 'the same car does not sound twice at once');
  H(20, 0, { kind: 'sedan', style: 'long' }); H(-20, 0, { kind: 'moto', style: 'long' }); H(0, 30, { kind: 'sedan', style: 'long' }); assert.equal(plays.length - m, 3, 'three at once at most'); assert.equal(r.stats.dropped, 2);
  run(3); assert.equal(H(6, 0, { style: 'tap' }), true); assert.equal(plays.length - m, 4); run(1);
  assert.equal(H(400, 0, {}), true); assert.equal(plays.length - m, 4, 'out of earshot'); assert.equal(H(NaN, 0), false);
  g.traffic.agents = [{ active: true, kind: 'dump', motion: [0, 0, 0, 0, 12, 0, 3, 1, 0, 0] }]; const k = mark(); H(12, 3, { style: 'tap' }); assert.equal(heard('horn_big', k).length, 1, 'the kind is looked up from the car at the place'); g.traffic.agents = []; run(2);
  missing.add('horn_sedan'); assert.equal(H(5, 0, { kind: 'sedan' }), false, 'no recording yet: the caller keeps its own horn'); missing.clear();
  ctxState = 'suspended'; const q = mark(); assert.equal(H(5, 0, { kind: 'sedan' }), false); list.post('blast', 5, 5); run(1); assert.equal(plays.length, q, 'no sound before a gesture'); ctxState = 'running'; list.clear(); run(3); }
{ const [p] = make({ touch: true }); const m = mark(); for (const x of [10, 20, 30]) p.horn(x, 0, { kind: 'sedan', style: 'long' }); assert.equal(plays.length - m, 2, 'two on a phone'); p.set(false); r.set(true); run(3); }

// ---- a blast ----
const people = (n, x, z) => { g.npc.crowd = Array.from({ length: n }, (_, i) => ({ x: x + Math.cos(i * 2.4) * 4, z: z + Math.sin(i * 2.4) * 4, gaitMode: 0, p: 0 })); };
people(14, 12, 0); g.traffic.parked = [['sedan', 18], ['suv', 20], ['kcar_box', 8], ['sedan', 25], ['coach', 14]].map(([kind, x]) => ({ kind, motion: [0, 0, 0, 0, x, 0, 6, 1, 0, 0] }));
{ const m = mark(); list.post('blast', 14, 0); run(.2); const d = r.dry.gain.ev.slice(-2); assert.ok(d[0][1] < .4 && d[1][1] === 1 && d[1][2] - t > .5 && d[1][2] - t < 2, 'the street goes quiet and comes back'); assert.ok(r.wet, 'muffled when near');
  run(3); assert.equal(heard('fright', m).length, 1, 'one wave of voices'); assert.ok(heard('fright', m)[0].at > 1); const al = plays.slice(m).filter(p => /^horn_/.test(p.buffer?.name)); assert.ok(al.length >= 1 && al.length <= 3 && r.stats.alarms === al.length, 'a few alarms'); assert.ok(al.every(a => a.end - a.at > 5 && a.end - a.at < 17), 'they stop by themselves'); assert.equal(heard('horn_big', m).length, 0);
  assert.ok(r.talk && r.talk.gain > .1, 'onlookers murmur'); run(20); assert.equal(r.wet, null, 'the muffled path is unplugged again'); assert.ok([...r.live].every(v => v === r.talk), 'only the murmur is left');
  g.npc.crowd = []; run(8); assert.equal(r.talk, null, 'the murmur ends when they have gone'); assert.equal(heard('fright', m).length, 1); list.clear(); run(1); }
{ const k = r.stats.ducks; list.post('blast', 150, 0); run(2); assert.equal(r.stats.ducks, k, 'a far blast does not deafen'); list.clear(); run(.2); }

// ---- crash and injury ----
{ const m = mark(); list.post('crash', 8, 0, { power: .9 }); run(3); assert.equal(plays.slice(m).filter(p => p.buffer?.name !== 'roar').length, 0, 'nobody there, no voices'); list.clear(); run(.2);
  people(1, 8, 0); let q = mark(); list.post('crash', 8, 0, { power: .9 }); run(3); assert.equal(heard('gasp', q).length, 1); const one = r.stats.gasps; list.clear(); run(3);
  people(12, 8, 0); q = mark(); list.post('crash', 8, 0, { power: .9 }); list.post('hit', 9, 0, { power: .9 }); run(3); assert.equal(heard('shock', q).length + heard('gasp', q).length, 1, 'the crash and the injured person startle people once'); assert.equal(r.stats.gasps, one + 1); list.clear(); run(9); }

// ---- running ----
{ people(4, 6, 0); const m = mark(); let k = r.stats.steps; run(6, i => { if (i % 5 === 0 && i < 60) list.post('danger', 0, 0, { vx: 3, who: 'x' }); for (const a of g.npc.crowd) a.x += .16; });
  const shouts = heard('fright', m); assert.ok(shouts.length >= 1 && shouts.length <= 3 && shouts.every(p => p.end - p.at < 1.2), 'short shouts, not a chorus'); assert.ok(r.stats.steps - k > 12, 'quick feet'); k = r.stats.steps; run(12); assert.equal(r.stats.steps, k); assert.equal(r.running.size, 0, 'nobody is left marked as running'); list.clear();
  people(4, 6, 0); run(1); k = r.stats.steps; run(4, i => { if (i % 5 === 0) list.post('danger', 0, 0, { who: 'x' }); }); assert.equal(r.stats.steps, k, 'people who stand make no running feet'); list.clear(); g.npc.crowd = []; run(4);
  const cop = { name: 'police-officer', position: { x: -9, y: 0, z: 2 } }; g.scene = { children: [cop] }; k = r.stats.steps; run(4, i => { cop.position.x += .22; if (i % 3 === 0) list.post('chase', 0, 0, { who: 'f' }); }); assert.ok(r.stats.steps - k > 8, 'the officer who runs is heard'); list.clear(); run(1); }

// ---- a recording that arrives late, and switching off ----
{ people(8, 8, 0); missing.add('shock').add('gasp'); const m = mark(); list.post('hit', 8, 0); run(1); assert.equal(heard('shock', m).length, 0); missing.clear(); run(.5); assert.equal(heard('shock', m).length, 1); }
r.set(false); assert.equal(globalThis.__koopHorn, undefined); { const m = mark(); r.update(g, now + 1e3); assert.equal(plays.length, m); assert.ok([...r.live].every(v => v.s.end <= t + .5), 'everything stops'); }

// ---- files ----
const dir = new URL('../public/sfx/reacts/', import.meta.url), man = JSON.parse(readFileSync(new URL('../public/sfx/manifest.json', import.meta.url))), credits = readFileSync(new URL('LICENSE.txt', dir), 'utf8'); let bytes = 0;
for (const f of readdirSync(dir).filter(f => f.endsWith('.mp3'))) { assert.ok(Object.values(man).flat().includes('reacts/' + f), f + ' is used'); assert.ok(credits.includes(f.replace(/_\d\.mp3$|\.mp3$/, ''))); bytes += statSync(new URL(f, dir)).size; }
assert.ok(bytes < 2e5, 'under 200 KB'); for (const h of Object.values(R.HORNS)) assert.ok(man[h.file] && R.HOLD[h.file]);
console.log('[PASS] street reacts: horns by vehicle and mood, three at once, muffled ears and alarms after a blast, voices by the number of people, murmur, running feet, nothing when idle, off or before a gesture');
