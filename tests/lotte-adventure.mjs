// Lotte World Adventure: the real outline with a glass vault in place of a plain block, and the way in to the long bridge.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeChunk, decodeHLOD } from '../src/chunk-format.js';
import { heightAt } from '../scripts/bake-props.mjs';

const read = p => readFileSync('public/' + p), json = p => JSON.parse(read(p));
const catalog = json('data/landmarks-meta.json'), en = json('i18n/en.json'), manifest = json('chunks/manifest.json'), O = manifest.origin;
const inside = (p, a, b) => { let hit = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [c, d] = p[i], [e, f] = p[j]; if ((d > b) !== (f > b) && a < (e - c) * (b - d) / (f - d) + c) hit = !hit; } return hit; };
const m = catalog.meta.find(k => k.id === 'lotte-adventure'), island = catalog.meta.find(k => k.id === 'magic-island');
assert.ok(m?.approxDims && m.approxFacade);
assert.equal(en['롯데월드 어드벤처'], 'Lotte World Adventure');
const place = k => [(k.lon - O.lon) * O.kx, (O.lat - k.lat) * O.kz], [x, z] = place(m), [ix, iz] = place(island);
const roof = (a, b) => Math.max(0, ...m.coll.filter(c => inside(c.pts, a + ix - x, b + iz - z)).map(c => c.h)); // metres from the island
assert.ok(Math.abs(roof(-60, -200) - 34.3) < 1.5, 'flat roof');
assert.ok(roof(-159, -210) > 40, 'vault over the hall');
assert.equal(roof(-60, -118), 0, 'open air over the bridge');
const lot = decodeChunk(read('chunks/c_21_12.bin')).buildings[0];
for (let i = 0; i < lot.pts.length; i += 2) assert.ok(roof(lot.pts[i] - ix, lot.pts[i + 1] - iz) > lot.h, 'old wall outside the model');
const { bridgeLine: [[bx, bz], [cx, cz]] } = JSON.parse(readFileSync('scripts/blender/data/a79-magic-island-osm.json'));
const t = 6 / Math.hypot(cx - bx, cz - bz);
assert.ok(roof(bx - (cx - bx) * t, bz - (cz - bz) * t) > 0 && !roof(bx + (cx - bx) * t, bz + (cz - bz) * t), 'the bridge starts at the wall');
const far = decodeHLOD(Uint8Array.from(read(manifest.hlod.file)).buffer).filter(b => Math.hypot(b.cx - x, b.cz - z) < 25);
assert.ok(far.every(b => Math.abs(b.w - 120) > .1 || Math.abs(b.d - 120) > .1 || b.h < 35), 'old block in the far city');
// The street side is as high as the pavement before it, so no door is buried.
for (let a = -270; a <= -45; a += 5) { const h = [-128, -122, -116].map(b => heightAt(a + ix, b + iz)); assert.ok(h.every(v => Math.abs(v - heightAt(a + ix, -110 + iz)) < .35), 'hump at ' + a); }
console.log('Lotte World Adventure ok');
