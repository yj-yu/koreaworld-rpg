// Short browser-free protocol check. --art and --visit are manual source
// inspections. No save, browser profile or installed editor is reused.
import assert from 'node:assert/strict';
import { mkdirSync,mkdtempSync,rmSync,writeFileSync,readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import * as T from 'three';
import { installStopLetters } from './stop-letters.mjs';
import { installScenes } from './scene-source.mjs';
import { sceneFiles } from './scenes.mjs';
import { installStreet } from './street-source.mjs';
import { installShops,shopBudget,shopWriter,windbreakWriter } from './shop-layout.mjs';
import { streetBlock } from './street.mjs';
import { capabilities,frameWriter,withLayers,crowdTables } from './layers.mjs';
import { encodeFrame } from './protocol.mjs';
import { worldFrame } from './frame.mjs';
import { nightSky } from './night-sky.mjs';
import { compile } from '../../../scripts/lib/cxx.mjs';

const folder=mkdtempSync(join(tmpdir(),'koop-street-'));
const paths=[];
function save(raw) {
  const path=join(folder,paths.length+'.kwf');
  writeFileSync(path,raw);
  paths.push(path);
}
async function glyphs(stops,scene,base,street) {
  // Two public signs and one private mesh use a shared source atlas.
  // Only one coloured glyph is referenced by the public batch.
  const cell=8,a=cell*64,texels=new Uint8Array(a*cell).fill(47);
  for (let y=0;y<cell;y++) texels.fill(120+y,y*a+cell,y*a+2*cell);
  const map=new T.DataTexture(texels,a,cell,T.RedFormat);
  const g=new T.BufferGeometry(),p=[],uv=[],col=[],ix=[];
  for (let i=0;i<2;i++) {
    const l=4*i;
    p.push(i,0,0, i+1,0,0, i+1,1,0, i,1,0);
    uv.push(1,1,2,1,2,0,1,0);
    for (let j=0;j<4;j++) col.push(1,.5,.25);
    ix.push(l,l+1,l+2,l,l+2,l+3);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv.map(v=>v/64),2));
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));
  g.setAttribute('aSgEm',new T.BufferAttribute(new Float32Array(8).fill(.82),1));
  g.setIndex(ix);g.computeVertexNormals();
  const board=new T.Mesh(g,new T.MeshStandardMaterial({map,vertexColors:true}));
  scene.add(board);
  board.name='private';
  board.userData.isSign=1;
  globalThis.__game.busStops={shelters:stops};
  assert.ok(installStopLetters(cell) && installScenes());
  const files=sceneFiles(folder,{evaluate:async(fn,v)=>fn(v)});
  try {
    assert.ok(!worldFrame().boards);
    board.name='bus-boards';
    const first=worldFrame();
    assert.equal(first.boards.rows.length,1);
    assert.equal(first.secondary,undefined);
    assert.equal(first.fixtures.length,224);
    files.frame(first.boards);await files.pending;
    const labels=files.frame(worldFrame().boards);
    assert.equal(labels.readUInt32LE(4),1);
    const id=labels.readUInt32LE(24);
    const image=readFileSync(join(folder,'Scene_'+id+'.ksb'));
    assert.equal(image.length,16+cell*cell*4);
    for(let i=0;i<cell*cell;i++) assert.deepEqual([...image.subarray(16+4*i,20+4*i)],
      [255,188,137,120+Math.floor(i/cell)]);
    // An older session may have a subway reader without street support.
    // Never send labels alone, or together with moving platform geometry.
    const live={...first,street,labels};
    const manual=withLayers(base,{STR1:street,SGN1:labels});
    const writer=frameWriter(folder,126,()=>1000);
    const ack=Buffer.alloc(12);
    ack.write('KXA1');ack.writeUInt32LE(126,4);
    ack.writeUInt32LE(capabilities.scene|capabilities.street,8);
    writeFileSync(join(folder,'Features.kxl'),ack);
    await writer.prepare();
    assert.deepEqual(writer.write(live,1),manual);
    assert.deepEqual(writer.write({...live,street:undefined},1),base);
    const secondary=Buffer.from(labels);
    assert.deepEqual(writer.write({...live,scene:secondary},1),withLayers(base,{SCN1:secondary}));
    const prior=frameWriter(folder,126,()=>1000);
    ack.writeUInt32LE(capabilities.scene,8);
    writeFileSync(join(folder,'Features.kxl'),ack);
    await prior.prepare();
    assert.deepEqual(prior.write(live,1),base);
    save(manual);
    // The reader skips unknown tags but reserves the twelfth slot for
    // a sky packet. Exercise the exact limit both with and without it.
    const extra=Object.fromEntries(Array.from({length:9},(_,i)=>['AUX'+i,Buffer.of(i)]));
    const full={...extra,SGN1:labels,STR1:street};
    save(withLayers(base,full));
    assert.throws(()=>withLayers(base,{...full,AUX9:Buffer.of(1)}),/Invalid frame base/);
    const dark={...first,sky:{...first.sky,hour:1,altitude:-35,utcMs:Date.UTC(2026,8,12,16)}};
    const sky=nightSky(),SKY1=sky(dark);
    assert.ok(SKY1?.length>16);
    const night=encodeFrame(dark,126,1);
    save(withLayers(night,{...full,SKY1}));
    assert.throws(()=>withLayers(night,{...full,SKY1,AUX9:Buffer.of(1)}),/Invalid frame base/);
    assert.equal(sky(first),undefined);
    const control=worldFrame();
    assert.equal(control.boards.pending,false);
    assert.deepEqual(files.frame(control.boards),labels);
    board.visible=false;
    assert.equal(worldFrame().boards,undefined);
    board.visible=true;
    board.material.map=new T.CanvasTexture({isConnected:true});
    assert.equal(worldFrame().boards,undefined);
  } finally {
    await files.close();
    assert.equal(globalThis.__koopStopLetters,undefined);
    board.removeFromParent();
  }
}

