// 웃음소리 합성: 말풍선과 같은 음절 수, 남녀 높이(Bachorowski 2001 평균 근처), 거리와 설정에 따른 재생 여부, 소리 크기 상한
import assert from 'node:assert/strict';
import { laugh, laughPlan, LAUGH_R } from '../public/npc/laugh-sound.js';

assert.equal(laughPlan(0).length, 2); assert.equal(laughPlan(1).length, 3); assert.equal(laughPlan(2).length, 2);
assert.equal(laughPlan(2)[0].v, 'u'); assert.equal(laughPlan(1)[0].h, false); assert.equal(laughPlan(0)[0].h, true);
const mean = (male) => { let s = 0; for (let i = 0; i < 200; i++) s += laughPlan(0, male, i * 7919)[0].f; return s / 200; };
assert.ok(Math.abs(mean(true) - 282) < 25 && Math.abs(mean(false) - 421) < 30, 'f0 means ' + mean(true) + ' ' + mean(false));
for (const k of [0, 1, 2]) { const p = laughPlan(k, true, 5); for (let i = 1; i < p.length; i++) assert.ok(p[i].f < p[i - 1].f && p[i].t > p[i - 1].t + p[i - 1].d, 'falling, separate syllables'); }

// 가짜 WebAudio: 노드 수와 가장 큰 소리값을 센다
let peak = 0, nodes = 0, t = 10;
const param = (g) => ({ value: 0, setValueAtTime(v) { if (g) peak = Math.max(peak, v); }, linearRampToValueAtTime(v) { if (g) peak = Math.max(peak, v); } });
const node = () => { nodes++; return { connect() {}, disconnect() {}, start() {}, stop() {}, gain: param(1), frequency: param(), Q: param(), pan: param() }; };
const ctx = { state: 'running', sampleRate: 48000, get currentTime() { return t; }, destination: {}, createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }),
  createStereoPanner: node, createGain: node, createOscillator: node, createBiquadFilter: node, createBufferSource: node };
const env = { __koopAC: ctx, __game: { ui: { settings: { snd: 1 } } }, document: { hidden: false } };
assert.equal(laugh(2, { env }), true); assert.ok(peak > .08 && peak <= .12, 'near laugh volume ' + peak);
assert.equal(laugh(2, { env }), false, 'one laugh per half second'); t += .6;
peak = 0; assert.equal(laugh(LAUGH_R * .8, { env }), true); assert.ok(peak < .015, 'far laugh is quiet ' + peak); t += .6;
assert.equal(laugh(LAUGH_R + 1, { env }), false, 'out of range');
assert.equal(laugh(2, { env: { ...env, __game: { ui: { settings: { snd: 0 } } } } }), false, 'sound setting off');
assert.equal(laugh(2, { env: { ...env, document: { hidden: true } } }), false, 'hidden tab');
assert.ok(nodes < 40, 'node count per laugh ' + nodes);
console.log('[PASS] laugh sound: syllables match the bubble, f0', mean(true).toFixed(0), mean(false).toFixed(0), 'Hz, range and settings gate');
