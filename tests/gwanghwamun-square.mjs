// The real landmark loader, its transformed mesh and the in-game heightfield.
// node tests/gwanghwamun-square.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Raycaster, Scene, Vector3, ClampToEdgeWrapping } from 'three';
import sharp from 'sharp';
import '../scripts/lib/world-static.mjs';
import { heightAt } from '../scripts/bake-props.mjs';
import { verifyGlbBuffer } from '../scripts/lib/glb-watermark.mjs';

const root = new URL('../public/', import.meta.url);
const id = 'gwanghwamun-square';
const catalog = JSON.parse(fs.readFileSync(new URL('data/landmarks-meta.json',root)));
catalog.meta = catalog.meta.filter(o=>o.id===id);
const bytes = fs.readFileSync(new URL(catalog.meta[0].glb,root));
const stats = verifyGlbBuffer(bytes);
assert.ok(stats.passed && stats.bytes<=256*1024 && stats.tris<=25000, 'square budget and signature');
const { Request, fetch } = globalThis;
globalThis.Request = class extends Request { constructor(u,o) { super(new URL(u,root),o); } };
globalThis.fetch = async request => {
  const u = typeof request==='string' ? request : request.url;
  if (u.endsWith('landmarks-meta.json')) return Response.json(catalog);
  if (u.startsWith('blob:')) return fetch(request);
  if (u.endsWith(id+'.glb')) return new Response(bytes);
  throw Error('unexpected request '+u);
};
globalThis.document = { baseURI: root.href, createElement:()=>({getContext:()=>({
  fillRect(){}, createLinearGradient:()=>({addColorStop(){}})
})}) };
globalThis.createImageBitmap = async blob => {
  const {width,height} = await sharp(Buffer.from(await blob.arrayBuffer())).metadata();
  assert.ok(width<=512 && height<=512);
  return {width,height,close(){}};
};
globalThis.ProgressEvent = class { constructor(t,d){Object.assign(this,d);} };
globalThis.self = globalThis;
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const lm = createLandmarkManager({scene:new Scene(),heightAt});
const h = lm.get(id);
await lm.ensureNear(h);
const group = h.nearGroup;
group.updateMatrixWorld(true);
assert.equal(group.children.length,5); // four parts and the moving jets
const find = name=>group.children.find(o=>o.material.name==='Square_'+name);
const pave = find('Pave'), water = find('Water'), glow = find('Glow_Emissive'), stone = find('Stone');
assert.ok(pave.receiveShadow && pave.castShadow && !glow.receiveShadow && !glow.castShadow);
const bounce = pave.material.emissiveMap;
const reflected=stone.material.emissiveMap;
assert.ok(stone.castShadow && stone.receiveShadow && reflected?.source===bounce.source);
assert.deepEqual(reflected.repeat.toArray(),[1,10/512]);
assert.deepEqual(reflected.offset.toArray(),[0,.5/512]);
assert.equal(reflected.channel,0);
assert.equal(bounce.channel,1);
assert.equal(bounce.wrapS,ClampToEdgeWrapping);
assert.equal(bounce.wrapT,ClampToEdgeWrapping);
assert.deepEqual([bounce.image.width,bounce.image.height],[64,512]);
for (const [id,value] of [['night',1.4],['sunset',.77],['noon',0]]) {
  lm.setTod({id});
  assert.ok(Math.abs(pave.material.emissiveIntensity-value)<.001);
  assert.ok(Math.abs(stone.material.emissiveIntensity-value)<.001);
}
assert.deepEqual(water.material.map.offset.toArray(),[0,0]);
assert.deepEqual(water.material.map.repeat.toArray(),[1,128]);
assert.equal(water.material.map.wrapS,ClampToEdgeWrapping);

