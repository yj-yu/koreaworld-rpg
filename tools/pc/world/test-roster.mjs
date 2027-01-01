// Optional --roster check. Boot the real people worker with WebGL, the
// original clothing factories and both kinds of sports ground. No account,
// slot, network service or simulated second match is required.
import { chromium } from 'playwright';
import * as T from 'three';
import { execFileSync } from 'node:child_process';
import { readFileSync,writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compile } from '../../../scripts/lib/cxx.mjs';
import { playGame,localOnly } from './session.mjs';
import { installRoster } from './roster-source.mjs';
import { rosterFiles } from './match-roster.mjs';
import { installMatch } from './match-source.mjs';
import { installScenes } from './scene-source.mjs';
import { sceneFiles } from './scenes.mjs';
import { worldFrame } from './frame.mjs';
import { capabilities,crowdTables,frameWriter } from './layers.mjs';

async function prepare() {
  const [T,{getStage},{dress},{pitch},{troupe},{uniform},avatar]=await Promise.all([
    'node_modules/three/build/three.module.js','people/stage.js',
    'sites/jamsil-football/squad.js','sites/jamsil-football/pitch.js',
    'grounds/kbo/scene.js','grounds/kbo/cast.js','avatar/look.js'
  ].map(name=>import(new URL(name,document.baseURI).href)));
  const scene=new T.Scene(),renderer=new T.WebGLRenderer(),camera=new T.PerspectiveCamera(55,4/3,.1,3000);
  renderer.setSize(512,384);
  const pos=new T.Vector3(1353.2,28.9,-1394);
  camera.position.copy(pos);
  camera.position.y+=1.7;
  camera.position.z+=12;
  camera.lookAt(pos.x,pos.y+1,pos.z);
  camera.updateMatrixWorld();
  const g=globalThis.__game={THREE:T,scene,renderer,camera,st:{pos},worldFrames:1,night:()=>0,spill:()=>()=>{}};
  const stage=await getStage();
  pitch(g,{x:pos.x-.5,y:pos.y-.36,z:pos.z-2.5},{});
  const root=scene.getObjectByName('Jamsil squad'),ball=scene.getObjectByName('Jamsil football');
  const job=troupe(T,[0,1],{seats:[],turn:.3},false);
  let next;
  do next=job.next();while (!next.done);
  const baseball=next.value.mesh;
  baseball.position.copy(pos);
  scene.add(baseball);
  const actors=[];
  for (const [i,{profile,opts}] of [dress(1),dress(11),dress(23),uniform(avatar,[0,1],11)].entries()) {
    const d=await stage.double(profile,opts);
    const parent=i===3 ? baseball : root;
    if (i===3) d.obj.name=opts.id;
    parent.add(d.obj);
    d.obj.position.copy(parent.worldToLocal(pos.clone().add(new T.Vector3(-3+i*2,0,i===2?-55:0))));
    d.obj.visible=true;
    actors.push(d);
  }
  globalThis.playField=async step=>{
    baseball.visible=step===1;
    ball.visible=root.visible=!baseball.visible;
    actors[0].obj.visible=step!==2;
    camera.position.z=pos.z+(step===3?36:12);
    for (let i=0;i<60;i++) {
      for (const d of actors) d.step(.035);
      scene.updateMatrixWorld();
      camera.updateMatrixWorld();
      stage.finish();
      const m=globalThis.__koopMatch(1000,-1000,false);
      if (m?.cast?.length) return m;
      await new Promise(ok=>requestAnimationFrame(ok));
    }
    throw Error('No people appeared on the pitch');
  };
}

// Evaluate skin matrices in east, up, south in metres, independently of
// the native axis conversion, bone table addressing and material packing.
function reference(folder,cast,fine=false) {
  const samples=[];
  for (const {id,pose,close} of cast) {
    if (fine && !close) continue;
    const kit=readFileSync(join(folder,'Roster_'+id+(fine?'.kfa':'.kam'))).subarray(fine?8:0);
    const values=Buffer.from(fine?close:pose,'base64');
    const joints=Array.from({length:fine?66:27},(_,j)=>{
      const row=Array.from({length:12},(_,c)=>values.readFloatLE(j*48+c*4));
      return new T.Matrix4().set(...row,0,0,0,1);
    });
    for (let i=0;i<kit.readUInt32LE(4);i++) {
      const k=32+i*56;
      const p=new T.Vector3(kit.readFloatLE(k),kit.readFloatLE(k+4),kit.readFloatLE(k+8));
      const a=new T.Vector3();
      for (let j=0;j<4;j++) {
        const w=kit.readFloatLE(k+40+4*j);
        if (w) a.addScaledVector(p.clone().applyMatrix4(joints[kit[k+36+j]]),w);
      }
      samples.push(-100*a.z,100*a.x,100*a.y);
    }
  }
  return Buffer.from(Float64Array.from(samples).buffer);
}

