// Joint turns of a few recorded poses, for draping clothes on a seated body.
// node poses.mjs <motion.bin> <out.json> clip:phase ...
import fs from 'node:fs';
import { openMotion, makePose, samplePose } from '../../public/avatar/motion-clips.js';
const [file, out, ...want] = process.argv.slice(2), bank = openMotion(fs.readFileSync(file)), pose = makePose(bank), o = {};
for (const w of want) {
  const [name, phase] = w.split(':'), c = bank.clips.get(name); if (!c) throw new Error(`no clip ${name}`);
  samplePose(c, +phase, pose); o[w] = { root: [...pose.root], turn: { ...bank.hands.relaxed, ...Object.fromEntries(bank.bones.map((b, i) => [b, [...pose.q.subarray(i * 4, i * 4 + 4)]])) } };
}
fs.writeFileSync(out, JSON.stringify(o));
