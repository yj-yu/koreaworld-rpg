// Two-bone leg IK that keeps the knee plane and the foot's world rotation.
import { Quaternion, Vector3 } from 'three';
import { fk } from './pose.mjs';
export function legIK(skel, pose, [hip, knee, foot], goal, footQ) {
  let W = fk(skel, pose);
  const keep = footQ || W.Q[foot].clone(), a = W.P[hip], l1 = W.P[knee].distanceTo(a), l2 = W.P[foot].distanceTo(W.P[knee]);
  const d = Math.min(goal.distanceTo(a), (l1 + l2) * .9995), cos = x => Math.acos(Math.max(-1, Math.min(1, x)));
  const turn = (i, dq) => { // left-multiply a world rotation onto joint i
    const pq = W.Q[skel.parent[i]]; pose.q[i] = pq.clone().invert().multiply(dq).multiply(W.Q[i]).normalize();
  };
  const u = a.clone().sub(W.P[knee]).normalize(), v = W.P[foot].clone().sub(W.P[knee]).normalize();
  const n = new Vector3().crossVectors(u, v);
  if (n.lengthSq() < 1e-8) n.set(-1, 0, 0).applyQuaternion(W.Q[skel.parent[hip]]); // straight leg: bend about the body's side axis
  n.normalize();
  const want = cos((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2)), now = u.angleTo(v);
  turn(knee, new Quaternion().setFromAxisAngle(n, want - now)); W = fk(skel, pose);
  turn(hip, new Quaternion().setFromUnitVectors(W.P[foot].clone().sub(a).normalize(), goal.clone().sub(a).normalize())); W = fk(skel, pose);
  pose.q[foot] = W.Q[skel.parent[foot]].clone().invert().multiply(keep).normalize();
  return fk(skel, pose).P[foot].distanceTo(goal);
}
