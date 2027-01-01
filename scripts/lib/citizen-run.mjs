// Retarget the close avatar's Run clip to the existing 16 crowd rows.
// All distances here are animation estimates in metres, in rig space.
import { Matrix4, Vector3, Quaternion } from 'three';
import { joint, point, place, bagClip } from './citizen-rig.mjs';

// The crowd vertices are already in Idle(0). Retain rotation relative to
// that pose, not a quaternion relative to the source character's parent.
export function sampleRun(scene, clips, mixer) {
  const upper = ['Hips', 'Abdomen', 'Torso', 'Chest', 'Neck', 'Head',
    'ShoulderL', 'UpperArmL', 'LowerArmL', 'WristL',
    'ShoulderR', 'UpperArmR', 'LowerArmR', 'WristR'].map(name => scene.getObjectByName(name));
  const legs = ['L', 'R'].map(side =>
    ['UpperLeg', 'LowerLeg', 'Foot'].map(name => scene.getObjectByName(name + side)));
  const read = bone => ({ p: bone.getWorldPosition(new Vector3()), q: bone.getWorldQuaternion(new Quaternion()) });
  function sample(name, t) {
    const clip = clips.find(c => c.name === name);
    mixer.stopAllAction();
    mixer.clipAction(clip).play();
    mixer.setTime(clip.duration * t);
    scene.updateMatrixWorld(true);
    return { upper: upper.map(read), legs: legs.map(leg => leg.map(read)) };
  }
  // Keep the same support foot on the first frame of stepCitizenMotion.
  return { bind: sample('Idle', 0), frames: Array.from({ length: 16 }, (_, f) => sample('Run', (f/16 + .4) % 1)) };
}

// Keep the original bend plane, both leg lengths and the shoe's roll.
// Only compensate horizontal motion. Height is set from the sole below.
function land(m, { b, hip, knee, ankle }, delta) {
  const h = point(m[b], hip), k = point(m[b], knee), a = point(m[b+1], ankle);
  const dir = a.clone().add(delta).sub(h), bend = k.clone().sub(h);
  const u = h.distanceTo(k), l = k.distanceTo(a), d = Math.min(u+l-.0005, dir.length());
  dir.normalize();
  bend.addScaledVector(dir, -dir.dot(bend)).normalize();
  const t = (d*d + u*u - l*l)/(2*d);
  const target = h.clone().addScaledVector(dir, d);
  const mid = h.clone().addScaledVector(dir, t).addScaledVector(bend, Math.sqrt(Math.max(0, u*u-t*t)));
  function rotate(index, bone, was, to, pivot) {
    const q = new Quaternion().setFromUnitVectors(was.normalize(), to.normalize());
    const rot = new Matrix4().makeRotationFromQuaternion(q).multiply(m[index]).setPosition(0,0,0);
    m[index] = place(bone, pivot, rot);
  }
  rotate(b, hip, k.clone().sub(h), mid.clone().sub(h), h);
  rotate(b+1, knee, a.clone().sub(k), target.clone().sub(mid), mid);
  m[b+2] = place(ankle, target, m[b+2].setPosition(0,0,0));
}

const skin = (row, shoe) => shoe.map(({v, b, other, w}) => point(row[other], v).lerp(point(row[b], v), w));

function plant(rows, leg, verts, stride) {
  const at = j => rows[(j + (leg.b === 14 ? 0 : 8)) % 16];
  const shoe = verts.filter(p => p.b === leg.b+1 || p.b === leg.b+2);
  const step = [new Vector3()];
  // Carry one sole vertex through each interval from touchdown to
  // toe-off. Return the offset smoothly during the airborne swing.
  for (let j=0; j<6; j++) {
    const v = skin(at(j), shoe), q = skin(at(j+1), shoe);
    let index = 0;
    for (let i=1; i<v.length; i++) if (v[i].y+q[i].y < v[index].y+q[index].y) index = i;
    const delta = v[index].sub(q[index]);
    delta.y = 0;
    delta.z -= stride / 16;
    step.push(step[j].clone().add(delta));
  }
  const mean = step.reduce((a,b) => a.add(b), new Vector3()).divideScalar(step.length);
  for (let j=0; j<16; j++) {
    const u = (j-6)/10;
    const delta = j<7 ? step[j].clone() : step[6].clone().multiplyScalar(1-u*u*(3-2*u));
    land(at(j), leg, delta.sub(mean));
  }
}

