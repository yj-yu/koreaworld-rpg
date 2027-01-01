import assert from 'node:assert/strict';
import * as T from '../../src/three-ns.js';
import {ChunkCollider} from '../../src/streamer.js';
import {shelters,shelterType} from '../../public/app-ext/north-stops.js';

// Use the game collider at the quantised placement, including the narrow
// passage between the two panels and the extra seat in the bench variant.
export function verifyShelters(rows,atlas) {
  const cells=new Set(),scene=new T.Scene(),collider=new ChunkCollider();
  const renderer=shelters({T,scene,collider,rows});
  const mat=new T.Matrix4(),types=new Set(),anchors=new Set();
  const coastal=rows.filter(r=>shelterType(r)===4);
  assert.equal(coastal.length,19);
  assert.ok(coastal.some(([x,z])=>x===23988400&&z===-46073595));
  for(const a of coastal)for(const b of rows){
    if(shelterType(b)!==4)assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])>58400);
  }
  const concrete=rows.filter(r=>shelterType(r)===3);
  assert.equal(concrete.length,11);
  assert.ok(concrete.some(([x,z])=>x===-11252329&&z===-5287926));
  // The new frame replaces the old one throughout this group of stops.
  // No active list (radius 292 m) can require both here.
  for(const a of concrete)for(const b of rows){
    if(shelterType(b)!==3)assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])>58400);
  }
  let tests=0;
  for(const row of rows){
    assert.ok(row.length===5 && row.every(Number.isSafeInteger));
    const [px,pz,h,angle,flags]=row;
    const x=px/100,z=pz/100,y=h/100,a=angle*Math.PI/18000,c=Math.cos(a),s=Math.sin(a);
    assert.ok(angle>=0 && angle<36000 && flags>=4 && flags<=7);
    cells.add(Math.floor(x/500)*65536+Math.floor(z/500));
    anchors.add(px+','+pz);
    const type=shelterType(row),slab=type===3,twin=type===1,seat=!!(flags&2);
    types.add(type);
    if(type===4)assert.equal(flags,5);
    else if(slab)assert.equal(flags,4);
    else assert.equal(type,flags&2?2:flags&1?0:1);
    renderer.rebuild(x,z);
    assert.ok(scene.children.length<=(slab||type===4?1:3));
    let matches=0;
    for(const mesh of scene.children){
      if(type===4){
        const g=mesh.geometry;
        const total=Object.values(g.attributes).reduce((n,b)=>n+b.array.byteLength,
          mesh.instanceMatrix.array.byteLength+g.index.array.byteLength);
        assert.ok(total<=34000&&g.index.count/3<=660);
        assert.equal(mesh.instanceMatrix.count,coastal.length);
      }
      if(slab){
        const g=mesh.geometry;
        const total=Object.values(g.attributes).reduce((n,b)=>n+b.array.byteLength,
          mesh.instanceMatrix.array.byteLength+g.index.array.byteLength);
        assert.ok(total<=16000&&g.index.count/3<=300);
        assert.equal(mesh.instanceMatrix.count,concrete.length);
      }
      assert.ok(mesh.isInstancedMesh && mesh.count>0 && mesh.count<=rows.length);
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,mat);
        const v=mat.elements;
        if(Math.hypot(v[12]-x,v[14]-z)>.04)continue;
        assert.ok(Math.abs(v[13]-y)<.001 && Math.abs(v[0]-c)<.0001 && Math.abs(v[2]-s)<.0001);
        matches++;
      }
    }
    assert.equal(matches,1);
    const hit=(u,v,H=.5)=>{
      tests++;
      return !!collider.push({x:x+u*c-v*s,z:z+u*s+v*c},.35,y+H);
    };
    for(let i=-26;i<=26;i++){
      assert.ok(!hit(i*.1,-.47) && !hit(i*.1,1.21));
      if(twin)assert.ok(!hit(0,i*.05));
    }
    if(type===4){
      for(const u of [-1.64,0,1.64]){
        assert.ok(hit(u,.566,2.09)&&!hit(u,.566,3.4));
      }
      for(const u of [-.82,.82]){
        assert.ok(hit(u,.58,.421)&&hit(u,.561,1.412));
        assert.ok(!hit(u,.58,.716)&&!hit(u,.561,2.21));
      }
    }
    if(slab){
      for(const u of [-1.802,0,1.802]){
        assert.ok(hit(u,.443)&&!hit(u,.443,3.4));
      }
      for(const k of [-1,1]){
        assert.ok(hit(.923*k,.57,.32));
        assert.ok(!hit(.923*k,.57,1.12));
        assert.ok(!hit(1.24*k,.04,.47));
      }
      continue;
    }
    for(const u of twin?[-1.79,-.66,.66,1.79]:[-1.7,1.7]) {
      assert.ok(hit(u,.54));
      assert.ok(!hit(u,.54,3.4));
    }
    assert.equal(hit(0,-.02),seat);
  }
  assert.equal(types.size,5);
  assert.ok(anchors.size>=180 && anchors.size===rows.length);
  assert.deepEqual([...cells].sort((a,b)=>a-b),atlas.stopCells);
  {
    // Crossing cities reuses one texture. Two stops within Chongjin
    // must not upload the same paintings twice.
    const common=rows.find(r=>shelterType(r)===0),paint=coastal[0];
    function go(row){
      renderer.rebuild(row[0]/100,row[1]/100);
      return scene.children[0].material.map;
    }
    const map=go(common);
    if(map){
      let version=map.version;
      assert.equal(go(paint),map);
      assert.equal(map.version,++version);
      assert.equal(go(coastal.at(-1)),map);
      assert.equal(map.version,version);
      assert.equal(go(common),map);
      assert.equal(map.version,++version);
    }
  }
  renderer.dispose();
  renderer.rebuild(0,0);
  renderer.dispose();
  assert.equal(scene.children.length,0);
  assert.equal(collider.extra.length,0);
  console.log(rows.length,'road shelters and',tests,'access samples verified');
}

