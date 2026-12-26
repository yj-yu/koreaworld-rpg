// Builds and frees the scene objects of one surveyed plaza: boxes (instanced), ground, boards. Three draws, as many as the
// estimated plaza of toll-plazas.js has.
import { plazaBoxes } from './layout.js';
import { plazaSurface } from './surface.js';
import { signFaces, signSheet } from './signs.js';

export function createGateModels({ THREE, scene, heightAt, coll, lowSpec }) {
  const boxGeo = new THREE.BoxGeometry(), boxMat = new THREE.MeshLambertMaterial();
  const groundMat = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const mesh = (THREE, { pos, idx }) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g; };
  const road = (x, z, h) => { const r = coll?.roadAt?.(x, z, h + 1.5); return Number.isFinite(r) && r > -1e8 && r > h - .5 ? r : null; };
  const fromOf = t => (v, o) => [t.x + t.sin * v - t.cos * o, t.z + t.cos * v + t.sin * o];

  // Heights a plaza was built on, to notice terrain and roads that arrive later.
  function stand(t) {
    const from = fromOf(t); let s = 0;
    for (const v of [-50, 0, 50]) for (const o of [t.lo, 0, t.hi]) { const [x, z] = from(v, o), h = heightAt(x, z); if (!Number.isFinite(h) || h < -1e8) return null; s = s * 1.3 + (road(x, z, h) ?? h); }
    return s;
  }
  function build(t) {
    const gate = t.body ||= { ...t.gate.body(), bridge: t.gate.bridge }, from = fromOf(t), group = new THREE.Group();
    const top = (x, z) => { const h = heightAt(x, z); return road(x, z, h) ?? h + .05; }, base = top(t.x, t.z);
    const { boxes, heads } = plazaBoxes(gate, (o, v) => top(...from(v, o)) - base), m = new THREE.Matrix4(), c = new THREE.Color();
    const inst = new THREE.InstancedMesh(boxGeo, boxMat, boxes.length);
    boxes.forEach((b, i) => { inst.setMatrixAt(i, m.makeScale(b.w, b.h, b.d).setPosition(b.o, b.y, -b.v)); inst.setColorAt(i, c.set(b.col)); });
    inst.castShadow = !lowSpec; inst.receiveShadow = true;
    group.add(inst);
    // Asphalt stays just below the drawn road, so it shows only where the lanes fan out beyond it.
    const S = plazaSurface(gate, from, (x, z) => { const h = heightAt(x, z), r = road(x, z, h); return (r === null ? h + .05 : Math.max(h + .02, Math.min(r - .04, h + .05))) - base; }, (x, z) => top(x, z) + .015 - base);
    if (S.idx.length) {
      // The surface is laid out in the world, the group is turned: bring it into the frame of the group.
      for (let i = 0; i < S.pos.length; i += 3) { const dx = S.pos[i] - t.x, dz = S.pos[i + 2] - t.z; S.pos[i] = -dx * t.cos + dz * t.sin; S.pos[i + 2] = -(dx * t.sin + dz * t.cos); }
      const g = mesh(THREE, S); g.setAttribute('color', new THREE.Float32BufferAttribute(S.col, 3)); g.computeVertexNormals();
      const ground = new THREE.Mesh(g, groundMat); ground.receiveShadow = true; ground.name = 'toll-ground'; group.add(ground);
    }
    const sheet = lowSpec ? null : signSheet(t.name);
    if (sheet) {
      const F = signFaces(heads, !!t.name), g = mesh(THREE, F), map = new THREE.CanvasTexture(sheet); map.colorSpace = THREE.SRGBColorSpace;
      g.setAttribute('uv', new THREE.Float32BufferAttribute(F.uv, 2)); g.computeBoundingSphere();
      const signs = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map })); signs.name = 'toll-signs'; group.add(signs);
    }
    group.name = t.name || 'toll-plaza'; group.position.set(t.x, base, t.z); group.rotation.y = t.angle + Math.PI;
    group.userData = { stand: stand(t), solids: solidsOf(t, boxes, from, base) };
    if (coll?.extra) coll.extra.push(...group.userData.solids);
    scene.add(group);
    return group;
  }
  // Booths, columns and crash heads stop the player.
  function solidsOf(t, boxes, from, base) {
    return boxes.filter(b => b.solid).map(b => {
      const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([p, q]) => from(b.v + q * b.d / 2, b.o + p * b.w / 2)), xs = [0, 2, 4, 6].map(i => P[i]), zs = [1, 3, 5, 7].map(i => P[i]);
      return { pts: new Float32Array(P), x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), y: base + b.y - b.h / 2, top: base + b.y + b.h / 2 };
    });
  }
  function free(group) {
    group.removeFromParent();
    const gone = new Set(group.userData.solids);
    if (gone.size && coll?.extra) for (let i = coll.extra.length - 1; i >= 0; i--) if (gone.has(coll.extra[i])) coll.extra.splice(i, 1);
    for (const o of group.children) {
      if (o.isInstancedMesh) { o.dispose(); continue; }
      o.geometry.dispose();
      if (o.material !== groundMat) { o.material.map?.dispose(); o.material.dispose(); }
    }
  }
  // Built once the ground is there, again when it has changed under the plaza.
  function keep(t, group) {
    const s = stand(t); if (s === null) return group;
    if (group && Math.abs(s - group.userData.stand) < .05) return group;
    if (group) free(group);
    return build(t);
  }
  return { keep, free };
}
