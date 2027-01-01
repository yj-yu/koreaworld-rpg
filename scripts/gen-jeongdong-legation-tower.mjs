// Jeongdong Park, the surviving observation tower. References (inspection only)
// https://encykorea.aks.ac.kr/Article/E0005711 (front and side, before 1996)
// https://commons.wikimedia.org/wiki/File:Former_Russia_legation_of_Korea_01.JPG (2011-05-28)
// The two lower openings have different widths. The upper paired lights,
// fanlights, pilasters and pediments repeat around the four sides.
// Dimensions, finish, rear and roof interior are estimates.
import { Document, NodeIO, VertexLayout } from '@gltf-transform/core';
import { quantize } from '@gltf-transform/functions';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { Color, Vector3 } from 'three';

const pos = [], norm = [], col = [], idx = [];
const plaster = 0xe4e0d7, lime = 0xf2efe6, inset = 0xc9c5ba, under = 0x978f82;
const slate = 0x737872, glass = 0x374449, ashlar = 0x9e998e;
const axes = [[1,0], [0,1], [-1,0], [0,-1]];
let c = 1, s = 0;
const v = (x,y,z) => new Vector3(c*x + s*z, y, c*z - s*x);
function face(tint, a, b, d, e) {
  const i = pos.length / 3, rgb = new Color(tint).toArray();
  const n = b.clone().sub(a).cross(d.clone().sub(a)).normalize();
  for (const p of e ? [a,b,d,e] : [a,b,d]) {
    pos.push(...p.toArray());
    norm.push(...n.toArray());
    col.push(...rgb);
  }
  idx.push(i,i+1,i+2);
  if (e) idx.push(i,i+2,i+3);
}

// Draw solid mouldings above a continuous backing. The hidden rear and
// abutting end faces are left out. Window reveals have a separate backing.
function panel(x0,x1,y0,y1,z,tint) {
  face(tint, v(x0,y0,z),v(x1,y0,z),v(x1,y1,z),v(x0,y1,z));
}
function box(x0,x1,y0,y1,z0,z1,tint) {
  panel(x0,x1,y0,y1,z1,tint);
  face(tint,v(x0,y0,z0),v(x0,y0,z1),v(x0,y1,z1),v(x0,y1,z0));
  face(tint,v(x1,y0,z1),v(x1,y0,z0),v(x1,y1,z0),v(x1,y1,z1));
  face(lime,v(x0,y1,z1),v(x1,y1,z1),v(x1,y1,z0),v(x0,y1,z0));
  face(under,v(x0,y0,z0),v(x1,y0,z0),v(x1,y0,z1),v(x0,y0,z1));
}
function beam(x,y,X,Y,w,z,tint) {
  const k=w/(2*Math.hypot(X-x,Y-y)), u=(Y-y)*k, b=(x-X)*k;
  face(tint,v(x+u,y+b,z),v(X+u,Y+b,z),v(X-u,Y-b,z),v(x-u,y-b,z));
}
// A mitered belt wraps a square section without overlapping at the corners.
function belt(y0,y1,r0,r1,tint) {
  face(tint,v(-r0,y0,r0),v(r0,y0,r0),v(r1,y1,r1),v(-r1,y1,r1));
}
function cornice(y,r) {
  belt(y,y+.06,r,r+.06,inset);
  belt(y+.06,y+.15,r+.06,r+.06,plaster);
  belt(y+.15,y+.26,r+.06,r+.23,under);
  belt(y+.26,y+.36,r+.23,r+.23,lime);
  belt(y+.36,y+.42,r+.23,r,inset);
}

