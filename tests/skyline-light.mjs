import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import * as T from '../src/three-ns.js';
import { createCityLight } from '../public/app-ext/skyline-light.js';
import { facadeGrid } from '../src/facade-grid.js';
import sharp from 'sharp';

const texture = name => sharp(fileURLToPath(new URL('../public/textures/'+name+'.webp',import.meta.url)));
const {data,info} = await texture('urban_light').raw().toBuffer({resolveWithObject:true});
assert.deepEqual([info.width,info.height],[1024,512]);
const linear = x => (2**(10*x/255)-1)*.01;
const mean = bytes => bytes.reduce((s,x) => s+linear(x),0)/bytes.length;
assert.ok(mean(data.subarray(0,data.length/4))>1, 'retain HDR sky radiance');
assert.ok(mean(data.subarray(-data.length/4))<.3, 'dark pavement stays below the horizon');
for (const id of ['tint','relief']) {
  const {width,height}=await texture('cladding_'+id).metadata();
  assert.deepEqual([width,height],[3072,3072]);
}

const camera=new T.PerspectiveCamera(), scene=new T.Scene();
const label=new T.Sprite(), off=new T.Sprite(), sign=new T.Sprite();
label.name=off.name='place-label';
off.visible=false;
sign.name='shop-sign';
scene.add(label,off,sign);
const env={ tod:'noon', cutaway:false, setDaylight(d) { this.dome=d; } };
const u={ uBlock:{value:null}, uBlockMix:{value:0}, uBlockEye:{value:new T.Vector3()}, uCladding:{value:0}, uTwigCut:{value:0} };
const shadowMap={autoUpdate:true,needsUpdate:true};
const frames=[], centres=[], blends=[], textures=new Set(), targets=new Set();
let bound=null, shown=null;
const track=t=>{
  if(targets.has(t)) return;
  targets.add(t);
  t.addEventListener('dispose',()=>targets.delete(t));
};
let prewarms=0;
const renderer={
  compile(s,view) {
    assert.ok(bound && view.isOrthographicCamera && s.material.uniforms.strip);
    prewarms++;
  },
  shadowMap, autoClear:true, getRenderTarget:()=>bound, setRenderTarget:t=>{bound=t;},
  render(s,view) {
    track(bound);
    if(s!==scene) {
      // A finished strip is blended into the one the materials sample.
      const {strip,weight}=s.material.uniforms;
      assert.equal(renderer.autoClear,false,'keep the displayed strip while blending');
      assert.notEqual(strip.value,bound.texture,'no texture feedback');
      assert.ok(weight.value>0 && weight.value<=1);
      assert.ok(bound.viewport.z===bound.width && bound.scissor.equals(bound.viewport),'blend all four faces');
      shown ??= bound;
      assert.equal(bound,shown,'materials keep sampling one target');
      blends.push(weight.value);
      return;
    }
    assert.equal(label.visible,false,'floating place names stay out of the street reflection');
    assert.equal(sign.visible,true,'a shop sign remains in the reflection');
    assert.ok(u.uTwigCut.value>.4,'twigs are cut firmly while a face is drawn');
    assert.equal(shadowMap.autoUpdate,false);
    assert.equal(u.uBlockMix.value,0);
    assert.notEqual(bound.texture,u.uBlock.value,'no texture feedback');
    assert.notEqual(bound,shown,'never capture into the displayed strip');
    assert.ok(bound.scissorTest && bound.scissor.equals(bound.viewport));
    frames.push([bound.viewport.x,view.getWorldDirection(new T.Vector3()).toArray().map(x=>Math.round(x)||0)]);
    centres.push(view.position.clone());
  },
};
function loadPbr() {
  const map=new T.Texture();
  textures.add(map);
  map.addEventListener('dispose',()=>textures.delete(map));
  return Promise.resolve(map);
}
const start=()=>{ shown=null; return createCityLight(T,renderer,camera,{scene,env,cityLight:u,loadPbr,ticks:[24,32,49],stepM:0,restMs:0}); };
const effect=start();
await new Promise(setImmediate);
assert.equal(u.uCladding.value,1);
env.dome.update('night',0,0);
assert.equal(env.dome.mesh.visible,false);
env.dome.update('noon',.5,.1);
assert.equal(env.dome.mesh.visible,true);
for(const t of [0,10,50,100])effect.update(t);
assert.equal(u.uBlock.value,null);
assert.deepEqual(blends,[]);
assert.equal(prewarms,1);
assert.equal(label.visible,true,'the main view keeps its place names');
assert.equal(off.visible,false,'unused labels stay hidden');
effect.update(150);
assert.deepEqual(frames,[[0,[1,0,0]],[256,[-1,0,0]],[512,[0,0,1]],[768,[0,0,-1]]]);
assert.deepEqual(blends,[1],'the first complete strip appears whole');
const first=u.uBlock.value;
assert.equal(first,shown.texture);
effect.update(200);
assert.equal(u.uBlock.value,first);
assert.equal(u.uTwigCut.value,0,'and stay soft on screen');
assert.equal(u.uBlockMix.value,1);
camera.position.set(90,10,90);
effect.update(201);
assert.equal(u.uBlockMix.value,0);
for(const t of [251,301,351])effect.update(t);
assert.equal(u.uBlockMix.value,1);
assert.deepEqual(blends,[1,1],'a cut never blends with the old place');
assert.ok(u.uBlockEye.value.equals(camera.position));
// Never mix old and new faces when the projection resolution changes.
env.quality='cinematic';
for(const time of [352,380,408]) effect.update(time);
assert.equal(u.uBlock.value,null);
effect.update(436);
assert.equal(u.uBlock.value.image.width,2048);
assert.equal(u.uBlock.value.image.height,512);
env.quality='high';
for(const time of [440,490,540,590]) effect.update(time);
assert.equal(u.uBlock.value.image.width,1024);
// A shader missing from an updated face must not leave a hole in the next strip.
globalThis.__game={zeroHitch:{partial(draw){ draw(); return 1; }}};
effect.update(640);
delete globalThis.__game;
effect.update(690);
assert.equal(frames.at(-1)[0],frames.at(-2)[0],'retry the same face while a complete strip is displayed');
assert.equal(prewarms,1);
env.tod='night';
effect.update(700);
assert.equal(u.uBlockMix.value,0);
env.cutaway=true;
const n=frames.length;
effect.update(790);
assert.equal(frames.length,n);
assert.deepEqual(shadowMap,{autoUpdate:true,needsUpdate:true});
assert.equal(renderer.autoClear,true);
assert.equal(bound,null);
effect.dispose();
assert.equal(targets.size,0);
assert.equal(env.dome,null);
assert.equal(textures.size,0);
assert.equal(u.uCladding.value,0);
start().dispose();
await new Promise(setImmediate);
assert.equal(textures.size,0,'late image loads are released');
console.log('[PASS] Linear HDR, atlas dimensions, view axes, atomic panorama, camera cuts, cutaway and disposal');

