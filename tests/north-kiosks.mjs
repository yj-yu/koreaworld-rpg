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
import { createScenery as rice } from '../public/app-ext/north-migok.js';
import { createScenery as stationCarts } from '../public/app-ext/north-hyesan-handcarts.js';
import { createScenery as barrow } from '../public/app-ext/north-hyesan-shopfront.js';
import { decoder, landmarkContacts } from '../public/app-ext/pyongyang.js';
import { island } from '../public/app-ext/north-hyesan-station.js';
import { createScenery as traveller } from '../public/app-ext/north-hyesan-traveller.js';
import { createScenery as shopfront } from '../public/app-ext/north-hoeryong-store.js';
import { createScenery as flags } from '../public/app-ext/north-hoeryong-flags.js';
import { createScenery as posterWagon } from '../public/app-ext/north-hoeryong-board.js';
import { createScenery as shopBicycle } from '../public/app-ext/north-hoeryong-bicycle.js';
import { createScenery as starPillars } from '../public/app-ext/north-hoeryong-pillars.js';
import { createScenery as avenueRoofs, streetBlocks } from '../public/app-ext/north-hoeryong-roofs.js';
import { createScenery as avenueWindows } from '../public/app-ext/north-hoeryong-windows.js';
import { createScenery as stonePlanters } from '../public/app-ext/north-hoeryong-planters.js';
import { createScenery as conifers } from '../public/app-ext/north-hoeryong-conifers.js';
import { createScenery as avenueWillows } from '../public/app-ext/north-hoeryong-willows.js';
import { createScenery as squareLamps } from '../public/app-ext/north-hoeryong-lamps.js';
import { createScenery as flowerbed } from '../public/app-ext/north-hoeryong-flowerbed.js';
import { createScenery as apples } from '../public/app-ext/north-kosan.js';
import { createScenery as picking } from '../public/app-ext/north-apple-picker.js';
import { createScenery as beds, plots } from '../public/app-ext/north-kitchen-gardens.js';
import { createScenery as yard } from '../public/app-ext/north-yard.js';
import { createScenery as hut } from '../public/app-ext/north-chimchon.js';
import { createCrossings } from '../public/props-ext/level-crossings.js';
import { createScenery as avenue } from '../public/app-ext/north-chongbong.js';
import { createScenery as gardenWalls, plots as gardens, lanes, rows } from '../public/app-ext/north-ryonpho-gardens.js';
import { createScenery as boatPier } from '../public/app-ext/north-bipa-pier.js';
import { createScenery as fishing } from '../public/app-ext/north-rajin-landing.js';
import { createScenery as haean } from '../public/app-ext/north-haean.js';
import { haeanGate, rajinLanding, bipaPier, ryonphoGardens, chongbongWalk, jungphyongGreen, chimchon, stockyard, kitchenGardens, hoeryongShop, hoeryongGarden, hoeryongSquare, hoeryongAvenue, kosan, migok, chongjinBeach, chongjinLake, kioskSites, posterSites, cycleLots, postBoxes, museumPlan } from '../public/app-ext/north-world.js';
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

