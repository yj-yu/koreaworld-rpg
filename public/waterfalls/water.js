// The two meshes of a fall: the moving water, spray and foam of all its parts in one draw, with the material of the falls of Jeju, and in winter the ice.
import { fallMaterial, shape } from '../nature/jeju-falls.js';
import { pillars } from './ice.js';

/** One geometry of all parts */
export function sheets(parts) {
  const out = { P: [], N: [], F: [], I: [] };
  for (const part of parts) {
    const s = shape(part);
    const first = out.P.length / 3;
    for (const v of s.P) out.P.push(v);
    for (const v of s.N) out.N.push(v);
    for (const v of s.F) out.F.push(v);
    for (const v of s.I) out.I.push(first + v);
  }
  return out;
}

export function createWater(THREE, fall) {
  const { Float32BufferAttribute: F32, BufferGeometry, Mesh } = THREE;
  const U = { uFalT: { value: 0 }, uFalFill: { value: new THREE.Color(0) }, uFalFlow: { value: 1 } };
  const lists = sheets(fall.parts);
  const geo = new BufferGeometry();
  geo.setAttribute('position', new F32(lists.P, 3));
  geo.setAttribute('normal', new F32(lists.N, 3));
  geo.setAttribute('aFall', new F32(lists.F, 4));
  geo.setIndex(lists.I);
  geo.computeBoundingSphere();
  const water = new Mesh(geo, fallMaterial(THREE, U));
  water.name = 'waterfall-water';
  water.renderOrder = 2;
  water.onBeforeRender = () => { U.uFalT.value = performance.now() / 1000 % 3600; };
  let ice = null;
  const meshes = () => (ice ? [water, ice] : [water]);
  function melt() {
    ice?.removeFromParent();
    ice?.geometry.dispose();
    ice?.material.dispose();
    ice = null;
  }
  return {
    U,
    meshes,
    /** builds the ice of this share of a full pillar, or takes it away */
    freeze(share) {
      melt();
      const s = share > .04 && pillars(fall.parts, share);
      if (!s || !s.i.length) return;
      const g = new BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(s.p, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(s.n, 3));
      g.setAttribute('color', new THREE.BufferAttribute(s.c, 3));
      g.setIndex(new THREE.BufferAttribute(s.i, 1));
      g.computeBoundingSphere();
      ice = new Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
      ice.name = 'waterfall-ice';
    },
    dispose() {
      melt();
      water.removeFromParent();
      geo.dispose();
      water.material.dispose();
    },
  };
}
