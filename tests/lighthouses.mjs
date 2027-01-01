// Lighthouses of the headlands and harbour mouths: on land of the game map and beside the sea, clear of roads and buildings, flashing as listed, red to
// starboard of a ship that comes in.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { landAt } from '../scripts/bake-salt-pans.mjs';
import { inPoly, near, segD, xz } from '../scripts/lib/korea-cells.mjs';
import { EVERY, createHorn, foggy } from '../public/lighthouses/horn.js';
import { LIGHTHOUSES } from '../public/lighthouses/list.js';
import { GROUPS, PIERS, STATIONS } from '../public/lighthouses/stations.js';
import { buildTower } from '../public/lighthouses/towers.js';
import { createLighthouse, facts } from '../public/lighthouses/visit.js';
import { sculpt } from '../public/nature/kit.js';
import { LIGHTS, MORE, MOST, SEEN, beams, heading } from '../public/nature/sea-lights.js';

const words = JSON.parse(readFileSync('public/i18n/en.json', 'utf8'));
const all = [...STATIONS, ...PIERS];
const place = s => xz(s.lon, s.lat);
/** cells of 40 m round a place that are sea, and that are land */
function round(x, z, r) {
  const out = { sea: 0, land: 0 };
  for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) out[landAt(x + i * 40, z + j * 40)?.sea ? 'sea' : 'land']++;
  return out;
}

// ---- places ----
assert.equal(new Set(all.map(s => s.id)).size, all.length);
assert.equal(LIGHTHOUSES.length, STATIONS.length + 1);
for (const s of all) {
  const [x, z] = place(s);
  const foot = s.form === 'observatory' ? 6.1 : s.form === 'drum' ? 7.1 : 2.4;
  assert(landAt(x, z) && !landAt(x, z).sea, `${s.id} stands on land or on a breakwater of the map`);
  assert(round(x, z, 8).sea > 40, `${s.id} looks over the sea`);
  near(x, z, c => {
    for (const p of c.b) {
      assert(!inPoly(x, z, p), `${s.id} is not in a building`);
      for (let i = 0; i < p.length; i += 2) {
        const j = (i + 2) % p.length;
        assert(segD(x, z, p[i], p[i + 1], p[j], p[j + 1]) > foot, `${s.id} is clear of buildings: ${segD(x, z, p[i], p[i + 1], p[j], p[j + 1])}`);
      }
    }
    for (const [half, p] of c.r) for (let i = 0; i + 3 < p.length; i += 2) assert(segD(x, z, p[i], p[i + 1], p[i + 2], p[i + 3]) > foot + half, `${s.id} is clear of roads`);
  });
  for (const l of LIGHTS) assert(Math.hypot(xz(l[2], l[1])[0] - x, xz(l[2], l[1])[1] - z) > 300, `${s.id} is no landmark model already`);
}

// ---- region B: red to starboard coming in ----
for (const p of PIERS) assert.equal(p.lamp, p.side === 'starboard' ? 'red' : 'green');
const pair = PIERS.filter(p => p.mouth === 'sokcho').map(p => [p, place(p)]);
const [red, green] = ['red', 'green'].map(c => pair.find(([p]) => p.lamp === c)[1]);
// the harbour lies north of its mouth, so a ship comes in on a northern course and has the east on its right
const inside = [(red[0] + green[0]) / 2, (red[1] + green[1]) / 2 - 200];
const outside = [inside[0], inside[1] + 600];
assert(landAt(...outside).sea && landAt(...inside).sea);
const course = [inside[0] - outside[0], inside[1] - outside[1]];
const starboard = p => course[0] * (p[1] - outside[1]) - course[1] * (p[0] - outside[0]) > 0; // z runs south
assert(starboard(red) && !starboard(green));

