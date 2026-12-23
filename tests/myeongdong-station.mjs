import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LinearMipmapLinearFilter, Raycaster, Vector2, Vector3 } from 'three';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';
import sharp from 'sharp';
import { parseGlb, inspectGlb } from '../public/contribute/asset-checks.mjs';
import { decodeChunk } from '../src/chunk-decode.js';

const bytes = path => readFileSync('public/' + path);
const origin = JSON.parse(bytes('chunks/manifest.json')).origin;
const meta = JSON.parse(bytes('data/landmarks-meta.json')).meta;
const worldStatic = JSON.parse(bytes('data/world-static.json'));
const en = JSON.parse(bytes('i18n/en.json'));

function checkLandmark({ id, name, enName, chunkPath, h, ptsLen, maxTris, maxBytes, minTopMargin }) {
  const chunk = decodeChunk(new Uint8Array(bytes(chunkPath)).buffer);
  const matches = chunk.buildings.filter(b => Math.abs(b.h - h) < 0.2 && b.pts.length === ptsLen);
  assert.equal(matches.length, 1, `${id}: expected unique chunk footprint`);
  const fp = matches[0];
  const n = fp.pts.length / 2;
  let cx = 0, cz = 0;
  for (let i = 0; i < n; i++) { cx += fp.pts[2 * i]; cz += fp.pts[2 * i + 1]; }
  cx /= n; cz /= n;

  const entries = meta.filter(e => e.id === id);
  assert.equal(entries.length, 1, `${id}: expected single landmarks-meta entry`);
  const [asset] = entries;
  assert.equal(asset.name, name);
  assert.equal(en[name], enName);
  assert.ok(typeof worldStatic.landmarkDemY[id] === 'number', `${id}: missing landmarkDemY`);
  assert.ok(asset.inline && asset.approxFacade && asset.approxDims && !asset.far && asset.coll.length === 0);
  assert.ok(Math.abs(asset.h - fp.h) < 0.2);
  assert.ok(Math.abs((asset.lon - origin.lon) * origin.kx - cx) < 0.02, `${id}: lon mismatch`);
  assert.ok(Math.abs((origin.lat - asset.lat) * origin.kz - cz) < 0.02, `${id}: lat mismatch`);

  const glb = bytes(asset.glb);
  const model = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  const draws = model.meshes.flatMap(m => m.primitives);
  const triangles = draws.reduce((sum, p) => sum + model.accessors[p.indices].count / 3, 0);
  assert.equal(draws.length, 2, `${id}: expected 2 draw calls (panel + glow)`);
  assert.ok(triangles <= maxTris && glb.length <= maxBytes, `${id}: budget exceeded (${triangles} tris, ${glb.length} bytes)`);
  assert.equal(model.materials.filter(m => m.emissiveFactor?.some(v => v > 0)).length, 1, `${id}: expected 1 emissive material`);

  for (const node of model.nodes) {
    const a = model.accessors[model.meshes[node.mesh].primitives[0].attributes.POSITION];
    const yAt = y => (node.translation?.[1] || 0) + (node.scale?.[1] || 1) * y / (a.normalized ? 32767 : 1);
    assert.ok(yAt(a.min[1]) > 4.5, `${id}: leave storefronts visible`);
    assert.ok(yAt(a.max[1]) < fp.h - minTopMargin, `${id}: leave rooftop sign space visible`);
  }
  return { id, triangles, bytes: glb.length };
}

const migliore = checkLandmark({
  id: 'migliore-myeongdong', name: '명동 밀리오레', enName: 'Migliore Myeongdong',
  chunkPath: 'chunks/c_1_1.bin', h: 78.0, ptsLen: 52, maxTris: 4800, maxBytes: 75000, minTopMargin: -8
});
const hana = checkLandmark({
  id: 'hana-bank-hq', name: '하나은행 본점', enName: 'Hana Bank HQ',
  chunkPath: 'chunks/c_0_0.bin', h: 110.0, ptsLen: 26, maxTris: 2600, maxBytes: 48000, minTopMargin: 2.0
});
// A flat, emissive quad over each lit bay produced a bright, featureless
// checkerboard. The office and lobby now share the daytime glass atlas,
// with independent UVs for the reflected light and illuminated interior.
const bank = meta.find(e => e.id === hana.id);
const glb = bytes(bank.glb), info = inspectGlb(glb);
assert.deepEqual(info.textures.map(t => [t.w,t.h]), [[256,256]]);
const {json,bin} = parseGlb(glb);
const {byteOffset=0,byteLength}=json.bufferViews[json.images[0].bufferView];
const rgb=await sharp(bin.subarray(byteOffset,byteOffset+byteLength)).removeAlpha().raw().toBuffer();
const parts = await landmarkMeshes(bank);
const rooms = parts.filter(m => m.material.emissiveMap);
assert.equal(rooms.length,1);
const {material,geometry} = rooms[0];
assert.equal(material.map.source,material.emissiveMap.source);
const uv = new Vector2();
for (const [tex,key,offset] of [[material.map,'uv',0],[material.emissiveMap,'uv1',.5]]) {
  assert.equal(tex.channel,offset*2);
  tex.updateMatrix();
  const attr = geometry.getAttribute(key);
  assert.equal(attr.count,geometry.getAttribute('position').count);
  for (let j=0;j<attr.count;j++) {
    uv.fromBufferAttribute(attr,j).applyMatrix3(tex.matrix);
    assert.ok(uv.x>offset && uv.x<offset+.5 && uv.y>0 && uv.y<1,'Hana atlas bleed');
  }
}

