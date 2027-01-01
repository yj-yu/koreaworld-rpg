// Offline fit of the gltfpack export to the game's 10 m terrain triangles.
// Keep horizontal footprints and road data. Align the walks, planter seats
// and 343 m history channel with their in-game height queries. The source
// layout and DEM are a model of the square, not survey-grade elevations.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ShapeUtils, Vector2 } from 'three';
import { pavingShade } from './paving-shade.mjs';
import { fixturePools, squareLight, waterTexture } from './square-light.mjs';
import { madang, splitRamp, alignRim, rampUV, panelLight } from './haechi-madang.mjs';
import { woldae, approach, stoneRelief, woldaeLights } from './woldae.mjs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { heightAt } from '../bake-props.mjs';
import { watermarkGlbBuffer } from '../lib/glb-watermark.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const read = f => JSON.parse(fs.readFileSync(path.join(root, f)));
const { origin } = read('public/chunks/manifest.json');
const id = 'gwanghwamun-square', rel = 'models/heroes/' + id + '.glb', file = path.join(root, 'public', rel);
const heroes = read('public/data/world-static.json').heroLandmarks;
const { lat, lon } = heroes.find(h => h.id === id);
const gate = heroes.find(h => h.id === 'gwanghwamun');
const X = (lon - origin.lon) * origin.kx, Z = (origin.lat - lat) * origin.kz, Y = heightAt(X, Z);
const { beds: species, holes, benches, water_tables, waterway: { x: cx, z: [z0,z1] } } = read('data/gwanghwamun/layout.json');
// Continuous curb and flush soil. Use the published planter loops, in the
// same order as gen_square.py. The seat boards sit 4 cm above this surface.
const planterHeight=.478;
const metaFile = path.join(root,'public/data/landmarks-meta.json');
const text = fs.readFileSync(metaFile,'utf8');
const square = JSON.parse(text).meta.find(h=>h.id===id);
// apply_square_meta.py can emit e.g. 1.0 instead of 1. Avoid reserializing
// metadata for unrelated locations. Check the whole selected object first.
const start = text.indexOf('{"id":"' + id + '"');
assert(start >= 0, 'missing square metadata');
let depth = 1, end = start+1;
while (depth && end < text.length) {
  const c = text[end++];
  if (c === '{') depth++;
  if (c === '}') depth--;
}
const before = text.slice(start, end);
assert.deepEqual(JSON.parse(before), square);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder
});
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const doc = await io.read(file);
const paving = doc.getRoot().listMaterials().find(m=>m.getName()==='Square_Pave');
if (paving?.getExtras().receiveShadow && paving.getEmissiveTextureInfo()?.getTexCoord()===1) {
  assert(square.plat[0].d===planterHeight, 'rebake the model and its metadata together');
  assert(square.plat.length===36 && doc.getRoot().listMaterials().find(m=>m.getName()==='Square_Glow_Emissive')?.getEmissiveTexture(),
    'regenerate the entrance and walk metadata from the gltfpack input');
  const stone=doc.getRoot().listMaterials().find(m=>m.getName()==='Square_Stone');
  assert(square.plat.at(-1).pts.length===8 && stone?.getBaseColorTexture()?.getSize()?.[0]===352,
    'regenerate from gltfpack to include exit 9 and the west planting pits');
  console.log('Square already fitted. Regenerate the gltfpack input to rebake.');
  process.exit(0);
}
assert(square.plat.length === 14 && square.plat[0].h != null, 'review changed square metadata');
const supports = [...benches,...water_tables].map(([x,z])=>({x,z,y:heightAt(x,z)}));
const beds=Object.keys(species).map((name,i)=>{
  const p=square.plat[i], xs=p.pts.map(([u])=>X+u), zs=p.pts.map(([,v])=>Z+v);
  const lo=Math.min(...xs)-.04, hi=Math.max(...xs)+.04, from=Math.min(...zs)-.04, to=Math.max(...zs)+.04;
  const inside=([x,,z])=>x>=lo && x<=hi && z>=from && z<=to;
  const [x,z]=holes[name];
  assert(inside([x,0,z]), 'review changed planter order');
  square.plat[i]={pts:p.pts,d:planterHeight};
  return inside;
});
const up = [0,1,0];
const quant = (v, step) => Math.round(v / step);
const elevation = (x,z,d) => [x, heightAt(x,z) + d, z];
const slope = (x,z) => {
  const a = heightAt(x-.25,z) - heightAt(x+.25,z), b = heightAt(x,z-.25) - heightAt(x,z+.25);
  return [a,.5,b].map(c => c / Math.hypot(a,.5,b));
};

