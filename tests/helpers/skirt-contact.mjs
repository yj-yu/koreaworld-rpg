// Both the low-detail packed poses and the full skinned rig can put the
// fingers through a fold while the wrist centre is outside the garment.
import { Box3, Ray, Vector3 } from 'three';

export function panel(ix, points, keep = () => true) {
  const faces = [], edges = new Map(), open = new Set();
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i], b = ix[i+1], c = ix[i+2];
    if (!keep(a) || !keep(b) || !keep(c)) continue;
    faces.push([points[a], points[b], points[c], new Box3()]);
    for (const [u, v] of [[a,b], [b,c], [c,a]]) {
      const key = Math.min(u,v)*points.length + Math.max(u,v);
      edges.set(key, [points[u], points[v]]);
      if (!open.delete(v*points.length+u)) open.add(u*points.length+v);
    }
  }
  // Consecutive faces usually belong to the same finger or sleeve.
  // Reject distant groups before testing individual triangles.
  const groups = [];
  for (let k=0; k<faces.length; k+=24) groups.push({ bounds:new Box3(), tris:faces.slice(k,k+24) });
  return { faces, groups, edges: [...edges.values()], open, update() {
    for (const { bounds, tris } of groups) {
      bounds.makeEmpty();
      for (const [a,b,c,box] of tris) bounds.union(box.set(a,a).expandByPoint(b).expandByPoint(c));
    }
  } };
}

export function meshPanel(mesh, keep) {
  const g = mesh.geometry;
  const points = Array.from({ length: g.attributes.position.count }, () => new Vector3());
  const surface = panel(g.index?.array || points.map((_,i) => i), points, keep);
  return { ...surface, update() {
    for (const [i, p] of points.entries()) mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld);
    surface.update();
  } };
}

const ray = new Ray(), hit = new Vector3(), span = new Box3();
export function crosses(lines, surface) {
  for (const [u,v] of lines.edges) {
    span.set(u,u).expandByPoint(v);
    ray.origin.copy(u);
    const length = ray.direction.subVectors(v,u).length();
    ray.direction.normalize();
    for (const { bounds, tris } of surface.groups) {
      if (!span.intersectsBox(bounds)) continue;
      for (const [a,b,c,box] of tris) {
        if (span.intersectsBox(box) && ray.intersectTriangle(a,b,c,false,hit) && hit.distanceTo(u) < length) return true;
      }
    }
  }
  return false;
}
