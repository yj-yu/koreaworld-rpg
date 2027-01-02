// Opt-in live geometry test. Exercise the original sports, not a second
// implementation of the matches. Compare every rest vertex after skinning.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync,writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compile } from '../../../scripts/lib/cxx.mjs';
import { installScenes } from './scene-source.mjs';
import { installMatch,matchBlock } from './match-source.mjs';
import { sceneFiles } from './scenes.mjs';
import { worldFrame } from './frame.mjs';
import { capabilities,crowdTables,frameWriter } from './layers.mjs';
import * as T from 'three';
import { pitch } from '../../../public/sites/jamsil-football/pitch.js';
import { Session } from '../../../public/sites/jamsil-football/session.js';
import { stadiumSeats } from '../../../src/landmarks/jamsil-seats.js';
import { createHash } from 'node:crypto';
import { standFans, bindSeatedFans, casts } from './stand-fans.mjs';
import { troupe, picture } from '../../../public/grounds/kbo/scene.js';
import { Match } from '../../../public/grounds/kbo/session.js';
import { planPark, matchLayout } from '../../../src/landmarks/ballpark-plan.js';
import site from '../../../src/landmarks/parks/jamsil.js';
import { teams } from '../../../public/grounds/kbo/teams.js';
import { buildDome } from '../../../public/places/gocheok-hall.js';

function full(job) {
  let result;
  do result=job.next(); while (!result.done);
  return result.value;
}

function positions(mesh,ox,oz) {
  // visit/rig writes the GPU buffer directly. Feed those exact matrices
  // to Three's CPU skinning reference without running a skeleton update.
  const {skeleton,geometry}=mesh;
  skeleton.bones.forEach((b,i)=>b.matrixWorld.fromArray(skeleton.boneMatrices,16*i));
  const a=geometry.attributes.position,v=new T.Vector3();
  const ref=Buffer.alloc(12*a.count);
  for (let i=0;i<a.count;i++) {
    mesh.applyBoneTransform(i,v.fromBufferAttribute(a,i)).applyMatrix4(mesh.matrixWorld);
    ref.writeFloatLE((oz-v.z)*100,i*12);
    ref.writeFloatLE((v.x-ox)*100,i*12+4);
    ref.writeFloatLE(v.y*100,i*12+8);
  }
  return ref;
}