// Clip to the triangular 10 m terrain grid. The same edge is evaluated
// from either side. Only collapse vertices inside a surface, never on cuts.
function fit(tiles, d, emit) {
  const vertices = [], map = new Map(), faces = [];
  function vertex([x,z]) {
    const key = Math.round(x * 1e5) + ',' + Math.round(z * 1e5);
    if (!map.has(key)) map.set(key, vertices.push(elevation(x,z,d))-1);
    return map.get(key);
  }
  function slice(ring, axis) {
    if (ring.length < 3) return;
    if (axis === 3) {
      const a = vertex(ring[0]);
      for (let i = 2; i < ring.length; i++) {
        const b = vertex(ring[i-1]), c = vertex(ring[i]);
        if (a !== b && b !== c && c !== a) faces.push(a,b,c);
      }
      return;
    }
    const coord = p => axis === 2 ? p[0]+p[1] : p[axis];
    const values = ring.map(coord);
    const k = 10 * Math.ceil((Math.min(...values)+1e-6)/10);
    if (k > Math.max(...values)-1e-6) return slice(ring,axis+1);
    const a = [], b = [];
    for (let i = 0; i < ring.length; i++) {
      const j = (i+1)%ring.length, u = values[i]-k, v = values[j]-k, p = ring[i];
      if (u <= 0) a.push(p);
      if (u >= 0) b.push(p);
      if (u*v < 0) {
        const cut = p.map((s,n) => s + (ring[j][n]-s)*u/(u-v));
        a.push(cut); b.push(cut);
      }
    }
    slice(a,axis+1); slice(b,axis);
  }
  for (const tri of tiles) slice(tri,0);
  const [idx] = MeshoptSimplifier.simplify(new Uint32Array(faces), new Float32Array(vertices.flat()), 3,
    0, .0055, ['LockBorder', 'ErrorAbsolute']);
  for (let i = 0; i < idx.length; i+=3) emit(vertices[idx[i]],vertices[idx[i+1]],vertices[idx[i+2]]);
}

// The two pedestals are separate assets, slightly offset from their cutouts.
// Seal only their own loops, reusing the quantized outline on every seam.
function pedestal(tiles, [x,z], area) {
  const edge = new Map();
  for (const tri of tiles) {
    for (let i=0; i<3; i++) {
      const a=tri[i], b=tri[(i+1)%3];
      if (a.key===b.key || [a,b].some(v=>Math.abs(v.xyz[0]-x)>8 || Math.abs(v.xyz[2]-z)>8)) continue;
      const k = Math.min(a.key,b.key) + ',' + Math.max(a.key,b.key);
      if (!edge.delete(k)) edge.set(k,[a,b]);
    }
  }
  const next = new Map([...edge.values()].map(([a,b])=>[a.key,b]));
  assert.equal(edge.size,next.size);
  const ring = [];
  let v=next.values().next().value;
  while (v && next.has(v.key)) {
    ring.push(v);
    const k=v.key;
    v=next.get(k);
    next.delete(k);
  }
  assert(!next.size && v?.key===ring[0]?.key,'review new pedestal boundary');
  const outline=ring.map(({xyz:[u,,w]})=>new Vector2(u,w));
  assert(Math.abs(Math.abs(ShapeUtils.area(outline))-area)<2,'review new pedestal size');
  for (const face of ShapeUtils.triangulateShape(outline,[])) tiles.push(face.map(k=>ring[k]));
}

