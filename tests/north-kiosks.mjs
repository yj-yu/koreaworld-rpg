// Check each booth, poster case, post box, map, crossing and bicycle lot in the packed world. Keep the nearest lane
// walkable and make sure moving away releases both render and contact data.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import * as T from '../src/three-ns.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { placeCivic } from '../src/civic-props.js';
import { streetSampler } from '../scripts/north/street-sampler.mjs';
import { createScenery as posters } from '../public/app-ext/north-posters.js';
import { createScenery as parking } from '../public/app-ext/north-cycle-parking.js';
import { createScenery as guide } from '../public/app-ext/north-koryo-map.js';
import { createScenery as mail } from '../public/app-ext/north-postboxes.js';
import { createScenery as furrows } from '../public/app-ext/north-furrows.js';
import { N, seaMap } from '../public/nature/sea.js';
import { createScenery as waterfront } from '../public/app-ext/north-chongjin-lake.js';
import { createScenery as beach } from '../public/app-ext/north-beach.js';
import { roadDepth } from '../src/surface-highlights.js';
import { createScenery as harvestTeam } from '../public/app-ext/north-migok-harvest.js';
import { plotHeight } from '../public/app-ext/north-display-kit.js';
import { createScenery as cutRows } from '../public/app-ext/north-migok-rows.js';
import { createScenery as rice, vegetableBed, farmShoulder } from '../public/app-ext/north-migok.js';
import { createScenery as apples } from '../public/app-ext/north-kosan.js';
import { createScenery as beds, plots } from '../public/app-ext/north-kitchen-gardens.js';
import { createScenery as yard } from '../public/app-ext/north-yard.js';
import { createScenery as hut } from '../public/app-ext/north-chimchon.js';
import { createCrossings } from '../public/props-ext/level-crossings.js';
import { createScenery as avenue } from '../public/app-ext/north-chongbong.js';
import { createScenery as gardenWalls, plots as gardens, lanes, rows } from '../public/app-ext/north-ryonpho-gardens.js';
import { createScenery as boatPier } from '../public/app-ext/north-bipa-pier.js';
import { createScenery as villageYards } from '../public/app-ext/north-rajin-yards.js';
import { createScenery as fishing } from '../public/app-ext/north-rajin-landing.js';
import { createScenery as haean } from '../public/app-ext/north-haean.js';
import { createScenery as villageFences } from '../public/app-ext/north-jeungak-yards.js';
import { createScenery as dippers } from '../public/app-ext/north-sariwon-drinks.js';
import { createScenery as folkTrees } from '../public/app-ext/north-sariwon-court.js';
import { createScenery as folkDress } from '../public/app-ext/north-sariwon-dress.js';
import { createScenery as janggi } from '../public/app-ext/north-janggi.js';
import { createScenery as pondWalk } from '../public/app-ext/north-pond-walk.js';
import { sampleTri } from '../src/streamer.js';
import { createScenery as farmCart } from '../public/app-ext/north-migok-cart.js';
import { createScenery as oxCart } from '../public/app-ext/north-jeungak-cart.js';
import { createScenery as coveredMarket } from '../public/app-ext/north-jeungak-market.js';
import { createScenery as saltHarvest } from '../public/app-ext/north-salt-harvest.js';
import { createScenery as saltFields } from '../public/app-ext/north-salt-pans.js';
import { createScenery as squareAtHotel } from '../public/app-ext/north-haeju-square.js';
import { createScenery as stepsAtHotel } from '../public/app-ext/north-haeju-steps.js';
import { createScenery as readingWalk } from '../public/app-ext/north-reading-walk.js';
import { createScenery as pavilion } from '../public/app-ext/north-taebong.js';
import { folkCourt, parkPond, jeungakMarket, saltPans, hotelSteps, taebong, haeanGate, rajinLanding, shoreYards, bipaPier, ryonphoGardens, chongbongWalk, jungphyongGreen, chimchon, stockyard, kitchenGardens, kosan, migok, chongjinBeach, chongjinLake, kioskSites, posterSites, cycleLots, postBoxes, museumPlan } from '../public/app-ext/north-world.js';
import { createScenery } from '../public/app-ext/north-kiosks.js';

const read=path=>readFileSync(new URL('../public/'+path,import.meta.url));
const manifest=JSON.parse(read('chunks/manifest.json'));
const savedFetch=globalThis.fetch,savedDoc=globalThis.document;
function measure(scene,painted=true){
  let tris=0,bytes=0,released=0;
  const material=scene.children[0].material;
  if(painted){
    const {width,height}=material.map.image;
    bytes+=Math.ceil(width*height*4*4/3);
    material.map.addEventListener('dispose',()=>released++);
  }else assert.equal(material.map,null);
  material.addEventListener('dispose',()=>released++);
  scene.traverse(mesh=>{
    if(!mesh.isMesh)return;
    if(mesh.isInstancedMesh){
      bytes+=mesh.instanceMatrix.array.byteLength+mesh.instanceColor.array.byteLength;
      mesh.addEventListener('dispose',()=>released++);
    }
    assert.equal(mesh.material,material);
    const geo=mesh.geometry;
    geo.addEventListener('dispose',()=>released++);
    tris+=geo.index.count/3*(mesh.isInstancedMesh?mesh.count:1);
    for(const buf of [geo.index,...Object.values(geo.attributes)])bytes+=buf.array.byteLength;
    const {position,normal,uv,color}=geo.attributes;
    for(const a of [normal,uv,color]){
      assert.equal(a.count,position.count);
      assert.ok(a.normalized);
    }
    assert.ok(position.array.every(Number.isFinite));
    const a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3();
    for(let i=0;i<geo.index.count;i+=3){
      const j=geo.index.getX(i);
      a.fromBufferAttribute(position,j);
      b.fromBufferAttribute(position,geo.index.getX(i+1)).sub(a);
      d.fromBufferAttribute(position,geo.index.getX(i+2)).sub(a);
      assert.ok(b.cross(d).normalize().dot(a.fromBufferAttribute(normal,j))>.98);
    }
  });
  return {tris,bytes,getReleased:()=>released};
}

// These displays own their geometry. A second release must not page
// arrays back in, including when two meshes share a material.
function releaseOwned(view,...geometries){
  const original=globalThis.__koopRest,events=[];
  for(const [i,geo] of geometries.entries())
    geo.addEventListener('dispose',()=>events.push('dispose'+i));
  try{
    globalThis.__koopRest={discard(g){
      const i=geometries.indexOf(g);
      assert.notEqual(i,-1);
      events.push('discard'+i);
    }};
    view.dispose();view.dispose();
    assert.deepEqual(events,geometries.flatMap((_,i)=>['discard'+i,'dispose'+i]));
  }finally{
    if(original===undefined)delete globalThis.__koopRest;
    else globalThis.__koopRest=original;
  }
}

