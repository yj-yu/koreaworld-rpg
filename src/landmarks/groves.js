import * as THREE from '../three-ns.js';

// The trees that stand with a landmark model (treePts in landmarks-meta.json), taken from the pool of street trees.
export function plantGroves(e, trees, heightAt) {
  // Group a long park by sightline. Keep the original index for each
  // tree's height and rotation, even when neighbouring groups are culled.
  const cells = new Map();
  // A tree with a fourth value is of another species than the rest.
  e.treePts.forEach(([x,z,,kind=e.trees||'zelk'], i) => {
    const k = kind + (e.treePts.length > 32 ? Math.floor(x/128) + ',' + Math.floor(z/128) : '');
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(i);
  });
  const groves = [];
  for (const indices of cells.values()) {
    const m = new Float32Array(indices.length*16);
    const bounds = new THREE.Box3(), pt = new THREE.Vector3();
    let pad = 0;
    indices.forEach((i,j) => {
      const [dx,dz,th,,at] = e.treePts[i], x = e.x+dx, z = e.z+dz, y = at ?? heightAt(x,z); // a fifth value is the height of the foot, right before the terrain has loaded and on decks
      const h = (th+1.5)*(.94+(i*7%5)*.03), r = i*2.4, cs = Math.cos(r)*h, sn = Math.sin(r)*h;
      m.set([cs,0,-sn,0,0,h,0,0,sn,0,cs,0,x,y,z,1], j*16);
      bounds.expandByPoint(pt.set(x,y,z));
      pad = Math.max(h,pad);
    });
    const {center, radius} = bounds.getBoundingSphere(new THREE.Sphere());
    const bs = [...center, radius+pad], free = trees.addTrees(e.treePts[indices[0]][3] || e.trees || 'zelk', m, bs);
    if (free.group) free.group.visible = false;
    groves.push({free, bs});
  }
  return groves;
}
