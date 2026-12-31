// What the street at Dongmyo and the street of the Folk Flea Market share: a frame along the street, one mesh whose parts are shown or not by the
// state of the market, solid tables, cars that keep out.
import { block, solids } from '../visit/market-table.js';
const { round, min, max } = Math, G = () => globalThis.__game;
/** s runs along the street from o in direction u, d across it to the side n */
export function frame(o, u) {
  const n = [-u[1], u[0]], P = (s, d) => [o[0] + u[0] * s + n[0] * d, o[1] + u[1] * s + n[1] * d];
  return { P, u, n, of: (x, z) => { const a = x - o[0], b = z - o[1]; return [a * u[0] + b * u[1], a * n[0] + b * n[1]]; }, yaw: side => Math.atan2(n[0] * side, n[1] * side) };
}
/** stands a frame of the builder on the ground: +z of the thing looks to d * side. Returns the frame's place for a local point */
export function stand(K, T, F, s, d, side, w = 2) {
  const [x, z] = F.P(s, d), y = K.ground(x, z), yaw = F.yaw(side), c = Math.cos(yaw), k = Math.sin(yaw), W = (a, b) => [x + c * a + k * b, z - k * a + c * b], h = (a, b) => { const p = W(a, b), q = K.ground(p[0], p[1], y); return Math.abs(q - y) < .6 ? q : y; }, e = w / 2;
  const sx = (h(e, 0) - h(-e, 0)) / w, sz = max(-.12, min(.12, (h(0, .6) - h(0, -.6)) / 1.2)); T.at(x, y, z, yaw, sx, sz);
  return { x, y, z, yaw, W, y0: (a, b) => y + a * sx + b * sz, block: (w0, d0, top, bz = 0) => block([[-w0 / 2, bz - d0 / 2], [w0 / 2, bz - d0 / 2], [w0 / 2, bz + d0 / 2], [-w0 / 2, bz + d0 / 2]].map(p => W(...p)), y + top) };
}
/** one mesh of parts; show(names) puts together the index of the parts that are to be seen */
export function parts(T) {
  const list = []; let mesh, all;
  return {
    /** f builds at once, or answers a job (each) that is done in pieces */
    *add(name, f) { const a = T.mark, job = f(); if (job?.next) yield* job; list.push([name, a, T.mark]); yield; },
    finish(name, material) { mesh = T.finish(name, material); all = mesh.geometry.index.array.slice(); return mesh; },
    show(names) { const I = mesh.geometry.index; let n = 0; for (const [k, a, b] of list) if (names.includes(k)) { I.array.set(all.subarray(a, b), n); n += b - a; } I.needsUpdate = true; mesh.geometry.setDrawRange(0, n); return n / 3; },
  };
}
/** does f for the things of a list one after another; whoever drives it may pause between two of them */
export function* each(list, f) { for (let i = 0; i < list.length; i++) { f(list[i], i); yield; } }
/** is the point under one of the stalls of a list (s, d, width w)? What the map strews about there has to go: floor.js */
export const under = (F, list) => (x, z, h = 0) => { if (h > 2) return false; const [s, d] = F.of(x, z); return list.some(q => Math.abs(s - q.s) < q.w / 2 + .3 && Math.abs(d - q.d) < 1.3); };
/** solid things of the present state */
export function walls() { let off = null; return { set(list) { off?.(); off = list.length ? solids(list) : null; }, clear() { off?.(); off = null; } }; }
/** Parked cars inside an area are taken away as long as the market is near (carjack.js takes one the same way), and given back afterwards */
export function clearCars(THREE, inside) {
  const mine = new Set(), M = new THREE.Matrix4().makeScale(0, 0, 0).setPosition(0, -9999, 0); let list = null, n = -1;
  return {
    step() {
      const p = G()?.traffic?.parked; if (!p || p === list && p.length === n) return; const gone = p.gone ||= new Set();
      for (let i = p.length; i--;) { const q = p[i]; if (q.i == null || q.take || !q.motion || !inside(q.motion[4], q.motion[6])) continue; const k = q.bayKey ?? round(q.motion[4] * 4) + ',' + round(q.motion[6] * 4); gone.add(k); mine.add(k); p.splice(i, 1); q.im.setMatrixAt(q.i, M); q.im.instanceMatrix.needsUpdate = true; }
      list = p; n = p.length;
    },
    clear() { const gone = G()?.traffic?.parked?.gone; if (gone) for (const k of mine) gone.delete(k); mine.clear(); },
  };
}
/** stalls that stand in the carriageway: cars do not turn into the lane when what is left is too narrow (traffic-ext/alleys.js) */
export function inRoad(scene, key, rows) { const U = scene.userData, rest = (U.marketInRoad || []).filter(q => q.key !== key); U.marketInRoad = rows.length || rest.length ? [...rest, ...rows.map(q => ({ key, ...q }))] : []; }
/** Garden walls and gates that the map guesses before a house (props-ext/house-walls.js, house-gates.js read civicProps.items) are left out where the
 *  shops of the market stand. Returns off(), which hands the whole list back */
export function clearWalls(inside) {
  const L = G()?.civicProps, own = L && Object.getOwnPropertyDescriptor(L, 'items'); if (!own?.get || !own.configurable) return () => {};
  let last = null, rest = null; const get = () => { const all = own.get.call(L); if (all !== last) { last = all; rest = all?.some(q => inside(q.x, q.z)) ? all.filter(q => !inside(q.x, q.z)) : all; } return rest; };
  Object.defineProperty(L, 'items', { ...own, get }); return () => { if (Object.getOwnPropertyDescriptor(L, 'items')?.get === get) Object.defineProperty(L, 'items', own); };
}
