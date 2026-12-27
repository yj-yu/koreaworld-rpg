// Exercise the live wardrobe using two street profiles and three actual
// camera handoffs. No cooked region or game save is needed for this test.
import { strict as assert } from 'node:assert';
import { mkdtempSync,readFileSync,writeFileSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { lookFor } from '../../../public/npc/citizen-avatar.js';
import { enableCloseups,closeups } from './nearby.mjs';
import { worldFrame } from './frame.mjs';
import { encodeFrame } from './protocol.mjs';
import { capabilities,gaitBlock,withLayers,frameWriter,nearBlock } from './layers.mjs';
import { faceBlock } from './faces.mjs';
import { cues } from './conversations.mjs';
import { attachDetail,profile } from './detail.mjs';

const person=(arch,seed,x)=>({
  ...lookFor({sex:'남자',age:26},arch,seed,1.71),
  x,y:12,z:0,arch,npc:{uuid:'private-'+seed},carry:null,
  yaw:.58,hs:1,hdY:-.2,p:.225,gaitMode:1,fadeMode:0,fadePhase:.625,fadeWeight:.375
});
const first=person('kr-office-f',816,1),second=person('kr-worker',601,2);
Object.assign(second,{p:15.875/16,gaitMode:2,fadeWeight:0});
const game={
  manifest:{origin:{lat:37,lon:127,kx:88000,kz:111000}},worldFrames:53,keys:new Set(),
  st:{mode:'walk',pos:{x:1,y:12,z:2},yaw:1},
  camera:{position:{x:0,y:13.5,z:0},quaternion:{x:0,y:0,z:0,w:1},aspect:16/9,fov:61},
  npc:{active:[first,second],crowd:[first]},env:{sun:{h:10,alt:33,az:123}},residentBody:{}
};
const dir=mkdtempSync(join(tmpdir(),'koop-near-')),session=873;
const save=(name,bytes)=>writeFileSync(join(dir,name),bytes);
const channel=closeups(dir,session,'ultra',undefined,true);
try {
  assert.equal(closeups(dir,session,'shared'),undefined);
  assert.equal(closeups(dir,session,'mini'),undefined);
  assert.equal(worldFrame(game).candidates,undefined);
  globalThis.window={__game:game};
  globalThis.document={baseURI:new URL('../../../public/',import.meta.url).href};
  try { await enableCloseups(); } finally { delete globalThis.window;delete globalThis.document; }
  const read=token=>game.residentBody.street.read(token);
  const get=()=>worldFrame(game);
  const initial=get();
  assert.equal(initial.candidates.length,2);
  assert.ok(!JSON.stringify(initial).includes('private-'));
  assert.ok(!JSON.stringify(initial).includes(first.avatar.top));
  const avatarBefore=JSON.stringify(first.avatar);
  const token=initial.candidates[0][1];
  assert.deepEqual(read(token).base,first.avatar);
  first.avatar.colors.top='#4455aa';
  assert.equal(read(token),undefined);
  first.avatar=JSON.parse(avatarBefore);
  const pending=get().candidates[0][1];
  game.st.mode='fly';
  assert.equal(get().candidates,undefined);
  assert.equal(read(pending),undefined);
  game.st.mode='walk';
  game.home={active:true};
  assert.equal(get().candidates,undefined);
  game.home.active=false;
  const retry=closeups(dir,session,'full',()=>({follow(){},ready:6,async close(){}}));
  let calls=0;
  try {
    for (const t of [10,210,320,411]) {
      const frame=get();
      await retry.advance(frame,t,async k=>++calls===1?undefined:read(k));
      assert.equal(frame.near?.length,t===411?1:undefined);
    }
    assert.equal(calls,2);
  } finally { await retry.close(); }
  const testMode=(key,value)=>{
    const old=first[key];
    first[key]=value;
    assert.equal(get().candidates.length,1,key);
    first[key]=old;
  };
  for (const [k,v] of [['sit',true],['wv',1],['carry',{}],['gaitMode',-2],['fadeMode',-1],['kdT',2]]) testMode(k,v);
  game.npc.crowd=[first,{...first}];
  assert.equal(get().candidates.length,2);
  game.npc.crowd=[first];
  const link=frameWriter(dir,session,()=>Date.now(),true);
  await link.prepare();
  const ack=Buffer.alloc(12);
  ack.write('KXA1');ack.writeUInt32LE(session,4);ack.writeUInt32LE(25|capabilities.social,8);
  save('Features.kxl',ack);
  assert.equal(link.canFit,false);
  assert.ok(!link.write(get(),1).includes('NAR1'));
  assert.equal(link.canFit,true);
  const advance=async(now,allow=true)=>{
    const frame=get();
    await channel.advance(frame,now,read,allow);
    assert.equal(frame.candidates,undefined);
    return frame;
  };
  for (const t of [0,99,199,205]) assert.equal((await advance(t,t<200)).near,undefined);
  assert.equal((await advance(220)).near,undefined);
  await channel.idle();
  const one=await advance(260);
  assert.deepEqual(one.near,[[0,0,1,initial.actors[0][0]]]);
  await channel.idle();
  const both=await advance(305);
  assert.equal(both.near.length,2);
  assert.equal(JSON.stringify(first.avatar),avatarBefore);
  const base=encodeFrame(both,session,3);
  const GAI1=gaitBlock(both),FAC1=faceBlock(both),NAR1=nearBlock(both);
  const good=link.write(both,3);
  assert.deepEqual(good,withLayers(base,{GAI1,FAC1,NAR1}));
  assert.equal(NAR1.length,32);
  assert.ok(!good.includes('private-'));
  save('Near.kxl',good);
  assert.ok(link.social);
  const gestures=[[0,cues.talk_hand[0],1,.64,.91,.3,.22]];
  const social={...both,gestures};
  const acting=link.write(social,3,channel.motion);
  const offset=acting.indexOf('GST1');
  assert.ok(offset>0 && !acting.includes('private-') && !acting.includes('talk_hand'));
  const GST1=acting.subarray(offset+8);
  assert.equal(GST1.length,24+24*(8+46));
  assert.deepEqual(acting,withLayers(base,{GAI1,FAC1,NAR1,GST1}));
  const fallback=link.write(social,3);
  assert.equal(fallback.length,good.length+8+24+24*8,'render the crowd while fitting');
  assert.equal(channel.motion(0,0),undefined);
  assert.equal(channel.motion(1,3),undefined);
  save('Gestures.kxl',withLayers(base,{ODD1:Buffer.alloc(1),GST1,NAR1,FAC1,GAI1}));
  save('Crowd.kxl',fallback);
  // Starting another action must not accumulate elbow or finger rotation.
  for (const [code,seconds] of Object.values(cues)) for (const side of [-1,1]) {
    const f={...both,gestures:[[0,code,side,seconds*.48,.97,.18,.12]]};
    assert.equal(link.write(f,3,channel.motion).length,acting.length);
  }
  assert.deepEqual(link.write(social,3,channel.motion),acting);
  // Use different bodies and widths. Only one hand of each person is free.
  const pair=[first,second].map((a,i)=>({...a,arch:i?'kr-youth-m':'kr-office-f',
    wf:i?1.18:1.08,x:1+i*1.1,yaw:i?-Math.PI/2:Math.PI/2,gaitMode:0,fadeWeight:0}));
  const friends=worldFrame({...game,npc:{active:pair}});
  function greet(t,w) {
    const gestures=pair.map((_,i)=>[i,cues.high_five[0],i?1:-1,t,w,0,0,1-i]);
    return link.write({...friends,gestures},4);
  }
  save('Greeting.kxl',greet(.58,1));
  save('Return.kxl',greet(1.22,.15));
  save('Released.kxl',link.write(friends,5));
  console.log('[PASS] Gesture packet, both hands, garment revision and unchanged walking fallback');
  let n=0;
  const bad=blocks=>save('Bad'+(n++)+'.kxl',withLayers(base,blocks));
  for (const [at,v] of [[0,1],[4,4],[8,0],[12,52],[16,0],[20,0],[24,0],[28,9999]]) {
    const b=Buffer.from(NAR1);
    b.writeUInt32LE(v,at);
    bad({GAI1,FAC1,NAR1:b});
  }
  bad({NAR1,GAI1});bad({NAR1,FAC1});
  bad({GAI1,FAC1,NAR1:NAR1.subarray(1)});
  bad({GAI1,FAC1,NAR1:Buffer.alloc(80)});
  assert.equal(n,12);
  for (const [offset,v] of [[0,1],[4,0],[4,999],[8,7],[12,2],[16,0x7fc00000],[20,0x40000000],[24,0x7fff]]) {
    const b=Buffer.from(GST1);b.writeUInt32LE(v,offset);
    bad({GAI1,FAC1,NAR1,GST1:b});
  }
  bad({GAI1,FAC1,NAR1,GST1:GST1.subarray(0,-1)});
  bad({GAI1,FAC1,NAR1,GST1:Buffer.concat([GST1,GST1])});
  bad({GAI1,GST1});
  bad({GAI1,FAC1,GST1});
  assert.equal(n,24);
  assert.throws(()=>nearBlock({...both,near:[both.near[0],both.near[0]]}));
  assert.throws(()=>nearBlock({...both,near:[[0,0,1,99]]}));
  assert.throws(()=>nearBlock({...both,player:{...both.player,inside:true}}));
  const cpp=fileURLToPath(new URL('../../../apps/unreal/BuildTools/nearby.cpp',import.meta.url));
  const bin=join(dir,'closeup');
  const flags=process.argv.includes('--sanitize')
    ? ['-O1','-fsanitize=address,undefined','-fno-omit-frame-pointer','-fno-sanitize-recover=all']:['-O3'];
  execFileSync(process.env.CXX||'c++',['-std=c++17','-Wall','-Wextra','-Werror',...flags,cpp,'-o',bin],{stdio:'inherit'});
  execFileSync(bin,[dir],{stdio:'inherit'});
  // Slot keys follow temporary IDs, never the order of the active array.
  game.npc.active.reverse();
  const reordered=await advance(350);
  assert.deepEqual(reordered.near.map(row=>row.slice(0,2)),[[0,1],[1,0]]);
  second.x=15;
  assert.equal((await advance(400)).near.length,2);
  second.x=19;
  assert.equal((await advance(450)).near.length,1);
  second.x=15;
  assert.equal((await advance(500)).near.length,1);
  first.avatar.colors.top='#82a093';
  assert.equal((await advance(550)).near,undefined);
  const old=readFileSync(join(dir,'Close0','Outfit.kwo')).readUInt32LE(8);
  assert.equal((await advance(800)).near,undefined);
  first.x=31;
  assert.equal((await advance(805)).near,undefined);
  await channel.idle();
  assert.equal(readFileSync(join(dir,'Close0','Outfit.kwo')).readUInt32LE(8),old);
  game.npc.active=[first];game.npc.crowd=[];
  first.x=1;
  await advance(900);
  await advance(1150);
  await channel.idle();
  assert.ok((await advance(1400)).near[0][2]>old);
  game.home={active:true};
  assert.equal((await advance(1500)).near,undefined);
  console.log('[PASS] Kept slots through reordering, retired stale clothes, released on indoor transition');
} finally {
  await channel.close();
  rmSync(dir,{force:true,recursive:true});
}

// Capture from the original game. Only the inspection camera moves to a
// nearby walker. The walker, clothes, weather, and schedule are untouched.
async function gameVisit() {
  const [{chromium},{localOnly},{openSource},{connect}]=await Promise.all([
    import('playwright'),import('./session.mjs'),import('./source.mjs'),import('./link.mjs')
  ]);
  const {url,close}=await openSource();
  let browser,stream;
  const folder=mkdtempSync(join(tmpdir(),'koop-near-game-'));
  try {
    browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,
      args:['--use-gl=angle','--use-angle=swiftshader-webgl','--enable-unsafe-swiftshader']});
    const page=await browser.newPage({viewport:{width:960,height:600},locale:'ko-KR',
      timezoneId:'Asia/Seoul',reducedMotion:'reduce'});
    const outside=[],errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.setDefaultTimeout(120000);
    await localOnly(page,url,outside);
    await attachDetail(page,url,profile('full'));
    await page.addInitScript(()=>localStorage.setItem('seoulworld.ui.v1',JSON.stringify({guide:1})));
    await page.goto(url+'?lang=ko',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__game && document.querySelector('#start').style.display==='block');
    await page.evaluate(()=>{
      const g=window.__game;
      g.env.setQuality('low');
      g.renderer.setPixelRatio(.25);
    });
    await page.click('#start');
    await page.waitForFunction(()=>window.__game.worldFrames>1 && getComputedStyle(document.querySelector('#loading')).display==='none');
    if (await page.locator('#uc-skip').isVisible()) await page.click('#uc-skip');
    await page.evaluate(async()=>{
      window.__loopHook=()=>{};
      const npc=await window.__game.ensureNpc();
      await npc.readyPromise;
    });
    stream=connect(page,folder,{update(){}},profile('full'));
    await stream.layers.prepare();
    const ack=Buffer.alloc(12);
    ack.write('KXA1');ack.writeUInt32LE(stream.session,4);ack.writeUInt32LE(25|capabilities.social,8);
    writeFileSync(join(folder,'Features.kxl'),ack);
    await stream.tick(true);
    await stream.tick(true);
    assert.ok(stream.residents);
    let last=0,oldID;
    for (const [name,lat,lon] of [['Seoul',37.5665,126.978],['Busan',35.1578,129.0592]]) {
      await page.evaluate(async([name,lat,lon])=>{
        const g=window.__game,o=g.manifest.origin;
        await g.safeTeleport((lon-o.lon)*o.kx,(o.lat-lat)*o.kz,name,lat,lon);
        g.env.applyTod(0);
      },[name,lat,lon]);
      let id;
      for (let j=0;j<30 && !id;j++) {
        await page.evaluate(()=>window.__game.tick(10,1/60));
        await page.evaluate(worldFrame);
        id=await page.evaluate(()=>{
          const g=window.__game,n=g.npc;
          for (const a of [...n.active,...n.crowd]) {
            if (!n.visualPose(a)) continue;
            const eye={x:a.x,y:a.y+1.5,z:a.z};
            g.residentBody.street.begin();
            const choices=[];
            g.residentBody.street.consider(a,0,eye,choices);
            if (!choices.length) continue;
            g.camera.position.set(eye.x,eye.y,eye.z);
            return window.__koopLocalActors.ids.get(a);
          }
        });
        if (!id) await page.waitForTimeout(160);
      }
      assert.ok(id && id!==oldID,'Expected a new walker in '+name);
      const changed=await stream.tick(true);
      assert.ok(!changed.near);
      await stream.outfits.idle();
      await page.waitForTimeout(220);
      await stream.tick();
      await stream.residents.idle();
      const fitted=await stream.tick();
      assert.equal(fitted.near.length,1);
      const [index,slot,revision,actor]=fitted.near[0];
      assert.equal(slot,0);
      assert.equal(fitted.actors[index][0],id);
      assert.equal(actor,id);
      assert.ok(revision>last);
      last=revision;oldID=id;
      const view=readFileSync(join(folder,'Latest.kwf'));
      assert.ok(view.includes('NAR1') && view.includes('GAI1') && view.includes('FAC1'));
      for(const file of ['Outfit.kwo','Palette.kwp','Expression.kwe','Hands.kwh']) {
        const raw=readFileSync(join(folder,'Close0',file));
        assert.equal(raw.readUInt32LE(4),stream.session);
        assert.equal(raw.readUInt32LE(8),revision);
        if (file==='Outfit.kwo') console.log('[PASS] live',name,{walkers:fitted.faces.length,
          body:raw.readUInt32LE(12),head:raw.readUInt32LE(20),revision});
      }
    }
    assert.deepEqual(errors,[]);
    assert.deepEqual(outside,[]);
  } finally {
    await stream?.release();
    await browser?.close();
    await close();
    rmSync(folder,{recursive:true,force:true});
  }
}
if (process.argv.includes('--game')) await gameVisit();
