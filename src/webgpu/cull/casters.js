// Three walks the whole scene for every shadow box, sorts everything it finds and then leaves out what casts no shadow.
// Of a thousand objects about fifty cast one. They are looked up a few times a second and whenever the scene has more or
// fewer parts, so a new thing gets its shadow within a tenth of a second. Whether one is shown now is asked at every draw.
import { push } from '../quick.js';

const EVERY = 6, lists = new WeakMap();

export function castersOf(scene) {
  let e = lists.get(scene);
  if (!e) lists.set(scene, e = { list: [], age: EVERY, parts: -1 });
  if (++e.age > EVERY || e.parts !== scene.children.length) {
    e.age = 0; e.parts = scene.children.length; e.list.length = 0;
    scene.traverse(o => { if (o.isLight || o.castShadow === true && (o.isMesh || o.isLine || o.isPoints || o.isSprite)) e.list.push(o); });
  }
  return e.list;
}

// The order of the nearest group above, or null when something above is hidden or the object has left the scene.
function orderIn(scene, camera, o) {
  let order = 0, found = false;
  for (let p = o; ; p = p.parent) {
    if (p === null || p.visible === false) return null;
    if (p !== o && !found && p.isGroup && p.layers.test(camera.layers)) { order = p.renderOrder; found = true; }
    if (p === scene) return order;
  }
}

// While set, only the casters it says yes to are drawn.
let wanted = null;
export const onlyCasters = test => { wanted = test; };

// Stands in for the walk of Three while a shadow box is drawn.
export function projectCasters(scene, camera, groupOrder, items, clipping) {
  // The quads that clear a box or copy the kept shadows into it cast none themselves. They are the whole scene of their pass.
  if (scene.isQuadMesh) { push(this, scene, camera, groupOrder, items, clipping); return; }
  for (const o of castersOf(scene)) {
    if (o.visible === false || !o.layers.test(camera.layers) || wanted !== null && !o.isLight && !wanted(o)) continue;
    const order = orderIn(scene, camera, o);
    if (order === null) continue;
    if (o.isLight) { items.pushLight(o); continue; }
    if (o.castShadow === true) push(this, o, camera, order, items, clipping);
  }
}
