// Load both buildings against one street tile. The garden, the two landing
// decks and all three entrances use the same world and the same collider.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Scene, Vector3 } from 'three';
import '../scripts/lib/world-static.mjs';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import { decodeChunk, decodeHLOD, decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { ChunkCollider, pointInPoly } from '../src/streamer.js';
import { loadWorkerData } from '../src/worker-init-data.js';
import { clearDoors } from './helpers/clear-doors.mjs';
import { heightAt } from '../scripts/bake-props.mjs';
import { roofStop } from '../public/interact/city-interact.js';

const read = f => readFileSync('public/' + f);
const raw = f => Uint8Array.from(read(f)).buffer;
const map = JSON.parse(read('chunks/manifest.json'));
const catalog = JSON.parse(read('data/landmarks-meta.json'));
const classic='the-classic-500', mall='lotte-star-city';
const meta = catalog.meta.filter(m => m.id === classic || m.id === mall);
const coll = new ChunkCollider(), key = '16,6';
const close = (a,b,epsilon=.003) => assert.ok(Math.abs(a-b) < epsilon, a + ' vs ' + b);
const distant=decodeHLOD(raw(map.hlod.file));
const pins=[];
for (const [x,z,h,name] of [[8204.512,3121.783,181,'더클래식500'],[8246.272,3040.244,58,'롯데백화점 건대스타시티점']]){
  const far=distant.filter(b => Math.hypot(b.cx-x,b.cz-z)<.01);
  assert.equal(far.length,1);
  close(far[0].h,6.5);
  const found=map.namedBuildings.filter(row=>row[3]===name);
  assert.equal(found.length,1);
  assert.equal(found[0][2],h);
  pins.push(found[0]);
}

// Stream the same ground geometry used by the live shop and sign planners.
const savedFetch = globalThis.fetch, savedSelf = globalThis.self;
try {
  globalThis.fetch = async p => p.endsWith('.json') ? Response.json(JSON.parse(read(p))) :
    new Response(null, { status: 404 });
  const { tables, bldgColors } = await loadWorkerData(p => p);
  let tile;
  globalThis.self = { postMessage(msg) { tile = msg; } };
  await import('../src/chunk-worker.js');
  self.onmessage({ data: {type:'init', tables, bldgColors, roofPalette:ROOF_PALETTE,
    overview:decodeTerrainOverview(raw('chunks/terrain_overview.bin'))} });
  await self.onmessage({data:{type:'build',lod:'near',key,buffer:raw('chunks/c_16_6.bin'),
    demBuf:raw('chunks/height_8_3.bin'),roofParts:map.roofParts[key]}});
  assert.equal(tile.type,'built',tile.message);
  const lobby = tile.coll.filter(b => b.fittedRoof && b.porch &&
    pins.some(([,,,,x,z])=>b.porch[0]===x && b.porch[1]===z));
  assert.equal(lobby.length,2);
  for(const [,,,,x,z] of pins)for(const b of lobby)assert.ok(!pointInPoly(x,z,b.pts));
  clearDoors(key,tile,lobby,pins,true);
  coll.setChunk(key,tile.coll);
} finally {
  globalThis.fetch = savedFetch;
  if (savedSelf === undefined) delete globalThis.self;
  else globalThis.self = savedSelf;
}

const restore = localLandmarkFiles(), local = globalThis.fetch;
globalThis.fetch = async f => (f.url ?? f) === 'data/landmarks-meta.json'
  ? Response.json({ ...catalog, meta }) : local(f);
let lm;
try {
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  lm = createLandmarkManager({ scene:new Scene(), coll, heightAt, hasTerrainAt:()=>true, origin:map.origin });
  assert.equal(lm.entries.length,2);
  const [A,B]=[lm.get(classic),lm.get(mall)];
  const stops = [[-4.45,4.2,-23,50,181.2],[4.45,3.47,29.75,40,148.3]];
  function verify(e) {
    const c = Math.cos(e.ry), s = Math.sin(e.ry);
    const point = (u,v,h=0) => new Vector3(e.x+u*c+v*s,e.y+h,e.z-u*s+v*c);
    const landing = (u,v) => {const {x,z} = point(u,v); return coll.roofAt(x,z,Infinity)-e.y;};
    assert.ok(e.farMesh);
    assert.equal(catalog.skyline.walls[e.id].length,catalog.farShapes[e.id].length);
    for (const [,u,v,,h] of e===A ? stops : [[0,-26,20,10,53.15]])close(landing(u,v),h);
    return {e,c,s,point,landing};
  }
  const towers=verify(A),shop=verify(B);
  await lm.ensureNear(A);
  lm.update(A);
  function inspect({e,c,s,point,landing}){
    assert.ok(e.nearLoaded && e.nearGroup.visible && !e.farMesh.visible);
    e.nearGroup.updateMatrixWorld(true);
    const meshes=[];
    e.nearGroup.traverse(o => {if(o.isMesh)meshes.push(o);});
    assert.equal(meshes.length,2);
    const glass = meshes.find(m => m.material.emissiveMap);
    assert.ok(glass?.geometry.attributes.uv1);
    const day = glass.material.emissiveIntensity;
    lm.setTod({id:'night'});
    assert.ok(glass.material.emissiveIntensity>day);
    lm.setTod({id:'noon'});
    close(glass.material.emissiveIntensity,day);
    const ray = (p,dir,gap=0) => {
      const [hit,next]=new Raycaster(p,dir).intersectObjects(meshes);
      assert.ok(hit,'open face at '+p.toArray());
      if(gap && next)assert.ok(next.distance-hit.distance>gap,'overlapping panels at '+p.toArray());
      return hit.point;
    };
    // The worker still owns the addresses and collision polygon. At eye
    // level the authored glazing must cover its two generic window rows,
    // without burying shop signs or sitting outside the player's radius.
    const index = e===A ? 57 : 56;
    const {pts} = decodeChunk(raw('chunks/c_16_6.bin')).buildings[index];
    const doors=e===A ? [9] : [13,14];
    for(let i=0;i<pts.length;i+=2){
      if(doors.includes(i/2))continue; // lobby checked below
      const j=(i+2)%pts.length;
      const dx=pts[j]-pts[i],dz=pts[j+1]-pts[i+1],length=Math.hypot(dx,dz);
      const dir=new Vector3(-dz/length,0,dx/length);
      for(const t of [.15,.5,.85]){
        const p=new Vector3(pts[i]+dx*t,e.y+2.9,pts[i+1]+dz*t);
        const pane=ray(p.clone().addScaledVector(dir,-.28),dir);
        const depth=p.sub(pane).dot(dir);
        assert.ok(depth>.033 && depth<.06,'display must sit in front of wall and behind sign '+index+' '+i/2+' '+depth);
      }
    }
    function roof(u,v,h) {
      close(landing(u,v),h);
      close(ray(point(u,v,200),new Vector3(0,-1,0)).y,e.y+h,.12);
      assert.ok(!coll.push(point(u,v),.32,e.y+h+.1));
      assert.ok(coll.push(point(u,v),.32,e.y+h-.1));
    }
    return {e,c,s,point,landing,ray,roof};
  }
  {
    const {e,c,s,point,landing,ray,roof}=inspect(towers),[,,,,X,Z]=pins[0];
    close(e.y,17.1);
    close(point(22.8,-4.45).x,X,.05);
    close(point(22.8,-4.45).z,Z,.05);
    for(const [z,u,v,n,h] of stops){
      for(const i of [-8,0,8]) for(const j of [-8,0,8]) roof(u+i,v+j,h);
      const dest=point(u,v,h);
      for(const k of [-2,0,2]){
        const p=point(22.8,z+k);
        const result=roofStop(coll,p.x,p.z,heightAt(p.x,p.z));
        assert.equal(result?.n,n);
        close(result.x,dest.x);
        close(result.z,dest.z);
        close(result.top,dest.y);
      }
      for(let i=0;i<12;i++){
        const p=point(22.05+i*.45,z);
        assert.ok(!coll.push(p,.36,heightAt(p.x,p.z)+.6),'blocked lift approach '+n);
      }
      const dir=new Vector3(-c,0,s);
      const pane=ray(point(23,z+.56,1.53),dir);
      const actor=pane.clone().addScaledVector(dir,-.06);
      assert.ok(coll.push(actor,.35,actor.y));
      close(actor.distanceTo(pane),.36,.004);
      roof(23.61,z,4.36);
      // The sill follows a crossfall. Sample both outer leaves just
      // above the pavement and approach each reveal from the side.
      for(const side of [-1,1]){
        const low=point(21.5,z+side*2.65);
        low.y=heightAt(low.x,low.z)+.015;
        close(ray(low.clone().addScaledVector(dir,-.5),dir).distanceTo(low),0,.012);
        const edge=point(21.42,z+side*2.83,1.55);
        const along=new Vector3(s*side,0,c*side);
        close(ray(edge.clone().addScaledVector(along,.15),along.negate()).distanceTo(edge),0,.012);
      }
      // Looking out from beneath the canopy, the sign has a back
      // and a folded lower edge, including at the centre of each bay.
      const back=ray(point(22,z,3.78),dir.clone().negate());
      close(back.distanceTo(point(23.98,z,3.78)),0,.012);
      close(ray(point(24.05,z,2.6),new Vector3(0,1,0)).y,e.y+3.56,.012);
    }
    const sill=ray(point(21.65,1.12,.53),new Vector3(0,-1,0));
    assert.ok(sill.y>heightAt(sill.x,sill.z)&&sill.y<e.y,'central sill misses the dip');
    // The glass corner flares continuously above the street frontage.
    const reach=h=>{
      const p=point(-32,34.61,h);
      return ray(p,new Vector3(c,0,-s)).distanceTo(p);
    };
    const a=reach(5.05),b=reach(13),d=reach(20.4);
    assert.ok(a-b>.29&&b-d>.28,'flat or missing Neungdong-ro corner');
    const up=new Vector3(0,1,0),down=new Vector3(0,-1,0);
    // The soffit follows the slight angle of A's south edge. From just
    // above the entrance canopy there must be no strip of sky.
    for(const x of [22.5,23.5,24.5]){
      close(ray(point(x,-4.49,6),up).y,e.y+21.42,.01);
    }
    // The corner of each landing support crosses the notched facade.
    // A ray from below must meet the foot, not the slab 4.9 m above it.
    for(const [u,v,h] of [[12.5,-31.4,175.8],[13.54,-29.4,175.8],
      [-5.65,38.97,142.9],[-5.37,39.11,142.9]]){
      close(ray(point(u,v,h-1),up).y,e.y+h,.01);
    }
    // From above, probe the two folded gables and the west lantern.
    close(ray(point(11.89,-38.68,183),down).y,e.y+179.09,.05);
    close(ray(point(-17.86,27.77,150),down).y,e.y+146.17,.05);
    const head=u=>ray(point(u,34.61,25),down).y-e.y;
    close(head(-29.84),22.32,.04);
    assert.ok(head(-29.84)-head(-29.56)>.4,'flat lantern coping');
    // Follow the outer glass down through each five-floor belt.
    // On the short tower there are only 35 rows above the podium.
    const courses=[[-3.4,-38.95,9,169.3],[9,46.15,7,136.4]];
    for(const [x,z,n,top] of courses){
      let above=190;
      for(let k=n;k>0;k--){
        const h=21.42+(top-21.42)*k/n;
        close(ray(point(x,z,above),down).y,e.y+h,.012);
        above=h-1;
      }
      close(ray(point(x,z,above),down).y,e.y+21.45,.012);
    }
    // Each safety shelf folds back under the lip of the landing pad.
    for(const [,x,z,,h] of stops){
      close(ray(point(x+11.3,z,h+2),down).y,e.y+h-.56,.012);
      close(ray(point(x+11.3,z,h-2),up).y,e.y+h-.75,.012);
    }
    // Approach both returns of a north sill from the side.
    for(const [x,dx] of [[-27.425,1],[-24.875,-1]]){
      const along=new Vector3(c*dx,0,-s*dx);
      const hit=ray(point(x-.2*dx,-41.77,5.97),along);
      close(hit.distanceTo(point(x,-41.77,5.97)),0,.012);
    }
    // The corresponding sills and floor bands stop at the lobby.
    // Check both the glass depth and the gap to the next face.
    for(const z of [-6.83,6.83])for(const y of [5.03,5.99,8.98]){
      const hit=ray(point(22,z,y),new Vector3(-c,0,s),.1);
      close(hit.distanceTo(point(21.34,z,y)),0,.012);
    }
    // The folded glazing stays intact when the fine centre mullion
    // drops out. Return to the close view before checking the pool.
    const rib=()=>{
      const p=point(-32,34.83,9.22);
      return ray(p,new Vector3(c,0,-s)).distanceTo(p);
    };
    const near=rib();
    lm.update(point(425,0));
    for(const [x,z] of courses)close(ray(point(x,z,190),down).y,e.y+21.45,.012);
    const pane=rib();
    assert.ok(pane-near>.07 && pane-near<.12,'lantern mullion depth');
    lm.update(e);
    close(rib(),near);
    // The former 181 m roof must not span the space between the towers.
    for(const x of [-16,-7,0,10,18])roof(x,3,21.45);
    // A single exposed panel covers the length of the 25 m pool.
    // No hidden copy of the old tower or ceiling above it.
    for (const u of [-23.65,-11.2,1.25]) {
      const water=ray(point(u,4.45,195),new Vector3(0,-1,0));
      close(water.y,e.y+21.47,.006);
      close(landing(u,4.45),21.45);
    }
    roof(-14,-12,178.58);
    roof(22,19,145.68);
    roof(-2,-9,175.8);
    roof(1,17,142.9);
  }
  {
    const {e,point,ray,roof}=inspect(shop),[,,,,X,Z]=pins[1];
    const dest=point(-26,20,53.15);
    close(e.y,17.5);
    close(point(-22,-8).x,X,.05);
    close(point(-22,-8).z,Z,.05);
    for(const u of [-29,-26,-23])for(const v of [17,20,23])roof(u,v,53.15);
    // No office slab over the entrance, skylights, service plant or terrace.
    roof(-22,-6.73,37.04);
    roof(11,-17.1,18.6);
    roof(40,-10,24.32);
    roof(-.5,-12.52,23.24);
    roof(-7.3,21,56.99);
    roof(6.1,13.3,56.01);
    const a=e.ry+Math.atan2(1.69,11.3);
    const dir=new Vector3(Math.sin(a),0,Math.cos(a));
    const across=new Vector3(dir.z,0,-dir.x);
    for(const k of [-3,0,3]){
      const p=point(-22,-8,1.56).addScaledVector(across,k);
      for(let d=-5;d<=.75;d+=.25){
        const approach=p.clone().addScaledVector(dir,d);
        assert.ok(!coll.push(approach,.36,heightAt(approach.x,approach.z)+.64),'blocked arcade approach');
      }
      const pane=ray(p,dir);
      const actor=pane.clone().addScaledVector(dir,-.06);
      assert.ok(coll.push(actor,.35,actor.y));
      close(actor.distanceTo(pane),.36,.012);
      const result=roofStop(coll,p.x,p.z,heightAt(p.x,p.z));
      assert.equal(result?.n,10);
      close(result.x,dest.x);
      close(result.z,dest.z);
      close(result.top,dest.y);
    }
  }
} finally {
  lm?.dispose();
  restore();
}
console.log('[PASS] Konkuk store garden, Classic 500 heliports, 10/50/40 lift stops and three street approaches');
