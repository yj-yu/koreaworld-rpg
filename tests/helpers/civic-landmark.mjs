import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NodeIO} from '@gltf-transform/core';
import {validateBytes} from 'gltf-validator';
import {PNG} from 'pngjs';
import {Group,Matrix4,Raycaster,Scene,Vector3} from 'three';
import {checkGlbStats,inspectGlb} from '../../public/contribute/asset-checks.mjs';
import {QUANT,decodeChunk,encodeChunk} from '../../src/chunk-format.js';
import {ChunkCollider} from '../../src/streamer.js';
import '../../scripts/lib/world-static.mjs';
import {createWalkCamera} from '../../public/structs/walk-camera.js';
import {createWalking} from '../../src/walking.js';
import {heroLandmarkExclusion,heroLandmarkHitsBuilding,overlapsHeroLandmark} from '../../src/districts.js';
import {createKoreaTiles} from '../../scripts/lib/korea-tiles.mjs';
import {localLandmarkFiles} from './landmark-meshes.mjs';

// Exercise the same GLB, tile data, yaw and collision code the game loads.
export async function checkCivic({id,x,z,ry,h,dem,hidden,seoul,connection,overpass,clearance,pathClearance=clearance,meshClearance,clearWalk=[],lookOut=[],excludeYards=false,parkingCells,check:inspect,entry=[0,0],fallback=dem+14.44}){
  const read=file=>JSON.parse(readFileSync('public/'+file+'.json'));
  const world=read('data/world-static'),catalog=read('data/landmarks-meta');
  const {origin}=read('chunks/manifest');
  const sites=world.heroLandmarks.filter(e=>e.id===id),meta=catalog.meta.filter(e=>e.id===id);
  assert.equal(sites.length,1);
  assert.equal(meta.length,1);
  const [site]=sites,[m]=meta;
  const K=createKoreaTiles('.',site.yardFootprints?{buildingQuant:QUANT}:{});
  const X=lon=>(lon-origin.lon)*origin.kx,Z=lat=>(origin.lat-lat)*origin.kz;
  assert.equal(!!site.kr,!seoul);
  assert.ok(site.est&&m.approxDims&&m.approxFacade);
  assert.ok(Math.hypot(X(site.lon)-x,Z(site.lat)-z)<.01);
  assert.equal(m.ry,ry);
  assert.equal(site.h,h);
  assert.equal(world.landmarkDemY[id],dem);
  assert.ok(read('i18n/en')[site.name]);
  const shapes=catalog.farShapes[id];
  assert.equal(catalog.skyline.walls[id].length,shapes.length);
  assert.ok(shapes.some(s=>s[0]==='b'&&Math.abs(s[2]+s[5]-h)<.05));
  const worldPoint=(u,v)=>({x:x+u*Math.cos(ry)+v*Math.sin(ry),z:z+v*Math.cos(ry)-u*Math.sin(ry)});
  // Seoul streets come from decoded city chunks. Regional tiles use a different grid.
  if(!seoul)K.around(x,z);
  // Handrails can follow a path closer to the kerb than the main
  // building. Resolve each setback before choosing the search radius.
  const setbacks=(shapes,gap)=>shapes.map(shape=>typeof gap==='function'?gap(shape.pts):gap);
  const walls=setbacks(m.coll,clearance),paths=setbacks(m.plat??[],pathClearance);
  const radius=Math.max(50,...walls,...paths,typeof meshClearance==='function'?0:meshClearance??0);
  assert.ok(Number.isFinite(radius),'finite road search radius');
  const exclusion=heroLandmarkExclusion(site,X,Z),roads=seoul?.roads??K.segsNear(x,z,m.r+radius);
  assert.ok(roads.length);
  if(excludeYards)assert.ok(site.excludeYards&&exclusion.poly,'keep parking and lamps off the model');
  if(parkingCells){
    // block-yards.js clips the existing grid after laying out its rows.
    // A stripe and its neighbouring spaces can touch different 2 m
    // cells. Check the centre and four 3 m probes of each named cell.
    assert.ok(site.excludeYards&&site.yardFootprints&&exclusion.poly);
    const probes=[[0,0],[3,0],[-3,0],[0,3],[0,-3]];
    const {clip,keep}=parkingCells;
    for(const [cells,expected]of [[clip,true],[keep,false]]){
      for(const [x,z]of cells){
        const hit=probes.some(([a,b])=>K.pip(x+a,z+b,exclusion.poly));
        assert.equal(hit,expected,id+' parking at '+x+','+z);
      }
    }
  }
  const adjacent=connection&&world.heroLandmarks.find(w=>w.id===connection);
  const joined=connection&&heroLandmarkExclusion(adjacent,X,Z);
  const kept=[],replaced=[],mapped=[],existing=[];
  for(const item of seoul?.buildings??K.bldsNear(x,z,m.r+50)){
    const {P,x0,z0,x1,z1}=item;
    let cx=0,cz=0;
    for(let i=0;i<P.length;i+=2){cx+=P[i]*2/P.length;cz+=P[i+1]*2/P.length}
    if(overlapsHeroLandmark(exclusion,cx,cz,P,x0,z0,x1,z1)){
      replaced.push(P.length/2);
      if(site.yardFootprints){
        const {tx,tz}=item;
        const raw=encodeChunk(tx,tz,[{pts:P,h:1}],[]);
        const saved=decodeChunk(raw).buildings[0].pts;
        mapped.push(Array.from(saved,t=>Math.round(t*QUANT)/QUANT));
      }
    }
    // A connected hall can already replace a footprint of its own.
    // Its authored facade is checked at the joint in the site test.
    else if(joined&&overlapsHeroLandmark(joined,cx,cz,P,x0,z0,x1,z1))existing.push(P);
    else kept.push(P);
  }
  if(joined)assert.equal(existing.length,1,'expected a single replaced neighbouring hall');
  assert.deepEqual(replaced.sort((a,b)=>a-b),hidden);
  if(site.yardFootprints){
    assert.ok(site.excludeYards && exclusion.poly);
    assert.deepEqual(site.yardFootprints.map(b=>b.pts).sort(),mapped.sort(),'retain all mapped building polygons');
    for(const {tx,tz,h} of site.yardFootprints)
      assert.ok(Number.isInteger(tx)&&Number.isInteger(tz)&&Number.isFinite(h)&&h>0,'source tile and building height');
  }
  // For separated segments the closest pair includes at least one
  // endpoint. Test both directions, plus proper crossings in the interior.
  const side=(a,b,c,d,u,v)=>Math.sign((c-a)*(v-b)-(d-b)*(u-a));
  function checkSpace(shapes,gaps,point){
    for(const [shape,{pts}] of shapes.entries()){
      assert.ok(pts.length>=3);
      const poly=pts.flatMap(([u,v])=>{
        assert.ok(Math.hypot(u,v)<m.r);
        const p=point(u,v);
        if(excludeYards)assert.ok(K.pip(p.x,p.z,exclusion.poly),'unprotected yard at '+[u,v]);
        return [p.x,p.z];
      });
      // Terracing a sloped edge can fold a quad back across itself.
      // Such a footprint can miss both nearby buildings and the road.
      for(let i=0;i<pts.length;i++){
        const [a,b]=pts[i],[c,d]=pts[(i+1)%pts.length];
        for(let j=i+2;j<pts.length;j++){
          const [u,v]=pts[j],[s,t]=pts[(j+1)%pts.length];
          if(side(a,b,c,d,u,v)*side(a,b,c,d,s,t)<0&&side(u,v,s,t,a,b)*side(u,v,s,t,c,d)<0)
            assert.fail(id+' crossing footprint edges '+[i,j]);
        }
      }
      for(const P of kept)assert.ok(!heroLandmarkHitsBuilding({poly},P,P[0],P[1]),'overlap with retained building');
      // Only the raised section can cross a traffic lane. Test the
      // underside, the end points and both sides. The piers and all
      // walking surfaces must still clear the kerb in plan.
      if(overpass&&shapes===m.coll&&pts.every(([u,v])=>overpass(u,v,shapes[shape].low)))continue;
      for(const [a,b,c,d,width] of roads){
        assert.ok(!K.pip(a,b,poly),'road inside footprint');
        checkEdges(poly,gaps[shape],false,a,b,c,d,width);
      }
    }
  }
  function checkEdges(poly,gap,face,a,b,c,d,width){
    for(let i=0,j=poly.length-2;i<poly.length;j=i,i+=2){
      const u=poly[j],v=poly[j+1],s=poly[i],t=poly[i+1];
      if(!face)assert.ok(u!==s||v!==t,'zero length edge');
      if(side(a,b,c,d,u,v)*side(a,b,c,d,s,t)<0&&side(u,v,s,t,a,b)*side(u,v,s,t,c,d)<0)
        assert.fail('road crosses footprint');
      const dist=Math.min(K.segP(u,v,a,b,c,d)[0],K.segP(a,b,u,v,s,t)[0],K.segP(c,d,u,v,s,t)[0]);
      if(!(dist>width+gap))assert.fail(id+(face?' mesh':' footprint')+' road clearance '+(dist-width)+' m, expected over '+gap+' m');
    }
  }
  function checkMeshRoads(poly,gap){
    // Vertical faces project to a segment or a point. Their edge
    // lengths may be zero, unlike a wall or a walkable platform.
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
    for(let i=0;i<poly.length;i+=2){
      const u=poly[i],v=poly[i+1];
      x0=Math.min(x0,u);x1=Math.max(x1,u);
      z0=Math.min(z0,v);z1=Math.max(z1,v);
    }
    for(const [a,b,c,d,width] of roads){
      const r=width+gap;
      if(Math.max(a,c)<x0-r||Math.min(a,c)>x1+r||Math.max(b,d)<z0-r||Math.min(b,d)>z1+r)continue;
      assert.ok(!K.pip(a,b,poly),'road inside footprint');
      checkEdges(poly,gap,true,a,b,c,d,width);
    }
  }
  // Collision polygons follow the model yaw. platformAt reads offsets in
  // the world axes, so rotating those vertices here would test a different path.
  checkSpace(m.coll,walls,worldPoint);
  checkSpace(m.plat??[],paths,(dx,dz)=>({x:x+dx,z:z+dz}));
  if(clearWalk.length){
    // Long sites clear the approach in sections to leave nearby trees in place.
    const all=read('data/landmark-tree-clear').circles;
    for(const [u,v,section] of clearWalk){
      const label=section?site.name+' '+section:'지방 랜드마크 '+site.name;
      const circles=all.filter(a=>a[3]===label);
      assert.equal(circles.length,1,'tree clearing for '+label);
      const [[lat,lon,r]]=circles;
      const p=worldPoint(u,v);
      assert.ok(Math.hypot(p.x-X(lon),p.z-Z(lat))+2<r,'tree clearance at '+[u,v]);
    }
  }
  const file=readFileSync('public/'+m.glb),stats=inspectGlb(file);
  assert.equal(stats.drawCalls,2);
  assert.ok(stats.tris<20000);
  assert.deepEqual(checkGlbStats(stats,'landmark',m.glb).errors,[]);
  assert.ok(Math.abs(stats.max[1]-h)<.05&&stats.min[1]<=-3);
  const {issues}=await validateBytes(file);
  assert.equal(issues.numErrors+issues.numWarnings,0);
  const root=(await new NodeIO().readBinary(file)).getRoot();
  // Eaves, railings and retaining walls can reach past a collider.
  // Check the actual indexed triangles, including their node transforms.
  if(meshClearance!==undefined)for(const node of root.listNodes()){
    const matrix=new Matrix4().fromArray(node.getWorldMatrix());
    for(const part of node.getMesh()?.listPrimitives()??[]){
      assert.equal(part.getMode(),4);
      const xyz=part.getAttribute('POSITION'),indices=part.getIndices()?.getArray();
      const vertices=Array.from({length:xyz.getCount()},(_,j)=>{
        const v=new Vector3(...xyz.getElement(j,[])).applyMatrix4(matrix);
        assert.ok(Math.hypot(v.x,v.z)<m.r,'model exceeds search radius');
        const p=worldPoint(v.x,v.z);
        if(overpass)p.above=overpass(v.x,v.z,v.y);
        return p;
      });
      const count=indices?.length??vertices.length;
      for(let j=0;j<count;j+=3){
        const a=vertices[indices?.[j]??j],b=vertices[indices?.[j+1]??j+1],c=vertices[indices?.[j+2]??j+2];
        if(a.above&&b.above&&c.above)continue;
        // Use the same map offsets as the walking surface when
        // a sloping verge can come closer to a road than a wall.
        const gap=typeof meshClearance==='function'?
          meshClearance([a,b,c].map(p=>[p.x-x,p.z-z])):meshClearance;
        assert.ok(Number.isFinite(gap)&&gap>=0&&gap<=radius,'mesh setback within search area');
        checkMeshRoads([a.x,a.z,b.x,b.z,c.x,c.z],gap);
      }
    }
  }
  const glass=root.listMaterials().find(m=>m.getBaseColorTexture());
  const {data,width,height}=PNG.sync.read(Buffer.from(glass.getEmissiveTexture().getImage()));
  assert.deepEqual([width,height],[512,512]);
  let day;
  let lit=0;
  for(let u=4;u<width;u+=8)for(let v=38;v<height;v+=12)
    if(data[(v*width+u)*4]>90)lit++;
  assert.ok(lit>250&&lit<1250,'office occupancy');
  const restore=localLandmarkFiles(),local=globalThis.fetch;
  globalThis.fetch=async f=>(f.url??f)==='data/landmarks-meta.json'?Response.json({...catalog,meta}):local(f);
  let manager;
  try{
    const {createLandmarkManager}=await import('../../src/landmarks/index.js');
    const coll=new ChunkCollider();
    let live=dem+.24;
    // Keep the terrain away from the entrance at a different height. On a
    // hillside a sample taken at the pivot can bury the front doors.
    const at=worldPoint(...entry);
    const heightAt=(x,z)=>Math.hypot(x-at.x,z-at.z)<.02?live:live+5;
    manager=createLandmarkManager({scene:new Scene(),coll,origin,heightAt,hasTerrainAt:()=>true});
    const e=manager.get(id);
    const wall=(u,v,y,expected)=>assert.equal(Boolean(coll.push(worldPoint(u,v),.3,e.y+y)),expected,
      'wall at '+[u,v,y].join(','));
    const floor=(u,v,y,previous=0)=>{
      const p=worldPoint(u,v);
      const level=manager.platformAt(p.x,p.z,e.y+previous,2.8);
      assert.ok(Math.abs(level-e.y-y)<.012,'floor at '+[u,v,y].join(','));
      return level-e.y;
    };
    // Drive the actual walker in addition to checking individual samples.
    // Its collision radius, shin height and permitted rise differ from a
    // point probe. Keep the test ground below the deck so a missing stair
    // cannot be hidden by the deliberately high anchoring fixture above.
    function play(line,start){
      const a=worldPoint(...line[0]),pos=new Vector3(a.x,e.y+start,a.z),person=new Group();
      for(const key of ['la','ra','ll','rl'])person.userData[key]=new Group();
      const st={pos,vy:0,yaw:0,camYaw:0,walkPhase:0,onGround:true,mode:'walk'};
      const ground=()=>e.y-20,noop=()=>{};
      const surface=(x,z,cur,step,footing)=>Math.max(ground(),manager.platformAt(x,z,cur,step,false,footing));
      const {updateWalk}=createWalking([coll,st,{},{},new Set(),new Vector3()],
        [ground,surface,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
      for(const [u,v] of line.slice(1)){
        const p=worldPoint(u,v),dx=p.x-pos.x,dz=p.z-pos.z;
        st.camYaw=Math.atan2(dx,dz)-Math.PI;
        const duration=Math.hypot(dx,dz)/1.4,n=Math.ceil(duration*15);
        for(let i=0;i<n;i++){
          const y=pos.y;
          updateWalk(duration/n,true);
          assert.ok(st.onGround&&Math.abs(pos.y-y)<.201,'discontinuity approaching '+[u,v]);
          assert.ok(Math.abs(pos.y-surface(pos.x,pos.z,y,1.2))<.012,'lost paving before '+[u,v]);
        }
        assert.ok(Math.hypot(pos.x-p.x,pos.z-p.z)<.015,'obstructed route to '+[u,v]);
      }
    }
    function check(probes){
      // Walk in both directions with the previous step as the next
      // height reference. A path can climb higher than one step above
      // the entrance. Sample the corners as well as each half metre.
      function walk(points,grade){
        assert.ok(points.length>=2,'walk needs two points');
        for(const line of [points,[...points].reverse()]){
          const [u,v,h]=line[0];
          let last=grade?grade(u,v):h;
          if(probes.floor)play(line,last);
          for(let j=1;j<line.length;j++){
            const [a,c,y]=line[j-1],[d,k,Y]=line[j];
            const n=Math.ceil(Math.hypot(d-a,k-c)*2);
            assert.ok(n>0,'empty walk segment');
            for(let i=j===1?0:1;i<=n;i++){
              const x=a+(d-a)*i/n,z=c+(k-c)*i/n;
              const expected=grade?grade(x,z):y+(Y-y)*i/n;
              assert.ok(Math.abs(expected-last)<.31,'step at '+[x,z]);
              probes.wall(x,z,last+1.6,false);
              last=probes.floor?.(x,z,expected,last)??expected;
            }
          }
        }
      }
      inspect({...probes,walk,nightImage:{data,width,height}});
      if(probes.roof)lookOut.forEach(lookout);
    }
    // Each lookout gives the walking coordinates, ground level and optional view.
    // These two-draw civic models have no reduced index range. Test the
    // loaded geometry, including the vertical lift of a shortened camera arm.
    const cameraRay=new Raycaster();
    function lookout([u,v,grade,{underHood,yaw=0,pitches=[.12,.28,.38,.45,.55,.8],atDoor}={}]){
      const p=worldPoint(u,v),y=manager.platformAt(p.x,p.z,e.y+grade,1.2);
      assert.ok(Math.abs(y-e.y-grade)<.1&&!coll.push(p,.35,y+.5),id+' inaccessible at '+[u,v]);
      const head=new Vector3(p.x,y+1.6,p.z);
      function aim(pitch,outward,open){
        const dz=7*Math.cos(pitch)*(outward?1:-1);
        const eye=head.clone().add(new Vector3(Math.sin(ry+yaw)*dz,7*Math.sin(pitch),Math.cos(ry+yaw)*dz));
        createWalkCamera(coll)(eye,head,1/30);
        const boom=eye.sub(head),length=boom.length();
        cameraRay.set(head,boom.normalize());
        const gap=(cameraRay.intersectObject(e.nearGroup,true)[0]?.distance??Infinity)-length;
        // At a handle the boom must retract inside its usual 40 cm stop.
        const fits=open?length>6.99:atDoor?length>0&&length<.4:length>.4&&length<6.99;
        assert.ok(gap>.08&&fits,
          id+' entry camera '+[u,v,pitch,outward,length,gap]);
      }
      for(const pitch of pitches)aim(pitch,false,false);
      aim(.08,true,true);
      if(underHood)aim(.8,true,false);
    }
    const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
    // Start below a canopy when checking the walking surface under it.
    const roof=(u,v,y,tolerance=.1,from=h+5)=>{
      const p=worldPoint(u,v);
      ray.ray.origin.set(p.x,e.y+from,p.z);
      const [hit]=ray.intersectObject(e.nearGroup,true);
      assert.ok(hit&&Math.abs(hit.point.y-e.y-y)<tolerance,'roof at '+[u,v,y].join(',')+' actual '+(hit?.point.y-e.y));
      return hit;
    };
    // Measure the first visible surface in model coordinates. A wall
    // collider alone cannot tell whether a recessed pane has been covered.
    const eye=new Raycaster();
    function firstHit(u,v,y,toU,toV,tolerance=.015){
      const a=worldPoint(u,v),p=worldPoint(toU,toV);
      eye.ray.origin.set(a.x,e.y+y,a.z);
      eye.ray.direction.set(p.x-a.x,0,p.z-a.z);
      const distance=eye.ray.direction.length();
      assert.ok(distance>0,'empty sight line');
      eye.ray.direction.normalize();
      const [hit]=eye.intersectObject(e.nearGroup,true);
      assert.ok(hit&&Math.abs(hit.distance-distance)<tolerance,
        'view from '+[u,v,y]+' to '+[toU,toV]+', first surface '+hit?.distance+' m, expected '+distance+' m');
      return hit;
    }
    const sight=(...args)=>firstHit(...args).object.material;
    // Sample each texture through the visible surface. An
    // emissive material can still point at an unlit office window.
    const nightAt=(...args)=>nightTexel(firstHit(...args));
    const nightBelow=(...args)=>nightTexel(roof(...args));
    function nightTexel({uv,object}){
      assert.ok(uv&&object.material.emissiveMap,'night texture on the visible pane');
      return texel(uv,data);
    }
    function dayBelow(...args){
      const {uv,object}=roof(...args);
      assert.ok(uv&&object.material.map,'day texture on the visible surface');
      day??=PNG.sync.read(Buffer.from(glass.getBaseColorTexture().getImage()));
      assert.deepEqual([day.width,day.height],[width,height]);
      return texel(uv,day.data);
    }
    function texel(uv,pixels){
      const u=Math.floor(uv.x*width),v=Math.floor(uv.y*height);
      assert.ok(u>=0&&u<width&&v>=0&&v<height,'sample inside the atlas');
      const i=(v*width+u)*4;
      return pixels.subarray(i,i+3);
    }
    assert.ok(e.farMesh);
    check({wall});
    const away={x:x+m.near+m.pre+m.ev+100,z};
    const detached=()=>{
      assert.ok(e.farMesh.visible&&!e.nearGroup.visible);
      assert.ok(!e.nearLoaded&&!e.nearPromise);
      assert.equal(e.nearGroup.children.length,0);
      check({wall});
    };
    // An arrival can finish after the player has already gone elsewhere.
    manager.update(away);
    detached();
    const pending=manager.ensureNear(e);
    assert.ok(e.nearPromise);
    manager.update(away);
    await pending;
    detached();
    await manager.ensureNear(e);
    manager.update(e);
    e.nearGroup.updateMatrixWorld(true);
    assert.ok(e.nearGroup.visible&&!e.farMesh.visible);
    assert.ok(Math.abs(e.y-dem-.24)<.01);
    check({wall,roof,floor,sight,nightAt,nightBelow,dayBelow});
    // Only regional landmarks resample as fast tiles give way to full terrain.
    live=fallback;
    for(let i=0;i<=30;i++)manager.update(e);
    e.nearGroup.updateMatrixWorld(true);
    assert.ok(Math.abs(e.y-(seoul?dem+.24:live))<.01);
    check({wall,roof,floor,sight,nightAt,nightBelow,dayBelow});
    manager.update(away);
    detached();
    await manager.ensureNear(e);
    manager.update(e);
    e.nearGroup.updateMatrixWorld(true);
    assert.ok(e.nearGroup.visible&&!e.farMesh.visible);
    check({wall,roof,floor,sight,nightAt,nightBelow,dayBelow});
    manager.update(away);
    detached();
  }finally{manager?.dispose();restore()}
  console.log('[PASS]',id,stats.tris,'triangles',file.length,'bytes, coverage, ground, approach and departure');
}