async function posts() {
  const { fixtureGroup,onsongId }=await import('./lamps.mjs');
  const { dropProfile }=await import('./onsong-model.mjs');
  const { checkFixture }=await import('./art.mjs');
  const { NodeIO }=await import('@gltf-transform/core');
  const { lantern }=await import('../../../public/app-ext/north-onsong-post.js');
  const { cable }=await import('../../../public/app-ext/north-onsong-cable.js');
  const { encodeMesh }=await import('../ue-mesh.mjs');
  const original=lantern(T);
  const kit=await fixtureGroup(onsongId,(id,tier,entry,type,bytes)=>({tier,entry,bytes}));
  const [near,base]=kit.variants;
  assert.equal(near.tier,'detail');
  assert.equal(base.tier,'base');
  await checkFixture({...base.entry,baseSha256:base.entry.sha256},base.bytes,near.bytes,onsongId);
  let curved=0;
  for (const item of [base,near]) {
    const doc=await new NodeIO().readBinary(item.bytes);
    const nodes=doc.getRoot().listNodes();
    assert.deepEqual(nodes.map(n=>n.getName()),['tower','opal']);
    let total=0;
    for (const [i,node] of nodes.entries()) {
      const p=node.getMesh().listPrimitives()[0],m=p.getMaterial();
      assert.equal(m.getDoubleSided(),true);
      assert.ok(m.getBaseColorTexture().getImage().length);
      assert.equal(m.getEmissiveFactor().some(v=>v>0),!!i);
      const bytes=encodeMesh(node,p,true);
      const indices=p.getIndices(),positions=p.getAttribute('POSITION'),normals=p.getAttribute('NORMAL');
      assert.equal(bytes.readUInt32LE(8),indices.getCount());
      const at=(a,k)=>new T.Vector3().fromArray(a.getElement(indices.getScalar(k),[]));
      for (let j=0;j<indices.getCount();j+=3) {
        const a=at(positions,j),b=at(positions,j+1),c=at(positions,j+2);
        assert.ok(original.boundingBox.containsPoint(a));
        const face=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
        assert.ok(face.dot(at(normals,j))>0);
        if (item===near && j%12===0) {
          const middle=at(positions,j+1),end=at(positions,j+4);
          if (middle.distanceTo(a.clone().lerp(end,.5))>.0001) curved++;
        }
      }
      total+=indices.getCount()/3;
    }
    assert.equal(total,original.index.count/3*(item===near?4:1));
  }
  assert.ok(curved>100);
  original.dispose();
  const wire=dropProfile(),ref=cable(T);
  assert.deepEqual(wire.points,Array.from(ref.geometry.attributes.position.array));
  assert.deepEqual(wire.triangles,Array.from(ref.geometry.index.array));
  assert.deepEqual(wire.linear,ref.material.color.toArray());
  ref.geometry.dispose();ref.material.dispose();ref.dispose();
  console.log('[PASS] Onsong source and curved posts, original lens, cable and pivot',curved);
}

