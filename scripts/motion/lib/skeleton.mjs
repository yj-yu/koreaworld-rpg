// The shared 62-bone character skeleton, and how each recording set maps onto it.
import fs from 'node:fs';
import { Matrix4, Quaternion, Vector3 } from 'three';
import { vec, fk } from './pose.mjs';

const side = f => ['L', 'R'].flatMap(f);
// Bones that recordings drive, in file order. Fingers are posed by the sampler.
export const BONES = ['Body', 'Hips', 'Abdomen', 'Torso', 'Chest', 'Neck', 'Head',
  ...side(s => [`Shoulder.${s}`, `UpperArm.${s}`, `LowerArm.${s}`, `Wrist.${s}`]),
  ...side(s => [`UpperLeg.${s}`, `LowerLeg.${s}`, `Foot.${s}`, `Toe.${s}`])];

export const MAPS = {
  // 100STYLE (Xsens): Hips, Chest .. Chest4, Neck, Head
  style: Object.fromEntries([['Body', 'Hips'], ['Hips', 'Chest'], ['Abdomen', 'Chest2'], ['Torso', 'Chest3'], ['Chest', 'Chest4'], ['Neck', 'Neck'], ['Head', 'Head'],
    ...side(s => { const n = s === 'L' ? 'Left' : 'Right'; return [[`Shoulder.${s}`, `${n}Collar`], [`UpperArm.${s}`, `${n}Shoulder`], [`LowerArm.${s}`, `${n}Elbow`], [`Wrist.${s}`, `${n}Wrist`],
      [`UpperLeg.${s}`, `${n}Hip`], [`LowerLeg.${s}`, `${n}Knee`], [`Foot.${s}`, `${n}Ankle`], [`Toe.${s}`, `${n}Toe`]]; })]),
  // CMU, B. Hahne's BVH conversion
  cmu: Object.fromEntries([['Body', 'Hips'], ['Hips', 'LowerBack'], ['Torso', 'Spine'], ['Chest', 'Spine1'], ['Neck', 'Neck1'], ['Head', 'Head'],
    ...side(s => { const n = s === 'L' ? 'Left' : 'Right'; return [[`Shoulder.${s}`, `${n}Shoulder`], [`UpperArm.${s}`, `${n}Arm`], [`LowerArm.${s}`, `${n}ForeArm`], [`Wrist.${s}`, `${n}Hand`],
      [`UpperLeg.${s}`, `${n}UpLeg`], [`LowerLeg.${s}`, `${n}Leg`], [`Foot.${s}`, `${n}Foot`], [`Toe.${s}`, `${n}ToeBase`]]; })]),
};
// Limb directions are matched between the two T poses; feet stay flat in both, so they are not.
export const AIM = map => Object.fromEntries(side(s => [['UpperArm', 'LowerArm'], ['LowerArm', 'Wrist'], ['UpperLeg', 'LowerLeg'], ['LowerLeg', 'Foot']].map(([a, b]) => [`${a}.${s}`, [`${b}.${s}`, map[`${b}.${s}`]]])));