// Vertex heights alone miss long triangle edges crossing changes in grade.
// Use the families from fit-square: deck, Haechi ramp, two fountain pads,
// timeline slabs and flush bands. The royal path has its own slope.
const families = new Map([[255,.127],[151,.127],[69,.161],[85,.161],[127,.164],[163,.146]]);
const areas = new Map();
for (const mesh of [pave,water]) {
  const { index, attributes: {position, color, uv1} } = mesh.geometry;
  const world = Array.from({length:position.count},(_,i)=>{
    const v = new Vector3().fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
    if (mesh===pave) {
      assert.ok(uv1.getY(i)*512>11.5,'shared light gutter reached the deck');
      // UV encoding plus the final signed mesh can shift a sample by two 9.4 mm steps.
      assert.ok(Math.abs(v.x-(uv1.getX(i)*80-148))<.021);
      assert.ok(Math.abs(v.z-(uv1.getY(i)*640-1064))<.025);
    }
    return v;
  });
  for (let i=0;i<index.count;i+=3) {
    const red = Math.round(color.getX(index.getX(i))*255);
    // The raised drinking table west of the channel uses this water too.
    const channel = red===72 && Math.abs(world[index.getX(i)].x+117.6)<.5;
    const d = mesh===pave ? families.get(red) : channel ? .161 : null;
    if (!d) continue;
    const [a,b,c] = [0,1,2].map(j=>world[index.getX(i+j)]);
    const area = ((b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z))/2;
    // Quantization leaves an occasional vertical edge on a grid cut.
    assert.ok(area>=0, 'upward walking surface');
    areas.set(red,(areas.get(red)||0)+area);
    for (const [u,v] of [[0,0],[1,0],[0,1],[.5,.5],[.5,0],[0,.5],[1/3,1/3]]) {
      const p = a.clone().multiplyScalar(1-u-v).addScaledVector(b,u).addScaledVector(c,v);
      const delta = p.y-heightAt(p.x,p.z);
      assert.ok(Math.abs(delta-d)<(d===.127 ? .023 : .012), red+' at '+p.x+','+p.z+' rises '+delta);
    }
  }
}
for (const [family,min] of [[255,23000],[151,1290],[69,220],[85,280],[127,200],[163,375],[72,280]]) {
  assert.ok(areas.get(family)>min, 'retained surface '+family);
}
function hit(mesh,x,z) {
  const [first] = new Raycaster(new Vector3(x,80,z),new Vector3(0,-1,0)).intersectObject(mesh);
  assert.ok(first,mesh.material.name+' gap at '+x+','+z);
  return first.point.y;
}
// Both separate statue plinths, the alley approach and the old floating channel.
for (const [x,z] of [[-96,-708],[-92.5,-493],[-93.09,-545.87]]) {
  assert.ok(Math.abs(hit(pave,x,z)-heightAt(x,z)-.13)<.023);
}
for (let z=-862;z<-520;z+=2) {
  const y = hit(water,-117.6,z);
  const gap = y-hit(pave,-117.6,z);
  assert.ok(gap>.012 && gap<.052,'waterway at '+z);
  // Compare at each lip, including where the underlying DEM slopes sideways.
  for (const sign of [-1,1]) {
    const lip = hit(stone,-117.6+sign*.445,z);
    const edge = hit(water,-117.6+sign*.39,z);
    assert.ok(lip>edge,'water escapes at '+z+' '+sign+' '+(lip-edge));
  }
}
for (const [x,z] of [[-123.876,-566.033],[-130.152,-568.271]]) {
  const expected = heightAt(x,z)+.478;
  assert.ok(Math.abs(hit(stone,x,z)-expected)<.012);
  assert.ok(Math.abs(lm.platformAt(x,z)-expected)<.001);
}
// The shallow insets follow the existing west-side trees on the sloping walk.
// Include corners on both sides of the underlying ten-metre heightfield grid.
{
  const wells=h.treePts.map(([x,z])=>[x+h.x,z+h.z]).filter(([x,z])=>x> -114&&x< -106&&z> -610&&z< -532);
  assert.equal(wells.length,8);
  for(const [cx,cz] of wells) for(const dx of [-.8,0,.8]) for(const dz of [-.8,0,.8]) {
    const x=cx+dx,z=cz+dz,y=hit(stone,x,z);
    const path=hit(pave,x,z);
    assert.ok(y>path && y-path<.049 && Math.abs(lm.platformAt(x,z)-y)<.024,
      'raised or sunken tree bed at '+x+','+z);
  }
}
// The screen used to block 3 m of empty alley at the north end while
// the southernmost metre of stone was passable. Check the rendered ends.
{
  const fp = h.footprints.find(o=>o.x0<-87.6 && o.x1>-87.6 && o.z0<-560 && o.z1>-560);
  assert.ok(fp && fp.x0< -87.84 && fp.z0> -603 && fp.z1> -534);
  for (const [z,sign] of [[fp.z0,1],[fp.z1,-1]]) {
    const ray = new Raycaster(new Vector3(-87.6,41,z),new Vector3(0,-1,0),0,3);
    ray.ray.origin.z = z+sign*.04;
    assert.ok(ray.intersectObject(stone).length);
    ray.ray.origin.z = z-sign*.04;
    assert.equal(ray.intersectObject(stone).length,0);
  }
  const x = -87.6, z = -570;
  const lip = hit(pave,x,z)+.015;
  const ray = new Raycaster(new Vector3(x-1,lip,z),new Vector3(1,0,0),0,1.5);
  assert.ok(ray.intersectObject(stone).length, 'no daylight under the media wall');
}
// Walk north and back, enforcing the player step limit from the previous
// foot height. A 2 m discrepancy at z=-1003 used to swallow the whole avatar.
// Sample all stair treads, not just the sloped deck or its stored vertices.
{
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,15);
  const down=(x,z)=>{
    ray.ray.origin.set(x,46,z);
    return ray.intersectObjects([pave,stone],false)[0]?.point.y;
  };
  let worst=0, step=0, count=0;
  for(const x of [-114.25,-106.8,-104.65,-102.9,-94.25]) {
    const route=[-989.36,-990.38,-991.24,-992.97,-994.44,-995.12,-995.76,
      -996.29,-997,-998,-1003.026667,-1010.21,-1020,-1032,-1037.29];
    for(const reverse of [false,true]) {
      let y;
      for(let i=0;i<=520;i++) {
        const z=reverse?-1040.7+i*.1:-988.7-i*.1;
        const next=Math.max(heightAt(x,z),lm.platformAt(x,z,y,1.2));
        if(y!=null) step=Math.max(step,Math.abs(next-y));
        y=next;
      }
    }
    for(const z of route) {
      const foot=Math.max(heightAt(x,z),lm.platformAt(x,z));
      const mesh=down(x,z), gap=Math.abs(mesh-foot);
      assert.ok(gap<.025,'Woldae tread at '+x+','+z+' ground '+foot+' stone '+mesh);
      worst=Math.max(worst,gap);
      count++;
    }
  }
  assert.ok(step<.26, 'Woldae edge drop '+step);
  // The small carved figures sit on the ends of the sleeves. Check both
  // sides of each plinth without using the roof of the carving as a step.
  for(const sign of [-1,1]) {
    const xy=(u,v)=>[-105.302+sign*u+.027*v,-994.667+sign*.0266*u-v];
    const [x,z]=xy(3.47,-3.79);
    const crown=down(x,z)-heightAt(x,z);
    assert.ok(crown>.60 && crown<.94,'seosu crest on the lower stair');
    for(const u of [2.70,4.26]) for(const v of [-4.16,-3.86,-3.65,-3.37,-3.04,-2.79]) {
      const [x,z]=xy(u,v);
      const foot=Math.max(heightAt(x,z),lm.platformAt(x,z));
      assert.ok(Math.abs(down(x,z)-foot)<.025,'seosu blocks approach at '+x+','+z);
    }
  }
  for(const x of [-117.9,-91.9]) {
    const fp=h.footprints.find(f=>f.x0<x&&x<f.x1&&f.z0< -988&&f.z1> -988);
    assert.ok(fp && fp.z1-fp.z0<2 && fp.x1-fp.x0>3,'inward-facing haechi base');
    const peak=down(x+(x< -105?.85:-.85),-987.89);
    assert.ok(Math.abs(peak-fp.top)<.13,'haechi collision height');
    assert.ok(down(x,-987.29)-heightAt(x,-987.29)>1.6,'haechi plinth');
  }
  console.log('Woldae',count,'samples, max stone gap',worst.toFixed(3),'m, max step',step.toFixed(3),'m');
}
// Across each triangle compare the texture and horizontal displacements.
// Both slopes have vertex tints. A different wrap origin at a shaded vertex
// used to compress eight repeats into a 40 cm strip along the rail.
{
  const {index,attributes:{position,color,uv}}=pave.geometry;
  const repeat=pave.material.map.repeat;
  const pts=Array.from({length:position.count},(_,i)=>{
    const {x,z}=new Vector3().fromBufferAttribute(position,i).applyMatrix4(pave.matrixWorld);
    const v=(-994.667+.0266*(x+105.302)-z)/1.0007182, u=x+105.302-.027*v;
    return {x,z,u,v,tx:uv.getX(i)*repeat.x,tz:uv.getY(i)*repeat.y,r:color.getX(i)};
  });
  let centre=0,wings=0,worst=0;
  for(let i=0;i<index.count;i+=3){
    const t=[0,1,2].map(j=>pts[index.getX(i+j)]);
    if(t.some(p=>p.v<2 || p.v>43.35 || p.u< -14.35 || p.u>14.95 || p.r===1))continue;
    const royal=Math.abs(t[0].u+t[1].u+t[2].u)<3*3.27, width=royal?3:3.6;
    for(const [j,a] of t.entries()){
      const b=t[(j+1)%3];
      const drift=Math.max(Math.abs(b.x-a.x-width*(b.tx-a.tx)),Math.abs(b.z-a.z-width*(b.tz-a.tz)));
      assert.ok(drift<.03,'Woldae UV drift '+drift+' at '+a.x+','+a.z);
      worst=Math.max(worst,drift);
      if(royal)centre++;else wings++;
    }
  }
  assert.ok(centre>=24 && wings>=230,'lost Woldae panels');
  const tread=(x,z)=>new Raycaster(new Vector3(x,40,z),new Vector3(0,-1,0),0,6).intersectObject(stone)[0].uv;
  const a=tread(-106.18,-990.94);
  assert.ok(Math.abs(a.x-tread(-104.6,-990.94).x)>.09 && Math.abs(a.y-tread(-106.18,-992.13).y)>.06,
    'first granite tread has no material detail');
  console.log('Woldae UV',centre+wings,'edges, max drift',worst.toFixed(3),'m');
}
// Test the signed asset. The deck's UV1 maps 1.25 metres per texel.
{
  const n=bytes.readUInt32LE(12), gltf=JSON.parse(bytes.subarray(20,20+n));
  const mat=gltf.materials.find(m=>m.name==='Square_Pave');
  const readImage=info=>{
    const image=gltf.images[gltf.textures[info.index].source];
    const view=gltf.bufferViews[image.bufferView], offset=n+28+(view.byteOffset||0);
    return bytes.subarray(offset,offset+view.byteLength);
  };
  const light=await sharp(readImage(mat.emissiveTexture)).greyscale().raw().toBuffer();
  const value=(x,z)=>light[64*Math.floor((z+1064)/1.25)+Math.floor((x+148)/1.25)];
  // Shared north margin. Preserve broad stair light, the narrow reflected
  // rail ramp and darkness over the unrelated planting and tree pit UVs.
  const margin=(x,y)=>light[y*64+x];
  assert.ok(margin(26,8)>margin(26,2)+100 && margin(26,2)>14,'rail light lost');
  for(const x of [49,55,61]) {
    assert.ok(margin(x,0)>margin(x,1)+55 && margin(x,9)>64,'flat stair light');
    for(const y of [2,5,8]) assert.ok(margin(x,y)<16,'glow in tree pit');
  }
  const middle=value(-104,-1015);
  for(const [x,z] of [[-119,-997],[-91,-996.4],[-116.85,-1037],[-100,-1037]]){
    const spill=value(x,z);
    assert.ok(spill>middle+75 && spill<246,'expected a local pool near '+x+','+z);
  }
  // The plinths and instruments belong to a separate model. Sampling the
  // paving *before* the elevation pass used to miss two of the three feet.
  const contact=pave.material.aoMap;
  assert.equal(contact.channel,1);
  assert.equal(contact.wrapS,ClampToEdgeWrapping);
  assert.equal(contact.wrapT,ClampToEdgeWrapping);
  assert.deepEqual([contact.image.width,contact.image.height],[128,512]);
  assert.equal(pave.material.aoMapIntensity,1);
  const ao=await sharp(readImage(mat.occlusionTexture)).greyscale().raw().toBuffer();
  const shade=(x,z)=>ao[128*Math.floor((z+1064)/1.25)+Math.floor((x+148)/.625)];
  for(const x of [-102.8,-99.1,-95.4]) {
    assert.ok(shade(x,-708)<140 && shade(x,-705)>226,'missing instrument contact at '+x);
  }
  assert.ok(shade(-105,-714)<210 && shade(-111,-714)>240,'Sejong plinth falloff');
  assert.ok(shade(-100.6,-493)<215 && shade(-106,-493)>240,'fountain falloff');

  // Different fixtures throw warm and cool light. Verify pixels beneath
  // the visible uplights and outside the raised edge of the stone basin.
  const rgb=await sharp(readImage(mat.emissiveTexture)).removeAlpha().raw().toBuffer();
  const color=(x,z)=>{
    const k=3*(64*Math.floor((z+1064)/1.25)+Math.floor((x+148)/1.25));
    return rgb.subarray(k,k+3);
  };
  const gold=color(-99,-710), basin=color(-101,-493);
  assert.ok(gold[0]>gold[1]+12 && gold[1]>gold[2]+28 && gold[0]>color(-101,-705)[0]+80);
  assert.ok(basin[2]>basin[0]+70 && basin[1]>basin[0]+45 && basin[2]>color(-106,-493)[2]+42);
}