// Each of these displays has one mesh and no shared attributes. A
// second release must not page its arrays back in to throw them away.
function releaseOwned(view,geometry){
  const original=globalThis.__koopRest,events=[];
  geometry.addEventListener('dispose',()=>events.push('dispose'));
  try{
    globalThis.__koopRest={discard(g){
      assert.equal(g,geometry);
      events.push('discard');
    }};
    view.dispose();view.dispose();
    assert.deepEqual(events,['discard','dispose']);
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
  const points=[...kioskSites,...posterSites,...cycleLots,...postBoxes,...museumPlan,chimchon,stockyard,kitchenGardens,hoeryongShop,hoeryongSquare,hoeryongAvenue,kosan].map(p=>[p.x,p.z]);
  for(const u of [-355,-195,0,197,283]){
    const {x,z,angle}=chongjinBeach,a=angle*Math.PI/180;
    points.push([x+Math.cos(a)*u,z+Math.sin(a)*u]);
  }
  points.push([249320,-467668],[249450,-467440],[249515,-467497]);
  points.push([293284,-518945],[293288,-518914]);
  points.push([294032,-514039],[293998,-514072]);
  points.push([301450,-525369],[301534,-525358]);
  points.push([118445,-469603],[118450,-469737],[118556,-469692]);
  points.push([48766,-248006],[48842,-247970]);
  points.push([232738,-443418],[232750,-443520]);
  points.push([234292.11, -442374.66],[48218.16, -247048.16]);
  points.push([migok.x,migok.z],[migok.x-176,migok.z]);
  points.push([chimchon.x,chimchon.z+120]);
  const hyStation=world.north.sites.find(site=>site.key==='hyesanStation');
  points.push([hyStation.x,hyStation.z],[hyStation.x-43,hyStation.z+43]);
  const shop=world.north.sites.find(site=>site.key==='kwangjangStore');
  points.push([shop.x,shop.z],[shop.x-50,shop.z-50],[shop.x+50,shop.z+50]);
  const {collider,surfaceAt,heightAt,coverAt,trees,roadsOfChunk}=await streetSampler(world,manifest,points);
  const context={
    beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){},fillRect(){},
    closePath(){},scale(){},ellipse(){},rect(){},clip(){},
    save(){},restore(){},translate(){},createLinearGradient(){return {addColorStop(){}};},
  };
  globalThis.document={createElement(){return {getContext(){return context;}};}};
  const scene=new T.Scene(),base=collider.extra.length;
  {
    const site=shop;
    const pref=globalThis.matchMedia,game=globalThis.__game;
    const reduce={matches:false},weather={mode:'clear'};
    let hour=6.999,now=0;
    try{
      globalThis.matchMedia=()=>reduce;
      globalThis.__game={weather,clockH:()=>hour};
      const cart=barrow({T,scene,sites:[site],collider});
      await cart.ready;
      const mesh=scene.getObjectByName('KP Hyesan shopfront barrow');
      assert.ok(mesh?.isSkinnedMesh&&!mesh.visible);
      const joint=k=>mesh.skeleton.getBoneByName(k);
      const count=mesh.skeleton.bones.length;
      const {width,height}=mesh.material.map.image;
      let bytes=Math.ceil(width*height*4*4/3)+count*64,tris=0,released=0;
      const shade=mesh.children[0];
      for(const part of [mesh,shade]){
        const g=part.geometry;
        tris+=g.index.count/3;
        for(const attr of [g.index,...Object.values(g.attributes)]){
          bytes+=attr.array.byteLength;
          assert.ok(attr.array.every(Number.isFinite));
        }
      }
      for(const part of [mesh.material.map,mesh.material,mesh.geometry,shade.geometry,shade.material]){
        part.addEventListener('dispose',()=>released++);
      }
      assert.ok(tris<20000&&bytes<2e6);
      const angle=site.angle*Math.PI/180;
      const bearing=angle+Math.atan(-.01762),c=Math.cos(bearing),s=Math.sin(bearing);
      const here=mesh.position;
      const at=(u,v)=>({x:here.x+c*u-s*v,z:here.z+s*u+c*v});
      const ticks=(n,pos=site,light)=>{
        for(let i=0;i<n;i++)cart.frame(now+=40,pos,light);
        return mesh.visible;
      };
      assert.equal(ticks(1),false);
      hour=7;
      assert.equal(ticks(1),true);
      const home=here.clone();
      const offset=new T.Vector3();
      const ground=(b,x,h)=>{
        offset.set(x,h,0).applyQuaternion(b.quaternion).add(b.position);
        const q=at(offset.x,offset.z);
        return here.y+offset.y-surfaceAt(q.x,q.z);
      };
      const previous=here.clone();
      let stopped=0,steps=0;
      for(let i=0;i<2030;i++){
        if(!ticks(1))break;
        const u=(here.x-site.x)*Math.cos(angle)+(here.z-site.z)*Math.sin(angle);
        const v=(here.z-site.z)*Math.cos(angle)-(here.x-site.x)*Math.sin(angle);
        assert.ok(Math.abs(v-9.784+.01762*u)<.001&&here.distanceTo(previous)<.044);
        if(previous.distanceTo(here)<.001)stopped++;
        previous.copy(here);
        let gap=1;
        for(const d of [-1,1]){
          assert.ok(Math.abs(ground(joint('hub'+d),0,0)-.351)<.003);
          const shoe=joint('shoe'+d);
          const foot=Math.min(ground(shoe,-.09,-.115),ground(shoe,.183,-.115));
          assert.ok(foot>-.002&&foot<.094);
          gap=Math.min(gap,foot);
          const p=at(.01,d*.704);
          assert.equal(!!collider.push(p,.117,here.y+.128),false);
        }
        assert.ok(gap<.006);
        steps++;
      }
      assert.ok(steps>1250&&stopped>120&&!mesh.visible);
      for(let i=0;i<1000&&(!mesh.visible||mesh.material.opacity<1);i++)ticks(1);
      assert.ok(mesh.visible&&mesh.material.opacity===1);
      const ahead=at(4,0),start=here.clone();
      ticks(30,ahead);
      const pause=here.clone();
      assert.ok(pause.distanceTo(start)<.54);
      ticks(20,ahead);
      assert.ok(pause.distanceTo(here)<.001);
      for(const d of [-1,1])assert.ok(ground(joint('shoe'+d),.18,-.115)<.006);
      ticks(50);
      assert.ok(here.distanceTo(pause)>1.4);
      reduce.matches=true;
      ticks(40);
      assert.ok(here.distanceTo(home)<.001);
      const head=joint('head').quaternion.clone();
      ticks(25);
      assert.ok(head.equals(joint('head').quaternion));
      hour=18;
      assert.equal(ticks(1),false);
      assert.equal(ticks(1,site,12),true);
      for(weather.mode of ['storm','rain','snow'])assert.equal(ticks(1,site,12),false);
      cart.dispose();cart.dispose();
      assert.equal(released,5);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
      const missing=barrow({T,scene,sites:[site]});
      await missing.ready;
      missing.frame(0,site,12);
      assert.equal(scene.children[0].visible,false);
      missing.dispose();
      assert.equal(scene.children.length,0);
      console.log('[PASS] Hyesan shopfront',tris,'triangles',bytes,'bytes, sloped pavement and yields');
    }finally{globalThis.matchMedia=pref;globalThis.__game=game;}
  }
  {
    const site=hyStation;
    const open=()=>stationCarts({T,scene,sites:[site]});
    const handcarts=open();
    await handcarts.ready;
    const mesh=scene.getObjectByName('KP Hyesan freight lashings');
    const {tris,bytes,getReleased}=measure(scene,false);
    assert.ok(tris<20000&&bytes<2e6);
    assert.equal(mesh.position.x,site.x);
    assert.equal(mesh.position.y,site.y);
    assert.equal(mesh.position.z,site.z);
    const p=mesh.geometry.attributes.position;
    const a=site.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    // Each vertex belongs to one parked barrow. The centre one is empty.
    const spots=[[29.12,11.16,-1.19],[34.77,10.09,-.36],[-26.47,12.73,.9]];
    const hits=spots.map(()=>[0,0,0,0]);
    for(let j=0;j<p.count;j++){
      const u=p.getX(j)*c+p.getZ(j)*s,v=p.getZ(j)*c-p.getX(j)*s,y=p.getY(j);
      let owners=0;
      for(let i=0;i<spots.length;i++){
        const [x,z,t]=spots[i];
        const w=(u-x)*Math.cos(t)+(v-z)*Math.sin(t);
        const d=(v-z)*Math.cos(t)-(u-x)*Math.sin(t);
        if(Math.abs(w)>.697||d<-.812||d>2.008)continue;
        assert.ok(y>-.004&&y<(i===1?.91:1.667));
        if(y>1.39)hits[i][0]++;
        if(d>1.72)hits[i][1]++;
        if(Math.abs(Math.hypot(d,y-.351)-.34)<.009&&Math.abs(w)>.568)hits[i][w<0?2:3]++;
        owners++;
      }
      assert.equal(owners,1);
    }
    for(const [i,[high,grip,left,right]] of hits.entries()){
      assert.equal(high>0,i!==1);
      assert.ok(grip>20&&left>=36&&right>=36);
    }
    handcarts.dispose();handcarts.dispose();
    assert.equal(getReleased(),2);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const work=globalThis.__koopWork;
    try{
      let resume;
      globalThis.__koopWork={async run(it){
        assert.ok(!it.next().done);
        await new Promise(r=>{resume=r;});
        assert.ok(it.next().done);
      }};
      const slow=open();
      slow.dispose();resume();await slow.ready;
      assert.equal(scene.children.length,0);
    }finally{
      if(work===undefined)delete globalThis.__koopWork;else globalThis.__koopWork=work;
    }
    console.log('[PASS] Hyesan freight',tris,'triangles',bytes,'bytes, 3 carts, 6 wheels');
  }
  {
    const site=hyStation;
    const hall=decoder(T,inflateRawSync(read('north/hyesan-station.bin')).buffer);
    const owner={},deck=hall.directory.get(site.key);
    assert.equal(deck.inclines.length,24);
    const walls=landmarkContacts(site,deck,(b,rise)=>world.north.registerTread(b,owner,rise));
    const a=site.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const pt=(u,v)=>[site.x+c*u-s*v,site.z+s*u+c*v];
    collider.addExtra(walls);
    const base=collider.extra.length;
    // Follow both edges through all changes of grade and walk past the
    // four sets of bench legs. Sample just off the slab joints as well.
    for(let i=1;i<island.length;i++){
      const [l,y,f,g]=island[i-1],[r,h,p,q]=island[i];
      for(const t of [.001,.25,.5,.75,.999]){
        const u=l+(r-l)*t;
        const left=f+t*(p-f),right=g+t*(q-g);
        const level=site.y+y+t*(h-y);
        for(const v of [left+.58,left+2.78,right-2.31,right-.58]){
          const [x,z]=pt(u,v);
          assert.ok(Math.abs(surfaceAt(x,z)-level)<.002);
          assert.ok(!collider.push({x,z},.4,level+.04));
        }
        for(const v of [left-1,right+1])assert.equal(world.north.railPlatform(...pt(u,v)),undefined);
      }
    }
    for(const k of [-4,-2,1,4]){
      const u=19.2+8.84*k+4.18,[x,z]=pt(u,-35.31);
      const level=world.north.railPlatform(x,z);
      const hit=collider.push({x,z},.38,level+.45);
      assert.ok(hit&&Math.abs(hit.b.top-level-.957)<.002);
    }
    const open=(terrain=world.north.terrain)=>traveller({T,scene,terrain,sites:[site],collider});
    const pref=globalThis.matchMedia,game=globalThis.__game;
    const reduce={matches:false},weather={mode:'clear'};
    let hour=5;
    try{
      globalThis.matchMedia=()=>reduce;
      globalThis.__game={weather,clockH:()=>hour};
      const worker=open();
      await worker.ready;
      const mesh=scene.getObjectByName('KP Hyesan traveller');
      assert.ok(mesh?.isSkinnedMesh&&!mesh.visible);
      const shade=mesh.children[0],here=mesh.position;
      const {width,height}=mesh.material.map.image;
      const bones=mesh.skeleton.bones;
      let bytes=Math.ceil(width*height*4*4/3)+bones.length*16*4,tris=0;
      for(const owner of [mesh,shade]){
        const g=owner.geometry;
        tris+=g.index.count/3;
        for(const a of [g.index,...Object.values(g.attributes)])bytes+=a.array.byteLength;
        assert.ok(g.attributes.position.array.every(Number.isFinite));
      }
      assert.ok(tris<20000&&bytes<2e6);
      const {x,y,z}=here;
      assert.ok(Math.abs(y-surfaceAt(x,z))<.002);
      assert.ok(Math.abs(x-site.x-c*21.46-s*36)<.001);
      assert.ok(Math.abs(z-site.z-s*21.46+c*36)<.001);
      const near={x:x-2,z:z+1};
      worker.watch(undefined,near,0);
      assert.ok(!mesh.visible);
      hour=8;
      worker.watch(undefined,here,0);
      assert.ok(!mesh.visible,'No overlapping arrival');
      worker.watch(undefined,near,0);
      assert.ok(mesh.visible);
      assert.equal(collider.extra.length,base+4);
      assert.ok(collider.push({x,z},.31,y+.5));
      // Walk past the central pillar and luggage along the track side.
      for(let n=0;n<169;n++){
        const u=17.3+n*.05,v=-37.33;
        const x=site.x+c*u-s*v,z=site.z+s*u+c*v;
        assert.ok(!collider.push({x,z},.42,surfaceAt(x,z)+.017));
      }
      const bone=n=>mesh.skeleton.getBoneByName(n);
      const first=bone('load1').position.clone();
      const end=new T.Vector3(),dir=new T.Vector3();
      for(let t=0;t<=12000;t+=50){
        worker.watch(undefined,near,t);
        for(const k of [-1,1]){
          const arm=bone('arm'+k),fore=bone('fore'+k),hand=bone('load'+k);
          end.copy(arm.position).add(dir.set(0,-.321,0).applyQuaternion(arm.quaternion));
          assert.ok(end.distanceTo(fore.position)<.0001);
          end.copy(fore.position).add(dir.set(0,-.275,0).applyQuaternion(fore.quaternion));
          assert.ok(end.distanceTo(hand.position)<.0001);
          assert.ok(hand.position.y>.77);
        }
        if(t===5600)assert.ok(bone('load1').position.y>first.y+.1);
        if(t===2500)assert.ok(bone('head').rotation.y>.71);
        if(t===9400)assert.ok(bone('head').rotation.y<-.61);
      }
      assert.ok(bone('load1').position.distanceTo(first)<.001);
      reduce.matches=true;
      worker.watch(9,near,0);
      const fixed=bone('load1').position.clone();
      worker.watch(9,near,5600);
      assert.ok(fixed.equals(bone('load1').position));
      assert.ok(bone('head').rotation.y>.71);
      reduce.matches=false;
      worker.watch(9,{x:x+51,z},9500);
      assert.ok(fixed.equals(bone('load1').position));
      worker.watch(9,near,9500);
      assert.ok(bone('head').rotation.y<-.61);
      // The canopy shelters the passenger from ordinary rain or snow.
      for(const [sky,show] of [['rain',true],['storm',false],['snow',true]]){
        weather.mode=sky;worker.watch(10,near,0);
        assert.equal(mesh.visible,show);
        assert.equal(collider.extra.length,base+(show?4:0));
      }
      worker.watch(19,near,0);
      assert.ok(!mesh.visible);
      assert.equal(collider.extra.length,base);
      worker.watch(12,near,0);
      let released=0;
      for(const part of [mesh.geometry,mesh.material,mesh.material.map,shade.geometry,shade.material])
        part.addEventListener('dispose',()=>released++);
      worker.dispose();worker.dispose();
      assert.equal(released,5);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
      let finish;
      const late=open(()=>new Promise(r=>{finish=r;}));
      late.dispose();finish(null);await late.ready;
      assert.equal(scene.children.length,0);
      console.log('[PASS] Hyesan traveller',tris,'triangles',bytes,'bytes, bags, clock and release');
    }finally{
      collider.removeExtra(walls);
      world.north.releaseTreads(owner);
      assert.equal(world.north.railPlatform(...pt(21.46,-36)),undefined);
      if(game===undefined)delete globalThis.__game;else globalThis.__game=game;
      if(pref===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=pref;
    }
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
    console.log('[PASS] Rajin fishing village,',houses.length,'homes,',steps,'steps');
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
    const {x,z,angle}=hoeryongShop,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const point=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const label='회령공업품상점';
    const place=world.north.places.find(p=>p.name===label);
    assert.equal(place?.en,'Hoeryong Industrial Goods Store');
    const pins=JSON.parse(read('data/peninsula.json')).places.filter(r=>r[0]===label);
    assert.equal(pins.length,1);
    const [,en,lat,lon,kind]=pins[0],origin=manifest.origin;
    assert.equal(en,place.en);
    assert.equal(kind,place.kind);
    assert.ok(Math.hypot((lon-origin.lon)*origin.kx-place.x,(origin.lat-lat)*origin.kz-place.z)<.01);
    const [doorX,doorZ]=point(11.197,.38);
    assert.ok(Math.hypot(place.x-doorX,place.z-doorZ)<.01);
    const [px,pz,yaw]=world.north.view(label,place.x,place.z);
    const [u,v]=point(7.54,16.36);
    assert.ok(Math.hypot(px-u,pz-v)<.01);
    assert.ok(Math.abs(yaw-Math.atan2(px-doorX,pz-doorZ))<.001);
    const make=(terrain=world.north.terrain)=>shopfront({T,scene,sites:[hoeryongShop],collider,terrain});
    const view=make();
    await view.ready;
    assert.equal(scene.children.length,1);
    const {tris,bytes,getReleased}=measure(scene);
    assert.ok(tris<20000&&bytes<2e6);
    const mesh=scene.getObjectByName('KP Hoeryong shopfront');
    const {data,width,height}=mesh.material.map.image;
    assert.equal(width,512);assert.equal(height,256);
    for(let i=0;i<7;i++){
      const index=((height-1-19)*width+6+i*64)*4;
      assert.equal(data[index+2]>data[index],i<2,'Two blue and five red letter plates');
    }
    assert.equal(collider.extra.length,base+10);
    const blocked=([x,z])=>!!collider.push({x,z},.43,surfaceAt(x,z)+.5);
    assert.ok(!blocked([px,pz]));
    for(const offset of [11.197,52.785]){
      assert.ok(blocked(point(offset,.71)));
      assert.ok(!blocked(point(offset,1.19)));
    }
    // Walk both sloping pavements, with a separate probe just inside the wall.
    for(const side of [false,true]){
      const l=side?47.56:70.38;
      for(let p=.03;p<l;p+=.37){
        const at=d=>side?point(.0743*p-.99724*d-3.531,.99724*p+.0743*d-47.43):point(p,d);
        assert.ok(!blocked(at(1.55)),'Footway '+[side,p]);
        assert.ok(blocked(at(-1.24)),'Shop wall '+[side,p]);
      }
    }
    view.dispose();view.dispose();
    assert.equal(getReleased(),3);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    let resolve;
    const late=make(()=>new Promise(r=>{resolve=r;}));
    late.dispose();resolve(null);await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Hoeryong shopfront',tris,'triangles',bytes,'bytes, two pavements');
  }
  {
    const site=hoeryongShop,a=site.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const x=site.x-4.198*c-7.862*s,z=site.z-4.198*s+7.862*c;
    const make=(terrain=world.north.terrain)=>flowerbed({T,scene,terrain,sites:[hoeryongGarden],collider});
    const view=make();
    const winter=()=>({k:'bare'});
    view.watch(winter);
    await view.ready;
    const {tris,bytes,getReleased}=measure(scene);
    const mesh=scene.getObjectByName('KP Hoeryong flowerbed');
    assert.equal(scene.children.length,1);
    assert.equal(collider.extra.length,base+1);
    assert.ok(tris<20000&&bytes<2e6);
    assert.ok(Math.hypot(mesh.position.x-x,mesh.position.z-z)<.001);
    const {geometry:g}=mesh;
    const count=()=>g.drawRange.count;
    const dirt=count();
    let reads=0;
    const spring=()=>{reads++;return {k:'spring'};};
    const now=Date.UTC(2026,3,15);
    for(let i=0;i<8;i++)view.watch(spring,now+i*1000);
    assert.equal(reads,1);
    const leaves=count();
    view.watch(()=>({k:'summer'}));
    assert.ok(0<dirt&&dirt<leaves&&leaves<count());
    assert.equal(count(),g.index.count);
    view.watch(()=>({k:'autumn',a:.25}));
    assert.equal(count(),leaves);
    view.watch(()=>({k:'autumn',a:.81}));
    assert.equal(count(),dirt);
    assert.equal(dirt%3+leaves%3,0);
    const {position}=g.attributes;
    // Check every stone where the curved lip meets the pavement.
    for(let i=0;i<64;i++){
      const t=-Math.PI*i/32;
      function point(d){
        const u=(3.05+d)*Math.cos(t),v=(2.38+d)*Math.sin(t);
        return [x+c*u-s*v,z+s*u+c*v];
      }
      const blocked=([x,z])=>!!collider.push({x,z},.418,surfaceAt(x,z)+.47);
      assert.ok(blocked(point(.31)));
      assert.ok(!blocked(point(.54)));
      const [px,pz]=point(.133);
      const floor=surfaceAt(px,pz);
      let curb=false;
      for(let j=0;j<position.count;j++){
        if(Math.abs(position.getX(j)+x-px)>.002||Math.abs(position.getZ(j)+z-pz)>.002)continue;
        if(Math.abs(position.getY(j)+mesh.position.y-floor-.112)<.002){curb=true;break;}
      }
      assert.ok(curb,'Kerb follows the grade at '+i);
    }
    view.dispose();view.dispose();
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    assert.equal(getReleased(),3);
    let resolve;
    const late=make(()=>new Promise(r=>{resolve=r;}));
    late.dispose();resolve(null);await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Hoeryong flowerbed',tris,'triangles',bytes,'bytes, curved rim and seasons');
  }
  {
    const site=hoeryongGarden;
    const make=(terrain=world.north.terrain)=>flags({T,scene,terrain,sites:[site]});
    const old=globalThis.matchMedia,quiet={matches:false};
    globalThis.matchMedia=()=>quiet;
    try{
      const view=make();
      await view.ready;
      assert.equal(scene.children.length,1);
      const mesh=scene.getObjectByName('KP Hoeryong flags');
      const {geometry:g,morphTargetInfluences:w}=mesh;
      const {tris,bytes,getReleased}=measure(scene);
      const {position,uv}=g.attributes;
      const shapes=g.morphAttributes.position;
      const cpu=shapes.reduce((n,channel)=>n+channel.array.byteLength,0);
      const atlas=position.count*shapes.length*16;
      assert.ok(tris<20000&&bytes+cpu+atlas<2e6);
      assert.ok(g.morphTargetsRelative);
      assert.equal(shapes.length,3);
      const lead=[];
      let fly,tip=0;
      for(let j=0;j<position.count;j++){
        const u=Math.round(uv.getX(j)*512);
        if(u===4||u===240)lead.push(j);
        if(u===220||u===456){
          const dy=position.getY(j);
          if(dy>tip){fly=j;tip=dy;}
        }
      }
      assert.equal(lead.length,13*7*2,'Two vertices per leading edge, seven panels on each flag');
      assert.ok(tip>6);
      const v=new T.Vector3(),fixed=new T.Vector3(),rest=new T.Vector3().fromBufferAttribute(position,fly);
      let swing=0;
      for(let t=0;t<2800;t+=37){
        view.frame(t,site);
        assert.ok(w.every(Number.isFinite));
        for(const j of lead){
          mesh.getVertexPosition(j,v);
          assert.ok(v.distanceTo(fixed.fromBufferAttribute(position,j))<1e-6);
        }
        swing=Math.max(swing,mesh.getVertexPosition(fly,v).distanceTo(rest));
      }
      assert.ok(swing>.04&&swing<.3);
      view.frame(357,{x:site.x+110,z:site.z});
      assert.ok(w.every(a=>a===0));
      view.frame(357,site);
      assert.ok(w.some(a=>Math.abs(a)>.1));
      quiet.matches=true;
      view.frame(513,site);
      assert.ok(w.every(a=>a===0));
      view.dispose();view.dispose();view.frame(574,site);
      assert.equal(getReleased(),3);
      assert.equal(scene.children.length,0);
      let resolve;
      const late=make(()=>new Promise(r=>{resolve=r;}));
      late.dispose();resolve(null);await late.ready;
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
      console.log('[PASS] Hoeryong flags',tris,'triangles',bytes+cpu+atlas,'bytes, fixed hoists and reduced motion');
    }finally{
      if(old===undefined)delete globalThis.matchMedia;
      else globalThis.matchMedia=old;
    }
  }
  {
    const site=hoeryongShop,a=site.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const point=(u,v)=>[site.x+c*u-s*v,site.z+s*u+c*v];
    const make=(terrain=world.north.terrain)=>posterWagon({T,scene,terrain,sites:[site],collider});
    const view=make();
    await view.ready;
    assert.equal(scene.children.length,1);
    const {tris,bytes,getReleased}=measure(scene);
    assert.ok(tris<20000&&bytes<2e6);
    const mesh=scene.getObjectByName('KP Hoeryong poster wagon');
    const {width,height}=mesh.material.map.image;
    assert.equal(width,512);assert.equal(height,512);
    const [x,z]=point(2.913,2.984);
    assert.ok(Math.hypot(mesh.position.x-x,mesh.position.z-z)<.001);
    assert.ok(Math.abs(mesh.rotation.y+a+6.25*Math.PI/180)<.001);
    // The pavement falls across the four tyres. Measure the lowest point of
    // each small wheel against its own patch of ground in world coordinates.
    const contact=[Infinity,Infinity,Infinity,Infinity],p=new T.Vector3();
    const pos=mesh.geometry.attributes.position;
    for(let i=0;i<pos.count;i++){
      p.fromBufferAttribute(pos,i);
      if(p.y>.39)continue;
      const j=(p.x<0?0:1)+(p.z<0?0:2);
      p.applyMatrix4(mesh.matrix);
      contact[j]=Math.min(contact[j],p.y-surfaceAt(p.x,p.z));
    }
    assert.ok(contact.every(d=>Math.abs(d)<.002),'Caster heights '+contact);
    assert.equal(collider.extra.length,base+2);
    const hit=([x,z],h)=>!!collider.push({x,z},.43,surfaceAt(x,z)+h);
    assert.ok(hit([x,z],.4)&&hit([x,z],3.14));
    for(let i=0;i<56;i++)assert.ok(!hit(point(i*.124,1.55),.5));
    releaseOwned(view,mesh.geometry);
    assert.equal(getReleased(),3);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    let resolve;
    const late=make(()=>new Promise(r=>{resolve=r;}));
    late.dispose();resolve(null);await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Hoeryong poster wagon',tris,'triangles',bytes,'bytes, tyre contact and passage');
  }
  {
    const site=hoeryongShop,old=globalThis.matchMedia,game=globalThis.__game;
    const quiet={matches:false},weather={mode:'clear'};
    const make=(terrain=world.north.terrain)=>shopBicycle({T,scene,sites:[site],terrain});
    try{
      let hour=6,now=0;
      globalThis.matchMedia=()=>quiet;
      globalThis.__game={weather,clockH:()=>hour};
      const cycle=make();
      await cycle.ready;
      const mesh=scene.getObjectByName('KP Hoeryong roadster');
      assert.ok(mesh?.isSkinnedMesh&&!mesh.visible);
      const bone=n=>mesh.skeleton.getBoneByName(n);
      let bytes=mesh.skeleton.bones.length*64,tris=0,released=0;
      for(const part of [mesh,mesh.children[0]]){
        const g=part.geometry;
        for(const a of [g.index,...Object.values(g.attributes)]){
          bytes+=a.array.byteLength;
          assert.ok(a.array.every(Number.isFinite));
        }
        tris+=g.index.count/3;
        for(const r of [g,part.material])r.addEventListener('dispose',()=>released++);
      }
      assert.ok(tris<20000&&bytes<2e6);
      const ticks=(n,p=site,h)=>{
        for(let i=0;i<n;i++)cycle.frame(now+=40,p,h);
        return mesh.visible;
      };
      const here=mesh.position,p=new T.Vector3(),q=new T.Vector3();
      const local=(u,h,v)=>p.set(u,h,v).applyQuaternion(mesh.quaternion).add(here);
      const clearance=(joint,x,y)=>{
        const b=bone(joint);
        q.set(x,y,0).applyQuaternion(b.quaternion).add(b.position);
        local(q.x,q.y,q.z);
        return p.y-surfaceAt(p.x,p.z);
      };
      assert.equal(ticks(1),false);
      hour=7;
      assert.ok(ticks(1));
      const home=here.clone();
      ticks(170);
      const obstacle=local(2.96,0,0).clone(),prev=here.clone();
      ticks(26,obstacle);
      assert.ok(here.distanceTo(prev)<.61);
      const stop=here.clone();
      ticks(21,obstacle);
      assert.ok(here.distanceTo(stop)<.001);
      ticks(44);
      assert.ok(here.distanceTo(stop)>1.19);
      // Follow a full pass on the grade. A freewheel lets both pedals
      // stand still. Wheel travel and the elbow are constrained separately.
      let moving=0,idle=0;
      const arm=bone('cuff-1'),bike=bone('bike'),hub=bone('wheel1');
      let turn=hub.rotation.z;
      prev.copy(here);
      for(let i=0;i<2190;i++){
        if(!ticks(1))continue;
        const step=Math.hypot(here.x-prev.x,here.z-prev.z);
        if(step<.001)idle++;
        else if(step<.05){
          assert.ok(Math.abs((turn-hub.rotation.z)*.335-step)<.0001);
          moving++;
        }
        prev.copy(here);
        turn=hub.rotation.z;
        p.set(0,-.275,0).applyQuaternion(arm.quaternion).add(arm.position);
        q.set(.146,1.116-.335,.269).applyQuaternion(bike.quaternion).add(bike.position);
        assert.ok(p.distanceTo(q)<.001,'Wrist at the grip');
        let low=1;
        for(const s of [-1,1]){
          assert.ok(Math.abs(clearance('wheel'+s,0,0)-.335)<.001);
          const gap=Math.min(clearance('shoe'+s,-.078,-.081),clearance('shoe'+s,.192,-.081));
          assert.ok(gap>-.003&&gap<.09);
          low=Math.min(low,gap);
          if(i%12===0){
            const {x,z}=local(s*.54,0,0);
            assert.ok(!collider.push({x,z},.39,here.y+.335));
          }
        }
        assert.ok(low<.007);
      }
      assert.ok(moving>1250&&idle>100);
      quiet.matches=true;
      ticks(12);
      const gaze=bone('head').quaternion.clone();
      ticks(40);
      assert.ok(here.distanceTo(home)<.001&&bone('head').quaternion.equals(gaze));
      hour=18;
      assert.equal(ticks(1),false);
      assert.equal(ticks(1,site,12),true);
      for(weather.mode of ['storm','rain','snow'])assert.equal(ticks(1,site,12),false);
      cycle.dispose();cycle.dispose();
      assert.equal(released,4);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
      let load;
      const late=make(()=>new Promise(fn=>{load=fn;}));
      late.dispose();load(null);await late.ready;
      assert.equal(scene.children.length,0);
      console.log('[PASS] Hoeryong bicycle',tris,'triangles',bytes,'bytes, rolling, grip and yielding');
    }finally{globalThis.matchMedia=old;globalThis.__game=game;}
  }
  {
    const site=hoeryongSquare,a=site.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const point=(u,v)=>[site.x+c*u-s*v,site.z+s*u+c*v];
    const make=(terrain=world.north.terrain)=>starPillars({T,scene,sites:[site],terrain,collider});
    const view=make();await view.ready;
    assert.equal(scene.children.length,1);
    const {tris,bytes,getReleased}=measure(scene);
    assert.ok(tris<20000&&bytes<2e6);
    const mesh=scene.getObjectByName('KP Hoeryong pillars');
    const p=new T.Vector3(),pos=mesh.geometry.attributes.position;
    const hit=([x,z],h)=>!!collider.push({x,z},.43,surfaceAt(x,z)+h);
    assert.equal(collider.extra.length,base+4);
    for(const side of [-1,1]){
      // The ground rises about 43 cm between the two plinths.
      const u=side*23.05,[x,z]=point(u,0),ground=surfaceAt(x,z);
      let top=-Infinity,low=Infinity;
      for(let i=0;i<pos.count;i++){
        p.fromBufferAttribute(pos,i);
        if(p.x*side<0)continue;
        p.applyMatrix4(mesh.matrix);
        top=Math.max(top,p.y-ground);
        low=Math.min(low,p.y-surfaceAt(p.x,p.z));
      }
      assert.ok(Math.abs(top-13.892)<.01&&low<-.3);
      assert.ok(hit([x,z],.55)&&hit([x,z],9));
      assert.ok(hit(point(u+1.57,1.29),.57));
      assert.ok(!hit(point(u+1.57,1.29),4));
      for(const sign of [-1,1])for(let i=-28;i<=28;i++){
        assert.ok(!hit(point(u+sign*2.18,i*.1),.45));
        assert.ok(!hit(point(u+i*.1,sign*1.9),.45));
      }
    }
    for(let i=-74;i<=74;i++)assert.ok(!hit(point(i*.275,0),.45));
    releaseOwned(view,mesh.geometry);
    assert.equal(getReleased(),3);
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
    let resolve;
    const late=make(()=>new Promise(r=>{resolve=r;}));
    late.dispose();resolve(null);await late.ready;
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
    console.log('[PASS] Hoeryong pillars',tris,'triangles',bytes,'bytes, stepped ground and walking clearance');
  }
  {
    const site=hoeryongAvenue;
    const make=()=>avenueRoofs({T,scene,sites:[site],collider});
    const view=make();await view.ready;
    assert.equal(scene.children.length,1);
    const mesh=scene.getObjectByName('KP Hoeryong roofs');
    const {tris,bytes,getReleased}=measure(scene);
    assert.ok(tris<20000&&bytes<2e6);
    const faces=collider.extra.slice(base);
    assert.equal(faces.filter(b=>b.ridge).length,20);
    assert.equal(faces.length,36);
    mesh.updateMatrixWorld(true);
    const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,21);
    // One point on every sheet, vent and rain hat. A roof is landable
    // from above but cannot pull someone up from the pavement below.
    for(const b of faces){
      const p=b.pts;
      assert.ok(b.walkableRoof);
      const x=(p[0]+p[2]+p[4])/3,z=(p[1]+p[3]+p[5])/3;
      ray.ray.origin.set(x,264,z);
      const y=ray.intersectObject(mesh)[0]?.point.y;
      const top=collider.roofAt(x,z,Infinity);
      assert.ok(Math.abs(y-top)<.08,'Surface at '+[x,z,y,top]);
      assert.ok(collider.roofAt(x,z,Infinity,.6,surfaceAt(x,z)+2.8)<site.y+10.01);
    }
    for(const {wall,top} of streetBlocks)for(let j=0;j<wall.length;j++){
      const [u,v]=wall[j],[m,n]=wall[(j+1)%wall.length],len=Math.hypot(m-u,n-v);
      for(let i=0;i<6;i++){
        const t=(i+.5)/6;
        const x=site.x+u+t*(m-u)-(n-v)*.387/len;
        const z=site.z+v+t*(n-v)+(m-u)*.387/len;
        assert.ok(collider.roofAt(x,z,Infinity)>site.y+top+.12);
        assert.ok(!collider.push({x,z},.18,surfaceAt(x,z)+.6));
      }
    }
    releaseOwned(view,mesh.geometry);
    assert.equal(getReleased(),3);assert.equal(collider.extra.length,base);
    const late=make();
    late.dispose();await late.ready;
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
    console.log('[PASS] Hoeryong roofs',tris,'triangles',bytes,'bytes, sloping landings and free eaves');
  }
  {
    const site=hoeryongAvenue;
    const make=(terrain=world.north.terrain)=>avenueWindows({T,scene,sites:[site],terrain,collider});
    const view=make();await view.ready;
    assert.equal(scene.children.length,1);
    const mesh=scene.getObjectByName('KP Hoeryong windows');
    const {tris,bytes,getReleased}=measure(scene);
    assert.ok(tris<20000&&bytes<2e6);
    assert.equal(collider.extra.length,base+32);
    // The two streets slope in different directions. Check the sill,
    // both doorways on each long wall, and the clear strip beyond.
    let doors=0;
    for(const {wall} of streetBlocks)for(let j=0;j<wall.length;j++){
      const [u,v]=wall[j],[m,n]=wall[(j+1)%wall.length];
      const len=Math.hypot(m-u,n-v),c=(m-u)/len,s=(n-v)/len;
      const hit=(t,a)=>{
        const x=site.x+u+c*t-s*a,z=site.z+v+s*t+c*a;
        return !!collider.push({x,z},.43,surfaceAt(x,z)+.62);
      };
      let entry=false;
      for(let t=2.4;t<len-2.4;t+=.271){
        assert.ok(hit(t,.59));
        assert.ok(!hit(t,.959));
        const contact=hit(t,.885);
        if(contact&&!entry)doors++;
        entry=contact;
      }
    }
    assert.equal(doors,8);
    releaseOwned(view,mesh.geometry);
    assert.equal(getReleased(),3);
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
    let resolve;
    const late=make(()=>new Promise(r=>{resolve=r;}));
    late.dispose();resolve(null);await late.ready;
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
    console.log('[PASS] Hoeryong windows',tris,'triangles',bytes,'bytes, eight doorways and twelve walls');
  }
  {
    const site=hoeryongSquare,a=site.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const hit=(u,v)=>{
      const x=site.x+c*u-s*v,z=site.z+s*u+c*v;
      return !!collider.push({x,z},.43,surfaceAt(x,z)+.33);
    };
    const make=(terrain=world.north.terrain)=>stonePlanters({T,scene,sites:[site],terrain,collider});
    const view=make();await view.ready;
    const mesh=scene.getObjectByName('KP Hoeryong stone planters');
    assert.equal(scene.children.length,1);
    const {tris,bytes,getReleased}=measure(scene);
    assert.ok(tris<20000&&bytes<2e6);
    assert.equal(collider.extra.length,base+4);
    for(const side of [-1,1])for(let i=-40;i<=40;i++){
      assert.ok(hit(-32.775+i*.157,.221));
      assert.ok(!hit(-32.775+i*.157,.221+side*1.201));
      assert.ok(hit(27.396,-4.275+i*.127));
      assert.ok(!hit(27.396+side*1.201,-4.275+i*.127));
    }
    const count=(k,a=0)=>{
      view.watch(()=>({k,a}));
      return mesh.geometry.drawRange.count;
    };
    const winter=count('bare'),leaves=count('spring'),all=count('summer');
    assert.ok(winter>0&&winter<leaves&&leaves<all);
    assert.equal(all,tris*3);
    assert.equal(count('autumn',.37),leaves);
    assert.equal(count('autumn',.86),winter);
    releaseOwned(view,mesh.geometry);
    assert.equal(getReleased(),3);assert.equal(collider.extra.length,base);
    let resolve;
    const late=make(()=>new Promise(r=>{resolve=r;}));
    late.dispose();resolve(null);await late.ready;
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
    console.log('[PASS] Hoeryong stone planters',tris,'triangles',bytes,'bytes, two pavements and four seasons');
  }
  {
    const site=hoeryongSquare,a=site.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const make=(terrain=world.north.terrain)=>conifers({T,scene,sites:[site],terrain,collider});
    const view=make();await view.ready;
    assert.equal(scene.children.length,1);
    const mesh=scene.getObjectByName('KP Hoeryong conifers');
    const {tris,bytes,getReleased}=measure(scene);
    assert.ok(tris<20000&&bytes<2e6);
    const {data}=mesh.material.map.image;
    assert.ok(mesh.material.alphaTest>0);
    for(let i=0;i<3;i++){
      let needles=0;
      for(let y=0;y<256;y++)for(let x=0;x<152;x++){
        if(data[4*(512*y+i*152+x)+3]){
          assert.ok(x>=4&&x<=146&&y>=5&&y<=250);
          needles++;
        }
      }
      assert.ok(needles>10000&&needles<23000);
    }
    const trees=collider.extra.slice(base);
    assert.equal(trees.length,11);
    for(const b of trees){
      const x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2;
      const h=surfaceAt(x,z);
      assert.ok(Math.abs(h-b.low-.22)<.01);
      assert.ok(collider.push({x,z},.43,h+.51));
      for(let j=-3;j<=3;j++)for(const side of [-1,1]){
        const u=.823*side,v=j*.185;
        assert.ok(!collider.push({x:x+c*u-s*v,z:z+s*u+c*v},.43,h+.51));
        assert.ok(!collider.push({x:x+c*v-s*u,z:z+s*v+c*u},.43,h+.51));
      }
    }
    releaseOwned(view,mesh.geometry);
    assert.equal(getReleased(),3);assert.equal(collider.extra.length,base);
    let resolve;
    const late=make(()=>new Promise(r=>{resolve=r;}));
    late.dispose();resolve(null);await late.ready;
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
    console.log('[PASS] Hoeryong conifers',tris,'triangles',bytes,'bytes, eleven trunks and needle masks');
  }
  {
    const site=hoeryongSquare,a=site.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const make=(terrain=world.north.terrain)=>avenueWillows({T,scene,sites:[site],terrain,collider});
    const view=make();
    let season='bare';
    const read=()=>({k:season});
    view.watch(read,0);
    await view.ready;
    assert.equal(scene.children.length,1);
    const mesh=scene.getObjectByName('KP Hoeryong willows');
    const {tris,bytes,getReleased}=measure(scene);
    assert.ok(mesh.isInstancedMesh&&mesh.count===18&&tris<20000&&bytes<2e6);
    const g=mesh.geometry,map=mesh.material.map;
    const mask=()=>{
      let count=0;
      for(let j=0;j<256;j++)for(let i=0;i<456;i++)if(map.image.data[4*(512*j+i)+3])count++;
      return count;
    };
    const twigs=mask(),bare=g.drawRange.count;
    assert.ok(twigs>4000&&bare<g.index.count&&bare>0);
    let version=map.version;
    assert.ok(version>0);
    for(const [i,k] of ['spring','summer','autumn','bare'].entries()){
      season=k;
      const time=(i+1)*86400000;
      view.watch(read,time);
      assert.equal(map.version,++version);
      view.watch(read,time+2000);
      view.watch(read,time+86400000-36000000);
      assert.equal(map.version,version);
      assert.equal(g.drawRange.count,k==='bare'?bare:g.index.count);
      if(k==='bare')assert.equal(mask(),twigs);
      else assert.ok(mask()>twigs*3);
    }
    const trees=collider.extra.slice(base);
    assert.equal(trees.length,36);
    for(let i=0;i<trees.length;i+=2){
      const {x0,x1,z0,z1}=trees[i],x=(x0+x1)/2,z=(z0+z1)/2;
      const h=surfaceAt(x,z);
      const hit=(u,v,y)=>!!collider.push({x:x+c*u-s*v,z:z+s*u+c*v},.43,h+y);
      assert.ok(hit(.57,0,.31)&&hit(.14,0,1.41));
      for(const side of [-1,1]){
        assert.ok(!hit(side*1.24,0,.31)&&!hit(0,side*1.24,.31));
        assert.ok(!hit(side*.74,0,1.41));
      }
    }
    releaseOwned(view,mesh.geometry);
    assert.equal(getReleased(),4);assert.equal(collider.extra.length,base);
    let resolve;
    const late=make(()=>new Promise(r=>{resolve=r;}));
    late.watch(read);late.dispose();resolve(null);await late.ready;
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
    console.log('[PASS] Hoeryong willows',tris,'triangles',bytes,'bytes, four seasons and eighteen wells');
  }
  {
    const site=hoeryongSquare,a=site.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const point=(u,v)=>({x:site.x+c*u-s*v,z:site.z+s*u+c*v});
    const outside=[point(-39,46),point(0,80.5),point(37,5),point(1,-84),point(25,-45)];
    const inside=[point(0,2),point(6,44),point(1,-48),point(16.8,-74),point(-31,40)];
    const row=[...outside,...inside];
    assert.deepEqual(world.north.filterProps(row),outside);
    const trees=new Float32Array(row.length*16);
    for(const [i,p] of row.entries()){
      trees[i*16+12]=p.x;trees[i*16+14]=p.z;
    }
    const built={tx:489,tz:-1082,trees0Mats:trees};
    world.north.clearTrees(built);
    assert.equal(built.trees0Mats.length,16*outside.length);
    for(const [i,p]of outside.entries()){
      const t=built.trees0Mats;
      assert.ok(Math.hypot(t[16*i+12]-p.x,t[16*i+14]-p.z)<.05);
    }
    const make=(terrain=world.north.terrain)=>squareLamps({T,scene,sites:[site],terrain,collider});
    const view=make(),june=Date.UTC(2026,4,31,15),july=Date.UTC(2026,5,30,15);
    view.watch(22,june);
    await view.ready;
    const mesh=scene.getObjectByName('KP Hoeryong lamps');
    assert.equal(scene.children.length,1);
    const glass=mesh.material.emissiveMap,g=mesh.geometry;
    const {tris,bytes,getReleased}=measure(scene);
    const total=bytes+glass.image.data.byteLength;
    assert.ok(tris<20000&&total<2e6);
    let cleaned=0;
    glass.addEventListener('dispose',()=>cleaned++);
    const lamps=collider.extra.slice(base);
    assert.equal(lamps.length,4);
    for(const b of lamps){
      const x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2,h=surfaceAt(x,z);
      const hit=(u,v)=>!!collider.push({x:x+c*u-s*v,z:z+s*u+c*v},.43,h+.51);
      assert.ok(hit(0,0)&&hit(.61,0));
      for(const sign of [-1,1])assert.ok(!hit(.92*sign,0)&&!hit(0,.92*sign));
    }
    const centre=()=>glass.image.data[16];
    assert.equal(g.drawRange.count,g.index.count);
    assert.ok(centre()>191&&centre()>glass.image.data[464]);
    for(let y=0;y<16;y++){
      assert.ok(!glass.image.data.slice(y*32,y*32+16).some(Boolean));
    }
    const version=glass.version;
    view.watch(5.9,july-1);
    assert.equal(glass.version,version);
    assert.equal(g.drawRange.count,g.index.count);
    view.watch(6,july);
    const plain=g.drawRange.count;
    assert.ok(plain>0&&plain<g.index.count);
    assert.equal(centre(),0);
    view.watch(18,june-1);
    assert.ok(centre()>191);
    assert.equal(g.drawRange.count,plain);
    view.watch(12,june);
    assert.equal(g.drawRange.count,g.index.count);
    assert.equal(centre(),0);
    releaseOwned(view,g);
    assert.equal(cleaned,1);assert.equal(getReleased(),3);
    assert.equal(collider.extra.length,base);
    let resolve;
    const late=make(()=>new Promise(r=>{resolve=r;}));
    late.watch(22,june);late.dispose();resolve(null);await late.ready;
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
    console.log('[PASS] Hoeryong square lamps',tris,'triangles',total,'bytes, June signs and four night lenses');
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
    assert.ok(grove.ripe);
    grove.watch(season);
    assert.equal(map.version,version,'No repaint on the next frame');
    const layers=[];
    for(const k of ['spring','summer','bare']){
      grove.watch(()=>({k}),Date.UTC(2026,6,9));
      assert.ok(!grove.ripe);
      assert.ok(geometry.drawRange.count<geometry.index.count);
      assert.notDeepEqual(map.image.data,autumn);
      for(const layer of layers)assert.notDeepEqual(map.image.data,layer);
      layers.push(map.image.data.slice());
    }
    const winter=geometry.drawRange.count/3;
    grove.watch(()=>({k:'summer'}),Date.UTC(2026,8,20));
    assert.ok(grove.ripe);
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
    // The apple the worker holds is on the near side of the second row.
    // Verify the plant before measuring the independent figure below.
    const {position:pts,uv}=geometry.attributes;
    const [fx,fz]=point(15.0021,14.2864);
    let fruit=0;
    for(let i=0;i<pts.count;i++){
      if(Math.abs(uv.getX(i)*512-388)>.02||Math.abs((1-uv.getY(i))*256-158)>.02)continue;
      const p=new T.Vector3().fromBufferAttribute(pts,i).lerp(
        new T.Vector3().fromBufferAttribute(pts,i+2),.5);
      if(Math.hypot(x+p.x-fx,z+p.z-fz)<.003&&Math.abs(p.y-surfaceAt(fx,fz)-1.842)<.003)fruit++;
    }
    assert.equal(fruit,1);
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
    const make=(terrain=world.north.terrain)=>picking({T,scene,sites:[kosan],collider,terrain});
    const pref=globalThis.matchMedia,game=globalThis.__game;
    const reduce={matches:false},weather={mode:'clear'};
    try{
      globalThis.matchMedia=()=>reduce;
      globalThis.__game={weather};
      const worker=make();
      await worker.ready;
      const mesh=scene.getObjectByName('KP Kosan apple picker');
      assert.ok(mesh?.isSkinnedMesh&&!mesh.visible);
      const shade=mesh.children[0],here=mesh.position,geo=mesh.geometry;
      const {width,height}=mesh.material.map.image;
      let bytes=Math.ceil(width*height*4*4/3),tris=0;
      for(const owner of [mesh,shade]){
        const g=owner.geometry;
        tris+=g.index.count/3;
        for(const a of [g.index,...Object.values(g.attributes)])bytes+=a.array.byteLength;
        assert.ok(g.attributes.position.array.every(Number.isFinite));
      }
      const bones=mesh.skeleton.bones;
      bytes+=bones.length*16*4;
      assert.ok(tris<20000&&bytes<2e6);
      const palm=bones.find(b=>b.name==='palm-1'),head=bones.find(b=>b.name==='face');
      const target=new T.Vector3(.5658,1.8312,-.2541);
      const [x,z]=[here.x,here.z];
      const angle=kosan.angle*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
      assert.ok(Math.abs(here.y-surfaceAt(x,z))<.002);
      assert.ok(Math.abs(x-kosan.x-c*14.437+s*14.542)<.001);
      assert.ok(Math.abs(z-kosan.z-s*14.437-c*14.542)<.001);
      const near={x:x-1.1,z:z-2},far={x:x+42,z};
      worker.watch(12,here,0);
      assert.ok(!mesh.visible,'Do not place the worker on top of the visitor');
      // Without a pinned time of day, follow the moving clock.
      globalThis.__game.clockH=()=>4;
      worker.watch(undefined,near,0);
      assert.ok(!mesh.visible);
      globalThis.__game.clockH=()=>11.5;
      worker.watch(undefined,near,0);
      assert.ok(mesh.visible);
      globalThis.__game.clockH=()=>18.75;
      worker.watch(undefined,near,0);
      assert.ok(!mesh.visible);
      worker.watch(12,near,0);
      assert.ok(mesh.visible);
      assert.equal(collider.extra.length,base+2);
      assert.ok(collider.push({x,z},.31,here.y+.5));
      for(let i=0;i<=106;i++){
        const u=13.374,v=10+i*.1;
        const x=kosan.x+c*u-s*v,z=kosan.z+s*u+c*v;
        assert.ok(!collider.push({x,z},.42,surfaceAt(x,z)+.01));
      }
      const low=palm.position.clone(),gaze=head.rotation.z;
      const tip=new T.Vector3(),dir=new T.Vector3();
      for(let t=0;t<=8800;t+=50){
        worker.watch(12,near,t);
        for(const s of [-1,1]){
          const wrist=bones.find(b=>b.name==='palm'+s).position;
          const elbow=bones.find(b=>b.name==='elbow'+s);
          tip.copy(elbow.position).add(dir.set(0,-.307,0).applyQuaternion(elbow.quaternion));
          assert.ok(tip.distanceTo(wrist)<.0001);
        }
        if(t!==4200)continue;
        assert.ok(head.rotation.z>gaze+.8&&palm.position.y>low.y+.68);
        // Compare the inside of the fingers to the position of the fruit.
        const {position:p,skinIndex:id}=geo.attributes;
        let nearest=Infinity;
        for(let i=0;i<p.count;i++){
          if(id.getX(i)!==bones.indexOf(palm))continue;
          mesh.applyBoneTransform(i,tip.fromBufferAttribute(p,i));
          nearest=Math.min(nearest,tip.distanceTo(target));
        }
        assert.ok(nearest>.049&&nearest<.066);
      }
      assert.ok(low.distanceTo(palm.position)<.001);
      reduce.matches=true;
      worker.watch(12,near,200);
      const held=palm.position.clone();
      assert.ok(held.distanceTo(low)>.65);
      worker.watch(12,near,5800);
      assert.ok(palm.position.equals(held));
      reduce.matches=false;
      worker.watch(12,far,300);
      assert.ok(palm.position.equals(held));
      for(const sky of ['rain','storm','snow']){
        weather.mode=sky;
        worker.watch(12,near);
        assert.ok(!mesh.visible);
        assert.equal(collider.extra.length,base);
        weather.mode='clear';worker.watch(12,near);
        assert.ok(mesh.visible);
      }
      worker.watch(18,near);
      assert.ok(!mesh.visible);
      assert.equal(collider.extra.length,base);
      worker.watch(11,near);
      let released=0;
      for(const part of [mesh.geometry,mesh.material,mesh.material.map,shade.geometry,shade.material])
        part.addEventListener('dispose',()=>released++);
      worker.dispose();worker.dispose();
      assert.equal(released,5);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
      let finish;
      const late=make(()=>new Promise(r=>{finish=r;}));
      late.dispose();finish(null);await late.ready;
      assert.equal(scene.children.length,0);
      console.log('[PASS] Kosan apple picker',tris,'triangles',bytes,'bytes, reach, weather and release');
    }finally{
      if(game===undefined)delete globalThis.__game;else globalThis.__game=game;
      if(pref===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=pref;
    }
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
      await view.ready;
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
