// Check the on-demand page, contact rings and the existing bench action.
// Use the same Three exports as the browser, including instancing and culling.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import * as T from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { seatCells } from '../public/app-ext/north-world.js';
import { createScenery } from '../public/app-ext/north-seats.js';

// The white marker is solid. Blooms, low grass and bent seed heads
// have no contact rectangles. Test both sides of the x=500 seam.
{
  const {margins,edges}=await import('../public/app-ext/north-field-edges.js');
  const way={c:3,w:7,pts:[[412,25],[461,25],[528,25],[600,25]]};
  const game={heightAt:(x,z)=>5+x*.003-z*.046,coverAt:()=>11};
  const collider=new ChunkCollider(),scene=new T.Scene();
  const sample={x:498,z:25,ways:[[way]],collider,game,bloom:true,blocked:()=>false};
  const layout=patch=>margins({...sample,...patch},new Set());
  const {signs,flowers}=layout();
  assert.ok(signs.length>=10&&signs.length<=12);
  assert.equal(flowers.length,48);
  for(const p of [...signs,...flowers]){
    assert.equal(p.y,game.heightAt(p.x,p.z));
    assert.ok(Math.abs(p.z-25)>4.72);
  }
  assert.deepEqual(layout({game:{...game,mobile:{lowSpecActive:true}}}).signs,signs);
  assert.equal(layout({game:{...game,mobile:{lowSpecActive:true}}}).flowers.length,18);
  for(const patch of [{c:0},{c:6},{bridge:true},{w:2}]){
    assert.equal(layout({ways:[[{...way,...patch}]]}).signs.length,0);
  }
  for(const cover of [0,1,3,6,9,10,12]){
    assert.equal(layout({game:{...game,coverAt:()=>cover}}).signs.length,0);
  }
  assert.equal(layout({game:{...game,heightAt:(x,z)=>z>26?9:z<24?-8:1}}).signs.length,0);
  assert.deepEqual(layout({bloom:false}),{signs,flowers:[]});
  const west=layout({x:483}),east=layout({x:515});
  const shared=rows=>rows.signs.filter(p=>Math.abs(p.x-500)<25).sort((a,b)=>a.x-b.x||a.z-b.z);
  assert.ok(shared(west).length>2);
  assert.deepEqual(shared(west),shared(east));
  const paused={roadReady:()=>false,kindAt(){assert.fail('forced a pending road grid');}};
  assert.equal(layout({collider:paused}).signs.length,0);
  const bridge={roadReady:()=>true,hits:()=>false,kindAt:(x,z)=>Math.abs(x-500)<11?2:0};
  const side=layout({collider:bridge,blocked:(x,z)=>z>25});
  assert.ok(side.signs.length>0);
  assert.ok([...side.signs,...side.flowers].every(p=>p.z<25&&Math.abs(p.x-500)>=11));

  const corner=signs[0],gap=.121*corner.w;
  const diagonal={...bridge,kindAt:(x,z)=>x>corner.x+gap*.97&&x<corner.x+gap*1.1&&
    z>corner.z+gap*.97&&z<corner.z+gap*1.1?1:0};
  assert.ok(layout({collider:diagonal}).signs.every(p=>p.x!==corner.x||p.z!==corner.z));

  const art=edges(T,scene),saved=[];
  function count(){
    return scene.children.map(m=>m.count);
  }
  const first=signs[0];
  art.visit({...sample,x:first.x,z:first.z});
  assert.ok(!collider.hits(first,.2));
  art.visit(sample);
  assert.deepEqual(count(),[signs.length,flowers.length]);
  let bytes=0,tri=0;
  for(const m of scene.children){
    const g=m.geometry;
    for(const obj of [g,m])obj.addEventListener('dispose',()=>saved.push(obj));
    bytes+=m.instanceMatrix.array.byteLength+m.instanceColor.array.byteLength+g.index.array.byteLength;
    for(const a of Object.values(g.attributes))bytes+=a.array.byteLength;
    tri+=g.index.count/3*m.instanceMatrix.count;
    assert.ok(m.isInstancedMesh&&m.boundingSphere.radius<65);
    const attr=g.attributes.position;
    for(let j=0;j<g.index.count;j+=3){
      const [a,b,c]=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(attr,g.index.getX(j+k)));
      assert.ok(b.sub(a).cross(c.sub(a)).lengthSq()>1e-17);
    }
  }
  assert.ok(bytes<80000&&tri<45000);
  scene.children[0].material.addEventListener('dispose',()=>saved.push('paint'));
  const original=collider.extra.slice();
  for(const row of signs){
    assert.ok(collider.hits(row,.01));
    assert.ok(!collider.hits({...row,z:25},.38));
  }
  art.visit({...sample,bloom:false});
  assert.deepEqual(count(),[signs.length,0]);
  assert.ok(original.every((b,i)=>collider.extra[i]===b));
  art.visit({...sample,x:520});
  assert.equal(collider.extra.length,count()[0]);
  art.dispose();art.dispose();
  assert.equal(collider.extra.length,0);
  assert.equal(scene.children.length,0);
  assert.equal(saved.length,5);
  console.log('KP field edges',tri,'triangles,',bytes,'bytes, contact, grid, seam and release');
}

