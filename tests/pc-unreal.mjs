// Run the portable part of the Unreal client before opening an editor.
// The fixture comes from the checked-in web model, in a fresh directory.
// Never load or execute a sidecar found next to a user-supplied scene.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { gardens,stageGardens } from '../tools/pc/world/palace-ponds.mjs';
import { canPaint } from '../tools/pc/world/transport-paint.mjs';
import { addSurvey } from '../tools/pc/world/palace-survey.mjs';
import { heritageSites } from '../src/landmarks/palace-detail.js';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Matrix4, MeshStandardMaterial, Vector3 } from 'three';
import { finishHall,shrineBounce } from '../tools/pc/world/hall-light.mjs';
import { prepareLandmarkMaterial } from '../src/surface-highlights.js';
import { NodeIO } from '@gltf-transform/core';
import { sunPosition, moonPosition } from '../src/sun-pos.js';
import { editorTotals, encodeMesh } from '../tools/pc/unreal.mjs';
import { readModel } from '../tools/pc/gltf.mjs';
import { stoneLight,finishStoneLight } from '../tools/pc/world/landmark-light.mjs';
import { surfaceCoordinates,encodeTexture } from '../tools/pc/ue-textures.mjs';
import { cookSkips } from '../tools/pc/skip-table.mjs';
import { stageRules } from '../tools/pc/runtime.mjs';
import { compile, toMsvc } from '../scripts/lib/cxx.mjs';

// Test the actual five stone batches, including Nanite's selected
// 1/16 cm grid in the baked frame. A collapsed triangle on a shoulder
// is often only visible as a sparkling edge while moving the camera.
function checkPaving(node,primitive,terrace,count) {
  const stride=terrace?77:81,faces=terrace?84:86;
  const position=primitive.getAttribute('POSITION').getArray();
  const normals=primitive.getAttribute('NORMAL').getArray();
  const indices=primitive.getIndices().getArray();
  const pose=new Matrix4().fromArray(node.getWorldMatrix());
  const vertices=position.length/3;
  assert.equal(vertices,count*stride);
  assert.equal(indices.length,3*faces*count);
  assert.equal(normals.length,position.length);
  assert.ok(primitive.getAttribute('TEXCOORD_0').getArray().every(Number.isFinite));
  const decoded=new Int32Array(position.length);
  const v=new Vector3(),a=new Vector3(),b=new Vector3(),c=new Vector3();
  for (let i=0;i<position.length;i+=3) {
    v.fromArray(position,i).applyMatrix4(pose).multiplyScalar(1600).round().toArray(decoded,i);
    assert.ok(v.fromArray(normals,i).lengthSq()>.999);
  }
  for (let i=0;i<indices.length;i+=3) {
    const p=3*indices[i],q=3*indices[i+1],r=3*indices[i+2];
    a.fromArray(decoded,p);
    b.fromArray(decoded,q).sub(a);
    c.fromArray(decoded,r).sub(a);
    b.cross(c);
    a.fromArray(normals,p).add(v.fromArray(normals,q)).add(v.fromArray(normals,r));
    assert.ok(b.dot(a.transformDirection(pose))>0,'Inverted or collapsed dressed stone');
  }
  if (terrace) return;
  // Interpolate the same two triangles as the shared walking query.
  // The mortar is recessed by 24 mm. The top should meet it exactly
  // after removing this difference in elevation.
  for (let i=0;i<vertices;i+=stride) {
    const k=(i+77)*3;
    for (let j=3*i;j<3*(i+13);j+=3) {
      const t=(position[j]-position[k])/(position[k+6]-position[k]);
      const f=(position[j+2]-position[k+2])/(position[k+8]-position[k+2]);
      const h=position[k+1]*(1-Math.max(t,f))+position[k+7]*Math.min(t,f)+
        position[k+(t>f?10:4)]*Math.abs(t-f);
      assert.ok(Math.abs(position[j+1]-h-.024)<.00001);
    }
  }
}