// Turning the orbit camera must not move the centre, and a strip from a
// new centre is blended in over the following cycle instead of popping.
{
  env.cutaway=false; env.tod='noon'; env.quality='high';
  camera.position.set(0,3,0);
  const body=new T.Vector3(4,1.6,-2), from=body.clone();
  let onFoot=true;
  shown=null; centres.length=blends.length=0;
  const effect=createCityLight(T,renderer,camera,{scene,env,cityLight:u,loadPbr,ticks:[24,32,49],stepM:0,restMs:0,anchor:v=>onFoot && !!v.copy(body)});
  for(const t of [0,50,100,150]) effect.update(t);
  assert.deepEqual(blends,[1]);
  assert.ok(u.uBlockEye.value.equals(from));
  const strip=u.uBlock.value;
  camera.position.set(14,3,0);
  for(const t of [200,250,300,350]) effect.update(t);
  assert.equal(u.uBlockMix.value,1,'a 14 m orbit is not a cut');
  assert.equal(centres.length,8);
  assert.ok(centres.every(c=>c.equals(from)),'capture around the character');
  assert.deepEqual(blends,[1],'a finished strip waits for the next update');
  body.x+=2;
  for(const t of [400,450,500,550]) effect.update(t);
  assert.ok(centres.slice(8).every(c=>c.equals(body)));
  assert.ok(u.uBlockEye.value.equals(from),'no jump when a strip from a new centre completes');
  assert.equal(blends.length,5);
  assert.ok(blends[1]<blends[2] && blends[2]<blends[3] && blends[3]<1 && blends[4]===1);
  effect.update(600);
  const part=u.uBlockEye.value.x;
  assert.ok(Math.abs(part-(from.x+2*50/196))<1e-9,'the centre moves with the blend');
  for(const t of [650,700,750]) effect.update(t);
  assert.ok(u.uBlockEye.value.equals(body));
  assert.equal(blends.at(-1),1);
  assert.equal(u.uBlock.value,strip,'materials keep one texture');
  onFoot=false;
  effect.update(800);
  assert.ok(centres.at(-1).equals(camera.position),'vehicles and photo views keep the camera');
  effect.dispose();
  await new Promise(setImmediate);
  assert.equal(targets.size,0);
  assert.equal(textures.size,0);
  console.log('[PASS] Reflection centre follows the character and new strips blend in');
}