const rows=JSON.parse(inflateRawSync(readFileSync(new URL('../public/north/park-seats.bin',import.meta.url))));
const cell=([x,z])=>Math.floor(x/50000)*65536+Math.floor(z/50000);
assert.deepEqual(new Set(rows.map(cell)),seatCells);
assert.equal(new Set(rows.map(([x,z])=>x+','+z)).size,rows.length);
assert.deepEqual([0,1].map(k=>rows.filter(r=>r[4]===k).length),[160,29]);
const savedDoc=globalThis.document,savedGame=globalThis.__game;
const providers=[],interact={register:p=>providers.push(p)};
function nearby(x,z){
  const out=[];
  for(const p of providers)p.near(x,z,out);
  return out;
}
const scene=new T.Scene(),collider=new ChunkCollider();
let peak=0,bytes=0;
try {
  const context=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k] || (()=>{})});
  globalThis.document={createElement:()=>({getContext:()=>context})};
  const pos=new T.Vector3();
  globalThis.__game={st:{pos}};
  const runtime=createScenery({T,scene,collider,rows});
  runtime.rebuild(0,0);
  assert.equal(scene.children.length,0);
  runtime.bind();
  assert.ok(!runtime.bound);
  runtime.bind(interact);
  runtime.bind(interact);
  assert.ok(runtime.bound);
  assert.equal(providers.length,1);
  const meshes=new Set();
  let shadows;
  for(const row of rows){
    const [u,v,h,angle,kind]=row;
    assert.ok(row.every(Number.isInteger) && angle>=0 && angle<36000);
    const x=u/100,z=v/100,y=h/100,t=angle*Math.PI/18000;
    const sx=x-Math.sin(t)*1.02,sz=z+Math.cos(t)*1.02;
    pos.set(sx,y,sz);
    runtime.rebuild(sx,sz);
    runtime.rebuild(sx,sz);
    const shade=scene.getObjectByName('KP park contact shadows');
    assert.ok(shade?.isInstancedMesh && shade.material.transparent && !shade.material.depthWrite);
    if(shadows)assert.equal(shadows,shade);
    shadows=shade;
    const visible=rows.filter(r=>Math.hypot(r[0]/100-sx,r[1]/100-sz)<=220);
    assert.equal(shade.count,visible.reduce((n,r)=>n+(r[4]?1:3),0));
    // A single local origin avoids centimetre jumps in the far northeast.
    const m=new T.Matrix4();
    let j=0;
    for(const r of visible){
      assert.equal(r.length,7);
      for(const offset of r[4]?[0]:[0,-.575,.575]){
        shade.getMatrixAt(j++,m);
        const [x0,y0,z0]=new T.Vector3().setFromMatrixPosition(m).add(shade.position).toArray();
        assert.ok(Math.abs(y0-(r[2]/100+.017+offset*r[5]*.001))<.0001);
        assert.ok(Math.abs(Math.hypot(x0-r[0]/100,z0-r[1]/100)-Math.abs(offset))<.0001);
        const {elements:e}=m;
        assert.ok(Math.abs(e[1]/Math.hypot(e[0],e[2])-r[5]*.001)<.000001);
        assert.ok(Math.abs(e[9]/Math.hypot(e[8],e[10])-r[6]*.001)<.000001);
      }
    }
    const fixtures=scene.children.filter(m=>m!==shade);
    assert.ok(fixtures.length>0 && fixtures.length<=2);
    let seen=0;
    for(const mesh of fixtures){
      meshes.add(mesh);
      assert.ok(mesh.isInstancedMesh && mesh.count>0);
      seen+=mesh.count;
      if(mesh.name.includes(kind?'baskets':'benches')){
        const local=new T.Vector3(x,y+.33,z).sub(mesh.position);
        assert.ok(mesh.boundingSphere.containsPoint(local));
        const m=new T.Matrix4();
        let gap=Infinity;
        for(let i=0;i<mesh.count;i++){
          mesh.getMatrixAt(i,m);
          const p=new T.Vector3().setFromMatrixPosition(m);
          assert.ok(Math.hypot(p.x,p.z)<=440.001);
          gap=Math.min(gap,Math.hypot(local.x-p.x,local.z-p.z));
        }
        assert.ok(gap<.0001,'instance translation drift');
      }
    }
    assert.equal(seen,rows.filter(r=>Math.hypot(r[0]/100-sx,r[1]/100-sz)<=220).length);
    assert.equal(collider.extra.length,seen);
    // Match walking.js, including the high side of a gently sloping path.
    for(const height of [y+.5,y+.61])assert.ok(collider.push({x,z},.35,height));
    assert.ok(!collider.push({x:sx,z:sz},.35,y+.5));
    if(kind){
      assert.ok(!nearby(x,z).some(p=>p.x===x && p.z===z));
      continue;
    }
    // A pair may face each other. Step past the midpoint to pick this one.
    pos.set(x-Math.sin(t)*.72,y,z+Math.cos(t)*.72);
    assert.ok(!collider.push({x:pos.x,z:pos.z},.35,y+.5));
    const [candidate]=nearby(pos.x,pos.z);
    assert.equal(candidate?.kind,'seat');
    assert.equal(candidate.seatHeight,.45);
    assert.equal(candidate.y,y);
    const stand={x:candidate.x,z:candidate.z};
    assert.ok(Math.hypot(stand.x-x,stand.z-z)<.04);
    assert.ok(collider.push(stand,.35,y+.5));
    assert.ok(Math.hypot(stand.x-sx,stand.z-sz)<.44);
    assert.ok(!collider.push(stand,.35,y+.5));
    assert.ok(Math.abs(candidate.yaw+t)<1e-10);
    assert.ok(Math.abs(candidate.d-.72)<1e-6);
    pos.y+=3;
    assert.equal(nearby(sx,sz).length,0);
  }
  assert.equal(meshes.size,2);
  const parts=new Set(),cost=[];
  for(const mesh of meshes){
    const geo=mesh.geometry,mat=mesh.material;
    parts.add(mesh);parts.add(geo);parts.add(mat);parts.add(mat.map);
    for(const a of [geo.index,...Object.values(geo.attributes),mesh.instanceMatrix,mesh.instanceColor]){
      assert.ok(a.array.every(Number.isFinite));
      bytes+=a.array.byteLength;
    }
    assert.ok(geo.index.array.every(i=>i<geo.attributes.position.count));
    const n=geo.attributes.normal;
    for(let i=0;i<n.count;i++)assert.ok(new T.Vector3().fromBufferAttribute(n,i).length()>.99);
    cost[Number(mesh.name.includes('baskets'))]=geo.index.count/3;
  }
  assert.equal(parts.size,6);
  const shadow=shadows.geometry;
  for(const p of [shadows,shadow,shadows.material])parts.add(p);
  assert.equal(parts.size,9);
  const alpha=shadow.attributes.color;
  assert.equal(alpha.itemSize,4);
  assert.ok(alpha.getW(0)>alpha.getW(1) && alpha.getW(1)>alpha.getW(2));
  assert.equal(alpha.getW(2),0);
  for(const a of [shadow.index,...Object.values(shadow.attributes),shadows.instanceMatrix]){
    assert.ok(a.array.every(Number.isFinite));
    bytes+=a.array.byteLength;
  }
  const shadeTris=shadow.index.count/3;
  bytes+=Math.ceil(256*256*4*4/3);
  // Every other visible object is within two display radii of any one of them.
  for(const [x,z] of rows){
    let sum=0;
    for(const [u,v,,,k] of rows)if(Math.hypot(x-u,z-v)<=44000)sum+=cost[k]+shadeTris*(k?1:3);
    peak=Math.max(peak,sum);
  }
  assert.ok(peak<20000 && bytes<2000000);
  let freed=0;
  for(const p of parts)p.addEventListener('dispose',()=>freed++);
  const [u,v,h]=rows.find(r=>!r[4]);
  pos.set(u/100,h/100,v/100);
  runtime.rebuild(0,0);
  assert.equal(collider.extra.length,0);
  assert.equal(scene.children.length,0);
  assert.equal(nearby(pos.x,pos.z).length,0);
  runtime.rebuild(pos.x,pos.z);
  assert.equal(nearby(pos.x,pos.z).length,1);
  runtime.dispose();
  runtime.dispose();
  assert.equal(freed,parts.size);
  assert.equal(nearby(pos.x,pos.z).length,0);
  // An open tab may still have a page without the two local slopes.
  const again=createScenery({T,scene,collider,rows:rows.map(r=>r.slice(0,5))});
  again.bind(interact);
  again.rebuild(pos.x,pos.z);
  const first=new T.Matrix4();
  scene.getObjectByName('KP park contact shadows').getMatrixAt(0,first);
  assert.equal(first.elements[1],0);
  assert.equal(first.elements[9],0);
  assert.equal(providers.length,1);
  assert.equal(nearby(pos.x,pos.z).length,1);
  again.dispose();
  assert.equal(collider.extra.length,0);
  assert.equal(scene.children.length,0);
  assert.equal(nearby(pos.x,pos.z).length,0);
}finally{
  if(savedDoc===undefined)delete globalThis.document;
  else globalThis.document=savedDoc;
  if(savedGame===undefined)delete globalThis.__game;
  else globalThis.__game=savedGame;
}
console.log('KP park fixtures',rows.length,'sites, up to',peak,'triangles,',bytes,'bytes');
