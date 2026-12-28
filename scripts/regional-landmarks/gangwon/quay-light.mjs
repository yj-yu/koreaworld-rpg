// Gangneung landing only. Bake lit panes and reflected light into the existing
// matte draw, leaving the bulbs in the original glow draw. No runtime lights.
import { readFileSync, writeFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { validateBytes } from 'gltf-validator';
import { bakeEntryLight, glass } from '../../lib/entry-light.mjs';
import { registerFiles } from '../../watermark-assets.mjs';
import { checkGlbStats, inspectGlb } from '../../../public/contribute/asset-checks.mjs';

const { abs, cos, exp, max } = Math;
const pool = (d, r) => exp(-(d*d)/(r*r));
const span = (v, a, b, r) => pool(max(0, a-v, v-b), r);

function wash(x, y, z, r, g, b) {
  const u = abs(x+9.6), dz = abs(z-33.6), pane = glass(r,g,b);
  const door = span(u, 0, 2.38, .84);
  const entry = span(dz, 3, 5.5, .9) * span(y, .22, 3.4, .63);
  const counter = span(x, -18.67, -12.83, .76) * span(z, 29.51, 30.22, .64);
  const canopy = (z < 33.6 ? span(u, 0, 6.1, .5) : span(u, 0, 9.8, .6));
  const sign = pool(z-28.3, .27) * span(y, 3.5, 4.6, .17) * span(u, 0, 4.63, .19);
  // Keep the existing dark blue strokes readable on the illuminated fascia.
  if (sign > .38 && r < .12) return [0, .0012];
  let warm = entry * (.031*canopy + .046*door + .061*counter) + .173*sign;
  let cool = entry * .012;
  if (pane && dz < 4 && y < 8.08) {
    const band = cos(x*1.27 + (z>33.6 ? 1.52 : .9))**2;
    warm += (y < 3.03 ? .069*band + .14*door + .087*counter : .028*band)*span(u, 0, 10.32, .35);
    cool += .083 * (.44 + .56*band);
  }
  for (const cx of [4.45, 9.45]) {
    const q = pool(x-cx, 1.84) * pool(z-33.8, 1.84);
    warm += q * (.048 + .263*pool(y-2.6, .52));
  }
  const shed = pool(x-13.6, 1.32)*pool(z-31.52, 1.52);
  warm += .12 * shed * span(y, 1.2, 2.74, .74);
  for (const cx of [-29, 17.6]) cool += .055*pool(x-cx, 2.24)*pool(z-30.84, 3.1);
  if (r < .043 && b < .32) return [.28*warm, .32*cool];
  return [warm, cool + .012 * pool(z-40.16, 1.26) * pool(y-.4, .62)];
}

const file = 'public/models/heroes/ferry-gangneung-port.glb';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.readBinary(readFileSync(file));
for (const [i, name] of ['matte', 'glow'].entries()) {
  const node = doc.getRoot().listNodes().find(n => n.getName() === name);
  const standardCount = Number(process.argv[2+i]);
  const [primitive] = node.getMesh().listPrimitives();
  if (!(standardCount > 0 && standardCount % 3 === 0 && standardCount < primitive.getIndices().getCount())) {
    throw Error('Build both detail levels in gen_hero_ferry_gangneung_port.py');
  }
  node.setExtras({ ...node.getExtras(), standardCount, detailWithin: 270, everyDevice: true });
}
bakeEntryLight(doc, 'matte', wash);
writeFileSync(file, await io.writeBinary(doc));
registerFiles([file]);
const bytes = readFileSync(file);
const stats = inspectGlb(bytes);
const { errors } = checkGlbStats(stats, 'landmark', 'ferry-gangneung-port');
const { issues } = await validateBytes(new Uint8Array(bytes));
if (errors.length || issues.numErrors) throw Error(JSON.stringify({errors, issues}));
console.log('Gangneung landing', stats.tris, 'triangles,', stats.drawCalls, 'draws,', bytes.length, 'bytes');
