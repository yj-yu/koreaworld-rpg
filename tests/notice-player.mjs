// How ordinary citizens take what the player on foot does (public/npc/notice-player.js): a small pavement played through in Node.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createNotice, LINES, showOf } from '../public/npc/notice-player.js';

const calm = [0, 0, .1, .1, 0], en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
for (const [k, L] of Object.entries(LINES)) { assert.ok(L.length >= 6 && new Set(L).size === L.length, `${k}: six or more different lines`); for (const l of L) assert.ok(en[l], `English for ${l}`); }

// a pavement 4 m wide along z (x from -2 to 2), or an open square
function world({ width = 1e3, floor } = {}) {
  const N = createNotice({ floor: floor || (x => abs(x) <= width / 2 ? 0 : null) }), { abs, sin, cos, hypot } = Math, people = [], said = [];
  const p = { x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0, walk: true, ground: true, cam: 0, up: 0, ride: 0, rideId: '' }; let t = 0;
  const add = (x, z, yaw, o = {}) => { const a = { x, z, y: 0, yaw, hs0: 1000 + people.length * 7919, spd: 1.3, gaitMode: o.wt ? 0 : 1, wt: 0, npc: { uuid: 'p' + people.length, age: 35 }, b5: calm, ...o }; people.push(a); return a; };
  const run = (s, each) => { for (let i = Math.round(s * 30); i-- > 0;) {
    const dt = 1 / 30; t += dt; each?.(t); p.x += p.vx * dt; p.z += p.vz * dt; N.frame(t, dt, p);
    for (const a of people) {
      if (N.on) N.step(a, hypot(a.x - p.x, a.z - p.z)); if (a.gm !== a.had) { a.had = a.gm; said.push([t, a.gl, a]); }
      if (a.wt > 0) a.wt = Math.max(0, a.wt - dt);
      const v = (a.stand || a.wt > 0) && !a.st ? 0 : a.spd * (a.ntVt > t ? a.ntV : 1); a.gaitMode = v ? 1 : 0; a.gaitSpeed = v;
      if (a.st) { const d = hypot(a.st.x - a.x, a.st.z - a.z); if (d > .15) { a.x += (a.st.x - a.x) / d * v * dt; a.z += (a.st.z - a.z) / d * v * dt; a.wt += dt; } if (!(a.wt > 0)) a.st = null; }
      else { a.x += sin(a.yaw) * v * dt + (a.ntX || 0) * dt; a.z += cos(a.yaw) * v * dt + (a.ntZ || 0) * dt; }
    } } };
  return { N, p, people, said, add, run, get t() { return t; } };
}
const PI = Math.PI, { abs, hypot } = Math;

