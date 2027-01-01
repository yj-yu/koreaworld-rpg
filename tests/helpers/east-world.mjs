// The map of the regions as the sights of public/visit/east ask for it, without a page: land cover, building outlines, carriageways and rails from
// the real tiles, flat ground 3 m over the water, a purse, a clock that can be set. For tests/visit-east*.mjs.
import * as THREE from '../../src/three-ns.js';          // the part of three.js that the game hands to its modules
import { near, inPoly, segD } from '../../scripts/lib/korea-cells.mjs';
import { lcAt } from '../../scripts/lib/korea-landcover.mjs';
import { xz } from '../../public/visit/kit.js';

const WATER = 13, element = () => ({ style: {}, className: '', textContent: '', offsetWidth: 80, offsetHeight: 20, setAttribute() {}, append() {}, remove() {}, replaceChildren() {} });
globalThis.document ??= { body: { classList: { contains: () => false }, append() {} }, head: { append() {} }, getElementById: () => null, createElement: element };
globalThis.window ??= globalThis; globalThis.innerWidth ??= 1280; globalThis.innerHeight ??= 720;

export const inBuilding = (x, z, r = 0) => near(x, z, c => c.b.some(P => inPoly(x, z, P) || (r && P.some((_, i) => !(i & 1) && segD(x, z, P[i], P[i + 1], P[(i + 2) % P.length], P[(i + 3) % P.length]) < r))));
export const onRoad = (x, z, gap = 0) => near(x, z, c => c.r.some(([hw, P, cls]) => { if (cls > 5) return false; for (let i = 0; i + 3 < P.length; i += 2) if (segD(x, z, P[i], P[i + 1], P[i + 2], P[i + 3]) < hw + gap) return true; return false; }));
export const wet = (x, z) => lcAt(x, z) === WATER;

/** opens the module of one sight. when: a Date in Korean time given as UTC, hour: of the clock. entries: landmark models */
export async function visit(id, load, lat, lon, { entries = [], at = null } = {}) {
  const real = Date.now, W = { hour: 12, date: real(), said: [], won: 1e6, shown: new Set(), acts: [], solids: null };
  const [px, pz] = at || xz(lat, lon), pos = new THREE.Vector3(px, 3, pz), camera = new THREE.PerspectiveCamera(60, 1.6, .1, 5000);
  const ground = (x, z) => (wet(x, z) ? 0 : 3), collider = { extra: [], kindAt: (x, z) => (onRoad(x, z) ? 1 : 0), hits: (p, r) => inBuilding(p.x, p.z, r), warmAt: () => true };
  const G = globalThis.__game = { st: { pos, mode: 'walk', yaw: 0, camYaw: 0 }, camera, streamer: { collider, roadsOfChunk: () => [] }, heightAt: ground, coverAt: (x, z) => (wet(x, z) ? 3 : 0), landmarks: { entries },
    hands: { react(name) { W.acts.push(name); return true; }, look() {}, async do(name, p, o) { W.acts.push(name); o?.touch?.({ arg: {} }); return true; } }, weather: { mode: 'clear' } };
  const scene = { getObjectByName: () => null }, place = { id };
  const K = { THREE, scene, place, G: () => G, xz, L: (s, slots) => { let t = s; for (const k in slots || {}) t = t.replaceAll(`{${k}}`, slots[k]); return t; }, say: (s, slots) => W.said.push(K.L(s, slots)),
    show: o => (W.shown.add(o), o), drop: o => W.shown.delete(o), ground, hour: () => W.hour, kst: () => new Date(W.date), onFoot: () => true, pay: async won => W.won >= won && ((W.won -= won), true), reward: xp => { W.xp = (W.xp || 0) + xp; }, kept: {}, save() {}, person: async () => null, keepDoing() {}, clear() { W.shown.clear(); } };
  const P = await (await load()).create(K);          // a sight may read its data first
  Object.assign(W, { P, K, G, pos,
    set(y, m, d, h) { W.date = Date.UTC(y, m - 1, d, Math.floor(h), (h % 1) * 60); W.hour = h; return W; },
    /** runs s seconds; the clock goes on at `rate` hours a second */
    run(s, rate = 0, dt = .05) { Date.now = () => W.date - 324e5; try { for (let t = 0; t < s; t += dt) { W.hour = (W.hour + rate * dt) % 24; P.step(dt); } } finally { Date.now = real; } return W; },
    offers() { const out = []; Date.now = () => W.date - 324e5; try { P.near(pos.x, pos.z, out); } finally { Date.now = real; } return out; },
    go(x, z) { pos.set(x, ground(x, z), z); return W; },
    mesh: () => [...W.shown].find(o => o.isSkinnedMesh), triangles: () => [...W.shown].reduce((n, o) => n + (o.isPoints ? 0 : o.geometry.attributes.position.count / 3), 0),
  });
  return W;
}
