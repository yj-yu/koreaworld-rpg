// Opens a movement of the Microsoft Rocketbox library (FBX, 3ds Max Biped) and retargets it onto the shared skeleton.
// Only joint angles are taken over. The rest pose comes from one of the library's figures, standing with the arms held out.
import fs from 'node:fs';
import { AnimationMixer, Matrix4, Quaternion, Vector3 } from 'three';
import { makeRetarget } from './retarget.mjs';
import { AIM } from './skeleton.mjs';

globalThis.window ||= globalThis; globalThis.document ||= { createElementNS: () => ({ style: {}, addEventListener() {}, removeEventListener() {} }) }; // the loader asks for a page to put pictures on
const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js');
const side = f => ['L', 'R'].flatMap(f), N = n => `Bip01_${n}`;
// joint -> parent in the reduced chain, parents first. The library hangs the collar bones on the neck.
const JOINTS = [['Pelvis', null], ['Spine', 'Pelvis'], ['Spine1', 'Spine'], ['Spine2', 'Spine1'], ['Neck', 'Spine2'], ['Head', 'Neck'],
  ...side(s => [['Clavicle', 'Spine2'], ['UpperArm', 'Clavicle'], ['Forearm', 'UpperArm'], ['Hand', 'Forearm'], ['Thigh', 'Pelvis'], ['Calf', 'Thigh'], ['Foot', 'Calf'], ['Toe0', 'Foot']].map(([a, b]) => [`${s}_${a}`, /Spine2|Pelvis/.test(b) ? b : `${s}_${b}`]))];
const MAP = Object.fromEntries([['Body', 'Pelvis'], ['Hips', 'Spine'], ['Torso', 'Spine1'], ['Chest', 'Spine2'], ['Neck', 'Neck'], ['Head', 'Head'],
  ...side(s => [['Shoulder', 'Clavicle'], ['UpperArm', 'UpperArm'], ['LowerArm', 'Forearm'], ['Wrist', 'Hand'], ['UpperLeg', 'Thigh'], ['LowerLeg', 'Calf'], ['Foot', 'Foot'], ['Toe', 'Toe0']].map(([a, b]) => [`${a}.${s}`, `${s}_${b}`]))]);

function load(file) {
  const b = fs.readFileSync(file), warn = console.warn; console.warn = () => {}; // face joints without a counterpart
  try { return new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ''); } finally { console.warn = warn; }
}
function reader(scene) {
  const at = JOINTS.map(([n]) => scene.getObjectByName(N(n))), up = JOINTS.map(([, p]) => JOINTS.findIndex(j => j[0] === p)); at.forEach((o, i) => { if (!o) throw new Error(`no joint ${JOINTS[i][0]}`); });
  return { up, read() {
    scene.updateMatrixWorld(true); const Q = at.map(o => o.getWorldQuaternion(new Quaternion())), P = at.map(o => o.getWorldPosition(new Vector3()));
    return { P, Q, root: P[0].clone(), q: Q.map((q, i) => (up[i] < 0 ? q.clone() : Q[up[i]].clone().invert().multiply(q)).normalize()) };
  } };
}
// The hands of the figure hang with its arms; ours lie level, palm down, fingers out to the side. Turn from ours to the figure's.
const frame = (along, across) => { const x = along.clone().normalize(), y = new Vector3().crossVectors(across, x).normalize(); return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, new Vector3().crossVectors(x, y))); };
const palms = scene => Object.fromEntries(['L', 'R'].map(s => {
  const P = n => scene.getObjectByName(N(`${s}_${n}`)).getWorldPosition(new Vector3()), out = new Vector3(s === 'L' ? 1 : -1, 0, 0), back = new Vector3(0, 0, -1);
  return [`Wrist.${s}`, frame(P('Finger2').sub(P('Hand')), P('Finger4').sub(P('Finger1'))).multiply(frame(out, back).invert())];
}));
const memo = new Map();
function rest(file) {
  if (!memo.has(file)) { const scene = load(file), r = reader(scene), p = r.read(); memo.set(file, { turn: palms(scene), names: JOINTS.map(j => j[0]), parent: r.up, offset: p.P.map((v, i) => (r.up[i] < 0 ? new Vector3() : v.clone().sub(p.P[r.up[i]]).applyQuaternion(p.Q[r.up[i]].clone().invert()))), rest: p.q }); }
  return memo.get(file);
}

export function openFbx(file, figure, S, fps = 30) {
  const src = rest(figure), scene = load(file), clip = scene.animations[0], r = reader(scene), mixer = new AnimationMixer(scene), poses = []; mixer.clipAction(clip).play();
  const rt = makeRetarget(src, S.skel, MAP, AIM(MAP), undefined, src.turn);
  for (let k = 0, n = Math.floor(clip.duration * fps); k < n; k++) { mixer.setTime(k / fps); poses.push(rt.pose(r.read())); }
  return { poses, dt: 1 / fps, scale: rt.scale };
}
