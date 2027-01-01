// Common offline rig geometry for the citizen texture baker and packer.
import { Matrix3, Matrix4, Quaternion, Vector3 } from 'three';

export const point = (m, v) => v.clone().applyMatrix4(m);

// A joint is the rest-space point that the two adjacent bones carry to
// the same place in all poses. Least squares absorbs int16 quantisation.
export function joint(poses, a, b) {
  const normal = new Matrix3().multiplyScalar(.00001), rhs = new Vector3();
  for (const pose of poses) {
    const diff = pose[a].elements.map((x, i) => x - pose[b].elements[i]);
    for (let k = 0; k < 3; k++) {
      const v = new Vector3(diff[k], diff[k + 4], diff[k + 8]);
      rhs.addScaledVector(v, -diff[k + 12]);
      for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++)
        normal.elements[3 * y + x] += v.getComponent(x) * v.getComponent(y);
    }
  }
  return rhs.applyMatrix3(normal.invert());
}

export function place(from, to, rotation = new Matrix4()) {
  return rotation.setPosition(to.clone().sub(point(rotation, from)));
}
export function align(from, to, a, b) {
  const q = new Quaternion().setFromUnitVectors(to.clone().sub(from).normalize(), b.clone().sub(a).normalize());
  return place(from, a, new Matrix4().makeRotationFromQuaternion(q));
}

// Keep both arm lengths, elbow behind the wrist and away from the torso.
// If the target is out of reach, stop short rather than stretching a bone.
export function arm(m, n, [shoulder, elbow, wrist], target, orient, loaded) {
  const a = point(m[n-1], shoulder);
  const u = shoulder.distanceTo(elbow), l = elbow.distanceTo(wrist);
  const dir = target.clone().sub(a).normalize();
  const d = Math.min(a.distanceTo(target), u+l-.002);
  const t = (u*u + d*d - l*l) / (2*d);
  const bend = loaded ? new Vector3(-.68, -.36, -1) : new Vector3(n === 7 ? .96 : -.96, -.75, -1);
  bend.addScaledVector(dir, -dir.dot(bend)).normalize();
  const b = a.clone().addScaledVector(dir, t).addScaledVector(bend, Math.sqrt(Math.max(0, u*u-t*t)));
  const c = a.clone().addScaledVector(dir, d);
  m[n] = align(shoulder, elbow, a, b);
  m[n+1] = align(elbow, wrist, b, c);
  m[n+2] = place(wrist, c, orient);
}

// Wrist.R carries the shaft in the source GLB. Use its lower rim,
// not the wrist joint, to locate the support point.
export function wristBase(held) {
  const low = Math.min(...held.map(v => v.y));
  const base = held.filter(v => v.y < low + .025);
  if (!base.length) throw Error('Missing hand vertices');
  const bottom = base.reduce((v, p) => v.add(p), new Vector3()).divideScalar(base.length);
  bottom.y = low;
  return bottom;
}

// Solve the right arm offline after each gait has its final root height.
// No extra bones or texture rows. Distances are rig estimates in metres.
export function caneClip(poses, held, stride, run) {
  const sternum = joint(poses, 2, 10);
  const chain = [10, 11, 12].map(n => joint(poses, n, n+1));
  const bottom = wristBase(held);
  if (bottom.y > .15) throw Error('Missing walking cane');
  const handle = chain[2].clone().sub(bottom);
  const axis = handle.clone().normalize();

  return (row, f) => {
    // Match holdItem's support phase. During support subtract the exact
    // distance stepWalkPhase advances. The longer running stride needs
    // less forward reach on recovery, so mix cubic and quintic easing.
    const t = (f/16 + .83) % 1, stance = run ? .185 : .25;
    const u = Math.max(0, (t - stance)/(1 - stance));
    const swing = u*u*(3-2*u) - (run ? 1.5 : 3)*u*u*(1-u)*(1-u)*(1-2*u);
    const step = stride * (stance/2 - t + swing);
    const lift = Math.sin(Math.PI*u);
    const tip = new Vector3(-.248, .009 + .077 * lift**.75, .274 + step);

    // Lean onto the cane at touchdown. Rotate the collar around its
    // chest pivot to reach the street without lengthening the forearm.
    const chest = point(row[10], sternum);
    const y = (run ? 1.16 : 1.177) + .032*lift - .16*Math.max(0, step);
    const roll = Math.max(-.15, Math.min(.58, (point(row[10], chain[0]).y-y)/.15));
    const turn = new Matrix4().makeRotationY(.39).multiply(new Matrix4().makeRotationZ(roll));
    row[10].premultiply(place(chest, chest, turn));
    const toward = point(row[10], chain[0]).add(new Vector3(-.064, 0, .135-.36*step)).sub(tip);
    const q = new Quaternion().setFromUnitVectors(axis, toward.normalize());
    const target = handle.clone().applyQuaternion(q).add(tip);
    arm(row, 11, chain, target, new Matrix4().makeRotationFromQuaternion(q), true);
  };
}

export function bagClip(poses, arch) {
  const bag = ['kr-office-m','kr-office-f','kr-youth-f','kr-senior-f'].includes(arch.id);
  if (!bag) return;
  const right = [10,11,12].map(n => joint(poses,n,n+1));
  return m => {
    // The raised knee needs clearance. Keep heavy bags close to vertical.
    const [s,e,w] = right;
    const start = point(m[10],s), scale = arch.heightM/1.72;
    const swing = point(m[13],w).z-start.z;
    const target = new Vector3(-.284*scale, start.y, .045*scale+.38*swing);
    const length = (s.distanceTo(e)+e.distanceTo(w))*.93;
    target.y -= Math.sqrt(Math.max(0, length*length-start.distanceToSquared(target)));
    arm(m,11,right,target,new Matrix4().makeRotationX(-.26*swing),true);
  };
}
