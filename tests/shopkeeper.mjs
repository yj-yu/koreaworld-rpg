// Somebody comes out of the shop to put a fallen board up again (public/interact/shopkeeper.js), and a car thrown off the road takes it along (knock.js).
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from 'three';
import { createKnock } from '../public/interact/knock.js';
import { createShopkeeper, LINES, REST } from '../public/interact/shopkeeper.js';

const en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url))), DT = 1 / 30;
for (const l of Object.values(LINES).flat()) assert.ok(en[l], 'English for ' + l);

// a wall along x at z = -2 with a shop, a board (or another part) at the origin, the player at z = 4
function world({ part = 0, open = true, rand = () => .3, blocked = false } = {}) {
  const o3 = new THREE.Object3D(), mesh = { count: 1, instanceMatrix: { array: new Float32Array(16) } }; o3.position.set(0, -.005, 0); o3.updateMatrix(); o3.matrix.toArray(mesh.instanceMatrix.array);
  const clutter = { kinds: [], version: 1, moved: new Map(), mesh: p => p === part ? mesh : null }, st = { mode: 'walk', pos: { x: 0, y: 0, z: 4 } }, agents = [], scene = new THREE.Scene(); scene.userData.clutter = clutter;
  const coll = { push(p, r) { if (blocked && p.z > -1.7 && p.z < -1) { p.z = -1.7; return; } if (p.z > -2 && p.z - r < -2) p.z = -2 + r; } }, g = { velVec: { x: 0, z: 0 }, scene, surfaceAt: () => 0, traffic: { agents, parked: [] } }, bodies = [];
  const load = n => { n.foot = 0; n.height = 1.7; n.d = { obj: new THREE.Group(), step() {}, dispose() { n.gone = true; }, acts: null }; bodies.push(n); return Promise.resolve(); };
  const knock = createKnock({ st, g, coll, hands: { busy: false }, G: () => g }), keeper = createShopkeeper({ THREE, st, knock, coll, G: () => g, load, rand, shopAt: () => (open ? { name: '가게', x: 1.5, z: -2, nx: 0, nz: 1 } : null) }); knock.down = keeper.fell;
  const seen = new Set(), W = { knock, keeper, st, g, agents, bodies, scene, seen, spoken: new Set(), max: 0, run(s, each) { for (let i = Math.round(s / DT); i-- > 0;) { each?.(); knock.step(DT); keeper.step(DT); const p = keeper.person; if (p) { seen.add(p.act); if (p.say) W.spoken.add(p.say); W.max = Math.max(W.max, scene.children.length); } } }, thing: () => knock.all[0] };
  W.car = (x, z, vx, vz, more) => { const a = { motion: new Float64Array(14), len: 4.6, wid: 1.85, skid: { vx, vz, height: 0 }, ...more }; a.motion[4] = x; a.motion[6] = z; a.motion[8] = 1; agents.push(a); return a; };
  W.slide = a => () => { const k = a.skid; if (!k) return; a.motion[4] += k.vx * DT; a.motion[6] += k.vz * DT; k.vx *= .93; k.vz *= .93; if (Math.hypot(k.vx, k.vz) < .2) a.skid = null; };
  return W;
}
const up = o => Math.abs(o.t) < 1e-6, home = o => Math.hypot(o.x - o.x0, o.z - o.z0);

{ // a car on its lane passes close by and touches nothing; thrown off the road it takes the board along
  const w = world(), a = w.car(0, 3, 0, 0); a.skid = null; w.run(1, () => { a.motion[6] = 0; }); assert.ok(up(w.thing()), 'cars that drive do not count');
  const v = world(), b = v.car(4, 0, -9, 0); v.run(2.5, v.slide(b)); const o = v.thing(); assert.equal(o.by, 2); assert.ok(home(o) > 1, `thrown ${home(o).toFixed(1)} m`);
}
{ // the whole visit: out, a word, up, back to its place, in again, and nothing is left behind
  const w = world(), a = w.car(-4, 0, 9, 0); w.run(2.5, w.slide(a)); const o = w.thing(); w.agents.length = 0; w.run(60);
  assert.ok(up(o), 'stands again'); assert.ok(home(o) < .02, `back in its place, ${home(o).toFixed(2)} m off`); for (const act of ['surprise', 'pick_up', 'use_at']) assert.ok(w.seen.has(act), act);
  assert.ok([...w.spoken].every(l => LINES.car.includes(l)) && w.spoken.size === 1); assert.equal(w.keeper.now, null); assert.ok(w.bodies.length === 1 && w.bodies[0].gone); assert.equal(w.scene.children.length, 0); assert.equal(w.max, 1);
}
{ // nobody comes from a closed shop, for a shared scooter, when it was not heard, or without a way to it
  for (const [q, why] of [[{ open: false }, 'closed'], [{ part: 3 }, 'scooter'], [{ rand: () => .95 }, 'not heard'], [{ blocked: true }, 'no way']]) { const w = world(q), a = w.car(-4, 0, 9, 0); let out = false; w.run(2.5, w.slide(a)); w.agents.length = 0; w.run(25, () => { out ||= !!w.keeper.person; }); assert.ok(!out, why); assert.equal(w.scene.children.length, 0, why); }
}
{ // the player puts it up first: thanked with a bow. Then nobody comes for a while
  const w = world(), a = w.car(-4, 0, 9, 0); w.run(2.5, w.slide(a)); w.agents.length = 0; const o = w.thing(); w.knock.raise(o); w.run(20); assert.ok([...w.spoken].every(l => LINES.thanks.includes(l)) && w.spoken.size === 1 && w.seen.has('bow'));
  assert.ok(REST > 20); const b = w.car(-4, 0, 9, 0); w.run(2.5, w.slide(b)); assert.equal(w.keeper.now, null);
}
{ // far away: given up
  const w = world(), a = w.car(-4, 0, 9, 0); w.run(2.5, w.slide(a)); assert.ok(w.keeper.now); w.st.pos.x = 200; w.run(.2); assert.equal(w.keeper.now, null);
}
{ // a bare abs() without Math only fails once that line runs, in the middle of the game
  const dir = new URL('../public/interact/', import.meta.url); for (const f of readdirSync(dir)) { if (!f.endsWith('.js')) continue; const s = readFileSync(new URL(f, dir), 'utf8').replace(/^\s*\/\/.*$/gm, '');  if (/\bvec2\b/.test(s)) continue;          // shader text has its own abs()

    const own = [...s.matchAll(/\{([^{}]*)\}\s*=\s*Math\b|import\s*\{([^}]*)\}/g)].map(m => m[1] || m[2]).join();
    for (const n of Object.getOwnPropertyNames(Math)) if (typeof Math[n] === 'function' && new RegExp(`(?<![\\w$.]|get )${n}\\(`).test(s)) assert.ok(new RegExp(`\\b${n}\\b`).test(own) || new RegExp(`(?:function|const|let|,)\\s+${n}\\s*[=(]`).test(s), `${f}: ${n}() is not declared`); }
}
console.log('shopkeeper ok');