{ // A player who walks normally through a crowd is ignored
  const w = world(); for (let i = 0; i < 40; i++) w.add((i % 5 - 2) * 1.7, 4 + i * 1.6, i & 1 ? PI : 0); w.p.vz = 1.4; w.run(25);
  assert.equal(w.said.length, 0, 'nobody says anything'); assert.ok(!w.people.some(a => a.ntF || a.ntL || a.ntG), 'nobody stops or stares');
}
{ // Running straight at people: they are out of the way in time, some look back, few speak
  const w = world(); for (let i = 0; i < 24; i++) w.add((i % 3 - 1) * .5, 12 + i * 6, PI); w.p.vz = 5; let near = 9;
  w.run(18, () => { for (const a of w.people) near = Math.min(near, hypot(a.x - w.p.x, a.z - w.p.z)); });
  assert.ok(near > .62, `closest ${near.toFixed(2)} m, further than a bump`); const back = w.people.filter(a => a.ntL).length;
  assert.ok(back >= 6 && back < 24, `${back} of 24 look back`); assert.ok(w.said.length <= 1, 'one line in 20 seconds at most');
}
{ // Standing in the stream: it parts, at walking pace, and joins again; on a narrow pavement nobody steps off it
  const w = world({ width: 3 }); for (let i = 0; i < 20; i++) w.add((i % 5 - 2) * .25, i & 1 ? 8 + i * 2 : -8 - i * 2, i & 1 ? PI : 0); let near = 9, fast = 0;
  w.run(45, () => { for (const a of w.people) { near = Math.min(near, hypot(a.x - w.p.x, a.z - w.p.z)); fast = Math.max(fast, hypot(a.ntX || 0, a.ntZ || 0)); assert.ok(abs(a.x) < 1.6, 'stays on the pavement'); } });
  assert.ok(near > .5, `closest ${near.toFixed(2)} m`); assert.ok(fast < .85, `sidestep ${fast.toFixed(2)} m/s`); assert.ok(w.people.every(a => !a.ntX && !a.ntZ), 'the sidestep ends');
}
{ // Stared at: a look back after 3 s, then the answer of that character, once
  const go = (b5, o = {}) => { const w = world(), a = w.add(0, 3, 0, { b5, stand: 1, wt: 1e-9, ...o }); w.p.cam = .5; w.run(.2); w.p.cam = 0; w.run(2.5); assert.ok(!a.ntL); w.run(1.2); assert.ok(a.ntL, 'looks back'); w.run(3); return [w, a]; };
  let [w, a] = go(calm); assert.ok(LINES.stare.includes(w.said[0]?.[1])); w.run(8); assert.equal(w.said.length, 1); w.run(40); assert.equal(w.said.length, 1, 'and only once');
  [w, a] = go([0, 0, 0, -.9, 0]); assert.ok(LINES.cold.includes(w.said[0][1]) && a.ang > 0);
  [w, a] = go([0, 0, .8, .5, 0]); assert.ok(LINES.warm.includes(w.said[0][1]) && a.lauAt > 0);
  [w, a] = go([0, 0, -.9, 0, .9]); assert.equal(w.said.length, 0, 'the shy one says nothing'); assert.ok(a.restYaw != null || a.ntV > 1, 'and turns away');
  [w, a] = go(calm, { npc: { uuid: 'k', age: 7 } }); assert.equal(w.said.length, 0, 'a child only laughs');
}
{ // Followed: over the shoulder, faster, stands to let the player pass; asks if the player stops too
  const w = world(), a = w.add(0, 2.4, 0), stage = new Set(); const chase = () => { const d = a.z - w.p.z; w.p.vz = a.wt > 0 ? (d > 2 ? 1.2 : 0) : Math.max(.5, Math.min(1.9, 1.3 + d - 2.4)); stage.add(w.N.tailStage); };
  w.run(8, chase); assert.ok(!a.ntL, 'nothing in the first eight seconds'); w.run(34, chase);
  assert.ok([1, 2, 3, 4].every(s => stage.has(s)), 'all steps: ' + [...stage]); assert.ok(LINES.follow.includes(w.said[0]?.[1]) && w.said.length === 1);
  const u = world(), b = u.add(0, 2.4, 0); u.run(40, () => { u.p.vz = u.t > 26 ? 1.7 : Math.max(.5, 1.3 + b.z - u.p.z - 2.4); }); assert.equal(u.said.length, 0, 'the player who walks past hears nothing');
}
{ // Something falls over with a clatter: most look round for a moment, nobody stops
  const w = world(); for (let i = 0; i < 20; i++) w.add(5 * Math.sin(i), 5 * Math.cos(i), i); w.run(1); w.run(.2, () => { w.p.clatter = true; }); w.p.clatter = false; const seen = new Set(); w.run(1.2, () => { for (const a of w.people) if (a.ntL) seen.add(a); }); const n = seen.size;   // not all on the same frame
  assert.ok(n > 8 && n < 20, `${n} of 20 look round`); assert.ok(!w.people.some(a => a.ntF), 'nobody stops');
}
{ // Jumping about: a few stop, laugh or film, a child copies it, an old person shakes the head; the rest walk on
  const w = world(); for (let i = 0; i < 30; i++) w.add(5 * Math.sin(i), 5 * Math.cos(i), i, { stand: 1, npc: { uuid: 'c' + i, age: i % 6 === 0 ? 8 : i % 6 === 1 ? 74 : 30 } });
  w.run(8, t => { const f = t % .8; w.p.ground = f > .6; w.p.vy = f < .1 ? 6 : 0; });
  const cues = new Set(w.people.map(a => a.ntG)), stopped = w.people.filter(a => a.ntF).length; assert.ok(cues.has('bounce') && cues.has('shake_head'), [...cues].join());
  assert.ok(stopped >= 1 && stopped <= 4, `${stopped} stop`); assert.ok(w.said.length <= 1); assert.ok(w.people.filter(a => a.ntL).length < 26);
  const kid = w.people.find(a => a.ntJ); assert.ok(kid && kid.npc.age === 8); w.p.ground = true; w.run(6); assert.equal(w.N.lift(kid), 0, 'back on the ground');
}
{ // Knocked down: at most two come over, one asks, nobody crosses where there is no pavement
  const w = world(); for (let i = 0; i < 10; i++) w.add(7 * Math.sin(i), 7 * Math.cos(i), i, { stand: 0 }); w.p.down = true; w.run(3); w.p.down = false; w.run(5);
  const came = w.people.filter(a => hypot(a.x - w.p.x, a.z - w.p.z) < 2); assert.ok(came.length >= 1 && came.length <= 2, `${came.length} came`); assert.ok(LINES.help.includes(w.said[0]?.[1]) && w.said.length === 1);
  w.run(15); assert.ok(w.people.every(a => !a.st), 'and they go on their way');
  const gap = world({ floor: (x, z) => z > 1.5 && z < 4 ? null : 0 }); for (let i = 0; i < 6; i++) gap.add(i - 3, 7, PI, { stand: 0 }); gap.p.down = true; gap.run(3); assert.ok(!gap.people.some(a => a.st), 'nobody runs across the road');
}
{ // Heads turn for a police car, a bus or an open sports car, not for a plain car; and for somebody who lands out of the sky
  assert.ok(showOf('police_ev', 'car') > .5 && showOf('x', 'bus') > .3 && showOf('roadster_open') > .5 && showOf('sedan_c', 'car') === 0);
  const go = ride => { const w = world(); for (let i = 0; i < 30; i++) w.add(6 * Math.sin(i), 6 * Math.cos(i), 0, { stand: 1 }); Object.assign(w.p, { walk: false, ride, rideId: 'v' + ride }); w.run(3); return w.people.filter(a => a.ntL).length; };
  assert.equal(go(0), 0); const n = go(.8); assert.ok(n > 4 && n < 20, `${n} of 30 look`);
  const w = world(); for (let i = 0; i < 20; i++) w.add(8 * Math.sin(i), 8 * Math.cos(i), 0, { stand: 1 }); w.p.walk = false; w.p.fly = true; w.run(1); assert.ok(!w.people.some(a => a.ntL)); w.p.fly = false; w.p.walk = true; w.run(3); assert.ok(w.people.filter(a => a.ntL).length > 8);
}
{
  const w = world();
  w.p.rain = w.p.covered = true;
  w.run(11);
  assert.notEqual(w.N.S.kind,'wet');
  w.p.covered = false;
  w.run(7);
  assert.notEqual(w.N.S.kind,'wet');
  w.run(1.2);
  assert.equal(w.N.S.kind,'wet');
  const id = w.N.S.id;
  w.p.covered = true;
  const a = w.add(2,0,0,{stand:1,soloCanopy:{}});
  w.run(1);
  assert.notEqual(a.ntI,id,'new witnesses see the umbrella');
}
{ // Out of the water, up on a bench, in the rain without an umbrella: each its own words; and now and then somebody films
  const lines = set => set && Object.keys(LINES).find(k => LINES[k].includes(set)), kinds = new Set(), cues = new Set();
  for (let k = 0; k < 8; k++) for (const what of ['swim', 'perch', 'rain']) {
    const w = world(); for (let i = 0; i < 24; i++) w.add(3.5 * Math.sin(i), 3.5 * Math.cos(i), i, { stand: 1, hs0: 77 + k * 131 + i * 7919, soloCanopy: what === 'rain' ? {} : undefined });
    w.run(3); if (what === 'swim') { w.p.swim = true; w.run(5); w.p.swim = false; } else if (what === 'perch') { w.p.up = k % 2 ? .45 : 1.55; w.p.ground = true; } else { w.p.rain = true; w.run(9); }
    w.run(6); for (const s of w.said) kinds.add(lines(s[1])); for (const a of w.people) cues.add(a.ntG);
  }
  for (const k of ['soaked', 'perch', 'rain']) assert.ok(kinds.has(k), k + ': ' + [...kinds]); assert.ok(cues.has('photo'), 'somebody films');
}
{ // It costs next to nothing
  const w = world(); for (let i = 0; i < 40; i++) w.add((i % 7 - 3) * 2, i % 9 - 4, i); w.run(3); const t0 = performance.now(); w.run(200 / 3); const ms = (performance.now() - t0) / 2000; console.log(`${ms.toFixed(4)} ms a frame for 40 people, the test's own walking included`);
}
console.log('[PASS] citizens notice the player');
