// A visit to the sports grounds from arrival to departure with the real kit and mesh: nobody stands on the grass before the model does, a match day has two sides and a crowd,
// December has joggers at most, the budget of a phone is kept, news are told, and nothing is left behind.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { makeKit } from '../public/visit/kit.js';
import { PLACES } from '../public/visit/places.js';
import { leagueStart, momentOf } from '../public/grounds/calendar.js';
import { goalsOf } from '../public/grounds/football.js';
import { open, seedOf } from '../public/grounds/site.js';

const RealDate = Date;
let now = RealDate.UTC(2027, 3, 1, 3);
globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } };
globalThis.fetch = async url => new Response(readFileSync(new URL(url)));
globalThis.document = { createElement: () => ({}) };
const { grounds } = JSON.parse(readFileSync('public/data/grounds/grounds.json', 'utf8'));

async function stage(id, hour, { mode = 'clear', low = false } = {}) {
  const place = PLACES.find(p => p.id === 'ground-' + id);
  const scene = new THREE.Scene();
  const said = [];
  const entry = { id, x: place.x, y: 20, z: place.z, ry: .3, yOff: 1, nearLoaded: true, nearGroup: { visible: true } };
  const game = globalThis.__game = { st: { pos: { x: place.x + 20, y: 20, z: place.z }, mode: 'walk' }, clockH: () => hour, weather: { mode }, mobile: { lowSpecActive: low }, landmarks: { entries: [entry] }, toast: s => said.push(s) };
  const kit = makeKit({ THREE, scene, place });
  const it = await (await place.load()).create(kit);
  const run = (seconds, dt = .1) => { for (let i = 0; i < seconds / dt; i++) it.step(dt); };
  const settle = () => { for (let i = 0; i < 600 && !it.made; i++) it.step(.02); };
  return { scene, said, entry, game, kit, it, run, settle, set hour(h) { hour = h; } };
}
const drawn = it => {
  const { mesh } = it.made.rig;
  const bones = mesh.skeleton.boneMatrices;
  const at = mesh.geometry.attributes.skinIndex;
  const p = mesh.geometry.attributes.position;
  let n = 0;
  let wide = 0;
  for (let i = 0; i < p.count; i += 3) {
    const b = at.getX(i) * 16;
    if (!bones[b] && !bones[b + 1] && !bones[b + 2]) continue;
    n++;
    const w = [0, 1, 2].map(k => bones[b + k] * p.getX(i) + bones[b + 4 + k] * p.getY(i) + bones[b + 8 + k] * p.getZ(i) + bones[b + 12 + k]);
    assert.ok(w.every(Number.isFinite));
    wide = Math.max(wide, Math.hypot(w[0], w[2]));
  }
  return { n, all: p.count / 3, wide };
};

let most = 0;
const matchDay = (kind, id) => { for (let d = 0; d < 40; d++) { const ms = RealDate.UTC(2027, 3, 1 + d, 3); const start = leagueStart(kind, seedOf(id), momentOf(ms, 12)); if (start !== null) return { ms, start, number: momentOf(ms, 12).number }; } throw new Error('no match'); };