// Compare the corrected stop centres with the actual near worker.
// The single-stop collider above cannot catch an unrelated building.
export async function verifyStopPads(rows,makeSampler){
  const expected=[
    [-22724900,-28170007],
    [-10765501,-16723774],
    [4022674,-17698719],
    [23898678,-46001290],
    [24708945,-47080530],
    [24959212,-46845038],
    [24836582,-46827935],
    [24468672,-46662383]
  ];
  const chosen=expected.map(([x,z])=>{
    const row=rows.find(r=>r[0]===x&&r[1]===z);
    assert.ok(row,'Missing adjusted stop '+x+','+z);
    return row;
  });
  const points=chosen.map(([x,z])=>[x/100,z/100]);
  const {collider,surfaceAt,coverAt}=await makeSampler(points);
  let samples=0;
  for(const [a,b,h,angle] of chosen){
    const r=angle*Math.PI/18000,c=Math.cos(r),s=Math.sin(r);
    for(let i=-22;i<=22;i++)for(let j=-8;j<=8;j++){
      const x=a/100+.1*(i*c-j*s),z=b/100+.1*(j*c+i*s);
      const ground=surfaceAt(x,z),walk=collider.sidewalkAt(x,z,2);
      const top=walk>ground&&walk<ground+.44?walk:ground;
      assert.ok(Math.abs(top-h/100)<.15,'Straddles kerb or uneven ground');
      assert.notEqual(coverAt(x,z),3);
      assert.ok(Number.isFinite(walk)||!Number.isFinite(collider.roadAt(x,z)));
      assert.ok(!collider.push({x,z},.444,top+.432),'Stop inside a facade or wall');
      samples++;
    }
  }
  console.log(chosen.length,'adjusted stops and',samples,'ground samples verified');
}
