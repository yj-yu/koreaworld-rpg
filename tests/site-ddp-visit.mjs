// Rules of the DDP visit (public/sites/ddp-visit-rules.js), and the baked wall against the model it was read from.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import * as r from '../public/sites/ddp-visit-rules.js';
import { wall, roof, COLS, FIRST, COURSE } from '../public/sites/ddp-visit-wall.js';
import { DESIGNS } from '../public/sites/ddp-visit-chair.js';
const T = s => Date.parse(s + ':00+09:00');
// winter 2026: 17 to 31 December, longer on Friday, Saturday and Christmas, past midnight on the last day
assert.equal(r.wallOn(T('2026-12-24T21:00'), 22.9), 'winter'); assert.equal(r.wallOn(T('2026-12-22T21:00'), 22.1), null); assert.equal(r.wallOn(T('2026-12-18T21:00'), 22.5), 'winter');
assert.equal(r.wallOn(T('2026-12-16T21:00'), 21), null); assert.equal(r.wallOn(T('2026-12-24T17:00'), 17.9), null); assert.equal(r.wallOn(T('2026-12-31T23:30'), 23.5), 'winter'); assert.equal(r.wallOn(T('2027-01-01T00:30'), .5), 'winter'); assert.equal(r.wallOn(T('2027-01-01T01:30'), 1.5), null);
assert.equal(r.wallOn(T('2026-09-05T20:00'), 20), 'autumn'); assert.equal(r.wallOn(T('2026-09-05T19:00'), 19), null); assert.equal(r.wallOn(T('2026-08-05T21:00'), 21), 'summer'); assert.equal(r.edition(T('2026-04-10T21:00')), null);
// lasers: five minutes each half hour from the hour of the season to 22:05
const jan = T('2026-01-10T18:00'), jul = T('2026-07-01T18:00'); assert.ok(r.laserOn(jan, 18.05) && !r.laserOn(jan, 18.2) && r.laserOn(jan, 18.55) && r.laserOn(jan, 22.05) && !r.laserOn(jan, 22.5) && !r.laserOn(jul, 19.05) && r.laserOn(jul, 20.05));
// programme: five pieces an edition, one after another, dark between them
for (const id in r.PROGRAM) { assert.equal(new Set(r.PROGRAM[id]).size, 5); assert.equal(r.pieceAt(id, r.PIECE * 2 + 3).name, r.PROGRAM[id][2]); assert.equal(r.pieceAt(id, r.PIECE * 5).name, r.PROGRAM[id][0]); } assert.ok(r.pieceAt('winter', .1).fade < .1 && r.pieceAt('winter', 20).fade === 1);
const cold = r.heatColor(-12), hot = r.heatColor(34); assert.ok(cold[2] > cold[0] && hot[0] > hot[2] && r.heatColor(undefined).every(v => v >= 0 && v <= 255));
// chairs: every theme can be met, and a wrong chair scores nothing
r.THEMES.forEach((t, i) => { let n = 0; for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) for (let c = 0; c < 7; c++) { const s = r.score([a, b, c], i); assert.ok(s >= 0 && s <= 3); n += s === 3; } assert.equal(n, 12); }); assert.equal(r.score(null, 0), 0); assert.equal(DESIGNS.length, r.SHAPES.length); assert.notEqual(r.themeOf(T('2026-12-24T12:00')), r.themeOf(T('2026-12-25T12:00')));
assert.equal(r.roofOpen(17, 'clear'), ''); assert.equal(r.roofOpen(20, 'clear'), 'hours'); assert.equal(r.roofOpen(12, 'snow'), 'weather');
const P = [[0, 5, 0, 0], [0, 6, 10, 10], [10, 6, 10, 20]], q = r.along(P, 15); assert.ok(q.x === 5 && q.z === 10 && Math.abs(q.yaw - Math.PI / 2) < 1e-9 && r.along(P, 5).y === 5.5);
const w = wall(), f = roof(); assert.equal(w.length, COLS * COURSE.length * 3); let len = 0; for (let i = 3; i < f.length; i += 3) { const d = Math.hypot(f[i] - f[i - 3], f[i + 2] - f[i - 1]) / 100; len += d; assert.ok(d < 4.5 && Math.abs(f[i + 1] - f[i - 2]) < 130, 'step on the roof'); } assert.ok(len > 340 && len < 400);
const glb = 'public/models/heroes/ddp.glb'; let checked = 0;
if (existsSync(glb)) {
  const [{ NodeIO }, { ALL_EXTENSIONS }, { MeshoptDecoder }] = await Promise.all([import('@gltf-transform/core'), import('@gltf-transform/extensions'), import('meshoptimizer')]); await MeshoptDecoder.ready;
  const root = (await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).read(glb)).getRoot(), node = root.listNodes().find(n => n.getName() === 'DDP_Skin'), M = node.getWorldMatrix(), prim = node.getMesh().listPrimitives()[0], A = prim.getAttribute('POSITION'), U = prim.getAttribute('TEXCOORD_0'), e = [], u = [];
  for (let i = 0; i < A.getCount(); i++) { U.getElement(i, u); const c = u[0] / 42 * 544, k = ((Math.round(c) - FIRST) % 544 + 544) % 544 / 2, j = COURSE.findIndex(v => Math.abs(v / 16 - u[1]) < .003); if (Math.abs(c - Math.round(c)) > .02 || k % 1 || k >= COLS || j < 0) continue; A.getElement(i, e); if (e[1] * M[5] + M[13] > 28.95) continue; const o = (k * COURSE.length + j) * 3; if (Math.hypot(...[0, 1, 2].map(n => e[n] * M[n * 5] + M[12 + n] - w[o + n] / 100)) < .05) checked++; }
  assert.ok(checked > COLS * COURSE.length * .95, 'the DDP model changed: read the wall again, ' + checked);
}
console.log('PASS site-ddp-visit', { roof: Math.round(len), wall: checked || 'model not here' });
