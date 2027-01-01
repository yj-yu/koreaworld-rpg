// Outdoor tables in front of convenience stores (편의점 파라솔): plastic tables, chairs and a parasol on the pavement or forecourt in
//   front of a neighbourhood convenience store, where people sit with a drink or instant noodles. One of the most familiar Seoul street
//   scenes in the warm months; many stores leave them out all year.
//   Who: the real shops of the chunk (streamer.shopsAt) whose name is a convenience store (chain names or 편의점); about 55 % of them
//   (hash per store, an estimate). Parasols are plain (no chain print), colours from four common plain colours.
//   Where: the street face of the building that holds the shop point (shop-ac.js frontFace), sets 2.6 m apart along the face around the
//   shop point, only where 0.7 to 3.8 m in front of the wall is free ground (a walking strip stays) and not at a crossing landing (no road, building or baked solid furniture); 1 to 3 sets
//   by how many fit. Where the pavement has a yellow guide strip the sets move in toward the wall, or stay away, to leave it open. When
//   a set comes near the player it slides along the wall clear of shop doors, goods, bikes, boards and planters, or is left out.
//   Where shop-fronts.js puts tables of its own out after dark, the set is there by day only.
//   The parasols are folded in heavy rain or snow and through the months without leaves (December to early April in Seoul), when
//   nobody sits in their shade and two stores in five have taken the set in. Season and share are estimates.
//   Drawing: one instanced mesh (vertex colours; the instance colour tints only the canopy), +1 draw call within R.
//   Tables are solid (collider extra). Out of the main bundle (public/props-ext, loaded by sign-extras.js).
import { hash, isBldg, pip } from './alley-life.js';
import { toGeometry } from '../props/shop-alley-kit.js';
import { levels, patch, tint } from '../props/prop-dress.js';
import { parasolSet, shape } from '../props/shop-alley-shapes.js';
import { streetLit } from '../app-ext/prop-wear.js';
import { bareAt } from '../lib/tree-season.js';
import { atPorch, clearOf, frontFace, guideStrip, isConv, trackShopFurniture } from './shop-ac.js';
export { isConv };
const R = 180, MAX = 240;
// share of the stores with a set outside
export const share = winter => winter ? .33 : .55;
// how far out from the wall the middle of a set stands (chairs reach .87 m from it), or null where the guide strip leaves no room
export const depth = strip => { const d = Math.min(1.9, strip - 1.15); return d >= 1 ? d : null; };
const lin = c => c.map(v => v ** 2.2);
export const CANOPY = [lin([.16, .45, .3]), lin([.16, .32, .62]), lin([.72, .16, .14]), lin([.9, .9, .88])];
// Table, four chairs and parasol (shop-alley-shapes.js); aTint 1 and 2 mark the canopy, the only part the instance colour
//   tints and uFold folds. 2 = every other panel: white cloth on the red and blue parasols, like the common two-colour ones (estimate)
const furnitureGeometry = (THREE, lv) => toGeometry(THREE, shape(parasolSet, lv), { extra: 'aTint' });

