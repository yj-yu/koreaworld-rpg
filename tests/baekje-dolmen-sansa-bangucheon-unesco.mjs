import { Box3, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { prepareLandmarkMaterial } from '../src/surface-highlights.js';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { validateBytes } from 'gltf-validator';
import { inspectGlb, checkGlbStats, checkManifestDoc } from '../public/contribute/asset-checks.mjs';
import { templeName } from '../public/journey/bell-core.js';
import { checkManifest } from '../scripts/validate-assets.mjs';
import { getManifestOrigin, latLonToXZ } from '../scripts/lib/heritage-park-kit.mjs';

const preIntegration = process.argv.includes('--pre-integration');
const FORBIDDEN_PUNCT = /[\u2014\u2013\u00b7]/;
const HANGUL_RE = /[\uAC00-\uD7A3\u1100-\u11FF\u3130-\u318F]/;
const PRIVATE_PATH_RE = new RegExp(['', 'home', ''].join('/') + '|' + ['', 'Users', ''].join('/') + '|[A-Za-z]:\\\\Users\\\\');

function readJsonClean(rel) {
  const raw = readFileSync(rel, 'utf8');
  assert.equal(FORBIDDEN_PUNCT.test(raw), false, `${rel}: contains forbidden punctuation`);
  return JSON.parse(raw);
}

// Verify generator, batch JSON, and test source files have zero forbidden punctuation and zero private paths.
for (const srcRel of [
  'scripts/lib/baekhwajeong.mjs',
  'scripts/gen-baekje-dolmen-sansa-bangucheon-unesco.mjs',
  'tests/baekje-dolmen-sansa-bangucheon-unesco.mjs',
  'scripts/regional-landmarks/batches/baekje-dolmen-sansa-bangucheon-unesco.json',
]) {
  const src = readFileSync(srcRel, 'utf8');
  assert.equal(FORBIDDEN_PUNCT.test(src), false, `${srcRel}: contains forbidden punctuation`);
  assert.equal(PRIVATE_PATH_RE.test(src), false, `${srcRel}: contains private filesystem path`);
}

const EXPECTED_SPECS = [
  { id: 'buyeo-busosanseong-nakhwaam', maxSkirtY: -9.0, temple: null },
  { id: 'buyeo-neungsanri-tombs', maxSkirtY: -6.2, temple: null },
  { id: 'buyeo-naseong-east-gate', maxSkirtY: -9.0, temple: null },
  { id: 'hwasun-dolmen-park', maxSkirtY: -6.2, temple: null },
  { id: 'ulsan-bangudae-petroglyphs', maxSkirtY: -6.2, temple: null },
  { id: 'gongju-magoksa-daegwangbojeon', maxSkirtY: -6.2, temple: '마곡사' },
];
const SPEC_BY_ID = new Map(EXPECTED_SPECS.map(s => [s.id, s]));

function rectUnionArea(boxes) {
  const xs = [...new Set(boxes.flatMap(b => [b[0], b[1]]))].sort((a, b) => a - b);
  let area = 0;
  for (let i = 0; i < xs.length - 1; i++) {
    const segs = boxes
      .filter(b => b[0] <= xs[i] && b[1] >= xs[i + 1])
      .map(b => [b[2], b[3]])
      .sort((a, b) => a[0] - b[0]);
    if (!segs.length) continue;
    let [s, e] = segs[0];
    let z = 0;
    for (let j = 1; j < segs.length; j++) {
      if (segs[j][0] <= e) e = Math.max(e, segs[j][1]);
      else {
        z += e - s;
        [s, e] = segs[j];
      }
    }
    area += (xs[i + 1] - xs[i]) * (z + e - s);
  }
  return area;
}

const batchPath = 'scripts/regional-landmarks/batches/baekje-dolmen-sansa-bangucheon-unesco.json';
const batch = readJsonClean(batchPath);
assert.equal(batch.batch, 'baekje-dolmen-sansa-bangucheon-unesco');
assert.equal(batch.testFile, 'tests/baekje-dolmen-sansa-bangucheon-unesco.mjs');
assert.deepEqual(batch.landmarks.map(l => l.hero.id), EXPECTED_SPECS.map(s => s.id));

const worldStatic = JSON.parse(readFileSync('public/data/world-static.json', 'utf8'));
const landmarksMeta = JSON.parse(readFileSync('public/data/landmarks-meta.json', 'utf8')).meta;
const treeClear = JSON.parse(readFileSync('public/data/landmark-tree-clear.json', 'utf8')).circles;
const enJson = JSON.parse(readFileSync('public/i18n/en.json', 'utf8'));
const chunksManifest = JSON.parse(readFileSync('public/chunks/manifest.json', 'utf8'));
const bakedChunks = chunksManifest.chunks || {};
const O = getManifestOrigin();
const distM = (lat1, lon1, lat2, lon2) => Math.hypot((lon1 - lon2) * O.kx, (lat2 - lat1) * O.kz);

const magoksaPagoda = worldStatic.heroLandmarks.find(h => h.id === 'gongju-magoksa-pagoda');
assert.ok(magoksaPagoda, 'gongju-magoksa-pagoda must exist in world-static.json');

const seenNames = new Set();
const seenEnNames = new Set();
const summary = [];

for (let i = 0; i < batch.landmarks.length; i++) {
  const entry = batch.landmarks[i];
  const { hero, demY, meta, treeClear: tc, i18n } = entry;
  const id = hero.id;
  const spec = SPEC_BY_ID.get(id);
  assert.ok(spec, `unexpected id ${id}`);

  assert.equal(meta.id, id, `${id}: hero.id/meta.id mismatch`);
  assert.equal(hero.kr, 1, `${id}: kr must be 1`);
  assert.equal(hero.est, 1, `${id}: est must be 1`);
  assert.equal(hero.gu.startsWith('서울'), false, `${id}: gu must be outside Seoul`);
  assert.ok(Number.isFinite(demY) && demY >= -5 && demY <= 2000, `${id}: invalid demY=${demY}`);

  // Seoul 25-gu bbox & bakedChunks exclusion
  assert.ok(Number.isFinite(hero.lat) && hero.lat > 33 && hero.lat < 39, `${id}: invalid lat`);
  assert.ok(Number.isFinite(hero.lon) && hero.lon > 124 && hero.lon < 132, `${id}: invalid lon`);
  const inSeoul25Gu = hero.lat > 37.413 && hero.lat < 37.715 && hero.lon > 126.764 && hero.lon < 127.184;
  assert.equal(inSeoul25Gu, false, `${id}: lies inside Seoul 25-gu bounding box`);
  const [sx, sz] = latLonToXZ(hero.lat, hero.lon);
  const ck = `${Math.floor(sx / 500)},${Math.floor(sz / 500)}`;
  assert.equal(Object.prototype.hasOwnProperty.call(bakedChunks, ck), false, `${id}: lands inside baked chunk ${ck}`);

  // Temple-bell invariant check: ONLY gongju-magoksa-daegwangbojeon maps to 마곡사 within < 400 m of gongju-magoksa-pagoda
  assert.equal(templeName(hero.name), spec.temple, `${id}: unexpected templeName("${hero.name}")=${templeName(hero.name)}`);
  if (id === 'gongju-magoksa-daegwangbojeon') {
    const dPagoda = distM(hero.lat, hero.lon, magoksaPagoda.lat, magoksaPagoda.lon);
    assert.ok(dPagoda >= 18 && dPagoda < 23, `${id}: distance to gongju-magoksa-pagoda ${dPagoda.toFixed(1)} m outside [18, 23)`);
  }

  // External clearance >= 250 m against all existing non-batch landmarks (allowing authentic Magoksa hall-to-pagoda pairing)
  for (const existing of worldStatic.heroLandmarks) {
    if (SPEC_BY_ID.has(existing.id)) continue;
    if (id === 'gongju-magoksa-daegwangbojeon' && existing.id === 'gongju-magoksa-pagoda') continue;
    const dExt = distM(hero.lat, hero.lon, existing.lat, existing.lon);
    assert.ok(dExt >= 250, `${id} vs ${existing.id}: external clearance ${dExt.toFixed(1)} m < 250 m`);
  }

  // The two neighbouring Neungsan-ri sites have mapped centres 325 m apart.
  for (let j = i + 1; j < batch.landmarks.length; j++) {
    const other = batch.landmarks[j];
    const dSib = distM(hero.lat, hero.lon, other.hero.lat, other.hero.lon);
    const ids=[id,other.hero.id];
    if(ids.includes('buyeo-neungsanri-tombs') && ids.includes('buyeo-naseong-east-gate')){
      const [wall,tombs]=id==='buyeo-naseong-east-gate'?[entry,other]:[other,entry];
      assert.ok(wall.hero.lon<tombs.hero.lon && wall.hero.lat<tombs.hero.lat);
      assert.ok(Math.abs(dSib-325)<3 && dSib-wall.meta.r-tombs.meta.r>170);
      continue;
    }
    assert.ok(dSib >= 500, `${id} vs ${other.hero.id}: distance ${dSib.toFixed(1)} m < 500 m`);
  }

  // CC-BY-SA-4.0 asset manifest validation (including forbidden punctuation & private path hygiene)
  const manPath = `contributions/assets/${id}.json`;
  assert.equal(existsSync(manPath), true, `${manPath}: missing manifest`);
  const manRaw = readFileSync(manPath, 'utf8');
  assert.equal(FORBIDDEN_PUNCT.test(manRaw), false, `${manPath}: contains forbidden punctuation`);
  assert.equal(PRIVATE_PATH_RE.test(manRaw), false, `${manPath}: contains private filesystem path`);
  const manifest = JSON.parse(manRaw);
  const mCheck = checkManifest(path.resolve(manPath), manifest);
  assert.deepEqual(mCheck.errors, [], `${manPath}: checkManifest errors: ${mCheck.errors.join('; ')}`);
  assert.deepEqual(mCheck.warnings, [], `${manPath}: checkManifest warnings: ${mCheck.warnings.join('; ')}`);
  const manRes = checkManifestDoc(manifest, id, manPath, rel => readFileSync(`public/${rel}`));
  assert.deepEqual(manRes.errors, [], `${id}: checkManifestDoc errors: ${manRes.errors.join('; ')}`);
  assert.deepEqual(manRes.warnings, [], `${id}: checkManifestDoc warnings: ${manRes.warnings.join('; ')}`);
  assert.equal(manifest.kind, 'landmark');
  assert.equal(manifest.license, 'CC-BY-SA-4.0');
  assert.equal(manifest.author, 'yj-yu');
  assert.equal(manifest.ownWork, true);
  assert.equal(manifest.noBrands, true);
  assert.equal(manifest.aiAssisted, true);
  assert.deepEqual(manifest.files, [meta.glb]);
  assert.ok(Math.abs(manifest.origin[0] - hero.lon) < 1e-4 && Math.abs(manifest.origin[1] - hero.lat) < 1e-4, `${id}: origin must be [lon, lat]`);

  // GLB validator + lean budget + bounds + draw calls + texture budgets
  const glbPath = `public/${meta.glb}`;
  assert.equal(existsSync(glbPath), true, `${glbPath}: missing GLB`);
  const glbBuf = readFileSync(glbPath);
  const report = await validateBytes(new Uint8Array(glbBuf));
  assert.equal(report.issues.numErrors, 0, `${id}: gltf-validator errors: ${JSON.stringify(report.issues.messages)}`);
  assert.equal(report.issues.numWarnings, 0, `${id}: gltf-validator warnings: ${JSON.stringify(report.issues.messages)}`);

  const stats = inspectGlb(glbBuf);
  const statRes = checkGlbStats(stats, 'landmark', glbPath);
  assert.deepEqual(statRes.errors, [], `${id}: checkGlbStats errors: ${statRes.errors.join('; ')}`);
  assert.deepEqual(statRes.warnings, [], `${id}: checkGlbStats warnings: ${statRes.warnings.join('; ')}`);

  const [minX, minY, minZ] = stats.min;
  const [maxX, maxY, maxZ] = stats.max;
  const spanX = maxX - minX;
  const spanZ = maxZ - minZ;
  const halfDiag = Math.hypot(spanX, spanZ) / 2;

  const park=id==='hwasun-dolmen-park';
  const engraved=id==='ulsan-bangudae-petroglyphs';
  const pavilion=id==='buyeo-busosanseong-nakhwaam';
  const temple=id==='gongju-magoksa-daegwangbojeon';
  assert.equal(stats.drawCalls, temple || engraved || pavilion ? 3 : 2, id);
  assert.equal(stats.textures.length, temple || pavilion ? 4 : engraved ? 3 : 0, id);
  assert.ok(glbBuf.length < (temple ? 1536 : engraved ? 1024 : pavilion ? 640 : 100) * 1024, id+' exceeds byte budget');
  assert.ok(stats.tris >= 1100 && stats.tris <= (temple ? 30000 : engraved ? 10000 : pavilion ? 16000 : 4500), id+' exceeds triangle budget');
  assert.ok(spanX >= 22 && spanZ >= 22, `${id}: footprint ${spanX.toFixed(1)}x${spanZ.toFixed(1)}m < 22m`);
  assert.ok(minY <= -6.0 && minY <= spec.maxSkirtY && minY >= -10.5, `${id}: minY=${minY.toFixed(2)} not in [-10.5, ${spec.maxSkirtY}]`);
  assert.ok(Math.abs(maxY - hero.h) <= 0.5, `${id}: maxY=${maxY.toFixed(2)} vs hero.h=${hero.h}`);

  const gltfJson = JSON.parse(glbBuf.toString('utf8', 20, 20 + glbBuf.readUInt32LE(12)));
  const mats = gltfJson.materials || [];
  assert.equal(mats.filter(m => m.emissiveFactor?.some(v => v > 0)).length, temple || pavilion ? 2 : engraved ? 3 : 1, id+' emissive materials');
  if(pavilion){
    assert.ok(Math.hypot(sx+5830,sz-141387)<.1);
    assert.equal(meta.plat.length,8);
    assert.equal(meta.coll.filter(c=>c.length===6).length,4);
    if(!preIntegration){
      assert.deepEqual(landmarksMeta.find(m=>m.id===id),meta);
      assert.deepEqual(worldStatic.heroLandmarks.find(h=>h.id===id),hero);
    }
    const {NodeIO}=await import('@gltf-transform/core');
    const {ALL_EXTENSIONS}=await import('@gltf-transform/extensions');
    const {Matrix4,Ray}=await import('three');
    const doc=await new NodeIO().registerExtensions(ALL_EXTENSIONS).readBinary(glbBuf);
    const triangles=[];
    for(const node of doc.getRoot().listNodes()){
      const matrix=new Matrix4().fromArray(node.getWorldMatrix());
      for(const p of node.getMesh()?.listPrimitives()||[]){
        const idx=p.getIndices(),pos=p.getAttribute('POSITION');
        const vertex=i=>new Vector3().fromArray(pos.getElement(idx.getScalar(i),[])).applyMatrix4(matrix);
        for(let k=0;k<idx.getCount();k+=3)triangles.push([vertex(k),vertex(k+1),vertex(k+2)]);
      }
    }
    function cast(origin,dir){
      const ray=new Ray(new Vector3(...origin),new Vector3(...dir)),point=new Vector3();
      let dist=Infinity;
      for(const [a,b,c] of triangles)if(ray.intersectTriangle(a,b,c,false,point))dist=Math.min(dist,ray.origin.distanceTo(point));
      return dist;
    }
    for(const {pts,h} of meta.plat){
      const [x,z]=pts.reduce(([a,b],[u,v])=>[a+u/pts.length,b+v/pts.length],[0,0]);
      const c=Math.cos(meta.ry),s=Math.sin(meta.ry);
      const y=5.8-cast([x*c-z*s,5.8,z*c+x*s],[0,-1,0]);
      assert.ok(Math.abs(y-h)<.02,'walkable step at '+[x,z,h,y]);
    }
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      const t=cast([0,5.68,0],[Math.cos(a),0,Math.sin(a)]);
      assert.ok(t>1.89&&t<2.01,'missing post '+i);
    }
    assert.ok(cast([0,5.65,0],[0,0,1])>3.6,'stair entrance');
    const top=(x,z)=>11-cast([x,11,z],[0,-1,0]);
    assert.ok(top(0,0)>9.78 && top(3.48,0)>top(0,3.04)+.25,'hexagonal hip and curved eaves');
  }
  if(temple){
    const tower=readFileSync('public/models/heroes/gongju-magoksa-pagoda.glb');
    const report=await validateBytes(tower);
    assert.equal(report.issues.numErrors+report.issues.numWarnings,0);
    const model=JSON.parse(tower.toString('utf8',20,20+tower.readUInt32LE(12)));
    assert.equal(model.textures.length,1);
    assert.equal(model.materials.length,2);
    assert.ok(model.materials.every(m=>m.emissiveTexture.index===0 && m.extras.receiveShadow));
    const parts=model.meshes.flatMap(m=>m.primitives);
    assert.equal(parts.reduce((sum,p)=>sum+model.accessors[p.indices].count/3,0),8712);
    assert.ok(Math.abs(Math.max(...parts.map(p=>model.accessors[p.attributes.POSITION].max[1]))-8.6)<.01);

    const blocked=(x,z)=>meta.coll.some(([l,r,a,b])=>x>=l&&x<=r&&z>=a&&z<=b);
    assert.ok(blocked(-6.5,0) && blocked(0,-27.5));
    assert.ok(!blocked(0,4.7) && blocked(2,4.7));
    assert.ok(!blocked(-10.5,-15) && blocked(0,-15));
    assert.equal(meta.plat.length,34);
    const levels=meta.plat.map(p=>p.h);
    assert.deepEqual(levels.slice(0,3),[1.02,5.42,6.27]);
    const steps=[0,...levels.slice(3,8).reverse(),1.02,...levels.slice(8,30).reverse(),5.42,...levels.slice(30).reverse(),6.27];
    for(let i=1;i<steps.length;i++)assert.ok(steps[i]>=steps[i-1] && steps[i]-steps[i-1]<.201);
    assert.ok(gltfJson.images.some(t=>t.name==='Tile courses'));
    assert.equal(mats.filter(m=>m.extras?.receiveShadow).length,2);
    if(!preIntegration){
      assert.deepEqual(landmarksMeta.find(e=>e.id===id),meta);
      assert.deepEqual(worldStatic.heroLandmarks.find(e=>e.id===id),hero);
    }
  }
  if(engraved){
    const face=gltfJson.meshes.flatMap(m=>m.primitives).find(p=>mats[p.material].name==='Bangudae shale');
    const pos=gltfJson.accessors[face.attributes.POSITION];
    const [w,h]=pos.max.map((v,i)=>v-pos.min[i]);
    assert.ok(Math.abs(w-10)<.4 && Math.abs(h-4)<.5);
    const mat=mats[face.material];
    assert.equal(mat.emissiveTexture.index,mat.pbrMetallicRoughness.baseColorTexture.index);
    if(!preIntegration){
      const live=landmarksMeta.find(m=>m.id===id);
      assert.deepEqual(live.plat,meta.plat);
      assert.deepEqual(live.coll,meta.coll);
    }
    // Trace the centre line from the uphill approach to the rail.
    let last=2.64;
    for(let i=0;i<=145;i++){
      const z=-16.74+i*.1;
      assert.ok(!meta.coll.some(([l,r,a,b])=>l<.4 && r>-.4 && z>=a && z<=b));
      const y=Math.max(...meta.plat.filter(({pts})=>z>=pts[0][1] && z<=pts[2][1]).map(p=>p.h));
      assert.ok(Number.isFinite(y) && Math.abs(last-y)<=.25,'broken deck at '+z);
      last=y;
    }
  }

  // Meta, walkable collision bounds, treeClear, and i18n checks
  assert.ok(meta.approxFacade && meta.approxDims && meta.far === false && meta.emissiveNight > 0);
  assert.ok(meta.r >= Math.ceil(halfDiag), `${id}: meta.r=${meta.r} < ceil(halfDiag)=${Math.ceil(halfDiag)}`);
  assert.ok(meta.yOff >= -0.8 && meta.yOff <= 0.2, `${id}: meta.yOff=${meta.yOff} outside [-0.8, 0.2]`);
  assert.ok(Array.isArray(meta.coll) && meta.coll.length >= 2 && JSON.stringify(meta.coll).length < 1500, `${id}: invalid meta.coll`);
  for (const box of meta.coll) {
    const rotatedRail=pavilion && box.length===6 && Number.isFinite(box[5]);
    assert.ok(Array.isArray(box) && (box.length===5||rotatedRail), id+' invalid collision bounds');
    assert.ok(box[0] < box[1] && box[2] < box[3] && box[4] > 0, `${id}: degenerate coll box`);
    assert.ok(box[0] >= minX - 1.5 && box[1] <= maxX + 1.5 && box[2] >= minZ - 1.5 && box[3] <= maxZ + 1.5, `${id}: coll box exceeds GLB bounds`);
  }
  const collRatio = rectUnionArea(meta.coll) / (spanX * spanZ);
  assert.ok(collRatio > 0.15 && collRatio < 0.65, `${id}: coll union ratio ${(collRatio * 100).toFixed(1)}% outside (15%, 65%)`);
  if (park) {
    // Compare the smaller exhibit with the standalone original in metres.
    const load = async buf => (await new GLTFLoader().parseAsync(Uint8Array.from(buf).buffer, '')).scene;
    const original = await load(readFileSync('public/models/heroes/hwasun-pingmaebawi-dolmen.glb'));
    const exhibit = await load(glbBuf);
    exhibit.position.set(1.2, -.04, 3.8);
    exhibit.updateMatrixWorld();
    original.updateMatrixWorld();
    const mesh = exhibit.children.find(child => child.material?.name === 'hwasun_dolmen_park_panel');
    assert.ok(mesh, 'missing park surface');
    const points = mesh.geometry.attributes.position;
    const bounds = new Box3(), p = new Vector3();
    for (let i = 0; i < points.count; i++) {
      p.fromBufferAttribute(points, i).applyMatrix4(mesh.matrixWorld);
      if (Math.abs(p.x) < 4 && Math.abs(p.z) < 3 && p.y >= -.002) bounds.expandByPoint(p);
    }
    assert.ok(bounds.min.distanceTo(new Vector3(-3.65, 0, -2.5)) < .005);
    assert.ok(bounds.max.distanceTo(new Vector3(3.65, 4.3, 2.5)) < .005);
    const hit = (at, dir, scene = exhibit) => new Raycaster(new Vector3(...at), new Vector3(...dir))
      .intersectObject(scene)[0]?.point;
    for (const x of [-3.5, -3, -2.5, -1, 0, 1, 2, 2.5, 3, 3.3]) {
      const crown = scene => hit([x, 5, 0], [0, -1, 0], scene)?.y;
      assert.ok(Math.abs(crown(exhibit) - crown(original)) < .12, 'crown at x=' + x);
    }
    // Cross each support below the cap and probe the open underside.
    for (const [x,z] of [[-1.42,1.82],[-.27,1.89],[-1.47,-.84],[.71,-1.20],[1.92,.46]]) {
      for (const sign of [-1, 1]) {
        const width = sign * (hit([x,.13,z], [sign,0,0])?.x - x);
        assert.ok(width > .3 && width < .8, 'missing support at ' + [x,z]);
      }
    }
    const underside = hit([.3,.05,.8], [0,1,0])?.y;
    assert.ok(underside > .28 && underside < .44);
    const face = (x,y) => hit([x,y,3], [0,0,-1])?.z;
    for (const y of [1.65, 2.15, 2.55]) {
      const depth = face(-.01,y) - face(.56,y);
      assert.ok(depth > .15 && depth < .32, 'inscription recess');
    }
    assert.ok(face(.21,2.74) > face(.59,2.74) + .01 && face(.1,1.4) > face(.1,1.32) + .02);
    prepareLandmarkMaterial(mesh.material, undefined, null, null, id);
    assert.ok(mesh.material.userData.receiveShadow && mesh.material.emissive.r > mesh.material.emissive.b);
    const shader = { vertexShader: '#include <begin_vertex>', fragmentShader: '#include <emissivemap_fragment>' };
    mesh.material.onBeforeCompile(shader);
    assert.match(shader.vertexShader, /vPark\.xyz = position \* metres/);
    assert.equal(mesh.material.defines.GANGHWA, undefined);
    assert.match(shader.fragmentShader, /totalEmissiveRadiance \*= diffuseColor/);
    for (const box of meta.coll) {
      const overlapsWalkwayZ = box[2] < 4.2 && box[3] > 1.4;
      const overlapsWalkwayX = box[0] < 14.8 && box[1] > -14.8;
      assert.equal(overlapsWalkwayZ && overlapsWalkwayX, false, `${id}: coll box ${JSON.stringify(box)} blocks z: 1.4..4.2 walkway`);
    }
  }

  assert.ok(Array.isArray(tc) && tc.length === 4 && tc[2] >= Math.ceil(halfDiag), `${id}: invalid treeClear`);
  assert.ok(Math.abs(tc[0] - hero.lat) < 1e-5 && Math.abs(tc[1] - hero.lon) < 1e-5, `${id}: treeClear coords mismatch`);

  assert.equal(seenNames.has(hero.name), false, `${id}: duplicate Korean name`);
  seenNames.add(hero.name);
  for (const key of [hero.name, hero.gu]) {
    const tr = i18n[key];
    assert.ok(typeof tr === 'string' && tr.trim().length > 0 && !HANGUL_RE.test(tr), `${id}: invalid i18n for "${key}"`);
    assert.ok(!FORBIDDEN_PUNCT.test(key) && !FORBIDDEN_PUNCT.test(tr), `${id}: forbidden punctuation in i18n`);
    if (Object.prototype.hasOwnProperty.call(enJson, key)) {
      assert.equal(enJson[key], tr, `${id}: i18n["${key}"] conflicts with en.json`);
    }
  }
  assert.equal(seenEnNames.has(i18n[hero.name]), false, `${id}: duplicate English name`);
  seenEnNames.add(i18n[hero.name]);

  if (preIntegration) {
    assert.equal(worldStatic.heroLandmarks.filter(h => h.id === id).length, 0, `${id}: already present in world-static.json`);
  } else {
    assert.equal(worldStatic.heroLandmarks.filter(h => h.id === id).length, 1, `${id}: missing from world-static.json`);
    assert.equal(typeof worldStatic.landmarkDemY[id], 'number', `${id}: missing landmarkDemY`);
    assert.equal(landmarksMeta.filter(m => m.id === id).length, 1, `${id}: missing from landmarks-meta.json`);
    assert.ok(treeClear.some(c => Math.abs(c[0] - hero.lat) < 0.001 && Math.abs(c[1] - hero.lon) < 0.001 && c[2] >= Math.floor(halfDiag)), `${id}: missing tree-clear circle`);
    assert.equal(enJson[hero.name], i18n[hero.name], `${id}: en.json missing name translation`);
    assert.equal(enJson[hero.gu], i18n[hero.gu], `${id}: en.json missing gu translation`);
  }

  summary.push({
    id,
    tris: stats.tris,
    kb: +(glbBuf.length / 1024).toFixed(1),
    draws: stats.drawCalls,
    collPct: +(collRatio * 100).toFixed(1),
    y: `${minY.toFixed(2)}..${maxY.toFixed(2)}m`,
  });
}

console.log(`[PASS] Wave G Batch G3 Baekje/Dolmen/Sansa/Bangucheon UNESCO (${preIntegration ? 'pre-integration' : 'integrated'})`, summary);