// Walking takes a face every 250 ms, driving every tick: a strip (four faces from one centre) lags at most about 6 m either way.
{
  env.cutaway=false; env.tod='noon'; env.quality='high';
  const body=new T.Vector3(0,1.6,0);
  const faces=(v)=>{
    centres.length=0; shown=null; body.set(0,1.6,0);
    const effect=createCityLight(T,renderer,camera,{scene,env,cityLight:u,loadPbr,ticks:[24,32,100],restMs:0,anchor:w=>!!w.copy(body)});
    for(let t=0;t<=4000;t+=16){ body.x=v*t/1e3; effect.update(t); }
    const n=centres.length, lag=Math.max(...centres.map((c,i)=>i ? c.distanceTo(centres[i-1]) : 0));
    effect.dispose(); return [n,lag];
  };
  const [walk,walkGap]=faces(1.4), [run,runGap]=faces(6), [drive,driveGap]=faces(14);
  assert.ok(walk<=20 && walk>=14,`walking: about one face per 250 ms (${walk})`);
  assert.ok(run<=20,`running: about one face per 250 ms (${run})`);
  assert.ok(drive>=34,`driving: a face every 100 ms or so (${drive})`);
  for(const g of [walkGap,runGap,driveGap]) assert.ok(g<=6.5,`a strip (four faces) at most 6.5 m behind the next (${g.toFixed(2)})`);
  console.log(`[PASS] Faces follow speed: ${walk} walking, ${run} running, ${drive} driving in 4 s`);
}

// A car or the sky suit leaves the centre of a strip behind before the strip is whole (four faces: 0.4 s on High). That is no cut: the
// strip stays on show and the next one blends in. Until 2026-12-28 a strip more than 20 m from the eye was thrown away as a cut, so
// from about 108 km/h the mirror of the street went out and came back (in the game: out for 7 % of the frames at 30 m/s, 17 % at 40).
{
  env.cutaway=false; env.tod='noon'; env.quality='high';
  const body=new T.Vector3(0,1.6,0);
  const ride=(v,slow=0,jumpAt=-1)=>{
    shown=null; body.set(0,1.6,0); u.uBlockMix.value=0;
    if (slow) globalThis.__koopReflectSlow=slow;
    const effect=createCityLight(T,renderer,camera,{scene,env,cityLight:u,loadPbr,ticks:[24,32,100],restMs:0,anchor:w=>!!w.copy(body)});
    let first=-1, out=0, lag=0;
    for(let t=0;t<=6000;t+=16){
      body.x=v*t/1e3+(jumpAt>=0 && t>=jumpAt ? 40 : 0); effect.update(t);
      if (u.uBlockMix.value>=1) { if (first<0) first=t; lag=Math.max(lag,body.x-u.uBlockEye.value.x); }
      else if (first>=0) out++;
    }
    effect.dispose(); delete globalThis.__koopReflectSlow; return [first,out,lag];
  };
  for(const v of [14,30,52,100]) {
    const [first,out,lag]=ride(v);
    assert.ok(first>=0 && first<=700,`${v} m/s: the first strip is on show within 0.7 s (${first})`);
    assert.equal(out,0,`${v} m/s: the strip never goes out again (${out} updates without it)`);
    assert.ok(lag<v*1.3+1,`${v} m/s: the strip on show is at most 1.3 s of travel behind (${lag.toFixed(1)} m)`);
  }
  // a jump of 40 m between two frames is still a cut, at any speed, and the new place is on show 0.4 s later
  { const [first,out]=ride(30,0,3008); assert.ok(first>=0 && out>0 && out<=30,`a jump goes out and comes back (${out} updates)`); }
  // a strip that is more than 150 m behind shows on no pane (px.0.1.glsl fades it out between 60 and 150 m): thrown away, as before
  { const [first,out]=ride(60,8); assert.ok(first<0 || out>0,'captures eight times slower at 60 m/s never catch up'); }
  console.log('[PASS] A strip left behind at speed stays on show; a jump between two frames is a cut');
}

// Empty water, a pending tile's old facade, and a newly visible shop.
{
  env.cutaway=false;
  camera.position.set(0,0,0);
  const tile={facades:[[100,0,100,120,12,115]]};
  shown=null;
  const effect=createCityLight(T,renderer,camera,{scene,env,cityLight:u,loadPbr,ticks:[24,32,49],stepM:0,restMs:0,facadeTiles:new Map([[1,tile]])});
  const before=frames.length;
  assert.equal(effect.update(0),true);
  assert.equal(frames.length,before);
  tile.back={facades:[[-2,0,1,3,4,6]]};
  assert.ok(!effect.update(50));
  assert.equal(frames.length,before+1);
  tile.back=null;
  effect.update(100);
  assert.equal(frames.length,before+1);
  camera.position.set(50,0,50);
  for(const t of [150,200,250]) effect.update(t);
  assert.equal(u.uBlockMix.value,0);
  effect.update(300);
  assert.equal(u.uBlockMix.value,1);
  camera.position.y=150;
  effect.update(350);
  assert.equal(u.uBlockMix.value,0);
  assert.equal(frames.length,before+5);
  effect.dispose();
  await new Promise(setImmediate);
  assert.equal(textures.size,0);
}

