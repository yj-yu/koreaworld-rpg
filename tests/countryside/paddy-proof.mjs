// Manual, CPU only. Run in the patched checkout with dependencies installed.
// mkdir -p /tmp/paddy-base
// git archive b3ad60862e package.json public/countryside/paddy public/countryside/field/calendar.js public/nature | tar -x -C /tmp/paddy-base
// node tests/countryside/paddy-proof.mjs /tmp/paddy-base paddy-proof.svg
// Use an SVG outside the working tree for review. The baseline only supplies
// plantsNear. Both passes use the same renderer, clock, input and measurement.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from '../../src/three-ns.js';
import { CELL } from '../../public/nature/farmland-plan.js';
import { latitude } from '../../public/countryside/field/calendar.js';
import { LONG, WIDE, U0, V0, encode, decode, paddyAt } from '../../public/countryside/paddy/blocks.js';
import { RICE } from '../../public/countryside/paddy/calendar.js';
import { standsOf } from '../../public/countryside/paddy/look.js';
import { plantMesh, writePlants } from '../../public/countryside/paddy/plants.js';
import { plantsNear } from '../../public/countryside/paddy/rows.js';

const [root, out] = process.argv.slice(2);
assert(root && out?.endsWith('.svg'), 'Expected a trusted baseline tree and an output .svg path');
const file = resolve(root, 'public/countryside/paddy/rows.js');
const sha = createHash('sha256').update(readFileSync(file, 'utf8').replaceAll('\r\n', '\n')).digest('hex');
assert.equal(sha, 'bfc36e33d93d048ce6a0c4e12679fb65c0fde5396ec22fb3549c124c95c98131', 'Use b3ad60862e');
const { plantsNear: oldRows } = await import(pathToFileURL(file).href);
const { mesh } = plantMesh(THREE);
const m = mesh.instanceMatrix.array;
const kinds = mesh.geometry.getAttribute('aKind').array;

// Ground at zero height and no obstructions. Decode final strip endpoints
// in game metres relative to the viewer. Single hills have no strip span.
function measure(generate, x, z, angle, crop, lat, near) {
  const code = (i, j) => encode(i, j, angle, crop);
  const job = generate(x, z, { code, stands: standsOf(lat, 233), near, open: () => true });
  let step;
  do step = job.next(); while (!step.done);
  writePlants(mesh, step.value, x, z, () => 0);
  assert.equal(mesh.count, step.value.length);
  const strips = [];
  for (let k = 0; k < mesh.count; k++) {
    if (kinds[4 * k]) continue;
    const o = k * 16;
    const px = m[o + 12], pz = m[o + 14];
    const half = kinds[4 * k + 2] / 2;
    const dx = half * m[o], dz = half * m[o + 2];
    const i = Math.floor((x + px) / CELL), j = Math.floor((z + pz) / CELL);
    const block = decode(code(i, j));
    const turn = [Math.cos(block.angle), Math.sin(block.angle)];
    const at = e => paddyAt(i, j, block.draw, turn, x + px + e * dx, z + pz + e * dz).id;
    strips.push({ px, pz, dx, dz, crossed: at(-1) !== at(0) || at(1) !== at(0) });
  }
  return { count: mesh.count, strips, crossed: strips.filter(s => s.crossed).length };
}

// Synthetic rotation sweep about a fixed origin, independent of the scene
// shown below. Three crop calendars, 120 bearings and the two draw ranges.
function sweep(generate, near) {
  let count = 0, crossed = 0, peak = 0;
  for (let n = 0; n < 120; n++) {
    const x = Math.round(-6660 + Math.cos(n) * 380);
    const z = Math.round(196888 + Math.sin(n * 3) * 320);
    const result = measure(generate, x, z, n * Math.PI / 60, n % 3 + 1, 35.8, near);
    count += result.count;
    crossed += result.crossed;
    peak = Math.max(peak, result.count);
  }
  return { count, crossed, peak };
}

const totals = [.7, 1].map(near => {
  const before = sweep(oldRows, near), after = sweep(plantsNear, near);
  console.log({ near, before, after });
  assert(before.crossed > 0 && after.crossed === 0);
  assert(after.peak <= before.peak && Math.abs(after.count / before.count - 1) < .001);
  return { near, before, after };
});

// Only the anchor and derived latitude are geographic inputs. No claim is
// made that a rice field actually occupies this estimated service location.
const data = new URL('../../public/data/country/towns.json', import.meta.url);
const [, x, z] = JSON.parse(readFileSync(data)).towns.find(([name]) => name === '전북|김제시|백산면');
const before = measure(oldRows, x, z, 0, RICE, latitude(z), 1);
const after = measure(plantsNear, x, z, 0, RICE, latitude(z), 1);
console.log({ x, z, before: before.crossed, after: after.crossed, instances: [before.count, after.count] });
assert(before.crossed > 0 && !after.crossed);
assert.equal(before.count, after.count);
mesh.geometry.dispose();
mesh.material.dispose();
mesh.dispose();

