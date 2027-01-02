// Compare actual world-space points from hold() with the Unreal reader.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { Document } from '@gltf-transform/core';
import { collection } from '../public/avatar/collection.js';
import { createBody,farNames } from '../public/people/pose.js';
import { createPoser,jointsOf,measure } from '../public/people/poser.js';
import { createProps,shapeOf } from '../public/people/props.js';
import { lookFrom } from '../public/people/wardrobe.js';
import { encodeMesh } from '../tools/pc/ue-mesh.mjs';
import { actorFile } from '../tools/pc/world/art.mjs';
import { dresser } from '../tools/pc/world/dresser.mjs';
import { faceTable } from '../tools/pc/world/faces.mjs';
import { handsetId,handsetMesh } from '../tools/pc/world/handsets.mjs';
import { crowdTables } from '../tools/pc/world/layers.mjs';
import { citizenRigs } from '../tools/pc/world/models.mjs';
import { fitPerson,kit } from '../tools/pc/world/person.mjs';
import { fitSurveyWalkers,publishSurveyWalkers } from '../tools/pc/world/survey-people.mjs';
import { encodePerson } from '../tools/pc/world/wear.mjs';

const dir=mkdtempSync(join(tmpdir(),'koop-handset-'));
const file=name=>join(dir,name),save=(name,bytes)=>writeFileSync(file(name),bytes);

// Source poses before and after poser.apply. The extended sweep covers
// nine bodies, fifteen recordings, four phases and nine turns, including
// both sides of the chest's .5 radian threshold (4,860 comparisons).
function lookTurns(actor,bank,rig,bones,scale) {
  const poser=createPoser(bank,{bones:actor.bones,list:rig.bones,leg:rig.leg,bodyY:rig.bodyY});
  const order=farNames(bank,rig.bones.map(b=>b.name));
  const joints=bones.boneNames.map(name=>order.indexOf(name)),matrices=new Float32Array(order.length*12);
  assert.ok(joints.length===20 && !joints.includes(-1));
  const all=process.argv.includes('--all-looks');
  const clips=all?['plain','old','screen','call','callR','lively','plain4','brisk','reserved','shuffle',
    'behind','power','stand','standScreen','jog']:['plain','standScreen','callR'];
  const phases=all?[0,3/16,9/16,14/16]:[0,9/16];
  const turns=all?[-1.20,-.79,-.49,-.13,.02,.31,.51,.9,1.2]:[-1.2,-.49,.51,1.2];
  const samples=new Float32Array(clips.length*phases.length*turns.length*(1+20*12*2));
  let i=0;
  function sample(name,phase,turn) {
    actor.play(bank.clips.get(name),phase);
    if (turn) poser.apply({look:[turn,0]},[]);
    actor.settle();
    actor.world(0,0,0,0,scale);
    actor.writeFar(matrices,0);
    for (const j of joints) {
      samples.set(matrices.subarray(j*12,j*12+12),i);
      i+=12;
    }
  }
  for (const name of clips) for (const phase of phases) for (const turn of turns) {
    samples[i++]=turn;
    sample(name,phase,0);
    sample(name,phase,turn);
  }
  return Buffer.from(samples.buffer);
}