// Preserve the existing 1.1 m channel and 14 cm coping. Both banks and
// water get a shared station at every change in the DEM grade.
function channel(stone, add) {
  const xs = [cx-.55,cx-.41,cx+.41,cx+.55];
  const ends = [z0+.14,z1-.14];
  const cuts = new Set(ends);
  for (const x of [0,...xs]) {
    for (let z = 10*Math.ceil((ends[0]+x)/10)-x; z < ends[1]; z+=10) cuts.add(z);
  }
  const zs = [...cuts].sort((a,b) => a-b);
  // A change smaller than the vertical quantization step needs no extra ring.
  for (let i = 1; i < zs.length-1; i++) {
    const a = zs[i-1], b = zs[i], c = zs[i+1], t = (b-a)/(c-a);
    if (xs.every(x => Math.abs((1-t)*heightAt(x,a)+t*heightAt(x,c)-heightAt(x,b)) < .007)) zs.splice(i--,1);
  }
  const cap = [175,166,149], core = [69,65,57], water = [28,70,97];
  function quad(a,b,c,d,n,col) {
    const [p,q,r,s] = [a,b,c,d].map(pt => add(pt,n,col));
    add.face(p,q,r); add.face(p,r,s);
  }
  function top(x,w,a,b,h,col) {
    quad(elevation(x,a,h),elevation(x,b,h),elevation(w,b,h),elevation(w,a,h),up,col);
  }
  if (!stone) {
    const faces=[], x=xs[1]-.012, w=xs[2]+.012;
    for (let a=ends[0]; a<ends[1]; a+=20) {
      const b=Math.min(a+20,ends[1]);
      faces.push([[x,a],[x,b],[w,b]],[[x,a],[w,b],[w,a]]);
    }
    fit(faces,.161,(a,b,c)=>add.face(...[a,b,c].map(pt=>add(pt,
      [.033*Math.cos(pt[2]*.77),1,.025*Math.sin(pt[2]*1.77)],water))));
    return;
  }
  for (let i=1; i<zs.length; i++) {
    const a=zs[i-1], b=zs[i];
    for (const j of [0,2]) top(xs[j],xs[j+1],a,b,.185,cap);
    for (const j of [0,1,2,3]) {
      const x=xs[j], sign=(j%2)*2-1;
      const [u,v]=sign===1?[b,a]:[a,b];
      quad(elevation(x,u,.116),elevation(x,v,.116),elevation(x,v,.185),elevation(x,u,.185),[sign,0,0],core);
    }
  }
  top(xs[0],xs[3],z0,ends[0],.185,cap);
  top(xs[0],xs[3],ends[1],z1,.185,cap);
}

// The original media wall used different end stations for the mesh and
// collider. Include the screen face and clear the route at the north end.
function mediaWall(vertices) {
  const [lo,hi,a,b] = square.coll[0];
  const wall = vertices.filter(({xyz:[x,,z],col})=>
    x-X>lo-.12 && x-X<hi+.12 && z-Z>a-1 && z-Z<b+2 &&
    (col.join()==='149,141,125' || col.join()==='3,5,9'));
  const axis = j=>wall.map(t=>t.xyz[j]);
  const xs=axis(0), zs=axis(2);
  const width=Math.max(...xs)-Math.min(...xs), length=Math.max(...zs)-Math.min(...zs);
  assert(width>.45 && width<.6 && length>67 && length<69,'review the media wall outline');
  const round = n=>+n.toFixed(3);
  square.coll[0]=[Math.min(...xs)-X, Math.max(...xs)-X, Math.min(...zs)-Z,
    Math.max(...zs)-Z, Math.max(...axis(1))-Y].map(round);
}

