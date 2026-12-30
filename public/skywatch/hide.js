// The models of the houses have their domes baked in, closed or half open. While a live dome turns in the same place, the triangles of the old one are folded away in
//   the index of the model. They come back when the visit ends.
const { hypot } = Math;
const SPARE = .7; // metres that rails and hatches stand out from the sphere
const RIM = .12;

/** Whether a corner [x, y, z] in the frame of the model belongs to the dome */
export function within(dome, x, y, z) {
  const [cx, cy, cz] = dome.at;
  return hypot(x - cx, z - cz) < (dome.box ? 10.5 : dome.r + SPARE) && y >= cy - RIM;
}

/** Places in the index of the triangles that lie in one of the domes. corner(i): the corner with that number, in the frame of the model */
export function* oldParts(index, corner, domes) {
  const found = [];
  const p = [0, 0, 0];
  for (let i = 0; i < index.count; i += 3) {
    if (i % 3000 === 0) yield;
    for (const d of domes) {
      let k = 0;
      while (k < 3 && within(d, ...corner(index.getX(i + k), p))) k++;
      if (k === 3) { found.push(i); break; }
    }
  }
  return found;
}

/** Folds the old domes of a near group away. Answers a function that puts them back */
export function* hideOld(THREE, group, domes) {
  const undo = [];
  const v = new THREE.Vector3();
  for (const mesh of group.children) {
    const geo = mesh.geometry;
    if (!mesh.isMesh || !geo?.index) continue;
    // numbers that rest on the graphics card come back first
    const waits = [];
    globalThis.__koopRest?.whole?.(geo, waits);
    let left = waits.length;
    for (const w of waits) w.then(() => { left--; }, () => { left = NaN; });
    while (left > 0) yield;
    if (Number.isNaN(left)) continue;
    mesh.updateMatrix();
    const pos = geo.attributes.position;
    const corner = (i, out) => v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrix).toArray(out);
    const found = yield* oldParts(geo.index, corner, domes);
    if (!found.length) continue;
    const { index } = geo;
    const was = found.map(i => [index.getX(i + 1), index.getX(i + 2)]);
    const write = f => { found.forEach((i, k) => { const [b, c] = f(i, k); index.setX(i + 1, b); index.setX(i + 2, c); }); index.needsUpdate = true; };
    write(i => { const a = index.getX(i); return [a, a]; });
    undo.push(() => { if (mesh.parent) write((i, k) => was[k]); });
  }
  return () => { for (const f of undo) f(); };
}
