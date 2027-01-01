// 강변역 테크노마트. 청크는 기존 상가와 저층 지붕을 담당하며 이 모델은
// 상가 2층부터의 외장과 프라임센터 오피스동을 더한다. 좌표축은 월드와 같다.
// 사진 대조에 쓴 공개 자료와 치수 추정 범위는 contributions/assets/gangbyeon-techno-mart.json 참고.
import { readFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { Color, Vector3 } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';

const id = 'gangbyeon-techno-mart';
const buildings = decodeChunk(readFileSync('public/chunks/c_20_6.bin')).buildings;
const footprint = buildings.find(b => b.pts.length === 122 && b.h === 43.5 && Math.abs(b.pts[116] - 10384) < 0.1);
if (!footprint) throw Error('Check Gangbyeon podium and south corner in c_20_6');
const q = Array.from({ length: 61 }, (_, i) => [
  Math.round(footprint.pts[2*i] * 10)/10 - 10375,
  Math.round(footprint.pts[2*i+1] * 10)/10 - 3401,
]);
const podium = footprint.h, roof = 168, crown = 188.7;
const stone = '#dfd9cb', fin = '#e4e8e9', silver = '#b9c6ce', dark = '#253947', red = '#cc3535';
const glow = 2, glass = 1;
const batches = ['shell','glazing','lights'].map(name => ({name, pos:[], normal:[], color:[], indices:[]}));
function quad(a, b, c, d, hex, batch = 0) {
  const {pos, normal, color, indices} = batches[batch], k = pos.length/3;
  const origin = new Vector3(...a);
  const n = new Vector3(...b).sub(origin).cross(new Vector3(...c).sub(origin)).normalize();
  const rgb = new Color(hex).toArray();
  for (const point of [a,b,c,d]) {
    pos.push(...point);
    normal.push(...n.toArray());
    color.push(...rgb);
  }
  indices.push(k,k+1,k+2,k,k+2,k+3);
}

// Each frame runs from left to right as viewed from outside. Positive depth points out.
function frame([x,z], [u,v]) {
  const w = Math.hypot(u-x,v-z), tx = (u-x)/w, tz = (v-z)/w;
  const pt = (a,y,d=0) => [x + tx*a + tz*d, y, z + tz*a - tx*d];
  function panel(l,r,b,t,d,hex,batch,top=d) {
    quad(pt(l,b,d),pt(l,t,top),pt(r,t,top),pt(r,b,d),hex,batch);
  }
  function box(l,r,b,t,i,o,hex) {
    panel(l,r,b,t,o,hex);
    panel(r,l,b,t,i,hex);
    quad(pt(l,b,i),pt(l,t,i),pt(l,t,o),pt(l,b,o),hex);
    quad(pt(r,b,o),pt(r,t,o),pt(r,t,i),pt(r,b,i),hex);
    quad(pt(l,t,i),pt(r,t,i),pt(r,t,o),pt(l,t,o),hex);
    quad(pt(l,b,o),pt(r,b,o),pt(r,b,i),pt(l,b,i),hex);
  }
  return {w,pt,panel,box, nx:tz, nz:-tx};
}

// SE short edge of the actual footprint sets the bearing and width of the office wing.
const end = frame(q[57],q[58]), width = end.w;
const span = 55.2, core = 17.6;
const at = (a,d) => [q[58][0]+end.nx*a+end.nz*d, q[58][1]+end.nz*a-end.nx*d];
const tower = frame(at(0,0),at(1,0));
tower.box(-span-core,-span,podium,crown,0,width,stone);
tower.box(-span,0,podium,roof,0,width,dark);
const longFaces = [frame(at(0,0),at(-span,0)),frame(at(-span,width),at(0,width))];
const levels = 29, story = (roof-podium)/levels;
const tint = ['#486989','#5a7e98','#5d7f96','#537994','#446780'];
for (const [side,face] of [...longFaces,end].entries()) {
  const {w,box,panel} = face, bays = side === 2 ? 2 : 6, unit = w/bays;
  for (let floor=0;floor<levels;floor++) {
    const y = podium + story*floor;
    panel(0,w,y,y+story,0.06,side === 2 ? '#264c6c' : '#345471',glass);
    for (let i=0;i<bays;i++) {
      const l = unit*i, r = l+unit;
      const lit = ((floor*17+i*23+side*7)%31 < 14) !== (floor%5 === 2);
      panel(l,r,y+0.48,y+story-0.88,0.14,tint[(floor+i*3+side)%5],lit ? glow : glass);
      panel(l,r,y+0.37,y+0.48,0.14,'#90a9bd');
    }
    // One deeper stack joint every three floors, with two mechanical levels at the top.
    if (floor%3 === 2 || floor === levels-1) box(0,w,y+story-0.55,y+story,0,0.34,silver);
  }
  for (let i=1;i<bays*3;i++) {
    const x = unit*i/3;
    if (i%3) panel(x-0.058,x+0.058,podium,roof,0.2,'#8196a8');
  }
  if (side !== 2) {
    for (let i=0;i<=bays;i++) {
      const x = unit*i;
      box(x-0.57,x+0.57,podium,roof+12,-0.36,0.86,fin);
      panel(x-0.37,x+0.37,roof+0.6,roof+10.6,0.97,'#abbdc9',glow);
    }
    box(-0.57,w+0.57,roof+10.6,roof+12,-0.38,0.97,fin);
    box(-0.57,w+0.57,roof-0.55,roof+0.55,-0.7,1.2,fin);
  } else {
    panel(w/2-0.055,w/2+0.055,podium,roof,0.2,'#869cb1');
    box(-0.85,w+0.85,roof+10.6,roof+12,-0.55,0.57,fin);
  }
}
// Open crown with transverse rafters. The tower has no roof across the top of this frame.
for (let i=1;i<6;i++) tower.box(-9.2*i-0.43,-9.2*i+0.43,roof+10.6,roof+12,0.4,width-0.4,silver);
tower.box(-52,-7,roof,roof+3.3,3,width-3,'#85929a');
tower.box(-52.3,-6.7,roof+3.3,roof+3.7,2.7,width-2.7,silver);
for (const [side,{panel,box,w}] of [
  frame(at(-span,0),at(-span-core,0)), frame(at(-span-core,width),at(-span,width)),
  frame(at(-span-core,0),at(-span-core,width)), frame(at(-span,width),at(-span,0))
].entries()) {
  const base = side===3 ? roof : podium;
  if (side===2) for (let i=0;i<30;i++) {
    const y = base+i*story;
    panel(w/2-0.98,w/2+0.98,y+0.12,y+story-0.12,0.16,'#38506a',glass);
  }
  for (let y=base+8.6;y<173;y+=8.6) panel(0,w,y-0.07,y+0.07,0.085,'#b2b3af');
  for (let i=0;i<2;i++) {
    const x = 1.5+i*w/2;
    panel(x,x+w/2-3,173.2,179.2,0.11,dark);
    for (let j=1;j<=4;j++) panel(x,x+w/2-3,173+j*1.28,173.2+j*1.28,0.21,'#64717a');
  }
  box(-0.22,w+0.22,186.7,crown,-0.05,0.3,silver);
  panel(0,w,185.9,186.7,0.1,dark);
}

// Match the 61-corner podium exactly. Miter its continuous skin, including the
// station-side round corner, and leave all ground-floor shops and doors exposed.
const edges = q.map((p,i) => frame(p,q[(i+1)%q.length]));
function offset(i,d,y) {
  const {nx, nz} = edges[i], before = edges[(i+q.length-1)%q.length];
  // Bound miter length inside the very acute corner behind the rounded entry.
  const s = d/Math.max(0.3,1+nx*before.nx+nz*before.nz);
  return [q[i][0]+s*(nx+before.nx),y,q[i][1]+s*(nz+before.nz)];
}
const bands = [5.7,14.6,23.5,32.4];
for (const [i,{w,pt,panel,box}] of edges.entries()) {
  const next = (i+1)%q.length;
  const band = (b,t,d,color,batch) =>
    quad(offset(i,d,b),offset(i,d,t),offset(next,d,t),offset(next,d,b),color,batch);
  const glazed = i>=55, round = i>=7 && i<=13, station = i<=2;
  const base = round ? '#a8bec6' : glazed ? '#244967' : '#d4cec3';
  band(4.8,podium,0.17,base,glazed||round ? glass : 0);
  if (round) {
    for (let y=5.6;y<43;y+=2.1) band(y,y+0.22,0.26,fin);
    band(42.9,podium,0.28,silver);
    continue;
  }
  for (const y of bands) {
    band(y-0.41,y+0.21,0.25,glazed ? red : '#af4b43');
    band(y-0.63,y-0.41,0.25,dark);
  }
  band(podium-0.9,podium,0.23,silver);
  if (w<3) continue;
  if (glazed) {
    const columns = Math.max(1,Math.round(w/9.2));
    for (let j=0;j<8;j++) {
      const y = 6.1+j*4.45;
      panel(0.12,w-0.12,y,y+3.04,0.22,tint[j%5],j%3===1 ? glow : glass);
      panel(0.12,w-0.12,y+1.6,y+1.75,0.29,silver);
    }
    // The upper two retail floors flare out below a projecting transfer slab.
    for (let j=0;j<4;j++) {
      const b = 32.8+2.45*j;
      panel(0,w,b,b+2.45,0.4+j*0.65,'#1f3b54',glass,0.4+(j+1)*0.65);
      panel(0,w,b+2.28,b+2.45,1.06+j*0.65,'#7c97aa',glass,1.11+j*0.65);
    }
    // Continue the seven office piers across the canted retail windows.
    // Project onto each surveyed segment instead of restarting the grid.
    const start = end.nx*(q[58][0]-q[i][0])+end.nz*(q[58][1]-q[i][1]);
    const run = end.nx*edges[i].nz-end.nz*edges[i].nx;
    const grid = i>=58 ? Array.from({length:7},(_,j) => (j*span/6-start)/run).filter(x=>x>=0 && x<w)
      : Array.from({length:columns},(_,j)=>j*w/columns);
    for (const x of grid) {
      box(x-0.42,x+0.42,4.8,32.8,-0.04,0.86,fin);
      panel(x-0.42,x+0.42,32.8,42.6,0.86,fin,0,3.22);
    }
    for (let j=0;j<columns;j++) {
      const x = j*w/columns;
      for (let n=1;n<3;n++) {
        const a = x+n*w/(3*columns);
        panel(a-0.06,a+0.06,5.8,32.35,0.33,'#879eaf');
      }
    }
    box(-0.15,w+0.15,42.6,podium,-0.05,3.3,fin);
  } else {
    const columns = Math.max(1,Math.round(w/11));
    for (let j=1;j<columns*3;j++) {
      const x = j*w/(columns*3);
      panel(x-0.047,x+0.047,6.1,42.35,0.21,'#b6b5b1');
    }
    for (let y=8.2;y<42;y+=4.45) panel(0.2,w-0.2,y,y+0.12,0.22,'#a7a9aa');
    if (w>=11 && !station) {
      for (let k=0;k<columns;k+=2) {
        const x = (k+0.5)*w/columns;
        box(x-1.27,x+1.27,5.3,43,0.1,0.48,dark);
        for (let j=0;j<8;j++) panel(x-1.11,x+1.11,6+j*4.45,9.8+j*4.45,0.56,
          '#476886',j%4===1 ? glow : glass);
      }
    }
    if (station) {
      if (i===0) for (let j=0;j<3;j++) {
        const y = bands[j+1]-0.7;
        // Tapered recesses are a distinctive feature of the station elevation.
        quad(pt(0.45,y-5.8,0.36),pt(0.45,y,0.36),pt(w-1,y,0.36),pt(w-1,y-0.27,0.36),'#627989',glass);
        box(0.18,w-0.58,y,y+0.7,0.12,1.1,red);
      }
      for (let j=0;j<4;j++) {
        const y = 32.8+2.44*j;
        panel(0,w,y,y+2.44,0.38+j*0.56,'#354f69',glass,0.38+(j+1)*0.56);
        panel(0,w,y+2.19,y+2.44,0.98+j*0.56,silver,glass,1.04+j*0.56);
      }
      box(-0.15,w+0.15,42.56,podium,-0.1,2.98,fin);
    }
  }
}
// Low circular rooftop drum behind the curved station-side glazing.
const center = [-25,16];
function drum(r,b,t,hex) {
  function point(i,h) {
    const u = 2*Math.PI*i/36;
    return [center[0]+r*Math.cos(u),h,center[1]+r*Math.sin(u)];
  }
  for (let i=0;i<36;i++) {
    quad(point(i,b),point(i,t),point(i+1,t),point(i+1,b),hex);
    quad(point(i,t),[center[0],t,center[1]],point(i+1,t),point(i+0.5,t),hex);
  }
}
drum(18.2,podium,46.2,dark);
drum(18.6,46.2,47,fin);

const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene();
doc.createExtension(KHRMeshQuantization).setRequired(true);
const attr = (a,type='VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(a);
const scale = 160;
for (const [i,{name,pos,normal,color,indices}] of batches.entries()) {
  const mat = doc.createMaterial(name).setRoughnessFactor(i===0 ? 0.64 : 0.33).setMetallicFactor(i===0 ? 0.08 : 0.24);
  if (i===glow) mat.setEmissiveFactor([0.40,0.46,0.46]);
  if (pos.some(v => !(Math.abs(v*scale)<32767)) || pos.length/3>65535) throw Error('quantization overflow');
  const primitive = doc.createPrimitive().setMaterial(mat)
    .setIndices(attr(new Uint16Array(indices),'SCALAR'))
    .setAttribute('POSITION',attr(Int16Array.from(pos,v => Math.round(v*scale))))
    .setAttribute('NORMAL',attr(Int8Array.from(normal,v => Math.round(v*127))).setNormalized(true))
    .setAttribute('COLOR_0',attr(Uint8Array.from(color,v => Math.round(v*255))).setNormalized(true));
  scene.addChild(doc.createNode(id+'-'+name).setScale([1/scale,1/scale,1/scale])
    .setMesh(doc.createMesh().addPrimitive(primitive)));
}
await new NodeIO().registerExtensions([KHRMeshQuantization]).write('public/models/heroes/'+id+'.glb',doc);
console.log(id,batches.map(b=>b.indices.length/3).join(' + '),'triangles');