async function replacement() {
  const {teeId:id,lampModel,fixtureGroup}=await import('./lamps.mjs');
  const reference=await lampModel(false,id);
  const read=(name,tier,entry)=>({tier,sourceHash:entry.sha256,credit:entry.credit});
  const dir=join(folder,'models');
  const native={},models={};
  const make=async()=> (await fixtureGroup(id,read,{native,models,dir})).variants;
  const start=await make();
  assert.deepEqual(start.map(v=>v.tier),['detail','base']);
  const rule={baseSha256:start[1].sourceHash,credit:'KO-OP fixture test',license:'AGPL-3.0'};
  native[id]={ultra:{...rule,package:'/Game/KOOP/Art/Campus/Lamp'}};
  const missing=await make();
  assert.equal(missing[0].package,native[id].ultra.package);
  assert.deepEqual(missing.slice(1),start);
  native[id].ultra.baseSha256='0'.repeat(64);
  await assert.rejects(make,/stale/);
  native[id].ultra.baseSha256=rule.baseSha256;
  const path=join(dir,'detail',id+'.glb');
  mkdirSync(join(dir,'detail','fixtures'),{recursive:true});
  writeFileSync(path,reference);
  await assert.rejects(make,/credit/);
  models[id]={detail:rule};
  const selected=await make();
  assert.deepEqual(selected.map(v=>v.tier),['ultra','detail','base']);
  assert.equal(selected[1].credit,rule.credit);
  assert.deepEqual(selected.at(-1),start[1]);
  // An otherwise valid sign with a different footprint cannot inherit
  // a twin-arm post's light or placement.
  const {shelterId}=await import('./shelter.mjs');
  writeFileSync(path,await lampModel(false,shelterId,new Map()));
  await assert.rejects(make,/bounds/);
  rmSync(path);
  assert.deepEqual(await make(),missing);
  console.log('[PASS] Fixture reference, native package, custom GLB, fallback and stale art');
}