export function runClip(poses, { bind, frames }, P, U, arch, stride) {
  const legs = [14,17].map((b,i) => {
    // A knee alone only rotates about one axis. Derive its bind centre
    // from the source thigh scaled to this rig's hip-to-ankle height.
    const hip = joint(poses,0,b), ankle = joint(poses,b+1,b+2), [h,k,a] = bind.legs[i];
    const scale = (hip.y-ankle.y)/(h.p.y-a.p.y);
    const knee = hip.clone().addScaledVector(k.p.clone().sub(h.p), scale);
    return { b, hip, knee, ankle };
  });
  const center = legs[0].hip.clone().lerp(legs[1].hip, .5);
  const rotation = (now, rest) => new Matrix4().makeRotationFromQuaternion(now.clone().multiply(rest.clone().invert()));
  // Use one depth over the whole stride so the root does not disturb a
  // planted foot. The packed walking and standing clips follow this root.
  const mid = sample => sample.legs[0][0].p.clone().lerp(sample.legs[1][0].p, .5);
  const rest = mid(bind), scale = (center.y - legs[0].ankle.y) / (rest.y - bind.legs[0][2].p.y);
  const ahead = frames.reduce((z, f) => z + mid(f).z, 0) / frames.length * scale;
  // Both collar bones share the chest pivot in the crowd rig. Use the
  // source bind offset for the rigid abdomen and neck, whose pivots
  // cannot be recovered uniquely from the walking matrices.
  const upper = bind.upper.map(({ p, q }, b) => {
    const parent = b === 6 || b === 10 ? 2 : b-1;
    const pivot = b === 0 ? center : b === 1 || b === 4
      ? p.clone().sub(rest).multiplyScalar(scale).add(center) : joint(poses, parent, b);
    return { parent, pivot, q };
  });
  const rows = frames.map((frame, f) => {
    const row = [];
    for (const [b, { parent, pivot, q }] of upper.entries()) {
      const anchor = b ? point(row[parent], pivot) : new Vector3(0, point(poses[f][0], center).y, ahead);
      row[b] = place(pivot, anchor, rotation(frame.upper[b].q, q));
    }
    legs.forEach(({ b, hip, knee, ankle }, i) => {
      const pivots = [hip, knee, ankle];
      let anchor = point(row[0], hip);
      for (let j=0; j<3; j++) {
        row[b+j] = place(pivots[j], anchor, rotation(frame.legs[i][j].q, bind.legs[i][j].q));
        if (j<2) anchor = point(row[b+j], pivots[j+1]);
      }
    });
    return row;
  });
  const feet = [];
  P.forEach((p,i) => {
    for (let j=0; j<p.length/3; j++) {
      const tag = Math.round(U[i][2*j]), b = tag >> 8;
      if (b >= 14) feet.push({ v: new Vector3().fromArray(p,j*3), b, other: tag & 255, w: U[i][2*j+1] });
    }
  });
  for (const leg of legs) plant(rows, leg, feet, stride);

  const hold = bagClip(poses, arch);
  return f => {
    const m = rows[f];
    hold?.(m);
    const floor = Math.min(...skin(m,feet).map(p => p.y));
    const lift = [.022,.002,.002,.002,.002,.002,.018,.036][f%8] * arch.heightM/1.72;
    for (const mat of m) mat.elements[13] += lift-floor;
    return m;
  };
}