// Cast into the actual compressed glass along every footprint edge, even
// the short south-east arc. A reversed winding or an open vertical seam
// could otherwise expose a second, unrelated pattern of generic windows.
const block = decodeChunk(new Uint8Array(bytes('chunks/c_0_0.bin')).buffer);
const tower = block.buildings.find(b=>Math.abs(b.h-bank.h)<.2 && b.pts.length===26);
const cx=(bank.lon-origin.lon)*origin.kx, cz=(origin.lat-bank.lat)*origin.kz;
const points=Array.from({length:13},(_,i)=>[tower.pts[i*2]-cx,tower.pts[i*2+1]-cz]);
const normals=points.map(([x,z],i)=>{
  const [x1,z1]=points[(i+1)%points.length];
  return new Vector3(z-z1,0,x1-x).normalize(); // clockwise ring in this tile
});
const variation = new Set();
let dark=0, lit=0;
for (const [i,[x,z]] of points.entries()) {
  const [x1,z1]=points[(i+1)%points.length];
  for (const t of [0,.25,.5,.75]) {
    // Probe the shared mitre along its bisector. The 70 cm north return
    // is partially behind the adjacent pane when viewed head-on.
    const n=t ? normals[i] : normals[i].clone().add(normals.at(i-1)).normalize();
    const ray=new Raycaster(new Vector3(),n.clone().negate(),0,.5);
    // Use a pitch different from the estimated four metre storeys.
    for (let y=6; y<107.5; y+=3.57) {
      ray.ray.origin.set(x+t*(x1-x),y,z+t*(z1-z)).addScaledVector(n,.5);
      const hit=ray.intersectObject(rooms[0],false)[0];
      assert.ok(hit && hit.distance>.25 && hit.distance<.48,'Hana open edge '+[i,t,y]);
      if (t && y>=13 && y<=102) {
        uv.copy(hit.uv1).applyMatrix3(material.emissiveMap.matrix);
        const pixel=3*(Math.floor(256*uv.x)+256*Math.floor(256*uv.y));
        const g=rgb[pixel+1];
        if (g<55) dark++;
        if (g>125) lit++;
        variation.add(g);
      }
    }
  }
}
assert.ok(dark>lit && lit>4 && variation.size>=8,'Hana office lighting flattened');

// On the south face, a subpixel blade repeated across the whole bank
// produced broad diagonal bands at street scale. Sample the first surface,
// including the panel mesh, so a row of individual blades cannot hide the
// filtered fluting behind it. Keep vertical contrast for the near view.
assert.ok(material.map.generateMipmaps && material.map.minFilter===LinearMipmapLinearFilter);
const south=new Raycaster(new Vector3(),new Vector3(0,0,-1),0,1);
let edges=0, last=Infinity;
for(let j=0;j<256;j++) {
  south.ray.origin.set(330.5+.05*j-cx,46,26.1-cz);
  const hit=south.intersectObjects(parts,false)[0];
  assert.equal(hit?.object===rooms[0],true,'Hana unfiltered south blade');
  uv.copy(hit.uv).applyMatrix3(material.map.matrix);
  const g=rgb[3*(Math.floor(256*uv.x)+256*Math.floor(256*uv.y))+1];
  if (g>115 && last<=115) edges++;
  last=g;
}
assert.ok(edges>=20 && edges<40,'Hana south fluting lost');
console.log('[PASS] Myeongdong & Euljiro 1-ga facades (Migliore Myeongdong, Hana Bank HQ)', migliore, hana);
