// One small generated frame and mesh check both sides of the protocol.
// The 17 visits and the playable bundle stay in the manual test suite.
import '../tools/pc/world/test.mjs';
import '../tools/pc/world/test-slots.mjs';
import '../tools/pc/world/test-detail.mjs';
import '../tools/pc/world/test-entrances.mjs';
import '../tools/pc/world/test-wardrobe.mjs';
// These two suites share the private PC profile hook. Wait for the
// import-time setup and teardown before testing the worker in this VM.
await import('../tools/pc/world/test-minds.mjs');
await import('../tools/pc/world/test-skate-bindings.mjs');

// A national build must cover both kinds of landmark, even on a machine
// without Chromium for optional window maps. Sample one heritage building.
{
  const {default:assert}=await import('node:assert/strict');
  const {readFileSync}=await import('node:fs');
  const {locations,selectedSites}=await import('../tools/pc/world/landmarks.mjs');
  const {proceduralModels}=await import('../tools/pc/world/procedural-landmarks.mjs');
  const {readModel}=await import('../tools/pc/gltf.mjs');
  const {meta}=JSON.parse(readFileSync(new URL('../public/data/landmarks-meta.json',import.meta.url)));
  assert.deepEqual(selectedSites('atlas').map(p=>p.row.id),meta.map(m=>m.id));
  for (const {site,row} of locations) {
    if (site.seaLevel) assert.ok(row.fixed,site.id);
    assert.equal(row.asset,site.glb?.slice(0,-4)??'models/procedural/'+site.id);
  }
  const source=locations.find(p=>p.row.id==='bosingak');
  assert.ok(selectedSites('world',[source.row.tile]).includes(source));
  const previous=globalThis.fetch;
  const build=await proceduralModels({paint:false});
  assert.equal(globalThis.fetch,previous);
  const {glb}=await build(source.row.id);
  const model=(await readModel(glb)).getRoot();
  const timber=model.listMaterials().find(m=>m.getName()==='heritage');
  assert.equal(timber.getExtras().vertexLight,'always');
  const [day,dusk,night]=timber.getExtras().lampRamp;
  assert.ok(0<day && day<dusk && dusk<night);
  assert.ok(model.listMeshes().length>1);
  await assert.rejects(build('no-such-builder'),/Missing landmark builder/);
  console.log('[PASS] Atlas source coverage, sea-level heights and on-approach heritage lighting');
}

// Exercise both windings, offset floor ranges and welded, scaled vertices.
// Keep every frame inside the same footprint and out of the source GLB.
{
  const {default:assert}=await import('node:assert/strict');
  const {readFileSync}=await import('node:fs');
  const {landmarkDetail}=await import('../tools/pc/world/landmark-art.mjs');
  const {inspect}=await import('../tools/pc/catalog.mjs');
  const {readModel}=await import('../tools/pc/gltf.mjs');
  for (const name of ['songdo-campustown-rise-a','yongho-w','wonju-nhis','cheonan-pentaport-101']) {
    const id='models/heroes/'+name;
    const raw=readFileSync(new URL('../public/'+id+'.glb',import.meta.url));
    const model=await landmarkDetail(id,raw);
    const base=await inspect(raw,id),addition=await inspect(model.glb,id);
    assert.ok(addition.triangles>0 && addition.triangles%6===0);
    assert.ok(addition.bounds.every((x,i)=>i<3 ? x>=base.bounds[i] : x<=base.bounds[i]));
    const root=(await readModel(model.glb,id)).getRoot();
    assert.equal(root.listMeshes().length,1);
    assert.equal(root.listTextures().length,0);
    assert.equal(await landmarkDetail(id,model.glb),undefined);
    assert.equal(await landmarkDetail(id+'-unrelated',raw),undefined);
  }
  // This close-up is already part of the browser model.
  const detailed='models/heroes/busan-ipark-1';
  assert.equal(await landmarkDetail(detailed,readFileSync(new URL('../public/'+detailed+'.glb',import.meta.url))),undefined);
  console.log('[PASS] Original window grids, one extra mesh and no duplicated texture or placement');
}
// Nothing else ran this one, so it stayed broken after the road input it reads changed.
await import('../tools/pc/world/test-crossings.mjs');
