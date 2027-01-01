// Original modular amusement rides. Site footprints and scale references are
// in scripts/regional-landmarks/reusable/parks.json. Colours and ornament are
// illustrative. The night bulbs, moving parts and structure share three draws.
import { Document, NodeIO, VertexLayout } from '@gltf-transform/core';
import { quantize } from '@gltf-transform/functions';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { Color, Vector3 } from 'three';

const { sin, cos, PI } = Math, tau = 2 * PI;
const ivory = 0xffebc6, gold = 0xe4aa49, brass = 0xb77531, red = 0xb12f39, pine = 0x194f53;
const navy = 0x193945, iron = 0x323b46, bronze = 0x764332, bulb = 0xffefb1;
const v = (x, y, z) => new Vector3(x, y, z);
const rot = (a, x, y, z) => v(cos(a)*x + sin(a)*z, y, cos(a)*z - sin(a)*x);
const ring = (a, r, y) => rot(a, 0, y, r);
const mesh = () => ({pos: [], col: [], norm: [], idx: []});
let groups, part;
function begin() {
  groups = { Frame: mesh(), Ride: mesh(), Glow: mesh() };
  part = groups.Frame;
}
function face(tint, a, b, c, d) {
  const {pos,col,norm,idx} = tint === bulb ? groups.Glow : part;
  const i = pos.length / 3, rgb = new Color(tint).toArray();
  const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
  if (n.lengthSq() < .99) throw Error('degenerate face');
  for (const p of d ? [a,b,c,d] : [a,b,c]) {
    pos.push(p.x, p.y, p.z);
    col.push(...rgb);
    norm.push(n.x, n.y, n.z);
  }
  idx.push(i,i+1,i+2);
  if (d) idx.push(i,i+2,i+3);
}
// Tapered, square or round struts with the same orientation at both ends.
function rod(a,b,r,tint,n=5,s=r) {
  const w = b.clone().sub(a).normalize();
  const u = w.clone().cross(Math.abs(w.y) > .9 ? v(0,0,1) : v(0,1,0)).normalize();
  const z = w.clone().cross(u);
  const dir = i => u.clone().multiplyScalar(cos(tau*i/n)).addScaledVector(z,sin(tau*i/n));
  for (let i=0; i<n; i++) {
    const m=dir(i), q=dir(i+1);
    face(tint,a.clone().addScaledVector(m,r),a.clone().addScaledVector(q,r),
      b.clone().addScaledVector(q,s),b.clone().addScaledVector(m,s));
  }
}
function box(a,x,y,z,w,h,d,c) {
  const p=(i,j,k)=>rot(a,x+i*w*.5,y+j*h*.5,z+k*d*.5);
  for(const i of [-1,1]) {
    face(c,p(-i,-1,i),p(i,-1,i),p(i,1,i),p(-i,1,i));
    face(c,p(i,-1,i),p(i,-1,-i),p(i,1,-i),p(i,1,i));
    face(c,p(-1,i,i),p(1,i,i),p(1,i,-i),p(-1,i,-i));
  }
}
function band(r,y,R,Y,c,n=48) {
  for(let i=0;i<n;i++) {
    const a=tau*i/n,b=tau*(i+1)/n;
    face(typeof c==='function'?c(i):c,ring(a,r,y),ring(b,r,y),ring(b,R,Y),ring(a,R,Y));
  }
}
function disc(r,y,c,n=48) {
  for(let i=0;i<n;i++) face(c,ring(i*tau/n,r,y),ring((i+1)*tau/n,r,y),v(0,y,0));
}
// Loft transverse sections through the belly, chest, neck and muzzle.
// The horses face along the tangent, with a different saddle and stride in each row.
function horse(a,r,y,i) {
  const coat = [0xfbf0d6,0xb45e3b,0xf9d799,0x605764,0xece5d0][i%5];
  const tack = [pine,red,0x3560a4,0x82254a][i%4], mane = [bronze,0x482820,0x63351e][i%3];
  const p=(x,h,z=0)=>rot(a,x,h+y,r+z);
  const loft=(sections,c,n=6)=>{
    const A=sections.map(([x,h,w,l])=>Array.from({length:n},(_,j)=>p(x,h+l*cos(tau*j/n),w*sin(tau*j/n))));
    for(let k=1;k<A.length;k++) for(let j=0;j<n;j++) {
      const l=(j+1)%n;
      face(c,A[k-1][j],A[k-1][l],A[k][l],A[k][j]);
    }
    for(let j=1;j<n-1;j++) {
      face(c,A[0][0],A[0][j+1],A[0][j]);
      face(c,A.at(-1)[0],A.at(-1)[j],A.at(-1)[j+1]);
    }
  };
  loft([[-.59,.03,.09,.13],[-.43,.01,.22,.24],[0,0,.24,.22],[.32,.05,.22,.26],[.5,.16,.12,.16]],coat);
  rod(p(.32,.15),p(.57,.63),.195,coat,7,.128);
  loft([[.45,.63,.11,.16],[.64,.61,.15,.17],[.91,.49,.09,.094]],coat);
  rod(p(.79,.55),p(.82,.535),.126,red,6);
  rod(p(.19,.23),p(.44,.77),.088,mane,5,.05);
  rod(p(-.48,.12),p(-.89,-.24),.095,mane,5,.042);
  rod(p(-.89,-.24),p(-1.04,-.2),.043,mane,5,.008);
  for(const s of [-1,1]) {
    rod(p(.52,.72,.071*s),p(.49,.91,.105*s),.05,coat,4,.009);
    rod(p(.674,.656,.118*s),p(.674,.656,.155*s),.034,iron,4,.012);
    rod(p(.83,.52,.09*s),p(.1,.25,.14*s),.013,brass,3);
    for (const fore of [1,-1]) {
      const k=fore>0?.56:-.5, l=fore>0?.44:-.74, z=s*.116;
      rod(p(.34*fore,-.08,z),p(k+s*.1,-.31,z),.094,coat,5,.055);
      rod(p(k+s*.1,-.31,z),p(l+s*.18,-.61,z),.061,coat,4,.046);
      rod(p(l+s*.18,-.61,z),p(l+s*.18+.04,-.69,z),.057,iron,4,.072);
    }
  }
  box(a,-.085,y+.13,r,.49,.19,.47,tack);
  box(a,-.085,y+.056,r,.5,.034,.475,gold);
  box(a,-.25,y+.25,r,.1,.15,.45,bronze);
}
function carousel() {
  begin();
  band(6.1,-1.8,6.1,.08,bronze);
  band(6.1,.08,6.1,.19,brass);
  band(6.1,.19,5.86,.19,ivory);
  band(5.86,.19,5.86,.34,pine);
  band(5.86,.34,5.7,.4,gold); disc(5.7,.4,0xb57749);
  band(1.62,.4,1.62,3.57,pine,16);
  for (let i=0;i<16;i++) {
    const a=tau*(i+.5)/16;
    box(a,0,1.93,1.608,.515,2.33,.075,brass);
    box(a,0,1.94,1.66,.424,2.19,.04,i%2?0x80a8ab:0x5d8592);
    box(a,0,1.94,1.689,.03,2.2,.02,gold);
    box(a,0,2.55,1.69,.42,.035,.02,gold);
    const t=tau*i/16;
    rod(ring(t,1.61,.41),ring(t,1.61,3.66),.067,gold,6);
    rod(ring(t,1.5,3.38),ring(t,6.2,3.97),.057,brass,5);
  }
  // Shadowed underside of the canopy and a rolled ornamental fascia.
  band(.01,3.65,6.31,3.65,0x865139);
  band(6.33,3.64,6.33,4.28,pine);
  band(6.33,3.65,6.44,3.73,gold);
  band(6.44,3.73,6.33,3.8,ivory);
  band(6.33,4.16,6.46,4.24,gold);
  band(6.46,4.24,6.35,4.32,brass);
  const stripe=i=>i%2?ivory:0xe89091;
  band(6.35,4.32,3.86,4.83,stripe);
  band(3.86,4.83,1.35,5.94,stripe);
  band(1.35,5.94,1.36,6.07,brass);
  band(1.36,6.07,.3,6.52,pine);
  band(.3,6.52,.13,6.69,gold,12);
  band(.13,6.69,.21,6.84,brass,12);
  band(.21,6.84,.018,7.11,gold,12);
  for(let i=0;i<24;i++){
    const a=tau*(i+.5)/24;
    const p=(x,y,d=6.355)=>rot(a,x,y,d);
    // Low fence, with gaps for the two boarding gates.
    if (i%12 !== 0) {
      for(const x of [-.62,-.31,0,.31,.62]) box(a,x,.64,6.04,.031,.91,.032,navy);
      box(a,0,1.107,6.04,1.6,.052,.045,brass);
      box(a,0,.484,6.04,1.6,.037,.045,navy);
    }
    box(a,0,3.594,6.28,.97,.13,.045,0x80bdbb);
    // Fan-shaped enamel medallions and inset cabochons.
    for(const [w,h,z,c] of [[.62,.25,6.35,gold],[.47,.205,6.37,red],[.19,.16,6.39,bulb]]){
      face(c,p(-w,4,z),p(0,4-h,z),p(w,4,z),p(0,4+h,z));
    }
    for(const x of [-.42,0,.42]) box(a,x,3.715,6.433,.065,.064,.035,bulb);
    rod(ring(a,6.33,4.34),ring(a,3.86,4.862),.026,gold,4);
    rod(ring(a,3.86,4.862),ring(a,1.35,5.965),.026,gold,4);
  }
  part=groups.Ride;
  for(const [n,r,phase] of [[12,4.87,0],[8,3.04,.21]])for(let i=0;i<n;i++){
    const a=tau*i/n+phase;
    rod(ring(a,r,.398),ring(a,r,3.66),.033,gold,6);
    horse(a,r,1.26+(i%3)*.126,i+(n===8?1:0));
  }
}

