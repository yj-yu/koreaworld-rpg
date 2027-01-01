// Run after scripts/gen-jonggak-sc-bank.mjs --write.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {Vector3} from 'three';
import {heightAt} from '../scripts/bake-props.mjs';
import {roofStop} from '../public/interact/city-interact.js';
import {signMount,planChunkSigns} from '../src/signs.js';
import {decodeChunk,decodeHLOD,decodeTerrainOverview,ROOF_PALETTE} from '../src/chunk-format.js';
import {fitLots} from '../src/station-spans.js';
import {loadWorkerData} from '../src/worker-init-data.js';
import {pointInPoly} from '../src/streamer.js';
import {checkFittedTowers} from './helpers/fitted-towers.mjs';
import {checkRoofStairs} from './helpers/roof-stairs.mjs';
import {clearDoors} from './helpers/clear-doors.mjs';

const id='jonggak-sc-bank';
const site={
  tile:'0_-2',index:388,center:[389.01666,-506.26666],address:[389,-506],
  detail:true,surveyHeight:98.7,floors:22,landing:[-1.55,-5.5,98.7],
  inward:[-.705052084,-.709155525],porch:[399.783,-470.695,6.4],canopyHeight:4.71,
};
const read=f=>readFileSync('public/'+f);
const raw=f=>Uint8Array.from(read('chunks/'+f+'.bin')).buffer;
const json=f=>JSON.parse(read(f+'.json'));
const map=json('chunks/manifest');
const pin=map.namedBuildings.find(r=>r[0]===389 && r[1]===-506);
assert.deepEqual(pin,[389,-506,99,'한국스탠다드차타드은행 빌딩',...site.porch.slice(0,2)]);
assert.ok(!json('data/tower-names').some(r=>r[7]==='제일은행빌딩' && Math.hypot(r[0]-384.6,r[1]+476.9)<.2));
assert.ok(gzipSync(read('models/heroes/'+id+'.glb')).length<196*1024);

// The atrium belongs to the same address. Its source record remains
// 77.8 m tall. Only its worker copy and its skyline box become a deck.
const key='0,-1',parts=map.roofParts[key],buffer=raw('c_0_-1');
const {buildings}=decodeChunk(buffer),lot=buildings[95],copy=buildings.slice();
assert.ok(Math.abs(lot.h-77.8)<.001 && lot.hEst===0);
assert.ok(!pointInPoly(pin[4],pin[5],lot.pts));
assert.deepEqual(parts[95],{height:77.8,fitted:true,deck:6.5,corners:8,porch:site.porch,glassLobby:true});
assert.equal(fitLots(copy,parts)[95].replaced,0xff1);
assert.deepEqual(copy[95],{...lot,h:6.5,hEst:1});
const proxy=decodeHLOD(raw('hlod')).filter(b=>Math.hypot(b.cx-376.0375,b.cz+481.85)<.01);
assert.deepEqual(proxy.map(b=>b.h),[6.5]);
const boxes=json('data/landmarks-meta').farShapes[id];
assert.ok(!boxes.some(([,,y,,,h])=>Math.abs(y+h-77.8)<.01));
const screens=boxes.filter(([,,y,,,h])=>Math.abs(y+h-34.119)<.01);
assert.equal(screens.length,3);
assert.deepEqual(screens.map(t=>t[4]),[13.45,17,13.45]);
// The centre and both returns must stand on the fifth-floor roof.
for(const screen of screens)for(const t of [-.499,0,.499]){
  const x=screen[1]+t*screen[4]*Math.cos(screen[7]);
  const z=screen[3]-t*screen[4]*Math.sin(screen[7]);
  assert.ok(boxes.some(([,X,y,Z,w,h,d,a])=>{
    const u=x-X,v=z-Z,c=Math.cos(a),s=Math.sin(a);
    return y<=0 && Math.abs(y+h-screen[2])<.01 &&
      Math.abs(c*u-s*v)<w/2 && Math.abs(c*v+s*u)<d/2;
  }));
}

