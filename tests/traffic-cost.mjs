// Gangnam traffic cost gate: how many cars run at Gangnam Station with every Seoul extra slot in service, and what one traffic
// update costs there. Browser checks run with the extra cars off (automated browsers keep the base fleet), so a change that adds
// cars or per-car work could land unseen; PR 708 added about 70 cars there, which cost about 2 ms a frame on the reference Mac.
// The update time is divided by a fixed reference loop timed in the same process, so a slow or busy runner moves both.
// Raise a limit here only together with a Mac measurement in the PR (frame JS with the change on and off).
// One update is 1/60 s: the extra cars run only while a frame takes under 17 ms (extraShare), and at that rate cars take their full steps in turn.
// The day is fixed: Seoul weekends and holidays run a fuller noon (dayLevel, RX.rushDensity weekend curve), so with the real date the count
// went from 157 to 170 on Christmas and every weekend and the nightly failed without any change. Wednesday first, then a Sunday with its own limit.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createTrafficManager } from '../src/traffic/index.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const LIMIT = { cars: 330, weekend: 358, update: .32 }; // later that day 319 cars (unseen and far cars take fewer steps again); 2026-12-27 cloud: 225 cars, update 0.35 (standing and unseen cars take fewer full steps); 2026-12-23 cloud: 157 cars, update 0.28 to 0.35 reference loops (0.09 to 0.25 on a busy machine); before PR 797 and 805 0.52 to 0.68

const rd = f => fs.readFileSync(f), js = f => JSON.parse(rd(f));
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const meta = js('public/data/traffic-meta.json'), ws = js('public/data/world-static.json'), base = js('public/chunks/manifest.json');
const extra = ['tunnel-roads', 'road-links', 'side-roads', 'turn-links'].map(n => js(`public/data/${n}.json`));
const roads = [extra[0], ...extra.slice(1).map(x => x.roads)].flat(), ow = '0'.repeat(extra[0].length) + extra.slice(1).map(x => x.ow).join('');
const manifest = { ...base, mapRoads: base.mapRoads.concat(roads), mapOW: base.mapOW + ow };
const files = { 'traffic-pack.fmb': 'public/models/traffic-pack.fmb', 'seoul-signal.glb': 'public/models/seoul-signal.glb', 'seoul-signals.bin': 'public/data/seoul-signals.bin' };
globalThis.fetch = async url => {
  const s = String(url);
  if (s.startsWith('file:') && s.includes('/data/hd/')) { const f = new URL(s.split('?')[0]); if (!fs.existsSync(f)) return { ok: false, status: 404 }; const b = rd(f); return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => ab(b) }; }
  for (const k in files) if (s.includes(k)) { const b = rd(files[k]); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.includes('traffic-meta.json')) return { ok: true, json: async () => meta };
  return { ok: false, status: 404 };
};
globalThis.postMessage = () => {};
setTrafficMeta(meta);
await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'noon' }, weekday: 3, month: 12 }; // a Wednesday in December, whatever the date of the run
globalThis.__koopTrafficX = 1; // every extra slot in service, as on a desktop with room

const coll = { hasRoad: () => true, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
const st = { pos: new THREE.Vector3(4377, 0, 7606), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const traffic = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, busLines: ws.busLines });
await traffic.readySignals;
const ref = () => { const t = performance.now(); let s = 0; for (let i = 0; i < 2e6; i++) s += Math.sqrt(i); globalThis.__s = s; return performance.now() - t; };
for (let i = 0; i < 1200; i++) traffic.update(1 / 60, st.pos, null, []); // 20 s to fill the ring
// One whole light cycle (42 s): in 5 s the share of cars on green decides. New lights (PR 2536) raised that 5 s value from 0.17 to 0.24
// while the cost over whole cycles stayed the same (0.63 and 0.65 ms).
const N = 420;
const mid = L => L.sort((a, b) => a - b)[L.length >> 1]; // medians: another process on the machine stretches a few updates a lot
// A busy machine only ever adds time: the same code gave 0.23 to 0.38 on 2026-12-28. Over the limit it is measured again, at most three light
// cycles in all, and the lowest counts. Work that is really dearer stays over it every time.
function cycle() {
  let best;
  for (let k = 0; k < 3 && !(best?.upd <= LIMIT.update); k++) {
    let cars = 0, peak = 0; const refs = [], ms = [];
    for (let i = 0; i < N * 6; i++) {
      if (i % N === 0) refs.push(ref());
      const t = performance.now(); traffic.update(1 / 60, st.pos, null, []); ms.push(performance.now() - t);
      const n = traffic.agents.reduce((k, a) => k + (a.active ? 1 : 0), 0); cars += n; peak = Math.max(peak, n);
    }
    const per = mid(ms), refMs = mid(refs), upd = per / refMs; peak = Math.max(peak, best?.peak || 0);
    best = best && best.upd < upd ? { ...best, peak } : { per, refMs, upd, peak, avg: cars / (N * 6) };
  }
  return best;
}
const { per, refMs, upd, avg, peak } = cycle();
// Sunday noon (2026-12-24 cloud: 170 cars, update cost the same as on Wednesday within noise): the weekend curve fills the ring again
globalThis.__game.weekday = 0;
for (let i = 0; i < 1200; i++) traffic.update(1 / 60, st.pos, null, []);
const { peak: we, upd: updW } = cycle();
console.log(`[traffic-cost] Gangnam Station, all extra slots: ${avg.toFixed(1)} cars (peak ${peak}), update ${per.toFixed(2)} ms, reference ${refMs.toFixed(2)} ms, ${upd.toFixed(2)} reference loops (limits ${LIMIT.cars} cars, ${LIMIT.update}); Sunday peak ${we}, ${updW.toFixed(2)} reference loops (limit ${LIMIT.weekend} cars)`);
assert.ok(peak <= LIMIT.cars, `Gangnam runs ${peak} cars, limit ${LIMIT.cars}: measure frame JS on a real machine before raising it`);
assert.ok(we <= LIMIT.weekend, `Gangnam runs ${we} cars on a Sunday, limit ${LIMIT.weekend}: measure frame JS on a real machine before raising it`);
assert.ok(updW <= LIMIT.update, `one Sunday traffic update at Gangnam costs ${updW.toFixed(2)} reference loops, limit ${LIMIT.update}`);
assert.ok(upd <= LIMIT.update, `one traffic update at Gangnam costs ${upd.toFixed(2)} reference loops, limit ${LIMIT.update}: measure frame JS on a real machine`);
process.exit(0);
