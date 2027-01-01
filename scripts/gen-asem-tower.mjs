// node scripts/gen-asem-tower.mjs
// ASEM Tower, Bongeunsa Station. Exterior only. Keep the existing worker
// footprint, ground-level spaces and roof. Sources in the asset manifest.
import { readFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { Color } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';

const { buildings } = decodeChunk(readFileSync('public/chunks/c_14_11.bin'));
const tower = buildings.filter(b => b.h === 171.3 && b.pts.length === 92);
if (tower.length !== 1) throw Error('ASEM footprint changed');
const { pts, h } = tower[0];
const points = Array.from({ length: pts.length / 2 }, (_, i) => [pts[2*i], pts[2*i+1]]);
const centroid = axis => points.reduce((s, p) => s + p[axis] / points.length, 0);
const x0 = centroid(0), z0 = centroid(1);

// Keep both curved ends and merge almost collinear facets. Bridge the
// sub-metre jag in the south-west curtain wall so the mitres cannot fold.
// The original 46 points are still used to place the facade and test fit.
const perimeter = points.map(([x,z], i) => ({ x: x-x0, z: z-z0, i }))
  .filter(p => ![8,11,15,16,17,18,25,28,31,32,33,37].includes(p.i));
const count = perimeter.length;
for (let i = 0; i < count; i++) {
  const p = perimeter[i], q = perimeter[(i+1)%count];
  const w = Math.hypot(q.x-p.x,q.z-p.z);
  Object.assign(p,{w, nx:(q.z-p.z)/w, nz:(p.x-q.x)/w});
}
for (let i = 0; i < count; i++) {
  const p = perimeter[i], q = perimeter[(i+count-1)%count];
  const d = 1 + p.nx*q.nx + p.nz*q.nz;
  // Pull the cladding in over the short southwest recess so even the
  // outermost trim passes within 0.7 m of the existing wall.
  const depth = p.i === 30 || p.i === 34 ? .62 : 1;
  p.mx = depth*(p.nx+q.nx)/d;
  p.mz = depth*(p.nz+q.nz)/d;
}

const batches = [0,1].map(() => ({positions:[],normals:[],colors:[],indices:[]}));
const color = c => new Color(c);
const roof = h - .14, base = 4.88, start = 8.7, pitch = (roof-4.5-start)/38;
let seed = 9709;
const random = () => (seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296;
// Standardised blind drops and lamp widths let adjacent workspaces
// read as part of one building and keep the compressed mesh compact.
const step = n => Math.floor(n*random());
for (let e = 0; e < count; e++) {
  const p = perimeter[e], q = perimeter[(e+1)%count];
  const {i,w,nx,nz} = p;
  // Every row uses the intersection between the offset walls. Interpolate
  // across that same row so that even the last vertical join follows the bend.
  const at = (s,y,d) => {
    const t = s/w;
    return [
      (1-t)*(p.x+d*p.mx) + t*(q.x+d*q.mx), y,
      (1-t)*(p.z+d*p.mz) + t*(q.z+d*q.mz)
    ];
  };
  function rect(a,b,l,r,d,bottom,top=bottom,lit=false,right=bottom,edge=top) {
    const g = batches[+lit], k = g.positions.length/3;
    for (const [s,y,c] of [[l,a,bottom],[l,b,top],[r,b,edge],[r,a,right]]) {
      g.positions.push(...at(s,y,d));
      g.normals.push(nx,0,nz);
      g.colors.push(...c.toArray());
    }
    g.indices.push(k,k+1,k+2,k,k+2,k+3);
  }
  const band = (a,b,d,lo,hi) => rect(a,b,0,w,d,color(lo),color(hi || lo));
  const west = i===0 || i>=40;
  const north = i>=1 && i<13;
  const side = i===1 || i===12;

  // Looking south from Bongeunsa-ro, a darker blade of glazing folds
  // around the curved end. From the temple the return is pale stone.
  const blade = (i>=2 && i<=4) || i===20 || i===22 || i===45;
  const silver = !blade && (west || i===13);
  const lip = w>=9 || i===3 || i===5;
  const bays = Math.max(1,Math.round(w/1.64));
  const floors = north ? 36 : 38, crown = start+floors*pitch;
  const topTrim = silver ? '#fffcf3' : blade ? '#82b7ec' : '#c4cfda';
  const lowerTrim = silver ? '#b3b6b8' : blade ? '#204c7d' : '#6c8399';
  const trim = blade ? 1 : silver ? 1.39 : side ? 1.06 : 1.32;

  // Preserve street shops. A shadow across the back of the two-storey
  // lobby meets the silver sill at the base of the office block.
  band(base,start,.15,'#263843','#527585');
  band(start-.55,start-.11,.30,lowerTrim,topTrim);
  band(start-.11,start,.26,'#1d344b');

  // Cast an irregular skyline between two runs of coloured glass. Rows meet
  // on the same 46-point outline, even across the recessed corners.
  const reflected = Math.max(1,Math.round(w/5.8));
  const fade = (.5+.5*Math.sin(i*1.24))*.29+.77;
  for (let j=0; j<reflected; j++) {
    const l=w*j/reflected, r=w*(j+1)/reflected;
    const level=start+pitch*(6+step(8));
    // The ivory piers read against recessed, shaded panes on the west.
    const t=fade*(.82+.24*random())*(silver ? .52 : 1);
    const glass=(blue,grey)=>color(blade ? blue : grey).multiplyScalar(t);
    rect(start,level,l,r,.142,glass('#15344a','#152c40'),glass('#31587c','#3d5770'));
    rect(level,crown,l,r,.142,glass('#466f9d','#5a7c91'),glass('#649cca','#8ba5b9'),false,
      glass('#37658e','#486880'),glass('#80b5df','#a1b8c5'));
  }
  for (let j=0; j<bays; j++) {
    const x=j*w/bays;
    if (w>.55) rect(base,roof-.26,x,x+(j ? .073 : .112),.243,color('#1b2d43'),color('#536f88'));
  }

  const wing = north ? 0 : i<23 ? 1 : west ? 2 : 3;
  for (let k=0; k<floors; k++) {
    const y=start+k*pitch, low=y+pitch-trim;
    const scale=.8+.2*k/37;
    // Reserve a rolled lip for long spans and the prominent north bend.
    // Elsewhere the gradient carries its highlight at no extra cost.
    rect(low,y+pitch,0,w,.295,color(lowerTrim).multiplyScalar(scale),color(topTrim).multiplyScalar(scale));
    if (lip) {
      band(low-.14,low,.255,'#11243c');
      band(y+pitch-.11,y+pitch,.345,topTrim);
    }

    // Offices are occupied in connected runs. Keep two bands of busier
    // floors and dark gaps between work groups. Adjacent facets share an
    // occupancy profile, with individual suites on a seeded schedule.
    const upper=k>=31 && k<35, middle=k>=11 && k<15;
    const busy=upper || middle;
    const phase=.5+.5*Math.cos(wing*1.7+k*1.47);
    const share=busy ? .67+.22*phase : k%10===7 ? .11 : .14+.35*phase;
    if (w<1.28) continue;
    for (let j=0; j<bays;) {
      const n=Math.min(2+step(6),bays-j);
      const left=w*j/bays+.095, right=w*(j+n)/bays-.095;
      j+=n;
      if (random()>share) continue;
      const warm=(k+wing*5)%9===3 || random()<.12;
      const shade=(.7+step(5)*.07)*(silver ? .67 : 1), sill=y+.22+step(4)*.24;
      const top=low-.22, lamp=top-(busy ? .66 : .43)-step(4)*.11;
      const t=color(warm?'#dfaa6c':'#9dbbd1').multiplyScalar(shade);
      const seat=color(warm?'#614c40':'#293e56').multiplyScalar(shade);
      rect(sill,top,left,right,.17,seat,t);
      const width=right-left;
      const pad=Math.min(width*.16,.23+step(4)*.16);
      // White ceiling strips over copper or blue interior linings.
      // Leave pockets of reflected glass at the ends of each unit.
      const lit=warm?color('#ffde98'):color('#c2d5eb');
      const a=left+pad, b=right-pad;
      if (b-a>4.35 && (k+i+j)%5!==0) {
        const split=a+(b-a)*(.34+.08*((k+i+3*j)%5));
        rect(lamp,top,a,split-.19,.198,t,lit,true);
        rect(lamp+.11,top-.03,split+.19,b,.198,t,lit,true);
      } else {
        rect(lamp,top,a,b,.198,t,lit,true);
      }
    }
  }
  // Pale piers on the west side and the two sides of the projecting
  // slabs. Keep the bands visible between the stepped ends.
  if (i===0 || i===22 || i===43 || i===45 || i===13 || i===20) {
    const n=west ? Math.max(1,Math.round(w/5.6)) : 1;
    for (let j=0; j<n; j++) {
      const u=j*w/n, width=i===43 || i===0 ? .92 : .32;
      rect(start,roof,u,u+width,.38,color(lowerTrim),color(topTrim));
      rect(start,roof,u,u+.09,.43,color('#e2eaeb'));
    }
  }
  // The underlying roof is continuous. Let the lower wing disappear
  // into a deep recess below the folded line of the upper parapet.
  band(crown,roof,.216,north?'#182d44':'#3a5363',north?'#304965':'#748796');
  for (let y=crown+.55; y<roof-.5; y+=1.35) band(y,y+.19,.246,north?'#465c77':'#899aa4');
  band(roof-.35,roof,.34,lowerTrim,topTrim);
}

const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene();
doc.createExtension(KHRMeshQuantization).setRequired(true);
const accessor = (data,type='VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(data);
for (const [lit,g] of batches.entries()) {
  const material = doc.createMaterial().setName(lit ? 'ASEM office lighting' : 'ASEM curtainwall')
    .setRoughnessFactor(lit ? .42 : .39).setMetallicFactor(lit ? .08 : .14);
  // One neutral emission channel for the entire tower. Warm/cool tints
  // belong to the interior linings and the reflected colour of each lamp.
  if (lit) material.setEmissiveFactor([.78,.731,.652]);
  const scale = 128;
  if (g.positions.length/3>65535 || g.positions.some(v=>Math.abs(v*scale)>32767)) throw Error('ASEM buffer overflow');
  const prim = doc.createPrimitive().setMaterial(material)
    .setIndices(accessor(new Uint16Array(g.indices),'SCALAR'))
    .setAttribute('POSITION',accessor(Int16Array.from(g.positions,v=>Math.round(v*scale))))
    .setAttribute('NORMAL',accessor(Int8Array.from(g.normals,v=>Math.round(v*127))).setNormalized(true))
    .setAttribute('COLOR_0',accessor(Uint8Array.from(g.colors,v=>Math.round(v*255))).setNormalized(true));
  scene.addChild(doc.createNode(lit?'asem-offices':'asem-spandrels').setScale([1/scale,1/scale,1/scale])
    .setMesh(doc.createMesh().addPrimitive(prim)));
}
const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
await io.write('public/models/heroes/asem-tower.glb',doc);
console.log('ASEM triangles',batches.map(g=>g.indices.length/3));
