// Opt-in live geometry test. Exercise the original sports, not a second
// implementation of the matches. Compare every rest vertex after skinning.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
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
  async function negotiate(tag,extension) {
    const writer=frameWriter(root,id);
    await writer.prepare(shared);
    const ack=Buffer.alloc(12);
    ack.write('KXA1');ack.writeUInt32LE(id,4);
    ack.writeUInt32LE(capabilities.scene|capabilities.hall|capabilities.viewer,8);
    writeFileSync(join(root,'Features.kxl'),ack);
    if (tag) {
      ack.write(tag);ack.writeUInt32LE(extension,4);ack.writeUInt32LE(1,8);
      writeFileSync(join(root,'Features2.kxl'),ack);
    }
    writer.write(worldFrame(),1);
    return writer;
  }
  try {
    assert.ok(installScenes(true) && installMatch());
    const old=await negotiate();
    assert.ok(old.scene && !old.match);
    assert.equal((await negotiate('KXB1',210)).match,false);
    assert.equal((await negotiate('KXA1',212)).match,false);
    const writer=await negotiate('KXB1',213);
    assert.ok(writer.match);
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
      assert.ok(doc.includes('MCH1') && doc.includes('HLL1')===!!value.hall);
      const ox=Math.floor(st.pos.x/1000)*1000,oz=Math.floor(st.pos.z/1000)*1000;
      writeFileSync(join(root,name+'.kwf'),doc);
      writeFileSync(join(root,name+'.ref'),positions(mesh,ox,oz));
      names.push(name);
    }
    const football=pitch({THREE:T,scene,night:()=>.83,st,spill:()=>()=>{}},{...st.pos});
    const session=new Session(42);
    session.start(); session.step(0);
    const players=scene.getObjectByName('Jamsil football');
    for (const [i,me] of [-1,0,9].entries()) {
      session.step(50*(1+i));
      football.draw(session,me,.05,68,session.s.players[me]);
      await record('pitch'+i,players,!i);
      if (me>=0) {
        const transforms=players.skeleton.boneMatrices;
        assert.equal(transforms[16*me*5+15],0);
        assert.equal(transforms[16*(me*5+1)+15],1);
      }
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
    football.dispose();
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
      const actors=full(troupe(T,[away,home],park,false));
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
        await record((park.dome?'dome':'diamond')+i,actors.mesh,!i);
      }
      actors.dispose();
      assert.equal(worldFrame().match,undefined);
    }
    execFileSync(exe,[root,...names],{stdio:'inherit'});
  } finally {
    await files.close();
    delete globalThis.__game;
    delete globalThis.__koopLocalActors;
  }
}