// A single tile can cover an open intersection and two separated blocks.
// Preserve a long face across the camera even when all its vertices lie
// outside the 42 m near radius. Check negative world cells as well.
{
  const box=[-96,0,-200,96,10,200];
  const gap={pos:[-96,0,-200,96,0,-200,96,10,-200,-96,0,200,96,0,200,96,10,200],idx:[0,1,2,3,4,5],box};
  const pane={pos:[-96,0,-35,96,0,-35,96,10,-35],idx:[0,1,2],box};
  const build=(pack,sliced=false)=>{
    const it=facadeGrid([null,pack],sliced);
    let step;
    do step=it.next(); while(!step.done);
    return step.value;
  };
  assert.equal(build({box}),undefined,'unknown geometry uses broad bounds');
  assert.equal(build({...gap,box:[-5000,0,-5000,5000,0,5000]}),undefined,'bound memory on large spans');
  const long={...pane,idx:Array(4100).fill(pane.idx).flat()};
  assert.deepEqual(build(long,true), build(pane));
  // A second curtain wall can sit wholly inside the previous rectangle.
  // Its neighbour exactly on the high edge belongs to a new cell.
  const cells=build({
    box:[-16,0,-8,0,3,0],
    pos:[-16,0,-8, -1,1,-8, -1,0,-1, -8,0,-3, -2,1,-3, -1,3,-1, 0,0,-1, -8,0,0],
    idx:[0,1,2, 3,4,5, 3,4,6, 3,4,7]
  });
  assert.deepEqual([...cells.cells], [1,1,1, 0,1,0], 'subsets and exact cell edges');
  const pack={...pane,idx:Array(300).fill(pane.idx).flat()};
  const batches=facadeGrid([pack,null,pack,pack,pack],true);
  assert.equal(batches.next().done,false,'small packs share a slice budget');
  assert.equal(batches.next().done,false,'the second slice also spans packs');
  assert.deepEqual(batches.next(),{done:true,value:build(pane)});
  const tile={facades:[box],facadeGrid:build(gap)};
  shown=null;
  const effect=createCityLight(T,renderer,camera,{scene,env,cityLight:u,loadPbr,ticks:[24,32,49],stepM:0,restMs:0,facadeTiles:new Map([[1,tile]])});
  const count=frames.length;
  camera.position.set(-7,2,0);
  assert.equal(effect.update(0),false,'a dense junction keeps the normal lighting filter');
  assert.equal(frames.length,count,'no panorama in the gap');
  tile.back={facades:[box],facadeGrid:build(pane)};
  effect.update(50);
  assert.equal(frames.length,count+1,'pending pane spans the gap');
  tile.back=null;
  // The pane shader reaches 150 m. Nothing is captured for a block beyond it.
  camera.position.z=40;
  camera.rotation.y=Math.PI;
  effect.update(100);
  assert.equal(frames.length,count+1,'a block 160 m ahead is out of reach');
  // Within reach but beyond 42 m: one face on every second tick.
  camera.position.z=50;
  const distant=[];
  for(const now of [150,200,250,300,350,400]){
    assert.equal(effect.update(now),false);
    distant.push(frames.length-count-1);
  }
  assert.deepEqual(distant,[1,1,2,2,3,3],'distant panes refresh at half the rate');
  assert.equal(u.uBlockMix.value,0);
  effect.update(450);
  assert.equal(frames.length,count+5);
  assert.equal(u.uBlockMix.value,1,'a distant block still gets a complete panorama');
  camera.rotation.y=0;
  effect.update(500);
  assert.equal(frames.length,count+5,'skip a block entirely behind the camera');
  assert.equal(u.uBlockMix.value,0);
  // A pane within 42 m takes a face on every tick again.
  camera.position.z=160;
  camera.rotation.y=Math.PI;
  for(const now of [550,600,650,700])effect.update(now);
  assert.equal(frames.length,count+9,'approaching a block restores the full rate');
  assert.equal(u.uBlockMix.value,1,'show a complete panorama when turning back');
  // Distant panes seen from open ground leave the lighting filter sparse.
  tile.back={facades:[box],facadeGrid:build(pane)};
  camera.position.set(-300,2,0);
  camera.rotation.y=-Math.PI/2;
  assert.equal(effect.update(750),true,'out of reach on open ground');
  assert.equal(frames.length,count+9);
  camera.position.x=-200;
  assert.equal(effect.update(800),true,'open ground with a distant pane in view');
  assert.equal(frames.length,count+10);
  effect.dispose();
  await new Promise(setImmediate);
  assert.equal(textures.size,0);
}