// ---- rhythm ----
function flashes(id, seconds, kind) {
  let n = 0;
  for (const l of MORE.filter(q => q[0] === id && (kind === undefined || q[8] === kind))) {
    for (const b of beams(l)) for (let t = 0; t < seconds; t += .02) if (heading(t, b.turn, b.behind + (l[9] || 0)) <= 2 && heading(t + .02, b.turn, b.behind + (l[9] || 0)) > 2) n++;
  }
  return n;
}
assert.equal(flashes('daejin', 60), 5);
assert.equal(flashes('hupo', 60), 6);
assert.equal(flashes('sokcho', 90), 8);
assert.deepEqual([flashes('geojin', 64, 0), flashes('geojin', 64, 1)], [2, 2], 'white and red in turn');
for (const a of MORE) {
  const [x, z] = xz(a[2], a[1]);
  const together = [...LIGHTS, ...MORE].filter(b => { const [u, v] = xz(b[2], b[1]); return Math.hypot(u - x, v - z) < SEEN * 2; }).reduce((n, b) => n + b[5], 0);
  assert(together <= MOST, `${a[0]}: ${together} beams`);
}

// ---- towers ----
for (const s of all) {
  const S = sculpt();
  S.at(0, 0, 0);
  const foot = buildTower(S, s);
  const g = S.done();
  let top = -Infinity;
  for (let i = 1; i < g.p.length; i += 3) top = Math.max(top, g.p[i]);
  assert(Math.abs(top - s.high) < .1, `${s.id} is ${s.high} m high, built ${top}`);
  assert(foot > 1 && g.n / 3 < 4200, `${s.id}: ${g.n / 3} triangles`);
  assert(g.p.every(Number.isFinite));
}

// ---- words ----
for (const [s] of GROUPS) {
  assert(words[s.name], s.name);
  const lines = facts(s);
  assert(lines.length >= 2);
  for (const [text, values] of lines) {
    assert(words[text], text);
    assert(!/[{}]|undefined/.test(Object.entries(values).reduce((t, [k, v]) => t.replaceAll(`{${k}}`, v), text)), text);
  }
}
assert(!facts(STATIONS.find(s => s.id === 'sokcho')).some(([t]) => t.includes('{high}')), 'a height from one source is not told');

// ---- a visit: built once, rebuilt when finer ground arrives, nothing left behind ----
let ground = 20;
const extra = [];
const scene = new THREE.Scene();
globalThis.__game = {
  st: { pos: { x: 0, z: 0 } }, heightAt: () => ground, weather: { mode: 'clear' },
  streamer: { mats: {}, collider: { addExtra: l => extra.push(...l), removeExtra: l => l.forEach(q => extra.splice(extra.indexOf(q), 1)) } },
};
const said = [];
const K = { THREE, scene, G: () => globalThis.__game, xz: (lat, lon) => xz(lon, lat), L: (t, v = {}) => Object.entries(v).reduce((s, [k, q]) => s.replaceAll(`{${k}}`, q), t), say: (t, v) => said.push(K.L(t, v)), onFoot: () => true };
const group = GROUPS.find(g => g[0].id === 'sokcho');
const it = createLighthouse(K, group);
assert.equal(it.destination(), null);
it.step(1);
assert.equal(scene.children.length, 1, 'the tower and both pier lights are one mesh');
assert.equal(extra.length, 3);
const mesh = scene.children[0];
assert(mesh.geometry.drawRange.count / 3 < 9500);
ground = 23;
it.step(1);
assert.equal(extra.length, 3);
assert.equal(it.state.units[0].foot, 23);
const offers = [];
const { x, z } = it.state.units[0];
it.near(x, z + 8, offers);
it.near(x + 60, z, offers);
assert.equal(offers.length, 1);
offers[0].run();
assert.match(said[0], /^속초등대: /);
it.dispose();
assert.equal(it.destination(), null);
for (const id of ['sokcho', 'daejin']) {
  const site = createLighthouse(K, GROUPS.find(g => g[0].id === id));
  site.step(1);
  const at = site.destination(), door = site.state.units[0], out = [];
  assert(Math.hypot(at.x - door.x, at.z - door.z) > door.reach, 'outside the tower wall');
  near(at.x, at.z, c => {
    for (const p of c.b) assert(!inPoly(at.x, at.z, p), 'can stand in front of the lighthouse');
  });
  site.near(at.x, at.z, out);
  assert(out.some(o => o.label === at.label && o.d + at.r <= o.r + 1e-6));
  site.dispose();
}
assert.equal(scene.children.length + extra.length, 0);