async function shops() {
  const {shopIds}=await import('./shop-models.mjs');
  const {fixtureGroup,lampModel}=await import('./lamps.mjs');
  const {NodeIO}=await import('@gltf-transform/core');
  const {encodeMesh}=await import('../ue-mesh.mjs');
  const {checkFixture,decodeActor}=await import('./art.mjs');
  const {buildShopFrontGeometries}=await import('../../../src/shop-fronts.js');
  assert.equal(new Set(shopIds).size,14);
  const io=new NodeIO(),total=[0,0];
  for (const [slot,id] of shopIds.entries()) {
    const read=(key,tier,entry,category,bytes)=>({tier,entry,bytes});
    const {variants:[hi,base]}=await fixtureGroup(id,read);
    assert.equal(base.tier,'base');
    assert.equal(hi.tier,'detail');
    assert.deepEqual(await lampModel(false,id),base.bytes);
    const match=await checkFixture({...hi.entry,baseSha256:base.entry.sha256},base.bytes,hi.bytes,id);
    assert.equal(match.sha256,hi.entry.sha256);
    let low=0;
    for (const [level,variant] of [base,hi].entries()) {
      const root=(await io.readBinary(variant.bytes)).getRoot();
      const [node]=root.listNodes(),[p]=node.getMesh().listPrimitives();
      const mesh=decodeActor(encodeMesh(node,p));
      const count=mesh.indices.length/3;
      assert.ok(count>low && count<8000);
      low=count;
      total[level]+=count;
      if (slot!==0 && slot!==3) continue;
      // A single paired draw in the game folds the other half behind
      // the wall. A door here must never include the folded shutter.
      const pool=buildShopFrontGeometries(level+1);
      const g=pool[0],cut=g.userData.pair;
      const original=slot===3 ? g.index.array.subarray(cut) : g.index.array.subarray(0,cut);
      assert.equal(original.length,mesh.indices.length);
      const positions=p.getAttribute('POSITION');
      for (const [i,j] of original.entries()) {
        const v=positions.getElement(p.getIndices().getScalar(i),[]);
        const point=new T.Vector3().fromBufferAttribute(g.attributes.position,j);
        if (slot===3) point.z*=-1;
        assert.ok(point.distanceTo(new T.Vector3(...v))<1e-6);
      }
      pool.forEach(item=>item.dispose());
    }
  }
  await assert.rejects(lampModel(false,'fixtures/shop-unknown'));
  // A dedicated artist GLB and an Unreal package may both override a
  // shop. Neither may inherit the generated material's instance fields.
  const door=shopIds[3],dir=join(folder,'shop');
  const read=(id,tier,entry)=>({tier,sourceHash:entry.sha256,parts:[{sourceNode:id.split('/')[1]}]});
  const start=await fixtureGroup(door,read);
  assert.deepEqual(start.variants.map(v=>v.parts[0].shopFinish),[4,4]);
  const rule={baseSha256:start.variants[1].sourceHash,credit:'KO-OP fixture test',license:'AGPL-3.0'};
  mkdirSync(join(dir,'detail','fixtures'),{recursive:true});
  writeFileSync(join(dir,'detail',door+'.glb'),await lampModel(false,door));
  const native={[door]:{ultra:{...rule,package:'/Game/KOOP/Art/Market/Door'}}};
  const models={[door]:{detail:rule}};
  const overrides=await fixtureGroup(door,read,{native,models,dir});
  assert.deepEqual(overrides.variants.map(v=>v.tier),['ultra','detail','base']);
  assert.deepEqual(overrides.variants.map(v=>v.parts?.[0]?.shopFinish),[undefined,undefined,4]);
  assert.ok(total[0]<20000 && total[1]<40000);
  console.log('[PASS] Shop fixtures, matching bounds, folded box and door, triangles',total);
}