function arch(x,w,y,spring,z,door=false) {
  const r=w/2, front=z+.16;
  const at=(i,R,Z)=>v(x+R*Math.cos(i*Math.PI/14),spring+R*Math.sin(i*Math.PI/14),Z);
  const color = door ? 0x7e898a : glass;
  panel(x-r,x+r,y,spring,z,color);
  for (let i=0;i<14;i++) {
    face(glass,v(x,spring,z),at(i,r,z),at(i+1,r,z));
    face(under,at(i,r,z),at(i,r,front),at(i+1,r,front),at(i+1,r,z));
    face(i%2 ? lime : plaster,at(i,r,front),at(i,r+.116,front),at(i+1,r+.116,front),at(i+1,r,front));
    face(inset,at(i,r+.116,z),at(i+1,r+.116,z),at(i+1,r+.116,front),at(i,r+.116,front));
  }
  for(let i=1;i<4;i++){
    const a=i*Math.PI/4;
    beam(x,spring,x+r*Math.cos(a),spring+r*Math.sin(a),.047,z+.025,door ? slate : lime);
  }
  for(const side of [-1,1]) {
    const u=x+side*r;
    box(Math.min(u,u+.116*side),Math.max(u,u+.116*side),y,spring,z,front,plaster);
  }
  box(x-r-.03,x+r+.03,spring-.04,spring+.04,z,z+.052,door ? slate : lime);
  if (door) {
    const n=w>1.4?4:3, dw=w/n;
    for(let i=0;i<n;i++){
      const u=x-r+dw*i;
      panel(u+.009,u+dw-.009,y,spring-.05,z+.01,0x667575);
      for(let j=0;j<4;j++){
        const a=y+j*(spring-y)/4+.082, b=y+(j+1)*(spring-y)/4-.06;
        panel(u+.052,u+dw-.052,a,b,z+.02,0x495557);
        panel(u+.067,u+dw-.067,a+.011,b-.033,z+.033,0x788486);
      }
      panel(u-.025,u+.025,y,spring-.05,z+.054,0x859191);
    }
    const lock=x+(n%2?dw:0);
    box(lock-.092,lock+.092,y+1.03,y+1.12,z+.045,z+.11,0x473e35);
    box(lock-.018,lock+.046,y+1.05,y+1.16,z+.109,z+.137,0xb79854);
  } else {
    box(x-.037,x+.037,y,spring,z,z+.06,lime);
    for(let i=1;i<3;i++){
      const h=y+(spring-y)*i/3;
      box(x-r,x+r,h-.024,h+.024,z,z+.05,lime);
    }
  }
}

