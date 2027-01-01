#!/usr/bin/env node
// Cuts long quiet takes of the Microsoft Rocketbox library (MIT) into public/avatar-assets/motion-more.bin.
//   node scripts/motion/more.mjs --fbx <folder with the .fbx takes> --figures <folder with f.fbx, m.fbx> --rig <folder with skeleton-woman.glb, skeleton-man.glb>
// The library is not in the repository: https://github.com/microsoft/Microsoft-Rocketbox, Assets/Animations. Terms: LICENSE-DATA.md.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { loadSkeleton } from './lib/skeleton.mjs';
import { openFbx } from './lib/fbx.mjs';
import { analyse, stillCandidates, closeLoop, upright, hipWidth, levelSeat, flatFeet, toFloor, contacts, lockFeet, measure } from './lib/loop.mjs';
import { packMotion } from './lib/pack.mjs';
import { MORE } from './clips.mjs';

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const FBX = arg('fbx'), FIG = arg('figures'), RIG = arg('rig'), OUT = arg('out', 'public/avatar-assets/motion-more.bin'), ONLY = arg('only', '').split(',').filter(Boolean);
if (!FBX || !FIG || !RIG) { console.error('need --fbx, --figures and --rig'); process.exit(1); }
const S = loadSkeleton(path.join(RIG, 'skeleton-woman.glb')), M = loadSkeleton(path.join(RIG, 'skeleton-man.glb')), { skel, B, leg } = S, cm = v => (v * 100).toFixed(1).padStart(5), clips = [];
for (const { name, take, kind, min = 12, max = 20, meta = {} } of MORE) {
  if (ONLY.length && !ONLY.includes(name)) continue;
  const file = path.join(FBX, `${take}.fbx`), t = openFbx(file, path.join(FIG, `${take[0]}.fbx`), S), A = analyse(skel, t.poses, t.dt, B), c = stillCandidates(A, t.dt, { min, max, trim: .3, step: 5 })[0];
  if (!c) throw new Error(`no loop in ${take}`);
  const clip = Object.assign(closeLoop(t.poses, A, c, Math.round(c.T * 12)), { name, meta: { kind, ...meta } });
  if (kind === 'stand') { upright(skel, clip, B); hipWidth(skel, clip, B); } else levelSeat(skel, clip, B, S.restWorld); flatFeet(skel, clip, B); toFloor(skel, clip, B);
  const on = contacts(skel, clip, B, { slow: kind === 'sit' ? 99 : .22 }), a = measure(skel, clip, B, on), r = lockFeet(skel, clip, B, on, 4), b = measure(skel, clip, B, on);
  const k = M.leg / leg, man = { ...clip, frames: clip.frames.map(p => { const root = p.root.clone().multiplyScalar(k); root.y += M.skel.offset[0].y - skel.offset[0].y * k; return { root, q: p.q }; }) }, m = measure(M.skel, man, M.B, on);
  console.log(name.padEnd(9), take.padEnd(32), `${clip.T.toFixed(1)}s from ${(c.i * t.dt).toFixed(1)}`, '| seam', cm(c.seam), b.seam.toFixed(2), '| slide raw', cm(a.slide), 'locked', cm(b.slide), 'man', cm(m.slide), '| sink', cm(b.sink), cm(m.sink), '| float', cm(b.float), cm(m.float), '| drop', cm(r.drop), 'miss', cm(r.miss));
  clips.push(clip);
}
const bin = packMotion({ version: 1, bones: skel.names, hands: {}, credit: 'Microsoft Rocketbox, Copyright (c) 2020 Microsoft, MIT License' }, clips, leg, skel.offset[0].y);
fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, bin);
console.log(`${clips.length} clips, ${(bin.length / 1024).toFixed(0)} KB, ${(zlib.gzipSync(bin, { level: 9 }).length / 1024).toFixed(0)} KB gzip`);