function shopView(batch,writer) {
  const {scene,st}=globalThis.__game;
  const paired=batch('shop-fronts',2,0),wall=batch('shop-fronts-13',1,.25);
  const invalid=batch('shop-fronts-7',3,0);
  const at=st.pos;
  const place=(yaw,w,h,d)=>new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(w,h,d)).setPosition(at);
  paired.setMatrixAt(0,place(Math.PI/2,3,1,50));
  paired.setMatrixAt(1,place(-Math.PI/2,1,.875,-1));
  paired.setColorAt(0,new T.Color(1,1,1));
  paired.setColorAt(1,new T.Color(.38,.4,.42));
  wall.setColorAt(0,new T.Color(2,2,2));
  wall.material.emissive.setRGB(.028,.024,.019);
  invalid.setMatrixAt(0,place(.2,0,1,1));
  invalid.setMatrixAt(1,place(.2,1,1,-1));
  invalid.setMatrixAt(2,new T.Matrix4().makeRotationX(.7).setPosition(at));
  batch('shop-fronts-3',5,0);
  batch('shop-fronts-14',2,0);
  scene.updateMatrixWorld();
  assert.ok(writer.shops && !worldFrame().shops && installShops(shopBudget));
  const frame=worldFrame(),base=encodeFrame(frame,126,3),rows=frame.shops[1];
  assert.deepEqual(rows.map(r=>r[0]),[0,3,13]);
  assert.deepEqual(rows[0].slice(1,4),[-99900,1600,350]);
  assert.deepEqual(rows[0].slice(6,9),[3,1,50]);
  assert.deepEqual(rows[1].slice(6,9),[1,.875,1]);
  assert.equal(rows[1][5],-1);
  const encode=shopWriter(),bytes=encode(frame.shops);
  assert.equal(bytes.length,180);
  const packet=writer.write(frame,3);
  assert.deepEqual(packet,withLayers(base,{SHP1:bytes}));
  save(packet);
  const same=worldFrame();
  assert.deepEqual(same.shops,[frame.shops[0]]);
  assert.equal(encode(same.shops),bytes);
  assert.deepEqual(writer.write(same,3),packet);
  assert.equal(shopWriter()(same.shops),undefined);
  paired.setMatrixAt(1,place(.51,1,.875,-1));
  paired.instanceMatrix.needsUpdate=true;
  const open=worldFrame();
  assert.ok(Math.abs(open.shops[1][1][5]-Math.sin(.51))<1e-6);
  assert.notDeepEqual(writer.write(open,3),packet);
  wall.setColorAt(0,new T.Color(.48,.48,.48));
  wall.instanceColor.needsUpdate=true;
  assert.ok(Math.abs(worldFrame().shops[1][2][9]-.48)<1e-6);
  wall.material.emissive.setRGB(0,0,0);
  assert.equal(worldFrame().shops[1][2][12],0);
  at.z+=2;
  assert.equal(worldFrame().shops[1][0][1],100);
  at.z-=2;
  paired.visible=wall.visible=false;
  const hidden=worldFrame();
  assert.deepEqual(writer.write(hidden,3),base);
  const many=batch('shop-fronts-4',200,0);
  for (let i=0;i<many.count;i++)
    many.setMatrixAt(i,new T.Matrix4().makeTranslation(at.x+i*.3,at.y,at.z));
  const capped=worldFrame().shops;
  assert.equal(capped[1].length,shopBudget.limit);
  assert.equal(encode(capped).length,60*shopBudget.limit);
  assert.deepEqual(capped[1].map(r=>r[2]),Array.from({length:128},(_,i)=>(Math.fround(at.x+i*.3)+2000)*100));
  // An outsider slightly closer than the most distant retained part
  // must not evict it. A different object right by the camera should.
  const last=shopBudget.limit-1;
  many.setMatrixAt(last+1,new T.Matrix4().makeTranslation(at.x+37,at.y,at.z));
  many.instanceMatrix.needsUpdate=true;
  assert.deepEqual(worldFrame().shops[1],capped[1]);
  many.setMatrixAt(last+1,new T.Matrix4().makeTranslation(at.x+2,at.y,at.z));
  many.instanceMatrix.needsUpdate=true;
  assert.equal(worldFrame().shops[1].at(-1)[2],1800);
  many.visible=false;
  assert.deepEqual(worldFrame().shops[1],[]);
  assert.equal(encode(worldFrame().shops),undefined);
  const bad=rows[0].slice();
  for (const [i,v] of [[0,14],[1,NaN],[2,-Infinity],[4,9],[6,0],[8,-1],[10,9],[14,2]]) {
    const r=bad.slice();
    r[i]=v;
    assert.throws(()=>encode([10,[r]]));
  }
  assert.throws(()=>encode([10,[rows[2],rows[1]]]));
  assert.throws(()=>encode([10,Array(129).fill(bad)]));
  delete globalThis.__koopShops;
}