// Use the same granite and the same lighting as the deck for flush inlays.
// Retain the marker stones without making up inscriptions.
const inlays = new Map();
async function bake(node) {
  const [p] = node.getMesh().listPrimitives(), mat = p.getMaterial(), name = mat.getName();
  const pave = name === 'Square_Pave', stone = name === 'Square_Stone';
  const water = name === 'Square_Water';
  if (!pave && !stone && !water && name !== 'Square_Glow_Emissive') return;
  const m = node.getWorldMatrix(), base = [X+m[12],Y+m[13],Z+m[14]];
  assert(m[0] === m[5] && m[5] === m[10] && m[0] > .02 && m[0] < .04, 'Expected original 14-bit square');
  const step = m[0]/4;
  const pos = p.getAttribute('POSITION'), color = p.getAttribute('COLOR_0'), normal = p.getAttribute('NORMAL');
  const original = [], highest = new Map();
  assert(pos.getArray() instanceof Uint16Array && !pos.getNormalized());
  const index = p.getIndices(), list = index.getArray();
  for (let i=0; i<pos.getCount(); i++) {
    const q=pos.getElement(i,[]), xyz=q.map((s,j)=>base[j]+m[0]*s), key=q[0]*65536+q[2];
    const col=color.getElement(i,[]).slice(0,3).map(v=>Math.round(v*255));
    highest.set(key,Math.max(highest.get(key)??-Infinity,xyz[1]));
    original.push({ xyz, col, key, n:normal.getElement(i,[]) });
  }
  if (stone) mediaWall(original);
  const verts=[], ids=new Map(), faces=[];
  function add(xyz,n,col,scale=0,family=col[0]) {
    const q=xyz.map((v,j)=>quant(v-base[j],step));
    assert(q.every(u=>u>=0&&u<=65535),'vertex out of range');
    const ns=n.map(v=>Math.round(v*127)), key=[...q,...ns,...col,scale,family].join();
    if (!ids.has(key)) ids.set(key,verts.push({q,n:ns,col,scale,family})-1);
    return ids.get(key);
  }
  add.face = (a,b,c) => { if (a!==b && b!==c && c!==a) faces.push(a,b,c); };
  const stoneUv=new Map();
  const sample=(i,u,v)=>stoneUv.set(verts[i],[u,v]);
  const skip=woldae({pave,stone,name,base,original,list,step,add,X,Y,Z,square,sample});
  madang({pave,stone,name,original,list,add,skip,X,Y,Z,square,fit,slope,
    well:(i,u,v)=>sample(i,304+43*u,72+43*v)});
  const blocks=new Map(), walls=new Set();
  function planterSide(tri,n,col) {
    const [p,q]=[...new Map(tri.map(t=>[t.key,t])).values()];
    if (!q) return;
    const key = Math.min(p.key,q.key) + ',' + Math.max(p.key,q.key);
    if (walls.has(key)) return;
    walls.add(key);
    const [x,,z]=p.xyz, dx=q.xyz[0]-x, dz=q.xyz[2]-z;
    const cuts=[0,1];
    for (const [a,b] of [[x,dx],[z,dz],[x+z,dx+dz]]) {
      const hi=Math.max(a,a+b);
      for (let t=Math.floor(Math.min(a,a+b)/10)*10+10;t<hi;t+=10) cuts.push((t-a)/b);
    }
    cuts.sort((a,b)=>a-b);
    if (dz*n[0]-dx*n[2]<0) cuts.reverse();
    let left;
    for (const t of cuts) {
      const pair=[.092,planterHeight].map(d=>add(elevation(x+dx*t,z+dz*t,d),n,col));
      if (left) {
        add.face(left[0],left[1],pair[1]);
        add.face(left[0],pair[1],pair[0]);
      }
      left=pair;
    }
  }
  let culvert=0;
  if (pave) {
    assert.equal(inlays.size,2,'check stone families');
    for (const [k,g] of inlays) blocks.set(k,g);
  }
  for (let i=0;i<list.length;i+=3) {
    if (skip.has(i)) continue;
    const tri=[original[list[i]],original[list[i+1]],original[list[i+2]]];
    const {col,n}=tri[0], rgb=col.join();
    if (stone && ['149,141,125','175,166,149','100,93,82','82,45,20','28,52,12','29,37,12'].includes(rgb) &&
        beds.some(inBed=>tri.every(t=>inBed(t.xyz)))) {
      if (rgb==='149,141,125') { planterSide(tri,n,col); continue; }
      if (rgb==='100,93,82' && n[1]<.5) continue; // No inner vertical wall above the turf.
      if (rgb==='82,45,20') {
        add.face(...tri.map(({xyz:[x,y,z],key,n})=>add(elevation(x,z,planterHeight+(highest.get(key)===y ? .04 : 0)),n,col)));
        continue;
      }
      if (col[0]!==100) {
        if (!blocks.has(rgb)) blocks.set(rgb,{col,tiles:[],planter:true});
        blocks.get(rgb).tiles.push(tri);
        continue;
      }
    }
    if (stone && rgb==='86,79,67' && n[1]<.5) continue;
    if (pave || (stone && (rgb==='100,93,82' || rgb==='86,79,67') && n[1]>.5)) {
      const out=pave ? blocks : inlays;
      if (!out.has(rgb)) out.set(rgb,{col,tiles:[]});
      out.get(rgb).tiles.push(tri);
      continue;
    }
    if ((stone ? (rgb==='69,65,57'||rgb==='175,166,149') : water && rgb==='28,70,97') &&
        tri.every(({xyz:[x,,z]})=>Math.abs(x-cx)<.62&&z>=z0-.05&&z<=z1+.05)) { culvert++; continue; }
    // Keep level seat and table tops. Extend the lower plinth into
    // the paving on its downhill side, preserving the horizontal footprint.
    const plinth=stone && rgb==='149,141,125' && supports.find(o=>tri.every(
      ({xyz:[x,,z]})=>Math.abs(x-o.x)<1 && Math.abs(z-o.z)<2.15));
    const indices=tri.map(({xyz,key,n,col})=>{
      const [x,y,z]=xyz;
      if (plinth && y<plinth.y+.25) xyz=[x,Math.min(y,heightAt(x,z)+.04),z];
      if (stone && rgb==='133,125,111') xyz=elevation(x,z,y===highest.get(key) ? .179 : .118);
      if (!stone && rgb==='159,202,220' && y-heightAt(x,z)<.21) xyz=elevation(x,z,.175);
      return add(xyz,n,col);
    });
    add.face(...indices);
  }
  if(stone || water){
    assert.equal(culvert,stone?16:2,'review new waterway geometry');
    channel(stone,add);
  }
  for (const {col,tiles,planter} of blocks.values()) {
    const scale=pave ? ({100:4.8,86:4.8,255:4.8,122:3,177:3.6,198:3,69:2.4,85:2.4})[col[0]] : 0;
    if (pave) assert(scale,'unknown paving family');
    if (col[0]===177 || col[0]===198) {
      // The woldae and royal path have their own physical slope.
      for(const tri of tiles) add.face(...tri.map(({xyz,n})=>add(xyz,n,col,scale)));
      continue;
    }
    if (pave && col[0]===255) {
      pedestal(tiles,holes.sejong,120);
      pedestal(tiles,holes.yi,89);
    }
    const d = planter ? planterHeight : col[0]===86 ? .164 : col[0]===100 ? .146 : scale===2.4 ? .161 : .127;
    function surface(points,k){
      const idx=points.map(pt=>add(pt,slope(pt[0],pt[2]),col,k));
      const [u,v,w]=idx.map(i=>verts[i].q);
      const area=(v[2]-u[2])*(w[0]-u[0])-(v[0]-u[0])*(w[2]-u[2]);
      if(area) add.face(idx[0],idx[area>0?1:2],idx[area>0?2:1]);
    }
    fit(tiles.map(tri=>tri.map(({xyz:[x,,z]})=>[x,z])),d,(a,b,c)=>{
      if(pave && col[0]===122) splitRamp([a,b,c],surface);
      else if (pave && col[0]===255) alignRim([a,b,c],scale,surface);
      else surface([a,b,c],scale);
    });
  }
  const idx=new Uint32Array(faces), [remap,n]=MeshoptEncoder.reorderMesh(idx,true,true);
  const pts=Array.from({length:n});
  verts.forEach((v,i)=>{ if(remap[i]<n) pts[remap[i]]=v; });
  assert(n<65536 && pts.every(Boolean));
  console.log(name,pos.getCount(),'->',n,'vertices;',list.length/3,'->',idx.length/3,'tris');
  node.setScale(node.getScale().map(s=>s/4));
  index.setArray(new Uint16Array(idx));
  pos.setArray(new Uint16Array(pts.flatMap(v=>v.q)));
  normal.setArray(new Int8Array(pts.flatMap(v=>v.n)));
  function finish({q,col,family}) {
    const [r,g,b]=col, x=base[0]+step*q[0], z=base[2]+step*q[2];
    if (pave && family===255 && z< -980) return approach(x,z,col);
    if (pave && family===100) return [163,158,146];
    if (pave && family===86) return [127,124,113];
    if (pave && family===122) {
      const light=Math.round(4*Math.sin(z*.36+x*.24)+4*Math.cos(z*.18-x*.59));
      return [151,152+light,150+light];
    }
    if (water && r===28 && g===70) return [72,97,78];
    if (stone && ((r===28&&g===52)||(r===29&&g===37)) && b===12) {
      const k=Math.sin(z*.31+x*.47)+.6*Math.sin(z*.14-x*.73)+.55*Math.cos(z*.63-x*.11);
      return [r+1+4*k,g+1+7*k,b+4+2*k].map(c=>Math.round(c*1.36));
    }
    return col;
  }
  color.setArray(new Uint8Array(pts.flatMap(v=>[...finish(v),255])));
  if (name==='Square_Glow_Emissive') await panelLight(doc,p,pts,base,step,square.coll[0],Z);
  if (stone) await stoneRelief(doc,p,pts,base,step,stoneUv);
  if(water) {
    const uv=pts.flatMap(({q,col})=>{
      const [x,,z]=q.map((v,i)=>base[i]+step*v);
      if(col[0]!==28 || Math.abs(x-cx)>.5) return [32768,2];
      return [Math.round(((x-cx)/.85+.5)*65535),Math.round((z-z0)*65535/512)];
    });
    assert(uv.every(n=>n>=0&&n<=65535));
    p.setAttribute('TEXCOORD_0',doc.createAccessor().setBuffer(pos.getBuffer()).setType('VEC2')
      .setArray(new Uint16Array(uv)).setNormalized(true));
    mat.setBaseColorTexture(await waterTexture(doc)).setMetallicFactor(.12).setRoughnessFactor(.16);
    mat.getBaseColorTextureInfo().setWrapS(33071).setExtension('KHR_texture_transform',
      doc.getRoot().listMaterials().find(m=>m.getName()==='Square_Pave').getBaseColorTextureInfo()
        .getExtension('KHR_texture_transform').clone().setOffset([0,0]).setScale([1,128]));
  }
  if(pave) {
    const uv1=pts.flatMap(({q})=>[
      Math.round((base[0]+step*q[0]+148)*65535/80),
      Math.round((base[2]+step*q[2]+1064)*65535/640),
    ]);
    assert(uv1.every(v=>v>=0&&v<=65535));
    p.setAttribute('TEXCOORD_1',doc.createAccessor().setBuffer(pos.getBuffer()).setType('VEC2')
      .setArray(new Uint16Array(uv1)).setNormalized(true));
    // Preserve each slab size and the world phase. Start each family on an
    // integer wrap to avoid the original 12-bit UV drift over 600 metres.
    const extent=[18,130], offsets=new Map();
    const uv=pts.map(({q,scale,family})=>{
      const t=family===122 ? rampUV(base[0]+step*q[0],base[2]+step*q[2],scale)
        : [0,2].map(i=>(base[i]+step*q[i])/scale);
      if (family===86) {
        const x=base[0]+step*q[0], z=base[2]+step*q[2], j=Math.round((z-z0-1)/2.4);
        t[0]=((j%8)+.5+(x-cx-1.1)*.97)/8;
        t[1]=((j%4)+.5-(j%2)*.5+(z-z0-1-j*2.4)*.69)/4;
      }
      const a=offsets.get(family)||[Infinity,Infinity];
      offsets.set(family,a.map((v,i)=>Math.min(v,Math.floor(t[i]))));
      return t;
    });
    const tex=uv.flatMap((p,i)=>p.map((c,k)=>Math.round((c-offsets.get(pts[i].family)[k])*65535/extent[k])));
    assert(tex.every(v=>v>=0&&v<=65535));
    p.getAttribute('TEXCOORD_0').setArray(new Uint16Array(tex));
    mat.getBaseColorTextureInfo().getExtension('KHR_texture_transform').setOffset([0,0]).setScale(extent);
  }
}

