// Vegetables, fruit, fish and dried goods of Garak Market: heaps with relief from the shared kit of the markets (kit/build.js), all in one mesh.
//   garak-lay.js and garak-models.js only note what lies where (H.tray, K.tray). Every heap is made twice, 96 triangles near by and 24 from further off;
//   pick() names the ones to draw, so the card gets a new list of corners and nothing else when the player walks on.
import { goodsMaterial } from './kit/sheets.js';
import { maker } from './kit/build.js';
const { hypot, sin, cos } = Math, NEAR = 20, FAR = 95, SHEETS = ['raw', 'seafood', 'dried', 'shop', 'meat'];

export function fresh(K, origin) {
  const material = goodsMaterial(K, SHEETS), O = { x: origin[0], y: origin[1], z: origin[2] };
  /** a generator: give it the noted heaps [{ name, x, y, z, yaw, w, d, tilt, lit, card }] in world metres */
  function* make(list) {
    const m = maker(O, SHEETS), at = []; let n = 0; const part = f => { const a = m.triangles * 3; f(); return [a, m.triangles * 3]; };
    for (const q of list) {
      const { x, y, z, yaw, w, d, tilt = 0, lit = 0, up = 1.2, col, card } = q, all = { w, d, tilt, lit, up, col }, e = { x, z, near: part(() => m.tray(q.name, x, y, z, yaw, all)), far: part(() => m.tray(q.name, x, y, z, yaw, { ...all, far: true })) };
      if (card) { const f = d / 2 + .015; e.card = part(() => m.card(card, x + sin(yaw) * f, y + .03, z + cos(yaw) * f, yaw + (n % 5 - 2) * .06, { w: .24, h: .175, lean: .04, back: true, lit })); }
      at.push(e); if (++n % 30 === 0) yield;
    }
    const mesh = m.mesh(K.THREE, material), g = mesh.geometry, all = g.index.array, len = q => q ? q[1] - q[0] : 0; let most = 0;
    // the list of corners is as long as the fullest spot of the market needs, not as long as everything
    for (let i = 0; i < at.length; i += 7) { let o = 0; for (const e of at) { const d = hypot(e.x - at[i].x, e.z - at[i].z); o += (d < NEAR + 12 ? len(e.near) : d < FAR + 12 ? len(e.far) : 0) + (d < 57 ? len(e.card) : 0); } if (o > most) most = o; }
    const idx = new K.THREE.BufferAttribute(new all.constructor(most), 1); g.setIndex(idx); idx.setUsage(K.THREE.DynamicDrawUsage); mesh.name = 'garak-fresh'; g.setDrawRange(0, 0); mesh.visible = false; let key = null; yield;
    return { mesh, count: list.length, get drawn() { return g.drawRange.count / 3; }, pick(x, z) {
      const on = []; for (const e of at) { const d = hypot(e.x - x, e.z - z); if (d < NEAR) on.push(e.near); else if (d < FAR) on.push(e.far); if (e.card && d < 45) on.push(e.card); }
      const k = on.map(q => q[0]).join(); if (k === key) return; key = k; let o = 0; for (const [a, b] of on) { if (o + b - a > most) break; idx.array.set(all.subarray(a, b), o); o += b - a; }
      idx.clearUpdateRanges(); idx.addUpdateRange(0, o); idx.needsUpdate = true; g.setDrawRange(0, o); mesh.visible = o > 0;
    } };
  }
  return { material, make, release: () => material.release() };
}
