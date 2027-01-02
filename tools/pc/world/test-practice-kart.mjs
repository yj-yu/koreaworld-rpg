// Read the actual Onsong lesson in the same closed document as the
// district painter. Compare its live buffers with the native ACT1 draw.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { installActivities } from './activity-source.mjs';
import { activityFiles } from './activities.mjs';
import { practiceLayout } from './practice-kart.mjs';

async function drive({row,tile,enabled}) {
  const {createScenery}=await import(new URL(row.module,document.baseURI).href);
  const g=globalThis.__game,T=g.THREE,scene=g.scene,site=row.site;
  const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  const terrain=async()=>({heights:new Float32Array(bytes(tile.heights).buffer),cover:bytes(tile.cover)});
  const extra=new Set(),collider={addExtra:b=>extra.add(b),removeExtra:b=>extra.delete(b)};
  const view=createScenery({T,scene,sites:[site],terrain,collider});
  const [mx,mz]=row.placement,ox=mx*1000,oz=mz*1000;
  const read=()=>globalThis.__koopActivities(site.x,site.y,site.z,ox,oz);
  const frames=[];
  try {
    await view.ready;
    const kart=scene.getObjectByName('KP practice kart');
    const {position,normal,color}=kart.geometry.attributes;
    let now=0;
    function step(hour=12,weather='clear',pos=site) {
      g.weather={mode:weather};
      view.frame(now+=125,pos,hour);
      position.clearUpdateRanges();
    }
    const moving=()=>step(12,'clear',{x:kart.position.x+6,z:kart.position.z});
    const verify=value=>{if (!value) throw Error('Practice state diverged at '+now);};
    step(7);
    verify(!kart.visible && !read());
    step();
    verify(kart.visible);
    if (!enabled) { verify(!read());return; }
    const save=()=>{
      const revision=position.version;
      kart.updateWorldMatrix(true,false);
      const packet=read(),m=kart.matrixWorld;
      verify(packet?.poses && revision===position.version && !position.updateRanges.length);
      const a=new T.Vector3(),b=new T.Vector3();
      const output=new Float64Array(9*position.count);
      for (let i=0;i<position.count;i++) {
        a.fromBufferAttribute(position,i).applyMatrix4(m);
        b.fromBufferAttribute(normal,i).transformDirection(m);
        output.set([-100*(a.z-oz),100*(a.x-ox),100*a.y,-b.z,b.x,b.y,
          color.getX(i),color.getY(i),color.getZ(i)],9*i);
      }
      const raw=new Uint8Array(output.buffer);
      let packed='';
      for (let i=0;i<raw.length;i+=16384) packed+=String.fromCharCode(...raw.subarray(i,i+16384));
      frames.push({packet,points:btoa(packed)});
    };
    // Enter mid-lap, drive round the bend, stop for a pedestrian
    // and restart. Compare all vertices, including both stationary poses.
    for (let n=0;n<116;n++) {
      moving();
      if ([13,18,52,86,115].includes(n)) save();
    }
    const before=extra.size;
    step(12,'clear',kart.position.clone());save();
    step(12,'clear',kart.position.clone());save();
    verify(extra.size===before+1);
    moving();save();
    verify(extra.size===before);
    for (const w of ['rain','snow','storm']) { step(12,w);verify(!kart.visible && !read()); }
    step(18);verify(!kart.visible && !read());
    step(12,'clear',{x:site.x+160,z:site.z});verify(!kart.visible && !read());
    step();verify(kart.visible && read()?.models.length===1);
    scene.visible=false;verify(!read());scene.visible=true;
    const ground=scene.getObjectByName('KP practice streets');
    ground.visible=false;verify(!read());ground.visible=true;
    globalThis.__koopActivities.clear();
    verify(read()?.models.length===1);
  } finally {
    view.dispose();delete g.weather;
    if (extra.size || read() || scene.children.length) throw Error('Practice driver retained');
  }
  return frames;
}

export async function visitLesson(page,row,tile,folder) {
  assert.ok(await page.evaluate(installActivities,'full'));
  await page.evaluate(drive,{row,tile,enabled:false});
  const practice=practiceLayout();
  assert.ok(await page.evaluate(installActivities,{level:'ultra',practice}));
  const frames=await page.evaluate(drive,{row,tile,enabled:true});
  const encode=activityFiles(folder),parts=[];
  assert.equal(frames.length,8);
  for (const {packet,points} of frames) {
    const block=encode(packet),expected=Buffer.from(points,'base64');
    assert.equal(packet.models.length,parts.length?0:1);
    assert.equal(block.length,84);
    assert.equal(expected.length,9*8*practice.points);
    parts.push(block,expected);
  }
  assert.deepEqual(parts[10],parts[12]);
  assert.notDeepEqual(parts[12],parts[14]);
  assert.equal(new Set(parts.filter((_,i)=>i%2===0).map(p=>p.subarray(76).toString('hex'))).size,6);
  writeFileSync(join(folder,'practice.bin'),Buffer.concat(parts));
  execFileSync(join(folder,process.platform==='win32'?'season.exe':'season'),['practice'],{cwd:folder,stdio:'inherit'});
}