// Keep the individual lamp quads before remeshing the stone and the ramp.
const lamps=fixturePools(doc,[X,Y,Z]);
const nodes=doc.getRoot().listNodes().filter(n=>n.getMesh());
assert(nodes.length===4 && nodes.every(n=>n.getMesh().listPrimitives().length===1), 'review draw count');
// The glass reads the measured stone wall. The paving reuses the inlays.
const order=['Square_Stone','Square_Water','Square_Glow_Emissive','Square_Pave'];
const rank=n=>order.indexOf(n.getMesh().listPrimitives()[0].getMaterial().getName());
for (const node of nodes.sort((a,b)=>rank(a)-rank(b))) await bake(node);

// Project only after the granite, the walk and both plinths are on the DEM.
const plinth = JSON.parse(text).meta.find(h=>h.id==='gwanghwamun-statues');
const marker = heroes.find(h=>h.id===plinth.id);
const sx = (marker.lon-origin.lon)*origin.kx, sz = (origin.lat-marker.lat)*origin.kz;
const statues = await io.read(path.join(root,'public',plinth.glb));
const reflections = await pavingShade(doc,[X,Y,Z],square,statues,[sx,heightAt(sx,sz),sz],plinth.ry);
await squareLight(doc,lamps,reflections,woldaeLights((gate.lon-origin.lon)*origin.kx,(origin.lat-gate.lat)*origin.kz));
doc.createExtension(EXTMeshoptCompression).setRequired(true);
const marked=watermarkGlbBuffer(Buffer.from(await io.writeBinary(doc)),rel);
console.log(marked.bytes,marked.tris,marked.zScore);
assert(marked.bytes<=256*1024 && marked.tris<=25000, 'square exceeds the shared asset budget');
if (process.argv.includes('--write')) {
  fs.writeFileSync(file,marked.buffer);
  fs.writeFileSync(metaFile,text.slice(0,start)+JSON.stringify(square)+text.slice(end));
}