export function createConvTables({ THREE }, scene) {
  const o3 = new THREE.Object3D(), col = new THREE.Color();
  let furn = null, lods = null;
  const uFold = { value: 0 };
  function place(g, own, rows, ignore) {
    const coll = g.streamer.collider;
    const out = [], why = scene.userData.convTables ||= { stores: 0, noFace: 0, noRoom: 0, sets: 0 };
    const free = (x, z) => coll.kindAt(x, z) !== 1 && !coll.hits?.({ x, z }, .05, undefined, ignore) && g.coverAt?.(x, z) !== 3, isRoad = (x, z) => coll.kindAt(x, z) === 1;
    const yAt = (x, z) => { const y = coll.sidewalkAt(x, z); return y > -1e8 ? y : g.heightAt(x, z); };
    for (const s of rows) {
      const [x, z, , , name] = s;
      if (!isConv(name)) continue;
      const seed = Math.round(x * 10) * 7919 + Math.round(z * 10);
      if (hash(seed, 81) >= share(bareAt())) continue;
      if (coll.warmAt && coll.warmAt(x, z, .4) === false) return null;
      const b = own.find(o => isBldg(o) && x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1 && pip(x, z, o.pts));
      if (!b) continue;
      const f = frontFace(b.pts, x, z, free, isRoad);
      why.stores++;
      if (!f) { why.noFace++; continue; }
      const [ax, az, ux, uz, nx, nz, t0, L] = f, c = Math.floor(hash(seed, 82) * 4);
      let n = 0;
      for (const dt of [0, 2.6, -2.6, 5.2, -5.2]) {
        if (n >= 3) break;
        const t = t0 + dt;
        const spot = t => {
        if (t < 1 || t > L - 1) return null;
        const D = depth(Math.min(...[-.9, 0, .9].map(a => guideStrip(coll, ax + ux * (t + a), az + uz * (t + a), nx, nz))));
        if (D == null) return null;
        const cx = ax + ux * t + nx * D, cz = az + uz * t + nz * D;
        if (atPorch(b, cx, cz, 1.1)) return null; // include the open parasol
        // set centre 1 to 1.9 m out; the band 0.7 to 3.05 m out, 1.8 m wide, must be free ground
        let ok = true;
        for (let e = .7; e <= 3.05 && ok; e += .45) for (const a of [-.9, 0, .9]) { const px = ax + ux * (t + a) + nx * e, pz = az + uz * (t + a) + nz * e; if (!free(px, pz)) { ok = false; break; } }
        // and a walking strip left beyond it (free at 3.8 m), not over a crossing landing (zebra paint on the road within 4 m out)
        for (const a of [-.9, .9]) { const px = ax + ux * (t + a) + nx * 3.8, pz = az + uz * (t + a) + nz * 3.8; if (!free(px, pz)) ok = false; }
        for (let e = 3.4; e <= 8 && ok; e += .8) { const px = ax + ux * t + nx * e, pz = az + uz * t + nz * e; if (coll.kindAt(px, pz) === 1 && coll.sidewalkAt(px, pz, 2) > -1e8) ok = false; }
        if (!ok) return null;
        const y = yAt(cx, cz);
        return Math.abs(yAt(cx + nx, cz + nz) - y) > .25 ? null : [cx, y, cz];
        };
        const taken = (L2, p) => L2.some(q => (q[0] - p[0]) ** 2 + (q[2] - p[2]) ** 2 < 5);
        const p = spot(t);
        if (!p || taken(out, p)) continue;
        const face = Math.atan2(nx, nz), yaw = face + (hash(seed, 83 + n) - .5) * .3, r = .42;
        const body = ([cx, y, cz]) => [cx, y, cz, yaw, c, { pts: new Float32Array([cx - r, cz - r, cx + r, cz - r, cx + r, cz + r, cx - r, cz + r]), x0: cx - r, z0: cz - r, x1: cx + r, z1: cz + r, top: y + .74, convTable: 1 }];
        const item = body(p);
        item.fit = (stuff, shown) => {
          const eve = stuff.filter(q => q[5]), fixed = stuff.filter(q => !q[5]); // shop-fronts.js sets tables of its own out at night
          for (const dt of [0, .5, -.5, 1, -1, 1.5, -1.5]) {
            const q = dt ? spot(t + dt) : p;
            if (!q || taken(shown, q) || !clearOf(fixed, q[0], q[2], face, .87, .87) || coll.hits?.({ x: q[0], z: q[2] }, .8, undefined, ignore)) continue;
            if (q[0] !== item[0] || q[1] !== item[1] || q[2] !== item[2]) body(q).forEach((v, i) => { item[i] = v; });
            item.dayOnly = !clearOf(eve, q[0], q[2], face, .87, .87);
            return true;
          }
          return false;
        };
        out.push(item);
        n++; why.sets++;
      }
      if (!n) why.noRoom++;
    }
    return out;
  }
  function draw(visible) {
    if (!furn) {
      const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
      patch(mat, 'conv-tables-tint', 'attribute float aTint;\nuniform float uFold;', [['color_vertex', tint('(aTint > 1.5 && max(iCol.r, iCol.b) > 2.5 * iCol.g ? 0. : min(aTint, 1.))')],
        ['begin_vertex', '#include <begin_vertex>\nfloat fk = uFold * min(aTint, 1.);\ntransformed.xz *= mix(1., .1, fk);\ntransformed.y = mix(transformed.y, 2.43 - (2.43 - transformed.y) * 2.6, fk);']], sh => { sh.uniforms.uFold = uFold; });
      furn = new THREE.InstancedMesh(furnitureGeometry(THREE, 1), streetLit(mat), MAX); furn.name = 'conv-tables'; furn.frustumCulled = false; furn.castShadow = true;
      furn.setColorAt(0, col.set(1, 1, 1));
      scene.add(furn); lods = levels(scene, furn, () => furnitureGeometry(THREE, 2), furnitureGeometry(THREE, 0));
    }
    let n = 0;
    for (const [x, y, z, yaw, c] of visible) {
      o3.position.set(x, y - .01, z); o3.rotation.set(0, yaw, 0); o3.scale.set(1, 1, 1); o3.updateMatrix();
      furn.setMatrixAt(n, o3.matrix); furn.setColorAt(n++, col.setRGB(...CANOPY[c]));
    }
    furn.count = n;
    if (n) {
      for (const a of [furn.instanceMatrix, furn.instanceColor]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, n * a.itemSize);
        a.needsUpdate = true;
      }
    }
    furn.visible = n > 0;
  }
  return trackShopFurniture({
    radius: R, max: MAX, place, draw,
    onTick(g) {
      uFold.value = /rain|snow|storm|shower/i.test(String(g.weather?.mode || '')) || bareAt() ? 1 : 0;
    },
    dispose() {
      if (!furn) return;
      lods.dispose(); furn.removeFromParent(); furn.geometry.dispose(); furn.material.dispose(); furn.dispose?.();
    },
  });
}
