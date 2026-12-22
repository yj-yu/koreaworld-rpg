// Poses are { root: Vector3, q: Quaternion[] } with q local to the parent joint.
import { Quaternion, Vector3 } from 'three';
const AX = { X: new Vector3(1, 0, 0), Y: new Vector3(0, 1, 0), Z: new Vector3(0, 0, 1) }, D = Math.PI / 180;
export const vec = a => new Vector3(a[0], a[1], a[2]);

export function bvhPose(bvh, frame, unit = 1) {
  const v = bvh.frames[frame], tmp = new Quaternion(), root = vec(bvh.joints[0].offset);
  const q = bvh.joints.map((j, n) => {
    const r = new Quaternion();
    j.channels.forEach((c, k) => {
      const x = v[j.at + k];
      if (c.endsWith('rotation')) r.multiply(tmp.setFromAxisAngle(AX[c[0]], x * D));
      else if (n === 0) root[c[0].toLowerCase()] = x;
    });
    return r;
  });
  return { root: root.multiplyScalar(unit), q };
}

// skel: { parent: int[], offset: Vector3[] (local, metres) }
export function fk(skel, pose) {
  const P = [], Q = [];
  for (let i = 0; i < skel.parent.length; i++) {
    const p = skel.parent[i];
    if (p < 0) { P.push(pose.root.clone()); Q.push(pose.q[i].clone()); continue; }
    P.push(skel.offset[i].clone().applyQuaternion(Q[p]).add(P[p]));
    Q.push(Q[p].clone().multiply(pose.q[i]));
  }
  return { P, Q };
}

export const bvhSkel = (bvh, unit = 1) => ({
  names: bvh.joints.map(j => j.name), parent: bvh.joints.map(j => j.parent), offset: bvh.joints.map(j => vec(j.offset).multiplyScalar(unit)),
});

export const slerpPose = (a, b, t) => ({ root: a.root.clone().lerp(b.root, t), q: a.q.map((q, i) => q.clone().slerp(b.q[i], t)) });

// Yaw (about +Y) the body faces, from the left-to-right hip line. +Z is 0.
export function facing(P, L, R) {
  const x = P[L].x - P[R].x, z = P[L].z - P[R].z; // points to the body's left (+X when facing +Z)
  return Math.atan2(-z, x);
}
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