export async function checkRoster(root,flags) {
  const server=await playGame(),exe=join(root,process.platform==='win32'?'field.exe':'field');
  const dir=fileURLToPath(new URL('../../../apps/unreal/BuildTools/roster.cpp',import.meta.url));
  const roster=rosterFiles(root),session=214,names=[];
  let browser,scenes;
  const old=globalThis.__game;
  try {
    compile(['-std=c++17','-Wall','-Wextra','-Werror',...flags,dir,'-o',exe],{stdio:'inherit'});
    browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--enable-unsafe-swiftshader']});
    const page=await browser.newPage({serviceWorkers:'block'});
    await localOnly(page,server.url);
    await page.route(server.url,r=>r.fulfill({contentType:'text/html',body:'<!DOCTYPE html><title>KO-OP</title>'}));
    await page.goto(server.url);
    await page.evaluate(prepare);
    assert.ok(await page.evaluate(installScenes,true));
    assert.ok(await page.evaluate(installMatch,{badges:true}));
    assert.ok(await page.evaluate(installRoster,true));
    scenes=sceneFiles(root,page);
    const st={mode:'walk',pos:new T.Vector3(1353.2,28.9,-1394),yaw:0};
    globalThis.__game={THREE:T,st,worldFrames:1,camera:new T.PerspectiveCamera(),scene:new T.Scene(),keys:new Set(),
      manifest:{origin:{lat:37,lon:127,kx:88000,kz:111000}},clockH:()=>12,env:{sun:{h:12,alt:47,az:123}}};
    const shared=await crowdTables(session);
    async function writer(bits) {
      const w=frameWriter(root,session);
      await w.prepare(shared);
      const ack=Buffer.alloc(12);
      ack.write('KXA1');ack.writeUInt32LE(session,4);ack.writeUInt32LE(capabilities.scene,8);
      writeFileSync(join(root,'Features.kxl'),ack);
      ack.write('KXB1');ack.writeUInt32LE(bits,8);
      writeFileSync(join(root,'Features2.kxl'),ack);
      w.write(worldFrame(),1);
      return w;
    }
    const fine=await writer(225),modern=await writer(97),legacy=await writer(33);
    assert.ok(fine.fineRoster && !modern.fineRoster && !(await writer(129)).fineRoster);
    assert.ok(modern.roster && !legacy.roster && !(await writer(64)).roster);
    const play=async step=>page.evaluate(step=>globalThis.playField(step),step);
    for (const [i,n] of [3,1,2,3].entries()) {
      let match=await play(i);
      assert.equal(match.cast.length,n);
      assert.equal(match.cast.filter(v=>v.look).length,i<2?n:0);
      scenes.frame(null,match);
      roster.sample(match);
      await Promise.all([scenes.pending,roster.finish()]);
      match=await play(i);
      scenes.frame(null,match);
      const rows=roster.sample(match);
      assert.equal(rows?.length,4+n*1300);
      assert.equal(rows.readUInt32LE(0),match.resident);
      const frame={...worldFrame(),match,roster:rows,fineRoster:roster.precision};
      const wire=fine.write(frame,1);
      const near=match.cast.filter(p=>p.close).length;
      assert.equal(near,[2,1,1,0][i]);
      assert.equal(roster.precision?.length,near ? 4+near*3172 : undefined);
      assert.equal(wire.includes('HRO1'),near>0);
      assert.ok(!modern.write(frame,1).includes('HRO1'));
      assert.ok(!fine.write({...frame,roster:null},1).includes('HRO1'));
      assert.ok(wire.includes('JNT1') && wire.includes('MCH1'));
      assert.ok(!legacy.write(frame,1).includes('JNT1'));
      assert.ok(!modern.write({...frame,match:null},1).includes('JNT1'));
      const name='team'+i;
      writeFileSync(join(root,name),wire);
      writeFileSync(join(root,name+'.ref'),reference(root,match.cast));
      writeFileSync(join(root,name+'.fine'),reference(root,match.cast,true));
      names.push(name);
      const row=match.cast[0];
      if (row.close) {
        const damaged=Buffer.from(row.close,'base64');
        damaged.writeFloatLE(Infinity,4);
        assert.equal(roster.sample({...match,cast:[{...row,close:damaged.toString('base64')}]}).length,1304);
        assert.equal(roster.precision,undefined);
        const shifted=Buffer.from(row.close,'base64');
        for (let j=0;j<66;j++) shifted.writeFloatLE(shifted.readFloatLE(48*j+12)+9,48*j+12);
        assert.equal(roster.sample({...match,cast:[{...row,close:shifted.toString('base64')}]}).length,1304);
        assert.equal(roster.precision,undefined);
      }
      const faulty=pose=>roster.sample({...match,cast:[{...row,pose}]});
      assert.equal(faulty('broken'),undefined);
      const skew=Buffer.from(row.pose,'base64');
      skew.writeFloatLE(NaN,4);
      assert.equal(faulty(skew.toString('base64')),undefined);
      assert.equal(roster.sample({...match,cast:[row,row]}).length,1304);
      assert.equal(roster.sample({...match,cast:Array(49).fill(row)}),undefined);
    }
    execFileSync(exe,[root,...names],{stdio:'inherit'});
  } finally {
    if (old) globalThis.__game=old;
    else delete globalThis.__game;
    await Promise.all([roster.close(),scenes?.close()]);
    await browser?.close();
    await server.close();
  }
}