async function windbreaks(f) {
  const road=[0,-500,1000,830,.6,.8,.875,1.125,.875,1.1,.98,.88,-.18,.09,2];
  const field=[1,350,1080,720,1,0,.625,.875,.625,1,.82,.9,.125,-.03,2];
  const encode=windbreakWriter(),trees=[1,[road,field]],bytes=encode(trees);
  assert.equal(bytes.length,120);
  assert.equal(encode([1]),bytes);
  assert.equal(windbreakWriter()([1]),undefined);
  assert.equal(encode([2,[]]),undefined);
  assert.equal(encode([1]),undefined);
  for (const [j,v] of [[0,2],[1,NaN],[2,Infinity],[5,.5],[6,.001],[7,-1],[12,1],[14,2.5]]) {
    const row=[...road];row[j]=v;
    assert.throws(()=>encode([3,[row]]));
  }
  assert.throws(()=>encode([4,[field,road]]));
  assert.throws(()=>encode([5,Array(61).fill(road)]));
  assert.throws(()=>encode([6,Array(67).fill(field)]));
  assert.equal(encode([7,[...Array(60).fill(road),...Array(66).fill(field)]]).length,7560);
  const {viewer,windbreaks}=capabilities,shared=await crowdTables(128);
  const frame={...f,windbreaks:trees},ack=Buffer.alloc(12);
  delete frame.street;
  ack.write('KXA1');ack.writeUInt32LE(128,4);
  const base=encodeFrame(frame,128,7);
  for (const mask of [viewer,windbreaks,((1<<25)-1),viewer|windbreaks]) {
    const writer=frameWriter(folder,128);
    await writer.prepare(shared);
    ack.writeUInt32LE(mask,8);
    writeFileSync(join(folder,'Features.kxl'),ack);
    const data=writer.write(frame,7);
    const ready=mask===(viewer|windbreaks);
    assert.equal(writer.windbreaks,ready);
    assert.equal(data.includes('WBR1'),ready);
    if (ready) {
      assert.deepEqual(data,withLayers(base,{WBR1:bytes}));
      save(data);
      assert.equal(writer.write({...frame,windbreaks:[2,[]]},8).includes('WBR1'),false);
      const room={...frame,player:{...frame.player,inside:true},room:{serial:4,lights:[],ambient:.4}};
      assert.equal(writer.write(room,9).includes('WBR1'),false);
    }
  }
}

