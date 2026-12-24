// Exercise the real streamed shops, lobby, lift and rooftop in one scene.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Box3, Raycaster, Scene, Triangle, Vector3 } from 'three';
import '../../scripts/lib/world-static.mjs';
import { localLandmarkFiles } from './landmark-meshes.mjs';
import { clearDoors } from './clear-doors.mjs';
import { decodeChunk, decodeHLOD, decodeTerrainOverview, ROOF_PALETTE } from '../../src/chunk-format.js';
import { ChunkCollider, pointInPoly } from '../../src/streamer.js';
import { loadWorkerData } from '../../src/worker-init-data.js';
import { planChunkSigns, bakeGlyphSign, setSignBrands } from '../../src/signs.js';
import { fitLots } from '../../src/station-spans.js';
import { heightAt } from '../../scripts/bake-props.mjs';
import { roofStop } from '../../public/interact/city-interact.js';

// Match the eight probes used by liftNear. Test on the paving and
// right up to the door. A probe just inside a different part of the
// building must never redirect the player to another landing.
function checkProbes(coll,p,dir,stop){
  for(const t of [-.5,0,.53,1.07]){
    let found=0;
    for(let k=0;k<8;k++){
      const a=k*Math.PI/4;
      const x=p.x+dir.x*t+1.6*Math.sin(a),z=p.z+dir.z*t+1.6*Math.cos(a);
      const ride=roofStop(coll,x,z,p.y);
      if(!ride)continue;
      assert.equal(ride.n,stop.n,'wrong lift on approach '+x+', '+z);
      assert.ok(Math.hypot(ride.x-stop.x,ride.z-stop.z,ride.top-stop.top)<.01);
      found++;
    }
    assert.ok(found,'no lift on approach '+p.x+', '+p.z);
  }
}

// Bake through the renderer's own path. A narrow mullion can slip
// between even closely spaced rays. Check the full readable surface,
// including both sides of projecting signs, against the facade mesh.
export function checkShopSigns(id, meshes, slots) {
  if(!slots.length)return;
  const atlas={solidUv(){},glyph(){return {}},adv(){return 1},uv(){}};
  const walls=meshes.map(({geometry,matrixWorld})=>{
    const pos=geometry.attributes.position;
    const v=Array.from({length:pos.count},(_,i)=>
      new Vector3().fromBufferAttribute(pos,i).applyMatrix4(matrixWorld));
    return {v,index:geometry.index.array};
  });
  const tri=new Triangle();
  for(const it of slots){
    const [f,t,hw,,lo,hi,floor,,label]=it;
    const batch={v:0,i:0,pos:[],norm:[],col:[],uv:[],em:[],idx:[]};
    bakeGlyphSign(batch,it,atlas);
    const center=new Vector3(f[0]+t*f[8],0,f[1]+t*f[9]);
    const normal=new Vector3(f[6],0,f[7]), side=new Vector3(f[8],0,f[9]);
    const p=new Vector3();
    let depth=0;
    for(let k=0;k<batch.v;k++){
      p.fromArray(batch.pos,k*3);
      depth=Math.max(depth,p.sub(center).dot(normal));
    }
    // On mounted boards the first face is the support for the lettering.
    // Keep that continuous surface in front of the whole window frame.
    if(floor!==5 && f[floor===1 || floor===7 ? 20 : 19])
      depth=p.fromArray(batch.pos,0).sub(center).dot(normal);
    assert.ok(depth>0 && Number.isFinite(depth),label);
    function check(face,right,width){
      // Leave 1 mm at the trim. The backing can touch its support,
      // but its front must clear it by at least 4 mm.
      const clear=new Box3(new Vector3(.001-width,lo+.001,-.004),
        new Vector3(width-.001,hi-.001,.5));
      const handed=right.x*face.z-right.z*face.x;
      function project(out,world){
        p.copy(world).sub(center);
        out.set(p.dot(right),p.y,p.dot(face));
      }
      const {a,b,c}=tri;
      for(const {v,index} of walls)for(let j=0;j<index.length;j+=3){
        const A=v[index[j]],B=v[index[j+1]],C=v[index[j+2]];
        if(Math.max(A.y,B.y,C.y)<lo || Math.min(A.y,B.y,C.y)>hi)continue;
        project(a,A);
        project(b,B);
        project(c,C);
        if(((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x))*handed<=1e-10)continue;
        assert.ok(!clear.intersectsTriangle(tri),id+' covers '+label+' at '+center.toArray());
      }
    }
    if(floor===5){
      const half=f[22]||.31;
      assert.ok(Math.abs(depth-.12-2*half-(f[19]||0))<.001,label+' blade extent');
      // Read the first panel face. Letters sit farther out and the
      // plate on the wall can be wider than the box itself.
      const faceOffset=p.fromArray(batch.pos,0).sub(center).dot(side);
      assert.ok(Math.abs(faceOffset-.085)<.001,label+' panel thickness');
      center.addScaledVector(normal,depth-half);
      for(const sign of [-1,1]){
        center.addScaledVector(side,sign*faceOffset);
        check(side.clone().multiplyScalar(sign),normal,half);
        center.addScaledVector(side,-sign*faceOffset);
      }
    }else{
      center.addScaledVector(normal,depth);
      check(normal,side,hw);
    }
  }
}

