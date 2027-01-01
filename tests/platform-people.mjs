// 실제 순천역 승강장: 시각표 열차에 맞춰 사람이 모이고, 선 열차에 타고, 내린다. 늘 승강장이나 열차 문 안에 있고 수는 한도 안이다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { CAP, CAP_PHONE } from '../public/props-ext/platform-people/index.js';
import { span, toPlat } from '../public/props-ext/platform-people/layout.js';
import { BESIDE } from '../public/props-ext/timetable/platform-track.js';
const PUB = path.join(process.cwd(), 'public') + '/', ctx = new Proxy({}, { get: () => () => {}, set: () => true });
globalThis.window = globalThis; globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, createElement: () => ({ getContext: () => ctx }) };
globalThis.fetch = async url => { const f = path.join(PUB, String(url).replace(document.baseURI, '').replace(/^\.?\//, '')); if (String(url).startsWith('http') || !fs.existsSync(f)) return { ok: false, status: 404 }; const b = fs.readFileSync(f); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
let raf = true; globalThis.requestAnimationFrame = cb => (raf ? setTimeout(() => cb(performance.now()), 0) : 0); globalThis.cancelAnimationFrame = id => clearTimeout(id);
const { createRailways } = await import('../public/props-ext/railways.js'), S = JSON.parse(fs.readFileSync(PUB + 'data/regional-trains.json')).stations, sleep = ms => new Promise(r => setTimeout(r, ms));
async function station(name, hour, secs, low) {
  const [, x, z] = S.find(s => s[0] === name), N = { guests: [], guestOnly: false }; let h = hour, same = 0, last = '';
  globalThis.__game = { env: { tod: 'noon' }, weekday: 3, clockH: () => h % 24, npc: N, mobile: { lowSpecActive: low } }; raf = true;
  const rw = createRailways({ THREE }, new THREE.Scene(), () => 40); for (let k = 0; k < 1000 && same < 30; k++) { rw.update(x, z); await sleep(8); const s = (rw.trains?.runs || []).map(r => r.L.toFixed(1)).join(); same = s && s === last ? same + 1 : 0; last = s; }
  const T = rw.trains, PP = T.platform, out = { top: 0, wait: 0 }; raf = false; await sleep(20); T.reset();
  for (let i = 0; i < secs * 10; i++) {
    h += .1 / 3600; T.tick(.1); if (i % 50 === 0) await sleep(0); out.top = Math.max(out.top, PP.people.length); out.wait = Math.max(out.wait, PP.stats.waiting); assert.ok(N.guests.length <= PP.people.length);
    for (const w of PP.people) { const [t, o] = toPlat(w.p, w.x, w.z), c = span(w.p, t); assert.ok(c, `${w.state} beyond the platform end at ${t.toFixed(1)}`); const over = Math.max(o - c[1], c[0] - o); assert.ok(over < BESIDE && (over < 0 || w.state === 'board' || w.state === 'alight'), `${w.state} ${over.toFixed(2)} m over the edge`); assert.ok(Math.abs(w.y - w.p[5]) < 1e-9); }
  }
  Object.assign(out, PP.stats, { berths: PP.berths.length }); globalThis.__game.clockH = undefined; T.tick(.1); assert.equal(N.guests.length, 0, 'nobody without a clock'); rw.dispose(); return out;
}
const A = await station('순천', 8, 2100, false), B = await station('순천', 8, 600, true), C = await station('구례구', 8, 2400, false), D = await station('순천', 2.2, 300, false);
console.log(`[info] Suncheon ${JSON.stringify(A)}; phone ${JSON.stringify(B)}; Guryegu ${JSON.stringify(C)}; Suncheon at night ${JSON.stringify(D)}`);
assert.ok(A.boarded >= 4 && A.alighted >= 4, 'people get on and off'); assert.ok(A.top <= CAP && B.top <= CAP_PHONE, 'within the limits'); assert.ok(A.wait > 0); assert.ok(C.alighted + C.boarded > 0, 'a small station has a few'); assert.ok(C.boarded < A.boarded, 'and fewer than a big one'); assert.equal(D.top, 0, 'empty when no train comes');
console.log('[PASS] platform people: passengers gather for the real trains, board and leave, and stay on the platform'); process.exit(0);