let most=0,largest=0;
try{
  globalThis.fetch=async path=>{
    try{return new Response(path instanceof URL?readFileSync(path):read(path));}
    catch{return new Response(null,{status:404});}
  };
  const world=createKoreaStreamer({manifest,assetUrl:s=>s,scene:null});
  await world.readyP;
  assert.equal(world.north,null);
  await world.enableNorth();
  const points=[...kioskSites,...posterSites,...cycleLots,...postBoxes,...museumPlan,chimchon,stockyard,kitchenGardens,kosan].map(p=>[p.x,p.z]);
  for(const u of [-355,-195,0,197,283]){
    const {x,z,angle}=chongjinBeach,a=angle*Math.PI/180;
    points.push([x+Math.cos(a)*u,z+Math.sin(a)*u]);
  }
  points.push([249320,-467668],[249450,-467440],[249515,-467497]);
  points.push([folkCourt.x,folkCourt.z]);
  points.push([parkPond.x,parkPond.z]);
  points.push([-155852.95,-136180.17]);
  points.push([-153510,-138718],[-153351,-138822],[-153470,-138944],[-153258,-138787]);
  points.push([-112124,-52713],[-112068,-52696]);
  points.push([-112530,-52789],[-112518,-52849]);
  points.push([293284,-518945],[293288,-518914]);
  points.push([294032,-514039],[293998,-514072]);
  points.push([301450,-525369],[301534,-525358]);
  points.push([118445,-469603],[118450,-469737],[118556,-469692]);
  points.push([48766,-248006],[48842,-247970]);
  points.push([232738,-443418],[232750,-443520]);
  points.push([234292.11, -442374.66],[48218.16, -247048.16]);
  points.push([migok.x,migok.z],[migok.x-176,migok.z]);
  points.push([chimchon.x,chimchon.z+120]);
  const {collider,surfaceAt,heightAt,coverAt,trees,roadsOfChunk}=await streetSampler(world,manifest,points);
  const context={
    beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){},fillRect(){},
    closePath(){},scale(){},ellipse(){},rect(){},clip(){},
    save(){},restore(){},translate(){},createLinearGradient(){return {addColorStop(){}};},
  };
  globalThis.document={createElement(){return {getContext(){return context;}};}};
  const scene=new T.Scene(),base=collider.extra.length;
  // The gourd dips below the drink, then clears the jar before it
  // swings inwards. Leave enough room in the lane behind both seats.
  {
    const make=()=>dippers({T,scene,sites:[folkCourt],collider});
    const old=globalThis.matchMedia,motion={matches:false};
    let view;
    try{
      globalThis.matchMedia=()=>motion;
      view=make();await view.ready;
    }finally{
      if(old===undefined)delete globalThis.matchMedia;
      else globalThis.matchMedia=old;
    }
    const {tris,bytes,getReleased}=measure(scene);
    const pair=scene.getObjectByName('KP Sariwon by the table');
    const hand=scene.getObjectByName('KP Sariwon gourd dipper');
    const g=hand.geometry,p=g.attributes.position;
    const {x,y,z,angle}=folkCourt,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const at=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v});
    const hit=(u,v)=>!!collider.push(at(u,v),.38,y+.31);
    const near=at(3.5,4.21);
    assert.equal(scene.children.length,2);
    assert.ok(!pair.visible&&!hand.visible);
    view.watch(9,at(3.94,2.4));
    assert.ok(!pair.visible);
    view.watch(9,near,0);
    assert.ok(pair.visible&&hand.visible);
    for(const u of [2.62,3.95])assert.ok(hit(u,2.5));
    for(let j=0;j<=105;j++)for(const v of [1.2,1.598,4.18])assert.ok(!hit(1+j*.04,v));
    assert.equal(collider.extra.length,base+2);
    const {position,normal}=g.morphAttributes;
    assert.equal(position.length,2);
    assert.equal(normal.length,2);
    let extra=0;
    for(const row of [...position,...normal]){
      assert.equal(row.count,p.count);
      assert.ok(row.array.every(Number.isFinite));
      extra+=row.array.byteLength+Math.ceil(row.count/2048)*2048*16;
    }
    const cost=bytes+extra;
    assert.ok(tris<20000&&cost<2000000);
    const weights=hand.morphTargetInfluences;
    const dip=()=>{
      // Minimum inside a cylinder over the wide mouth.
      let low=2;
      for(let i=0;i<p.count;i++){
        const k=weights[0],l=weights[1];
        const u=p.getX(i)+position[0].getX(i)*k+position[1].getX(i)*l;
        const v=p.getZ(i)+position[0].getZ(i)*k+position[1].getZ(i)*l;
        const h=p.getY(i)+position[0].getY(i)*k+position[1].getY(i)*l;
        assert.ok(h>.755);
        if((u-3.674)**2+(v-2.827)**2<.102**2)low=Math.min(low,h);
      }
      return low;
    };
    assert.ok(dip()<.91);
    view.watch(12,near,1200);assert.ok(dip()>.975);
    view.watch(12,near,2420);assert.ok(dip()>1.022);
    motion.matches=true;
    view.watch(12,near,0);
    const rest=[...weights];
    assert.ok(rest[0]>0&&rest[1]>0);
    view.watch(12,near,2400);assert.deepEqual(weights,rest);
    motion.matches=false;
    view.watch(12,at(40,0),0);assert.deepEqual(weights,rest);
    view.watch(18,near);
    assert.ok(!pair.visible&&!hand.visible&&!hit(2.62,2.5));
    assert.equal(collider.extra.length,base);
    const game=globalThis.__game;
    try{
      for(const mode of ['rain','storm','snow']){
        globalThis.__game={weather:{mode:'clear'}};
        view.watch(12,near);assert.equal(collider.extra.length,base+2);
        globalThis.__game.weather.mode=mode;
        view.watch(12,near);
        assert.ok(!pair.visible&&!hand.visible);
        assert.equal(collider.extra.length,base);
      }
    }finally{
      if(game===undefined)delete globalThis.__game;
      else globalThis.__game=game;
    }
    view.watch(9,near);
    releaseOwned(view,pair.geometry,g);
    assert.equal(getReleased(),4);
    const late=make();late.dispose();await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Sariwon gourd,',tris,'triangles,',cost,'bytes, seats, lift and hours');
  }

  // The clothes box and shade trees must not narrow the passage from
  // the main square or the lane behind the bench by the clothes.
  {
    const {x,z,y,angle}=folkCourt,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const make=()=>folkTrees({T,scene,sites:[folkCourt],collider});
    const garden=make();assert.ok(!garden.furnished);await garden.ready;
    assert.ok(garden.furnished);
    const {tris,bytes,getReleased}=measure(scene);
    assert.ok(tris<=20000&&bytes<2000000);
    assert.equal(collider.extra.length,base+6);
    const g=scene.children[0].geometry;
    garden.watch((now,lat,h)=>{
      assert.equal(lat,38.5043);
      assert.equal(h,y);
      return {k:'bare'};
    });
    const cut=g.drawRange.count;
    assert.ok(cut>0&&cut/3<tris-1500);
    const i=g.index.getX(cut),color=g.attributes.color;
    for(const k of ['summer','autumn','spring','bare']){
      garden.watch(()=>({k}));
      assert.equal(g.drawRange.count,k==='bare'?cut:g.index.count);
      if(k==='autumn')assert.ok(color.getX(i)>color.getY(i));
      if(k==='summer'||k==='spring')assert.ok(color.getY(i)>color.getX(i));
    }
    const clothes=folkDress({T,scene,sites:[folkCourt],collider});
    await clothes.ready;
    const hit=(u,v)=>!!collider.push({x:x+c*u-s*v,z:z+s*u+c*v},.38,y+.31);
    for(const [u,v] of [[3.43,2.912],[3.3,2.23],[-3.4,2.615],[-1.7,2.68],[-5.98,2.8],[6.14,2.83]])
      assert.ok(hit(u,v));
    let steps=0;
    function check(u,v){assert.ok(!hit(u,v),[u,v]);steps++;}
    for(const v of [1,1.29,1.59,4.18,4.58,5,7.55])
      for(let j=-179;j<=179;j++)check(j*.05,v);
    for(const u of [-7.6,-5.047,0,1.183,4.989,7.9])
      for(let j=25;j<=230;j++)check(u,j*.05);
    for(const r of [-.28,0,.28])for(let j=0;j<=80;j++){
      const f=j/80;
      check(r+3.43*f,7.55-3.38*f+r);
    }
    clothes.dispose();
    releaseOwned(garden,g);
    assert.ok(!garden.furnished);
    assert.equal(getReleased(),3);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const late=make();late.dispose();await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Sariwon court,',steps,'steps,',tris,'triangles,',bytes,'bytes');
  }

  // Front of the Sariwon Folk Street display, alongside the pre-existing
  // exhibition court. Its central crossing, steps and both paths stay open.
  {
    const {x,z,y,angle}=folkCourt,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const place=world.north.places.find(p=>p.name==='사리원 민속거리 체험마당');
    assert.equal(place?.en,'Folk Street Courtyard, Sariwon');
    assert.ok(Math.hypot(place.x-x,place.z-z)<.005);
    const [a,b,yaw]=world.north.view(place.name,x,z);
    assert.ok(Math.abs(Math.hypot(x-a,z-b)-7.55)<.004);
    assert.ok(Math.cos(Math.atan2(x-a,b-z)+yaw)>.9999);
    const make=()=>folkDress({T,scene,sites:[folkCourt],collider});
    const view=make();await view.ready;
    const {tris,bytes,getReleased}=measure(scene);
    assert.ok(tris<=20000&&bytes<2000000);
    assert.equal(scene.children.length,1);
    const g=scene.children[0].geometry;
    const test=(u,v)=>!!collider.push({x:x+c*u-s*v,z:z+s*u+c*v},.38,y+.31);
    const game=globalThis.__game;
    let steps=0;
    try{
      globalThis.__game={weather:{mode:'clear'}};
      view.watch(8.99);
      const wall=g.drawRange.count/3;
      assert.ok(wall>1000&&wall+9000<tris);
      for(const hour of [9,17.99,18,9,22]){
        view.watch(hour);
        assert.equal(g.drawRange.count/3,hour>=9&&hour<18?tris:wall);
        assert.equal(collider.extra.length,base+1);
        assert.ok(test(-5,0)&&test(0,.26)&&test(5,0));
        assert.ok(!collider.push({x:a,z:b},.38,y+.32));
        for(const v of [1.09,4.58,7.55])
          for(let i=-80;i<=80;i++){
            assert.ok(!test(i*.1,v));
            steps++;
          }
        for(const u of [-7.6,7.9])
          for(let i=-24;i<=105;i++){
            assert.ok(!test(u,i*.1));
            steps++;
          }
      }
      for(const mode of ['rain','storm','snow','clear']){
        globalThis.__game.weather.mode=mode;
        view.watch(12);
        assert.equal(g.drawRange.count/3,mode==='clear'?tris:wall);
      }
    }finally{
      if(game===undefined)delete globalThis.__game;
      else globalThis.__game=game;
    }
    releaseOwned(view,g);
    assert.equal(getReleased(),3);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const late=make();late.dispose();await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Sariwon courtyard dress,',steps,'steps,',tris,'triangles,',bytes,'bytes');
  }

  // Played on a flexible mat beside the pond. Check the onlookers, the route
  // around the game and the separation between the fingertip and the cannon.
  {
    const make=()=>janggi({T,scene,sites:[parkPond],collider});
    const old=globalThis.matchMedia,motion={matches:false};
    let view;
    try{
      globalThis.matchMedia=()=>motion;
      view=make();await view.ready;
    }finally{
      if(old===undefined)delete globalThis.matchMedia;
      else globalThis.matchMedia=old;
    }
    const {tris,bytes,getReleased}=measure(scene);
    const table=scene.getObjectByName('KP Janggi by the pond');
    const hand=scene.getObjectByName('KP Janggi pointing hand');
    const crowd=scene.getObjectByName('KP Janggi spectators');
    assert.equal(scene.children.length,3);
    const {x,y,z}=table.position,c=Math.cos(-table.rotation.y),s=Math.sin(-table.rotation.y);
    const worldAt=(u,v)=>({x:x+u*c-v*s,z:z+v*c+u*s});
    const hit=(u,v)=>collider.push(worldAt(u,v),.38,y+.02);
    assert.equal(collider.extra.length,base+8);
    for(const u of [-.76,0,.76])assert.ok(hit(u,0));
    const p0=crowd.geometry.attributes.position;
    for(const [u,v] of [[-.42,-1.22],[.54,-1.29],[-1.27,-1],[-.68,1.24],[.58,1.25]]){
      assert.ok(hit(u,v));
      let contact=false;
      for(let i=0;i<p0.count;i++){
        if(p0.getY(i)<.005&&Math.hypot(p0.getX(i)-u,p0.getZ(i)-v)<.56)contact=true;
      }
      assert.ok(contact);
    }
    for(const k of [-1,1]){
      for(let t=-2.17;t<=2.17;t+=.084)assert.ok(!hit(t,k*2.12));
      for(let t=-2.12;t<=2.12;t+=.084)assert.ok(!hit(k*2.17,t));
    }
    const g=hand.geometry,p=g.attributes.position;
    assert.equal(g.morphAttributes.position.length,1);
    const d=g.morphAttributes.position[0];
    assert.equal(d.count,p.count);
    assert.ok(d.array.every(Number.isFinite));
    const cost=bytes+d.array.byteLength+Math.ceil(d.count/2048)*2048*16;
    const spectators=crowd.geometry;
    const visitors=spectators.index.count/3;
    const extra=[spectators.index,...Object.values(spectators.attributes)]
      .reduce((n,a)=>n+a.array.byteLength,0);
    assert.ok(visitors<20000&&extra<2000000);
    assert.ok(tris-visitors<20000&&cost-extra<2000000);
    const fingertip=t=>{
      let gap=1;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i)+d.getX(i)*t,z=p.getZ(i)+d.getZ(i)*t,y=p.getY(i)+d.getY(i)*t;
        assert.ok(y>.036);
        gap=Math.min(gap,Math.hypot(x+.14,z+.165,y-.034));
      }
      return gap;
    };
    const near=worldAt(2,1),weights=hand.morphTargetInfluences;
    view.watch(12,near,0);
    assert.equal(weights[0],1);
    const gap=fingertip(weights[0]);
    assert.ok(gap>.005&&gap<.023);
    view.watch(12,near,2805);
    assert.ok(fingertip(weights[0])>.11);
    motion.matches=true;
    view.watch(8,near,0);
    const still=weights[0];
    assert.ok(still>0&&still<1);
    view.watch(8,near,2805);assert.equal(weights[0],still);
    motion.matches=false;
    view.watch(8,worldAt(60,0),0);assert.equal(weights[0],still);
    view.watch(18,near);
    assert.ok(!table.visible&&!hand.visible&&!crowd.visible&&!hit(0,0));
    assert.equal(collider.extra.length,base);
    view.watch(8,table.position);assert.ok(!table.visible);
    view.watch(8,worldAt(-1.27,-1));assert.ok(!crowd.visible&&!table.visible);
    view.watch(8,near);assert.ok(table.visible&&hand.visible&&crowd.visible);
    const game=globalThis.__game;
    try{
      for(const mode of ['rain','storm','snow']){
        globalThis.__game={weather:{mode}};
        view.watch(12,near);
        assert.ok(!table.visible&&!hand.visible&&!crowd.visible);
        assert.equal(collider.extra.length,base);
        globalThis.__game.weather.mode='clear';
        view.watch(12,near);
        assert.equal(collider.extra.length,base+8);
      }
    }finally{
      if(game===undefined)delete globalThis.__game;
      else globalThis.__game=game;
    }
    releaseOwned(view,table.geometry,g,spectators);
    assert.equal(getReleased(),5);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const late=make();late.dispose();await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Pyongyang janggi,',tris,'triangles,',cost,'bytes, hands and hours');
  }

  // The whole pond must be level, including the shared margin of the
  // next DEM tile. The three park paths stay open on either side.
  {
    const {x,z,y,level}=parkPond;
    const pin=world.north.places.find(p=>p.name==='당창건기념탑 연못');
    assert.equal(pin?.en,'Pond by the Party Foundation Monument');
    assert.ok(Math.hypot(pin.x-x,pin.z-z)<.005);
    const [px,pz,yaw]=world.north.view(pin.name,pin.x,pin.z);
    assert.ok(Math.cos(Math.atan2(x+11.65-px,pz-z+14.04)+yaw)>.9999);
    const a=await world.north.terrain(-106,-163),b=await world.north.terrain(-106,-162);
    for(const key of ['cover','heights'])assert.deepEqual(a[key].slice(100*105),b[key].slice(0,5*105));
    let found=0;
    const p=a.lake.pos;
    for(let i=0;i<p.length;i+=3)if(Math.abs(p[i]-x)<=20&&Math.abs(p[i+2]-z)<=20){
      assert.ok(Math.abs(p[i+1]-level)<.0001);
      found++;
    }
    assert.equal(found,23);
    const make=()=>pondWalk({T,scene,collider,sites:[parkPond],terrain:world.north.terrain,sampleTri});
    const view=make();
    await view.ready;
    const {tris,bytes,getReleased}=measure(scene);
    assert.ok(tris<=20000&&bytes<2000000);
    assert.equal(scene.children.length,1);
    const g=scene.children[0].geometry;
    view.watch((now,lat,h)=>{
      assert.equal(lat,39.027);
      assert.equal(h,y);
      return {k:'bare'};
    });
    assert.ok(g.drawRange.count/3<tris-1500);
    view.watch(()=>({k:'summer'}));
    assert.equal(g.drawRange.count/3,tris);
    const deck=(u,v)=>view.surface.floor(x+u,z+v);
    assert.equal(deck(0,0),undefined);
    assert.equal(deck(11.65,-14.04),y);
    assert.equal(deck(px-x,pz-z),y);
    let steps=0;
    function walk(u,v,a,b){
      const d=Math.hypot(a-u,b-v),n=Math.ceil(d/.118);
      for(const l of [-.88,0,.88]){
        let last;
        for(let i=0;i<=n;i++){
          const m=u+(a-u)*i/n-(b-v)*l/d,r=v+(b-v)*i/n+(a-u)*l/d;
          const h=deck(m,r)??surfaceAt(x+m,z+r);
          assert.ok(h>level&&!(Math.abs(h-last)>.22));
          assert.ok(!collider.push({x:x+m,z:z+r},.38,h+.31));
          last=h;steps++;
        }
      }
    }
    for(const path of [
      [[-29,14.23],[-19.5,13],[-17.9,11.3],[-17.5,4.91],[-15.5,-.5],[-15.9,-4.5],[-1,-17.7],[6.5,-18.2],[15.7,-16.7],[20.6,-19.8]],
      [[-14.02,-29.75],[-1,-17.7]],
      [[15.9,-16.83],[11.65,-14.04],[8.21,-15.67],[4.46,-16.85],[-1.03,-15.25],[-6.51,-11.5]]
    ])for(let i=1;i<path.length;i++)walk(...path[i-1],...path[i]);
    for(const [u,v] of [[-11.77,-3.83],[21.38,-10.09],[10.9,-20.06]]){
      assert.ok(collider.push({x:x+u,z:z+v},.38,heightAt(x+u,z+v)+.35));
    }
    releaseOwned(view,g);
    assert.equal(getReleased(),3);
    assert.equal(collider.extra.length,base);
    assert.equal(deck(11.65,-14.04),undefined);
    const late=make();late.dispose();await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Pyongyang pond,',steps,'steps,',tris,'triangles,',bytes,'bytes');
  }

  // Check the loaded cart at the market and the open cart on the farm
  // shoulder. Each hoof and each wheel has to rest on the visible ground.
  for(const [site,create,prefix] of [[jeungakMarket,oxCart,'KP Jeungak'],
    [migok,farmCart,'KP Migok']]){
    const make=()=>create({T,scene,sites:[site],collider,terrain:world.north.terrain});
    const old=globalThis.matchMedia,motion={matches:false};
    let view;
    try{
      globalThis.matchMedia=()=>motion;
      view=make();
      await view.ready;
    }finally{
      if(old===undefined)delete globalThis.matchMedia;
      else globalThis.matchMedia=old;
    }
    const {tris,bytes,getReleased}=measure(scene);
    assert.equal(scene.children.length,2);
    const cart=scene.getObjectByName(prefix+' ox cart');
    const ox=scene.getObjectByName(prefix+' ox at rest');
    const {x,y,z}=cart.position,c=Math.cos(-cart.rotation.y),s=Math.sin(-cart.rotation.y);
    const pos=cart.geometry.attributes.position;
    const worldAt=(u,v)=>[x+u*c-v*s,z+v*c+u*s];
    let grade=(a,b)=>heightAt(...worldAt(a,b));
    if(site===migok){
      assert.equal(collider.extra.length,base);
      assert.ok(!cart.visible&&!ox.visible);
      const {x,z,angle}=migok,phi=angle*Math.PI/180;
      const co=Math.cos(phi),si=Math.sin(phi);
      const tx=Math.floor(x/1000),tz=Math.floor(z/1000);
      const at=plotHeight(tx,tz,await world.north.terrain(tx,tz));
      const level=(u,v)=>at(x+u*co-v*si,z+u*si+v*co);
      const u=(cart.position.x-x)*co+(cart.position.z-z)*si;
      const v=(cart.position.z-z)*co-(cart.position.x-x)*si;
      grade=(a,b)=>farmShoulder(level,u-a,v-b);
      const oldTime=Date.now;
      try{
        const g=cart.geometry,total=g.index.count;
        const show=month=>{
          Date.now=()=>Date.UTC(2026,month,9);
          view.watch(12,migok);
          return {...g.drawRange};
        };
        const warm=show(6),cold=show(11);
        assert.equal(warm.start,0);
        assert.ok(warm.count<total&&warm.count>cold.start);
        assert.ok(cold.start>0&&cold.start+cold.count===total);
        assert.deepEqual(show(4),warm);
        assert.deepEqual(show(9),cold);
      }finally{ Date.now=oldTime; }
    }
    function contact(u,v,r){
      let gap=Infinity;
      for(let j=0;j<pos.count;j++){
        const a=pos.getX(j),b=pos.getZ(j);
        if(Math.abs(u-a)>r||Math.abs(v-b)>r)continue;
        gap=Math.min(gap,pos.getY(j)+y-grade(a,b));
      }
      assert.ok(gap>-.014&&gap<.005);
    }
    for(const f of [-1,1]){
      contact(-1.361+f*.094,f*.238,.118);
      contact(-.147-f*.137,f*.256,.117);
      contact(1.758,f*.775,.091);
    }
    const walk=(u,v)=>{
      const [x,z]=worldAt(u,v),h=surfaceAt(x,z);
      assert.notEqual(coverAt(x,z),3);
      return collider.push({x,z},.38,h+.62);
    };
    assert.equal(collider.extra.length,base+3);
    for(const f of [-1,1]){
      for(let t=-3.4;t<=3.4;t+=.102)assert.ok(!walk(t,1.619*f));
      for(let t=-1.6;t<=1.6;t+=.104)assert.ok(!walk(3.337*f,t));
    }
    for(const u of [-2.18,-.785,1.679])assert.ok(walk(u,0));
    const g=ox.geometry,weights=ox.morphTargetInfluences;
    let cost=bytes;
    assert.equal(g.morphAttributes.position.length,2);
    for(const d of g.morphAttributes.position){
      assert.equal(d.count,g.attributes.position.count);
      assert.ok(d.array.every(Number.isFinite));
      cost+=d.array.byteLength+Math.ceil(d.count/2048)*2048*16;
    }
    assert.ok(tris<20000&&cost<2000000);
    const near={x:x+8,z};
    view.watch(12,near,0);
    assert.deepEqual(weights,[1,1]);
    view.watch(12,near,1179);
    assert.ok(weights[0]<1&&weights[1]<1);
    motion.matches=true;
    view.watch(12,near,60);
    assert.deepEqual(weights,[0,0]);
    motion.matches=false;
    view.watch(13,{x:x+90,z},0);
    assert.deepEqual(weights,[0,0]);
    view.watch(18,near);
    assert.equal(collider.extra.length,base);
    assert.ok(!cart.visible&&!ox.visible&&!walk(1.68,0));
    view.watch(7,cart.position);
    assert.ok(!cart.visible&&!ox.visible);
    view.watch(7,near);
    assert.ok(cart.visible&&ox.visible);
    assert.equal(collider.extra.length,base+3);
    view.dispose();view.dispose();
    assert.equal(getReleased(),4);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const late=make();late.dispose();await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS]',prefix,'ox cart,',tris,'triangles,',cost,'bytes, hoof and wheel contact');
  }

  // From the market road to each of the ten gabled houses. Use the
  // mapped front edge and the entrance positions of the sixteen doors.
  {
    const n=world.north,pin=n.places.find(p=>p.name==='증악마을 기와집');
    assert.equal(pin?.en,'Jeungak Village Houses');
    const [px,pz,yaw]=n.view(pin.name,pin.x,pin.z);
    assert.ok(Math.cos(Math.atan2(pin.x-px,pz-pin.z)+yaw)>.999);
    const {x,z,angle}=jeungakMarket,c=Math.cos(angle*Math.PI/180),s=Math.sin(angle*Math.PI/180);
    const point=(u,v)=>[x+c*u-s*v,z+c*v+s*u];
    const doors=[
      [15.776,-67.572,-0.997,0.08,5.849],
      [16.939,-49.263,-0.999,0.046,5.906],
      [0.143,-59.725,-0.998,0.064,8.377],
      [0.395,-55.793,-0.998,0.064,8.395],
      [2.089,-39.885,-0.997,0.074,9.142],
      [3.214,-22.637,-0.998,0.06,9.239],
      [3.44,-18.903,-0.998,0.06,9.242],
      [19.126,-28.914,-0.994,0.105,6.867],
      [19.541,-24.97,-0.994,0.105,7.044],
      [33.514,-33.081,-0.995,0.102,6.679],
      [33.939,-28.92,-0.995,0.102,6.784],
      [31.588,-49.265,-0.999,0.045,6.001],
      [31.755,-45.586,-0.999,0.045,5.885],
      [66.897,-44.027,-0.991,0.137,6.918],
      [50.296,-46.101,-0.999,0.036,7.042],
      [50.437,-42.238,-0.999,0.036,6.826],
    ];
    const streets=[
      [[-8.591,-65.48],[-5.519,-13.872],[-4.939,-10.862]],
      [[9.441,-75.449],[11.281,-44.996],[12.955,-15.096],[13.908,-9.537]],
      [[24.991,-56.824],[27.703,-21.568],[28.246,-14.364]],
      [[42.497,-54.091],[44.174,-35.949],[45.707,-18.367]],
      [[58.618,-52.904],[60.646,-38.932],[61.904,-17.446]],
      [[-4.939,-10.862],[13.908,-9.537],[28.246,-14.364],[45.707,-18.367],[61.904,-17.446]],
      [[13.908,-9.537],[14.521,13.069],[0.084,14.337]],
    ];
    const rows=[...collider.byChunk.values()].flat();
    const houses=new Set();
    const clear=(x,z)=>{
      const h=surfaceAt(x,z);
      assert.notEqual(coverAt(x,z),3);
      assert.ok(!collider.push({x,z},.38,h+.62));
      return h;
    };
    const make=()=>villageFences({T,scene,collider,sites:[jeungakMarket],terrain:n.terrain});
    const display=make();
    await display.ready;
    assert.equal(scene.children.length,2);
    const part=m=>measure({children:[m],traverse:fn=>m.traverse(fn)});
    const lanes=scene.getObjectByName('KP Jeungak lanes');
    const road=part(lanes);
    assert.ok(road.tris<20000&&road.bytes<2000000);
    const yard=scene.getObjectByName('KP Jeungak yards');
    const {tris,bytes,getReleased}=part(yard);
    const g=yard.geometry;
    assert.ok(tris<20000&&bytes<2000000);
    // Caps and bicycle spokes use a plain white texel. They disappear
    // when that texel falls inside the cutout for the sheaves.
    const {data,width,height}=yard.material.map.image;
    const uv=g.attributes.uv;
    let solid=0;
    for(let j=0;j<g.index.count;j+=3){
      const a=g.index.getX(j),b=g.index.getX(j+1),c=g.index.getX(j+2);
      const x=uv.getX(a),y=uv.getY(a);
      if(uv.getX(b)!==x||uv.getX(c)!==x||uv.getY(b)!==y||uv.getY(c)!==y)continue;
      const p=Math.floor(x*width)+Math.floor(y*height)*width;
      assert.equal(data[p*4+3],255);
      solid++;
    }
    assert.ok(solid>1700);
    const summer=()=>({k:'summer'});
    display.watch(summer);
    const {start,count}=g.drawRange;
    assert.ok(start>0&&start+count===g.index.count);
    display.watch(()=>({k:'bare'}));
    assert.equal(g.drawRange.start,0);
    assert.ok(g.drawRange.count<count&&g.drawRange.count>start);
    display.watch(()=>({k:'autumn'}));
    assert.equal(g.drawRange.count,g.index.count);
    assert.equal(g.drawRange.start,0);
    display.watch(summer);
    assert.deepEqual(g.drawRange,{start,count});
    const track=lanes.geometry;
    const full=track.drawRange.count;
    assert.equal(full,track.index.count);
    display.watch(()=>({k:'bare'}));
    const dry=track.drawRange.count;
    assert.ok(dry>3000&&full-dry>27000);
    display.watch(summer);
    assert.equal(track.drawRange.count,full);
    // Even the interiors of the tracks should clear the stepped
    // relief. The upper limit catches a missed diagonal on a slope.
    const pos=track.attributes.position,art=track.attributes.uv;
    let faces=0;
    for(let j=0;j<dry;j+=3){
      const a=track.index.getX(j),b=track.index.getX(j+1),d=track.index.getX(j+2);
      if(art.getX(a)===art.getX(b)&&art.getX(a)===art.getX(d))continue;
      const mean=get=>(get(a)+get(b)+get(d))/3;
      const ax=x+mean(i=>pos.getX(i)),az=z+mean(i=>pos.getZ(i));
      const gap=mean(i=>pos.getY(i))-heightAt(ax,az);
      assert.ok(gap>.013&&gap<.033);
      faces++;
    }
    assert.ok(faces>900);
    const pixels=lanes.material.map.image.data;
    for(let i=0;i<pixels.length;i+=4){
      if(pixels[i+3])assert.ok(pixels[i]>=pixels[i+1]&&pixels[i+1]>=pixels[i+2]);
    }
    assert.ok(collider.extra.length>=base+60);
    clear(px,pz);
    let steps=0;
    function walk(u,v,a,b){
      const m=Math.ceil(Math.hypot(a-u,b-v)/.113);
      let prev;
      for(let i=0;i<=m;i++){
        const h=clear(...point(u+(a-u)*i/m,v+(b-v)*i/m));
        if(i)assert.ok(Math.abs(h-prev)<.252);
        prev=h;steps++;
      }
    }
    streets.push(...[
      [[-8.591,-65.48],[-5.519,-13.872],[-4.939,-11.47]],
      [[9.441,-75.449],[11.281,-44.996],[12.955,-15.096],[13.908,-11.31]],
      [[-6.26,-11.46],[-4.939,-11.47],[13.908,-11.31],[28.246,-14.364],[45.707,-18.367],[61.904,-17.446],[63.52,-17.38]],
      [[13.908,-11.31],[14.46,9.68]]
    ]);
    for(const path of streets){
      for(let i=1;i<path.length;i++)walk(...path[i-1],...path[i]);
    }
    for(const [u,v,nx,nz,d] of doors){
      const [a,b]=point(u-nx,v-nz);
      const h=rows.find(o=>o.x0<a&&a<o.x1&&o.z0<b&&b<o.z1&&
        o.ridge?.[4]>1.78&&o.ridge[4]<1.87&&o.pts.length===8);
      assert.ok(h?.win===10||h?.win===12);
      houses.add(h);
      for(const off of [-.44,0,.44]){
        const x=u+nz*off,z=v-nx*off;
        walk(x+nx*.53,z+nz*.53,x+nx*d,z+nz*d);
      }
    }
    assert.equal(houses.size,10);
    assert.equal([...houses].reduce((sum,o)=>sum+o.win,0),110);
    display.dispose();display.dispose();
    assert.equal(getReleased(),3);
    assert.equal(road.getReleased(),3);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const late=make();late.dispose();await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Jeungak yards and lanes,',doors.length,'doors,',steps,'steps,',
      tris+road.tris,'triangles,',bytes+road.bytes,'bytes');
  }

  // Enter from the road at Jeungak. Turn into the back of a row as
  // well as the wider customer aisles. Drainpipes stay by the counters.
  {
    const {x,z,angle}=jeungakMarket,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const pt=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const pin=world.north.places.find(p=>p.name==='증악시장');
    assert.equal(pin?.en,'Jeungak Market');
    const [px,pz,yaw]=world.north.view(pin.name,pin.x,pin.z);
    assert.ok(Math.hypot(x-pin.x,z-pin.z)<.004);
    assert.ok(Math.cos(Math.atan2(pin.x-px,pz-pin.z)+yaw)>.9999);
    const make=()=>coveredMarket({T,scene,collider,sites:[jeungakMarket],terrain:world.north.terrain});
    const media=globalThis.matchMedia,still={matches:false};
    let display;
    try{
      globalThis.matchMedia=()=>still;
      display=make();
      await display.ready;
    }finally{
      if(media===undefined)delete globalThis.matchMedia;
      else globalThis.matchMedia=media;
    }
    const {tris,bytes,getReleased}=measure(scene);
    assert.equal(scene.children.length,4);
    const shoppers=scene.getObjectByName('KP Jeungak shoppers');
    const vendors=scene.getObjectByName('KP Jeungak vendors');
    const morph=vendors.geometry.morphAttributes.position;
    let characters=0,models=0,targets=0;
    for(const {geometry:g} of [shoppers,vendors]){
      for(const p of [g.index,...Object.values(g.attributes)])models+=p.array.byteLength;
      characters+=g.index.count/3;
    }
    assert.equal(morph.length,2);
    for(const p of morph){
      assert.ok(p.array.every(Number.isFinite));
      targets+=p.array.byteLength+Math.ceil(p.count/2048)*2048*16;
      assert.equal(p.count,vendors.geometry.attributes.position.count);
    }
    assert.ok(characters<15500&&models+targets<1800000);
    const house=scene.getObjectByName('KP Jeungak Market');
    const tables=scene.getObjectByName('KP Jeungak stalls');
    const payload=tables.geometry;
    // All meshes share the 512 wide atlas. Only the bottom 64 rows
    // and the goods geometry are new. Preserve the roof and path budget.
    const extra=Object.values(payload.attributes).reduce((n,a)=>n+a.array.byteLength,
      payload.index.array.byteLength+Math.ceil(512*64*4*4/3));
    assert.ok(payload.index.count/3<=20000&&extra<1500000);
    assert.ok(tris-characters-payload.index.count/3<=20000&&bytes-extra-models<1800000);
    const {width,height,data}=house.material.map.image;
    assert.deepEqual([width,height],[512,192]);
    for(let i=0;i<4;i++){
      let ink=0;
      for(let y=139;y<181;y++)for(let x=9+81*i;x<78+81*i;x++){
        const t=4*((191-y)*width+x);
        if(data[t]>120&&data[t+1]<45)ink++;
      }
      assert.ok(ink>=200&&ink<1224);
    }
    for(const [hour,open]of [[6.99,false],[7,true],[17.97,true],[18,false],[12,true]]){
      display.watch(hour,jeungakMarket,0);
      for(const m of [tables,shoppers,vendors])assert.equal(m.visible,open);
      assert.equal(collider.extra.length,base+(open?22:17));
      for(const [u,v]of [[-4.431,3.489],[4.428,-1.598],[5.511,3.973],[-3.047,3.673],[3.048,-2.046]]){
        const [x,z]=pt(u,v),y=display.surface.floor(x,z);
        // Use a smaller probe to exclude neighbouring furniture.
        assert.equal(!!collider.push({x,z},.08,y+.541),open);
      }
      assert.ok(house.visible&&Number.isFinite(display.surface.floor(x,z)));
    }
    const hands=vendors.morphTargetInfluences,pose=hands.slice();
    display.watch(14,jeungakMarket,1351);
    assert.notDeepEqual(hands,pose);
    display.watch(14,{x:x+185,z},800);
    assert.deepEqual(hands,[.5,.5]);
    still.matches=true;
    display.watch(14,jeungakMarket,2118);
    assert.deepEqual(hands,[.5,.5]);
    const h=(u,v)=>display.surface.floor(...pt(u,v));
    assert.ok(h(9,2)-h(-9,2)>.8);
    assert.equal(h(0,9.2),undefined);
    for(const [u,v]of [[10.179,-6],[-2.438,7.392],[3.777,-1.141],[-6.164,-5.797]]){
      const [x,z]=pt(u,v);
      assert.ok(collider.push({x,z},.38,h(u,v)+.503));
    }
    const tree=trees.filter(([p,q])=>Math.hypot(x-p,z-q)<28);
    let steps=0;
    const walk=(u,v,w,d,shift=()=>0)=>{
      const n=Math.ceil(Math.hypot(w-u,d-v)/.122);
      let last;
      for(let i=0;i<=n;i++){
        const r=v+(d-v)*i/n,l=u+(w-u)*i/n+shift(r),[x,z]=pt(l,r),raw=surfaceAt(x,z);
        const top=h(l,r),y=top??raw;
        if(r<8.741)assert.ok(Number.isFinite(top));
        assert.ok(y>=raw-.002);
        if(i)assert.ok(Math.abs(y-last)<.147);
        assert.ok(!collider.push({x,z},.38,y+.529),'Jeungak '+[l,r]);
        assert.ok(tree.every(([a,b])=>Math.hypot(a-x,b-z)>.85));
        last=y;steps++;
      }
    };
    // Go around the people serving behind the counters. When closed,
    // also check both edges and the middle of each empty passage.
    for(const k of [-1,1])for(const t of [-.164,0,.164]){
      walk(k*4.968,5.586,k*4.968,-7.567,v=>
        t+(k<0?-.181:.184*Math.max(-1,Math.min(1,1.106-v))));
    }
    for(const x of [-1.544,-.761,0,.761,1.544])walk(x,15.916,x,-7.591);
    for(const k of [-1,1])for(const t of [-.234,0,.234]){
      for(const u of [2.264,8.398])walk(k*(u+t),5.586,k*(u+t),-7.567);
      for(const v of [6.007,-7.306])walk(0,v+t,9.111*k,v+t);
    }
    display.watch(21);
    for(const k of [-1,1])for(const t of [-.234,0,.234])
      walk(k*(4.968+t),5.586,k*(4.968+t),-7.567);
    display.watch(14);
    releaseOwned(display,house.geometry,tables.geometry,shoppers.geometry,vendors.geometry);
    assert.equal(getReleased(),6);
    assert.equal(h(1.2,-2.154),undefined);
    assert.equal(collider.extra.length,base);
    const late=make();late.dispose();await late.ready;
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    console.log('[PASS] Jeungak Market,',steps,'steps,',tris,'triangles,',bytes+targets,'bytes');
  }
  // Enter from road 51, cross the feed channels, then walk the outside
  // banks of the working rectangle. Water must remain between the banks.
  {
    const {x,z,angle}=saltPans,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const pt=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const {west,east,near,far,line,crossing,bed,water}=await import('../public/app-ext/north-salt-bed.js');
    const pin=world.north.places.find(p=>p.name==='광량만염전');
    assert.equal(pin?.en,'Kwangryangman Salt Pans');
    const [px,pz,yaw]=world.north.view(pin.name,pin.x,pin.z);
    const [cx,cz]=pt(crossing,line);
    assert.ok(Math.hypot(cx-pin.x,cz-pin.z)<.012);
    assert.ok(Math.cos(Math.atan2(pin.x-px,pz-pin.z)+yaw)>.9999);
    const make=()=>saltFields({T,scene,collider,sites:[saltPans]});
    const field=make();
    await field.ready;
    const {tris,bytes,getReleased}=measure(scene);
    assert.equal(scene.children.length,1);
    assert.ok(tris<=19500&&bytes<=1900000);
    assert.ok(field.surface.floor(px,pz)>water);
    const posts=collider.extra.length;
    assert.ok(posts>base+100);
    for(const [u,v] of [[-38.478,-18.19],[7.37,-48.899],[-81.367,-131.536]]){
      const [x,z]=pt(u,v);
      assert.ok(collider.push({x,z},.38,2.36));
    }
    for(const u of [-113,-94,-49,-7,14,78,104,124])for(const v of [-61,-113,-140,-169,-192]){
      const [x,z]=pt(u,v);
      assert.equal(coverAt(x,z),3);
      assert.ok(Math.abs(surfaceAt(x,z)-bed)<.01);
      assert.equal(field.surface.floor(x,z),undefined);
    }
    let steps=0;
    const treesNear=trees.filter(([p,q])=>Math.hypot(x-p,z-q)<266);
    function walk(u,v,w,d){
      const n=Math.ceil(Math.hypot(w-u,d-v)/.312);
      let y;
      for(let j=0;j<=n;j++){
        const [x,z]=pt(u+(w-u)*j/n,v+(d-v)*j/n);
        const ground=surfaceAt(x,z),top=field.surface.floor(x,z);
        const h=top??ground;
        if(top==null)assert.notEqual(coverAt(x,z),3);
        assert.ok(h>water&&h>=ground-.002);
        if(j)assert.ok(Math.abs(h-y)<.173);
        assert.ok(!collider.push({x,z},.38,h+.54));
        assert.ok(treesNear.every(([p,q])=>Math.hypot(p-x,q-z)>.884));
        y=h;steps++;
      }
    }
    for(const t of [-1.571,0,1.571]){
      walk(crossing+t,6,crossing+t,far);
      walk(west,line+t,east,line+t);
    }
    for(const u of [west,-103.668,-61.27,-15.126,28.122,48.818,69.717,111.177,east])
      walk(u,near,u,far);
    for(const v of [near,-72.436,-123.946,-151.033,-177.572,far])
      walk(west,v,east,v);
    // These tiles share five rows of ten-metre terrain vertices.
    const north=await world.north.terrain(-154,-140),tile=await world.north.terrain(-154,-139);
    for(const a of ['heights','cover'])
      assert.deepEqual(tile[a].subarray(0,5*105),north[a].subarray(100*105));
    releaseOwned(field,scene.children[0].geometry);
    assert.equal(getReleased(),3);
    assert.equal(field.surface.floor(cx,cz),undefined);
    assert.equal(collider.extra.length,base);
    const late=make();late.dispose();await late.ready;
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    console.log('[PASS] Kwangryangman,',steps,'footsteps,',tris,'triangles,',bytes,'bytes');
  }
  // Step up to the cart and bike on the main levee. The boots remain
  // planted in the pan, even as the handles move back and forth.
  {
    const {x,z,angle}=saltPans,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const pt=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v});
    const make=()=>saltHarvest({T,scene,collider,sites:[saltPans]});
    const media=globalThis.matchMedia,still={matches:false};
    let view;
    try{
      globalThis.matchMedia=()=>still;
      view=make();
      await view.ready;
    }finally{
      if(media===undefined)delete globalThis.matchMedia;
      else globalThis.matchMedia=media;
    }
    assert.equal(scene.children.length,2);
    const {tris,bytes,getReleased}=measure(scene);
    const team=scene.getObjectByName('KP Salt harvest');
    const g=team.geometry,weights=team.morphTargetInfluences;
    assert.ok(g.morphTargetsRelative);
    assert.equal(weights.length,2);
    let size=bytes;
    for(const p of g.morphAttributes.position){
      assert.equal(p.count,g.attributes.position.count);
      assert.ok(p.array.every(Number.isFinite));
      size+=p.array.byteLength+Math.ceil(p.count/2048)*2048*16;
      for(let i=0;i<p.count;i++)if(g.attributes.position.getY(i)<1.846)
        assert.equal(Math.hypot(p.getX(i),p.getY(i),p.getZ(i)),0);
    }
    assert.ok(size<1800000&&tris<16000);
    const worker=()=>collider.push(pt(-56.237,-89.463),.38,2.45);
    const pos=pt(-40.62,-97.461);
    const watch=(ms,h=12,k='summer')=>view.watch(pos,()=>({k}),h,ms);
    watch(0);
    assert.ok(team.visible&&worker());
    assert.equal(collider.extra.length,base+7);
    const rest=weights.slice();
    watch(1231);
    assert.notDeepEqual(weights,rest);
    assert.ok(weights.every(k=>k>0&&k<1));
    view.watch(saltPans,null,12,400);
    assert.deepEqual(weights,[.5,0]);
    still.matches=true;
    watch(2005);
    assert.deepEqual(weights,[.5,0]);
    watch(2341,22);
    assert.ok(!team.visible&&!worker());
    watch(2448,12,'bare');
    assert.ok(!team.visible&&!worker());
    assert.equal(collider.extra.length,base+4);
    watch(3101,7,'spring');
    assert.ok(team.visible&&worker());
    for(const [u,v]of [[-33.71,-101.62],[-48.97,-95.024],[-71.693,-91.229],[-23.37,-104.164]])
      assert.ok(collider.push(pt(u,v),.38,2.65));
    for(const k of [-1.571,0,1.571])for(let j=0;j<=600;j++){
      assert.ok(!collider.push(pt(-99+.322*j,-97.461+k),.38,2.65));
      assert.ok(!collider.push(pt(-40.62+k,-198+.289*j),.38,2.65));
    }
    view.dispose();view.dispose();
    assert.equal(getReleased(),4);
    assert.equal(collider.extra.length,base);
    const winter=make();await winter.ready;
    winter.watch(pos,()=>({k:'bare'}),12);
    winter.dispose();
    assert.equal(collider.extra.length,base);
    const late=make();late.dispose();await late.ready;
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    console.log('[PASS] Salt harvest, 3606 steps,',tris,'triangles,',size,'bytes');
  }
  // Read the papers and cross the sloping square to the front steps.
  {
    const {x,z,y,angle}=hotelSteps,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const pt=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const opts={T,scene,collider,sites:[hotelSteps],terrain:world.north.terrain};
    const square=squareAtHotel(opts);
    assert.equal(square.surface.floor(...pt(0,54)),undefined);
    await square.ready;
    assert.equal(scene.children.length,1);
    const {tris,bytes,getReleased}=measure(scene);
    const {material,geometry}=scene.children[0];
    const pixels=material.emissiveMap.image.data;
    assert.ok(pixels.includes(255)&&pixels.includes(0));
    assert.ok(tris<=20000&&bytes+pixels.byteLength<=2000000);
    let out=0;
    material.emissiveMap.addEventListener('dispose',()=>out++);
    assert.equal(collider.extra.length-base,27);
    square.watch((now,lat,h)=>{
      assert.equal(lat,38.042);
      assert.equal(h,hotelSteps.y);
      return {k:'bare'};
    },20);
    assert.ok(geometry.drawRange.count<geometry.index.count&&material.emissiveIntensity>0);
    square.watch(()=>({k:'summer'}),12);
    assert.equal(geometry.drawRange.count,geometry.index.count);
    assert.equal(material.emissiveIntensity,0);
    for(const [u,v] of [[28.733,11.448],[26.672,12.431],[30.892,12.057],
      [-17.762,35.63],[-22.07,16.149],[10,9.068],[23.231,10.621]]){
      const [x,z]=pt(u,v);
      assert.ok(collider.push({x,z},.38,square.surface.floor(x,z)+.53));
    }
    const entry=stepsAtHotel(opts);
    await entry.ready;
    let samples=0;
    function walk(u,v,w,d){
      const n=Math.ceil(Math.hypot(w-u,d-v)/.144);
      let last;
      for(let i=0;i<=n;i++){
        const [x,z]=pt(u+(w-u)*i/n,v+(d-v)*i/n);
        const level=surfaceAt(x,z),h=square.surface.floor(x,z);
        assert.ok(h>level+.012&&h<level+.16);
        const y=Math.max(h,entry.surface.floor(x,z)??level);
        if(i)assert.ok(Math.abs(y-last)<.169);
        assert.ok(!collider.push({x,z},.38,y+.53));
        assert.notEqual(coverAt(x,z),3);
        samples++;last=y;
      }
    }
    for(const k of [-1,0,1]){
      walk(-33,14+k*.819,33,14+k*.819);
      walk(-34,59+k*.823,34,59+k*.823);
      walk(0,65,23*k,22.6);
      const u=-2.143+k*3.907;
      walk(u,67,u,8.286);
      assert.ok(square.surface.floor(...pt(u,8.41))<y+.546);
    }
    assert.equal(square.surface.floor(...pt(0,68)),undefined);
    entry.dispose();square.dispose();square.dispose();
    assert.equal(getReleased(),3);
    assert.equal(out,1);
    assert.equal(square.surface.floor(...pt(0,54)),undefined);
    const late=squareAtHotel(opts);late.dispose();await late.ready;
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    console.log('[PASS] Haeju square,',samples,'samples,',tris,'triangles,',bytes+pixels.byteLength,'bytes');
  }
  // Cross the square and go up the stairs to each of the three doors.
  {
    const pin=world.north.places.find(p=>p.name==='해주려관');
    assert.equal(pin?.en,'Haeju Hotel');
    const [px,pz,yaw]=world.north.view(pin.name,pin.x,pin.z);
    assert.ok(Math.cos(Math.atan2(pin.x-px,pz-pin.z)+yaw)>.9999);
    const {x,z,y,angle}=hotelSteps,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const pt=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const front=[...collider.byChunk.values()].flat().find(p=>Math.hypot((p.x0+p.x1)/2-x,(p.z0+p.z1)/2-z)<.4);
    assert.equal(front?.win,175);
    assert.ok(Math.abs(front.top-18-y)<.009);
    const make=()=>stepsAtHotel({T,scene,collider,sites:[hotelSteps],terrain:world.north.terrain});
    const entry=make();
    await entry.ready;
    const {tris,bytes,getReleased}=measure(scene,false);
    assert.equal(scene.children.length,1);
    assert.equal(collider.extra.length-base,2);
    assert.ok(tris<=3000&&bytes<=200000);
    const near=trees.filter(p=>Math.hypot(x-p[0],z-p[1])<84);
    let steps=0;
    function walk(u,v,w,d){
      const n=Math.ceil(Math.hypot(w-u,d-v)/.158);
      let last;
      for(let i=0;i<=n;i++){
        const [x,z]=pt(u+(w-u)*i/n,v+(d-v)*i/n);
        const h=entry.surface.floor(x,z)??surfaceAt(x,z);
        if(i)assert.ok(Math.abs(h-last)<.181);
        assert.ok(!collider.push({x,z},.38,h+.53));
        assert.notEqual(coverAt(x,z),3);
        assert.ok(near.every(([p,q])=>Math.hypot(p-x,q-z)>.86));
        steps++;last=h;
      }
    }
    for(const k of [-1,0,1]){
      walk(-32,21+k,32,21+k);
      walk(-32,41+k,32,41+k);
      walk(-7.312,8.873+k*.29,3.162,8.873+k*.29);
      const u=-2.143+k*3.907;
      for(const d of [-.37,0,.37])walk(u+d,69,u+d,8.243);
      assert.ok(Math.abs(entry.surface.floor(...pt(u,8.416))-y-.546)<.001);
    }
    assert.equal(entry.surface.floor(...pt(0,13)),undefined);
    entry.dispose();entry.dispose();
    assert.equal(entry.surface.floor(...pt(0,8.416)),undefined);
    assert.equal(getReleased(),2);
    assert.equal(collider.extra.length,base);
    const late=make();late.dispose();await late.ready;
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    console.log('[PASS] Haeju steps,',steps,'samples,',tris,'triangles,',bytes,'bytes');
  }
  // Books and seats stay clear of the walking line through Taebong.
  {
    const make=(terrain=world.north.terrain)=>readingWalk({T,scene,collider,sites:[taebong],terrain});
    const display=make();
    await display.ready;
    const {tris,bytes,getReleased}=measure(scene);
    assert.equal(scene.children.length,1);
    assert.equal(collider.extra.length-base,13);
    assert.ok(tris<=20000&&bytes<=2000000);
    const item=scene.children[0],g=item.geometry;
    assert.ok(item.material.alphaTest>0);
    const rgb=g.attributes.color.array,first=rgb.slice();
    display.watch((now,lat,y)=>{
      assert.equal(lat,38.0423);
      assert.equal(y,taebong.y);
      return {k:'autumn'};
    });
    assert.notDeepEqual(rgb,first);
    display.watch(()=>({k:'bare'}));
    const cut=g.drawRange.count;
    assert.ok(cut>0&&cut<g.index.count);
    assert.deepEqual(rgb.subarray(0,3*g.index.array[cut]),first.subarray(0,3*g.index.array[cut]));
    display.watch(()=>({k:'summer'}));
    assert.deepEqual(rgb,first);
    assert.equal(g.drawRange.count,g.index.count);
    const {x,z,angle}=taebong,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const pt=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const near=trees.filter(([u,v])=>Math.hypot(u-x,v-z)<56);
    const hall=pavilion({T,scene,collider,sites:[taebong]});
    await hall.ready;
    let steps=0;
    function walk(u,v,w,d){
      const n=Math.ceil(Math.hypot(w-u,d-v)/.134);
      let last;
      for(let j=0;j<=n;j++){
        const [x,z]=pt(u+(w-u)*j/n,v+(d-v)*j/n);
        const y=hall.surface.floor(x,z)??surfaceAt(x,z);
        if(j>0)assert.ok(Math.abs(y-last)<.157);
        assert.ok(!collider.push({x,z},.38,y+.57));
        assert.notEqual(coverAt(x,z),3);
        assert.ok(near.every(([p,q])=>Math.hypot(p-x,q-z)>.86));
        last=y;steps++;
      }
    }
    for(const k of [-1,1]){
      for(const i of [-1.13,-.36,0,.36,1.13])walk(i,k*32,i,k*3.165);
      walk(k*3.1,-11.7,k*3.1,2.665);
    }
    for(const i of [-.47,0,.47]){
      walk(.15,9.183+i,2.589,9.183+i);
      walk(-2.193,12.872+i,2.34,12.872+i);
    }
    for(const [u,v]of [[3.61,9.183],[-3.08,12.872],[4.191,9.171],[-4.56,8.49]]){
      const [x,z]=pt(u,v);
      assert.ok(collider.push({x,z},.38,surfaceAt(x,z)+.55));
    }
    hall.dispose();
    display.dispose();display.dispose();
    assert.equal(getReleased(),3);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const late=make();late.dispose();await late.ready;
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    console.log('[PASS] Haeju book rack,',steps,'steps,',tris,'triangles,',bytes,'bytes');
  }
  // The park outline w1024098223 crossed six inferred houses. Walk
  // from the path towards Puyong to the stele and along both side bays.
  {
    const pin=world.north.places.find(p=>p.name==='해주 태봉각');
    assert.equal(pin?.en,'Taebong Pavilion, Haeju');
    const [px,pz,yaw]=world.north.view(pin.name,pin.x,pin.z);
    assert.ok(Math.cos(Math.atan2(pin.x-px,pz-pin.z)+yaw)>.9999);
    const make=()=>pavilion({T,scene,collider,sites:[taebong]});
    const display=make();
    await display.ready;
    const {x,z,y,angle}=taebong,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const pt=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const near=trees.filter(([u,v])=>Math.hypot(u-x,v-z)<64);
    const {tris,bytes,getReleased}=measure(scene);
    assert.equal(scene.children.length,1);
    assert.equal(collider.extra.length-base,13);
    assert.ok(tris<=20000&&bytes<=2000000);
    assert.equal(display.surface.floor(...pt(0,4.32)),y);
    assert.equal(display.surface.floor(...pt(0,4.87)),undefined);
    let steps=0;
    function walk(u,v,w,d){
      const n=Math.ceil(Math.hypot(u-w,v-d)/.139);
      let last;
      for(let i=0;i<=n;i++){
        const [x,z]=pt(u+(w-u)*i/n,v+(d-v)*i/n);
        const h=display.surface.floor(x,z)??surfaceAt(x,z);
        if(i>0)assert.ok(Math.abs(last-h)<.182);
        assert.notEqual(coverAt(x,z),3);
        assert.ok(!collider.push({x,z},.38,h+.57),'Taebong '+[x,z]);
        assert.ok(near.every(([p,q])=>Math.hypot(x-p,z-q)>.86));
        last=h;steps++;
      }
    }
    for(const f of [-.34,0,.34]){
      walk(f,-60,f,-2.18);walk(f,14.92,f,2.18);
      for(const k of [-1,1]){
        walk(k*3.1+f,-13,k*3.1+f,2.665);
        walk(k*5.968+f,-36,k*5.968+f,10);
        walk(-7.9,k*5.39+f,7.9,k*5.39+f);
      }
    }
    for(const [u,v]of [[0,1.31],[-4.575,0],[1.593,2.095],[3.9,3.398],[2.59,3.728]]){
      const [a,b]=pt(u,v);
      assert.ok(collider.push({x:a,z:b},.38,y+.54));
    }
    display.dispose();display.dispose();
    assert.equal(display.surface.floor(...pt(0,4.32)),undefined);
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    assert.equal(getReleased(),3);
    const late=make();late.dispose();await late.ready;
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    console.log('[PASS] Taebong Pavilion,',steps,'steps,',tris,'triangles,',bytes,'bytes');
  }
  // Both sides of w1283011338, including the two pairs uphill from the
  // junction. Test the packed worker, the spawn and each front path.
  {
    const n=world.north,pin=n.places.find(p=>p.name==='라진 어촌길');
    assert.equal(pin?.en,'Rajin Fishing Village Lane');
    const [px,pz,yaw]=n.view(pin.name,pin.x,pin.z);
    assert.ok(Math.cos(Math.atan2(pin.x-px,pz-pin.z)+yaw)>.999);
    const houses=[
      [294315.59,-514196.25,-43.575,8.77,-0.051,-0.999],
      [294327.2,-514220.55,-41.653,-10.039,0.047,0.999],
      [294355.7,-514213.25,-12.9,-13.889,0.047,0.999],
      [294342,-514185.09,-14.757,9.169,-0.047,-0.999],
      [294372.91,-514172.66,18.098,9.25,-0.05,-0.999],
      [294397.25,-514163.45,44.986,8.654,-0.045,-0.999],
      [294386.3,-514200.59,20.303,-13.547,0.047,0.999],
      [294411.89,-514192.64,47.547,-15.807,0.047,0.999],
      [294450.5,-514172.5,90.994,-11.508,0.045,0.999],
      [294436.61,-514141.41,89.845,14.34,-0.047,-0.999],
      [294479.34,-514168.09,118.62,-18.176,0.05,0.999],
      [294465.25,-514134.75,118.176,9.886,-0.047,-0.999],
    ];
    const c=.9275104074,s=.3737973303;
    const point=(u,v)=>[294359+c*u-s*v,-514192+s*u+c*v];
    const rows=[...collider.byChunk.values()].flat();
    const clear=(x,z)=>{
      assert.notEqual(coverAt(x,z),3);
      const h=surfaceAt(x,z);
      assert.ok(!collider.push({x,z},.38,h+.62));
      return h;
    };
    const make=()=>villageYards({T,scene,collider,sites:[shoreYards],terrain:n.terrain});
    const media=globalThis.matchMedia,still={matches:false};
    let display;
    try{
      globalThis.matchMedia=()=>still;
      display=make();
      await display.ready;
    }finally{
      if(media===undefined)delete globalThis.matchMedia;
      else globalThis.matchMedia=media;
    }
    const {tris,bytes,getReleased}=measure(scene);
    assert.equal(scene.children.length,2);
    const wall=scene.getObjectByName('KP Rajin yards').geometry;
    const cloth=scene.getObjectByName('KP Rajin lines');
    const bends=cloth.geometry.morphAttributes.position;
    assert.ok(cloth.geometry.morphTargetsRelative);
    assert.equal(bends.length,2);
    let morphBytes=0;
    for(const a of bends){
      assert.equal(a.count,cloth.geometry.attributes.position.count);
      assert.ok(a.array.every(Number.isFinite));
      // Include the padded GPU texture as well as the two CPU arrays.
      morphBytes+=a.array.byteLength+Math.ceil(a.count/2048)*2048*16;
    }
    assert.ok(tris<=20000&&bytes+morphBytes<1600000);
    // Top vertices remain pinned to the pegs. Test an independent
    // bend at the bottom, a distant camera and reduced motion.
    for(const a of bends){
      for(const j of [2,3,14,15])assert.deepEqual([a.getY(j),Math.abs(a.getZ(j))],[0,0]);
      assert.ok(Math.abs(a.getZ(24))>.001);
    }
    const weights=cloth.morphTargetInfluences;
    const watch=(k,ms)=>display.watch(shoreYards,()=>({k}),ms);
    watch('summer',1200);
    assert.ok(weights.every(w=>Math.abs(w)>.01&&Math.abs(w)<=1));
    const summer=wall.attributes.color.array.slice(-3);
    const a=weights.slice();
    watch('autumn',2300);
    assert.notDeepEqual(weights,a);
    assert.notDeepEqual(wall.attributes.color.array.slice(-3),summer);
    assert.equal(wall.drawRange.count,wall.index.count);
    watch('bare',3300);
    assert.equal(wall.index.count-wall.drawRange.count,3600);
    display.watch({x:px+500,z:pz},null,100);
    assert.deepEqual(weights,[0,0]);
    still.matches=true;
    watch('summer',1300);
    assert.deepEqual(weights,[0,0]);
    assert.equal(wall.drawRange.count,wall.index.count);
    assert.deepEqual(wall.attributes.color.array.slice(-3),summer);
    assert.equal(collider.extra.length-base,95);
    for(const [u,v] of [[-49.05,5.189],[-44.2,-5.871],[-45.48,-6.69],[-39.31,-7.633]]){
      const [x,z]=point(u,v);
      assert.ok(collider.push({x,z},.38,surfaceAt(x,z)+.4));
    }
    clear(px,pz);
    let steps=0;
    function walk(path,n){
      let previous;
      for(let i=0;i<=n;i++){
        const h=clear(...path(i/n));
        if(i>0)assert.ok(Math.abs(h-previous)<.26);
        previous=h;steps++;
      }
    }
    for(const v of [-3.5,0,3.5])walk(t=>point(-49+t*172,v),1130);
    for(const [x,z,u,v,nx,nz] of houses){
      const hit=rows.find(h=>Math.hypot((h.x0+h.x1)/2-x,(h.z0+h.z1)/2-z)<.14);
      assert.equal(hit?.win,13);
      assert.ok(hit.ridge?.[4]>1.45);
      assert.equal(hit.pts.length,16);
      for(const off of [-.394,0,.394])walk(t=>{
        const d=.553+t*(-v/nz-.553);
        return point(u+nx*d+nz*off,v+nz*d-nx*off);
      },99);
    }
    display.dispose();display.dispose();
    assert.equal(getReleased(),4);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const late=make();late.dispose();await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Rajin yards,',houses.length,'homes,',steps,'steps,',tris,'triangles,',bytes+morphBytes,'bytes');
  }

  // The old packed footprint crossed the whole of the covered footway.
  // Test a line through each bay and a crossing between the two rows.
  {
    const make=(terrain=world.north.terrain)=>haean({T,scene,collider,terrain,sites:[haeanGate]});
    const pin=world.north.places.find(p=>p.name==='라진 해안공원');
    assert.equal(pin?.en,'Haean Park, Rajin');
    const [px,pz,yaw]=world.north.view(pin.name,pin.x,pin.z);
    assert.ok(Math.cos(Math.atan2(pin.x-px,pz-pin.z)+yaw)>.999);
    const {x,z,y,angle}=haeanGate,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const pt=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const near=trees.filter(([a,b])=>Math.hypot(a-x,b-z)<56);
    const display=make();await display.ready;
    assert.equal(scene.children.length,1);
    assert.equal(collider.extra.length,base+26);
    const {tris,bytes,getReleased}=measure(scene);
    assert.ok(tris<20700&&bytes<1.67e6);
    const m=scene.children[0],rows=m.geometry,leaves=m.material.map;
    const planted=rows.drawRange.count;
    assert.equal(planted,rows.index.count);
    const summer=leaves.image.data.slice();
    display.watch(()=>({k:'autumn'}));
    assert.notDeepEqual(leaves.image.data,summer);
    display.watch(()=>({k:'bare'}));
    assert.equal(planted-rows.drawRange.count,2304);
    display.watch(()=>({k:'summer'}));
    assert.deepEqual(leaves.image.data,summer);
    assert.equal(rows.drawRange.count,planted);
    assert.equal(display.surface.floor(...pt(0,0)),undefined);
    for(const [u,v] of [[1.5,34.3],[1.54,53],[1.6,66.9],[1.37,79.2],[-11.94,47]]){
      const [x,z]=pt(u,v);
      assert.equal(display.surface.floor(x,z),undefined);
      assert.ok(collider.push({x,z},.38,surfaceAt(x,z)+.54));
    }
    let steps=0;
    function walk(l,t,r,b){
      const n=Math.ceil(Math.hypot(r-l,b-t)*10);
      let prev;
      for(let i=0;i<=n;i++){
        const [x,z]=pt(l+(r-l)*i/n,t+(b-t)*i/n),h=display.surface.floor(x,z)??surfaceAt(x,z);
        assert.notEqual(coverAt(x,z),3);
        assert.ok(!collider.push({x,z},.38,h+.56),'Covered path '+[x,z]);
        assert.ok(near.every(([a,b])=>Math.hypot(a-x,b-z)>.81));
        if(i>0)assert.ok(Math.abs(h-prev)<.13);
        prev=h;steps++;
      }
    }
    for(const u of [-4.81,-1.2,0,.73,1.2,4.81])walk(u,-26.4,u,16);
    for(const u of [7.6,9.71,11.68])for(const s of [-1,1])walk(s*u,-18,s*u,17);
    for(const v of [-1,0,1])walk(-18,v,18,v);
    for(const u of [-1.3,0,1.3])for(const right of [true,false]){
      const side=right?1:-1;
      const route=[[1.32,5],[1.57,21.05],[right?9.255:-4.529,24.87],[right?11.69:-7.07,29.11],
        [right?12.22:-7.65,44.5],[right?11.81:-8.18,92.25]];
      for(let j=1;j<route.length;j++){
        const [x,z]=route[j-1],[a,b]=route[j];
        walk(x+u,z,a+u,b);
      }
      const [x,z]=pt(2.12+side*9.87+u,47);
      assert.ok(display.surface.floor(x,z)>surfaceAt(x,z));
    }
    for(const a of [-1,1])for(const b of [-1,1])for(const [u,v] of [[6.335,2.224],[12.85,2.04]]){
      const [x,z]=pt(a*u,b*v);
      assert.ok(collider.push({x,z},.38,y+.69));
    }
    display.dispose();display.dispose();
    assert.equal(display.surface.floor(...pt(-7.77,47)),undefined);
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    assert.equal(getReleased(),3);
    const late=make();late.dispose();await late.ready;
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    console.log('[PASS] Haean Park,',steps,'steps,',tris,'triangles,',bytes,'bytes');
  }
  // Rajin, from the surveyed dry street over the missing coast cells.
  // The skiff rolls at the mooring but the footway stays still.
  {
    const make=()=>fishing({T,scene,collider,sites:[rajinLanding]});
    const media=globalThis.matchMedia,steady={matches:false};
    let display;
    try{
      globalThis.matchMedia=()=>steady;
      display=make();
      await display.ready;
    }finally{
      if(media===undefined)delete globalThis.matchMedia;
      else globalThis.matchMedia=media;
    }
    const pin=world.north.places.find(p=>p.name==='라진 바닷가 부두');
    assert.equal(pin?.en,'Rajin Waterfront Landing');
    const [px,pz,yaw]=world.north.view(pin.name,pin.x,pin.z);
    assert.ok(Math.cos(Math.atan2(pin.x-px,pz-pin.z)+yaw)>.999);
    assert.equal(scene.children.length,2);
    const {tris,bytes,getReleased}=measure(scene);
    assert.ok(tris<14700&&bytes<1.25e6);
    const hull=scene.getObjectByName('KP Rajin skiff');
    const dock=scene.getObjectByName('KP Rajin waterfront');
    const fixed=dock.matrix.clone();
    display.watch(pin,1000);
    const afloat=hull.matrix.clone();
    display.watch(pin,3400);
    assert.ok(!afloat.equals(hull.matrix));
    assert.ok(fixed.equals(dock.matrix));
    steady.matches=true;
    display.watch(pin,1000);
    const quiet=hull.matrix.clone();
    display.watch(pin,3400);
    assert.ok(quiet.equals(hull.matrix));
    assert.equal(hull.position.y,0);
    assert.equal(display.surface.floor(pin.x,pin.z),undefined);
    const {x,z,angle}=rajinLanding,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const pt=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const near=trees.filter(([a,b])=>Math.hypot(a-x,b-z)<110);
    for(const d of [-.88,0,.88]){
      let last;
      for(let i=0;i<=950;i++){
        const [a,b]=pt(-48+i*.1,d),floor=display.surface.floor(a,b);
        if(floor==null)assert.notEqual(coverAt(a,b),3);
        const y=floor??surfaceAt(a,b);
        assert.ok(!collider.push({x:a,z:b},.38,y+.56),'Wharf '+[a,b]);
        assert.ok(near.every(([x,z])=>Math.hypot(x-a,z-b)>.81));
        if(last!=null)assert.ok(Math.abs(last-y)<.19);
        last=y;
      }
    }
    for(const [u,v] of [[4.62,1.609],[25.74,-2.32],[47.39,0]]){
      const [x,z]=pt(u,v);
      assert.ok(collider.push({x,z},.38,display.surface.floor(x,z)+.17));
    }
    display.dispose();display.dispose();
    assert.equal(display.surface.floor(...pt(17,0)),undefined);
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    assert.equal(getReleased(),4);
    const late=make();late.dispose();await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Rajin landing and skiff,',tris,'triangles,',bytes,'bytes');
  }
  // Cross the Bipa jetty, turn at the gangway, go up and back down
  // the companionway. Sample both shoulders as well as the centre.
  {
    const make=()=>boatPier({T,scene,collider,sites:[bipaPier]});
    const pin=world.north.places.find(p=>p.name==='비파 유람선 선착장');
    assert.equal(pin?.en,'Bipa Sightseeing Pier');
    const [x0,z0,yaw]=world.north.view(pin.name,pin.x,pin.z);
    assert.ok(Math.abs(Math.atan2(pin.x-x0,z0-pin.z)+yaw)<.001);
    const display=make();
    await display.ready;
    assert.equal(scene.children.length,1);
    const {tris,bytes,getReleased}=measure(scene);
    assert.ok(tris<19500&&bytes<=1.5e6);
    const {x,z,angle}=bipaPier,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const pt=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const deck=(u,v)=>display.surface.floor(...pt(u,v));
    const near=trees.filter(([a,b])=>Math.hypot(a-x,b-z)<140);
    let steps=0;
    function walk(way){
      let prev;
      for(let i=1;i<way.length;i++){
        const [u,v]=way[i-1],[a,b]=way[i];
        const n=Math.ceil(Math.hypot(u-a,v-b)/.064);
        for(let k=0;k<=n;k++){
          const [x,z]=pt(u+(a-u)*k/n,v+(b-v)*k/n);
          const y=display.surface.floor(x,z),h=y??surfaceAt(x,z);
          if(y==null)assert.notEqual(coverAt(x,z),3);
          assert.ok(!collider.push({x,z},.38,h+.65),'Bipa '+[x,z]);
          if(prev!=null)assert.ok(Math.abs(prev-h)<.195,'Bipa step '+[prev,h]);
          assert.ok(near.every(([a,b])=>Math.hypot(a-x,b-z)>.81));
          prev=h;steps++;
        }
      }
    }
    for(const d of [-.28,0,.28]){
      walk([[-18,d*2.3],[83.06,d*2.3]]);
      const way=[[-13.78,d],[69.25+d,d],[69.25+d,4.37+d],[57.64,4.37+d]];
      walk(way);
      walk(way.reverse());
      walk([[69.25+d,4.37+d],[73.981,4.37+d],[73.981,5.617]]);
    }
    assert.ok(deck(58,4.37)-deck(58,0)>2.3);
    for(const [u,v] of [[64,1.712],[63,7],[85,0],[10,-2]]){
      assert.equal(deck(u,v),undefined);
      assert.equal(coverAt(...pt(u,v)),3);
    }
    for(const [u,v] of [[34,.962],[83.513,0],[67.86,3.826],[60,6.12]]){
      const [x,z]=pt(u,v);
      assert.ok(collider.push({x,z},.38,deck(u,v)+.62),'Rail '+[u,v]);
    }
    display.dispose();display.dispose();
    assert.equal(deck(69,3),undefined);
    assert.equal(getReleased(),3);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const late=make();late.dispose();await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Bipa pier,',steps,'steps,',tris,'triangles,',bytes,'bytes');
  }
  // Ryonpho, from both sides of the lane through each pair of gates.
  {
    const create=(terrain=world.north.terrain)=>gardenWalls({T,scene,terrain,sites:[ryonphoGardens],collider});
    const display=create();
    await display.ready;
    assert.equal(scene.children.length,1);
    const {tris,bytes,getReleased}=measure(scene);
    const {geometry:g}=scene.children[0];
    assert.ok(tris<19500&&bytes<1.45e6);
    display.watch(()=>({k:'bare'}));
    const cut=g.drawRange.count;
    assert.ok(cut>0&&cut<g.index.count);
    display.watch(()=>({k:'summer'}));
    assert.equal(g.drawRange.count,g.index.count);
    assert.equal(gardens.length,20);
    assert.equal(collider.extra.length,base+110);
    const {x,z,angle}=ryonphoGardens,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const pt=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const hit=([x,z])=>collider.push({x,z},.377,surfaceAt(x,z)+.67);
    const near=trees.filter(([a,b])=>Math.hypot(x-a,z-b)<160);
    let steps=0,doors=0;
    function walk(path){
      let last;
      for(let j=1;j<path.length;j++){
        const [u,v]=path[j-1],[a,b]=path[j];
        const n=Math.max(1,Math.ceil(Math.hypot(u-a,v-b)/.127));
        for(let k=0;k<=n;k++){
          const p=pt(u+(a-u)*k/n,v+(b-v)*k/n),h=surfaceAt(...p);
          assert.ok(!hit(p),'Ryonpho lane '+p);
          assert.notEqual(coverAt(...p),3);
          assert.ok(near.every(([x,z])=>Math.hypot(p[0]-x,p[1]-z)>.77));
          if(last!=null)assert.ok(Math.abs(h-last)<.26,'Kerb '+p);
          last=h;steps++;
        }
      }
    }
    for(const [i,[a,e,rear,west,east,...feet]] of gardens.entries()){
      const [l,r]=lanes[i%lanes.length],[,,front]=rows[Math.floor(i/lanes.length)];
      doors+=feet.length;
      for(const [out,gate,u,side] of [[l-1.39,west,a,l],[r+1.39,east,e,r]]){
        assert.ok(hit(pt(side,gate-1.54))&&hit(pt(side,gate+1.54)));
        const start=[[out,gate],[u,gate]];
        for(const [x,v] of feet)walk([...start,[u,front],[x,front],[x,v]]);
        if(i!==16||side===r)walk([...start,[u,rear],[(a+e)/2,rear]]);
        for(const d of [-.48,.48])walk([[out,gate+d],[u,gate+d]]);
      }
    }
    assert.equal(doors,35);
    display.dispose();display.dispose();
    assert.equal(getReleased(),3);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const late=create();
    late.dispose();await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Ryonpho, 40 gates,',steps,'steps,',tris,'triangles,',bytes,'bytes');
  }
  // Follow the south side of Chongbong Street to the pin. Also
  // sample each approach from its own grade, including the uphill one.
  {
    const street=()=>avenue({T,scene,sites:[chongbongWalk],terrain:world.north.terrain,collider});
    const first=street();
    first.dispose();
    await first.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const view=street();
    await view.ready;
    const lights=scene.getObjectByName('KP Chongbong lamps');
    const birches=scene.getObjectByName('KP Chongbong birches');
    assert.equal(scene.children.length,2);
    assert.equal(lights.count,12);
    assert.equal(birches.count,20);
    assert.equal(collider.extra.length,base+32);
    const texture=birches.material.map.image;
    let triangles=0,memory=8+Math.ceil(texture.data.byteLength*4/3),disposed=0;
    assert.ok(birches.material.alphaTest>0);
    const mask=texture.data.filter((_,i)=>i%4===3);
    assert.ok(mask.includes(0)&&mask.includes(255));
    for(const obj of [lights,birches]){
      const g=obj.geometry;
      assert.ok(obj.isInstancedMesh && Number.isFinite(obj.boundingSphere.radius));
      for(const part of [obj,obj.material,g,obj.material.map||obj.material.emissiveMap]){
        part.addEventListener('dispose',()=>disposed++);
      }
      triangles+=g.index.count/3*obj.count;
      memory+=g.index.array.byteLength+obj.instanceMatrix.array.byteLength;
      for(const attr of Object.values(g.attributes)){
        memory+=attr.array.byteLength;
        assert.ok(attr.array.every(Number.isFinite));
      }
      for(let i=0;i<obj.count;i++){
        const {x,y,z}=new T.Vector3().setFromMatrixPosition(
          new T.Matrix4().fromArray(obj.instanceMatrix.array,i*16)).add(obj.position);
        assert.ok(Math.abs(heightAt(x,z)-y)<.008);
        assert.notEqual(coverAt(x,z),3);
        assert.ok(collider.push({x,z},.36,y+.59));
        assert.ok(trees.every(([a,b])=>Math.hypot(a-x,b-z)>3));
      }
    }
    assert.ok(triangles<=20000 && memory<91000);
    const pin=world.north.places.find(p=>p.name==='삼지연 청봉거리');
    assert.equal(pin?.en,'Chongbong Street, Samjiyon');
    assert.ok(Math.hypot(pin.x-118455.2,pin.z+469660.08)<.02);
    const [px,pz,yaw]=world.north.view(pin.name,pin.x,pin.z);
    assert.ok(Math.hypot(px-118378.7,pz+469672.47)<.02);
    assert.ok(Math.abs(yaw+99.2*Math.PI/180)<.001);
    const local=[...collider.byChunk.values()].flat();
    const clear=(x,z)=>{
      assert.notEqual(coverAt(x,z),3);
      assert.ok(!collider.push({x,z},.36,surfaceAt(x,z)+.47));
    };
    for(let j=0;j<=500;j++)for(const d of [-.72,0,.72])
      clear(px+(pin.x-px)*j/500+d*Math.cos(yaw),pz+(pin.z-pz)*j/500-d*Math.sin(yaw));
    for(const [x,z,h,n,u,v,degrees] of [
      [118445.16,-469604.95,40.5,288,118444.6,-469615.59,-170.86],
      [118447.62,-469710.84,31,288,118445.4,-469699.7,8.59],
      [118486.48,-469739.9,46.5,336,118484.3,-469727.84,8.88],
      [118529.06,-469689.55,12.5,81,118527.9,-469680.05,7.42],
      [118497.28,-469699.41,12.5,81,118495.95,-469689.95,8.28],
      [118419.92,-469708.04,12.5,81,118418.55,-469698.59,8.68],
      [118432.5,-469635.48,15.5,108,118433.7,-469643.3,-172.39],
      [118405.06,-469646.98,12.5,84,118406.5,-469655.34,-171.28],
      [118470.84,-469699.41,9.5,46,118469.85,-469692.39,7.49],
      [118556.55,-469692.56,6.5,23,118555.55,-469685.55,6.83],
      [118391.79,-469707.02,6.5,16,118390.1,-469700.84,13.66],
    ]){
      const building=local.find(b=>Math.hypot((b.x0+b.x1)/2-x,(b.z0+b.z1)/2-z)<.52);
      assert.equal(building?.win,n);
      assert.ok(Math.abs(building.top-heightAt(x,z)-h)<.24);
      if(h<16)assert.ok(building.ridge?.[4]>1);
      const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
      for(let i=0;i<120;i++)for(const d of [-.8,0,.8]){
        const l=.48+i*.08;
        clear(u+d*c-l*s,v+d*s+l*c);
      }
    }
    const {x,z,angle}=chongbongWalk;
    const t=angle*Math.PI/180;
    for(let j=-736;j<=752;j++)for(const v of [-10.16,-9.46,-8.65,8.65,9.46,10.16]){
      clear(x+j/8*Math.cos(t)-v*Math.sin(t),z+j/8*Math.sin(t)+v*Math.cos(t));
    }
    const lamp=lights.material.emissiveMap.image.data;
    const paint=birches.material.map.image.data;
    const summer=Array.from(paint);
    view.watch(()=>({k:'bare'}),21);
    assert.ok(birches.geometry.drawRange.count<birches.geometry.index.count);
    assert.ok(lamp[4]>lamp[6] && lamp[6]>0);
    view.watch(()=>({k:'autumn'}),9);
    assert.equal(lamp[4],0);
    assert.equal(birches.geometry.drawRange.count,birches.geometry.index.count);
    const center=(24*texture.width+26)*4;
    assert.ok(paint[center]>paint[center+1]);
    assert.deepEqual(paint.filter((_,i)=>i%4===3),mask);
    view.watch(()=>({k:'summer'}),15);
    assert.deepEqual(Array.from(paint),summer);
    view.dispose();
    view.dispose();
    assert.equal(disposed,8);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Chongbong, 12 lamps, 20 birch frames,',triangles,'triangles,',memory,'bytes');
  }
  // Enter Ryonpho from the road north of the mint house. Each
  // garden has a short path from a lane to the foot of the steps.
  {
    const pin=world.north.places.find(p=>p.name==='련포 농장마을');
    assert.equal(pin?.en,'Ryonpho Farm Village');
    assert.ok(Math.hypot(pin.x-48765.93,pin.z+248013.16)<.015);
    const [px,pz,yaw]=world.north.view(pin.name,pin.x,pin.z);
    assert.ok(Math.abs(Math.atan2(-Math.sin(yaw),Math.cos(yaw))-Math.atan2(pin.x-px,pz-pin.z))<.01);
    const rows=[
      [48729.3,-248006.2,14,[-69.089,7.839,0.001,-1]],
      [48765.99,-248006.3,9,[-33.866,8.406,0.001,-1],[-42.446,8.402,0.001,-1]],
      [48802.97,-248008.07,10,[4.251,8.048,0,-1],[-6.611,8.047,0,-1]],
      [48841.13,-248007.18,10,[36.979,9.369,0,-1]],
      [48872.12,-248005.74,6,[67.952,11.176,0,-1]],
      [48883.09,-248008.97,7,[79.901,8.253,0.002,-1]],
      [48730.64,-247986.34,14,[-77.854,38.56,-0.002,1],[-69.487,38.563,-0.001,1]],
      [48767.18,-247985.13,14,[-41.806,40.629,-0.001,1],[-34.421,38.489,-0.282,0.96]],
      [48804.12,-247985.94,15,[-3.992,42.048,0,1],[3.727,39.396,-0.001,1]],
      [48841.55,-247985.69,13,[35.4,40.24,0,1],[38.758,40.239,0,1]],
      [48879.09,-247988.03,12,[71.622,38.737,-0.001,1],[78.749,36.664,-0.001,1]],
      [48729.63,-247959.55,12,[-69.71,54.257,0.001,-1],[-80.593,54.255,0.001,-1]],
      [48767.23,-247961.34,13,[-35.589,54.292,0.001,-1],[-39.327,54.289,0.001,-1]],
      [48805.73,-247960.36,8,[2.337,54.732,0.001,-1]],
      [48842.85,-247961.18,12,[43.113,54.764,0.002,-1]],
      [48878.25,-247962.6,12,[77.19,54.836,-0.001,-1],[69.85,54.84,-0.001,-1]],
      [48729.95,-247938.79,11,[-77.018,84.962,0,1],[-72.964,84.964,0,1]],
      [48766.78,-247939.44,12,[-42.777,85.088,0,1],[-33.577,85.09,0,1]],
      [48804.59,-247938.01,12,[-2.826,87.892,0.001,1],[2.114,87.889,0.001,1]],
      [48841.52,-247939.81,8,[33.227,86.12,0,1],[40.107,86.12,0,1]],
      [48878.3,-247940.03,17,[66.86,86.481,-0.001,1]],
    ];
    const local=[...collider.byChunk.values()].flat();
    const clear=(x,z)=>{
      assert.notEqual(coverAt(x,z),3);
      assert.ok(!collider.push({x,z},.376,surfaceAt(x,z)+.68));
    };
    clear(px,pz);
    for(const [x,z,windows,...doors] of rows){
      const h=local.find(o=>Math.hypot((o.x0+o.x1)/2-x,(o.z0+o.z1)/2-z)<.29);
      assert.equal(h?.win,windows);
      for(const [u,v,nx,nz] of doors)for(const du of [-.41,0,.41]){
        for(let d=.59;d<1.708;d+=.088){
          const a=u+d*nx+du*nz,b=v+d*nz-du*nx;
          clear(48804+.99993163*a+.01169344*b,-248020.42+.99993163*b-.01169344*a);
        }
      }
    }
  }
  // Check the four pairs from the deployed page. A road
  // reaches the steps on only some houses. Keep both aprons passable.
  {
    const pin=world.north.places.find(p=>p.name==='중평 농장마을');
    assert.equal(pin?.en,'Jungphyong Farm Village');
    assert.ok(Math.hypot(pin.x-232759.48,pin.z+443531.02)<.02);
    const [px,pz,yaw]=world.north.view(pin.name,pin.x,pin.z);
    assert.ok(Math.abs(Math.atan2(-Math.sin(yaw),Math.cos(yaw))-Math.atan2(pin.x-px,pz-pin.z))<.01);
    const clear=(x,z)=>{
      assert.notEqual(coverAt(x,z),3);
      assert.ok(!collider.push({x,z},.376,surfaceAt(x,z)+.75));
    };
    clear(px,pz);
    const local=[...collider.byChunk.values()].flat();
    const find=(x,z)=>local.find(h=>Math.hypot((h.x0+h.x1)/2-x,(h.z0+h.z1)/2-z)<.56);
    for(const [x,z] of [[232734,-443520],[232760,-443523],[232775,-443388],[232744.34,-443426.4],
                         [232764,-443482],[232738,-443479],[232748.5,-443385],[232770,-443428.5]]){
      const h=find(x,z);
      assert.equal(h?.win,14);
      assert.equal(h.ridge[4],1.83);
      const cx=(h.x0+h.x1)/2,cz=(h.z0+h.z1)/2;
      for(const u of [.542,1.262,1.982])for(let v=7.99;v<19;v+=.1)
        clear(cx+.9983*u-.0583*v,cz-.0583*u-.9983*v);
    }
    const round=find(232698.31,-443489.75);
    assert.equal(round?.pts.length,28);
    assert.ok(Math.abs(round.top-heightAt(232698.31,-443489.75)-8.5)<.02);
    for(const s of [-1,1])for(let v=13.706;v<26;v+=.1)clear(232698.31,-443489.75+s*v);
  }
  // Start between the farm service road and a workroom. Check the
  // uploaded page and all the adjoining roof spans.
  for(const [name,en,x,z,bearing] of [
    ['중평남새온실농장','Jungphyong Vegetable Greenhouse Farm',234292.11,-442374.66,127.69],
    ['련포온실농장','Ryonpho Greenhouse Farm',48218.16,-247048.16,24.52],
  ]){
    const pin=world.north.places.find(p=>p.name===name);
    assert.equal(pin?.en,en);
    assert.ok(Math.hypot(pin.x-x,pin.z-z)<.01);
    const [px,pz,yaw]=world.north.view(name,x,z);
    assert.notEqual(coverAt(px,pz),3);
    assert.ok(!collider.push({x:px,z:pz},.4,surfaceAt(px,pz)+.81));
    assert.ok(Math.abs(Math.atan2(-Math.sin(yaw),Math.cos(yaw))-Math.atan2(x-px,pz-z))<.12);
    const r=bearing*Math.PI/180,nx=-Math.sin(r),nz=Math.cos(r);
    const houses=[...collider.byChunk.values()].flat();
    const near=(h,d)=>Math.hypot((h.x0+h.x1)/2-x+d*nx,(h.z0+h.z1)/2-z+d*nz);
    const room=houses.find(h=>near(h,3.5)<1);
    assert.equal(room?.k,6);
    assert.equal(room.win,0);
    // Count the whole hall, across the fronts at 8 m intervals.
    const spans=houses.filter(h=>{
      if(!h.ridge?.[7])return false;
      const a=(h.x0+h.x1)/2-x,b=(h.z0+h.z1)/2-z;
      return Math.abs(a*nz-b*nx)<8 && Math.abs(a*nx+b*nz+113)<105;
    });
    assert.equal(spans.length,25);
    assert(spans.every(h=>h.ridge[5]>3.8 && h.ridge[5]<4.4));
  }
  assert.equal(kioskSites.length,7);
  for(const p of kioskSites){
    const {x,z,angle,y}=p,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(a,b)=>({x:x+c*a-s*b,z:z+s*a+c*b});
    assert.ok(world.north.blocked(x,z));
    for(const u of [-1.95,0,1.95])for(const v of [-1.23,0,1.23]){
      const point=at(u,v);
      assert.ok(Math.abs(surfaceAt(point.x,point.z)-y)<.14);
      assert.notEqual(coverAt(point.x,point.z),3);
      assert.ok(!collider.push(point,.15,y+1));
    }
    for(const [a,b] of trees)assert.ok(Math.hypot(a-x,b-z)>2.6);
    const sites=kioskSites.filter(q=>Math.hypot(x-q.x,z-q.z)<696);
    assert.ok(sites.length<=2);
    const stand=createScenery({T,scene,collider,sites});
    assert.equal(scene.children.length,sites.length);
    assert.equal(collider.extra.length,base+sites.length);
    assert.ok(collider.push(at(0,1.19),.33,y+1));
    for(let i=-2;i<=2;i+=.25)assert.ok(!collider.push(at(i,2.2),.33,y+1));
    const {tris,bytes,getReleased}=measure(scene);
    most=Math.max(most,tris);
    largest=Math.max(largest,bytes);
    stand.dispose();
    stand.dispose();
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    assert.equal(getReleased(),sites.length+2);
    assert.ok(!collider.push(at(0,1.19),.33,y+1));
  }
  assert.ok(most<20000 && largest<2000000);
  console.log('KP kiosks',kioskSites.length,'positions, max',most,'triangles,',largest,'geometry and texture bytes');
  most=largest=0;
  // Stand on either side and test the entire width against the real paths,
  // other objects, bench positions, and the streamed street collision mesh.
  assert.equal(posterSites.length,12);
  assert.equal(posterSites.filter(p=>p.art<4).length,7);
  assert.equal(new Set(posterSites.map(p=>p.art)).size,8);
  const seats=JSON.parse(inflateRawSync(read('north/park-seats.bin')));
  for(const p of posterSites){
    const {x,z,angle,y}=p,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(a,b)=>({x:x+c*a-s*b,z:z+s*a+c*b});
    for(const [a,b] of seats)assert.ok(Math.hypot(a/100-x,b/100-z)>3.6);
    for(const [a,b] of trees)assert.ok(Math.hypot(a-x,b-z)>2.1);
    for(let i=-6;i<=6;i++)for(let j=-3;j<=3;j++){
      const q=at(i*.28,j*.16);
      assert.ok(Math.abs(surfaceAt(q.x,q.z)-y)<.07);
      assert.ok(collider.roadAt(q.x,q.z,Infinity)<-1e4);
      assert.ok(!world.north.blocked(q.x,q.z,.8));
      assert.ok(!collider.push(q,.26,y+.58));
    }
    const sites=posterSites.filter(q=>Math.hypot(x-q.x,z-q.z)<696);
    assert.ok(sites.length<=5 && sites.every(q=>(q.art<4)===(p.art<4)));
    const stand=posters({T,scene,collider,sites});
    await stand.ready;
    assert.equal(scene.children.length,1);
    assert.equal(collider.extra.length,base+sites.length);
    const mesh=scene.children[0],{geometry,material}=mesh;
    assert.equal(mesh.name,'KP street posters');
    assert.ok(geometry.boundingSphere.containsPoint(new T.Vector3(x-mesh.position.x,y+1.3,z-mesh.position.z)));
    for(const d of [-1,1]){
      assert.ok(collider.push(at(0,d*.3),.32,y+1));
      for(let j=-6;j<=6;j++)assert.ok(!collider.push(at(j*.27,d*1.2),.32,y+1));
    }
    const {tris,bytes,getReleased}=measure(scene);
    most=Math.max(most,tris);
    largest=Math.max(largest,bytes);
    assert.equal(material.map.image.width,512);
    assert.equal(material.map.image.height,512);
    stand.dispose();
    stand.dispose();
    assert.equal(getReleased(),3);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    assert.ok(!collider.push(at(0,.3),.32,y+1));
  }
  assert.ok(most<=2500 && largest<1600000);
  assert.equal(museumPlan.length,1);
  for(const p of museumPlan){
    const {x,z,y,angle}=p,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const at=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v});
    assert.ok(Math.abs(x-(126.571295-manifest.origin.lon)*manifest.origin.kx)<.001);
    assert.ok(Math.abs(z-(manifest.origin.lat-37.9906143)*manifest.origin.kz)<.001);
    // Check both feet across the steep verge and the approach from the path.
    for(const u of [-1.18,-.88,0,.88,1.18])for(const v of [-.342,0,.342]){
      const a=at(u,v);
      assert.ok(collider.roadAt(a.x,a.z,Infinity)<-1e4);
      const floor=surfaceAt(a.x,a.z);
      assert.ok(floor>y-.17 && floor<y+.17);
      assert.ok(!collider.push(a,.12,floor+1));
    }
    for(const [a,b] of trees)assert.ok(Math.hypot(a-x,b-z)>1.8);
    const q=at(0,3.55);
    assert.ok(collider.roadAt(q.x,q.z,Infinity)>y-.24);
    const plan=guide({T,scene,collider,sites:[p]});
    await plan.ready;
    const mesh=scene.getObjectByName('KP Koryo Museum plan');
    const {tris,bytes,getReleased}=measure(scene);
    assert.equal(scene.children.length,1);
    assert.ok(tris<=7600 && bytes<2000000);
    assert.equal(collider.extra.length,base+1);
    for(let i=-17;i<=17;i++){
      assert.ok(!collider.push(at(i/10,1.08),.34,y+.79));
      assert.ok(!collider.push(at(i/10,-1.04),.34,y+.79));
    }
    for(const u of [-1.1,0,1.1])assert.ok(collider.push(at(u,.52),.32,y+.79));
    mesh.updateMatrixWorld();
    const hit=(u,h)=>{
      const a=at(u,1);
      return new T.Raycaster(new T.Vector3(a.x,y+h,a.z),new T.Vector3(s,0,-c))
        .intersectObject(mesh)[0];
    };
    // A recessed panel in the foot and the complete painted rectangle.
    assert.ok(hit(0,.17).distance>hit(.92,.17).distance+.14);
    for(const u of [-.76,.76])for(const h of [.69,2.72]){
      const {uv}=hit(u,h);
      assert.ok(Math.abs(uv.x*512-(202+u*396/1.548))<.02);
      assert.ok(Math.abs(uv.y*544-(272+(h-1.704)*528/2.064))<.02);
    }
    for(let i=-4;i<=4;i++)assert.ok(hit(i*.25,3.024+.036*(i*.25/1.12)**4).distance<.36);
    console.log('Koryo Museum map',tris,'triangles,',bytes,'bytes');
    plan.dispose();
    plan.dispose();
    assert.equal(getReleased(),3);
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    assert.ok(!collider.push(at(0,.52),.32,y+.79));
  }
  assert.equal(postBoxes.length,4);
  assert.equal(postBoxes.filter(p=>p.museum).length,1);
  assert.equal(postBoxes.filter(p=>p.stand).length,2);
  for(const p of postBoxes){
    const {x,z,angle,y}=p,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const at=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v});
    // The 172 m request and 250 m retention circles never overlap.
    for(const q of postBoxes)if(q!==p)assert.ok(Math.hypot(q.x-x,q.z-z)>500);
    for(const u of [-.29,0,.29])for(const v of [0,.2,.415]){
      const q=at(u,v);
      assert.ok(collider.roadAt(q.x,q.z,Infinity)<-1e4);
      assert.notEqual(coverAt(q.x,q.z),3);
      assert.ok(Math.abs(surfaceAt(q.x,q.z)+(p.museum ? .128 : 0)-y)<.023);
    }
    // Rebuild the short walls that appear only when the civic props
    // arrive. At Saesallim an apartment fence cuts across the old spot.
    const tx=Math.floor(x/500),tz=Math.floor(z/500);
    const coll=(collider.byChunk.get(tx+','+tz)||[]).filter(b=>
      b.x0<x+4 && b.x1>x-4 && b.z0<z+4 && b.z1>z-4);
    const props=placeCivic({coll,own:roadsOfChunk(tx,tz),H:heightAt});
    const walls=props.filter(q=>q.sc&&Math.hypot(q.x-x,q.z-z)<7).map(q=>q.sc);
    collider.addExtra(walls);
    if(p===postBoxes[1])assert.ok(collider.push(at(0,-.44),.08,y+.75));
    if(p.stand)for(const u of [-.31,0,.31])assert.ok(!collider.push(at(u,-.064),.05,y+.75));
    const current=base+walls.length;
    if(!p.stand && !p.museum)assert.ok(collider.push(at(0,0),.08,y+.75));
    assert.ok(!collider.push(at(0,.53),.31,y+.77));
    const box=mail({T,scene,collider,sites:[p]});
    await box.ready;
    const model=scene.getObjectByName('KP post boxes');
    const {tris,bytes,getReleased}=measure(scene,false);
    assert.equal(scene.children.length,1);
    assert.ok(tris<1100 && bytes<65000);
    assert.equal(collider.extra.length,current+1);
    assert.ok(collider.push(at(0,.53),.31,y+.77));
    // A letter can pass the .22 m slit. Either side of it is enamel.
    const probe=(u,h)=>{
      const q=at(u,.51);
      const ray=new T.Raycaster(new T.Vector3(q.x,y+h,q.z),
        new T.Vector3(s,0,-c));
      return .51-ray.intersectObject(model)[0].distance;
    };
    model.updateMatrixWorld();
    const slot=probe(0,1.406);
    assert.ok(Math.abs(slot-.352)<.001);
    for(const u of [-.16,.16])assert.ok(probe(u,1.406)>slot+.003);
    for(let i=-14;i<=14;i++)assert.ok(!collider.push(at(i/10,1.05),.33,y+.77));
    console.log('Pyongyang post box',tris,'triangles,',bytes,'bytes');
    box.dispose();
    box.dispose();
    assert.equal(getReleased(),2);
    assert.equal(collider.extra.length,current);
    collider.removeExtra(walls);
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    assert.ok(!collider.push(at(0,.53),.31,y+.77));
  }
  // Each wheel channel and the two aisles are in the same sloping
  // frame as the slab. Test the full footprint against the game terrain.
  assert.equal(cycleLots.length,2);
  assert.ok(Math.hypot(cycleLots[0].x-cycleLots[1].x,cycleLots[0].z-cycleLots[1].z)>696);
  for(const p of cycleLots){
    const {x,z,y,angle,dx,dz,covered}=p,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v});
    const level=(u,v)=>y+u*dx+v*dz;
    const half=covered?21.11:2.935,deep=covered?4.545:2.145;
    for(let i=-48;i<=48;i++)for(let j=-12;j<=12;j++){
      const u=half*i/48,v=deep*j/12,q=at(u,v);
      const rise=level(u,v)+.036-surfaceAt(q.x,q.z);
      assert.ok(rise>.004 && rise<.096,'Parking floor '+[u,v,rise]);
      assert.notEqual(coverAt(q.x,q.z),3);
      assert.ok(collider.roadAt(q.x,q.z,Infinity)<-1e4);
      assert.ok(!collider.push(q,.35,level(u,v)+.5));
    }
    const lot=parking({T,scene,collider,sites:[p]});
    await lot.ready;
    const body=scene.getObjectByName('KP cycle parking'),bikes=scene.getObjectByName('KP parked bicycles');
    assert.equal(scene.children.length,1);
    assert.ok(bikes.isInstancedMesh && bikes.parent===body && body.children.length===1);
    assert.equal(bikes.count,covered?8:2);
    scene.updateMatrixWorld();
    for(let i=0;i<bikes.count;i++){
      const m=new T.Matrix4();
      bikes.getMatrixAt(i,m);
      const u=m.elements[12],v=m.elements[14];
      const q=at(u,v),pos=new T.Vector3(0,0,0).applyMatrix4(m).applyMatrix4(bikes.matrixWorld);
      assert.ok(Math.hypot(pos.x-q.x,pos.y-level(u,v),pos.z-q.z)<.001,'Unseated rack');
      assert.ok(collider.push(q,.3,pos.y+.62));
    }
    for(const offset of [-.78,0,.78]){
      for(let u=-half;u<half;u+=.11){
        const v=covered?offset:1.21+offset*.6;
        assert.ok(!collider.push(at(u,v),.35,level(u,v)+.6),'Long aisle '+[u,v]);
      }
      if(covered)for(let v=-6;v<=6;v+=.09){
        assert.ok(!collider.push(at(offset,v),.35,level(offset,v)+.6),'Cross aisle '+[offset,v]);
      }
    }
    const {tris,bytes,getReleased}=measure(scene,false);
    assert.ok(tris<20000 && bytes<400000);
    console.log('Rajin parking',3*bikes.count,'bicycles,',tris,'triangles,',bytes,'bytes');
    lot.dispose();
    lot.dispose();
    assert.equal(getReleased(),4);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
  }
  // Chimchon shares the train's warning state and traffic stop points.
  // The deployed page is the authority for the track axis and slot.
  {
    const {x,z,angle}=chimchon,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const point=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v});
    const label='침촌리 철길건널목';
    const place=world.north.places.find(p=>p.name===label);
    assert.equal(place?.en,'Chimchon-ri Railway Crossing');
    assert.ok(Math.hypot(place.x-x,place.z-z)<.05);
    const [px,pz,yaw]=world.north.view(label,place.x,place.z);
    const west=point(-21.8,-6.57);
    assert.ok(Math.hypot(px-west.x,pz-west.z)<.03);
    const walk=surfaceAt(px,pz);
    assert.ok(walk-heightAt(px,pz)>.2);
    assert.ok(!collider.push({x:px,z:pz},.55,walk));
    assert.ok(Math.abs(yaw+134.22*Math.PI/180)<.001);
    const tracks=(await world.north.rail('-7_-8')).t.filter(([,p])=>p.crossing);
    assert.equal(tracks.length,1);
    const [[cls,p]]=tracks;
    assert.equal(cls,0);
    const pos=[];
    for(let i=0,X=0,Z=0;i<p.length;i+=3){
      X+=p[i];Z+=p[i+1];pos.push([X/10,Z/10]);
    }
    const k=pos.findIndex(([u,v])=>Math.hypot(u-x,v-z)<.05);
    assert.ok(k>0&&k+1<pos.length);
    const cx=createCrossings({THREE:T,scene:new T.Scene()});
    scene.userData.trainsApi=()=>({crossings:cx});
    const display=hut({T,scene,collider,sites:[chimchon]});
    await display.ready;
    const mesh=scene.getObjectByName('KP Chimchon hut');
    const {position,normal}=mesh.geometry.attributes;
    const {tris,bytes,getReleased}=measure(scene,false);
    assert.ok(tris<9800&&bytes<760000);
    const bulbs=mesh.material.emissiveMap;
    let dropped=0;
    bulbs.addEventListener('dispose',()=>dropped++);
    const open=position.array.slice(),normals=normal.array.slice();
    // Check the actual ends of both moving arms against the lanes.
    function tips(high){
      const sides=new Set();
      for(let i=0;i<position.count;i++){
        const X=position.getX(i),Y=position.getY(i),Z=position.getZ(i);
        const u=c*X+s*Z,v=c*Z-s*X;
        if(Math.abs(Math.abs(u)-10.53)>.075)continue;
        if(high?Y>13.8&&Math.abs(v)>5.4:
           Math.abs(v)<.09&&Y>8.04&&Y<8.48&&open[i*3+1]>13.8)sides.add(Math.sign(u));
      }
      assert.equal(sides.size,2);
    }
    tips(true);
    for(const [u,v] of [[-14.24,11.72],[12.28,-6.09],[-12.28,6.09],[10.81,-5.87],[-10.81,5.87]]){
      assert.ok(collider.push(point(u,v),.13,7.9));
    }
    // Follow all four treads to the door. The +v side is
    // the entrance, while the former mirrored footprint stays clear.
    const byDoor=(u,v=.644)=>point(-14.24+u,11.72+v);
    for(const offset of [-.24,0,.24]){
      const heights=[];
      for(const u of [3.82,3.584,3.286,2.988,2.69,2.46]){
        const q=byDoor(u,.644+offset);
        const h=display.surface.floor(q.x,q.z)??surfaceAt(q.x,q.z);
        assert.ok(!collider.push(q,.35,h+.5));
        heights.push(h);
      }
      for(let i=1;i<5;i++){
        const step=heights[i]-heights[i-1];
        assert.ok(step>.15&&step<.21);
      }
      assert.ok(Math.abs(heights[5]-7.458)<.001);
      assert.equal(heights[4],heights[5]);
    }
    assert.ok(collider.push(byDoor(2.34),.35,7.958));
    const openGround=byDoor(3.23,-.644);
    assert.equal(display.surface.floor(openGround.x,openGround.z),undefined);
    assert.ok(!collider.push(openGround,.35,7.26));
    for(const side of [-1,1])for(let i=-60;i<=60;i++){
      const q=point(i*.24,side*3.1);
      assert.ok(!collider.push(q,1.06,7.76));
      const rise=display.surface.floor(q.x,q.z);
      if(rise!=null)assert.ok(Math.abs(rise-surfaceAt(q.x,q.z))<.215);
    }
    for(const step of [5,10]){
      const pts=[],D=[],gates=[];
      let dist=0;
      for(let i=k-1;i<=k;i++){
        const [u,v]=pos[i],dx=pos[i+1][0]-u,dz=pos[i+1][1]-v;
        const len=Math.hypot(dx,dz),n=Math.ceil(len/step);
        for(let j=i===k?1:0;j<=n;j++){
          const X=u+dx*j/n,Z=v+dz*j/n;
          pts.push([X,Z,heightAt(X,Z)+.25,0,dist+len*j/n]);D.push(dist+len*j/n);
        }
        dist+=len;
      }
      const unmodified=structuredClone(pts);
      p.crossing(pts,gates,x+1351,z);
      assert.deepEqual(pts,unmodified);
      assert.equal(gates.length,0);
      p.crossing(pts,gates,x,z);
      assert.equal(gates.length,1);
      assert.equal(gates[0].posts.length,0);
      assert.equal(gates[0].p.length,4);
      const center=pts.findIndex(q=>q[0]===x&&q[1]===z);
      assert.equal(pts[center][8],2);
      for(let i=0;i<pts.length-1;i++){
        const [u,v,h]=pts[i],b=pts[i+1];
        assert.ok(Math.abs(h-b[2])/(D[i+1]-D[i])<.045);
        for(let j=0;j<24;j++){
          const f=j/24,X=u+(b[0]-u)*f,Z=v+(b[1]-v)*f;
          const slab=display.surface.floor(X,Z);
          if(slab==null)continue;
          const rail=h+.47+(b[2]-h)*f;
          assert.ok(rail-slab>.017&&rail-slab<.033);
          assert.ok(rail>surfaceAt(X,Z));
        }
      }
      const r={pts,D,L:dist},runs=[r];
      for(const dir of [1,-1]){
        const at=dir===1?D[center]:dist-D[center];
        const t={r,dir,u:at+58,v:17,len:111.42};
        // Direct travel can first load this road while a carriage is
        // already across it, or with just two seconds to spare.
        cx.set([]);cx.set(gates);
        cx.update(.016,[t],runs);display.watch(12);
        assert.equal(cx.list[0].a,1,'arrival during a passing train');
        tips(false);
        assert.equal(cx.shut().length,4);
        cx.set([]);cx.set(gates);
        t.u=at-2*t.v;
        cx.update(.016,[t],runs);
        assert.ok(cx.list[0].a>=2/3&&cx.list[0].a<.68);
        cx.set([]);t.u=at-700;
        cx.set(gates);cx.update(.01,[t],runs);display.watch(12);
        assert.equal(cx.open().length,4);assert.equal(cx.shut().length,0);
        assert.deepEqual(position.array,open);
        assert.ok(!bulbs.image.data.some(Boolean));
        t.u=at-169;
        for(let j=0;j<62;j++)cx.update(.1,[t],runs);
        display.watch(12);
        assert.equal(cx.list[0].a,1);
        assert.equal(cx.shut().length,4);assert.equal(cx.open().length,0);
        assert.ok(bulbs.image.data[4]||bulbs.image.data[8]);
        tips(false);
        assert.equal(cx.booms.count,0);
        assert.equal(cx.lamps.count,0);
        // Rebuilding the same piece under a passing train must not
        // lift the barriers, even if a later update reverses the arm.
        cx.set(gates);
        t.u=at+t.len-1;
        cx.update(.1,[t],runs);display.watch(22);
        assert.ok(bulbs.image.data[12]);
        assert.equal(cx.shut().length,4);
        t.u=at+t.len+8;
        cx.update(2,[t],runs);display.watch(22);
        assert.ok(cx.list[0].a>.2&&cx.list[0].a<1);
        for(let j=0;j<48;j++)cx.update(.1,[t],runs);
        display.watch(12);
        assert.deepEqual(position.array,open);
        assert.deepEqual(normal.array,normals);
        assert.equal(cx.open().length,4);
      }
    }
    tips(true);
    display.dispose();display.dispose();
    const media=globalThis.matchMedia;
    try{
      globalThis.matchMedia=()=>({matches:true});
      cx.list[0].on=true;
      const still=hut({T,scene,collider,sites:[chimchon]});
      await still.ready;
      still.watch(12);
      const pixels=scene.getObjectByName('KP Chimchon hut').material.emissiveMap.image.data;
      assert.equal(pixels[4],255);
      assert.equal(pixels[8],255);
      still.dispose();
    }finally{
      if(media===undefined)delete globalThis.matchMedia;
      else globalThis.matchMedia=media;
    }
    cx.dispose();
    delete scene.userData.trainsApi;
    assert.equal(dropped,1);assert.equal(getReleased(),2);
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
    console.log('[PASS] Chimchon crossing',tris,'triangles',bytes+64,'bytes, both directions, road, light and cleanup');
  }
  // The irrigation follows the real packed slope across a chunk seam.
  // It can finish loading after the player returns to the station.
  {
    const {x,z}=chimchon;
    const create=(terrain=world.north.terrain)=>furrows({T,scene,terrain,sites:[chimchon]});
    const display=create();
    await display.ready;
    const mesh=scene.getObjectByName('KP Chimchon irrigation');
    assert.equal(scene.children.length,1);
    const {tris,bytes,getReleased}=measure(scene);
    assert.ok(tris<15000&&bytes<1080000);
    const {geometry:g,material:{map}}=mesh;
    const {position:p,uv}=g.attributes;
    let field=0,dry=0;
    for(let i=0;i<p.count;++i){
      const dx=p.getX(i),dz=p.getZ(i),X=x+dx,Z=z+dz;
      assert.ok(Math.abs(.7565*dx+.654*dz)>7);
      assert.ok(!Number.isFinite(collider.roadAt(X,Z)));
      if(uv.getX(i)>.02&&uv.getX(i)<.48){
        assert.ok(Math.abs(p.getY(i)-heightAt(X,Z)-.105)<.003);
        if(coverAt(X,Z)===11)dry++;
        field++;
      }
    }
    assert.ok(field>1000&&dry/field>.95);
    for(const [dx,dz] of [[-8.723,-20.932],[28.43,33.03]]){
      const y=display.surface.floor(x+dx,z+dz);
      assert.ok(Math.abs(y-heightAt(x+dx,z+dz)-.369)<.01);
    }
    assert.equal(display.surface.floor(x,z),undefined);
    const pixels=map.image.data.slice(),summer=g.drawRange.count;
    assert.equal(summer,tris*3);
    const cold=()=>({k:'bare'});
    display.watch(cold);
    assert.notDeepEqual(map.image.data,pixels);
    assert.ok(g.drawRange.count<summer*.8&&g.drawRange.count%3===0);
    const stamp=map.version;
    display.watch(cold);
    assert.equal(map.version,stamp);
    display.watch(()=>({k:'spring'}));
    assert.notDeepEqual(map.image.data,pixels);
    display.watch(()=>({k:'autumn'}));
    assert.equal(g.drawRange.count,summer);
    assert.notDeepEqual(map.image.data,pixels);
    display.watch(()=>({k:'summer'}));
    assert.deepEqual(map.image.data,pixels);
    display.dispose();display.dispose();
    assert.equal(getReleased(),3);
    assert.equal(display.surface.floor(x+28.43,z+33.03),undefined);
    let finish;
    const late=create(()=>new Promise(resolve=>{finish=resolve;}));
    late.dispose();finish(null);await late.ready;
    assert.equal(scene.children.length,0);
    console.log('[PASS] Chimchon irrigation',tris,'triangles',bytes,'bytes,',dry,'of',field,'crop corners on farmland');
  }
  // Look into the pens from the lane. Check the actual shelter,
  // walkway and cross path through the perforated fence in the same tile.
  {
    const {x,z,angle}=stockyard,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const at=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v});
    const create=(terrain=world.north.terrain)=>yard({T,scene,collider,terrain,sites:[stockyard]});
    const hit=(u,v)=>{
      const p=at(u,v);
      return !!collider.push(p,.24,heightAt(p.x,p.z)+1);
    };
    assert.ok(hit(18,3.8));
    assert.ok(!hit(18,7.98));
    const media=globalThis.matchMedia,steady={matches:false};
    let display;
    try{
      globalThis.matchMedia=()=>steady;
      display=create();
      await display.ready;
    }finally{
      if(media===undefined)delete globalThis.matchMedia;
      else globalThis.matchMedia=media;
    }
    assert.equal(scene.children.length,2);
    assert.equal(collider.extra.length,base+4);
    for(let u=-21;u<=21;u+=3){
      assert.ok(hit(u,8));
      assert.ok(!hit(u,8.75)&&!hit(u,11.7)&&!hit(u,14.99));
    }
    assert.ok(!hit(3.2,15.75)&&hit(-5,15.75)&&hit(8,15.75));
    const wall=scene.getObjectByName('KP Gyenam pens');
    const pigs=scene.getObjectByName('KP Gyenam piglets');
    const g=wall.geometry,model=pigs.geometry;
    assert.equal(pigs.count,19);
    const tris=(g.index.count+model.index.count*pigs.count)/3;
    let bytes=Math.ceil(wall.material.map.image.data.byteLength*4/3);
    const buffers=b=>[b.index,...Object.values(b.attributes),...Object.values(b.morphAttributes).flat()];
    for(const buf of [...buffers(g),...buffers(model),pigs.instanceMatrix,pigs.instanceColor]){
      assert.ok(buf.array.every(Number.isFinite));
      bytes+=buf.array.byteLength;
    }
    bytes+=pigs.morphTexture.image.data.byteLength;
    assert.ok(tris<20000&&bytes<1120000);
    assert.equal(g.drawRange.count,g.index.count);
    display.watch(()=>({k:'bare'}));
    assert.ok(g.drawRange.count<.7*g.index.count&&g.drawRange.count%3===0);
    display.watch(()=>({k:'autumn'}));
    assert.equal(g.drawRange.count,g.index.count);
    const here=at(17,9),uv=g.attributes.uv.array.slice();
    display.frame(500,here,12);
    assert.ok(pigs.visible);
    assert.notDeepEqual(g.attributes.uv.array,uv);
    const mt=pigs.morphTexture;
    const start=mt.image.data.slice();
    display.frame(1220,here,12);
    assert.notDeepEqual(mt.image.data,start);
    steady.matches=true;
    display.frame(2300,here,12);
    const stamp=mt.version;
    display.frame(5400,here,12);
    assert.equal(mt.version,stamp);
    // The lowest vertex of each cloven hoof stays fixed through all
    // poses, even at the nose's lowest point.
    const points=model.attributes.position,delta=model.morphAttributes.position;
    let feet=0,nose=Infinity;
    for(let i=0;i<points.count;i++){
      if(points.getX(i)>.55)nose=Math.min(nose,points.getY(i)+delta[0].getY(i));
      if(points.getY(i)>.001)continue;
      feet++;
      for(const p of delta)assert.ok(Math.hypot(p.getX(i),p.getY(i),p.getZ(i))<1e-6);
    }
    assert.equal(feet,32);
    assert.ok(nose>=0&&nose<.07);
    display.frame(6300,here,18.5);
    assert.ok(!pigs.visible&&wall.visible);
    assert.deepEqual(g.attributes.uv.array,uv);
    display.frame(7100,here,7);
    assert.ok(pigs.visible);
    display.frame(8100,at(162,10),13);
    assert.ok(!pigs.visible);
    let dropped=0;
    for(const item of [wall.material.map,mt,wall.material,pigs.material,g,model,pigs])
      item.addEventListener('dispose',()=>dropped++);
    display.dispose();display.dispose();
    assert.equal(dropped,7);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    assert.ok(!hit(18,7.98)&&!hit(8,15.75));
    let finish;
    const late=create(()=>new Promise(resolve=>{finish=resolve;}));
    late.dispose();finish(null);await late.ready;
    assert.equal(scene.children.length,0);
    console.log('[PASS] Gyenam yard',tris,'triangles',bytes,'bytes, foot contact, lane, weathering, reduced motion, release');
  }
  {
    const create=(terrain=world.north.terrain)=>beds({T,scene,terrain,sites:[kitchenGardens],collider});
    const display=create();
    await display.ready;
    assert.equal(scene.children.length,1);
    const {tris,bytes,getReleased}=measure(scene);
    const {geometry,material}=scene.children[0];
    assert.ok(tris<=20000&&bytes<1.55e6);
    assert.ok(material.map.version>0&&material.alphaTest>0);
    const at=k=>display.watch(()=>({k}));
    at('bare');
    const cut=geometry.drawRange.count;
    assert.ok(cut>0&&cut<geometry.index.count);
    at('spring');assert.equal(geometry.drawRange.count,cut);
    at('summer');assert.equal(geometry.drawRange.count,geometry.index.count);
    assert.equal(plots.length,29);
    assert.equal(collider.extra.length,base+6*plots.length);
    for(const [id,x,z,angle,h,d,right=6.21] of plots){
      const t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
      const point=(u,v)=>[x-100000+c*u-s*(h+v),z-157800+s*u+c*(h+v)];
      const hit=(u,v,r=.35)=>{
        const [x,z]=point(u,v);
        return collider.push({x,z},r,heightAt(x,z)+.42);
      };
      assert.ok(hit(-1,-1),'House behind plot '+id);
      assert.ok(hit(-4.99,d)&&hit(right*.46,d),'Fence '+id);
      assert.ok(hit(-6.21,d/2)&&hit(right,d/2),'Return '+id);
      // Leave room for the steps, the opened gates and the tree outside
      // w1248926337. Use the ground and pavement of the packed game.
      for(let v=.43;v<=d+.54;v+=.11){
        const u=-1.65-.55*Math.min(1,v/d);
        assert.ok(!hit(u,v,.4),'Gate '+id);
        const [x,z]=point(u,v);
        assert.ok(trees.every(([a,b])=>Math.hypot(x-a,z-b)>.61));
      }
      for(let i=0;i<=48;i++)for(const v of [d/2,d]){
        const u=-6.21+(right+6.21)*i/48;
        const [x,z]=point(u,v);
        assert.notEqual(coverAt(x,z),3);
        assert.ok(surfaceAt(x,z)-heightAt(x,z)<.011,'Kerb '+id);
      }
    }
    display.dispose();display.dispose();
    assert.equal(getReleased(),3);
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    let resolve;
    const late=create(()=>new Promise(done=>{resolve=done;}));
    late.dispose();resolve(null);await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Jangchon',plots.length,'gates',tris,'triangles',bytes,'bytes');
  }
  {
    const {x,z,angle}=kosan,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const point=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const label='고산과수종합농장';
    const place=world.north.places.find(p=>p.name===label);
    assert.equal(place?.en,'Kosan Combined Fruit Farm');
    assert.ok(Math.hypot(place.x-x,place.z-z)<.01);
    const [px,pz,yaw]=world.north.view(label,x,z),[u,v]=point(9.4,13.34);
    assert.ok(Math.hypot(px-u,pz-v)<.01);
    assert.ok(Math.abs(yaw+63.158*Math.PI/180)<.001);
    assert.ok(!collider.push({x:px,z:pz},.55,surfaceAt(px,pz)+.5));
    const create=(terrain=world.north.terrain)=>apples({T,scene,terrain,sites:[kosan],collider});
    const grove=create();
    const season=()=>({k:'autumn',a:.05});
    grove.watch(season);
    await grove.ready;
    assert.equal(scene.children.length,1);
    const {tris,bytes,getReleased}=measure(scene);
    assert.ok(tris<20000&&bytes<2e6);
    const {material:{map},geometry}=scene.children[0];
    assert.equal(geometry.drawRange.count,geometry.index.count);
    assert.equal(collider.extra.length,base+67);
    const autumn=map.image.data.slice(),version=map.version;
    grove.watch(season);
    assert.equal(map.version,version,'No repaint on the next frame');
    const layers=[];
    for(const k of ['spring','summer','bare']){
      grove.watch(()=>({k}),Date.UTC(2026,6,9));
      assert.ok(geometry.drawRange.count<geometry.index.count);
      assert.notDeepEqual(map.image.data,autumn);
      for(const layer of layers)assert.notDeepEqual(map.image.data,layer);
      layers.push(map.image.data.slice());
    }
    const winter=geometry.drawRange.count/3;
    grove.watch(()=>({k:'summer'}),Date.UTC(2026,8,20));
    assert.deepEqual(map.image.data,autumn);
    grove.watch(season);
    assert.deepEqual(map.image.data,autumn);
    assert.equal(geometry.drawRange.count,geometry.index.count);
    const blocked=(u,v)=>{
      const [x,z]=point(u,v);
      return !!collider.push({x,z},.35,heightAt(x,z)+.5);
    };
    for(let i=-99;i<=99;i+=.5)for(const d of [-4.5,0,4.5]){
      assert.ok(!blocked(i,d)&&!blocked(d,i),'Open crossing '+[i,d]);
    }
    for(const f of [-1,1])for(const g of [-1,1])for(let j=0;j<16;j++){
      const u=f*(11.46+4.47*j);
      for(let v=16;v<85;v+=2){
        const [x,z]=point(u,v*g);
        assert.equal(coverAt(x,z),11,'Arable land');
        assert.ok(surfaceAt(x,z)-heightAt(x,z)<.011);
        assert.ok(blocked(u,v*g),'Posts '+[f,g,j,v]);
        assert.ok(!blocked(u+f*2.2,v*g),'Aisle '+[f,g,j,v]);
      }
    }
    for(const p of [[13.46,11.5],[13.46,8.8],[11.49,9.6],[16.29,9.08]])assert.ok(blocked(...p));
    for(const p of [[9.4,13.34],[14.85,9.1],[13.45,13.08]])assert.ok(!blocked(...p));
    grove.dispose();grove.dispose();
    assert.equal(getReleased(),3);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    let resolve;
    const late=create(()=>new Promise(r=>{resolve=r;}));
    late.dispose();resolve(null);await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Kosan 64 rows',tris,'triangles',winter,'winter',bytes,'bytes');
  }
  {
    const {x,z,angle}=chongjinBeach,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const label='청진해수욕장',pin=world.north.places.find(p=>p.name===label);
    assert.equal(pin?.en,'Chongjin Beach');
    const [a,b]=at(0,-37.84);
    assert.ok(Math.hypot(pin.x-a,pin.z-b)<.01);
    const [px,pz,yaw]=world.north.view(label,pin.x,pin.z),[ax,az]=at(-151,-37.8);
    assert.ok(Math.hypot(px-ax,pz-az)<.01 && Math.abs(yaw+103.56*Math.PI/180)<.001);
    // The 2 km surface treats both the beach and the first stretch of sea
    // as land. Check the shader's actual open-sea and sand channels before
    // the ground tiles arrive. The inland lake keeps its regional value.
    const fallback=()=>-1,local=world.north.seaMap(px,pz,fallback,fallback);
    assert.equal(world.north.seaMap(0,0,fallback,fallback),undefined);
    assert.equal(local.land(...at(0,-200)),-1);
    assert.equal(local.cover(...at(0,-200)),-1);
    const task=seaMap(px,pz,local.cover,local.land);
    let result;
    do result=task.next();while(!result.done);
    const {data,box}=result.value;
    for(const u of [-340,-187,-48,52,213,268]){
      const [wx,wz]=at(u,19);
      const i=Math.round((wx-box[0])*box[2]),j=Math.round((wz-box[1])*box[2]);
      const k=(i+j*N)*4;
      assert.ok(data[k]>48&&data[k+2]>127&&data[k+3]>215,'Offshore seam '+[u,...data.slice(k,k+4)]);
      assert.equal(local.cover(...at(u,-15)),8);
      assert.equal(local.cover(...at(u,17)),3);
    }
    const create=(terrain=world.north.terrain)=>beach({T,scene,sites:[chongjinBeach],terrain,collider});
    const real=Date.now;
    try{
      Date.now=()=>Date.UTC(2026,7,31,14,59);
      const view=create();
      await view.ready;
      assert.equal(scene.children.length,1);
      const {tris,bytes,getReleased}=measure(scene);
      const geometry=scene.children[0].geometry;
      assert.ok(tris<20000 && bytes<2e6);
      assert.equal(geometry.drawRange.count/3,tris);
      const summer=collider.extra.length;
      assert.ok(summer>base+320);
      assert.ok(view.walks.length>=25);
      // The coast crosses the 250 km tile boundary. The old grid alternated
      // between dry sand and raised pools, sometimes at the same distance
      // from the road. Check the descent on both sides of that seam.
      for(let u=-350;u<=268;u+=6){
        let last=2.3;
        for(let v=-42;v<=16;v+=2){
          const p=at(u,v),h=heightAt(...p);
          if(v< -9)assert.notEqual(coverAt(...p),3,'Pool under the tents '+[u,v]);
          if(v>=14)assert.ok(coverAt(...p)===3 && h<.07,'Open sea '+[u,v,h]);
          assert.ok(h<=last+.065 && h>=last-.32,'Beach slope '+[u,v,h,last]);
          last=h;
        }
      }
      // Shore-normal transects cross the straight section in the
      // same place even where a triangle straddles the tile boundary.
      for(let u=-218;u<=211;u+=3.41){
        assert.ok(Math.abs(heightAt(...at(u,0)))<.061,'Shoreline tooth at '+u);
        assert.ok(heightAt(...at(u,-4))>.153&&heightAt(...at(u,4))<-.153,'Level foreshore '+u);
      }
      // Trace the public paths in both lanes and the middle. The water,
      // shelter posts and summer displays must all remain outside them.
      let samples=0;
      for(const [u,v,a,b] of view.walks){
        const length=Math.hypot(a-u,b-v),n=Math.ceil(length/.25);
        for(const d of [-.62,0,.62]){
          let prev;
          for(let j=0;j<=n;j++){
            const [x,z]=at(u+(a-u)*j/n+(b-v)*d/length,v+(b-v)*j/n-(a-u)*d/length);
            const h=view.surface.floor(x,z)??heightAt(x,z);
            assert.notEqual(coverAt(x,z),3,'Water on path '+[u,v,j,d]);
            assert.ok(!collider.push({x,z},.35,h+.5),'Blocked path '+[u,v,j,d]);
            if(j)assert.ok(Math.abs(h-prev)<.235,'Step '+[u,v,j,d]);
            prev=h;
            samples++;
          }
        }
      }
      // Both sides of every deck need dry ground even where the relief
      // rises towards the road at the eastern end.
      const roofs=[-314,-287,-238,-220,-185,-112,-78,-56,13,81,107,131,154,187,224,249];
      for(const [index,u]of roofs.entries()){
        const east=u>=180,v=east?-44.78:-48,w=index%3===1?4.76:4.14,d=east?3.64:5.36;
        for(const i of [-1,1])for(const j of [-1,1]){
          const p=at(u+i*(w-.18),v+j*(d-.18));
          const deck=view.surface.floor(...p);
          assert.equal(deck,2.196);
          assert.ok(heightAt(...p)<=deck+.02,'Buried bench '+[u,i,j]);
        }
      }
      const touch=()=>{
        const [x,z]=at(207+3.44+1.016,-28.18+.122);
        return collider.push({x,z},.18,heightAt(x,z)+.54);
      };
      assert.ok(touch());
      Date.now=()=>Date.UTC(2026,7,31,15,0);
      view.watch();
      assert.ok(geometry.drawRange.count/3<tris-3000 && !touch());
      assert.equal(collider.extra.length,base+128);
      const winter=geometry.drawRange.count/3;
      Date.now=()=>Date.UTC(2027,4,31,15,0);
      view.watch();view.watch();
      assert.equal(collider.extra.length,summer);
      assert.equal(geometry.drawRange.count/3,tris);
      assert.ok(touch());
      view.dispose();view.dispose();
      assert.equal(getReleased(),3);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
      assert.ok(!view.walks && view.surface.floor(px,pz)==null);
      const late=create(()=>Promise.resolve(null));
      late.dispose();await late.ready;
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
      console.log('[PASS] Chongjin beach',tris,'triangles',winter,'winter',bytes,'bytes',samples,'footfalls');
    }finally{ Date.now=real; }
  }
  // The cut soil follows the existing bed and disappears in winter.
  // The canister and pail are collected with the rest of the tools.
  {
    const make=()=>cutRows({T,scene,sites:[migok],collider,terrain:world.north.terrain});
    const real=Date.now;
    try{
      const view=make();await view.ready;
      const {tris,bytes,getReleased}=measure(scene);
      assert.equal(scene.children.length,1);
      const [mesh]=scene.children,g=mesh.geometry;
      assert.ok(tris<20000&&bytes<2e6);
      for(const [key,value] of Object.entries(roadDepth))assert.equal(mesh.material[key],value);
      assert.ok(!mesh.visible);
      const {x,z,angle}=migok,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
      const at=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v});
      const hit=(u,v)=>{
        const p=at(u,v);
        return !!collider.push(p,.38,surfaceAt(p.x,p.z)+.31);
      };
      const near=at(14,4),kit=at(15.75,7.81);
      const tx=Math.floor(x/1000),tz=Math.floor(z/1000);
      const relief=plotHeight(tx,tz,await world.north.terrain(tx,tz));
      const {soil}=vegetableBed(migok,relief);
      const p=g.attributes.position;
      for(let j=0;j<24*7*6;j++){
        const i=g.index.getX(j),u=p.getX(i),v=p.getZ(i);
        assert.ok(Math.abs(p.getY(i)-soil(u,v)-.007)<.00001);
      }
      for(const month of [5,8,9]){
        Date.now=()=>Date.UTC(2026,month,12);
        view.watch(false,false,near);assert.ok(!mesh.visible);
        view.watch(true,false,near);assert.ok(mesh.visible);
        const count=g.drawRange.count;
        assert.ok(count>0&&count<g.index.count);
        view.watch(true,true,kit);
        assert.equal(g.drawRange.count,count);
        assert.equal(collider.extra.length,base);
        view.watch(true,true,near);
        assert.equal(g.drawRange.count,g.index.count);
        assert.ok(hit(15.76,7.82));
        assert.equal(collider.extra.length,base+1);
        for(let j=0;j<213;j++)assert.ok(!hit(9.2+j*.068,4.926));
        view.watch(true,false,near);
        assert.equal(g.drawRange.count,count);
        assert.equal(collider.extra.length,base);
        view.watch(true,true,near);
        Date.now=()=>Date.UTC(2027,0,12);
        view.watch(true,true,near);
        assert.ok(!mesh.visible&&!hit(15.76,7.82));
        assert.equal(collider.extra.length,base);
      }
      Date.now=()=>Date.UTC(2027,5,12);
      view.watch(true,true,near);
      releaseOwned(view,g);
      assert.equal(getReleased(),3);
      const late=make();late.dispose();await late.ready;
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
      console.log('[PASS] Migok cut beds,',tris,'triangles,',bytes,'bytes, slopes, tools and seasons');
    }finally{Date.now=real;}
  }
  // Cut and tie the vegetables beside the bicycle in early summer
  // and autumn. A player in the field has priority at opening time.
  {
    const make=()=>harvestTeam({T,scene,sites:[migok],collider,terrain:world.north.terrain});
    const now=Date.now,old=globalThis.matchMedia,game=globalThis.__game;
    const motion={matches:false},weather={mode:'clear'};
    try{
      globalThis.matchMedia=()=>motion;
      globalThis.__game={weather};
      const view=make();await view.ready;
      const {tris,bytes,getReleased}=measure(scene);
      const pair=scene.getObjectByName('KP Migok field workers');
      const hand=scene.getObjectByName('KP Migok sorting cabbages');
      const g=hand.geometry,p=g.attributes.position;
      const {x,z,angle}=migok,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
      const at=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v});
      const hit=(u,v)=>{
        const q=at(u,v);
        return !!collider.push(q,.38,surfaceAt(q.x,q.z)+.31);
      };
      const near=at(11.266,3.312);
      assert.equal(scene.children.length,2);
      assert.ok(!pair.visible&&!hand.visible);
      for(const month of [0,4,6,7,10]){
        Date.now=()=>Date.UTC(2026,month,14);
        view.watch(12,near);
        assert.ok(!pair.visible&&!hand.visible);
        assert.equal(collider.extra.length,base);
      }
      for(const month of [5,8,9]){
        Date.now=()=>Date.UTC(2026,month,12);
        view.watch(7,at(13.34,7.74));assert.ok(!pair.visible);
        assert.ok(!view.working);
        view.watch(7,near);assert.ok(view.working&&pair.visible&&hand.visible);
        for(const [u,v] of [[13.34,7.74],[14.82,7.5],[17.05,6.48],[11.7,6],[12.76,6],[15.77,7.13]])
          assert.ok(hit(u,v));
        assert.equal(collider.extra.length,base+6);
        for(let j=0;j<=201;j++)for(const v of [0,2.24,4.932,8.796])assert.ok(!hit(9.1+j*.068,v));
        view.watch(18,near);
        assert.ok(!pair.visible&&!hand.visible&&!hit(13.34,7.74));
        assert.equal(collider.extra.length,base);
      }
      const {position,normal}=g.morphAttributes;
      assert.equal(position.length,2);
      assert.equal(normal.length,2);
      let extra=0;
      for(const row of [...position,...normal]){
        assert.equal(row.count,p.count);
        assert.ok(row.array.every(Number.isFinite));
        extra+=row.array.byteLength+Math.ceil(row.count/2048)*2048*16;
      }
      const cost=bytes+extra;
      assert.ok(tris<20000&&cost<2000000);
      const weights=hand.morphTargetInfluences;
      const lowest=()=>{
        let low=10;
        for(let i=0;i<p.count;i++)low=Math.min(low,p.getY(i)
          +position[0].getY(i)*weights[0]+position[1].getY(i)*weights[1]);
        return low;
      };
      view.watch(9,near,0);
      const baseY=lowest();
      view.watch(12,near,1500);assert.ok(lowest()>baseY+.065&&lowest()<baseY+.136);
      view.watch(12,near,3021);assert.ok(lowest()>baseY+.173);
      motion.matches=true;
      view.watch(12,near,0);
      const rest=[...weights];
      assert.ok(rest[0]>0&&rest[1]>0);
      view.watch(12,near,3021);assert.deepEqual(weights,rest);
      motion.matches=false;
      view.watch(12,at(66,0),0);assert.deepEqual(weights,rest);
      for(const mode of ['rain','storm','snow']){
        weather.mode='clear';view.watch(12,near);
        assert.equal(collider.extra.length,base+6);
        weather.mode=mode;view.watch(12,near);
        assert.ok(!pair.visible&&!hand.visible);
        assert.equal(collider.extra.length,base);
      }
      weather.mode='clear';view.watch(12,near);
      releaseOwned(view,pair.geometry,g);
      assert.equal(getReleased(),4);
      const late=make();late.dispose();await late.ready;
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
      console.log('[PASS] Migok harvest,',tris,'triangles,',cost,'bytes, field access, poses, weather');
    }finally{
      if(game===undefined)delete globalThis.__game;
      else globalThis.__game=game;
      if(old===undefined)delete globalThis.matchMedia;
      else globalThis.matchMedia=old;
      Date.now=now;
    }
  }
  {
    const {x,z,angle}=migok,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const point=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const label='미곡농장',pin=world.north.places.find(p=>p.name===label);
    assert.equal(pin?.en,'Migok Farm');
    assert.ok(Math.hypot(pin.x-x,pin.z-z)<.01);
    const [px,pz,yaw]=world.north.view(label,x,z),[ax,az]=point(-19.12,.68);
    assert.ok(Math.hypot(px-ax,pz-az)<.01 && Math.abs(yaw+270.218*Math.PI/180)<.001);
    // Leave generic roadside furniture outside this short entrance intact.
    const poles=[[-56,3.6],[98,-9.5],[-32,3.65],[112,-3.6],[251,3.61]].map(([u,v])=>{
      const [x,z]=point(u,v);
      return {x,z,tr:0};
    });
    assert.deepEqual(world.north.filterProps(poles),poles.slice(0,2));
    const create=(terrain=world.north.terrain)=>rice({T,scene,sites:[migok],terrain,collider});
    const real=Date.now;
    try{
      Date.now=()=>Date.UTC(2026,9,12);
      const view=create();
      assert.ok(!view.planted);
      await view.ready;
      assert.ok(view.planted);
      assert.equal(scene.children.length,1);
      const {tris,bytes,getReleased}=measure(scene);
      const {geometry,material:{map}}=scene.children[0];
      assert.ok(tris<20000 && bytes<2e6);
      assert.equal(geometry.drawRange.count/3,tris);
      // A grazing view used to reveal the through road under the soil.
      for(const [key,value] of Object.entries(roadDepth))assert.equal(scene.children[0].material[key],value);
      const count=collider.extra.length;
      assert.equal(count,base+16);
      const solid=(u,v)=>{
        const [x,z]=point(u,v);
        return !!collider.push({x,z},.25,heightAt(x,z)+.611);
      };
      assert.ok(solid(10.26,4.15)&&solid(0,-3.91)&&solid(0,3.91));
      assert.ok(solid(.79,-8.811-5.096*.346));
      let steps=0;
      for(const d of [-2.29,-1,0,1,2.29]){
        let last;
        for(let u=-35;u<=257;u+=.313){
          const [x,z]=point(u,d),y=surfaceAt(x,z);
          assert.ok(coverAt(x,z)!==3&&!collider.push({x,z},.397,y+.61),'Lane blocked '+[u,d]);
          assert.ok(last==null||Math.abs(y-last)<.193,'Step '+[u,d]);
          last=y;steps++;
        }
      }
      assert.ok(solid(119.645,-6.165)&&solid(206.978,-6.165));
      // The farm accesses include the two gaps in the irrigation banks.
      for(const u of [44.4,117.3,205.2]){
        for(let v=-96;v<=103;v+=.41)assert.ok(!solid(u,v),'Bund blocked '+[u,v]);
      }
      const change=month=>{
        Date.now=()=>Date.UTC(2026,month-1,0,15);
        view.watch();
        const version=map.version;
        view.watch();
        assert.equal(map.version,version);
        return geometry.drawRange.count/3;
      };
      const winter=change(12);
      assert.ok(winter<tris-5000);
      assert.equal(collider.extra.length,count-3);
      assert.ok(!solid(.79,-8.811-5.096*.346));
      assert.ok(solid(10.26,4.15));
      const soil=map.image.data.slice();
      assert.equal(change(5),winter);
      assert.notDeepEqual(map.image.data,soil);
      // The shoots break the horizon into clumps, with daylight between
      // them. Read across the same strip at seedling and mature height.
      const shoots=y=>{
        let patches=0,filled=false;
        for(let x=4;x<412;x++){
          const leaf=map.image.data[((255-y)*512+x)*4+3]>0;
          if(leaf&&!filled)patches++;
          filled=leaf;
        }
        return patches;
      };
      assert.equal(shoots(16),0);
      assert.ok(shoots(26)>=12);
      const summer=change(7);
      assert.ok(shoots(16)>=12);
      const ripe=change(9);
      assert.ok(summer>winter&&ripe>summer&&tris>ripe);
      assert.equal(collider.extra.length,count);
      assert.equal(change(10),tris);
      assert.ok(solid(.79,-8.811-5.096*.346));
      releaseOwned(view,geometry);
      assert.equal(getReleased(),3);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
      const late=create(()=>Promise.resolve(null));
      late.dispose();await late.ready;
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
      console.log('[PASS] Migok farm lane',tris,'triangles',winter,'winter',bytes,'bytes',steps,'footfalls');
    }finally{ Date.now=real; }
  }
  {
    const {x,z,spans}=chongjinLake;
    const at=(i,u,v=0)=>{
      const [a,b,angle]=spans[i],t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
      return [249000+a+u*c-v*s,-468000+b+u*s+v*c];
    };
    const label='청진청년공원 호수',pin=world.north.places.find(p=>p.name===label);
    const [px,pz,yaw]=world.north.view(label,x,z),[ax,az]=at(0,-17.72);
    assert.equal(pin?.en,'Chongjin Youth Park Lake');
    assert.ok(Math.hypot(px-ax,pz-az)<.01 && Math.abs(yaw+229.481*Math.PI/180)<.001);
    assert.ok(Math.hypot(pin.x-ax,pin.z-az)<.01);
    assert.notEqual(coverAt(px,pz),3);
    const create=(terrain=world.north.terrain)=>waterfront({T,scene,sites:[chongjinLake],terrain,collider});
    const view=create();
    await view.ready;
    assert.equal(scene.children.length,1);
    const {tris,bytes,getReleased}=measure(scene);
    const {geometry,material:{map}}=scene.children[0];
    assert.ok(tris<20000 && bytes<2e6);
    assert.equal(geometry.drawRange.count/3,tris);
    assert.equal(view.walks.length,4);
    // All three islands were wet. Test their high ground and the
    // two channels separately so that they cannot become one peninsula.
    const samples=[[235,386],[309,498],[455,564]];
    for(const [a,b] of samples){
      assert.equal(coverAt(249000+a,-468000+b),2);
      assert.ok(heightAt(249000+a,-468000+b)>2.35);
    }
    for(const [a,b]of [[264,450],[383,527],[314,396]]){
      assert.equal(coverAt(249000+a,-468000+b),3);
      assert.ok(heightAt(249000+a,-468000+b)<1.4);
    }
    const count=collider.extra.length;
    let steps=0;
    for(let i=0;i<spans.length;i++){
      const [,,,a,b,w]=spans[i];
      for(const d of [-.67,0,.67]){
        let last;
        for(let u=a-3;u<(i?b+3:39.46);u+=.217){
          const [p,q]=at(i,u,d);
          const h=view.surface.floor(p,q)??surfaceAt(p,q);
          assert.ok(h>2.32,'Low approach '+[i,u,d,h]);
          assert.ok(heightAt(p,q)<h+.035,'Buried deck '+[i,u,d,h]);
          assert.ok(last==null||Math.abs(h-last)<.158,'Deck step '+[i,u,d,h,last]);
          assert.ok(!collider.push({x:p,z:q},.364,h+.65),'Blocked bridge '+[i,u,d]);
          assert.ok(!trees.some(([x,z])=>Math.abs(x-p)<1.1&&Math.abs(z-q)<1.1),'Trunk at '+[i,u,d]);
          steps++;last=h;
        }
      }
      for(const f of [-1,1]){
        const [p,q]=at(i,(a+b)/2,f*(w-.131));
        assert.ok(collider.push({x:p,z:q},.27,3.4),'Missing rail '+[i,f]);
      }
    }
    const home=at(0,38.94);
    assert.equal(view.surface.floor(...home),2.89);
    assert.equal(view.surface.floor(...at(0,14.1,4.6)),undefined);
    const {treeSeason}=await import('../src/season.js');
    const season=(t,lat,y)=>{
      assert.equal(lat,41.78173);
      assert.equal(y,3);
      return treeSeason(t,lat,y);
    };
    view.watch(season,Date.UTC(2027,0,18));
    const winter=geometry.drawRange.count/3;
    assert.ok(winter>8800&&winter<tris-2300);
    assert.equal(collider.extra.length,count);
    const foliage=map.image.data.slice();
    view.watch(season,Date.UTC(2027,9,18));
    assert.notDeepEqual(foliage,map.image.data);
    assert.equal(geometry.drawRange.count/3,tris);
    view.watch(season,Date.UTC(2027,6,18));
    assert.deepEqual(foliage,map.image.data);
    releaseOwned(view,geometry);
    assert.equal(getReleased(),3);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    assert.ok(!view.walks&&view.surface.floor(...home)==null);
    const late=create(()=>Promise.resolve(null));
    late.dispose();await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Chongjin lake',tris,'triangles',winter,'winter',bytes,'bytes',steps,'footfalls');
  }
  {
    const {createScenery,footways,trace}=await import('../public/app-ext/north-jungphyong-green.js');
    const site=jungphyongGreen;
    const visit=(terrain=world.north.terrain)=>createScenery({T,scene,collider,terrain,sites:[site]});
    const green=visit();
    await green.ready;
    const {tris,bytes,getReleased}=measure(scene,false);
    const mesh=scene.children[0];
    mesh.updateMatrixWorld();
    assert.ok(tris<=13200 && bytes<8e5 && collider.extra.length===base+28);
    const eye=new T.Raycaster(),down=new T.Vector3(0,-1,0);
    let feet=0;
    for(const way of footways){
      for(let i=0;i<=250;i++){
        const [u,v,c,s]=trace(way,i/250);
        for(const offset of [-.352,0,.352]){
          const x=site.x+u-s*offset,z=site.z+v+c*offset;
          const y=green.surface.floor(x,z)??surfaceAt(x,z);
          assert.ok(!collider.push({x,z},.364,y+.31));
          assert.notEqual(coverAt(x,z),3);
          if(i%7===1){
            eye.set(new T.Vector3(x,y+.42,z),down);
            const road=eye.intersectObject(mesh,false)[0];
            assert.ok(road && road.point.y-y<.071);
          }
          feet++;
        }
      }
    }
    for(let i=0;i<8;i++){
      const a=(i+.5)*Math.PI/4;
      const x=site.x+55+5.17*Math.cos(a),z=site.z-79+5.17*Math.sin(a);
      assert.ok(collider.push({x,z},.24,green.surface.floor(x,z)+.77));
    }
    for(const [x,z] of [[232744.34,-443426.39],[232770.25,-443428.4]]){
      const clear=(u,v)=>{
        const a=x+u*.9983+v*.0584,b=z-u*.0584+v*.9983;
        return !collider.push({x:a,z:b},.376,heightAt(a,b)+.274);
      };
      for(let i=0;i<=114;i++)for(const d of [-.79,0,.79]){
        assert.ok(clear(1.262+d,-7.861-i*.081));feet++;
      }
      assert.ok(!clear(-6,-11.67) && !clear(6,-11.67));
    }
    const deck=()=>green.surface.floor(site.x+55,site.z-79);
    assert.ok(deck()>7);
    releaseOwned(green,mesh.geometry);
    assert.equal(getReleased(),2);
    assert.equal(deck(),undefined);
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    const late=visit(()=>Promise.resolve(null));
    late.dispose();
    await late.ready;
    assert.equal(scene.children.length,0);
    console.log('[PASS] Jungphyong lanes',tris,'triangles',bytes,'bytes',feet,'footfalls');
  }

  {
    const {sampleTri}=await import('../src/streamer.js');
    const {createScenery,stations}=await import('../public/app-ext/north-chongjin-track.js');
    const visit=(terrain=world.north.terrain)=>createScenery({T,scene,collider,terrain,sampleTri,sites:[chongjinLake]});
    const track=visit();
    await track.ready;
    assert.equal(scene.children.length,1);
    const {tris,bytes,getReleased}=measure(scene);
    const {geometry}=scene.children[0];
    assert.ok(tris<20000 && bytes<2e6);
    const line=stations(chongjinLake);
    let length=0,steps=0;
    const plant=(p,v)=>[249000+p.x-v*p.s,p.z-468000+v*p.c];
    for(let i=0;i<line.length;i++){
      const p=line[i],q=line[(i+1)%line.length];
      const segment=Math.hypot(q.x-p.x,q.z-p.z);
      assert.ok(segment>3.8 && segment<=4.15);
      length+=segment;
      for(const d of [-3.45,0,3.45]){
        const [x,z]=plant(p,d),[u,v]=plant(q,d);
        let last=surfaceAt(x,z);
        for(let j=0;j<=8;j++){
          const a=x+(u-x)*j/8,b=z+(v-z)*j/8,h=surfaceAt(a,b);
          assert.ok(h>2 && coverAt(a,b)!==3,'Lake over the track at '+p.m);
          assert.ok(Math.abs(h-last)<.16,'Step off the market road at '+p.m);
          assert.ok(!collider.push({x:a,z:b},.387,h+.673),'Blocked track at '+p.m);
          if(j%4===0)assert.ok(!trees.some(([x,z])=>(x-a)**2+(z-b)**2<1.44),'Trunk at '+p.m);
          last=h;steps++;
        }
      }
    }
    assert.ok(length>1200&&length<1300);
    // The west bank has a rail. Leave an opening at the northern street.
    const at=m=>{
      const [x,z]=plant(line.find(p=>p.m>=m),4.428);
      return !!collider.push({x,z},.248,heightAt(x,z)+.681);
    };
    assert.ok(at(847)&&!at(1151));
    // Each sand triangle lies in a single terrain plane or on a flat.
    // Without the cuts, the ground pokes up at the south and east bends.
    const {index,attributes:{position,uv}}=geometry;
    let checked=0;
    for(let i=0;i<index.count;i+=3){
      if(uv.getX(index.getX(i))>=.62)continue;
      let x=0,y=0,z=0;
      for(let j=0;j<3;j++){
        const k=index.getX(i+j);
        x+=position.getX(k);y+=position.getY(k);z+=position.getZ(k);
      }
      const gap=y/3-heightAt(249000+x/3,-468000+z/3);
      assert.ok(Math.abs(gap-.059)<.001,'Sand height '+[x/3,z/3,gap]);
      checked++;
    }
    assert.ok(checked>600);
    const [px,pz,yaw]=chongjinLake.tack,theta=yaw*Math.PI/180;
    // The steps beside the stand end before the verge. The rider can
    // approach the saddle from the lane without clipping the footboard.
    const rail=(u,v)=>{
      const x=249000+px+u*Math.cos(theta)-v*Math.sin(theta);
      const z=-468000+pz+u*Math.sin(theta)+v*Math.cos(theta);
      return !!collider.push({x,z},.232,heightAt(x,z)+.37);
    };
    assert.ok(rail(-.845,.183)&&rail(.87,.765));
    assert.ok(!rail(-.845,.961)&&!rail(.7,1.633));
    releaseOwned(track,geometry);
    assert.equal(getReleased(),3);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const late=visit(()=>Promise.resolve(null));
    late.dispose();await late.ready;
    assert.equal(scene.children.length,0);
    console.log('[PASS] Chongjin riding track',tris,'triangles',bytes,'bytes',Math.round(length),'m',steps,'footfalls');
  }
  // Leave while building the case or painting a sheet. A later frame
  // resuming the job must not attach the previous district's displays.
  const work=globalThis.__koopWork;
  try{
    let task;
    globalThis.__koopWork={run(job){task=job;}};
    const sandTask=beach({T,scene,collider,terrain:world.north.terrain,sites:[chongjinBeach]});
    await sandTask.ready;
    for(let i=0;i<5;i++)assert.ok(!task.next().done);
    sandTask.dispose();
    assert.ok(task.next().done);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const {createScenery:course}=await import('../public/app-ext/north-chongjin-track.js');
    const {sampleTri}=await import('../src/streamer.js');
    const sand=course({T,scene,collider,sampleTri,terrain:world.north.terrain,sites:[chongjinLake]});
    await sand.ready;
    for(let i=0;i<6;i++)assert.ok(!task.next().done);
    sand.dispose();
    assert.ok(task.next().done);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const crossing=waterfront({T,scene,collider,terrain:world.north.terrain,sites:[chongjinLake]});
    await crossing.ready;
    for(let i=0;i<7;i++)assert.ok(!task.next().done);
    crossing.dispose();
    assert.ok(task.next().done);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const cartView=farmCart({T,scene,collider,terrain:world.north.terrain,sites:[migok]});
    await cartView.ready;
    for(let i=0;i<8;i++)assert.ok(!task.next().done);
    cartView.dispose();
    assert.ok(task.next().done);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const rowTask=cutRows({T,scene,collider,terrain:world.north.terrain,sites:[migok]});
    await rowTask.ready;
    for(let i=0;i<9;i++)assert.ok(!task.next().done);
    rowTask.dispose();
    assert.ok(task.next().done);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const teamTask=harvestTeam({T,scene,collider,terrain:world.north.terrain,sites:[migok]});
    await teamTask.ready;
    for(let i=0;i<9;i++)assert.ok(!task.next().done);
    teamTask.dispose();
    assert.ok(task.next().done);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const riceTask=rice({T,scene,collider,terrain:world.north.terrain,sites:[migok]});
    await riceTask.ready;
    for(let i=0;i<6;i++)assert.ok(!task.next().done);
    riceTask.dispose();
    assert.ok(task.next().done);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const orchardTask=apples({T,scene,collider,terrain:world.north.terrain,sites:[kosan]});
    await orchardTask.ready;
    for(let i=0;i<8;i++)assert.ok(!task.next().done);
    orchardTask.dispose();
    assert.ok(task.next().done);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const plotsTask=beds({T,scene,collider,terrain:world.north.terrain,sites:[kitchenGardens]});
    await plotsTask.ready;
    for(let i=0;i<11;i++)assert.ok(!task.next().done);
    plotsTask.dispose();
    assert.ok(task.next().done);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const yardTask=yard({T,scene,collider,terrain:world.north.terrain,sites:[stockyard]});
    await yardTask.ready;
    for(let i=0;i<4;i++)assert.ok(!task.next().done);
    yardTask.dispose();
    assert.ok(task.next().done);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const fields=furrows({T,scene,terrain:world.north.terrain,sites:[chimchon]});
    await fields.ready;
    for(let i=0;i<6;i++)assert.ok(!task.next().done);
    fields.dispose();
    assert.ok(task.next().done);
    assert.equal(scene.children.length,0);
    for(const steps of [0,1,3,4]){
      const display=hut({T,scene,collider,sites:[chimchon]});
      for(let i=0;i<steps;i++)assert.ok(!task.next().done);
      display.dispose();
      assert.equal(task.next().done,true);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
    }
    for(const steps of [0,1,11,24,45]){
      const plan=guide({T,scene,collider,sites:museumPlan});
      for(let i=0;i<steps;i++)assert.ok(!task.next().done);
      plan.dispose();
      assert.equal(task.next().done,true);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
    }
    for(const steps of [0,1,3,5]){
      const box=mail({T,scene,collider,sites:postBoxes.slice(0,1)});
      for(let i=0;i<steps;i++)assert.ok(!task.next().done);
      box.dispose();
      assert.equal(task.next().done,true);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
    }
    for(const steps of [0,1,6,10,12,15]){
      const lot=parking({T,scene,collider,sites:[cycleLots[0]]});
      for(let i=0;i<steps;i++)assert.ok(!task.next().done);
      lot.dispose();
      assert.equal(task.next().done,true);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
    }
    for(const steps of [0,1,2,4,5]){
      const stand=posters({T,scene,collider,sites:posterSites.slice(0,1)});
      for(let i=0;i<steps;i++)assert.ok(!task.next().done);
      stand.dispose();
      assert.equal(task.next().done,true);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
    }
  }finally{
    if(work===undefined)delete globalThis.__koopWork;
    else globalThis.__koopWork=work;
  }
}finally{
  globalThis.fetch=savedFetch;
  if(savedDoc===undefined)delete globalThis.document;
  else globalThis.document=savedDoc;
}
console.log('KP poster cases',posterSites.length,'positions, max',most,'triangles,',largest,'geometry and texture bytes');