export async function checkFittedTowers(sites,terrain,inspectRoof,adjacent=[]) {
  const read = f => readFileSync('public/'+f);
  const raw = f => Uint8Array.from(read('chunks/'+f+'.bin')).buffer;
  const map = JSON.parse(read('chunks/manifest.json'));
  const {brands} = JSON.parse(read('data/sign-brands.json'));
  const catalog = JSON.parse(read('data/landmarks-meta.json'));
  const meta = catalog.meta.filter(m=>sites.has(m.id));
  const labels = JSON.parse(read('data/tower-names.json'));
  const sky = decodeHLOD(raw('hlod'));
  const coll = new ChunkCollider();
  const close = (a,b,d=.003) => assert.ok(Math.abs(a-b)<d, a+' vs '+b);
  assert.equal(meta.length,sites.size);
  const savedFetch = globalThis.fetch, savedSelf = globalThis.self;
  try {
    globalThis.fetch = async p => p.endsWith('.json') ? Response.json(JSON.parse(read(p))) :
      new Response(null,{status:404});
    const {tables,bldgColors,signFaces} = await loadWorkerData(p=>p);
    let tile;
    globalThis.self = {postMessage(m) { tile=m; }};
    await import('../../src/chunk-worker.js');
    self.onmessage({data:{type:'init', tables, bldgColors, roofPalette:ROOF_PALETTE,
      overview:decodeTerrainOverview(raw('terrain_overview'))}});
    for(const k of new Set([...sites.values()].map(t=>t.tile))){
      const key=k.replace('_',','),buffer=raw('c_'+k);
      const {buildings}=decodeChunk(buffer);
      await self.onmessage({data:{type:'build',lod:'near',key,buffer,
        demBuf:raw('height_'+terrain),extraDemBufs:adjacent.map(t=>raw('height_'+t)),
        roofParts:map.roofParts[key]}});
      assert.equal(tile.type,'built',tile.message);
      coll.setChunk(key,tile.coll);
      const rows=JSON.parse(read('chunks/s_'+k+'.json'));
      const plan=()=>planChunkSigns(rows,{blds:tile.coll,shop:tile.shop,pip:pointInPoly,heightAt,
        signFaces:signFaces.get(key),signMountCm:map.signMountCm?.[key]});
      // Branded panels can change width and push neighbouring signs
      // onto the next wall. Check both plans on the same facade.
      const slots=plan();
      let branded;
      try {
        setSignBrands(brands);
        branded=plan();
      } finally {
        setSignBrands({});
      }
      const pins=[],doors=[];
      for(const {id,name,h} of meta){
        const site=sites.get(id);
        if(site.tile!==k)continue;
        const {index,center:[cx,cz],landing}=site;
        close(h,landing[2]);
        const parcel=buildings[index];
        if(site.surveyHeight!=null){
          close(parcel.h,site.surveyHeight);
          assert.equal(parcel.hEst,0);
          const parts=map.roofParts[key],spec=parts[index];
          close(spec.height,site.surveyHeight);
          assert.equal(spec.deck,6.5);
          assert.equal(spec.corners,parcel.pts.length/2);
          const work=buildings.slice();
          assert.equal(fitLots(work,parts)[index].replaced,0xff1);
          assert.deepEqual(work[index],{...parcel,h:6.5,hEst:1});
          // A different height or a re-split footprint invalidates this lot.
          for(const change of [{height:spec.height+1},{corners:spec.corners+1},{deck:spec.height}]){
            const other=buildings.slice();
            assert.ok(!fitLots(other,{[index]:{...spec,...change}})[index]);
            assert.equal(other[index],parcel);
          }
          close(parcel.h,site.surveyHeight);
        }else{
          close(parcel.h,6.5);
          assert.equal(parcel.hEst,1);
        }
        const proxy=sky.filter(b=>Math.hypot(b.cx-cx,b.cz-cz)<.01);
        assert.equal(proxy.length,site.noHlod?0:1);
        if(proxy.length)close(proxy[0].h,6.5);
        assert.ok(!labels.some(row=>row[7]===name && Math.hypot(row[0]-cx,row[1]-cz)<25));
        const records=map.namedBuildings.filter(row=>row[3]===(site.pinName??name));
        assert.equal(records.length,1);
        const [pin]=records;
        site.pin=pin;
        const [X,Z,H,,x,z]=pin;
        assert.equal(H,Math.round(h));
        // Some named pins refer to an off-centre address on a wide lot.
        if(site.address){
          assert.deepEqual([X,Z],site.address);
          assert.ok(pointInPoly(X,Z,parcel.pts));
        }else assert.ok(Math.hypot(X-cx,Z-cz)<3.2);
        assert.ok(!pointInPoly(x,z,parcel.pts));
        const entry=tile.coll.filter(b=>b.fittedRoof && b.porch && b.porch[0]===x && b.porch[1]===z);
        assert.equal(entry.length,1);
        const [door]=entry;
        site.signs=slots.filter(([face])=>face[11]===door);
        site.brandedSigns=branded.filter(([face])=>face[11]===door);
        doors.push(door);
        pins.push(pin);
        for(const [f,t,hw,,,,,,label] of [...site.signs,...site.brandedSigns]){
          const u=(x-f[0])*f[8]+(z-f[1])*f[9];
          const d=Math.min(t+hw,Math.max(t-hw,u));
          const near=Math.hypot(f[0]+f[8]*d-x,f[1]+f[9]*d-z);
          assert.ok(near>=door.porch[2]-.01,label+' crosses '+name);
        }
      }
      clearDoors(key,tile,doors,pins,true);
    }
  } finally {
    globalThis.fetch = savedFetch;
    if(savedSelf===undefined)delete globalThis.self;
    else globalThis.self = savedSelf;
  }

  const restore=localLandmarkFiles(),local=globalThis.fetch;
  globalThis.fetch = async f => (f.url??f)==='data/landmarks-meta.json'
    ? Response.json({...catalog,meta}) : local(f);
  let lm,quality=1;
  const tiers=[...sites.values()].some(site=>site.detail);
  try {
    const {createLandmarkManager} = await import('../../src/landmarks/index.js');
    lm=createLandmarkManager({scene:new Scene(),coll,heightAt,hasTerrainAt:()=>true,origin:map.origin,
      nearScale:()=>quality,mergeParts:()=>tiers});
    for(const [id,site] of sites){
      const {landing:[u,v,h],pin:[,,,,X,Z],floors}=site;
      const e=lm.get(id),c=Math.cos(e.ry),s=Math.sin(e.ry);
      const point=(a,b,y=0)=>new Vector3(e.x+c*a+s*b,e.y+y,e.z+c*b-s*a);
      const [a,b]=site.inward;
      const dir=new Vector3(a*c+b*s,0,b*c-a*s).normalize();
      const door=new Vector3(X,heightAt(X,Z)+1.55,Z);
      const dest=point(u,v,h);
      assert.ok(e.farMesh);
      close(e.y,heightAt(e.x,e.z),.008);
      assert.equal(catalog.skyline.walls[id].length,catalog.farShapes[id].length);
      close(coll.roofAt(dest.x,dest.z,Infinity),dest.y);
      await lm.ensureNear(e);
      lm.update(e);
      assert.ok(e.nearGroup.visible && e.nearLoaded && !e.farMesh.visible);
      e.nearGroup.updateMatrixWorld(true);
      const meshes=[];
      e.nearGroup.traverse(o=>{if(o.isMesh)meshes.push(o);});
      assert.equal(meshes.length,site.meshes??2);
      const tris=meshes.reduce((sum,m)=>sum+m.geometry.index.count/3,0);
      assert.ok(tris<11500,id+' triangle budget');
      assert.ok(read('models/heroes/'+id+'.glb').length<450*1024);
      const glass=meshes.find(m=>m.material.emissiveMap);
      assert.ok(glass?.geometry.attributes.uv1);
      const day=glass.material.emissiveIntensity;
      lm.setTod({id:'night'});
      assert.ok(glass.material.emissiveIntensity>day);
      lm.setTod({id:'noon'});
      close(day,glass.material.emissiveIntensity);
      function ray(p,d){
        const [hit]=new Raycaster(p,d).intersectObjects(meshes);
        assert.ok(hit,id+' open surface '+p.toArray());
        return hit.point;
      }
      function roof(x,z,y){
        const p=point(x,z,y);
        close(ray(point(x,z,Math.max(h,y)+9),new Vector3(0,-1,0)).y,p.y,.12);
        close(coll.roofAt(p.x,p.z,Infinity),p.y);
        assert.ok(!coll.push(p,.26,p.y+.11));
        assert.ok(coll.push(p,.26,p.y-.11));
      }
      for(const x of [-4,0,4])for(const z of [-4,0,4])roof(u+x,v+z,h);
      inspectRoof({site,u,v,h,floors,roof,point,coll,dest,close,checkProbes,ray});
      for(let j=-3;j<=3;j++){
        const p=door.clone().add(new Vector3(-dir.z*j*.5,0,dir.x*j*.5));
        assert.ok(!coll.push(p,.35,p.y));
        const ride=roofStop(coll,p.x,p.z,p.y);
        assert.equal(ride?.n,floors);
        checkProbes(coll,p,dir,ride);
        close(ride.x,dest.x);
        close(ride.z,dest.z);
        close(ride.top,dest.y);
        assert.ok(p.distanceTo(new Vector3(dest.x,p.y,dest.z))<70);
        const top=heightAt(X,Z)+4.27;
        close(ray(p.clone().setY(heightAt(X,Z)+5.07),new Vector3(0,-1,0)).y,top,.08);
      }
      // Walk from the outside of the canopy towards one of the door leaves.
      const p=door.clone().add(new Vector3(-dir.z*.49,0,dir.x*.49));
      for(let step=-12;step<=2;step++){
        const q=p.clone().addScaledVector(dir,step/4);
        assert.ok(!coll.push(q,.34,heightAt(q.x,q.z)+.4),id+' approach');
      }
      const pane=ray(p,dir);
      const actor=pane.clone().addScaledVector(dir,-.05);
      assert.ok(coll.push(actor,.35,actor.y));
      close(actor.distanceTo(pane),.36,.02);
      assert.ok(actor.clone().sub(pane).dot(dir)<0);
      checkShopSigns(id,meshes,site.signs);
      if(site.brandedSigns.length){
        try {
          setSignBrands(brands);
          checkShopSigns(id,meshes,site.brandedSigns);
        } finally {
          setSignBrands({});
        }
      }
      if(site.detail){
        // With the street tile unloaded the far shapes alone must
        // reach from grade to the top of the building.
        const blocks=catalog.farShapes[id].map(([op,,y,,,dy])=>{
          assert.equal(op,'b');
          return [y,y+dy];
        }).sort((a,b)=>a[0]-b[0]);
        let high=0;
        for(const [y,top] of blocks){
          assert.ok(y<=high+.01,id+' floating skyline at '+y+' above '+high);
          high=Math.max(high,top);
        }
        assert.ok(high>=e.h-1.5,id+' missing roof');
        // Three keys uploads by BufferAttribute or its InterleavedBuffer.
        // Our quantised streams use at most 20 bytes per vertex including
        // the two window UV sets and glTF alignment.
        for(const {geometry} of meshes){
          const attrs=Object.values(geometry.attributes);
          const streams=new Set(attrs.map(a=>a.isInterleavedBufferAttribute?a.data:a));
          const bytes=[...streams].reduce((n,a)=>n+a.array.byteLength,0);
          assert.ok(bytes<=20*geometry.attributes.position.count,id+' duplicated vertex data');
        }
        const counted=meshes.filter(m=>m.userData.standardCount);
        assert.ok(counted.length,id+' needs both near ranges');
        const draw=()=>meshes.reduce((sum,m)=>
          sum+Math.min(m.geometry.drawRange.count,m.geometry.index.count)/3,0);
        const standard=meshes.reduce((sum,m)=>
          sum+(m.userData.standardCount??m.geometry.index.count)/3,0);
        assert.ok(standard>0 && standard<tris);
        // Exercise both sides of the distance threshold and change quality
        // in place. An elevator can be used while the renderer switches.
        for(const [scale,d,expected] of [[1,419,tris],[1,421,standard],[1,1300,0],
          [.6,751,0],[.6,2,standard],[1,2,tris]]){
          quality=scale;
          lm.update({x:e.x+d,z:e.z});
          assert.equal(e.nearGroup.visible,!!expected);
          assert.equal(e.farMesh.visible,!expected);
          assert.ok(e.nearLoaded,id+' unexpectedly reloaded');
          close(coll.roofAt(dest.x,dest.z,Infinity),dest.y);
          const ride=roofStop(coll,door.x,door.z,door.y);
          close(ride.top,dest.y);
          assert.equal(ride.n,floors);
          if(!expected)continue;
          assert.equal(draw(),expected);
          assert.ok(ray(p,dir).distanceTo(pane)<.003,id+' door changed');
          if(scale<1)inspectRoof({site,u,v,h,floors,roof,point,coll,dest,close,checkProbes,ray});
        }
        console.log(id,'triangles, standard and detailed',standard,tris);
      }
    }
  } finally {
    lm?.dispose();
    restore();
  }
}