// The stair flight belongs west of the open route and runs north to south.
// Check the signed meshes against the player and pedestrian height queries.
// Stick to the exterior surface, with no assumed underground passage.
{
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,5);
  let worst=0, rise=0, count=0;
  const top=(x,z)=>{
    ray.ray.origin.set(x,heightAt(x,z)+3.5,z);
    const first=ray.intersectObjects([pave,stone,glow],false)[0];
    assert.ok(first,'missing terrace at '+x+','+z);
    return first.point.y;
  };
  function check(x,z,d) {
    const expected=heightAt(x,z)+d;
    const foot=lm.platformAt(x,z), citizen=lm.platformAt(x,z,Infinity,1.2,true);
    const actual=top(x,z), gap=Math.abs(actual-foot);
    assert.ok(Math.abs(foot-expected)<.001 && Math.abs(citizen-foot)<.001,'different walk heights at '+x+','+z);
    assert.ok(gap<.024,'entrance surface at '+x+','+z+' differs by '+gap);
    count++;
    worst=Math.max(worst,gap);
  }
  // The old canopy and isolated vertical posts closed the north visually.
  for (const z of [-608.4,-606.5,-597,-570,-545.87,-538]) {
    for (const x of [-95.53,-93.09,-90.6]) check(x,z,.13);
  }
  // Seams used to round apart on the long outer edges of the rotated UVs.
  for (const [x,z] of [[-104.64,-541.285],[-104.87,-551.204],[-104.985,-556.654],
      [-88.379,-595.458],[-106.066,-605.05],[-105.698,-589.572]]) check(x,z,.13);
  for (const z of [-575,-558,-543]) {
    for(const [x,d] of [[-106,.13],[-104.94,.232],[-104.55,.334],[-104.13,.436],
      [-103,.538],[-101,.436],[-99.3,.334],[-98,.232],[-96,.13]]) check(x+(z+570)*1.7/75.96,z,d);
  }
  for (const z of [-537.3,-535.1,-533.24]) for (const x of [-99.25,-88.42]) check(x,z,.302);
  check(-94,-537.3,.302);
  // The independently instanced subway canopy occupied the old raised slab.
  // Check the mapped entrance, both sidewalls and the subway arrival point.
  const {origin}=JSON.parse(fs.readFileSync(new URL('chunks/manifest.json',root)));
  const {stations}=JSON.parse(fs.readFileSync(new URL('data/subway-stations.json',root)));
  const [lat,lon,deg]=stations.find(s=>s.id==='gwanghwamun').exits.find(e=>e[3]==='9');
  const x=(lon-origin.lon)*origin.kx, z=(origin.lat-lat)*origin.kz, yaw=deg*Math.PI/180;
  for (const along of [-3.2,-2.6,0,1,2,2.95]) for(const side of [-2,0,2]) {
    check(x+along*Math.sin(yaw)+side*Math.cos(yaw),z+along*Math.cos(yaw)-side*Math.sin(yaw),.13);
  }
  function route(points) {
    let y;
    for(const [x,z] of points) {
      const level=lm.platformAt(x,z,y,1.2);
      assert.ok(Number.isFinite(level),'lost the walking surface');
      if(y!=null)rise=Math.max(rise,Math.abs(y-level));
      y=level;
    }
  }
  for (const z of [-598,-583,-570,-550,-540]) route(Array.from({length:301},(_,i)=>[-107+i*.05,z]));
  for (const x of [-104,-102,-97,-93.09,-89]) route(Array.from({length:1641},(_,i)=>[x,-611+i*.05]));
  assert.ok(rise<.18,'large step on the square '+rise);
  console.log('Haechi Madang',count,'samples, max gap',worst.toFixed(3),'m, max step',rise.toFixed(3),'m');
}
// Walkable steps use AO vertex colors. Their texture origin must depend on
// the material family rather than the tint at a particular corner.
{
  const {index,attributes:{position,color,uv}}=pave.geometry;
  const repeat=pave.material.map.repeat, phases=new Set();
  let edges=0,worst=0;
  const pts=Array.from({length:position.count},(_,i)=>new Vector3().fromBufferAttribute(position,i).applyMatrix4(pave.matrixWorld));
  for(let i=0;i<index.count;i+=3) {
    const ids=[index.getX(i),index.getX(i+1),index.getX(i+2)];
    const a=pts[ids[0]], turned=Math.round(color.getX(ids[0])*255)===151;
    if(!turned && !(a.x> -106.25&&a.x< -86.9&&a.z> -609.1&&a.z< -532.5&&a.y-heightAt(a.x,a.z)>.21))continue;
    for(const j of ids.slice(1)){
      const b=pts[j], x=b.x-a.x, z=b.z-a.z;
      const du=(uv.getX(j)-uv.getX(ids[0]))*repeat.x*4.8;
      const dv=(uv.getY(j)-uv.getY(ids[0]))*repeat.y*4.8;
      const error=Math.max(Math.abs(du-(turned?z:x)),Math.abs(dv-(turned?x-1.7/75.96*z:z)));
      assert.ok(error<.04,'distorted stone at '+a.x+', '+a.z+' by '+error);
      worst=Math.max(worst,error);
      edges++;
    }
    if(turned) {
      const shift=(uv.getY(ids[0])*repeat.y*4.8-a.x+1.7/75.96*(a.z+570)-107)/1.2;
      phases.add((Math.round(shift)%4+4)%4);
    }
  }
  assert.ok(edges>800 && phases.size===4,'missing stone courses');
  console.log('Madang UV',edges,'edges, max drift',worst.toFixed(3),'m');
}
{
  const map=glow.material.emissiveMap;
  assert.ok(map && map.channel===0 && map.wrapS===ClampToEdgeWrapping);
  const {position,uv}=glow.geometry.attributes;
  let glass=0;
  for(let i=0;i<uv.count;i++) {
    const v=new Vector3().fromBufferAttribute(position,i).applyMatrix4(glow.matrixWorld);
    const face=v.x> -87.84 && v.x< -87.81 && v.z> -602 && v.z< -533 && v.y-heightAt(v.x,v.z)<1;
    if(face) {
      assert.ok(uv.getX(i)>.08,'glass samples lamp');
      glass++;
    }else assert.ok(uv.getX(i)===0&&uv.getY(i)===0,'tinted an unrelated lamp');
  }
  assert.ok(glass>=100,'missing display panes');
}

lm.dispose();
console.log('Gwanghwamun walking surface, channel and light pass',stats.bytes,'bytes',stats.tris,'triangles');