for (const [kind, id] of [['football', 'jeonju-worldcup-stadium'], ['baseball', 'suwon-baseball-stadium']]) {
  const day = matchDay(kind, id);
  now = day.ms;
  const S = await stage(id, day.start + .3);
  S.entry.nearLoaded = false;
  S.settle();
  S.run(1);
  assert.ok(S.it.made && !S.it.made.rig.mesh.visible, 'waits for the model');
  S.entry.nearLoaded = true;
  S.run(2);
  const { mesh } = S.it.made.rig;
  assert.ok(mesh.visible && S.scene.children.filter(o => o.isMesh).length === 2);
  const row = grounds.find(g => g.id === id);
  assert.ok(Math.abs(mesh.position.y - (21 + row.at[1])) < 1e-6, 'on the grass of the model');
  const { n, all, wide } = drawn(S.it);
  most = Math.max(most, all);
  assert.ok(n > 4000 && all < 20000 && wide < 175, `${id}: ${n} of ${all} triangles, ${wide.toFixed(0)} m`);
  const out = [];
  S.it.near(S.game.st.pos.x, S.game.st.pos.z, out);
  assert.equal(out.length, 1);
  out[0].run();
  assert.match(S.said.at(-1), kind === 'football' ? /\d+분, 홈 \d 대 원정 \d/ : /회 [초말] \d아웃/);
  S.entry.y = 22.5; // finer ground: the model is seated anew
  S.run(1);
  assert.ok(Math.abs(mesh.position.y - (23.5 + row.at[1])) < 1e-6);
  S.it.dispose();
  S.kit.clear();
  assert.equal(S.scene.children.length, 0);
}

// a goal is told once to whoever is there
{
  const id = 'jeonju-worldcup-stadium';
  let day = null;
  let goal = null;
  for (let d = 0; d < 200 && !goal; d++) {
    const ms = RealDate.UTC(2027, 2, 1 + d, 3);
    const start = leagueStart('football', seedOf(id), momentOf(ms, 12));
    if (start === null) continue;
    day = { ms, start };
    [goal] = goalsOf(seedOf(id) * 31 + momentOf(ms, 12).number);
  }
  now = day.ms;
  let t = goal.t - 20;
  const S = await stage(id, 0);
  const tick = () => { S.hour = day.start + t / 3600; S.it.step(.1); t += .1; };
  for (let i = 0; i < 2000 && !S.it.made; i++) { S.hour = day.start + t / 3600; S.it.step(.02); }
  for (let i = 0; i < 300; i++) tick();
  assert.equal(S.said.filter(s => s.includes('골!')).length, 1, S.said.join(' | '));
  S.it.dispose();
}

// December: league grounds are empty, a town track has runners in coats, nobody in the rain
now = RealDate.UTC(2026, 11, 28, 3);
{
  const S = await stage('jeonju-worldcup-stadium', 15);
  S.run(3);
  assert.equal(S.it.made, null);
  assert.equal(S.scene.children.length, 0);
  const out = [];
  S.it.near(S.game.st.pos.x, S.game.st.pos.z, out);
  out[0].run();
  assert.match(S.said.at(-1), /경기가 없는 기간/);
  const T = await stage('nonsan-stadium', 18.8);
  T.settle();
  T.run(2);
  assert.equal(T.it.plan.does, 'jogging');
  assert.ok(drawn(T.it).n > 300);
  T.game.weather.mode = 'rain';
  T.run(1);
  assert.equal(T.it.made, null, 'home when it rains');
}
// the remaining scenes build and move: mowing, training, riding, amateurs, and a weak phone
for (const [id, date, hour, does, low] of [
  ['suwon-worldcup-stadium', [2027, 4, 11], 9, 'mowing'], ['suwon-baseball-stadium', [2027, 9, 12], 9, 'mowing'], ['nonsan-stadium', [2027, 4, 11], 20, 'training'],
  ['bucheon-velodrome', [2027, 4, 12], 10, 'riding'], ['jeonju-velodrome', [2027, 4, 12], 10, 'riding'], ['cheongju-ballpark', [2027, 4, 16], 10, 'amateur'], ['taean-stadium', [2027, 4, 16], 14.5, 'amateur', true]]) {
  now = RealDate.UTC(...date, 3);
  const S = await stage(id, hour, { low });
  S.settle();
  S.run(3);
  assert.equal(S.it.plan.does, does, id);
  const { n, all, wide } = drawn(S.it);
  assert.ok(n > 80 && wide < 175, `${id}: ${n}`);
  most = Math.max(most, all);
  S.it.dispose();
  assert.equal(S.scene.children.length, 0);
}
console.log('[PASS] grounds-site: at most', most, 'triangles');
