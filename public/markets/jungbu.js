// Jungbu dried fish market and Bangsan packaging market (visit place `market-jungbu`), Euljiro 4-ga. Two streets of shops that share Euljiro.
//   jungbu-lane.js the covered lanes, jungbu-gates.js the gates, jungbu-bangsan.js the packaging street, jungbu-goods.js the pieces, jungbu-art.js picture sheet and mesh,
//   jungbu-rules.js hours and prices, jungbu-play.js buying. Facts, sources and estimates stand at the top of each.
// One mesh for all of it: every stretch of about 13 m is built once in two forms (near and far) and kept packed; the mesh holds those round the player, so the
// memory on the graphics card stays the same however long the streets are.
import { nightOf, block, solids } from '../visit/market-table.js';
import { builder, paint, sheet } from './jungbu-art.js';
import * as lane from './jungbu-lane.js';
import * as bang from './jungbu-bangsan.js';
import { GATES, gate, mouth } from './jungbu-gates.js';
import { cartons, dice } from './jungbu-goods.js';
import { isOpen } from './jungbu-rules.js';
import { merchants } from './merchants.js';
import { play } from './jungbu-play.js';
const { hypot, min, max } = Math;
const F = { x: 1985, y: 0, z: 8, sx: 100 / 32000, sy: 14 / 32000, sz: 220 / 32000 }, NEAR = 12, SEE = 130, MOST = 36000, STEP = 13;
export const CALLS = ['멸치 보고 가세요!', '황태채 좋아요, 맛보세요!', '오늘 김 새로 들어왔어요!', '선물하실 거면 포장해 드려요!'];

