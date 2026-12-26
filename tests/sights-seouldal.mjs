// Seouldal of Yeouido Park: sites and budget, opening hours, winch, gondola walls, ticket rules
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { sculpt } from '../public/nature/kit.js';
import { createSolids } from '../public/traffic-ext/moving-solids.js';
import * as N from '../public/nature/seouldal.js';
import * as S from '../public/sights/seouldal.js';

{ // the same sites at every call, each within the budget; the ball is left out while the ride is up
  const env = { H: () => 8, cover: () => 1, free: () => true, road: () => null, bare: true, winter: true, low: false }, at = () => N.sites(null, -4900, 4481, 1e4), keys = at().map(s => s.k);
  assert.deepEqual(keys, at().map(s => s.k)); assert.equal(new Set(keys).size, keys.length); let line = [];
  for (const s of at()) {
    const out = { far: sculpt(), near: sculpt(), text() {}, solids: [], solid(...a) { assert.ok(a.every(Number.isFinite), s.k); out.solids.push(a); }, path() {} }; let n = 0; for (const _ of N.build(s, env, out)) n++; const f = out.far.tris, t = f + out.near.tris;
    assert.ok(t < 3700 && f < 2900, `${s.k}: ${f} + ${t - f} triangles`); line.push(`${s.k} ${f}+${t - f}`); for (const k of ['far', 'near']) { const d = out[k].done(); assert.ok(d.p.every(Number.isFinite), s.k); }
    if (s.k === 'dock') { const [x, z, yaw] = N.AT; for (let v = 6; v < 24; v += .5) { const a = [x + Math.sin(yaw) * v, z + Math.cos(yaw) * v]; assert.ok(!out.solids.some(q => Math.max(Math.abs(q[0] - a[0]), Math.abs(q[1] - a[1])) < q[2] + .3), `way to the gondola blocked ${v} m out`); } }
  }
  globalThis.__game = { scene: { userData: { seouldalUp: true } } }; assert.ok(!at().some(s => s.k === 'ball')); delete globalThis.__game; console.log('[PASS] sites:', line.join(', '));
}
{ // hours: 12 to 22, weekends of the high seasons from 10, late nights in late summer
  const c = (hour, month, dow, weather) => S.closed({ hour, month, dow, weather }), fine = { mode: 'clear', liveOn: true, liveData: { windSpeedMs: 4 } };
  assert.equal(c(11.9, 12, 4, fine), 'early'); assert.equal(c(12, 12, 4, fine), ''); assert.equal(c(12, 12, 1, fine), '', 'open on Mondays'); assert.equal(c(21.4, 12, 4, fine), ''); assert.equal(c(21.5, 12, 4, fine), 'late');
  assert.equal(c(10.5, 5, 6, fine), ''); assert.equal(c(10.5, 5, 3, fine), 'early'); assert.equal(c(10.5, 12, 6, fine), 'early'); assert.equal(c(22.2, 9, 5, fine), ''); assert.equal(c(22.2, 9, 4, fine), 'late');
  assert.equal(c(15, 6, 2, { ...fine, mode: 'rain' }), 'rain'); assert.equal(c(15, 6, 2, { ...fine, liveData: { windSpeedMs: 11 } }), 'wind'); assert.equal(c(15, 6, 2, { mode: 'wind' }), 'wind'); assert.equal(c(15, 6, 2, { ...fine, foggy: true }), 'fog');
  assert.deepEqual([NaN, 2, 8, 15, 30, 70].map(S.fare), [25000, 0, 15000, 20000, 25000, 20000]);
}
{ // the winch: up to 130 m and back at walking pace, no jolt, called down early at any height
  for (const early of [Infinity, 3, 40]) {
    const s = { phase: 'rise', h: 0, v: 0, t: 0 }; let t = 0, top = 0, last = 0; while (s.phase !== 'done' && t < 900) { if (t > early && s.phase === 'rise') s.phase = 'down'; S.winch(s, 1 / 30); t += 1 / 30; top = Math.max(top, s.h); assert.ok(Math.abs(s.v) <= S.RIDE.v + .01); if (s.phase !== 'top' && s.phase !== 'done') assert.ok(Math.abs(s.v - last) < .12, `jolt ${s.v - last} at ${s.h}`); last = s.v; }
    assert.equal(s.phase, 'done'); assert.equal(s.h, 0); if (early === Infinity) { assert.ok(top === 130 && t > 240 && t < 340, `${top} m in ${t} s`); } else assert.ok(top < 60);
  }
  let most = 0; for (let t = 0; t < 300; t += .3) { const l = S.sway(t, 130, 9, 285); most = Math.max(most, Math.hypot(...l)); assert.ok(Math.hypot(...S.sway(t, 0, 9, 285)) === 0); } assert.ok(most > .01 && most < .06, `lean ${most}`);
}
{ // the gondola: a floor all round, walls that hold, one gate; whoever stands on it goes up with it
  const reg = createSolids(), P = S.gondolaParts(), b = reg.add(P), st = { mode: 'walk', pos: { x: 0, y: 8.42, z: 2.5 }, yaw: 0, camYaw: 0 }; globalThis.__game = { st }; reg.move(b, 0, 8, 0, 0, 1);
  for (let i = 0; i < 64; i++) { const a = i / 64 * 6.2832; assert.ok(Math.abs(reg.top(Math.sin(a) * 2.5, Math.cos(a) * 2.5, 9) - 8.42) < 1e-6, `floor at ${a}`); for (const r of [2.86, 2.1]) { const p = { x: Math.sin(a) * r, z: Math.cos(a) * r }, o = {}; reg.push(p, .3, 8.8, 8.8, o); const q = Math.hypot(p.x, p.z); assert.ok(q > 2.2 && q < 2.75, `pushed to ${q} from ${r}`); } }
  b.parts = P.slice(0, -1); { const p = { x: 0, z: 2.86 }; assert.equal(reg.push(p, .3, 8.8, 8.8, {}), null, 'gate open'); } b.parts = P;
  for (let y = 8; y < 138; y += .05) reg.move(b, 0, y, 0, 0, 1, .01, .01); assert.ok(Math.abs(st.pos.y - reg.topOf(b, st.pos.x, st.pos.z, 1e9)) < .1, `${st.pos.y}`); assert.equal(reg.under(st.pos), b); delete globalThis.__game;
}
{ // ticket: refused without money, kept until it is used, given back in bad weather
  let purse = 1000, said = []; const store = {}, W = { mode: 'clear' }, ctx = { G: () => ({ weather: W, npc: null, hands: null }), xz: () => [0, 0], P: { x: 0, y: 8, z: 0 }, st: { mode: 'walk' }, scene: new THREE.Scene(), hour: 15, month: 12, foot: true, tr: s => s, say: s => said.push(s), cue() {}, save: k => store[k] ||= {}, keep() {}, xp() {}, sculpt, THREE, async pay(n) { if (purse < n) return false; purse -= n; return true; } };
  const m = S.create(ctx), [x, z, yaw] = N.AT, u = N.BOOTH[0], v = N.BOOTH[1] + 1.95, B = [x + Math.cos(yaw) * u + Math.sin(yaw) * v, z - Math.sin(yaw) * u + Math.cos(yaw) * v], one = () => { const o = []; m.near(...B, o); assert.equal(o.length, 1); return o[0]; };
  [ctx.P.x, ctx.P.z] = B; await one().run(); assert.ok(!store.seouldal.ticket && purse === 1000, 'no money, no ticket'); purse = 60000; ctx.hour = 9; await one().run(); assert.equal(purse, 60000, 'closed'); assert.ok(said.at(-1).includes('시부터')); ctx.hour = 15; await one().run(); assert.equal(purse, 35000); assert.equal(store.seouldal.ticket, 25000); await one().run(); assert.equal(purse, 35000, 'one ticket at a time'); W.mode = 'rain'; await one().run(); assert.equal(purse, 60000, 'fare back'); assert.equal(store.seouldal.ticket, 0);
  { const o = []; m.near(B[0] + 9, B[1], o); assert.equal(o.length, 0); } m.leave();
}
{ // looking for places from above
  const A = [[0, -1000], [1000, 0]]; assert.equal(S.lookedAt(0, 0, 0, -1, A), 0); assert.equal(S.lookedAt(0, 0, 1, .05, A), 1); assert.equal(S.lookedAt(0, 0, 0, 1, A), -1); assert.equal(S.lookedAt(0, 0, 1, -1, A), -1);
}
console.log('[PASS] sights-seouldal: hours, winch, gondola, ticket, views');
{ // A departure between two slices of the envelope cancels the remaining work. The same module may return.
  const timers = new Map(), schedule = globalThis.setTimeout, clear = globalThis.clearTimeout;
  let seq = 0, compiled = 0, disposals = 0;
  globalThis.setTimeout = fn => (timers.set(++seq, fn), seq); globalThis.clearTimeout = id => timers.delete(id);
  const next = async () => { const [id, cb] = timers.entries().next().value; timers.delete(id); cb(); await Promise.resolve(); };
  const finish = async () => { while (timers.size) await next(); await Promise.resolve(); };
  try {
    const [x, z] = N.AT, p = new THREE.Vector3(x, 8 + N.CAR.floor, z + 2.5), st = { pos: p, mode: 'walk', camDist: 5 };
    const scene = new THREE.Scene(), g = globalThis.__game = {
      scene, st, weather: { mode: 'clear' }, heightAt: () => 8, renderer: { compileAsync: async () => { compiled++; } },
      streamer: { collider: {}, hasTerrainAt: () => true }, npc: { guests: [] },
    };
    const saved = { ticket: 20000 }, m = S.create({ THREE, sculpt, G: () => g, scene, st, P: p, foot: true, xz: () => [0, 0],
      month: 12, hour: 15, save: () => saved, keep() {}, cue() {}, say() {} });
    m.tick(.05, p); assert.equal(timers.size, 1); await next();
    const old = g.streamer.collider.solids, host = g.npc; assert.equal(old.list.length, 1); assert(host.guests.length > 0);
    g.streamer.collider = {}; g.npc = { guests: [] }; m.leave();
    assert.equal(timers.size, 0); assert.equal(old.list.length, 0); assert.equal(host.guests.length, 0);
    m.tick(.05, p); await finish(); assert.equal(compiled, 1); assert.equal(scene.children.length, 1);
    assert.equal(g.streamer.collider.solids.list.length, 1); assert.equal(saved.ticket, 20000);
    const mesh = m.mesh; for (const a of [mesh.geometry, mesh.material]) a.addEventListener('dispose', () => disposals++);
    for (let i = 0; i < 20; i++) m.tick(.05, p);
    assert.equal(m.state.phase, 'wait'); assert.equal(saved.ticket, 0);
    m.leave(); assert.equal(saved.ticket, 20000, 'stepping off before departure keeps the original ticket');
    assert.equal(m.mesh, null); assert.equal(scene.children.length, 0); assert.equal(disposals, 2);
    assert.equal(scene.userData.seouldalUp, false); assert.equal(g.npc.guests.length, 0); assert.equal(g.streamer.collider.solids.list.length, 0);
    m.tick(.05, p); await next(); m.dispose(); await finish(); m.tick(.05, p); await m.build();
    assert.equal(compiled, 1); assert.equal(scene.children.length, 0); assert.equal(timers.size, 0);
  } finally { globalThis.setTimeout = schedule; globalThis.clearTimeout = clear; delete globalThis.__game; }
}
console.log('[PASS] seouldal visit cancellation and return');