const root = fileURLToPath(new URL('..', import.meta.url));
const tools = join(root, 'apps/unreal/BuildTools');
const python = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
const run = (cmd, args, cwd = root) => execFileSync(cmd, args, {cwd, stdio:'inherit', timeout:90000});
for (const script of ['tests.py', 'shaders.py']) run(python, ['-B', join(tools, script)]);
// Include every WIN1 size and both orderings with ATM1. This exercises
// the actual C++ parser without rendering or generating a national atlas.
run(process.execPath, [join(root, 'tools/pc/world/test-district-paint.mjs'), '--protocol']);
const dir = mkdtempSync(join(tmpdir(), 'KO-OP build '));
try {
  const out = join(dir, 'Unreal');
  const gardenInputs=[];
  mkdirSync(out);
  {
    const selected=['palace-gyeongbokgung','palace-jongmyo'].map(id=>({row:{id}}));
    const rows=gardens(selected);
    assert.equal(rows.length,4);
    assert.deepEqual(gardens([]),[]);
    for (const {plan,display:[tx,tz,x,y,z]} of rows) {
      assert.ok(Math.abs(tx*1000+y/100-plan.x)<1e-6 && Math.abs(tz*1000-x/100-plan.z)<1e-6);
      assert.equal(z,0); // pond heights are already absolute
    }
    const unavailable=()=>{throw Error('Unexpected pond bake');};
    await assert.rejects(stageGardens(selected,unavailable,{get:()=>null},()=>[]),/unavailable/);
    if (canPaint()) {
      const bake=(_id,tier,entry,kind,raw,doc)=>{
        const parts=[];
        doc.getRoot().listScenes()[0].traverse(node=>{
          for (const p of node.getMesh()?.listPrimitives()??[]) {
            const out=encodeMesh(node,p,true);
            assert.ok(out.readUInt32LE(8)>0);
            if (node.getName()==='KP palace-pond-stone') {
              const nv=out.readUInt32LE(4), roles=new Set();
              for (let i=0;i<nv;i++) {
                const role=out.readFloatLE(16+56*i+32);
                const step=out.readFloatLE(16+56*i+36);
                assert.ok(Number.isInteger(role) && role>=0 && role<=5);
                assert.ok(role ? step>=1 && step<=nv : step===0);
                roles.add(role);
              }
              if (_id.includes('gyeonghoeru') || _id.includes('hyangwonjeong')) {
                const file=_id.includes('gyeonghoeru')?'stone.kwm':'wood.kwm';
                gardenInputs.push(file);
                writeFileSync(join(dir,'Unreal',file),out);
              }
              if (_id.includes('gyeonghoeru')) assert.deepEqual(roles,new Set([0,1,2,3,5]));
              if (_id.includes('hyangwonjeong')) assert.deepEqual(roles,new Set([0,2,4,5]));
            }
            parts.push({name:node.getName()});
          }
        });
        return {tier,sourceHash:entry.sha256,parts};
      };
      const groups=await stageGardens(selected,bake,{get:()=>null});
      assert.equal(groups.length,rows.length);
      assert.deepEqual([...gardenInputs].sort(),['stone.kwm','wood.kwm']);
      for (const {id,variants:[art]} of groups) {
        const plan=rows.find(r=>r.id===id).plan;
        assert.deepEqual(art.parts.map(p=>p.pond),plan.own?['stone','earth','water']:['stone','earth']);
        if (plan.id==='gyeonghoeru') assert.equal(art.garden.trees.length,12);
      }
      const warm={get:id=>groups.find(g=>g.id===id).variants[0]};
      assert.deepEqual(await stageGardens(selected,unavailable,warm,unavailable),groups);
    }
  }
  // Exercise the actual on-approach survey, without writing another
  // national pack or expanding its 60 embedded textures on every check.
  {
    const id='models/heroes/palace-gyeongbokgung';
    const raw=readFileSync(join(root,'public',id+'.glb'));
    const base={tier:'base',sourceHash:createHash('sha256').update(raw).digest('hex'),
      credit:'KO-OP',license:'Review LICENSE-DATA.md'};
    const ultra={tier:'ultra',package:'/Game/KOOP/Art/Host'};
    const spec=heritageSites['palace-gyeongbokgung'].find(([key])=>key==='gyeonghoeru');
    const variants=[ultra,base];
    const unexpected=()=>{throw Error('Unexpected survey conversion');};
    const cold={get:()=>undefined};
    const pack=(name,tier,entry,category,unused,model)=>{
      assert.deepEqual([name,tier,category],[id,'detail','prop']);
      const scene=model.getRoot().listScenes()[0],parts=[];
      scene.traverse(n=>{
        for (const p of n.getMesh()?.listPrimitives()??[]) {
          const mat=p.getMaterial();
          parts.push({indices:p.getIndices().getCount(),mat:mat.getName()});
          if (mat.getName().includes('Doorpaper')) {
            assert.equal(mat.getAlphaMode(),'BLEND');
            assert.equal(mat.getBaseColorFactor()[3],.76);
            assert.deepEqual(mat.getEmissiveFactor(),[.17,.17,.17]);
            assert.equal(mat.getEmissiveTexture(),mat.getBaseColorTexture());
          }
        }
      });
      if (parts[0].mat.startsWith('MI_KHL_')) {
        const frame=scene.listChildren()[0].getWorldMatrix();
        assert.deepEqual(frame.slice(12,15),[spec[1],spec[3],spec[2]]);
        assert.ok(Math.abs(frame[8]-Math.sin(spec[4]))<1e-8);
      }
      return {tier,parts,sourceHash:entry.sha256};
    };
    const detail=await addSurvey(id,variants,()=>raw,pack,cold);
    const hall=detail.parts.filter(p=>p.surveyPaint);
    const triangles=ps=>ps.reduce((n,p)=>n+p.indices,0)/3;
    assert.deepEqual(variants,[ultra,detail,base]);
    assert.equal(triangles(hall),651064);
    assert.equal(detail.palaceSurvey.removed,4800);
    assert.equal(triangles(detail.parts)-triangles(hall),99318-detail.palaceSurvey.removed);
    assert.equal(hall.length,33);
    assert.ok(hall.every(p=>p.surveyPaint.name===p.mat));
    assert.ok(hall.some(p=>p.surveyPaint.tint[0]>1.5));
    assert.equal(hall.filter(p=>p.mat.includes('Doorpaper')).length,1);
    const warm={get:(key,tier,entry)=>entry.sha256===detail.sourceHash?detail:undefined};
    assert.equal(await addSurvey(id,[base],unexpected,unexpected,warm),detail);
    const explicit={tier:'detail',package:'/Game/KOOP/Art/Palace'};
    const authored=[ultra,explicit,base];
    await addSurvey(id,authored,unexpected,unexpected,cold,unexpected);
    assert.deepEqual(authored,[ultra,explicit,base]);
    const original=[base];
    await assert.rejects(addSurvey(id,original,unexpected,unexpected,warm,()=>Buffer.alloc(24)));
    assert.deepEqual(original,[base]);
  }
  {
    // A full KHS gate and its small original must use exactly one placement.
    const {FLOOR,TURN}=await import('../public/palaces/terrace.js');
    const T=await import('three');
    const {placeHeritage,finish}=await import('../src/landmarks/palace-detail.js');
    const {locations}=await import('../tools/pc/world/landmarks.mjs');
    for (const [host,name,removed,triangles,count,images] of [
      ['daehanmun','daehanmun',5649,453968,33,0],
      ['changdeokgung-donhwamun','donhwamun',10464,1323903,26,33]
    ]) {
      const [site,...extra]=locations.filter(({row})=>row.id===host);
      assert.equal(extra.length,0);
      const id=site.row.asset,raw=readFileSync(join(root,'public',id+'.glb'));
      const base={tier:'base',sourceHash:createHash('sha256').update(raw).digest('hex'),credit:'KO-OP',license:'Base'};
      const variants=[base],model=new T.Group(),pages=new Set();
      const spec=heritageSites[host].find(([key])=>key===name);
      placeHeritage(T,model,spec).updateMatrixWorld(true);
      const pack=(asset,tier,entry,kind,input,doc)=>{
        assert.deepEqual([asset,tier,kind],[id,'detail','prop']);
        assert.match(entry.license,/KOGL Type 1/);
        assert.match(entry.credit,/Korea Heritage Service/);
        const scene=doc.getRoot().listScenes()[0],parts=[];
        if (scene.listChildren().some(n=>n.getName()==='palace-wall-'+name)) {
          scene.traverse(n=>{
            for (const prim of n.getMesh()?.listPrimitives()??[]) {
              const role=n.getName();
              if (role==='palace-path-daehanmun') checkPaving(n,prim,false,846);
              if (role==='palace-terrace-donhwamun') {
                checkPaving(n,prim,true,526);
                const matrix=new T.Matrix4().fromArray(n.getWorldMatrix());
                const y=matrix.elements[13]+site.row.y+site.row.yOff;
                const a=Math.atan2(matrix.elements[8],matrix.elements[10])+site.row.ry;
                assert.ok(Math.abs(y-FLOOR)<1e-5 && Math.abs(a-TURN)<1e-5);
              }
              parts.push({indices:prim.getIndices().getCount(),sourceNode:role});
            }
          });
          return {tier,parts,sourceHash:entry.sha256};
        }
        const frame=scene.listChildren()[0].getWorldMatrix();
        assert.ok(frame.every((v,i)=>Math.abs(v-model.matrixWorld.elements[i])<1e-7));
        scene.traverse(n=>{
          for (const prim of n.getMesh()?.listPrimitives()??[]) {
            const mat=prim.getMaterial();
            assert.ok(mat.getDoubleSided() && mat.getAlphaMode()==='OPAQUE');
            assert.ok(mat.getBaseColorTexture()?.getImage().length>0);
            parts.push({indices:prim.getIndices().getCount(),paint:mat.getName()});
          }
        });
        return {tier,parts,sourceHash:entry.sha256};
      };
      const cold={get(){}};
      const detail=await addSurvey(id,variants,()=>raw,pack,cold,path=>{
        if (path.pathname.endsWith('.webp')) pages.add(path.pathname);
        return readFileSync(path);
      });
      assert.deepEqual(variants,[detail,base]);
      assert.equal(detail.palaceSurvey.removed,removed);
      const art=detail.parts.slice(-count),court=detail.parts.slice(0,-count);
      assert.equal(detail.palaceSurvey.count,count);
      assert.equal(art.reduce((n,p)=>n+p.indices/3,0),triangles);
      const {grounds}=detail.palaceSurvey,don=name==='donhwamun';
      assert.deepEqual(Object.keys(grounds).sort(),['names','trees']);
      assert.equal(grounds.trees.zelk.length,don?8:6);
      assert.equal(grounds.trees.gink?.length??0,don?0:6);
      assert.deepEqual(grounds.names,court.map(p=>p.sourceNode));
      assert.deepEqual(grounds.names.slice(0,2),['palace-wall-'+name,don?'palace-terrace-donhwamun':'palace-path-daehanmun']);
      assert.ok(court.length===2 || court.length===3 && court[2].indices===6 && court[2].sourceNode==='palace-label-'+name);
      assert.ok(court[0].indices>20000 && court[1].indices===3*(don?44184:72756));
      assert.equal(pages.size,images);
      for (const part of art) {
        const paint=part.surveyPaint;
        assert.equal(paint.name,part.paint);
        assert.equal(paint.gate,name);
        assert.ok(!paint.bridge);
        if (!/Gidan|Giwa|Stone/.test(paint.name)) continue;
        const m=new T.MeshStandardMaterial({name:paint.name});
        finish(name,m);
        assert.deepEqual(paint.tint,m.color.toArray());
        m.dispose();
      }
      const stale=()=>{throw Error('Unexpected gate conversion');};
      const warm={get:(key,tier,entry)=>entry.sha256===detail.sourceHash?detail:undefined};
      assert.equal(await addSurvey(id,[base],stale,stale,warm),detail);
      const tier={tier:'detail',package:'/Game/KOOP/Art/'+name};
      const custom=[tier,base];
      await addSurvey(id,custom,stale,stale,cold,stale);
      assert.deepEqual(custom,[tier,base]);
      const original=[base];
      await assert.rejects(addSurvey(id,original,()=>raw,stale,cold,stale),/Unexpected gate/);
      if (images) {
        await assert.rejects(addSurvey(id,original,stale,stale,warm,url=>{
          if (url.pathname.endsWith('.webp')) throw Error('Missing page');
          return readFileSync(url);
        }),/Missing page/);
        await assert.rejects(addSurvey(id,original,stale,stale,warm,url=>{
          const glb=readFileSync(url);
          const offset=glb.indexOf('pbr-7-12.webp');
          assert.ok(offset>0);
          glb.write('pbr-7-00.webp',offset);
          return glb;
        }),/Unregistered KHS/);
        let inspected=false;
        const changed={get(key,tier,entry){
          assert.notEqual(entry.sha256,detail.sourceHash);
          inspected=true;
          throw Error('Gate paint changed');
        }};
        await assert.rejects(addSurvey(id,original,stale,stale,changed,url=>{
          const bytes=readFileSync(url);
          if (url.pathname.endsWith('pbr-7-12.webp')) bytes[bytes.length-1]^=1;
          return bytes;
        }),/Gate paint changed/);
        assert.ok(inspected);
      }
      assert.deepEqual(original,[base]);
    }
  }
  {
    // Match the reference placement, including the tilted Okcheongyo
    // deck, Changdeokgung approach and the live Deoksugung join.
    const T=await import('three');
    const {placeHeritage}=await import('../src/landmarks/palace-detail.js');
    const {connect}=await import('../public/palaces/grounds.js');
    const clips=[],cells=new Map();
    const rows=[
      ['changgyeonggung','okcheongyo',747,97490,5,8],
      ['palace-changdeokgung','changdeok-bridge',1216,65728,12,6],
      ['palace-deoksugung','deoksu-bridge',0,56064,4,13]
    ];
    for (const [host,name,removed,triangles,count,trees] of rows) {
      const id='models/heroes/'+host;
      const raw=readFileSync(join(root,'public',id+'.glb'));
      const base={tier:'base',sourceHash:createHash('sha256').update(raw).digest('hex')};
      const variants=[base],deck=new T.Group();
      const spec=heritageSites[host].find(([key])=>key===name);
      const obj=placeHeritage(T,deck,spec);
      if (name==='deoksu-bridge') {
        // Re-evaluate the game terrain with its walking sampler. The
        // exporter fits against the independently triangulated mesh.
        const {locations}=await import('../tools/pc/world/landmarks.mjs');
        const {openMap}=await import('../tools/pc/world/terrain.mjs');
        const {sampleTerrainTile,decodeSurfaceTile}=await import('../src/streamer.js');
        const {row}=locations.find(({row})=>row.id===host);
        const map=await openMap();
        try {
          const terrain=decodeSurfaceTile(await map.ground(...row.tile));
          const group=new T.Group();
          group.position.set(row.x,row.y+row.yOff,row.z);
          group.rotation.y=row.ry;
          group.add(obj);
          connect(T,obj,name,(x,z)=>sampleTerrainTile(terrain,x,z));
          group.remove(obj);
        } finally { map.restore(); }
      }
      obj.updateMatrixWorld(true);
      let inserts=0,frame,waterY;
      const pack=(asset,tier,entry,kind,input,doc)=>{
        assert.deepEqual([asset,tier,kind],[id,'detail','prop']);
        const scene=doc.getRoot().listScenes()[0],parts=[];
        scene.traverse(n=>{
          for (const prim of n.getMesh()?.listPrimitives()??[]) {
            const mat=prim.getMaterial();
            if (n.getName()==='palace-join-'+name) {
              assert.equal(prim.getIndices().getCount(),70*36);
              for (const k of ['POSITION','NORMAL','COLOR_0'])
                assert.ok(prim.getAttribute(k).getArray().every(Number.isFinite));
              ++inserts;
            }
            const node=n.getName();
            if (node==='palace-path-'+name) checkPaving(n,prim,false,name==='changdeok-bridge'?216:96);
            if (node==='palace-stream-'+name) {
              assert.equal(prim.getIndices().getCount(),72*20*6);
              assert.equal(mat.getDoubleSided(),false);
              const pos=prim.getAttribute('POSITION'),uv=prim.getAttribute('TEXCOORD_0');
              const flow=prim.getAttribute('TEXCOORD_1');
              waterY=n.getWorldMatrix()[13]+pos.getElement(0,[])[1];
              assert.equal(pos.getCount(),73*21);
              assert.equal(pos.getCount(),flow.getCount());
              assert.ok(flow.getArray().every(Number.isFinite));
              assert.equal(pos.getCount(),uv.getCount());
              for (let i=0;i<pos.getCount();++i) {
                const [x,y,z]=pos.getElement(i,[]);
                assert.ok(Number.isFinite(x+y+z));
                assert.equal(y,pos.getElement(0,[])[1]);
                const depth=uv.getElement(i,[])[0];
                assert.ok(depth>.1 && depth<.6);
                assert.ok(prim.getAttribute('NORMAL').getElement(i,[])[1]>.6);
              }
            }
            if (node==='palace-lining-'+name) {
              for (const key of ['NORMAL','POSITION','COLOR_0','TEXCOORD_0','TEXCOORD_1'])
                assert.ok(prim.getAttribute(key).getArray().every(Number.isFinite));
              assert.ok(prim.getIndices().getCount()>=72*20*6);
            }
            parts.push({sourceNode:node,indices:prim.getIndices().getCount(),paint:mat.getName(),two:mat.getDoubleSided()});
          }
        });
        frame=scene.listChildren()[0].getWorldMatrix();
        return {tier,parts,sourceHash:entry.sha256};
      };
      const art=await addSurvey(id,variants,()=>raw,pack,{get(){}});
      assert.deepEqual(variants,[art,base]);
      assert.equal(art.palaceSurvey.removed,removed);
      const {grounds}=art.palaceSurvey;
      // Pass the map facets around each cut to the actual C++ clipper.
      // Include a second survey in the same cell on purpose. Select by
      // bounding box, without using the clipper's intersection decisions.
      const [tx,tz,n,e,length,width,pn,pe,up,yaw]=grounds.cut;
      const cell=tx+','+tz;
      if (!cells.has(cell)) {
        const {openMap}=await import('../tools/pc/world/terrain.mjs');
        const {placements}=await import('../tools/pc/world/landmarks.mjs');
        const map=await openMap();
        try {
          const terrain=await map.mesh(tx,tz);
          cells.set(cell,{terrain,sites:placements(tx,tz,terrain)});
        } finally { map.restore(); }
      }
      const {terrain:{pos,idx},sites}=cells.get(cell);
      const placed=sites.find(p=>p.asset===id);
      assert.ok([pn,pe,up,yaw].every((v,i)=>Math.abs(v-[...placed.location,placed.yaw][i])<.1));
      const at=i=>[Math.fround((tz*1000-pos[3*i+2])*100),Math.fround((pos[3*i]-tx*1000)*100)];
      const nearby=[],reach=Math.hypot(length,width)+100;
      for (let i=0;i<idx.length;i+=3) {
        const xyz=[at(idx[i]),at(idx[i+1]),at(idx[i+2])];
        if ([0,1].some(k=>[-1,1].some(d=>xyz.every(v=>d*(v[k]-[n,e][k])>reach)))) continue;
        nearby.push(xyz.flat().join(' '));
      }
      clips.push([n,e,...grounds.axis,length,width,nearby.length].join(' '),...nearby);
      assert.equal(grounds.trees.zelk.length,trees);
      assert.equal(grounds.trees.pine?.length??0,Number(name==='deoksu-bridge'));
      assert.ok(Math.abs(Math.hypot(...grounds.axis)-1)<1e-7);
      assert.ok(grounds.channel.every(v=>v>0));
      assert.equal(grounds.cut.length,10);
      const hostY=grounds.cut[8]*.01;
      assert.ok(Math.abs(grounds.level-hostY-waterY)<1e-4);
      assert.ok(hostY>grounds.level && hostY-grounds.level<14);
      assert.ok(grounds.cut.every(Number.isFinite) && Number.isFinite(grounds.level));
      assert.deepEqual(art.parts.filter(p=>p.bridgeSurface).map(p=>p.bridgeSurface),['stream','lining']);
      assert.deepEqual(grounds.names.slice(0,5),['bank','path','shrubs','stream','lining'].map(k=>'palace-'+k+'-'+name));
      assert.deepEqual(art.parts.slice(-count-grounds.names.length,-count).map(p=>p.sourceNode),grounds.names);
      assert.equal(inserts,Number(name==='deoksu-bridge'));
      assert.ok(frame.every((v,i)=>Math.abs(v-deck.matrixWorld.elements[i])<(i===13 ? .001 : 1e-7)));
      const bridge=art.parts.filter(p=>p.surveyPaint);
      assert.equal(bridge.length,count);
      assert.equal(bridge.reduce((n,p)=>n+p.indices/3,0),triangles);
      assert.ok(bridge.every(p=>p.two && p.paint===p.surveyPaint.name && p.surveyPaint.bridge===name));
      assert.ok(bridge.every(p=>p.surveyPaint.tint[0]>1));
      const bad=[base];
      await assert.rejects(addSurvey(id,bad,()=>raw,pack,{get(){}},()=>{throw Error('Missing survey');}),/Missing survey/);
      assert.deepEqual(bad,[base]);
    }
    assert.equal(cells.size,2);
    writeFileSync(join(out,'channels.txt'),clips.join('\n'));
  }
  {
    // The Western palace is a procedural web landmark, including the
    // adjoining museum, basin and garden in the same material buckets.
    const {proceduralModels}=await import('../tools/pc/world/procedural-landmarks.mjs');
    const {placeHeritage}=await import('../src/landmarks/palace-detail.js');
    const T=await import('three');
    const build=await proceduralModels({paint:false});
    const {glb,entry}=await build('seokjojeon');
    const id='models/procedural/seokjojeon';
    const {readMuseum}=await import('../tools/pc/world/palace-museum.mjs');
    let gallery;
    const base={tier:'base',sourceHash:entry.sha256,license:entry.license,credit:entry.credit};
    const model=new T.Group();
    placeHeritage(T,model,heritageSites.seokjojeon[0]).updateMatrixWorld(true);
    function record(asset,tier,source,category,input,doc) {
      assert.deepEqual([asset,tier,category],[id,'detail','prop']);
      assert.match(source.credit,/13999891579367004088/);
      const scene=doc.getRoot().listScenes()[0],parts=[];
      scene.traverse(n=>{
        for (const p of n.getMesh()?.listPrimitives()??[]) {
          const m=p.getMaterial();
          const survey=m.getName().startsWith('MI_SJJ_');
          if (!survey && !n.getName().startsWith('palace-')) {
            const kept=p.getIndices().getArray();
            assert.equal(new Set(kept).size,kept.length);
            for (const attr of p.listAttributes()) assert.equal(attr.getCount(),kept.length);
          }
          if (survey) {
            assert.ok(m.getBaseColorTexture() && m.getMetallicRoughnessTexture());
            if (m.getName()==='MI_SJJ_Lamp01a') {
              assert.equal(m.getAlphaMode(),'MASK');
              assert.ok(Math.abs(m.getAlphaCutoff()-.46)<1e-5);
            }
            if (/Wall|Ceiling|Floor/.test(m.getName())) assert.equal(m.getEmissiveTexture(),m.getBaseColorTexture());
          }
          parts.push({name:m.getName(),sourceNode:n.getName(),indices:p.getIndices().getCount(),metal:m.getMetallicFactor(),
                      pose:survey?new T.Matrix4().copy(model.matrixWorld).invert()
                        .multiply(new T.Matrix4().fromArray(n.getWorldMatrix())).toArray():n.getWorldMatrix(),
                      mesh:survey||n.getName().startsWith('palace-')?p:null});
        }
      });
      if (parts.some(p=>p.name==='glass')) gallery=readMuseum(doc).flatMap(w=>w.bays);
      if (parts.some(p=>p.name.startsWith('MI_SJJ_')))
        assert.ok(scene.listChildren()[0].getWorldMatrix().every((v,i)=>Math.abs(v-model.matrixWorld.elements[i])<1e-6));
      return {tier,sourceHash:source.sha256,parts};
    }
    const variants=[base],always={get(){}};
    const detail=await addSurvey(id,variants,()=>glb,record,always);
    const {grounds}=detail.palaceSurvey;
    // Top of each digitised tread and its outer lip, not an even
    // subdivision of the walker's ramp. Heights are in site cm.
    assert.equal(grounds.flight.length,18);
    grounds.flight.forEach(([z,y],i)=>{
      assert.ok(Math.abs(z-(1690.4+32.33*i))<.6 && Math.abs(y-(18-i)*16.65)<.2,[z,y]);
    });
    assert.deepEqual(grounds.names,['palace-seals-seokjojeon','palace-boxwood-seokjojeon',
      'palace-spray-seokjojeon','palace-basin-seokjojeon','palace-coping-seokjojeon','palace-court-seokjojeon',
      'palace-portico-seokjojeon','palace-ashlar-seokjojeon','palace-casements-seokjojeon']);
    const {pine,zelk}=grounds.trees;
    assert.equal(pine.length,8);
    assert.equal(zelk.length,8);
    assert.equal(pine.filter(([x])=>x>0 && x<800).length,2);
    assert.ok(zelk.every(([x])=>x<0));
    const extra=detail.parts.filter(p=>grounds.names.includes(p.sourceNode));
    assert.deepEqual(extra.map(p=>p.sourceNode),grounds.names);
    assert.equal(extra[0].metal,.68);
    // The web boxes overlap. Only the outer clipped skin and its folded
    // leaves survive. Verify the skin is closed before and after quantization.
    const hedge=extra[1].mesh;
    const leaves=hedge.getAttribute('POSITION'),blades=hedge.getAttribute('TEXCOORD_0');
    const indices=hedge.getIndices().getArray(),normals=hedge.getAttribute('NORMAL').getArray();
    const verts=leaves.getArray(),len=leaves.getCount();
    const skin=blades.getArray().findIndex((v,k)=>k%2 && v>=0)>>1;
    assert.ok(skin>100000 && skin<230000 && (len-skin)%5===0 && (len-skin)/5>=90000);
    assert.ok(verts.every(Number.isFinite) && normals.every(Number.isFinite));
    const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),axis=new T.Vector3(),edges=new Set();
    const snap=v=>Math.round(v*1600);
    const pointAt=(v,k)=>v.set(snap(verts[k*3]),snap(verts[k*3+1]),snap(verts[k*3+2]));
    function pair(i,j) {
      const key=i*skin+j;
      assert.ok(i<skin && j<skin && i!==j && !edges.has(key));
      if (!edges.delete(j*skin+i)) edges.add(key);
    }
    let triangles=0;
    for (let k=0;k<indices.length;k+=3) {
      const i=indices[k],j=indices[k+1],m=indices[k+2];
      pointAt(a,i);
      pointAt(b,j).sub(a).cross(pointAt(c,m).sub(a));
      axis.fromArray(normals,i*3).add(a.fromArray(normals,j*3)).add(c.fromArray(normals,m*3));
      assert.ok(b.dot(axis)>0,'finite outward hedge faces at 1/16 cm');
      if (i<skin) {
        pair(i,j);pair(j,m);pair(m,i);
      } else {
        assert.ok(j>=skin && m>=skin);
        ++triangles;
      }
    }
    assert.equal(edges.size,0);
    assert.equal(triangles,4*(len-skin)/5);
    const {entrance}=detail.palaceSurvey;
    const {ko,en}=entrance.captions;
    assert.ok(ko.title.includes('석조전') && en.title.includes('Seokjojeon'));
    assert.ok(ko.story.includes('추정') && en.story.includes('interpretation'));
    assert.ok(en.open.includes('O') && ko.open.includes('O'));
    const room=detail.parts.filter(p=>entrance.names.includes(p.sourceNode));
    assert.deepEqual(room.map(p=>p.sourceNode),entrance.names);
    assert.deepEqual(room.slice(0,3).map(p=>p.metal),[0,0,.45]);
    if (room[3]) {
      const label=room[3].mesh;
      assert.equal(label.getIndices().getCount(),18);
      assert.equal(label.getMaterial().getBaseColorTexture().getMimeType(),'image/png');
    }
    const shell=detail.parts.filter(p=>!p.surveyPaint && !extra.includes(p) && !room.includes(p));
    const art=detail.parts.filter(p=>p.surveyPaint);
    assert.deepEqual(variants,[detail,base]);
    assert.equal(art.length,44);
    assert.ok(art.every(p=>p.surveyPaint.hall==='seokjojeon' && p.name===p.surveyPaint.name));
    assert.equal(art.slice(0,-3).reduce((q,p)=>q+p.indices/3,0)+entrance.removed,509244);
    assert.equal(entrance.removed,1066);
    assert.equal(entrance.reach,1200);
    const cuts=art.slice(-3);
    assert.deepEqual(cuts.map(p=>p.sourceNode),['reveal','left','right'].map(k=>'palace-door-'+k+'-seokjojeon'));
    assert.deepEqual(cuts.map(p=>p.indices/3),[595,635,648]);
    const restore=([north,east,height])=>new T.Vector3(east,height,-north)
      .multiplyScalar(.01).applyMatrix4(model.matrixWorld.clone().invert());
    const pins=entrance.hinges.map(restore);
    assert.ok(pins[0].x<0 && pins[1].x>0 && pins[0].distanceTo(pins[1])>1.8);
    assert.ok(restore(entrance.lamp).y>pins[0].y+2);
    // A closed leaf covers the centre, and the open pair must not leave
    // a second wall in the passage. Check the actual sliced scan.
    const portal=[];
    for (const part of art) {
      const {mesh,pose}=part;
      const pts=mesh.getAttribute('POSITION'),indices=mesh.getIndices();
      const data=new T.BufferGeometry();
      data.setAttribute('position',new T.BufferAttribute(pts.getArray(),3,pts.getNormalized()));
      data.setIndex(new T.BufferAttribute(indices.getArray(),1));
      const ob=new T.Mesh(data,new T.MeshBasicMaterial({side:T.DoubleSide}));
      ob.matrixAutoUpdate=false;ob.matrix.fromArray(pose);
      ob.geometry.computeBoundingBox();
      const bounds=ob.geometry.boundingBox.clone().applyMatrix4(ob.matrix);
      if (bounds.max.z>=pins[0].z-2 && bounds.min.z<=pins[0].z+2) portal.push(ob);
      ob.updateMatrixWorld(true);
      if (!cuts.includes(part)) continue;
      assert.equal(part.nanite,false);
      assert.equal(mesh.getAttribute('COLOR_0').getCount(),pts.getCount());
      assert.equal(mesh.getAttribute('TEXCOORD_0').getCount(),pts.getCount());
      assert.equal(pts.getCount(),part.indices);
      assert.equal(mesh.getMaterial(),cuts[0].mesh.getMaterial());
      const n=mesh.getAttribute('NORMAL');
      const xyz=i=>new T.Vector3().fromArray(pts.getElement(i,[])),dir=i=>new T.Vector3().fromArray(n.getElement(i,[]));
      for (let i=0;i<pts.getCount();i+=3) {
        const start=xyz(i),face=xyz(i+1).sub(start).cross(xyz(i+2).sub(start));
        assert.ok(face.dot(dir(i).add(dir(i+1)).add(dir(i+2)))>0);
      }
    }
    const passage=closed=>{
      for (const x of [.043,-.412,.412,.62]) for (const y of [.13,1.6,2.31]) {
        const at=new T.Vector3(x,pins[0].y+y,pins[0].z+2);
        const hits=new T.Raycaster(at,new T.Vector3(0,0,-1),0,4).intersectObjects(portal);
        assert.equal(hits.length>0,closed);
      }
    };
    passage(true);
    for (let i=0;i<2;++i) {
      const ob=portal.at(i-2),p=pins[i];
      const spin=new T.Matrix4().makeRotationY((i?1:-1)*Math.PI/2);
      spin.setPosition(p.clone().sub(p.clone().applyMatrix4(spin)));
      ob.matrix.premultiply(spin);ob.updateMatrixWorld(true);
    }
    passage(false);
    for (const o of portal) {o.geometry.dispose();o.material.dispose();}
    assert.ok(art.some(p=>p.name==='MI_SJJ_Lamp01a'));
    let count=0;
    const original=await readModel(glb,id);
    original.getRoot().listScenes()[0].traverse(n=>{
      for (const p of n.getMesh()?.listPrimitives()??[]) count+=p.getAttribute('POSITION').getCount()/3;
    });
    assert.ok(shell.length && detail.palaceSurvey.removed>0);
    assert.equal(shell.reduce((q,p)=>q+p.indices/3,0)+detail.palaceSurvey.removed,count);
    assert.equal(createHash('sha256').update(glb).digest('hex'),entry.sha256);
    const {palaces,palaceGarden}=await import('../tools/pc/world/landmarks.mjs');
    // Compare both sets of water features against the original browser
    // coordinates, including the two different spaces used at this site.
    const water=await import('../public/app-ext/fountains.js');
    const {jets,reach,arc,gravity}=water.gardenBowl();
    const [cx,cz]=palaceGarden.poolC;
    const figures=water.gardenJets(cx,palaceGarden.poolTop-.29,cz);
    const sources=[...jets,...figures];
    assert.equal(sources.length,41);
    assert.equal(sources.filter(j=>j.splash).length,35);
    const spray=extra[2].mesh;
    const position=spray.getAttribute('POSITION'),flow=spray.getAttribute('TEXCOORD_1');
    const normal=spray.getAttribute('NORMAL'),tint=spray.getAttribute('COLOR_0');
    const faces=spray.getIndices().getArray();
    assert.equal(spray.getMaterial().getAlphaMode(),'BLEND');
    assert.equal(spray.getMaterial().getDoubleSided(),false);
    assert.equal(position.getCount(),15758);
    assert.equal(faces.length,81240);
    const vec=(attr,k)=>new T.Vector3().fromArray(attr.getElement(k,[]));
    // Closed casts use the web plinths, with turned lips aligned to the
    // eight original trajectories. Check every part after UE quantization.
    const cast=extra[0].mesh;
    const stone=cast.getAttribute('POSITION'),polish=cast.getAttribute('TEXCOORD_1');
    const turn=new T.Vector3(0,1,0);
    const castUV=cast.getAttribute('TEXCOORD_0');
    let basinY;
    original.getRoot().listScenes()[0].traverse(node=>{
      for (const q of node.getMesh()?.listPrimitives()??[]) {
        if (q.getMaterial()?.getName()!=='glass') continue;
        const points=q.getAttribute('POSITION');
        const corner=new T.Vector3(palaceGarden.pool[0][0],0,palaceGarden.pool[0][1])
          .applyAxisAngle(turn,palaceGarden.ry);
        for (let i=0;i<points.getCount();++i) {
          const p=vec(points,i);
          if (Math.hypot(p.x-corner.x,p.z-corner.z)<.001) basinY=p.y;
        }
      }
    });
    assert.ok(basinY<palaceGarden.poolTop);
    const basin=extra[3].mesh;
    assert.equal(basin.getMaterial().getDoubleSided(),false);
    assert.equal(basin.getMaterial().getAlphaMode(),'OPAQUE');
    assert.equal(basin.getMaterial().getBaseColorTexture(),null);
    const plane=basin.getAttribute('POSITION'),upward=basin.getAttribute('NORMAL');
    const depths=basin.getAttribute('TEXCOORD_0'),drift=basin.getAttribute('TEXCOORD_1');
    const poolFaces=basin.getIndices().getArray(),outline=palaceGarden.pool;
    assert.equal(plane.getCount(),3*outline.length+319);
    assert.equal(poolFaces.length/3,4*(outline.length-2)+320);
    const areas=new Map();
    for (let i=0;i<plane.getCount();++i) {
      const p=vec(plane,i);
      assert.ok(vec(upward,i).y>.999);
      const [depth,wet]=depths.getElement(i,[]);
      assert.ok(depth>.01 && depth<.3 && wet===0);
      assert.ok(Math.hypot(...drift.getElement(i,[]))<.22);
      if (i<outline.length) {
        const [x,z]=outline[i];
        assert.ok(p.distanceTo(new T.Vector3(x,basinY,z))<.00001);
      }
    }
    for (let i=0;i<poolFaces.length;i+=3) {
      const p=vec(plane,poolFaces[i]);
      a.copy(vec(plane,poolFaces[i+1])).sub(p);
      b.copy(vec(plane,poolFaces[i+2])).sub(p);
      assert.ok(a.y===0 && b.y===0 && a.cross(b).y>0);
      areas.set(p.y,(areas.get(p.y)??0)+a.y*.5);
    }
    assert.equal(areas.size,3);
    const originalArea=Math.abs(outline.reduce((sum,[x,z],i)=>{
      const [u,v]=outline[(i+1)%outline.length];
      return sum+x*v-z*u;
    },0))*.5;
    assert.ok(Math.abs(areas.get(basinY)-originalArea)<.001);
    const vessels=palaceGarden.fnt.filter(f=>f[0]==='stone');
    for (const [,,,size] of [vessels[1],vessels[3]]) {
      const want=Math.PI*(size-.053)**2;
      assert.ok([...areas.values()].some(a=>Math.abs(a-want)<.005));
    }
    const castNorm=cast.getAttribute('NORMAL'),body=cast.getIndices().getArray();
    const rim=figures.map(j=>({tip:new T.Vector3(...j.at),
      way:new T.Vector3(j.to[0],4*j.h,j.to[1]).normalize(),sum:new T.Vector3(),count:0}));
    const vertices=stone.getCount(),edgesOut=new Set();
    assert.ok(vertices>40000 && vertices<160000 && polish.getCount()===vertices);
    for (let i=0;i<vertices;++i) {
      const [,wear]=polish.getElement(i,[]);
      assert.ok(wear>=0 && wear<=1);
      assert.ok(Math.abs(castUV.getElement(i,[])[1]+basinY-stone.getElement(i,[])[1])<1e-5);
      if (wear<.7) continue;
      const p=vec(stone,i);
      for (const socket of rim) {
        a.copy(p).sub(socket.tip);
        if (Math.abs(a.dot(socket.way))>.00005 || a.length()>.023) continue;
        socket.sum.add(p);
        socket.count++;
      }
    }
    for (const socket of rim) {
      assert.ok(socket.count>=16);
      assert.ok(socket.sum.divideScalar(socket.count).distanceTo(socket.tip)<.00001);
    }
    const roundPoint=k=>vec(stone,k).applyAxisAngle(turn,palaceGarden.ry).multiplyScalar(3200).round();
    function closed(i,j) {
      const f=i*vertices+j;
      assert.ok(i!==j && !edgesOut.has(f));
      if (!edgesOut.delete(j*vertices+i)) edgesOut.add(f);
    }
    for (let i=0;i<body.length;i+=3) {
      const x=body[i],y=body[i+1],z=body[i+2];
      a.copy(roundPoint(x));
      b.copy(roundPoint(y)).sub(a).cross(c.copy(roundPoint(z)).sub(a));
      axis.copy(vec(castNorm,x)).add(vec(castNorm,y)).add(vec(castNorm,z)).applyAxisAngle(turn,palaceGarden.ry);
      assert.ok(b.dot(axis)>0,'outward bronze faces at 1/32 cm');
      closed(x,y);closed(y,z);closed(z,x);
    }
    assert.equal(edgesOut.size,0);
    // Every shared vertical plume has a turned collar. Its top circle
    // must remain centred at the original height after garden rotation.
    for (const j of jets.filter(j=>j.kind!==arc)) {
      const start=new T.Vector3(...j.at),sum=new T.Vector3();
      let seen=0;
      for (let i=0;i<vertices;++i) {
        const p=vec(stone,i);
        if (Math.abs(p.y-start.y)>.00005) continue;
        p.applyAxisAngle(turn,palaceGarden.ry);
        if (Math.abs(start.distanceTo(p)-.023)>.00005) continue;
        ++seen;
        sum.add(p);
      }
      assert.equal(seen,24);
      assert.ok(sum.divideScalar(seen).distanceTo(start)<.00001);
    }
    // A second pass must decline the already trimmed host. Its remaining
    // faces include other stone at overlapping heights.
    const {detachBowl}=await import('../tools/pc/world/palace-bowl.mjs');
    const {cutPalace}=await import('../tools/pc/world/palace-survey.mjs');
    const sample=await readModel(glb,id);
    const hero=cutPalace(sample,[{obj:model.parent,spec:heritageSites.seokjojeon[0]}],'seokjojeon');
    const before=sample.getRoot().listMeshes().flatMap(m=>m.listPrimitives()).map(p=>[p,p.getIndices()]);
    const trim=detachBowl(sample);
    assert.equal(trim.removed,3*palaceGarden.fnt.filter(f=>f[0]==='stone').reduce((n,r)=>n+r[5],0));
    assert.equal(before.filter(([p,idx])=>p.getIndices()!==idx).length,1);
    assert.ok(before.every(([p,idx])=>p.getIndices()===idx || p.getMaterial().getName()==='stone'));
    assert.throws(()=>detachBowl(sample),/Missing fountain foot|Incomplete garden vessel/);
    const {detachBasin}=await import('../tools/pc/world/palace-basin.mjs');
    const sheet=detachBasin(sample);
    assert.equal(sheet.level,basinY);
    assert.equal(sheet.faces.length*3,palaceGarden.poolTri.length);
    assert.throws(()=>detachBasin(sample),/Missing garden plane/);
    const {detachCoping}=await import('../tools/pc/world/palace-coping.mjs');
    const lip=detachCoping(sample);
    assert.equal(lip.removed,6*outline.length);
    assert.equal(trim.removed+hero+sheet.faces.length+lip.removed+240+768,detail.palaceSurvey.removed);
    // Match the six source plinths. The close version removes all
    // four rough rings on each one, even in the shadow of the abacus.
    {
      const pillars=extra[6].mesh,coords=pillars.getAttribute('POSITION'),axes=pillars.getAttribute('NORMAL');
      const stride=coords.getCount()/6,ix=pillars.getIndices().getArray();
      assert.equal(stride,24098);
      assert.equal(ix.length,3*6*(2*stride-4*33));
      assert.deepEqual(extra[6].pose,extra[5].pose);
      const q=new T.Vector3(),low=new T.Vector3(),high=new T.Vector3();
      for (let j=0;j<6;++j) {
        low.setScalar(Infinity);high.setScalar(-Infinity);
        const z=47.25+3*j;
        for (let k=0;k<stride;++k) {
          q.fromArray(coords.getElement(j*stride+k,[]));
          assert.ok(Math.hypot(q.x+32.2,q.z-z)<.66);
          low.min(q);high.max(q);
        }
        assert.ok(Math.abs(low.y-1.5)<.01 && Math.abs(high.y-11.55)<.01);
        assert.ok(high.x-low.x>1.2 && high.z-low.z>1.2);
      }
      // Stress the same grid used for the geometry's virtual pages.
      const point=k=>vec(coords,k).applyAxisAngle(turn,palaceGarden.ry).multiplyScalar(1600).round();
      for (let j=0;j<ix.length;j+=3) {
        const x=ix[j],y=ix[j+1],z=ix[j+2];
        const a=point(x),normal=point(y).sub(a).cross(point(z).sub(a));
        const face=vec(axes,x).add(vec(axes,y)).add(vec(axes,z)).applyAxisAngle(turn,palaceGarden.ry);
        assert.ok(normal.dot(face)>0);
      }
    }
    {
      assert.equal(gallery.length,42);
      assert.equal(gallery.filter(p=>!p.sill).length,3);
      assert.equal(extra[8].metal,.68);
      const panels=extra.slice(7,9).map(({mesh,pose},i)=>{
        assert.deepEqual(pose,extra[5].pose);
        const geo=new T.BufferGeometry();
        const xy=mesh.getAttribute('POSITION'),tri=mesh.getIndices();
        assert.equal(xy.getCount(),i?42*288:1761*77);
        assert.equal(tri.getCount(),i?42*248*3:1761*84*3);
        if (i) assert.equal(mesh.getAttribute('TEXCOORD_1').getCount(),xy.getCount());
        geo.setAttribute('position',new T.BufferAttribute(xy.getArray(),3));
        geo.setIndex(new T.BufferAttribute(tri.getArray(),1));
        return new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide}));
      });
      // Check the outer frame and all four lights, including the doors.
      // A shifted joint or a slab over the glass must fail the cook test.
      const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(-1,0,0),0,1);
      for (const {pane,post,bar} of gallery) {
        ray.ray.origin.set(pane.face+.5,(pane.y0+bar.y0)/2,pane.z0-.08);
        assert.equal(ray.intersectObjects(panels)[0]?.object,panels[1]);
        for (const z of [(pane.z0+post.z0)/2,(post.z1+pane.z1)/2])
          for (const y of [(pane.y0+bar.y0)/2,(bar.y1+pane.y1)/2]) {
            ray.ray.origin.set(pane.face+.5,y,z);
            assert.equal(ray.intersectObjects(panels).length,0);
          }
      }
      for (const m of panels) {m.material.dispose();m.geometry.dispose();}
    }
    const court=extra[5].mesh;
    const deck=court.getAttribute('POSITION'),surface=court.getAttribute('NORMAL'),run=court.getIndices().getArray();
    assert.equal(deck.getCount(),622*81);
    assert.equal(run.length,622*86*3);
    // Every block needs a solid bed and positive faces at the actual
    // Nanite position precision. Look at the baked world orientation.
    const stonePose=new T.Matrix4().fromArray(extra[5].pose);
    const courtAxes=new T.Matrix4().makeRotationY(palaceGarden.ry).elements;
    assert.ok(stonePose.elements.every((v,i)=>Math.abs(v-courtAxes[i])<1e-6));
    // All centre-line samples from the last KHS tread to the pool
    // have a bed. The old five treads rose a second time after a gap.
    const lane=[];
    for (let j=77;j<deck.getCount();j+=81) {
      const lo=vec(deck,j),hi=vec(deck,j+2);
      if (lo.x<=0 && hi.x>0) lane.push([lo.z,hi.z,Math.max(lo.y,hi.y)+.024]);
    }
    lane.sort((a,b)=>a[0]-b[0]);
    assert.ok(lane[0][0]<22.412 && lane.at(-1)[1]>=46);
    assert.ok(lane.every(([z,far,y],i)=>far>z && y<.001 && y>-.8 &&
      (!i || Math.abs(z-lane[i-1][1])<1e-4)));
    const p=j=>vec(deck,j).applyMatrix4(stonePose).multiplyScalar(1600).round();
    for (let i=0;i<run.length;i+=3) {
      const [x,y,z]=run.subarray(i,i+3);
      const start=p(x);
      axis.copy(vec(surface,x)).add(vec(surface,y)).add(vec(surface,z)).transformDirection(stonePose);
      assert.ok(p(y).sub(start).cross(p(z).sub(start)).dot(axis)>0);
    }
    assert.throws(()=>detachCoping(sample),/Unmatched garden coping/);
    const coping=extra[4].mesh;
    const stones=coping.getAttribute('POSITION'),grad=coping.getAttribute('NORMAL');
    const damp=coping.getAttribute('TEXCOORD_1'),rock=coping.getIndices().getArray();
    const caps=outline.reduce((n,[x,z],i)=>{
      const [u,v]=outline[(i+1)%outline.length];
      return n+Math.max(1,Math.round(Math.hypot(x-u,z-v)/.82));
    },0);
    assert.equal(stones.getCount(),outline.length*12+caps*77);
    assert.equal(rock.length/3,outline.length*6+caps*84);
    // Every backing run meets its neighbour on all six edges, even at
    // inward corners. Both walls must cross the real water plane.
    for (let i=0;i<outline.length;++i) {
      const j=12*i,k=12*((i+1)%outline.length);
      for (let t=0;t<12;t+=2) assert.ok(vec(stones,j+t+1).equals(vec(stones,k+t)));
      assert.ok(vec(stones,j).y<basinY && vec(stones,j+2).y>basinY);
      assert.ok(vec(stones,j+4).equals(vec(stones,j+2)));
      assert.ok(vec(stones,j+6).equals(vec(stones,j+8)));
    }
    for (let i=0;i<stones.getCount();++i)
      assert.ok(Math.abs(damp.getElement(i,[])[0]+basinY-vec(stones,i).y)<1e-5);
    for (let i=0;i<rock.length;i+=3) {
      const [x,y,z]=rock.subarray(i,i+3);
      const snapped=j=>vec(stones,j).applyAxisAngle(turn,palaceGarden.ry).multiplyScalar(1600).round();
      const start=snapped(x);
      axis.copy(vec(grad,x)).add(vec(grad,y)).add(vec(grad,z)).applyAxisAngle(turn,palaceGarden.ry);
      assert.ok(snapped(y).sub(start).cross(snapped(z).sub(start)).dot(axis)>0);
    }
    let first=0;
    for (const [i,j] of sources.entries()) {
      const arch=j.kind===arc,local=i>=jets.length;
      const flight=arch ? Math.sqrt((8*j.h+2*j.drop)/gravity) : -j.h;
      for (let a=0;a<=32;++a) {
        const s=a/32,point=new T.Vector3(...j.at);
        if (arch) point.add(new T.Vector3(j.to[0]*s,j.h*4*s*(1-s)-j.drop*s*s,j.to[1]*s));
        else point.y+=j.h*s*1.06;
        if (local) point.applyAxisAngle(new T.Vector3(0,1,0),palaceGarden.ry);
        const k=first+a*11;
        assert.ok(vec(position,k).lerp(vec(position,k+5),.5).distanceTo(point)<.00001);
        assert.ok(vec(position,k).equals(vec(position,k+10)));
        const [tag,f]=flow.getElement(k,[]);
        assert.equal(Math.floor(tag),local?200:reach);
        assert.ok(Math.abs((tag%1)*64-16-j.phase)<.00051 && Math.abs(f-flight)<1e-6);
        assert.ok(tint.getElement(k,[]).every((v,n)=>Math.abs(v-(n===3?j.still??0:j.glow[n]))<1e-6));
      }
      first+=33*11;
      if (j.splash) {
        const hit=new T.Vector3(...j.at);
        if (arch) hit.add(new T.Vector3(j.to[0],-j.drop,j.to[1]));
        hit.y+=.03;
        if (local) hit.applyAxisAngle(new T.Vector3(0,1,0),palaceGarden.ry);
        assert.ok(vec(position,first).distanceTo(hit)<.00001);
        assert.equal(flow.getElement(first,[])[1],0);
        assert.ok(Math.abs(vec(position,first+1).distanceTo(hit)-j.splash)<.00001);
        first+=25;
      }
    }
    assert.equal(first,position.getCount());
    for (let k=0;k<faces.length;k+=3) {
      const [a,b,c]=[0,1,2].map(n=>vec(position,faces[k+n]));
      assert.ok(b.sub(a).cross(c.sub(a)).dot(vec(normal,faces[k]))>1e-9,'outward spray faces');
    }
    const {palaceFloors}=await import('../tools/pc/world/palace-contact.mjs');
    const {avoidPalaceProps}=await import('../public/palaces/grounds.js');
    const visit=palaces.find(p=>p.row.id==='seokjojeon');
    const {x,z,tile}=visit.row,angle=palaceGarden.ry,cs=Math.cos(angle),sn=Math.sin(angle);
    const point=(u,v)=>new T.Vector3(x+u*cs+v*sn,0,z+v*cs-u*sn);
    const pool=point(...palaceGarden.poolC);
    const ground=(x1,z1)=>41+(z1-z)*.012+(x1-x)*.01;
    pool.y=ground(pool.x,pool.z);
    const floors=palaceFloors(palaces,ground),here=new Set([tile.join(',')]);
    try {
      for (let visit=0;visit<2;++visit) {
        floors.update(here);
        const p=pool.clone();
        avoidPalaceProps(p);
        assert.ok(p.distanceTo(pool)>6.84);
        for (const v of [23.6,25.8,27.25]) {
          const q=point(0,v);
          const path=ground(q.x,q.z)+.06,expected=41+(path-41)*(v-23.6)/3.7;
          assert.ok(Math.abs(floors.at(q.x,q.z)-expected)<1e-5);
        }
        floors.update(new Set());
        const absent=pool.clone();
        avoidPalaceProps(absent);
        assert.ok(absent.equals(pool));
      }
    } finally { floors.close(); }
    const custom={tier:'detail',package:'/Game/KOOP/Seokjojeon'};
    const keep=[custom,base],fail=()=>{throw Error('Unexpected procedural survey');};
    await addSurvey(id,keep,fail,fail,always,fail);
    assert.deepEqual(keep,[custom,base]);
  }
  const shore = { place:'seoul', origin:[318,30,410], direction:[0,0,-1],
    spacing:.25, surface:Array(209).fill(30), period:1.2, limit:6, maximum:12 };
  stageRules(dir, {shore});
  writeFileSync(join(out, 'World.json'), JSON.stringify({metadata:{shore}}));
  writeFileSync(join(out, 'Skips.kws'), cookSkips(shore));
  const doc = await new NodeIO().read(join(root, 'public/models/seoul-stream-path-light-illustrative-aperture-hood.glb'));
  const node = doc.getRoot().listScenes()[0].listChildren()[0];
  const part = node.getMesh().listPrimitives()[0];
  const material = part.getMaterial();
  assert.ok(material.getDoubleSided());
  const mesh = encodeMesh(node, part);
  material.setDoubleSided(false);
  const single = encodeMesh(node, part);
  // A reused detail can include the base plus several instances of one
  // supporter mould. Both fresh and cached variants serialize identically.
  const lamp={name:'light',indices:mesh.readUInt32LE(8)},cast={name:'fan',indices:120};
  const groups=[{variants:[{tier:'ultra',package:'/Game/KOOP/Art/Light',parts:[]},
    {tier:'detail',parts:[lamp,cast,cast]},{tier:'base',parts:[lamp]}]}];
  const totals={parts:4,triangles:2*lamp.indices/3+80,meshes:2};
  assert.deepEqual(editorTotals(groups),totals);
  assert.deepEqual(editorTotals(JSON.parse(JSON.stringify(groups))),totals);
  const first = 16 + mesh.readUInt32LE(4) * mesh.readUInt32LE(12) * 4;
  assert.deepEqual(single.subarray(0,first), mesh.subarray(0,first));
  for (let i=first;i<mesh.length;i+=12) {
    const tri = (bytes,k) => bytes.readUInt32LE(i+4*k);
    const indices = [0,1,2].map(k=>tri(single,k));
    assert.deepEqual(indices,[0,1,2].map(k=>part.getIndices().getScalar((i-first)/4+k)));
    if (tri(mesh,1)!==indices[1]) [indices[1],indices[2]]=[indices[2],indices[1]];
    assert.deepEqual([0,1,2].map(k=>tri(mesh,k)),indices);
  }
  material.setDoubleSided(true);
  writeFileSync(join(out, 'light.kwm'), mesh);
  node.setScale([-1,1,1]);
  writeFileSync(join(out, 'mirror.kwm'), encodeMesh(node,part));
  // Visual Studio gets the same checks in its own words, and says no to a flag it does not know.
  assert.deepEqual(toMsvc(['-std=c++20','-O1','-Wall','-Werror','a.cpp','-o','a.exe'],'C:\\tmp').filter(a=>!/^\/(?:nologo|EHsc|W3|D)/.test(a)),
    ['/utf-8','/FoC:\\tmp\\','/std:c++20','/O2','a.cpp','/Fea.exe']);
  assert.throws(()=>toMsvc(['-fsanitize=address'],''),/CXX/);
  const exe = join(dir, process.platform === 'win32' ? 'verify.exe' : 'verify');
  run(process.execPath, [join(tools, 'seats.mjs')], out);
  run(process.execPath, [join(tools, 'lanterns.mjs')], out);
  for (const site of ['jongmyo','changdeokgung']) {
    const id='models/heroes/'+site;
    const hall=await readModel(readFileSync(join(root,'public',id+'.glb')),id);
    const panels=[],byMaterial=new Map();
    hall.getRoot().listScenes()[0].traverse(n=>{
      for (const prim of n.getMesh()?.listPrimitives()??[]) {
        const p={sourceNode:n.getName(),material:'prop',twoSided:prim.getMaterial().getDoubleSided(),
          vertices:prim.getAttribute('POSITION').getCount(),indices:prim.getIndices().getCount()};
        panels.push(p);
        byMaterial.set(prim.getMaterial().getName(),p);
        if (site==='jongmyo' && prim.getMaterial().getName()==='Stone_Granite')
          writeFileSync(join(out,'bakseok.kwm'),encodeMesh(n,prim));
        if (site==='jongmyo' && prim.getMaterial().getName()==='Roof_Giwa')
          writeFileSync(join(out,'jeongjeon-roof.kwm'),encodeMesh(n,prim));
        if (site==='jongmyo' && prim.getMaterial().getName()==='Timber_Dancheong')
          writeFileSync(join(out,'jeongjeon-timber.kwm'),encodeMesh(n,prim));
        if (site==='changdeokgung' && ['Timber_Dancheong','Bronze_Gold'].includes(prim.getMaterial().getName()))
          writeFileSync(join(out,prim.getMaterial().getName()+'.kwm'),encodeMesh(n,prim));
      }
    });
    const artist={tier:'detail',parts:structuredClone(panels)},unchanged=structuredClone(artist);
    const levels=[artist,{tier:'base',parts:panels}];
    finishHall(id,levels,hall);
    const wood=byMaterial.get('Timber_Dancheong'),tile=byMaterial.get('Roof_Giwa');
    if (site==='changdeokgung') {
      assert.equal(byMaterial.size,5);
      for (const [name,p] of byMaterial) {
        assert.equal(p.palaceSurface,name);
        assert.equal(p.vertexLight,undefined);
        if (name==='Night_Emissive') {
          assert(Math.abs(p.lampPower-1.55)<1e-6 && Math.abs(p.lampTint[1]-.78)<1e-6);
        } else {
          assert.deepEqual(p.lampTint,[.72,.49,.29]);
          assert.equal(p.lampPower,1);
        }
      }
    } else {
      assert.equal(wood.shrineSurface,'Timber_Dancheong');
      assert.equal(tile.shrineSurface,'Roof_Giwa');
      assert.deepEqual(wood.lampTint,[.19,.115,.054]);
      assert.deepEqual(tile.lampTint,[.068,.081,.11]);
      assert.deepEqual(byMaterial.get('Night_Emissive').lampTint,[.32,.176,.0704]);
      const paving=byMaterial.get('Stone_Granite');
      assert.equal(paving.shrineSurface,'Stone_Granite');
      assert(!paving.lampTint && !paving.shrineBounce && !paving.vertexLight);
      for (const p of [wood,tile]) {
        assert.equal(p.vertexLight,'always');
        assert.equal(p.lampPower,1);
        assert.deepEqual(p.shrineBounce,[-.25,-.38,.89,.24,.76]);
      }
    }
    const previous=structuredClone(levels);
    wood.lampPower=99;
    tile.shrineSurface='Unknown';
    delete tile.shrineBounce;
    tile.palaceSurface='Unknown';
    finishHall(id,levels,hall);
    assert.deepEqual(levels,previous);
    assert.deepEqual(artist,unchanged);
    assert.throws(()=>shrineBounce({fragmentShader:'void main(){}'}),/equation/);
    const stale=structuredClone(levels);
    stale[1].parts.reverse();
    assert.throws(()=>finishHall(id,stale,hall),/order/);
  }
  const stars='models/heroes/gyeongju-cheomseongdae';
  const observatory=await readModel(readFileSync(join(root,'public',stars+'.glb')),stars);
  const [shaft]=observatory.getRoot().listNodes().filter(n=>n.getMesh());
  const [granite]=shaft.getMesh().listPrimitives();
  writeFileSync(join(out,'gyeongju-cheomseongdae.kwm'),encodeMesh(shaft,granite));
  assert(stoneLight(stars,'base',shaft,granite));
  assert(!stoneLight(stars,'detail',shaft,granite));
  assert(!stoneLight(stars,'base',shaft,{getMaterial:()=>({})}));
  assert(!stoneLight('models/heroes/other','base',shaft,granite));
  const plain={sourceNode:shaft.getName(),material:'prop',vertexLight:'always',
    lampTint:[0,0,0],lampPower:0,metal:1,roughness:.8};
  const active={...plain},author={...plain},texturedCap={...plain,maps:{albedo:{}}};
  const variants=[{tier:'ultra',parts:[author]},{tier:'base',parts:[active,texturedCap]}];
  await finishStoneLight(stars,variants);
  assert.deepEqual(active.lampTint,[1,.42,.078]);
  assert.equal(active.lampPower,1);
  assert.equal(active.roughness,.94);
  assert.equal(active.metal,0);
  // Exercise the live browser compile hook. Keep the attenuation and grain
  // equations in sync after the two different input spaces are resolved.
  const m=new MeshStandardMaterial({vertexColors:true});
  prepareLandmarkMaterial(m,undefined,null,null,'gyeongju-cheomseongdae');
  const shader={vertexShader:'#include <begin_vertex>',fragmentShader:'#include <emissivemap_fragment>'};
  m.onBeforeCompile(shader);
  m.dispose();
  const normalise=code=>code.replaceAll(/\/\/[^\n]*/g,'').replaceAll(/\s+/g,'')
    .replaceAll(/(?<=\d|\.)f(?=[,;)*+\-\/?:])/g,'').replaceAll('vec3','float3').replaceAll('fract(','frac(');
  const glsl=normalise(shader.fragmentShader.slice(shader.fragmentShader.indexOf('float level')))
    .replace('floatpixel=', 'grain=lerp(.5,grain,Wear.x>0.?0.:outside);floatpixel=')
    .replace('diffuseColor.rgb*=','floatdiffuse=')
    .replace('totalEmissiveRadiance*=diffuseColor.rgb','Amber=Light.rgb*diffuse');
  const header=readFileSync(join(tools,'../Source/KOOPWorldEditor/KoopObservatoryWash.h'),'utf8');
  const block=header.split('Custom(TEXT("Observatory wash"),TEXT(')[1].split(/\),\s*\d+\);/)[0];
  const hlsl=normalise(block.trim().split('\n').map(line=>JSON.parse(line)).join(''));
  assert.match(glsl,/^floatlevel=/);
  assert.equal(hlsl.slice(hlsl.indexOf('floatlevel=')),glsl+'returnDay.rgb*diffuse;');
  assert.deepEqual(author,plain);
  assert.deepEqual(texturedCap,{...plain,maps:{albedo:{}}});
  const cached=structuredClone(variants);
  Object.assign(cached[1].parts[0],{lampTint:[1,1,1],lampPower:5,roughness:.18});
  await finishStoneLight(stars,cached);
  assert.deepEqual(cached,variants);
  await finishStoneLight(stars,[{tier:'base',package:'Author',parts:[author]}]);
  assert.deepEqual(author,plain);
  const plaza=await readModel(readFileSync(join(root,'public/models/heroes/ddp.glb')),'models/heroes/ddp');
  const shell=plaza.getRoot().listNodes().find(n=>n.getName()==='DDP_Skin');
  const [skin]=shell.getMesh().listPrimitives();
  const paint=skin.getMaterial(),wrap=paint.getBaseColorTextureInfo();
  writeFileSync(join(out,'plaza.kwm'),encodeMesh(shell,skin,true,surfaceCoordinates(skin)));
  writeFileSync(join(out,'plaza.kwt'),await encodeTexture(paint.getBaseColorTexture().getImage(),0,
    wrap.getWrapS(),wrap.getWrapT()));
  run(process.execPath,[join(root,'tools/pc/world/test-tower-wash.mjs')],out);
  const tower=await readModel(readFileSync(join(root,'public/models/heroes/namsan-tower.glb')),'models/heroes/namsan-tower');
  const [mast]=tower.getRoot().listNodes().filter(n=>n.getMesh());
  const [painted]=mast.getMesh().listPrimitives();
  writeFileSync(join(out,'tower.kwm'),encodeMesh(mast,painted,true,surfaceCoordinates(painted)));
  const concrete=painted.getMaterial(),axis=concrete.getBaseColorTextureInfo();
  writeFileSync(join(out,'tower.kwt'),await encodeTexture(concrete.getBaseColorTexture().getImage(),0,axis.getWrapS(),axis.getWrapT()));
  const yeouido=await readModel(readFileSync(join(root,'public/models/heroes/63-building.glb')),'models/heroes/63-building');
  const [goldNode,goldPane]=yeouido.getRoot().listNodes().flatMap(n=>
    (n.getMesh()?.listPrimitives()??[]).filter(p=>p.getMaterial()?.getName()==='Gold reflective glass').map(p=>[n,p]))[0];
  const gold=goldPane.getMaterial(),goldInfo=gold.getBaseColorTextureInfo();
  assert.equal(goldInfo.getTexCoord(),0);
  assert.equal(gold.getEmissiveTextureInfo().getTexCoord(),1);
  assert.equal(gold.getEmissiveTexture(),gold.getBaseColorTexture());
  writeFileSync(join(out,'gold.kwm'),encodeMesh(goldNode,goldPane,true,surfaceCoordinates(goldPane)));
  writeFileSync(join(out,'gold.kwt'),await encodeTexture(gold.getBaseColorTexture().getImage(),0,
    goldInfo.getWrapS(),goldInfo.getWrapT()));
  const jamsil=await readModel(readFileSync(join(root,'public/models/heroes/lotte-tower.glb')),'models/heroes/lotte-tower');
  const steel=jamsil.getRoot().listNodes().find(n=>n.getName()==='Jamsil_Structure');
  const [member]=steel.getMesh().listPrimitives();
  writeFileSync(join(out,'steel.kwm'),encodeMesh(steel,member,true,surfaceCoordinates(member)));
  const crown=jamsil.getRoot().listNodes().find(n=>n.getName()==='Jamsil_Crown');
  const [ribbon]=crown.getMesh().listPrimitives();
  writeFileSync(join(out,'crown.kwm'),encodeMesh(crown,ribbon,true,surfaceCoordinates(ribbon)));
  const curtain=jamsil.getRoot().listNodes().find(n=>n.getName()==='Jamsil_Curtain');
  const [wall]=curtain.getMesh().listPrimitives();
  writeFileSync(join(out,'curtain.kwm'),encodeMesh(curtain,wall,true,surfaceCoordinates(wall)));
  const day=wall.getMaterial(),glass=day.getBaseColorTextureInfo();
  writeFileSync(join(out,'curtain.kwt'),await encodeTexture(day.getBaseColorTexture().getImage(),0,
    glass.getWrapS(),glass.getWrapT()));
  const night=day.getEmissiveTextureInfo();
  writeFileSync(join(out,'curtainglow.kwt'),await encodeTexture(day.getEmissiveTexture().getImage(),0,
    night.getWrapS(),night.getWrapT()));
  for (const name of ['gwanghwamun-gate','sungnyemun','heunginjimun']) {
    const id='models/heroes/'+name;
    const gate=await readModel(readFileSync(join(root,'public',id+'.glb')),id);
    let sign,roof,wood,stone;
    for (const group of gate.getRoot().listNodes()) for (const p of group.getMesh()?.listPrimitives()??[]) {
      const m=p.getMaterial(),uv=m.getBaseColorTextureInfo();
      if (uv && !m.getEmissiveTexture() && uv.getTexCoord()===0) {
        assert(!roof,id);
        roof=m.getBaseColorTexture();
        writeFileSync(join(out,name+'-roof.kwm'),encodeMesh(group,p,true,surfaceCoordinates(p)));
        continue;
      }
      if (uv && m.getEmissiveTexture() && m.getEmissiveTextureInfo().getTexCoord()===1 &&
          uv.getTexCoord()===0 && p.getAttribute('POSITION').getCount()>=1000) {
        assert(!stone,id);
        stone=m.getBaseColorTexture();
        assert.equal(stone,m.getEmissiveTexture(),id);
        writeFileSync(join(out,name+'-stone.kwm'),encodeMesh(group,p,true,surfaceCoordinates(p)));
        continue;
      }
      if (uv && m.getEmissiveTexture() && m.getEmissiveTextureInfo().getTexCoord()===0 &&
          uv.getTexCoord()===0 && p.getAttribute('POSITION').getCount()>=1000) {
        assert(!wood,id);
        wood=m.getBaseColorTexture();
        assert.equal(wood,m.getEmissiveTexture(),id);
        writeFileSync(join(out,name+'-wood.kwm'),encodeMesh(group,p,true,surfaceCoordinates(p)));
        continue;
      }
      if (p.getAttribute('POSITION').getCount()!==4 || p.getIndices()?.getCount()!==6) continue;
      if (!uv || !m.getEmissiveTexture() || m.getEmissiveTextureInfo().getTexCoord()!==0) continue;
      const stem=join(out,name);
      writeFileSync(stem+'.kwm',encodeMesh(group,p,true,surfaceCoordinates(p)));
      writeFileSync(stem+'.kwt',await encodeTexture(m.getBaseColorTexture().getImage(),0,uv.getWrapS(),uv.getWrapT()));
      assert(!sign,id);
      sign=m.getBaseColorTexture();
    }
    assert(roof && sign && roof===sign && wood===sign && stone===sign,id);
  }
  // Only the registered channels are safe fixture names. Read their actual
  // GLBs and verify that each location still belongs to the browser atlas.
  const catalogue=readFileSync(join(tools,'../Source/KOOPWorld/Public/KoopBeaconSites.h'),'utf8');
  const beacons=Array.from(catalogue.matchAll(/\{"([a-z0-9-]+-lighthouse)",/g),match=>match[1]);
  assert(beacons.length && beacons.length===new Set(beacons).size);
  const atlas=JSON.parse(readFileSync(join(root,'public/data/landmarks-meta.json'),'utf8')).meta;
  for (const id of beacons) {
    const source='models/heroes/'+id;
    assert(atlas.some(row=>row.id===id && row.glb===source+'.glb'),id);
    const scene=await readModel(readFileSync(join(root,'public',source+'.glb')),source);
    const glow=scene.getRoot().listNodes().find(node=>node.getName()===id+'_glow');
    assert(glow,id);
    const [panel]=glow.getMesh().listPrimitives();
    writeFileSync(join(out,id+'.kwm'),encodeMesh(glow,panel,true,surfaceCoordinates(panel)));
    const shell=scene.getRoot().listNodes().find(node=>node.getName()===id+'_panel');
    if (shell) {
      const [body]=shell.getMesh().listPrimitives();
      writeFileSync(join(out,id+'_panel.kwm'),encodeMesh(shell,body,true,surfaceCoordinates(body)));
    }
  }
  // One minute of real-time sky packets in each setting, 60 updates/s.
  const sky=[];
  for (const [start,lat,lon] of [
    ['2026-06-21T12:35',37.5665,126.978], ['2026-03-21T06:32',36,129.4],
    ['2026-12-21T17:12',33.5,126.5], ['2026-01-03T23:45',35.1796,129.0756],
  ]) {
    const at=Date.parse(start+':00+09:00');
    for (let i=0;i<3600;i++) {
      const t=at+i*1000/60, sun=sunPosition(t,lat,lon), moon=moonPosition(t,lat,lon);
      sky.push(sun.alt,sun.az,moon.alt,moon.az);
    }
  }
  writeFileSync(join(out,'suntrack.bin'),Buffer.from(new Float32Array(sky).buffer));
  for (const probe of ['check', 'overlay', 'pace', 'realtime', 'solar', 'clouds', 'beacons', 'gallery', 'skips', 'lights', 'actor_updates', 'seats', 'eaves', 'lanterns', 'plaza', 'gates', 'observatory', 'palace', 'jeongjeon', 'jeongjeon-roof', 'bakseok', 'channel', ...(gardenInputs.length ? ['garden'] : []), 'tower', 'curtain', 'yeouido', 'jamsil-steel', 'jamsil-lights']) {
    const heavy=['gates','observatory','palace','jeongjeon','jeongjeon-roof','bakseok','garden','clouds','yeouido','curtain','beacons','gallery'].includes(probe) ||
      probe.startsWith('jamsil-');
    compile(['-std=c++17','-Wall','-Wextra','-Werror',...(heavy?['-O2']:[]),join(tools,probe+'.cpp'),'-o',exe], {stdio:'inherit'});
    run(exe, probe==='channel' ? ['channels.txt'] : probe==='skips' ? ['shots.bin'] : probe==='check' ? ['light.kwm','mirror.kwm'] : [], out);
  }
  run(process.execPath, [join(tools, 'skips.mjs'), 'shots.bin'], out);
  console.log('[PASS] Unreal pack helpers, portable material expressions, geometry, bilingual controls and scoring');
} finally {
  rmSync(dir, {recursive:true,force:true});
}
