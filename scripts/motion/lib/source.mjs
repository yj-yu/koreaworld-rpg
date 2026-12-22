// Opens a recording and retargets it onto the shared skeleton at 60 frames a second.
import fs from 'node:fs';
import { Quaternion, Vector3 } from 'three';
import { parseBVH } from './bvh.mjs';
import { bvhPose, bvhSkel, facing, fk } from './pose.mjs';
import { makeRetarget } from './retarget.mjs';
import { MAPS, AIM } from './skeleton.mjs';

// The actor's own upright stance is a better zero than the file's: it keeps the back and head level.
function tPose(bvh, src) {
  const id = n => src.names.indexOf(n); let best = null, low = -Infinity;
  for (let f = 0; f < Math.min(500, bvh.frames.length); f += 5) {
    const p = bvhPose(bvh, f), W = fk(src, p).P, up = v => Math.abs(v.y) / v.length();
    const arms = ['Left', 'Right'].reduce((a, s) => a - up(W[id(`${s}Elbow`)].clone().sub(W[id(`${s}Shoulder`)])) - up(W[id(`${s}Wrist`)].clone().sub(W[id(`${s}Elbow`)])), 0);
    const legs = ['Left', 'Right'].reduce((a, s) => a + up(W[id(`${s}Ankle`)].clone().sub(W[id(`${s}Hip`)])), 0);
    if (arms + legs > low) { low = arms + legs; best = { p, W, score: arms + legs }; }
  }
  if (best.score < .8) throw new Error(`no upright stance at the start (${best.score.toFixed(2)})`);
  best.p.q[0].premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -facing(best.W, id('LeftHip'), id('RightHip'))));
  // the actor's arms droop a little there, so the arms keep the file's exact T pose
  return best.p.q.map((q, i) => (/Collar|Shoulder|Elbow|Wrist/.test(src.names[i]) ? new Quaternion() : q));
}

export function openTake(file, kind, S, cut) {
  const bvh = parseBVH(fs.readFileSync(file, 'utf8')), src = bvhSkel(bvh), map = MAPS[kind];
  // CMU files hold a T pose in frame 0. 100STYLE takes begin with the actor standing in one
  if (kind === 'cmu') src.rest = bvhPose(bvh, 0).q;
  else src.rest = tPose(bvh, src);
  const rt = makeRetarget(src, S.skel, map, AIM(map)), step = Math.max(1, Math.round(1 / 60 / bvh.dt));
  const a = Math.max(kind === 'cmu' ? 1 : 0, cut?.[0] ?? 0), b = Math.min(bvh.frames.length, cut?.[1] ?? Infinity), poses = [];
  for (let f = a; f < b; f += step) poses.push(rt.pose(bvhPose(bvh, f)));
  return { poses, dt: bvh.dt * step, scale: rt.scale };
}

export const mirrorPose = (skel, p) => { // swap left and right; every rest rotation mirrors across x
  const q = p.q.map((_, i) => { const n = skel.names[i], j = skel.names.indexOf(n.replace(/\.([LR])$/, (_, s) => (s === 'L' ? '.R' : '.L'))), o = p.q[j]; return new Quaternion(o.x, -o.y, -o.z, o.w); });
  const root = p.root.clone(); root.x *= -1; return { root, q };
};