async function rowLights() {
  const { createScenery }=await import('../../../public/app-ext/north-onsong.js');
  const { LAYERS }=await import('../../../public/props-ext/site-lamps.js');
  const { onsongBlock }=await import('./street.mjs');
  const g=globalThis.__game,scene=g.scene=new T.Scene(),pos=g.st.pos;
  pos.set(265974.51,84,-597737.29);
  g.camera.position.copy(pos);
  const road=createScenery({T,scene});
  g.streetlights.glow=.72;
  road.watch(19,pos);
  const lamp=scene.getObjectByName('KP Onsong lamps');
  const line=scene.getObjectByName('KP Onsong drops');
  assert.ok(installStreet());
  assert.deepEqual(worldFrame().fixtures,[]);
  assert.ok(installStreet(true));
  const f=worldFrame(),data=f.fixtures;
  assert.equal(data.heads.length,lamp.count);
  assert.equal(data.wires.length,line.count);
  assert.ok(lamp.count>40 && line.count>30);
  const bytes=f.onsong=onsongBlock(data);
  assert.equal(bytes.length,16+20*lamp.count+36*line.count);
  const dim=LAYERS.find(v=>v[0]===lamp.name)[1];
  assert.equal(bytes.readFloatLE(8),Math.fround(lamp.material.emissiveIntensity));
  assert.equal(bytes.readFloatLE(12),Math.fround(dim*g.streetlights.glow));
  const compare=(point,values,epsilon=.025)=>{
    const a=[(1000*f.tile[1]-point.z)*100,(point.x-1000*f.tile[0])*100,point.y*100];
    assert.ok(a.every((n,i)=>Math.abs(n-values[i])<epsilon));
  };
  const m=new T.Matrix4();
  const read=(p,n)=>Array.from({length:n},(_,i)=>bytes.readFloatLE(p+i*4));
  for (let i=0;i<lamp.count;i++) {
    lamp.getMatrixAt(i,m);
    const [north,east,up,c,s]=read(16+20*i,5);
    compare(new T.Vector3().applyMatrix4(m).add(lamp.position),[north,east,up]);
    const arm=new T.Vector3(2.29,0,0).applyMatrix4(m).add(lamp.position);
    compare(arm,[north+s*229,east+c*229,up]);
  }
  for (let i=0;i<line.count;i++) {
    line.getMatrixAt(i,m);
    const [n,e,h,dn,de,dh,dv,cn,ce]=read(16+20*lamp.count+36*i,9);
    for (let j=0;j<line.geometry.attributes.position.count;j++) {
      const p=new T.Vector3().fromBufferAttribute(line.geometry.attributes.position,j),{x,y,z}=p;
      compare(p.applyMatrix4(m).add(line.position),[n+x*dn+z*cn,e+x*de+z*ce,h+x*dh+y*dv]);
    }
  }
  const session=129,shared=await crowdTables(session),ack=Buffer.alloc(12),extra=Buffer.alloc(12);
  ack.write('KXA1');ack.writeUInt32LE(session,4);
  extra.write('KXB1');
  for (const [owner,features,flags] of [[128,8,capabilities.street],[129,4,capabilities.street],
    [129,8,capabilities.windows],[129,8,capabilities.street]]) {
    const writer=frameWriter(folder,session);
    await writer.prepare(shared);
    ack.writeUInt32LE(flags,8);
    extra.writeUInt32LE(owner,4);extra.writeUInt32LE(features,8);
    writeFileSync(join(folder,'Features.kxl'),ack);
    writeFileSync(join(folder,'Features2.kxl'),extra);
    const packet=writer.write(f,1);
    const ready=owner===session && features===8 && flags===capabilities.street;
    assert.equal(writer.onsong,ready);
    assert.equal(packet.includes('ONS1'),ready);
    if (ready) {
      save(packet);
      const room={...f,player:{...f.player,inside:true},room:{serial:4,lights:[],ambient:.4}};
      assert.equal(writer.write(room,2).includes('ONS1'),false);
    }
  }
  g.streetlights.glow=0;
  road.watch(12,pos);
  const day=worldFrame().fixtures,unlit=onsongBlock(day);
  assert.equal(day.wires,data.wires);
  assert.equal(unlit.readFloatLE(8),0);
  assert.deepEqual(unlit.subarray(16),bytes.subarray(16));
  pos.x+=28;
  road.watch(12,pos);
  const moved=worldFrame().fixtures;
  assert.notEqual(moved.heads,data.heads);
  assert.equal(moved.heads[0][1],data.heads[0][1]-100000);
  assert.equal(onsongBlock({...data,heads:Array(61).fill(data.heads[0])}),undefined);
  assert.equal(onsongBlock({...data,power:NaN}),undefined);
  assert.equal(onsongBlock({...data,wires:[Array(9).fill(0)]}),undefined);
  line.visible=false;
  assert.equal(worldFrame().fixtures.wires.length,0);
  lamp.visible=false;
  assert.deepEqual(worldFrame().fixtures,[]);
  road.dispose();
  assert.deepEqual(worldFrame().fixtures,[]);
}

