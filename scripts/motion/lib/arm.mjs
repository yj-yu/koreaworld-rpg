// Hand-made layers on top of recorded poses: a phone held in front of the chest, hands in side pockets.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { fk } from './pose.mjs';
import { legIK } from './ik.mjs';
const basis = (x, up) => { const X = x.clone().normalize(), Z = new Vector3().crossVectors(X, up).normalize(), Y = new Vector3().crossVectors(Z, X); return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(X, Y, Z)); };
const setWorld = (skel, pose, i, q) => { const W = fk(skel, pose), p = skel.parent[i]; pose.q[i] = W.Q[p].clone().invert().multiply(q).normalize(); };

export function holdScreen(S, pose, k = 1) {
  const { skel, restWorld, leg } = S, id = n => skel.names.indexOf(n), sh = id('UpperArm.L'), el = id('LowerArm.L'), wr = id('Wrist.L'), ch = id('Chest'), u = leg / .822;
  let W = fk(skel, pose);
  const body = W.Q[ch].clone().multiply(restWorld.Q[ch].clone().invert()), dir = (x, y, z) => new Vector3(x, y, z).applyQuaternion(body);
  const goal = W.P[ch].clone().add(dir(.09, .05, .31).multiplyScalar(u)); goal.lerp(W.P[wr], 1 - k);
  legIK(skel, pose, [sh, el, wr], goal); W = fk(skel, pose);
  // turn the elbow down and a little out, about the line from shoulder to wrist
  const ax = W.P[wr].clone().sub(W.P[sh]).normalize(), flat = v => v.addScaledVector(ax, -v.dot(ax)).normalize();
  const a = flat(W.P[el].clone().sub(W.P[sh])), b = flat(dir(.35, -1, -.15)), ang = Math.atan2(new Vector3().crossVectors(a, b).dot(ax), a.dot(b));
  setWorld(skel, pose, sh, new Quaternion().setFromAxisAngle(ax, ang * k).multiply(W.Q[sh]));
  // fingers up and inward, palm to the face (at rest the left fingers point to +X, the palm down)
  const rest = basis(new Vector3(1, 0, 0), new Vector3(0, 1, 0)), want = basis(dir(-.45, .8, .25), dir(0, -.35, .9));
  setWorld(skel, pose, wr, want.multiply(rest.invert()).multiply(restWorld.Q[wr]));
  for (const [n, r] of [['Neck', .16], ['Head', .3]]) { W = fk(skel, pose); setWorld(skel, pose, id(n), new Quaternion().setFromAxisAngle(dir(1, 0, 0), r * k).multiply(W.Q[id(n)])); }
}

// Both hands in the side pockets: wrists at the pocket opening, elbows a little back, fingers down and inward.
export function pocketHands(S, pose) {
  const { skel, restWorld, leg } = S, id = n => skel.names.indexOf(n), u = leg / .822;
  for (const [s, k] of [['L', 1], ['R', -1]]) {
    const sh = id(`UpperArm.${s}`), el = id(`LowerArm.${s}`), wr = id(`Wrist.${s}`), bo = id('Body'), hip = id(`UpperLeg.${s}`);
    let W = fk(skel, pose); const body = W.Q[bo].clone().multiply(restWorld.Q[bo].clone().invert()), dir = (x, y, z) => new Vector3(x * k, y, z).applyQuaternion(body);
    legIK(skel, pose, [sh, el, wr], W.P[hip].clone().add(dir(.095, .0, .03).multiplyScalar(u))); W = fk(skel, pose);
    const ax = W.P[wr].clone().sub(W.P[sh]).normalize(), flat = v => v.addScaledVector(ax, -v.dot(ax)).normalize();
    const a = flat(W.P[el].clone().sub(W.P[sh])), b = flat(dir(.2, 0, -1)), ang = Math.atan2(new Vector3().crossVectors(a, b).dot(ax), a.dot(b));
    setWorld(skel, pose, sh, new Quaternion().setFromAxisAngle(ax, ang).multiply(W.Q[sh]));
    setWorld(skel, pose, wr, basis(dir(-.2, -.95, .3), dir(1, -.2, .25)).multiply(basis(new Vector3(k, 0, 0), new Vector3(0, 1, 0)).invert()).multiply(restWorld.Q[wr]));
  }
}

// Eases a pose towards a quiet one, by part of the body (0 keeps the recording, 1 takes the quiet pose).
export function easePose(skel, pose, quiet, { legs = 0, back = 0, neck = back, arms = 0, elbows = 0 }) {
  const k = n => (/Leg|Foot|Toe/.test(n) ? legs : /UpperArm|Shoulder/.test(n) ? arms : /LowerArm|Wrist/.test(n) ? elbows : n === 'Body' ? Math.max(legs, back) : /Neck|Head/.test(n) ? neck : back);
  pose.root.lerp(quiet.root, legs); pose.q.forEach((q, i) => q.slerp(quiet.q[i], k(skel.names[i])));
}

// Talking with one hand at a time: `t` runs over the loop. The other arm hangs as in the quiet pose, and the
// talking hand works in front of the belly instead of out to the side.
export function oneHand(S, pose, quiet, t) {
  const { skel, restWorld } = S, id = n => skel.names.indexOf(n);
  for (const [s, k] of [['L', 1], ['R', -1]]) {
    const x = Math.min(1, Math.max(0, .5 + 1.6 * k * Math.sin(2 * Math.PI * t))), on = x * x * (3 - 2 * x), arm = [id(`UpperArm.${s}`), id(`LowerArm.${s}`), id(`Wrist.${s}`)];
    for (const i of arm) pose.q[i].slerp(quiet.q[i], 1 - on);
    const W = fk(skel, pose), ch = id('Chest'), body = W.Q[ch].clone().multiply(restWorld.Q[ch].clone().invert()), at = W.P[arm[2]].clone().sub(W.P[ch]).applyQuaternion(body.clone().invert());
    at.x += (k * .1 - at.x) * .8 * on; legIK(skel, pose, arm, at.applyQuaternion(body).add(W.P[ch]));
  }
}

// Finger curls as local rotations: each finger bone bends from its rest direction towards the palm.
export function handPoses(nodes, curls) {
  const out = {};
  for (const [pose, c] of Object.entries(curls)) {
    out[pose] = {};
    for (const n of nodes) {
      const m = /^(Index|Middle|Ring|Pinky|Thumb)(\d)\.([LR])$/.exec(n.name); if (!m) continue;
      const deg = m[1] === 'Thumb' ? c.thumb[+m[2] - 1] : +m[2] === 1 ? 0 : c.finger[+m[2] - 2] * (c.scale?.[m[1]] ?? 1);
      // the thumb first closes against the side of the hand
      const close = m[1] === 'Thumb' && m[2] === '1' && c.close, side = new Vector3(m[3] === 'L' ? 1 : -1, -.2, 0).normalize();
      if (!deg && !close) { out[pose][n.name] = n.rest.toArray().map(v => +v.toFixed(4)); continue; }
      const d = new Vector3(0, 1, 0).applyQuaternion(n.world), ax = new Vector3().crossVectors(d, close ? side : m[1] === 'Thumb' ? new Vector3(0, -.6, -1).normalize() : new Vector3(0, -1, 0)).normalize().applyQuaternion(n.world.clone().invert());
      out[pose][n.name] = n.rest.clone().multiply(new Quaternion().setFromAxisAngle(ax, (close || deg) * Math.PI / 180)).toArray().map(v => +v.toFixed(4));
    }
  }
  return out;
}
