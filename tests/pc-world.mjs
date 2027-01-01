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
await import('../tools/pc/world/test-rooms.mjs');

// A national build must cover both kinds of landmark, even on a machine
// without Chromium for optional window maps. Sample one heritage building.
{
  const {default:assert}=await import('node:assert/strict');
  const {readFileSync}=await import('node:fs');
  const {locations,selectedSites,modelIds}=await import('../tools/pc/world/landmarks.mjs');
  const {parks}=await import('../tools/pc/world/park-sites.mjs');
  const {SITES}=await import('../public/places/sites.js');
  const {yards}=await import('../tools/pc/world/yard-sites.mjs');
  const {withParks}=await import('../src/landmarks/ballpark-entry.js');
  const {proceduralModels}=await import('../tools/pc/world/procedural-landmarks.mjs');
  const {readModel}=await import('../tools/pc/gltf.mjs');
  const {meta}=JSON.parse(readFileSync(new URL('../public/data/landmarks-meta.json',import.meta.url)));
  const sourceIds=withParks(meta,parks,new Map(),lon=>lon,lat=>lat).map(m=>m.id);
  sourceIds.push(...SITES.filter(s=>yards.includes(s)).map(s=>s.id));
  assert.deepEqual(selectedSites('atlas').map(p=>p.row.id),sourceIds);
  assert.equal(new Set(sourceIds).size,sourceIds.length);
  assert.deepEqual(locations.filter(p=>p.site.park).map(p=>p.row.id),parks.map(p=>p.id));
  const shells=new Map(meta.map(s=>[s.id,s.glb])),keys=new Set(modelIds('atlas'));
  for (const {site,row} of locations) {
    if (site.seaLevel) assert.ok(row.fixed,site.id);
    if (site.park) {
      assert.equal(site.glb,undefined);
      assert.equal(site.previousGlb,shells.get(site.id));
      assert.ok(selectedSites('world',[row.tile]).some(p=>p.row.id===row.id));
      if (site.previousGlb) assert.ok(keys.has(row.asset));
      if (site.park.district)
        assert.equal(locations.find(p=>p.row.id===site.park.district).site.parkCut,site.id);
    }
    assert.equal(row.asset,(site.glb??site.previousGlb)?.slice(0,-4)??'models/procedural/'+site.id);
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
  const {getBounds}=await import('@gltf-transform/core');
  for (const s of yards) {
    const {row}=locations.find(p=>p.row.id===s.id);
    assert.equal(row.radius,s.r);
    assert.ok(row.fixed && row.y===0 && selectedSites('world',[row.tile]).some(p=>p.row===row));
    const {glb}=await build(s.id);
    assert.equal(globalThis.fetch,previous);
    const root=(await readModel(glb)).getRoot();
    const {min,max}=getBounds(root.listScenes()[0]);
    assert.ok(min[1]>-50 && max[1]<250 && max[1]-min[1]>4,s.id);
    for (const k of [0,2]) assert.ok(min[k]>-s.r && max[k]<s.r && max[k]-min[k]>25,s.id);
    assert.equal(root.listTextures().length,0);
    assert.ok(root.listMeshes().length>=2);
  }
  await assert.rejects(build('no-such-builder'),/Missing landmark builder/);
  console.log('[PASS] Atlas source coverage, sea-level heights and on-approach heritage lighting');
}

// Exercise both windings, offset floor ranges and welded, scaled vertices.
// Keep every frame inside the same footprint and out of the source GLB.
{
  const {default:assert}=await import('node:assert/strict');
  const {readFileSync}=await import('node:fs');
  const {landmarkDetail,pairedWindows,paintedBars,paintedSills}=await import('../tools/pc/world/landmark-art.mjs');
  const {inspect}=await import('../tools/pc/catalog.mjs');
  const {readModel}=await import('../tools/pc/gltf.mjs');
  for (const name of ['songdo-campustown-rise-a','yongho-w','wonju-nhis','cheonan-pentaport-101','gwanak-weverpolis','lotte-tower',
      'songdo-campustown-rise-d','ulsan-taehwa-river-rise-a','yeosu-ungcheon-101']) {
    const id='models/heroes/'+name;
    const raw=readFileSync(new URL('../public/'+id+'.glb',import.meta.url));
    const model=await landmarkDetail(id,raw);
    assert.ok(model?.glb,'Missing native frame overlay for '+id);
    const base=await inspect(raw,id),addition=await inspect(model.glb,id);
    if (name==='lotte-tower') assert.equal(addition.triangles,29936);
    else assert.ok(addition.triangles>0 && addition.triangles%6===0);
    assert.ok(addition.bounds.every((x,i)=>i<3 ? x>=base.bounds[i] : x<=base.bounds[i]));
    const root=(await readModel(model.glb,id)).getRoot();
    assert.equal(root.listMeshes().length,1);
    assert.equal(root.listTextures().length,0);
    assert.equal(await landmarkDetail(id,model.glb),undefined);
    assert.equal(await landmarkDetail(id+'-unrelated',raw),undefined);
    if (['songdo-campustown-rise-d','ulsan-taehwa-river-rise-a','yeosu-ungcheon-101'].includes(name)) {
      const {PNG}=await import('pngjs');
      const source=(await readModel(raw,id)).getRoot();
      const glass=source.listNodes().find(n=>n.getName()===name+'_water');
      const pane=glass.getMesh().listPrimitives()[0],uv=pane.getAttribute('TEXCOORD_0');
      assert.equal(paintedBars(glass,pane).length,0,'Do not add unpainted posts');
      const plans=paintedSills(glass,pane);
      assert.ok(plans.length>0 && addition.triangles%12===0);
      const offsets=new Set();
      for (const {panel,lines} of plans) {
        const {start,indices,grid}=panel;
        assert.ok(start+6<=glass.getExtras().standardCount);
        const from=uv.getElement(indices[0],[])[1],to=uv.getElement(indices[2],[])[1];
        for (const {k,at} of lines) {
          const centre=(1-from+(from-to)*at)*grid.height;
          assert.ok(Math.abs(centre-k-(k%grid.pitch ? .5 : grid.band*.5))<.01);
          offsets.add(k%grid.pitch);
        }
      }
      assert.deepEqual([...offsets].sort(),name.startsWith('yeosu')?[0,3]:[0]);
      const {panel,lines}=plans[0],{k}=lines[0],start=panel.start;
      const night=pane.getMaterial().getEmissiveTexture();
      const pixels=PNG.sync.read(Buffer.from(night.getImage()));
      const x=Math.round(uv.getElement(panel.indices[0],[])[0]*pixels.width);
      pixels.data[4*((pixels.height-1-k)*pixels.width+x)]^=1;
      night.setImage(PNG.sync.write(pixels));
      assert.ok(!paintedSills(glass,pane).some(p=>p.panel.start===start && p.lines.some(l=>l.k===k)));
    }
    if (name==='songdo-campustown-rise-a') {
      const source=(await readModel(raw,id)).getRoot();
      const glass=source.listNodes().find(n=>n.getName()===name+'_water');
      const pane=glass.getMesh().listPrimitives()[0],ix=pane.getIndices(),uv=pane.getAttribute('TEXCOORD_0');
      const lines=paintedBars(glass,pane),first=glass.getExtras().standardCount;
      assert.ok(lines.some(b=>b.x<128) && lines.some(b=>b.x>=128),'Both sides of the apartment sheet');
      for (const {start,a,b,x,at} of lines) {
        assert.ok(start+6<=first && a.y<b.y && at>0 && at<1);
        const u=i=>uv.getElement(ix.getScalar(start+i),[])[0]*256;
        assert.ok(Math.abs(u(0)+(u(2)-u(0))*at-x-.5)<.01);
      }
      const {PNG}=await import('pngjs');
      const night=pane.getMaterial().getEmissiveTexture();
      const bytes=Buffer.from(night.getImage()),mask=PNG.sync.read(bytes);
      const {x,start}=lines[0];
      const v=uv.getElement(ix.getScalar(start),[])[1];
      const bottom=mask.height-1-6*Math.round((1-v)*mask.height/6);
      mask.data[(bottom*mask.width+x/2)*4]^=1;
      night.setImage(PNG.sync.write(mask));
      assert.ok(!paintedBars(glass,pane).some(b=>b.x===x && b.start===start));
      night.setImage(bytes);
      glass.setExtras({standardCount:first+3*ix.getCount()});
      assert.equal(paintedBars(glass,pane).length,0);
    }
    if (name==='lotte-tower') {
      const {entranceHardware,jamsilPanels,lobbySurface}=await import('../tools/pc/world/tower-art.mjs');
      const {surfaceCoordinates}=await import('../tools/pc/ue-textures.mjs');
      const source=(await readModel(raw,id)).getRoot();
      const pieces=entranceHardware(source);
      assert.deepEqual(['bay','door','return','soffit'].map(kind=>pieces.filter(p=>p.kind===kind).length),
        [64,16,4,28]);
      const levels=new Map();
      for (const {kind,pulls,at,width,front,slot} of pieces) {
        if (kind==='soffit') assert.ok(front.y<-.99);
        else assert.ok(front.dot(at(0,0))>35);
        if (kind!=='door') continue;
        const key=at(0,0).y.toFixed(2);
        levels.set(key,(levels.get(key)??0)+1);
        assert.equal(pulls.length,2);
        for (const [i,[x,y]] of pulls.entries()) {
          assert.ok(Math.abs(x-(slot%2 ? .172 : width-.172))<.013);
          assert.ok(Math.abs(y-(i?1.52:.81))<.013);
        }
      }
      assert.deepEqual([...levels].sort(),[['-0.12',8],['-0.91',8]]);
      const node=source.listNodes().find(n=>n.getName()==='Jamsil_Curtain');
      const prim=node.getMesh().listPrimitives()[0],indices=prim.getIndices(),array=indices.getArray();
      const bindings=surfaceCoordinates(prim);
      assert.equal(lobbySurface(id,node,prim,bindings),true);
      assert.equal(lobbySurface(id+'-copy',node,prim,bindings),false);
      assert.equal(lobbySurface(id,node,prim,{...bindings,channels:[{key:'0/0/0/2/1/0'}]}),false);
      assert.equal(lobbySurface(id,node,prim,{...bindings,bindings:{...bindings.bindings,glow:1}}),false);
      const triangles=Array.from({length:array.length/3},(_,i)=>Array.from(array.slice(3*i,3*i+3)));
      indices.setArray(new array.constructor(triangles.reverse().flat()));
      assert.equal(jamsilPanels(node,prim).length,pieces.length);
      const [panel]=jamsilPanels(node,prim);
      const changed=indices.getArray().slice();
      changed.set(changed.slice(panel.end,panel.end+3),panel.start);
      indices.setArray(changed);
      assert.deepEqual(jamsilPanels(node,prim),[]);
      indices.setArray(array);
      // A service triangle newly using the lobby rows must disable the
      // whole optical material, even if the original panels are intact.
      const uv=prim.getAttribute('TEXCOORD_0'),k=array[0],previous=uv.getElement(k,[]);
      uv.setElement(k,[.22,.87]);
      assert.equal(lobbySurface(id,node,prim,bindings),false);
      uv.setElement(k,previous);
      assert.equal(lobbySurface(id,node,prim,bindings),true);
      prim.getMaterial().setEmissiveTexture(prim.getMaterial().getBaseColorTexture());
      assert.deepEqual(jamsilPanels(node,prim),[]);
    }
    if (name==='gwanak-weverpolis') {
      // The louvres share the window sheet and size. Only the 597 lights
      // with matching day and night rails should get metal returns.
      const source=(await readModel(raw,id)).getRoot();
      const node=source.listNodes().find(n=>n.getName()===name+'-windows');
      const prim=node.getMesh().listPrimitives()[0],lights=pairedWindows(node,prim);
      assert.deepEqual([2,3,4].map(n=>lights.filter(p=>p.pattern.bars.length===n).length),[112,318,167]);
      let triangles=0;
      for (const {start,front,pattern} of lights) {
        assert.ok(start+6<=node.getExtras().standardCount);
        const n=prim.getAttribute('NORMAL').getElement(prim.getIndices().getScalar(start),[]);
        assert.ok(Math.hypot(front.x-n[0],front.y-n[1],front.z-n[2])<.012);
        triangles+=(2*pattern.bars.length+1)*18;
      }
      assert.equal(addition.triangles,triangles);
      prim.setAttribute('TEXCOORD_1',prim.getAttribute('TEXCOORD_0'));
      assert.deepEqual(pairedWindows(node,prim),[]);
    }
  }
  // This close-up is already part of the browser model.
  const detailed='models/heroes/busan-ipark-1';
  assert.equal(await landmarkDetail(detailed,readFileSync(new URL('../public/'+detailed+'.glb',import.meta.url))),undefined);
  console.log('[PASS] Original window grids, one extra mesh and no duplicated texture or placement');
}
// The new optical surface must not take over a painted entrance or a
// beacon using the same material. Compare every other byte of the KWM.
{
  const {default:assert}=await import('node:assert/strict');
  const {readFileSync}=await import('node:fs');
  const {readModel}=await import('../tools/pc/gltf.mjs');
  const {encodeMesh}=await import('../tools/pc/ue-mesh.mjs');
  const {surfaceCoordinates}=await import('../tools/pc/ue-textures.mjs');
  const {officeBands,paneCoordinates}=await import('../tools/pc/world/landmark-panes.mjs');
  // Cropped rooms in Dobong share a draw with swapped UVs. The other
  // atlas in this test has the same dimensions but no civic office cells.
  for (const name of ['dobong-gu-office','gwanak-weverpolis','hana-bank-hq']) {
    const id='models/heroes/'+name;
    const raw=readFileSync(new URL('../public/'+id+'.glb',import.meta.url));
    const node=(await readModel(raw,id)).getRoot().listNodes().find(n=>n.getName()===name+'-windows');
    const prim=node.getMesh().listPrimitives()[0],coords=surfaceCoordinates(prim);
    const bytes=encodeMesh(node,prim,true,coords);
    const bands=officeBands(id,node,prim,coords);
    if (name==='hana-bank-hq') assert.equal(bands,undefined);
    else {
      assert.equal(bands.length,48);
      assert.equal(bands.filter(x=>x&64).length,34);
      assert.equal(bands.filter(x=>(x&63)>9).length,16);
      assert.deepEqual(bands.slice(0,6),[73,9,40,106,91,103]);
      assert.equal(officeBands(id+'-unrelated',node,prim,coords),undefined);
      assert.equal(officeBands(id,node,prim,{...coords,channels:[coords.channels[0],coords.channels[0]]}),undefined);
    }
    assert.deepEqual(encodeMesh(node,prim,true,coords),bytes);
  }
  for (const name of ['wonju-nhis','cheonan-pentaport-101','songdo-campustown-rise-a','busan-ipark-1','paju-unjeong-rise-a',
      'yeosu-ungcheon-101']) {
    const id='models/heroes/'+name;
    const raw=readFileSync(new URL('../public/'+id+'.glb',import.meta.url));
    const root=(await readModel(raw,id)).getRoot();
    let panes=0,plain=0;
    for (const node of root.listNodes()) for (const prim of node.getMesh()?.listPrimitives()??[]) {
      const original=surfaceCoordinates(prim);
      const tags=paneCoordinates(id,node,prim,original);
      if (!tags) continue;
      assert.equal(prim.getMaterial().getName(),name+'_water');
      assert.equal(original.channels.length,1);
      assert.equal(paneCoordinates(id+'-other',node,prim,original),undefined);
      assert.equal(paneCoordinates(id,node,prim,tags),undefined);
      const before=encodeMesh(node,prim,true,original),after=encodeMesh(node,prim,true,tags);
      const count=after.readUInt32LE(4),index=16+56*count;
      assert.ok(tags.paneGrid.every(n=>n>0 && n<=.5));
      assert.equal(tags.paneRail,name.startsWith('yeosu') ? .3 : undefined);
      for (let j=index;j<after.length;j+=12) {
        const marks=[0,4,8].map(k=>after.readFloatLE(16+56*after.readUInt32LE(j+k)+32)>1);
        assert.ok(marks.every(v=>v===marks[0]));
        if (marks[0]) panes++;
        else plain++;
      }
      for (let i=0;i<count;i++) after.fill(0,16+56*i+32,16+56*i+40);
      assert.deepEqual(after,before);
      prim.setAttribute('TEXCOORD_1',prim.getAttribute('TEXCOORD_0'));
      assert.equal(paneCoordinates(id,node,prim,original),undefined);
    }
    assert.ok(panes>0 && plain>0,name);
  }
  console.log('[PASS] Landmark window islands, shared light maps, plain surfaces and byte-identical source channels');
}
// Nothing else ran this one, so it stayed broken after the road input it reads changed.
await import('../tools/pc/world/test-crossings.mjs');