async function small() {
  const scene=new T.Scene(),st={pos:new T.Vector3(-1984,3.5,26001),yaw:0,mode:'walk'};
  globalThis.__game={THREE:T,scene,st,worldFrames:15,clockH:()=>12,keys:new Set(),
    env:{sun:{h:12,alt:47,az:123}},manifest:{origin:{lat:37,lon:127,kx:88000,kz:111000}},
    camera:new T.PerspectiveCamera(64,1.6,.04,1000)};
  function batch(name,count,angle) {
    const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),count);
    m.name=name;
    for(let i=0;i<count;i++) m.setMatrixAt(i,new T.Matrix4()
      .makeRotationY(angle+i*.213).setPosition(st.pos.x+i,st.pos.y,st.pos.z+i*2));
    scene.add(m);
    return m;
  }
  const stops=batch('bus-stops',160,Math.PI/2),campus=batch('streetlights-tee',64,-.612);
  globalThis.__game.streetlights={lamps:[{x:st.pos.x,z:st.pos.z,tee:true,dim:.8}]};
  batch('streetlights',4,0);
  batch('mp-peers',3,.64);
  scene.updateMatrixWorld();
  assert.equal(worldFrame().fixtures,undefined);
  assert.ok(installStreet());
  const f=worldFrame(),rows=f.fixtures;
  assert.equal(rows.length,224);
  assert.deepEqual(rows[0].slice(0,4),[1,-100,1600,350]);
  assert.equal(rows[160][0],2);
  assert.equal(rows[160][6],.8);
  assert.equal(worldFrame().fixtures[0],rows[0]);
  f.street=streetBlock(rows);
  const base=encodeFrame(f,126,1);
  const writer=frameWriter(folder,126,()=>1000);
  assert.deepEqual(writer.write(f,1),base);
  const ack=Buffer.alloc(12);
  ack.write('KXA1');ack.writeUInt32LE(126,4);ack.writeUInt32LE(capabilities.street|capabilities.shops,8);
  writeFileSync(join(folder,'Features.kxl'),ack);
  await writer.prepare();
  const packet=writer.write(f,1);
  assert.ok(writer.street);
  assert.deepEqual(packet,withLayers(base,{STR1:f.street}));
  save(packet);
  await glyphs(stops,scene,base,f.street);
  stops.visible=false;
  assert.equal(worldFrame().fixtures.length,64);
  stops.visible=true;
  stops.count=1;
  campus.removeFromParent();
  const shift=new T.Matrix4().makeTranslation(-1999,7,25999);
  stops.setMatrixAt(0,shift);
  stops.instanceMatrix.needsUpdate=true;
  assert.deepEqual(worldFrame().fixtures,[[1,100,100,700,1,0,1]]);
  st.pos.z-=2;
  const next=worldFrame();
  assert.deepEqual(next.fixtures,[[1,-99900,100,700,1,0,1]]);
  save(withLayers(encodeFrame(next,126,2),{STR1:streetBlock(next.fixtures)}));
  stops.setMatrixAt(0,new T.Matrix4().makeScale(-1,1,1));
  stops.instanceMatrix.needsUpdate=true;
  assert.equal(streetBlock(worldFrame().fixtures),undefined);
  shopView(batch,writer);
  await windbreaks(f);
  await rowLights();
  assert.throws(()=>streetBlock([...rows,rows[0]]));
  assert.throws(()=>streetBlock(Array(65).fill(rows[162])));
  assert.throws(()=>streetBlock([[1,0,0,0,0,0,1]]));
  assert.throws(()=>streetBlock([[2,0,NaN,0,0,1,1]]));
  delete globalThis.__koopStreet;
  delete globalThis.__game;
}

try {
  const exe=join(folder,process.platform==='win32'?'street.exe':'street');
  const flags=process.argv.includes('--sanitize') ?
    ['-O1','-fsanitize=address,undefined','-fno-sanitize-recover=all','-fno-omit-frame-pointer',
      ...(process.platform==='linux'?['-no-pie']:[])] : ['-O2'];
  const source=fileURLToPath(new URL('../../../apps/unreal/BuildTools/stops.cpp',import.meta.url));
  compile(['-std=c++17','-Wall','-Wextra','-Werror',...flags,source,'-o',exe],{stdio:'inherit'});
  await small();
  await replacement();
  await shops();
  await posts();
  const {checkWindbreakArt}=await import('./test-windbreak.mjs');
  await checkWindbreakArt(process.argv.includes('--art'));
  if (process.argv.includes('--art')) {
    const { checkFixtures }=await import('./check-street.mjs');
    await checkFixtures();
  }
  if (process.argv.includes('--visit')) {
    const { visitFixtures }=await import('./check-street.mjs');
    await visitFixtures(save,folder);
  }
  execFileSync(exe,paths,{stdio:'inherit'});
} finally {
  rmSync(folder,{recursive:true,force:true});
}