export function create(K) {
  const U = { sheet: { value: null }, night: { value: 0 }, on: { value: 1 }, has: { value: 0 } };
  let dead = false, tick = 0, mesh = null, mat = null, parts = null, shown = '', state = '', free = null, level = null, was = null, men = null, fun = null, stalls = [], work = [];
  const pic = sheet(K, t => { U.sheet.value = t; U.has.value = 1; });
  const S = () => K.G().streamer, day = () => K.kst();
  const open = p => isOpen(p, K.hour(), day());

  /** stalls in stretches of a lane, with what else stands there */
  function survey() {
    const all = [...lane.plan().map(q => ({ ...q, part: 'jungbu', art: lane })), ...bang.plan().map(q => ({ ...q, part: 'bangsan', art: bang }))], by = new Map();
    for (const q of all) { const k = q.lane === 'mid' || q.lane === 'main' ? 'main' : q.lane, id = k + Math.floor(q.s / STEP); if (!by.has(id)) by.set(id, { id, part: q.part, list: [], near: null, far: null }); by.get(id).list.push(q); }
    parts = [...by.values()]; for (const g of GATES) parts.push({ id: 'gate-' + g.id, part: 'jungbu', gate: g, list: [{ x: g.x + g.long / 2, z: g.z }] }); parts.push({ id: 'mouth', part: 'jungbu', mouth: 1, list: [{ x: 1947.6, z: -13.6 }] });
    for (const p of parts) { p.x = p.list.reduce((s, q) => s + q.x, 0) / p.list.length; p.z = p.list.reduce((s, q) => s + q.z, 0) / p.list.length; p.r = max(...p.list.map(q => hypot(q.x - p.x, q.z - p.z))) + 2; }
    stalls = all;
  }
  function make(p, far) {
    const B = builder(); if (p.gate) gate(B, p.gate, K.ground, far); else if (p.mouth) mouth(B, K.ground, far); else {
      for (const q of p.list) q.art.draw(B, q, q.y ??= K.ground(q.x + Math.sin(q.yaw) * .8, q.z + Math.cos(q.yaw) * .8), far);
      if (p.part === 'bangsan' && !far) for (const q of p.list) if (q.i % 6 === 2 && q.deep > .7) bang.cart(B, ...(() => { const k = bang.counter(q); return [k.x + Math.cos(q.yaw) * 1.5, q.y, k.z - Math.sin(q.yaw) * 1.5]; })(), q.yaw + 1.4, dice(q.seed), q.i % 4);
    }
    return B.done({ ...F, y: F.y });
  }
  const loaded = () => [[3, -1], [3, 0], [4, -1], [4, 0]].every(([a, b]) => S().isChunkLoaded?.(a, b) !== false);
  const probe = () => parts.map(p => K.ground(p.x, p.z));
  function start() {
    F.y = K.ground(1973, 100) + 4; mat = paint(K.THREE, U); free = solids(stalls.map(q => q.art.solid(q)).filter(Boolean).map(s => block(s.pts, s.top))); level = probe();
    men = merchants(K, { most: 12, seen: 34, calls: CALLS, prefix: 'jungbu' });
    men.set(stalls.filter(q => q.lane === 'mid' ? q.i % 4 !== 3 : q.seed < .74).map(q => { const k = q.art.keeper(q); return k && { id: q.lane + Math.round(q.s * 10) + (q.side || ''), ...k, y: K.ground(k.x, k.z), trade: q.part === 'jungbu' ? 'dried' : 'goods', part: q.part, sex: q.seed * 7 % 1 < (q.part === 'jungbu' ? .6 : .4) ? '여자' : '남자', work: ['shelve', null, 'shelve', 'till', 'prep', 'call'].slice(0, q.part === 'jungbu' ? 6 : 4) }; }).filter(Boolean));
    fun = play(K, { stalls, men, open });
  }
  /** The shop dressing of the street (props-ext/shop-frames.js, shop-fronts.js, awnings) leaves the bays alone that have a front here. It asks props-ext/storefronts.js,
   *  whose `guest` another module (motels.js) may set at any time: this one answers first and passes the rest on. */
  let host = null, before = null; const cells = new Map(), spot = (x, z) => Math.round(x / 4) + ',' + Math.round(z / 4);
  function claim() {
    const o = globalThis.__storefronts; if (!o || o === host) return; let inner = o.guest; before = () => { delete o.guest; o.guest = inner; o.wallAt = wall; };
    const wall = o.wallAt; for (const q of stalls) if (q.lane !== 'mid') { const k = spot(q.x, q.z); cells.set(k, [...cells.get(k) || [], q]); }
    const mine = (x, z) => { for (const a of [0, -4, 4]) for (const b of [0, -4, 4]) for (const q of cells.get(spot(x + a, z + b)) || []) { const n = Math.sin(q.yaw), c = Math.cos(q.yaw), u = x - q.x, v = z - q.z; if (Math.abs(u * c - v * n) < q.w / 2 && Math.abs(u * n + v * c) < 1.6) return true; } return false; };
    const guest = { get rev() { return (inner?.rev || 0) + 1e6; }, at: (x, z) => mine(x, z) || !!inner?.at(x, z) };
    // and no trade word of the game's own on their boards (props-ext/shop-words.js)
    const SOLID = Array(48).fill({ win: 'solid' }), ours = (x, z, nx, nz) => stalls.some(q => q.lane !== 'mid' && Math.sin(q.yaw) * nx + Math.cos(q.yaw) * nz > .97 && Math.abs((x - q.x) * nx + (z - q.z) * nz) < .8 && hypot(x - q.x, z - q.z) < 11); o.wallAt = (x, z, nx, nz) => wall?.(x, z, nx, nz) || (ours(x, z, nx, nz) ? SOLID : null);
    Object.defineProperty(o, 'guest', { configurable: true, enumerable: true, get: () => guest, set: v => { if (v !== guest) inner = v; } }); host = o; for (const h of globalThis.__storefrontsChanged || []) h();
  }
  /** the stretches round x, z into the one mesh */
  function show(x, z) {
    const pick = parts.map(p => ({ p, d: hypot(p.x - x, p.z - z) - p.r })).filter(q => q.d < SEE).sort((a, b) => a.d - b.d), key = pick.map(q => q.p.id + (q.d < NEAR ? '+' : '')).sort().join() + state; if (key === shown) return;
    const missing = pick.find(q => !q.p[q.d < NEAR ? 'near' : 'far']); if (missing) { const k = missing.d < NEAR ? 'near' : 'far'; missing.p[k] = make(missing.p, k === 'far'); tick = 0; return; } // one stretch per frame
    const use = []; let n = 0, m = 0; for (const q of pick) { const g = q.p[q.d < NEAR ? 'near' : 'far'], on = open(q.p.part) ? 'open' : 'shut', k = g.I.both.length + g.I[on].length; if (n + g.n > MOST) break; use.push([g, on]); n += g.n; m += k; }
    const T = K.THREE, P = new Int16Array(n * 4), D = new Uint8Array(n * 4), V = new Uint16Array(n * 2), I = new Uint16Array(m); let a = 0, b = 0;
    for (const [g, on] of use) { P.set(g.P, a * 4); D.set(g.D, a * 4); V.set(g.U, a * 2); for (const l of [g.I.both, g.I[on]]) for (let i = 0; i < l.length; i++) I[b++] = l[i] + a; a += g.n; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 4)); g.setAttribute('color', new T.BufferAttribute(D, 4, true)); g.setAttribute('aUv', new T.BufferAttribute(V, 2, true)); g.setIndex(new T.BufferAttribute(I, 1)); g.computeBoundingSphere();
    if (!mesh) { mesh = K.show(new T.Mesh(g, mat)); mesh.name = 'market-jungbu'; mesh.position.set(F.x, F.y, F.z); mesh.scale.set(F.sx, F.sy, F.sz); mesh.castShadow = mesh.receiveShadow = true; } else { mesh.geometry.dispose(); mesh.geometry = g; }
    mesh.userData.count = { vertices: n, triangles: m / 3, bytes: P.byteLength + D.byteLength + V.byteLength + I.byteLength, stretches: use.length, of: pick.length }; shown = key;
  }
  return {
    near(x, z, out) { if (fun && K.onFoot()) fun.near(x, z, out); },
    step(dt) {
      if (dead) return;
      if ((tick -= dt) <= 0) {
        tick = .4; if (parts) claim(); if (!parts) { if (!loaded()) return; survey(); start(); return; }
        const P = K.G().st.pos; U.night.value = nightOf(); const a = open('jungbu'), b = open('bangsan'); state = `|${a}${b}`; U.on.value = P.z > -30 ? +a : +b;
        // the paving can arrive after the place woke: everything is set on it again once it lies still
        const now = probe(), same = (u, v) => u.every((h, i) => Math.abs(h - v[i]) < .02); if (was && same(now, was) && !same(now, level)) { level = now; for (const q of stalls) q.y = undefined; for (const p of parts) p.near = p.far = null; for (const q of men.list) q.floor = K.ground(q.x, q.z); shown = ''; } was = now;
        show(P.x, P.z);
      }
      if (!men) return; const at = K.G().st.pos.z > -30 ? 'jungbu' : 'bangsan'; men.step(dt, open(at)); fun.step(dt);
    },
    dispose() { dead = true; if (host) { before(); if (host.guest === undefined) delete host.guest; for (const h of globalThis.__storefrontsChanged || []) h(); host = null; } fun?.dispose(); men?.clear(); free?.(); if (mesh) K.drop(mesh); else mat?.dispose(); pic.dispose(); parts = null; mesh = null; },
    get mesh() { return mesh; }, get stalls() { return stalls; }, get men() { return men; }, get parts() { return parts; }, U,
  };
}
