// CC0 facade textures for ordinary buildings (scripts/patches/facade-pbr.mjs): files, loader tables, material mapping per kind,
// no new materials or draw calls, sampler budget, float precision anchor, licence records.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkManifest } from '../scripts/validate-assets.mjs';
import { WALL, ROOF } from '../src/worker-tables.js';
import { ROOF_PALETTE } from '../src/chunk-format.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = p => fs.readFileSync(root + p);
const SH = JSON.parse(read('public/data/streamer-shaders.json'));
const UI = SH.ui;
const hook = (sec, k) => SH[sec].find(([n]) => n === k)?.[1] || '';
const FILES = { villa_brick_albedo: 512, facade_detail_atlas: 1024 };

// 1. Files exist, are real WebP and decode to the expected power of two size (VP8 / VP8L / VP8X frame headers)
function webpSize(b) {
  assert.equal(b.toString('ascii', 0, 4), 'RIFF'); assert.equal(b.toString('ascii', 8, 12), 'WEBP');
  const c = b.toString('ascii', 12, 16);
  if (c === 'VP8 ') { assert.equal(b.readUIntBE(23, 3), 0x9d012a, 'VP8 start code'); return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; }
  if (c === 'VP8L') { assert.equal(b[20], 0x2f); const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
  if (c === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  throw new Error('unknown WebP chunk ' + c);
}
let bytes = 0;
for (const [n, px] of Object.entries(FILES)) {
  const b = read(`public/textures/${n}.webp`); bytes += b.length;
  assert.deepEqual(webpSize(b), [px, px], `${n} size`);
  assert.ok(b.length < 256 * 1024, `${n} under the 256 KB texture budget`);
}
assert.ok(bytes < 260 * 1024, `new facade textures ${bytes} B stay small`);

// 2. Loader tables: appended after bark (indices 11, 12 stay), albedo sRGB by the 'o' suffix rule, atlas linear, no 'b' prefix (bark repeat)
const iB = UI.pbr.indexOf('villa_brick_albedo'), iA = UI.pbr.indexOf('facade_detail_atlas');
assert.equal(UI.pbr[11], 'bark_albedo'); assert.equal(UI.pbr[12], 'bark_normal');
assert.deepEqual([iB, iA], [13, 14]);
assert.ok('villa_brick_albedo'.endsWith('o') && !'facade_detail_atlas'.endsWith('o'));
assert.ok(UI.pbr.every(n => n[0] !== 'b' || n.startsWith('bark')), 'only bark gets the 2.5x vertical repeat');
assert.deepEqual(UI.pbrB, [[1, 'uR01Walk', 'tR01WalkA', 'tR01WalkN', 9, 10]]);
for (const k of ['uR01Fac', 'tR01BrickA', 'tR01At', 'tR01Colour', 'tR01Data', 'uWallRough']) assert.ok(UI.r01[0].split(',').includes(k), `wall uniform ${k}`);
assert.ok(UI.hk.some(h => h[0] === 'wall' && h[1] === 'r01-wall-detail-v7-t45'), 'wall program cache key bumped');
assert.ok(UI.hk.some(h => h[0] === 'glass' && h[1] === 'seoul-parallax-glass-v4-t45'), 'glass program cache key bumped');

// 3. No new materials, hooks or draw calls: the wall material samples two more textures, nothing else is created
assert.deepEqual(Object.keys(UI.mats), ['wall', 'glass', 'shop', 'road', 'tree0', 'tree1', 'trunk']);
assert.equal(UI.hk.length, 4); assert.equal(UI.pbrM.length, 4); assert.ok(!UI.pbrM.some(([key]) => key === 'wall'));
const streamer = read('src/streamer.js').toString();
assert.equal((streamer.match(/new THREE\.Mesh\(/g) || []).length, 6, 'streamer.js mesh constructions unchanged');

// 4. Standard map, emissiveMap, envMap, dfgLUT, one shadow and street irradiance.
const wallCommon = hook('wall', 'common');
const hookSamplers = [...wallCommon.matchAll(/uniform (?:highp )?sampler2D(?:Array)? ([^;]+);/g)].flatMap(s => s[1].split(','));
assert.deepEqual(hookSamplers,['tR01Colour','tR01Data','tR01BrickA','tR01At','tScanTint','tScanRelief']);
assert.ok(6 + hookSamplers.length <= 12);
assert.equal(JSON.stringify(SH.wall).match(/surfaceRead\(tR01(?:Data|Colour),/g).length, 5);
assert.match(wallCommon,/textureGrad\(tR01At,[^;]*\.b,m,/);
assert.match(wallCommon,/surfaceRead\(tR01At,coord,[^;]*\.rg;/);
assert.ok(hook('wall','roughnessmap_fragment').includes('texture(tR01Data,vec3(vMapUv,2.)).g'));
// A point on the atlas has no anisotropic footprint. Either invalid
// sample (albedo or roughness) can black out the entire lit fragment.
const tinted = hook('wall', 'color_fragment'), grain = hook('wall', 'roughnessmap_fragment');
assert.match(tinted, /bool wPoint=max\(wfw\.x,wfw\.y\)<1e-5;/);
assert.match(tinted, /if\(wPoint\)\s*\{\s*diffuseColor=vec4\(diffuse\*vColor\.rgb,opacity\)\*textureLod\(map,vMapUv,0\.\);/);
assert.match(grain, /if\(wPoint\)wallGrain=textureLod\(tR01Data,vec3\(vMapUv,2\.\),0\.\)\.g;\s*roughnessFactor\*=wallGrain;/);
assert.ok(hook('wall','color_fragment').includes('surfaceRead(tR01Data,vec3(probeUV,2.)'));
assert.ok(streamer.includes('#ifndef USE_BATCHING_COLOR\\n#undef USE_BATCHING'));
for (const [channel,section] of [['Colour','color_fragment'],['Data','normal_fragment_maps']]) {
  for (const [uv,layer] of [['rfU',0],['wlU',1]])
    assert.ok(hook('wall',section).includes(`surfaceRead(tR01${channel},vec3(${uv},${layer}.)`));
}

// 5. Shader contract: local precision safe coordinates, flag guarded, night windows and weather untouched
const r01v = Object.fromEntries(SH.misc.r01v);
assert.ok(r01v.common.includes('uniform vec3 uR01O;varying vec3 vR01L;') && r01v.project_vertex.includes('vR01L=r01p.xyz-uR01O;'));
assert.ok(streamer.includes('uR01O: { value: new THREE.Vector3() }') && /Mr\(pos\.x \/ 8192\) \* 8192/.test(streamer), 'camera anchor on an 8192 m grid');
const col = hook('wall', 'color_fragment'), nrm = hook('wall', 'normal_fragment_maps'), emi = hook('wall', 'emissivemap_fragment');
assert.ok(!/vR01W[^;]*tR01At|tR01At[^;]*vR01W/.test(col), 'atlas never sampled with absolute world coordinates');
for (const s of ['wqM=vec2(dot(vR01L,wT),vR01L.y)', 'rqM=vec2(vR01L.x,-vR01L.z)*.390625', 'if(uR01Fac>.5){wlC=mix(r02Brk(', 'rCo=uR01Fac*S(.9,.97,rN.y)*step(9000.,vR01D)*(1.-rRf)'])
  assert.ok(col.includes(s), `wall color: ${s}`);
assert.ok(nrm.includes('wQb*(1.-wWm)') && nrm.includes('wQt*(1.-wWm)'), 'photo relief never on window glass');
assert.ok(!/R01At|R01Brick|wQb|wQt|rCo/.test(emi), 'night window emissive unchanged');
assert.ok(col.indexOf('rCo=uR01Fac') < col.indexOf('WSN*(.94+.12*wSn),wS)'), 'snow is layered over the roof coating');
// every tile size divides the 8192 m anchor grid, so roof and vertical texture phase survive an anchor move
for (const k of [1.0625, .625, .48828125, .390625]) { assert.ok(col.includes(String(k).replace(/^0/, '')) || wallCommon.includes(String(k).replace(/^0/, '')), `scale ${k} used`); assert.ok(Number.isInteger(8192 * k), `8192 m * ${k}`); }

// 6. Material mapping per kind, mirrored from the GLSL: wall archetype by palette colour (linear), green roofs by hue
const lin = c => c.map(v => v ** 2.2), S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const arch = c => { const [r, g, b] = lin(c), rb = (r - b) / Math.max(r + g + b, 1e-4); return rb < -.055 ? 0 : rb < .018 ? 5 : rb < .048 ? 3 : rb < .088 ? 1 : rb < .125 ? 2 : 4; };
const villa = WALL[2].map(arch);
assert.ok(villa.filter(a => a === 4).length >= 3, `villa palette has photo brick walls: ${villa}`);
assert.ok(villa.some(a => a === 1), `villa palette has tile-eligible beige walls: ${villa}`);
assert.ok(WALL[1].map(arch).every(a => a !== 4), 'apartment palette never turns to brick');
const green = c => { const [r, g, b] = lin(c); return S(.012, .035, g - Math.max(r, b)); };
assert.ok(green(ROOF_PALETTE[1]) > .9, 'urethane green roofs get worn coating patches');
for (const i of [2, 3, 4, 5, 8, 10, 14]) assert.equal(green(ROOF_PALETTE[i]), 0, `grey/dark roof ${i} keeps plain luminance detail`);
assert.ok(green(ROOF[2]) > .5 && green(ROOF[1]) === 0 && green(ROOF[0]) === 0, 'low house roofs: green coat, pale coat and grey');

// 7. Licence records
const manifests = ['facade-villa-brick-polyhaven', 'facade-detail-atlas-polyhaven'].map(id => {
  const fp = root + `contributions/assets/${id}.json`, doc = JSON.parse(fs.readFileSync(fp, 'utf8')), r = checkManifest(fp, doc);
  assert.deepEqual(r.errors, [], `${id} manifest valid`);
  assert.equal(doc.kind, 'texture'); assert.equal(doc.license, 'CC0-1.0'); assert.match(doc.sourceUrl, /^https:\/\/polyhaven\.com\/a\//);
  return doc;
});
assert.deepEqual(manifests.flatMap(m => m.files).sort(), Object.keys(FILES).map(n => `textures/${n}.webp`).sort(), 'every new texture has a manifest');
const assetsMd = read('docs/ASSETS.md').toString();
for (const s of [...Object.keys(FILES).map(n => n + '.webp'), 'red_brick_03', 'painted_concrete', 'painted_plaster_wall', 'long_white_tiles']) assert.ok(assetsMd.includes(s), `docs/ASSETS.md lists ${s}`);
for (const m of manifests) assert.ok(!/[\u00B7\u2013\u2014]/.test(JSON.stringify(m)), 'plain ASCII punctuation');

console.log(`[PASS] facade PBR textures: ${Object.keys(FILES).length} files ${(bytes / 1024).toFixed(1)} KB, wall samplers ${6 + hookSamplers.length}/16, villa archetypes ${villa.join('')}, 0 new materials`);
