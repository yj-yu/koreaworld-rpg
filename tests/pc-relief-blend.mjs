// Offline only. Build one fixture at a time, then use the same C++
// packet readers as local play. --motion adds four original input runs.
// --country adds all 17 inspection centres. No editor or save required.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync,rmSync,writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { aim,distances,landscapePlan } from '../tools/pc/world/scenery.mjs';
import { validTile } from '../tools/pc/world/terrain.mjs';

const args=process.argv.slice(2);
const self=fileURLToPath(import.meta.url);
const cpp=fileURLToPath(new URL('./pc-relief-blend.cpp',import.meta.url));

// A road in Busan and a flight approaching Hallasan. Each crosses a
// kilometre boundary that first brings the target into District range.
async function crossing(mode,halla) {
  const {openPhysics}=await import('../tools/pc/world/physics.mjs');
  const x=halla?-42000:181000,z=halla?466550:267724.4863245075;
  const slope=halla?0:-.22091261155076614,back=mode==='fly'?100:9;
  const play=await openPhysics({x:x-back,z:z-slope*back,utcMs:Date.parse('2026-12-15T03:30:00Z'),
    weather:'clear',quality:'ultra'});
  try {
    const {st,keys,ground}=play;
    play.look((st.camYaw-Math.atan2(-1,-slope))/.004,0);
    if (mode==='drive') play.drive('sedan_c');
    if (mode==='fly') {
      play.suit();
      keys.add('Space');keys.add('ShiftLeft');
      await play.step(70);
    }
    keys.add('KeyW');
    const tx=x/1000+2,tz=Math.floor(z/1000);
    const rank=view=>landscapePlan(aim(view),distances({level:1}),validTile)
      .filter(t=>t.level===2).findIndex(t=>t.x===tx&&t.z===tz);
    let frame=play.frame();
    for (let i=0;i<500;i++) {
      const before=frame,p=st.pos.clone();
      frame=await play.step(1);
      if (frame.tile[0]===before.tile[0]) continue;
      assert.equal(st.mode,mode);
      assert.equal(rank(before),-1);
      const order=rank(frame);
      assert.ok(order>=0);
      const {x:e,y,z:s}=st.pos;
      const height=ground.surfaceAt(e,s,y);
      assert.ok(Number.isFinite(height));
      if (mode!=='fly') {
        assert.ok(Math.abs(y-height)<.2);
        assert.ok(Math.abs(p.y-y)<.1);
      }
      const speed=60*Math.hypot(e-p.x,s-p.z);
      assert.ok(speed>0);
      return {mode,tx,tz,east:e-1000*tx,south:s-1000*tz,speed,order,verticalStep:y-p.y};
    }
    assert.fail(mode+' failed to cross the tile boundary');
  } finally {play.close();}
}

async function fixtures(folder) {
  const binary=join(folder,'relief'+(process.platform==='win32'?'.exe':''));
  const flags=args.includes('--sanitize')?['-fsanitize=address,undefined','-fno-omit-frame-pointer']:[];
  execFileSync(process.env.CXX||'c++',['-std=c++17','-Wall','-Wextra','-Werror','-O2',...flags,cpp,
    '-o',binary],{stdio:'inherit'});
  if (args.includes('--motion')) {
    for (const mode of ['walk','drive','fly','halla']) {
      const row=JSON.parse(execFileSync(process.execPath,[self,'--cross',mode],{encoding:'utf8'}));
      execFileSync(binary,['--motion',String(row.east),String(row.south),String(row.speed)]);
      console.log('Original movement',row);
    }
  }
  const {openLandscape}=await import('../tools/pc/world/landscape.mjs');
  const {places}=await import('../tools/pc/world/visits.mjs');
  const tiles=[[-40,466],[183,267],[346,9],[5,-8]];
  if (args.includes('--country')) {
    for (const {site:{tile}} of places)
      if (!tiles.some(([x,z])=>x===tile[0] && z===tile[1])) tiles.push(tile);
  }
  const source=await openLandscape();
  try {
    for (const [x,z] of tiles) {
      let occupied=0;
      for (let i=0;i<10;i++) {
        const dx=i===9?0:i%3-1,dz=i===9?0:Math.floor(i/3)-1;
        const tile=await source.render(x+dx,z+dz,i===9?2:1);
        assert.ok(tile?.bytes);
        if (i!==9 && (tile.instances.length || tile.buildings)) occupied|=1<<i;
        writeFileSync(join(folder,i+'.kwr'),tile.bytes);
      }
      execFileSync(binary,[folder,String(x),String(z),String(occupied),x===-40?'1':'0'],{stdio:'inherit'});
    }
  } finally {source.close();}
}

if (args[0]==='--cross') {
  const halla=args[1]==='halla';
  process.stdout.write(JSON.stringify(await crossing(halla?'fly':args[1],halla)));
} else {
  const folder=mkdtempSync(join(tmpdir(),'koop-transition-'));
  try {await fixtures(folder);} finally {rmSync(folder,{recursive:true,force:true});}
}