for ([c,s] of axes) {
  // The foundation embeds 24 cm into the slightly sloping 10 m terrain grid.
  belt(0,.44,2.91,2.91,ashlar);
  belt(.44,.51,2.91,2.78,inset);
  panel(-2.78,2.78,.51,6.00,2.78,plaster);
  if (c===1) {
    arch(-1.30,1.16,.51,3.75,2.793,true);
    arch(.92,1.58,.51,3.75,2.793,true);
    box(-2.08,1.92,.30,.51,2.78,3.03,ashlar);
    panel(2.02,2.49,1.34,3.28,2.787,inset);
    panel(2.045,2.49,1.34,3.21,2.797,0xdcd9cd);
  } else if (s===-1) {
    arch(-.78,.91,1.21,2.95,2.793);
  }
  cornice(5.91,2.78);
  belt(6.33,6.46,2.78,2.57,plaster);
  belt(6.46,9.76,2.57,2.57,plaster);
  for (const y of [7.12,9.21]) {
    belt(y,y+.045,2.57,2.605,inset);
    belt(y+.045,y+.108,2.605,2.605,lime);
    belt(y+.108,y+.12,2.605,2.57,plaster);
  }
  cornice(9.7,2.57);

  // The upper room has two paired sash windows per side, with three
  // divided lights in the curved head above each sash.
  panel(-2.57,2.57,10.12,14.02,2.57,inset);
  for(const x of [-1.035,1.035]) {
    panel(x-.76,x+.76,10.26,10.93,2.58,0xd6d3c9);
    box(x-.81,x+.81,10.94,11.07,2.57,2.82,lime);
    arch(x,1.23,11.07,12.71,2.593);
  }
  for(const x of [-2.32,0,2.32]){
    const r=x===0?.29:.32;
    box(x-r,x+r,10.12,12.45,2.57,2.694,plaster);
    box(x-r-.028,x+r+.028,10.12,10.29,2.58,2.744,lime);
    box(x-r-.012,x+r+.012,12.36,12.52,2.58,2.73,plaster);
    box(x-r-.059,x+r+.059,12.50,12.61,2.58,2.81,under);
    box(x-r-.094,x+r+.094,12.61,12.73,2.58,2.85,lime);
  }
  cornice(13.92,2.57);
  // Walkable roof surface behind the four triangular pediments.
  belt(14.34,14.34,2.57,2.78,under);
  panel(-2.78,2.78,14.34,16.16,2.78,plaster);
  face(inset,v(2.51,14.34,2.51),v(-2.51,14.34,2.51),v(-2.51,16.25,2.51),v(2.51,16.25,2.51));
  belt(16.16,16.16,2.78,2.82,under);
  belt(16.16,16.25,2.82,2.82,lime);
  belt(16.25,16.25,2.82,2.51,inset);
  const pediment=(x,y,top,z,tint)=>face(tint,v(-x,y,z),v(x,y,z),v(0,top,z));
  pediment(2.58,14.54,15.98,2.80,inset);
  pediment(2.02,14.66,15.76,2.81,plaster);
  box(-2.72,2.72,14.36,14.53,2.77,3.00,lime);
  for (const sign of [-1,1]) {
    const l=sign*2.63;
    beam(0,16.03,l,14.67,.19,2.97,lime);
    beam(0,15.86,l,14.50,.075,2.965,under);
    for(let j=1;j<12;j++){
      const u=sign*j*.19,a=15.74-j*.098;
      box(u-.04,u+.04,a-.087,a,2.83,2.92,lime);
    }
  }
  // Medallion and one raised corner cap. Adjacent sides share each cap.
  const disk=(a,r,z)=>v(r*Math.cos(a),15.07+r*Math.sin(a),z);
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,b=a+Math.PI/8;
    face(inset,disk(a,.161,2.864),disk(a,.231,2.89),disk(b,.231,2.89),disk(b,.161,2.864));
    face(lime,v(0,15.07,2.91),disk(a,.161,2.864),disk(b,.161,2.864));
  }
  for(const [y0,y1,r] of [[14.38,16.22,.258],[16.22,16.31,.32],[16.31,16.45,.356],[16.45,16.51,.294],[16.51,16.69,.222]]) {
    const a=2.54;
    box(a-r,a+r,y0,y1,a-r,a+r, y0<16.22 ? plaster : lime);
    face(inset,v(a+r,y0,a-r),v(a-r,y0,a-r),v(a-r,y1,a-r),v(a+r,y1,a-r));
  }
}
face(slate,v(-2.57,14.34,2.57),v(2.57,14.34,2.57),v(2.57,14.34,-2.57),v(-2.57,14.34,-2.57));

const doc=new Document(), buffer=doc.createBuffer();
const attr=(arr,type='VEC3')=>doc.createAccessor().setBuffer(buffer).setType(type).setArray(arr);
const prim=doc.createPrimitive().setIndices(attr(new Uint16Array(idx),'SCALAR'));
prim.setMaterial(doc.createMaterial('Lime and stone').setMetallicFactor(0).setRoughnessFactor(.89));
for (const [semantic,array] of Object.entries({POSITION:pos,NORMAL:norm,COLOR_0:col}))
  prim.setAttribute(semantic,attr(new Float32Array(array)));
doc.createScene().addChild(doc.createNode('Jeongdong tower').setMesh(doc.createMesh().addPrimitive(prim)));
await doc.transform(quantize({pattern:/^(NORMAL|COLOR_0)$/,quantizeNormal:8,quantizeColor:8}));
const file='public/models/heroes/jeongdong-legation-tower.glb';
await new NodeIO().setVertexLayout(VertexLayout.SEPARATE).registerExtensions([KHRMeshQuantization]).write(file,doc);
console.log(file, idx.length/3, 'triangles');