try {
  const flags=process.argv.includes('--sanitize')?['-fsanitize=address,undefined','-fno-omit-frame-pointer']:[];
  execFileSync(process.env.CXX||'c++',['-std=c++17','-O2','-Wall','-Wextra','-Wshadow','-Werror',...flags,
    fileURLToPath(new URL('./pc-handsets.cpp',import.meta.url)),'-o',file('reader')],{stdio:'inherit'});
  const mesh=encodeMesh(...handsetMesh(new Document())),source=shapeOf('phone');
  assert.equal(mesh.readUInt32LE(4),source.position.length/3);
  assert.equal(mesh.readUInt32LE(8),source.index.length);
  assert.ok(!actorFile(dir,handsetId,'detail'));
  assert.throws(()=>actorFile(dir,'handheld/../phone','detail'));
  console.log('[PASS] One original phone mesh',mesh.readUInt32LE(4),'vertices,',source.index.length/3,'triangles');

  const {table,faces,walks}=await crowdTables(52);
  save('Citizens.kgc',table);
  save('Faces.kgf',faceTable(52,faces));
  save('Walks.kgw',walks);
  const {bank,rigs,parts}=await kit(),bodies=await rigs(),props=createProps({THREE});
  const frames=new Set();
  for await (const {body,person,bones} of citizenRigs()) {
    const {look}=person;
    const {rig,scale,mesh:far,spans}=await parts.far(await parts.harvest(look),look.sex);
    // The two original single-prop outfits keep their own frame shapes
    // but no longer show a second pair when an actor wears glasses.
    if (look.props.length===1 && /^glasses-/.test(look.props[0].name)) {
      const [,start,end]=spans.find(s=>s[0]==='prop');
      const ids=[...new Set(far.index.subarray(start,end))];
      const selected=person.things.points.filter(p=>p.kind===7);
      assert.equal(selected.length,ids.length);
      assert.ok(!person.pair.some((bone,i)=>(bone>>8)===5 && !person.finish[i]));
      ids.forEach((id,i)=>{
        assert.deepEqual(selected[i].p,Array.from(far.position.subarray(3*id,3*id+3)));
        const open=.55+.45*far.color[id*4+3]/255;
        assert.deepEqual(selected[i].colour,[0,1,2].map(k=>Math.fround((far.color[id*4+k]/255)**2*open)));
      });
      frames.add(look.props[0].name);
    } else if (look.props.some(p=>p.name==='crossbody')) {
      assert.ok(person.pair.some((bone,i)=>bone===3*257 && !person.finish[i]));
    }
    const actor=createBody(THREE,bank,{...bodies[rig],skirt:.08});
    const user={list:bodies[rig].bones,bones:actor.bones};
    user.marks=measure(jointsOf(user));
    const points=person.phoneGrips();
    assert.equal(points.length,24);
    for (const name of ['call','callR','screen','standScreen']) {
      const clip=bank.clips.get(name),item=props.hold(user,'phone',{side:clip.grip});
      const count=name==='standScreen'?4:16;
      for (let i=0;i<count;i++) {
        const t=count===16?i/16:.6*(1-Math.cos(2*Math.PI*i/count))/clip.T;
        actor.play(clip,t%1);
        actor.settle();
        item.update(0);
        for (const s of [0,1,-1]) {
          const p=item.object.localToWorld(new THREE.Vector3(.03675*s,.075*s,.0039*s))
            .multiplyScalar(100*scale*(look.scale||1));
          points.push(-p.z,p.x,p.y);
        }
      }
      item.dispose();
    }
    save(body.id+'.bin',Buffer.from(Float32Array.from(points).buffer));
    save(body.id+'.look',lookTurns(actor,bank,bodies[rig],bones,scale*(look.scale||1)));
  }
  assert.deepEqual(frames,new Set(['glasses-big','glasses-oval']));

  const {label,...base}=collection[2],look=lookFrom(base,{id:'handset',age:32,season:'s'});
  for (const walk of [15,16,17,1]) {
    const model=await fitPerson(look,'mini',walk);
    try {
      const plain=encodePerson(model,52,8,'mini',true);
      const packed=encodePerson(model,52,8,'mini',true,true);
      assert.equal(packed.out.toString('ascii',0,4),'KWC1');
      assert.deepEqual(plain.handset,packed.handset);
      if (walk===1) {assert.equal(plain.handset,undefined);continue;}
      assert.equal(plain.handset.readUInt32LE(28),walk);
      assert.equal(plain.handset.length,800);
      save(walk+'.kph',plain.handset);
      if (walk===15) save('Outfit.kwo',plain.out);
    } finally {model.dispose();}
  }
  execFileSync(file('reader'),[],{cwd:dir,stdio:'inherit'});
  const worker=dresser(dir,52,'mini',{strictLook:true});
  try {
    const request=walk=>worker.set(base,{},look,{walk,compact:true});
    request(17);
    await worker.idle();
    assert.equal(readFileSync(file('Handset.kph')).readUInt32LE(28),17);
    request(3);
    await worker.idle();
    assert.ok(!existsSync(file('Handset.kph')));
    request(15);
    worker.set(null);
    request(16);
    await worker.idle();
    const replacement=readFileSync(file('Handset.kph'));
    assert.equal(replacement.readUInt32LE(28),16);
    assert.equal(replacement.readUInt32LE(8),worker.ready);
    worker.set(null);
    await worker.idle();
    assert.ok(!existsSync(file('Handset.kph')));
    request(15);
  } finally {await worker.close();}
  assert.ok(!existsSync(file('Handset.kph')) && !existsSync(file('Handset.kph.partial')));
  console.log('[PASS] No stale phone after mode or slot change, departure or shutdown');

  if (process.argv.includes('--visit')) {
    const frame={candidates:[[0,1,6,0]],walks:[[0,17]],actors:[[4]]};
    const layers=file('layers');
    mkdirSync(layers);
    const script=`
import json,sys,struct
from pathlib import Path
sys.path.insert(0,sys.argv[1])
import visits
folder=Path.cwd()
files=json.loads(sys.argv[2])
visits._bind_wardrobe(folder, files, visits._WITH_PHONE, 29, folder / 'Phone')
phone=(folder/'Phone'/'Handset.kph').read_bytes()
assert struct.unpack_from('<4sII',phone)==(b'KPH1',29,1)
assert struct.unpack_from('<I',phone,28)[0]==17
files.pop('Handset.kph')
visits._bind_wardrobe(folder, files, visits._WEAR, 42, folder / 'Plain')
assert not (folder/'Plain'/'Handset.kph').exists()
`;
    const close=await fitSurveyWalkers(frame,()=>({look}),true,true);
    const [{files}]=publishSurveyWalkers(layers,close);
    assert.ok(files['Handset.kph']);
    execFileSync(process.env.PYTHON||'python3',['-B','-c',script,
      fileURLToPath(new URL('../apps/unreal/BuildTools/',import.meta.url)),JSON.stringify(files)],
      {cwd:dir,stdio:'inherit'});
    console.log('[PASS] Survey wearer with and without optional phone, session binding');
  }
} finally {
  rmSync(dir,{recursive:true,force:true});
}