export async function checkMatches(root,flags) {
  const scene=new T.Scene();
  const st={mode:'walk',pos:new T.Vector3(1523.33,18.3,1752.3),yaw:.9};
  const game=globalThis.__game={THREE:T,worldFrames:4,st,scene,camera:new T.PerspectiveCamera(),
    manifest:{origin:{lat:37,lon:127,kx:88000,kz:111000}},keys:new Set(),env:{sun:{h:12,alt:47,az:123}},clockH:()=>12};
  const files=sceneFiles(root,{evaluate:async(fn,x)=>fn(x)}),names=[];
  const exe=join(root,'match'+(process.platform==='win32'?'.exe':''));
  const cpp=fileURLToPath(new URL('../../../apps/unreal/BuildTools/matches.cpp',import.meta.url));
  compile(['-std=c++17','-Wall','-Wextra','-Werror',...flags,cpp,'-o',exe],{stdio:'inherit'});
  const id=213,shared=await crowdTables(id);
  async function negotiate(tag,extension,options=1) {
    const writer=frameWriter(root,id);
    await writer.prepare(shared);
    const ack=Buffer.alloc(12);
    ack.write('KXA1');ack.writeUInt32LE(id,4);
    ack.writeUInt32LE(capabilities.scene|capabilities.hall|capabilities.viewer,8);
    writeFileSync(join(root,'Features.kxl'),ack);
    if (tag) {
      ack.write(tag);ack.writeUInt32LE(extension,4);ack.writeUInt32LE(options,8);
      writeFileSync(join(root,'Features2.kxl'),ack);
    }
    writer.write(worldFrame(),1);
    return writer;
  }
  const beforeImage=Object.getOwnPropertyDescriptor(globalThis,'Image');
  globalThis.Image=class { set src(value){this.url=value;this.onload?.();} removeAttribute(){} };
  try {
    assert.ok(installScenes(true) && installMatch({supporters:true,badges:true}));
    const old=await negotiate();
    assert.ok(old.scene && !old.match);
    assert.equal((await negotiate('KXB1',210)).match,false);
    assert.equal((await negotiate('KXA1',212)).match,false);
    const actorsOnly=await negotiate('KXB1',213);
    assert.ok(actorsOnly.match && !actorsOnly.supporters && !actorsOnly.badges);
    assert.ok(!(await negotiate('KXB1',213,32)).badges);
    const writer=await negotiate('KXB1',213,35);
    assert.ok(writer.match && writer.supporters && writer.badges);
    async function record(name,mesh,first) {
      game.camera.position.copy(st.pos);
      const sample=()=>{
        const frame=worldFrame();
        if (frame.secondary?.hall) frame.hall=frame.secondary.hall;
        files.frame(null,frame.match);
        return frame;
      };
      const before=files.transfer.received;
      let value=sample();
      if (first) {
        assert.ok(value.match?.pending && !value.match.resident);
        assert.ok(!writer.write(value,1).includes('MCH1'));
        await files.pending;
        value=sample();
      } else {
        assert.ok(!value.match?.pending);
        assert.equal(files.transfer.received,before);
      }
      assert.ok(value.match.resident);
      assert.equal(matchBlock(value.match).length,32+mesh.skeleton.bones.length*48);
      if (first) {
        const {palette}=value.match;
        const skew=Buffer.from(palette,'base64');
        skew.writeFloatLE(3.1234,4);
        for (const bad of [palette.slice(0,-1),'*'.repeat(64),skew.toString('base64')]) {
          const match={...value.match,palette:bad};
          const wire=writer.write({...value,match},1);
          assert.ok(!wire.includes('MCH1') && wire.includes('HLL1')===!!value.hall);
        }
      }
      assert.ok(!old.write(value,1).includes('MCH1'));
      const doc=writer.write(value,names.length+1);
      if (value.match.kind===1) {
        const group=scene.getObjectByName('Jamsil supporters');
        assert.equal(value.match.supporters[0],group.geometry.drawRange.count/6);
        assert.equal(doc.length,actorsOnly.write(value,names.length+1).length+16);
        const missing={...value.match,supporters:[16385,0,0,0]};
        assert.deepEqual(matchBlock(missing,true),matchBlock(value.match,false));
      } else {
        const {match}=value;
        assert.equal(match.supporters,undefined);
        assert.equal(match.panels.length,20);
        assert.ok(match.sheet && match.sheet!==match.resident);
        const kept=matchBlock(match,false,true),plain=matchBlock(match);
        assert.equal(kept.readUInt32LE(kept.length-4),match.sheet);
        assert.equal(doc.length,actorsOnly.write(value,names.length+1).length+4);
        assert.deepEqual(matchBlock({...match,sheet:0},false,true),plain);
        assert.deepEqual(matchBlock({...match,sheet:match.resident},false,true),plain);
        assert.equal(matchBlock({...match,panels:[-1]},false,true),undefined);
        for (const i of match.panels) assert.ok(plain.subarray(32+48*i,80+48*i).every(n=>!n));
        const raw=readFileSync(join(root,'Scene_'+match.resident+'.ksb'));
        const uv=mesh.geometry.attributes.uv;
        for (let i=0;i<uv.count;i++) {
          const offset=16+56*i+32;
          assert.equal(raw.readFloatLE(offset),uv.getX(i));
          assert.equal(raw.readFloatLE(offset+4),uv.getX(i)<0 ? -1 : 1-uv.getY(i));
        }
      }
      assert.ok(doc.includes('MCH1') && doc.includes('HLL1')===!!value.hall);
      const ox=Math.floor(st.pos.x/1000)*1000,oz=Math.floor(st.pos.z/1000)*1000;
      writeFileSync(join(root,name+'.kwf'),doc);
      writeFileSync(join(root,name+'.ref'),positions(mesh,ox,oz));
      names.push(name);
    }
    const seating=full(stadiumSeats());
    const football=pitch({THREE:T,scene,night:()=>.83,st,spill:()=>()=>{}},{...st.pos,seating});
    const session=new Session(42);
    session.start(); session.step(0);
    const players=scene.getObjectByName('Jamsil football');
    for (const [i,me] of [-1,0,9].entries()) {
      session.step(50*(1+i));
      football.draw(session,me,.05,68,session.s.players[me]);
      await record('pitch'+i,players,!i);
      assert.equal(players.skeleton.bones.length,4);
      assert.equal(players.skeleton.boneMatrices[15],1);
      assert.equal(players.skeleton.boneMatrices[31],1);
      st.pos.x=2001;
    }
    // The secondary scene sender retires unreferenced assets after
    // 120 frames. Reuse the same file on a short detour through a room.
    game.home={active:true};
    assert.equal(worldFrame().match,undefined);
    for (let i=0;i<155;i++) files.frame();
    delete game.home;
    const traffic=files.transfer;
    await record('return',players,true);
    assert.equal(files.transfer.received,traffic.received);
    assert.ok(files.transfer.reused>traffic.reused);
    players.visible=false;
    assert.equal(worldFrame().match,undefined);
    players.visible=true;
    for (let i=0;i<20;i++) football.draw(session,-1,.02,50,null);
    const group=scene.getObjectByName('Jamsil supporters');
    assert.ok(group.material.map.image.url.endsWith('supporters.webp'));
    const bars=standFans(seating,(part,image,cut)=>{
      assert.equal(part.geometry.attributes.position.count,4);
      assert.equal(image.toString('ascii',8,12),'WEBP');
      assert.equal(cut,group.material.alphaTest);
    });
    const staging={parts:[{sourceNode:'Jamsil supporters'},{},{}],supporters:bars};
    const models=[{id:'models/heroes/jamsil-stadium',variants:[staging]}];
    const stamp=value=>createHash('sha256').update(value).digest('hex');
    for (const citizen of ['senior-m','senior-f','office-m','office-f','worker',
      'youth-m','youth-f','child-boy','child-girl']) for (let pose=24;pose<=27;++pose) {
      const id='crowd/kr-'+citizen+'_'+pose;
      const part={sourceNode:id,name:'SM_1_prop_Both_'+stamp(id).slice(0,24)};
      models.push({id,variants:[{tier:'base',parts:[part]}]});
    }
    assert.equal(bindSeatedFans(models,stamp),casts-1);
    assert.equal(bindSeatedFans(models,stamp),0);
    const wardrobe=()=>staging.parts.slice(0,-2).map(v=>v.wardrobe);
    const known=wardrobe();
    assert.equal(new Set(known).size,casts);
    models.find(x=>x.id==='crowd/kr-senior-m_26').variants[0].parts[0].name='SM_1_prop_Both_'+stamp('change').slice(0,24);
    assert.equal(bindSeatedFans(models,stamp),0);
    assert.equal(known.filter((x,i)=>wardrobe()[i]!==x).length,1);
    assert.equal(bindSeatedFans(models.slice(0,1),stamp),-casts);
    assert.equal(staging.parts.length,2);
    assert.equal(staging.supporters,undefined);
    const rows=Buffer.from(bars,'base64');
    const count=group.geometry.drawRange.count/6;
    assert.equal(count,9500);
    assert.equal(rows.length,count*20);
    const {position,uv}=group.geometry.attributes;
    const seen=new Set();
    for (let i=0;i<count;i++) {
      const at=20*i,angle=-rows.readUInt16LE(at+12)*2*Math.PI/65536;
      const [z,x,y]=[-rows.readFloatLE(at)/100,rows.readFloatLE(at+4)/100,rows.readFloatLE(at+8)/100];
      const u=rows.readUInt16LE(at+14),v=rows.readUInt16LE(at+16),rise=rows.readUInt16LE(at+18);
      seen.add(u+512*v);
      for (let j=0;j<4;j++) {
        const k=i*4+j,right=j===1||j===2,w=right ? .54 : -.54;
        assert.ok(Math.abs(position.getX(k)*group.scale.x-(x+Math.cos(angle)*w+Math.sin(angle)*.08))<.0026);
        assert.ok(Math.abs(position.getZ(k)*group.scale.z-(z-Math.sin(angle)*w+Math.cos(angle)*.08))<.0026);
        assert.ok(Math.abs(position.getY(k)*group.scale.y-(y+.015+(j>=2?rise/1000:0)))<.0026);
        assert.ok(Math.abs(uv.getX(k)*512-u-(right?31:-31))<.005);
        assert.ok(Math.abs((1-uv.getY(k))*512-v-(j>=2?-63:63))<.005);
      }
    }
    assert.equal(seen.size,32);
    writeFileSync(join(root,'stand.bin'),rows);
    const early=group.position.y;
    for (let t=200;t<=800;t+=50) session.step(t);
    assert.ok(session.s.tick>=4);
    session.s.goalTick=session.s.tick-4;
    football.draw(session,-1,.05,48,null);
    assert.equal(group.position.y,early);
    assert.ok(Math.abs(group.material.color.r-(.96-.44*.83))<1e-6);
    const received=files.transfer.received;
    await record('cheer',players,true);
    assert.equal(files.transfer.received,received);
    football.draw(session,-1,.05,200,null);
    assert.equal(worldFrame().match.supporters,undefined);
    football.dispose();
    seating.dispose();
    const layout=matchLayout(site,planPark(site)),seats=[];
    // Transform rows from decimetres into the local frame of the game
    // as in public/grounds/kbo/visit.js::field. Seat heights are absolute.
    const turn=-site.bearing*Math.PI/180,c=Math.cos(turn),s=Math.sin(turn);
    for (let i=0;i<layout.seats.length;i+=3) {
      const x=layout.seats[i]/10-layout.at[0],z=layout.seats[i+2]/10-layout.at[2];
      seats.push([x*c-z*s,layout.seats[i+1]/10,x*s+z*c]);
    }
    const doc=globalThis.document;
    globalThis.document={createElement:()=>({getContext:()=>null})};
    let dome;
    try { dome=buildDome(T,{low:true},()=>null,{}); }
    finally { globalThis.document=doc; }
    const indoor=new T.Scene();
    indoor.add(dome.group,new T.HemisphereLight(0xffffff,0x666666,2.5));
    dome.group.position.copy(st.pos);
    for (const park of [{...layout,id:site.id,turn,seats},dome.diamond()]) {
      const home=teams.findIndex(t=>t.park===park.id),away=(home+1)%10;
      assert.ok(home>=0);
      // Run the actual kit painter. A pixel witness stands in for the
      // platform's font rasterizer in the portable packet test.
      let actors;
      const names=[];
      globalThis.document={createElement:()=>({
        isConnected:false,tagName:'CANVAS',getContext:()=>({
          fillText(text){names.push(text);},fillRect(){},
          getImageData(x,y,w,h){
            const data=new Uint8ClampedArray(w*h*4);
            data[3]=255;
            return {data};
          }
        })
      })};
      try { actors=full(troupe(T,[away,home],park,false)); }
      finally { globalThis.document=doc; }
      assert.deepEqual(names,[teams[away].code,teams[home].code].flatMap(code=>[code,code]));
      const state=new Match(park,0,33);
      assert.ok(state.start(away,home,0));
      if (park.dome) {
        st.home={active:true,K:{site:{id:'gocheok'}}};
        st.seat={indoor:()=>({kind:'hall',scene:indoor})};
        dome.group.add(actors.mesh);
        actors.mesh.position.set(park.x,park.y,park.z);
      } else {
        scene.add(actors.mesh);
        actors.mesh.position.set(1988,19,1805);
      }
      for (const [i,role] of [0,11,2,12].entries()) {
        state.choose(role);state.tick(1500+50*i);
        actors.draw(state,picture(state,role),.016,.82);
        // Visibility and placement still come from the game's skeleton.
        // Exercise both alpha cutouts with an identity in a chest slot
        // even when the headless fixture has nobody on the people stage.
        new T.Matrix4().makeTranslation(1,2,3).toArray(actors.mesh.skeleton.boneMatrices,12*16);
        await record((park.dome?'dome':'diamond')+i,actors.mesh,!i);
      }
      actors.dispose();
      assert.equal(worldFrame().match,undefined);
    }
    execFileSync(exe,[root,...names],{stdio:'inherit'});
  } finally {
    if (beforeImage) Object.defineProperty(globalThis,'Image',beforeImage);
    else delete globalThis.Image;
    await files.close();
    delete globalThis.__game;
    delete globalThis.__koopLocalActors;
  }
}