// ---- the horn sounds in fog only, once a minute, and not while the sound is off ----
let blasts = 0;
const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {} });
const node = more => ({ connect(q) { this.output = q; this.connected = q; return q; }, disconnect() { this.connected = null; }, ...more });
const tones = [], gains = [], output = node();
globalThis.__koopAC = {
  state: 'running', currentTime: 0, destination: node(),
  createGain: () => { const gain = node({ gain: param() }); gains.push(gain); return gain; }, createBiquadFilter: () => node({ frequency: param() }),
  createOscillator: () => {
    blasts += .5;
    const tone = node({ frequency: param(), start() {}, stop(t) { if (t === undefined) this.stops = (this.stops || 0) + 1; } });
    tones.push(tone); return tone;
  },
};
globalThis.__koopSfx = { on: true, port: () => ({ ctx: globalThis.__koopAC, out: output }) };
const horn = createHorn();
assert(foggy({ mode: 'haze', foggy: true }) && !foggy({ mode: 'clear', foggy: false }));
for (let t = 0; t < EVERY * 3; t += .5) horn.step(true, t, 100);
assert.equal(blasts, 3);
for (let t = EVERY * 3; t < EVERY * 5; t += .5) horn.step(false, t, 100);
assert.equal(blasts, 3);
// Each documented horn station releases the sounding nodes as soon as its next visit update
// finds clear weather, the sound switch off, or the player outside its audible range.
const realNow = Date.now;
let seconds = EVERY * 6;
Date.now = () => seconds * 1000;
for (const station of GROUPS.filter(([s]) => s.horn)) {
  const [sx, sz] = K.xz(station[0].lat, station[0].lon);
  const visit = createLighthouse(K, station);
  for (const cancel of [
    () => { globalThis.__game.weather.mode = 'clear'; },
    () => { globalThis.__koopSfx.on = false; },
    () => { globalThis.__game.st.pos.x += 1401; },
    () => { globalThis.__koopAC.state = 'suspended'; },
  ]) {
    seconds += EVERY;
    globalThis.__game.st.pos = { x: sx, z: sz };
    globalThis.__game.weather.mode = 'fog';
    globalThis.__koopSfx.on = true;
    globalThis.__koopAC.state = 'running';
    const start = tones.length;
    visit.step(1);
    assert.equal(tones.length - start, 2);
    const sounding = tones.slice(start);
    const gain = gains.at(-1);
    cancel();
    seconds += .5;
    visit.step(1);
    assert(sounding.every(t => t.stops === 1), `${station[0].id}: both tones stop when a blast is cancelled`);
    assert.equal(gain.connected, null, 'cancelled signal no longer reaches audio output');
    assert.equal(gain.output, output, 'signals use the game sound switch');
    globalThis.__game.st.pos.x = sx;
    globalThis.__game.weather.mode = 'fog';
    globalThis.__koopSfx.on = true;
    globalThis.__koopAC.state = 'running';
    visit.step(1);
    assert.equal(tones.length - start, 2, 'restoring conditions does not replay a minute');
    seconds -= .5;
  }
  visit.dispose();
}
Date.now = realNow;

// If the wall clock jumps, an unfinished earlier blast must not be replayed or lose
// ownership of a replacement due to its delayed ended event.
const jump = createHorn();
jump.step(true, EVERY * 2, 100);
const old = tones.slice(-2), ended = old[0].onended;
jump.step(true, EVERY, 100);
assert(old.every(t => t.stops === 1));
const current = tones.slice(-2);
ended();
jump.stop();
jump.stop();
assert(current.every(t => t.stops === 1), 'late ending cannot lose the current signal or stop it twice');
jump.step(true, EVERY * 3, 100);
const natural = tones.slice(-2);
natural[0].onended();
assert.equal(gains.at(-1).connected, null, 'a completed blast also disconnects');
jump.stop();
assert(natural.every(t => !t.stops), 'a naturally completed signal needs no further stop');
console.log(`[OK] ${STATIONS.length} lighthouses and ${PIERS.length} breakwater lights`);
