// Mangwon market and Mangwon-dong World Cup market, the two covered streets north and south of 망원로. Plan: mangwon-plan.js, roof and floor: mangwon-roof.js.
// street() runs such a market: roof, shops, merchants, customers, food. Dongwon market (dongwon.js) hands it its own plan and roof.
import { frame, isOpen, shops } from './mangwon-plan.js';
import { buildRoof, mesher, roofMaterial } from './mangwon-roof.js';
import { SHEETS, boardsOf, corner, dress, place, stand } from './mangwon-shops.js';
import { goodsMaterial } from './kit/sheets.js';
import { geometryOf, maker } from './kit/build.js';
import { boards } from './kit/signs.js';
import { holdFloor, ownRoof, strip } from './floor.js';
import { merchants } from './merchants.js';
import { table } from './mangwon-eat.js';
import { crowd, nightOf } from '../visit/market-table.js';
// once the graphics chip has it, the copy in the page's memory goes
const light = g => { for (const a of [g.index, ...Object.values(g.attributes)]) a.onUpload(function () { this.array = new this.array.constructor(0); }); };
export const create = street({ name: 'mangwon', IDS: ['mangwon', 'mangwon-worldcup'], shops, buildRoof });
/** IDS: its lanes, shops(): what stands there, buildRoof(mesher, lane, ground): its roof, extra(list): boards beside those of boardsOf() */
export function street({ name, IDS, shops, buildRoof, extra = () => [] }) { return function create(K) {
  const { THREE } = K, G = K.G, look = roofMaterial(THREE), roofs = [], solid = []; let wait = 0, dead = false;
  const coll = () => G()?.streamer?.collider;
  const ready = id => { const F = frame(id), S = G().streamer; return [0, F.length / 2, F.length].every(s => { const q = F.at(s); return S.isChunkLoaded(Math.floor(q.x / 500), Math.floor(q.z / 500)); }); };
  // both streets in one go: one draw for the roofs, one for all boards
  function raise() {
    const g = G(), y0 = (x, z) => K.ground(x, z), m = frame(IDS[0]).at(0), O = [m.x, g.heightAt(m.x, m.z), m.z], M = mesher(O), built = IDS.map(id => ({ id, R: buildRoof(M, id, y0) }));
    const mesh = new THREE.Mesh(M.geometry(THREE), look.m); mesh.position.set(...O); mesh.name = name + '-roof'; light(mesh.geometry); mesh.castShadow = true; mesh.customDepthMaterial = look.depth; mesh.receiveShadow = true; K.scene.add(mesh); for (const { id, R } of built) roofs.push({ id, mesh, R });
    for (const [x, z, r, top] of built.flatMap(b => b.R.posts)) solid.push({ pts: new Float32Array([x - r, z - r, x + r, z - r, x + r, z + r, x - r, z + r]), x0: x - r, z0: z - r, x1: x + r, z1: z + r, top, mgate: 1 });
    const ex = coll()?.extra; if (ex) for (const s of solid) if (!ex.includes(s)) ex.push(s);
    return M.triangles;
  }
  // ---- shops: those near the player in full, those further along the street plain, made again after some steps
  const goods = goodsMaterial(K, SHEETS), NEAR = 26, FAR = 120, AGAIN = 8; let ready2 = false, stock = null, job = null, made = null, key = '';
  goods.ready.then(() => { ready2 = true; });
  const all = shops().map(q => ({ q, P: null })), open = q => isOpen(q, K.hour(), K.kst().getUTCDay()), men = merchants(K, { prefix: name, most: G().mobile?.enabled ? 8 : 13, seen: 30 }), folk = crowd(), eat = table(K, all, a => men.by(a.q.id)), held = []; let served = -1, slow = 0, signs = null;
  const mark = () => all.reduce((n, a) => (n * 3 + (open(a.q) ? 1 : 0)) % 1000003, 7);
  // merchants behind their counters, and customers who stand before them and look or wait (추정: about every second shop)
  function serve(n) {
    served = n; const on = all.filter(a => open(a.q) && roofs.some(r => r.id === a.q.lane)).flatMap(a => { a.P ||= place(a.q, (x, z) => K.ground(x, z)); const C = a.C ||= corner(a.q, a.P); return [a, ...(C ? [C] : [])].map(a => ({ a, p: stand(a.q, a.P) })); });
    men.set(on.map(({ a, p }) => ({ id: a.q.id, x: p.x, y: K.ground(p.x, p.z), z: p.z, yaw: p.yaw, trade: a.q.kind, work: a.q.kind === 'food' ? ['prep', 'serve', 'prep', null, 'call'] : undefined })));
    folk.set(on.flatMap(({ a, p }) => [0, 1].flatMap(i => { const h = a.q.h >>> (3 + i * 5); if (h % 10 >= (i ? 2 : 5)) return []; const [x, z] = a.P.at((i ? .75 : -.55) + (h % 7) * .03, (a.q.trade === 'noodle' ? 2.8 : a.q.kind === 'fruit' || a.q.kind === 'greens' ? 2.3 : 2.0) + (h % 5) * .05); return [{ id: `${name}-guest-${a.q.id}-${i}`, x, y: K.ground(x, z), z, yaw: a.P.yaw + Math.PI + ((h % 9) - 4) * .07, age: 21 + h % 52, sex: h % 5 < 3 ? '여자' : '남자' }]; })));
  }
  function* restock(p) {
    const O = { x: Math.round(p.x), y: G().heightAt(p.x, p.z), z: Math.round(p.z) }, parts = []; let m = maker(O, SHEETS), n = 0;
    for (const a of all) { if (!roofs.some(r => r.id === a.q.lane)) continue; const P = a.P ||= place(a.q, (x, z) => K.ground(x, z)), [x, z] = P.at(0, 1), d = Math.hypot(x - p.x, z - p.z); if (d > FAR) continue; dress(m, a.q, P, { far: d > NEAR, open: open(a.q) }); const C = a.C ||= corner(a.q, P); if (C) dress(m, C.q, C.P, { far: d > NEAR, open: open(a.q) }); n += d < NEAR ? 4 : 1; if (n > 7) { n = 0; yield; parts.push(m.packed()); m = maker(O, SHEETS); yield; } }
    if (m.triangles) parts.push(m.packed()); yield; const mesh = new THREE.Mesh(geometryOf(THREE, parts), goods); mesh.position.set(O.x, O.y, O.z); mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.updateMatrix(); mesh.name = name + '-goods'; light(mesh.geometry); if (stock) { stock.removeFromParent(); stock.geometry.dispose(); } K.scene.add(stock = mesh); made = { x: p.x, z: p.z, open: mark() };
  }
  return {
    roofs, men, folk, eat, get stock() { return stock; },
    step(dt) {
      if (dead) return; const n = nightOf(G()); look.U.uLit.value = n; look.U.uDay.value = 1 - n;
      goods.userData.shop.value = .30 + .62 * n;
      const p = G().st?.pos; if (ready2 && p && roofs.length) { if (!job && (!made || Math.hypot(p.x - made.x, p.z - made.z) > AGAIN)) job = restock({ x: p.x, z: p.z }); if (job) { const t = performance.now(); while (performance.now() - t < 1.5) if (job.next().done) { job = null; break; } } }
      if (roofs.length) { if ((slow -= dt) <= 0) { slow = .5; const k = mark(); if (k !== served) { serve(k); if (made && made.open !== k) made = null; } folk.step(true); } men.step(dt, true); eat.step(dt); }
      if ((wait -= dt) > 0) return; wait = .5; if (roofs.length || !IDS.every(ready)) return; raise(); held.push(ownRoof(K.scene, IDS)); made = null; served = -1;
      for (const id of IDS) { const F = frame(id), line = Array.from({ length: Math.floor(F.length / 4) + 1 }, (_, i) => { const q = F.at(i * 4); return [q.x, q.z]; }); held.push(holdFloor(K.scene, strip(line, 6.2, 4.9))); }
      for (const a of all) a.P ||= place(a.q, (x, z) => K.ground(x, z)); signs = boards(K, [...boardsOf(all), ...extra(all), ...roofs.flatMap(r => r.R.signs)]);
    },
    get on() { return !!roofs.length; },
    near(x, z, out) { eat.near(x, z, out, open); },
    dispose() { dead = true; men.clear(); folk.clear(); eat.dispose(); signs?.dispose(); for (const f of held) f?.(); const ex = coll()?.extra; if (ex) for (const s of solid) { const i = ex.indexOf(s); if (i >= 0) ex.splice(i, 1); } for (const r of roofs) { r.mesh.removeFromParent(); r.mesh.geometry.dispose(); } look.m.dispose(); look.depth.dispose(); stock?.removeFromParent(); stock?.geometry.dispose(); goods.release(); },
  };
} }