// The T pose stored on the nodes turns the palm bones about 67 degrees away from the shape the
// hands were modelled in, which bends the wrist. Wrist and fingers therefore start from the skin's
// bind pose: the hand in line with the forearm, palm down in the T pose.
function modelledHands(J, b, up) {
  const skin = J.skins[0], a = J.accessors[skin.inverseBindMatrices], at = 28 + b.readUInt32LE(12) + (J.bufferViews[a.bufferView].byteOffset || 0) + (a.byteOffset || 0);
  const bind = new Map(skin.joints.map((j, k) => [j, new Matrix4().fromArray(Array.from({ length: 16 }, (_, i) => b.readFloatLE(at + k * 64 + i * 4))).invert()]));
  const local = new Map(), done = new Map(), id = n => J.nodes.findIndex(x => x.name === n);
  J.nodes.forEach((n, i) => { if (/^(Wrist|Index|Middle|Ring|Pinky|Thumb)/.test(n.name)) local.set(i, new Quaternion().setFromRotationMatrix(bind.get(up.get(i)).clone().invert().multiply(bind.get(i)))); });
  const world = i => {
    if (i === undefined) return { p: new Vector3(), q: new Quaternion() };
    if (!done.has(i)) { const n = J.nodes[i], w = world(up.get(i)); done.set(i, { p: vec(n.translation || [0, 0, 0]).applyQuaternion(w.q).add(w.p), q: w.q.clone().multiply(local.get(i) || new Quaternion(...(n.rotation || [0, 0, 0, 1]))) }); }
    return done.get(i);
  };
  const frame = (x, y) => { const X = x.clone().normalize(), Z = new Vector3().crossVectors(X, y).normalize(); return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(X, new Vector3().crossVectors(Z, X), Z)); };
  for (const s of ['L', 'R']) {
    const P = n => world(id(`${n}.${s}`)).p, wrist = P('Wrist'), to = n => P(n).clone().sub(wrist), back = new Vector3().crossVectors(to('Index2'), to('Pinky2')).multiplyScalar(s === 'L' ? 1 : -1);
    const turn = frame(wrist.clone().sub(P('LowerArm')), new Vector3(0, 1, 0)).multiply(frame(to('Middle2'), back).invert()), i = id(`Wrist.${s}`);
    local.set(i, world(up.get(i)).q.clone().invert().multiply(turn).multiply(world(i).q).normalize());
  }
  done.clear();
  return new Map([...local].map(([i, rest]) => [J.nodes[i].name, { name: J.nodes[i].name, rest, world: world(i).q }]));
}

// What the feet touch the ground with, and how long the legs are.
function standing(skel) {
  const names = skel.names;
  const R = fk(skel, { root: skel.offset[0].clone(), q: skel.rest }), id = n => names.indexOf(n);
  const inFrame = (bone, x, y, z) => new Vector3(x, y, z).sub(R.P[id(bone)]).applyQuaternion(R.Q[id(bone)].clone().invert());
  const B = { leg: {}, sole: {} };
  for (const s of ['L', 'R']) {
    B.leg[s] = [`UpperLeg.${s}`, `LowerLeg.${s}`, `Foot.${s}`].map(id);
    const f = R.P[id(`Foot.${s}`)], t = R.P[id(`Toe.${s}`)];
    // heel, ball and tip of the sole, on the floor in the rest pose
    B.sole[s] = [{ b: id(`Foot.${s}`), at: inFrame(`Foot.${s}`, f.x, 0, f.z - .045) }, { b: id(`Foot.${s}`), at: inFrame(`Foot.${s}`, t.x, 0, t.z) }, { b: id(`Toe.${s}`), at: inFrame(`Toe.${s}`, t.x, 0, t.z + .06) }];
  }
  const leg = R.P[B.leg.L[0]].distanceTo(R.P[B.leg.L[1]]) + R.P[B.leg.L[1]].distanceTo(R.P[B.leg.L[2]]);
  return { skel, B, leg, restWorld: R };
}
// The joints of a body without its mesh, as tests/fixtures/motion-rigs.json has them. No fingers.
export function plainSkeleton(rig) {
  const v = p => new Vector3(p.x, p.y, p.z), q = o => new Quaternion(o.x, o.y, o.z, o.w).normalize();
  return standing({ names: BONES, parent: BONES.map(n => BONES.indexOf(rig[n].parent)), offset: BONES.map(n => v(rig[n].position)), rest: BONES.map(n => q(rig[n].quaternion)) });
}

export function loadSkeleton(file) {
  const b = fs.readFileSync(file), J = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
  const up = new Map(); J.nodes.forEach((n, i) => (n.children || []).forEach(c => up.set(c, i)));
  const all = J.nodes.map((n, i) => ({ i, name: n.name })), at = n => all.find(a => a.name === n).i;
  const hands = modelledHands(J, b, up), names = BONES, parent = names.map(n => names.indexOf(J.nodes[up.get(at(n))]?.name));
  const skel = { names, parent, offset: names.map(n => vec(J.nodes[at(n)].translation || [0, 0, 0])), rest: names.map(n => hands.get(n)?.rest.clone() || new Quaternion(...(J.nodes[at(n)].rotation || [0, 0, 0, 1]))) };
  return { ...standing(skel), hands: [...hands.values()] };
}