// Four open frames leave a view through to the turquoise central column.
// Seoul Land, 52 m, 4 banks of 6 seats. Dimensions of individual parts
// estimated from https://seoulland.co.kr/?p=42&idx=30
function shotDrop() {
  begin();
  const steel=0xdce3dc, blue=0x137180, teal=0x3a979b;
  band(5.3,-1.9,5.3,.1,0x626267,32); band(5.3,.1,5.18,.22,steel,32);
  disc(5.18,.22,0x818990,32);
  band(.62,0,.62,46.1,blue,12);
  for(let i=0;i<4;i++){
    const a=i*PI/2, p=(x,y,z=1.18)=>rot(a,x,y,z);
    rod(p(1.18,0),p(1.18,46.4),.154,steel,8);
    box(a,.76,23,1.33,.09,46,.1,iron);
    for(let j=0;j<18;j++){
      const y=.2+j*2.55;
      rod(p(-1.18,y),p(1.18,y),.071,steel);
      rod(p(-1.18,y),p(1.18,y+2.55),.069,steel);
      if(j%3===2) box(a,-1.182,y,1.307,.112,1.66,.05,bulb);
      box(a,.76,y,1.254,.26,.11,.23,blue);
    }
    box(a,0,45.25,1.5,1.72,1.38,.5,blue);
    for(const x of [-.61,0,.61]) box(a,x,45.25,1.76,.31,.74,.04,iron);
    // The four gates have a clear break at each corner.
    for (let j=-4;j<=4;j++) box(a,j*.53,.78,4.2,.065,1.13,.064,steel);
    for(const y of [.5,1.25]) box(a,0,y,4.2,4.35,.065,.068,blue);
    part=groups.Ride;
    box(a,0,.64,2.27,4.22,.4,1.59,iron);
    box(a,0,.55,3.07,4.2,.14,.09,teal);
    for(let s=0;s<6;s++){
      const x=(s-2.5)*.693;
      box(a,x,1.36,2.29,.625,1.22,.36,0x18222b);
      box(a,x,.91,2.658,.647,.205,.667,0x29323a);
      box(a,x,1.76,2.52,.43,.33,.145,0x333337);
      for (const side of [-1,1]){
        const X=x+side*.212;
        rod(p(X,1.7,2.4),p(X,1.58,2.87),.057,0x872e24,5);
        rod(p(X,1.58,2.87),p(X,1.11,2.83),.058,0x982719,5);
      }
      box(a,x,1.12,2.84,.49,.118,.122,0xb8381d);
    }
    for(const x of [-1.82,1.82]) rod(p(x,.62,1.94),p(x,2.87,1.94),.073,blue);
    for(let j=-7;j<=7;j++)box(a,j*.291,2.89,2.47,.039,.06,1.84,teal);
    for(let j=0;j<=5;j++)box(a,0,2.89,1.55+j*.366,4.16,.07,.049,blue);
    part=groups.Frame;
  }
  for(let i=0;i<12;i++) {
    const a=tau*i/12;
    const pt=j=>ring(a,1.65*cos(PI*j/8),46.18+2.96*sin(PI*j/8));
    for(let j=0;j<4;j++)rod(pt(j),pt(j+1),.049,steel,4);
    rod(pt(0),ring(a+tau/12,1.65,46.18),.063,iron,5);
  }
  rod(v(0,49,0),v(0,51.86,0),.07,steel,7);
  band(.112,51.75,.112,52,bulb,8); disc(.112,52,bulb,8);
}
async function save(id) {
  const doc=new Document(), buffer=doc.createBuffer(), scene=doc.createScene();
  const attr=(a,t='VEC3')=>doc.createAccessor().setType(t).setArray(a).setBuffer(buffer);
  let tris=0;
  for (const [key,g] of Object.entries(groups)) {
    const prim=doc.createPrimitive(), mat=doc.createMaterial(key).setMetallicFactor(0).setRoughnessFactor(.65);
    if (key==='Glow') mat.setEmissiveFactor([1,.56,.18]);
    if(g.pos.length/3>65535)throw Error('index budget');
    prim.setIndices(attr(new Uint16Array(g.idx),'SCALAR')).setMaterial(mat);
    for(const [semantic,a] of Object.entries({POSITION:g.pos,NORMAL:g.norm,COLOR_0:g.col}))
      prim.setAttribute(semantic,attr(new Float32Array(a)));
    scene.addChild(doc.createNode(key).setMesh(doc.createMesh(key).addPrimitive(prim)));
    tris+=g.idx.length/3;
  }
  await doc.transform(quantize({pattern:/^(NORMAL|COLOR_0)$/,quantizeNormal:8,quantizeColor:8}));
  const data=await new NodeIO().setVertexLayout(VertexLayout.SEPARATE).registerExtensions([KHRMeshQuantization]).writeBinary(doc);
  await writeFile('public/models/heroes/'+id+'.glb',data);
  console.log(id,tris,'triangles',data.byteLength,'bytes');
}
import { writeFile } from 'node:fs/promises';
carousel();
await save('shared-kr-park-carousel');
shotDrop();
await save('shared-kr-park-shot-drop');