// checkFittedTowers owns the north tile. Build the second tile in
// isolation as well, without adding a second model or destination.
async function atriumTile(){
  const savedFetch=globalThis.fetch,savedSelf=globalThis.self;
  let tile;
  try {
    globalThis.fetch=async p=>p.endsWith('.json') ? Response.json(JSON.parse(read(p))) :
      new Response(null,{status:404});
    const {tables,bldgColors,signFaces}=await loadWorkerData(p=>p);
    globalThis.self={postMessage(m){tile=m;}};
    await import('../src/chunk-worker.js?sc-atrium');
    await self.onmessage({data:{type:'init',tables,bldgColors,roofPalette:ROOF_PALETTE,
      overview:decodeTerrainOverview(raw('terrain_overview'))}});
    await self.onmessage({data:{type:'build',lod:'near',key,buffer,
      demBuf:raw('height_0_-1'),roofParts:parts}});
    assert.equal(tile.type,'built',tile.message);
    const doors=tile.coll.filter(b=>b.fittedRoof && b.porch?.[0]===pin[4] && b.porch[1]===pin[5]);
    assert.equal(doors.length,1);
    assert.deepEqual(doors[0].porch,site.porch);
    assert.ok(Math.abs(doors[0].top-heightAt(389,-506)-6.5)<.1);
    const signs=planChunkSigns(json('chunks/s_0_-1'),{blds:tile.coll,shop:tile.shop,
      pip:pointInPoly,heightAt,signFaces:signFaces.get(key),signMountCm:map.signMountCm?.[key]});
    assert.ok(!signs.some(([f])=>f[11]===doors[0]));
    clearDoors(key,tile,doors,[pin],true);
    return tile.coll;
  } finally {
    globalThis.fetch=savedFetch;
    if(savedSelf===undefined)delete globalThis.self;
    else globalThis.self=savedSelf;
  }
}
const south=await atriumTile();
const up=new Vector3(0,1,0),down=new Vector3(0,-1,0),bands=[];
await checkFittedTowers(new Map([[id,site]]),'0_-1',ctx=>{
  const {coll,point,roof,ray,close,dest,checkProbes}=ctx;
  const [,,,,X,Z]=site.pin;
  const walk=heightAt(X,Z);
  const inward=point(...site.inward).sub(point(0,0)).normalize();
  const side=new Vector3(inward.z,0,-inward.x);
  const at=(a,d,y)=>new Vector3(X,y,Z).addScaledVector(inward,d).addScaledVector(side,a);
  const grade=p=>heightAt(p.x,p.z);

  // No tile, either tile or both tiles. The GLB alone supplies the
  // walkable roof, the porch and the same 22-floor stop in every case.
  const north=coll.byChunk.get('0,-2');
  assert.ok(north?.length);
  for(const [n,s] of [[null,null],[null,south],[north,south],[north,null]]){
    coll.setChunk('0,-2',n);
    coll.setChunk(key,s);
    roof(-9,28,22.12);
    roof(-1.55,-5.5,98.7);
    const p=at(0,0,walk+1.55);
    assert.ok(!coll.push(p,.35,p.y));
    const ride=roofStop(coll,p.x,p.z,p.y);
    assert.equal(ride?.n,22);
    close(ride.x,dest.x);
    close(ride.z,dest.z);
    close(ride.top,dest.y);
    checkProbes(coll,p,inward,ride);
    for(let i=-21;i<=2;i++){
      const q=at(.57,i*.25,walk);
      assert.ok(!coll.push(q,.35,grade(q)+.6),'atrium approach');
    }
  }

  // Original plaque and four shops along the north lane. Keep
  // both projecting signs with either panel width.
  for(const [branded,slots] of [site.signs,site.brandedSigns].entries()){
    assert.equal(slots.length,7);
    for(const [label,floor,t,w] of [
      ['아워홈SC제일은행',1,31.915,2.35],['폴바셋',1,branded?36.615:35.765,branded?2:1.15],
      ['GS25',1,branded?26.215:27.865,branded?3:1.35],['트래블홀릭',1,branded?40.515:38.815,1.55],
      ['제일은행빌딩',7,1.95,1.45],['폴바셋',5,branded?39.115:37.415,.3],
      ['트래블홀릭',5,branded?42.565:40.865,.3],
    ]){
      const it=slots.find(r=>r[6]===floor && r[8]===label);
      assert.ok(it,label);
      const [f,u,width,,lo]=it;
      close(f[0],f[11].pts[10]);
      close(f[1],f[11].pts[11]);
      close(u,t);
      close(width,w);
      close(signMount(it),floor===5 ? .05 : .09);
      if(floor===5)assert.ok(it[5]<point(0,0,7.4).y-.35,label+' lintel');
      const x=f[0]+f[8]*u+f[6]*1.27,z=f[1]+f[9]*u+f[7]*1.27,y=heightAt(x,z);
      assert.ok(lo-y>(floor===7?1:1.8) && lo-y<7,label);
      assert.ok(!coll.push({x,z},.34,y+.6),label);
    }
  }

  // Check each sliding leaf, the sloping saddle and its etched bands.
  const sill=grade(at(0,.864,0)),marks=[];
  const depth=(s,y)=>{
    const p=at(s,0,y);
    return ray(p,inward).distanceTo(p);
  };
  for(let i=-3;i<3;i++){
    const a=(i+.5)*1.087;
    for(let j=-20;j<=2;j++){
      const p=at(a,j*.25,walk);
      assert.ok(!coll.push(p,.35,grade(p)+.6),'door '+i);
    }
    const step=at(a,.864,sill+.44);
    close(ray(step,down).y,grade(step)+.068,.016);
    const glass=depth(a,sill+1.5);
    close(glass,.912,.009);
    close(glass-depth(a,sill+1.14),.021,.008);
    marks.push(glass-depth(a,sill+1.233));
  }
  bands.push(marks);
  const low=walk+4.71-.746;
  for(const a of [-2.174,0,2.174]){
    close(depth(a,sill+2.97),.7,.009);
    const p=at(a,0,walk+2);
    close(ray(p,up).y,low+.034,.033);
    assert.ok(!coll.push(p,.31,low-.08));
    assert.ok(coll.push(p,.31,low+.08));
  }
  const lip=at(.353,-2.65,low+.018);
  close(ray(lip,inward.clone().multiplyScalar(-1)).distanceTo(lip),.23,.009);
  for(const a of [-8.47,-7.98,0,7.98,8.47]){
    for(const y of [23.12,27,31.04,33.9])close(depth(a,point(0,0,y).y),1.99,.009);
  }
  // The side panels turn towards the other two approaches. Sample
  // both folds and the two outside ends at all three heights.
  const bend=42*Math.PI/180;
  for(const sign of [-1,1])for(const span of [.12,4,9,13.3]){
    const a=sign*(8.5+span*Math.cos(bend));
    const want=1.99+span*Math.sin(bend);
    for(const y of [23.12,28.51,33.9])close(depth(a,point(0,0,y).y),want,.022);
  }
  // Granite reveals, recessed glazing and all sixteen sill bands.
  const front=(x,y)=>{
    const p=point(x,15,y);
    return ray(p,point(x,14,y).sub(p).normalize()).distanceTo(p);
  };
  for(let j=1;j<17;j++){
    const y=22.12+j*(87.6-22.12)/17;
    const pane=front(1.39,y+.81);
    close(pane-front(.57,y+.81),.526,.009);
    close(pane-front(1.39,y),.096,.009);
  }
  checkRoofStairs(ctx,[7.45,-5.5],[1,0],93.2);
  for(const z of [-13.1,1.55])roof(-18,z,95.88);
  for(const x of [-12,24])roof(x,-5.5,93.2);
});
assert.ok(bands.some(row=>row.every(n=>Math.abs(n)<.004)));
assert.ok(bands.some(row=>row.every(n=>Math.abs(n-.021)<.009)));
console.log('[PASS] SC First Bank, two street tiles, diagonal atrium, shops and roof access');