const ink = '#14342f', red = '#c83722', teal = '#00795e', gold = '#edc675';
const sheet = [`<svg xmlns="http://www.w3.org/2000/svg" width="1320" height="850" viewBox="0 0 1320 850">
<title>Paddy bank regression at Baeksan, Gimje</title>
<desc>Plan view of synthetic rice strips drawn from Three.js mesh buffers at an estimated town position. Red strips cross banks. Green strips stay inside.</desc>
<rect width="1320" height="850" fill="#f9faf6"/>
<g font-family="Arial, sans-serif" fill="${ink}">`];
const text = (x, y, str, size = 17, weight = 400, colour = ink) =>
  sheet.push(`<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${colour}">${str}</text>`);
text(44, 48, 'Rice strips at paddy banks', 34, 700);
text(44, 80, `Baeksan-myeon, Gimje / estimated game anchor (${x}, ${z}) m / day index 233 / full range`);
text(44, 106, 'Flat simulated rice blocks with east-west rows. Plan view from Three.js instance buffers. Single hills omitted.');
const n = a => Number(a.toFixed(3));
const line = (s, colour, width) => sheet.push(`<path d="M${n(s.px - s.dx)} ${n(s.pz - s.dz)}L${n(s.px + s.dx)} ${n(s.pz + s.dz)}" stroke="${colour}" stroke-width="${width}"/>`);
const offset = (v, start) => (Math.floor(v / CELL) + .5) * CELL - v + start;
function panel(left, title, layers) {
  text(left, 155, title, 21, 700);
  sheet.push(`<svg x="${left}" y="174" width="392" height="392" viewBox="-66 -66 132 132" overflow="hidden">
  <rect x="-66" y="-66" width="132" height="132" fill="#e8efe6"/>`);
  for (let u = offset(x, U0); u <= 66; u += LONG) sheet.push(`<path d="M${u} -66v132" stroke="${gold}" stroke-width="1.4"/>`);
  for (let v = offset(z, V0); v <= 66; v += WIDE) sheet.push(`<path d="M-66 ${v}h132" stroke="${gold}" stroke-width="1.4"/>`);
  layers();
  sheet.push('<path d="M-60 59h10m-10 -1v2m10 -2v2" stroke="#14342f" stroke-width=".6"/><text x="-48" y="60.5" font-size="4.6">10 m</text></svg>');
}
const corrected = new Set(before.strips.filter(s => s.crossed).map(s => s.px + ',' + s.pz));
const changed = s => corrected.has(s.px + ',' + s.pz);
assert.equal(after.strips.filter(changed).length, before.crossed);
panel(44, `Before / ${before.crossed} crossings`, () => {
  for (const s of before.strips) line(s, s.crossed ? red : '#729786', s.crossed ? .84 : .29);
});
panel(464, 'After / 0 crossings', () => {
  for (const s of after.strips) line(s, changed(s) ? teal : '#729786', changed(s) ? .84 : .29);
});
panel(884, 'Changed strips only', () => {
  for (const s of before.strips) if (s.crossed) line(s, red, .6);
  for (const s of after.strips) if (changed(s)) line(s, teal, .78);
});
text(44, 595, 'Red / crosses a bank', 17, 700, red);
text(464, 595, 'Green / corrected orientation', 17, 700, teal);
text(884, 595, 'Gold / bank centreline', 17, 700, '#8a610a');
text(44, 642, 'Separate rotation sweep / 120 synthetic samples per range', 22, 700);
const fmt = value => value.toLocaleString('en-US');
for (const [i, { near, before: a, after: b }] of totals.entries()) {
  const y = 684 + i * 35;
  text(44, y, near === 1 ? 'Full range' : 'Reduced range', 18, 700);
  text(240, y, `Crossings ${fmt(a.crossed)} to ${b.crossed}`);
  text(540, y, `Instances ${fmt(a.count)} to ${fmt(b.count)}`);
  text(940, y, `Peak ${fmt(a.peak)} to ${fmt(b.peak)}`);
}
text(44, 766, 'Crossing means a strip tip and centre belong to different paddies. Instance totals include single hills.');
text(44, 796, 'The sweep cycles through rice, barley and ryegrass calendars. These counts describe simulated geometry only.');
text(44, 826, 'Baseline b3ad60862e / tests/countryside/paddy-proof.mjs', 15, 400, '#4a685e');
sheet.push('</g></svg>');
writeFileSync(out, sheet.join('\n') + '\n');
