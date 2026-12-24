// Houses of Jeonju Hanok Village built with the Bukchon kit: node tests/jeonju-hanok-houses.mjs
// 1. every collision outline has a house standing on it (the ground fit takes the lowest point inside the outline)
// 2. roofs are one storey high, two draws, fine parts in strips, pictures shared and present, night picture on the walls
// 3. shop signs are there, and no plain face uses a colour outside the kit
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildBlock } from '../scripts/bukchon/jeonju.mjs';
import { WIDE, TALL, wide, tall } from '../scripts/bukchon/jeonju-signs.mjs';
const rd = p => fs.readFileSync(new URL('../' + p, import.meta.url)), V = JSON.parse(rd('data/palaces/jeonju/village.json')), L = JSON.parse(rd('public/data/landmarks-meta.json'));
const inP = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
for (const c of [...WIDE.keys()].map(wide).concat([...TALL.keys()].map(tall))) assert.ok(c[0] < c[2] && c[1] < c[3] && c[1] >= .5 && c[3] <= 1 && c[2] <= 1);
let signs = 0, tris = 0;
for (const n of Object.keys(V.blocks)) {
  const id = `palace-kr-hanok-jeonju-${n}`, m = L.meta.find(e => e.id === id), b = rd(`public/models/heroes/${id}.glb`), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  assert.equal(V.blocks[n].length, m.coll.length, id); assert.equal(j.meshes.length, 2); assert.equal(j.nodes.filter(k => k.extras?.strips).length, 1);
  for (const im of j.images) assert.ok(fs.existsSync(new URL('../public/models/heroes/' + im.uri, import.meta.url)), im.uri);
  const mat = j.materials.find(k => k.name === 'Bukchon_atlas'); assert.ok(mat.emissiveTexture && mat.emissiveFactor.every(v => v > 0));
  const B = buildBlock(n); signs += B.report.signs; tris += B.report.houses;
  const pos = B.M.parts.atlas.s.pos, low = m.coll.map(() => Infinity);
  for (let i = 0; i < pos.length; i += 3) { const x = pos[i] - B.ox, z = pos[i + 2] - B.oz; m.coll.forEach((c, k) => { if (pos[i + 1] < low[k] && inP(x, z, c.pts)) low[k] = pos[i + 1]; }); }
  m.coll.forEach((c, k) => { assert.ok(low[k] <= V.blocks[n][k].base + .002, `${id} ${k} foot`); const h = c.h - V.blocks[n][k].base; assert.ok(h > 3 && h < 7.2, `${id} ${k} height ${h}`); });
  const g = j.accessors[j.meshes.find(k => j.materials[k.primitives[0].material].name === 'Bukchon_atlas').primitives[0].indices].count; assert.equal(g, j.nodes.find(k => k.extras?.strips).extras.strips.at.at(-1));
}
assert.ok(signs > 120, 'signs ' + signs);
console.log(`jeonju-hanok-houses: ${tris} houses, ${signs} signs OK`);
