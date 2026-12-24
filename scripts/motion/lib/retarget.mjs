// Copies world-space rotation deltas from a source rest pose to a target rest pose.
// Bone names never have to match: `map` is target bone -> source joint. Target bones without
// a source joint keep their rest rotation relative to the parent.
import { Quaternion, Vector3 } from 'three';
import { fk } from './pose.mjs';

const restPose = s => ({ root: new Vector3(), q: s.rest ? s.rest.map(q => q.clone()) : s.parent.map(() => new Quaternion()) });

// `aim`: target bone -> [child target bone, child source joint]. The two rest poses may differ
// (A pose, T pose), so limbs are first turned until the bone directions agree.
// `turn`: target bone -> the turn from its rest pose to the one of the source, where that is known.
// `names` says which target bones are the leg, for the size ratio between the two bodies.
export function makeRetarget(src, dst, map, aim = {}, names = ['UpperLeg.L', 'LowerLeg.L', 'Foot.L'], turn = {}) {
  const S = fk(src, restPose(src)), T = fk(dst, restPose(dst)), si = n => src.names.indexOf(n), di = n => dst.names.indexOf(n);
  const link = dst.names.map(n => (map[n] ? si(map[n]) : -1));
  for (const [n, s] of Object.entries(map)) if (di(n) < 0 || si(s) < 0) throw new Error(`no joint for ${n} <- ${s}`);
  const off = dst.names.map((n, i) => {
    const s = link[i]; if (s < 0) return null;
    const a = new Quaternion();
    if (turn[n]) a.copy(turn[n]);
    else if (aim[n]) {
      const u = T.P[di(aim[n][0])].clone().sub(T.P[i]).normalize(), v = S.P[si(aim[n][1])].clone().sub(S.P[s]).normalize();
      a.setFromUnitVectors(u, v);
    }
    return S.Q[s].clone().invert().multiply(a).multiply(T.Q[i]); // world(dst) = world(src) * off
  });
  const leg = (R, h, k, a) => R.P[h].distanceTo(R.P[k]) + R.P[k].distanceTo(R.P[a]);
  const scale = leg(T, ...names.map(di)) / leg(S, ...names.map(n => si(map[n])));
  const rest = restPose(dst).q;
  return {
    scale,
    pose(p) {
      const W = fk(src, p).Q, Q = [], q = [];
      dst.names.forEach((_, i) => {
        const par = dst.parent[i], pq = par < 0 ? new Quaternion() : Q[par];
        Q.push(link[i] < 0 ? pq.clone().multiply(rest[i]) : W[link[i]].clone().multiply(off[i]));
        q.push(pq.clone().invert().multiply(Q[i]).normalize());
      });
      return { root: p.root.clone().multiplyScalar(scale), q };
    },
  };
}
