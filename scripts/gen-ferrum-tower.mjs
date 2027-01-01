// Ferrum Tower, Suha-dong. The south glazing terminates in an open
// sloped lattice above the flat landing deck. The north service wing
// steps down behind it. Origins and evidence are in the asset manifest.
import { readFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { Color, Vector2, Vector3, ShapeUtils } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';

const id = 'ferrum-tower', podium = 19;
const { pts } = decodeChunk(readFileSync('public/chunks/c_1_-1.bin')).buildings[329];
if (pts.length !== 36 || Math.abs(pts[0]-556.6) > .01) throw Error('Check Suha-dong podium');
const base = Array.from({length:18}, (_,i) => [
  Math.round(pts[i*2]*10)/10-525, Math.round(pts[i*2+1]*10)/10+72
]);
const south = [[-15.2,4.4],[30.2,4.4],[30.9,30],[-19.8,27.4]];
const north = [[-6.6,-.3],[-6.6,-11.9],[-.4,-11.9],[4.4,-22.2],[30.4,-17],
  [29.8,-11.8],[30.2,4.4],[1,4.4],[1,-.3]];
const stair = [[-3,-11.1],[8,-11.1],[8,-1.2],[-3,-1.2]];
const steel = 0, glass = 1, lit = 2;
const batches = ['steel','glass','warm-windows'].map(name => ({name,pos:[],norm:[],rgb:[],idx:[]}));
let seed = 329;
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const palette = new Map();
function colour(hex) {
  if (!palette.has(hex)) palette.set(hex,new Color(hex).toArray());
  return palette.get(hex);
}
function quad(a,b,c,d,tint,mat=steel,top=tint) {
  const {pos,norm,rgb,idx} = batches[mat], k = pos.length/3;
  const n = new Vector3(...b).sub(new Vector3(...a)).cross(
    new Vector3(...c).sub(new Vector3(...a))).normalize().toArray();
  for (const pt of [a,b,c,d]) {
    pos.push(...pt);
    norm.push(...n);
    rgb.push(...colour(pt===b || pt===c ? top : tint));
  }
  idx.push(k,k+1,k+2,k,k+2,k+3);
}
function cap(poly,y,tint) {
  const {pos,norm,rgb,idx} = batches[steel], k = pos.length/3;
  for (const [x,z] of poly) {
    pos.push(x,y,z);
    norm.push(0,1,0);
    rgb.push(...colour(tint));
  }
  for (const [a,b,c] of ShapeUtils.triangulateShape(poly.map(v=>new Vector2(...v)),[]))
    idx.push(k+a,k+c,k+b);
}
// A sloping strip has two independent sill heights. These are also used
// for the visible switchbacks inside the paler glazed stair bay.
function side([x,z],[u,v]) {
  const w = Math.hypot(u-x,v-z), dx=(u-x)/w, dz=(v-z)/w;
  const p = (s,y,d) => [x+s*dx+dz*d,y,z+s*dz-dx*d];
  function panel(y,h,d,tint,mat=steel,a=0,b=w,top=tint,rise=0) {
    quad(p(a,y,d),p(a,h,d),p(b,h+rise,d),p(b,y+rise,d),tint,mat,top);
  }
  function blade(a,b,y,h,i,o,tint) {
    panel(y,h,o,tint,steel,a,b);
    quad(p(a,y,i),p(a,h,i),p(a,h,o),p(a,y,o),tint);
    quad(p(b,y,o),p(b,h,o),p(b,h,i),p(b,y,i),tint);
    quad(p(a,h,i),p(b,h,i),p(b,h,o),p(a,h,o),tint);
    quad(p(a,y,o),p(b,y,o),p(b,y,i),p(a,y,i),tint);
  }
  return {w,p,panel,blade};
}
function walls(poly,draw) {
  poly.forEach((a,i) => draw(side(a,poly[(i+1)%poly.length]),i));
}

// The local shops, awnings and doors in the existing street mesh remain
// exposed. Recessed windows and narrow stainless-steel fins begin above.
walls(base,({w,panel,blade},i)=>{
  panel(4.8,podium,.16,'#1a3041',glass);
  if (w<.7) return;
  const n=Math.max(1,Math.round(w/1.59)), pitch=w/n;
  for(let j=0;j<3;j++) {
    const y=4.8+4.6*j;
    panel(y+.1,y+3.87,.21,'#2e4c61',glass,0,w,'#668899');
    panel(y+3.9,y+4.38,.24,'#2a3945');
    panel(y+4.38,y+4.6,.29,'#adbcc1');
    for(let b=0;b<n;b+=2) if (random()<.37)
      panel(y+.44,y+3.3,.28,'#a4997e',lit,b*pitch+.11,Math.min(w,(b+2)*pitch)-.11);
  }
  for (let b=0;b<n;b++) {
    const x=b*pitch;
    if (i<3 && b%3===0) blade(x,x+.18,4.8,18.7,.15,.54,'#afbdc0');
    else panel(4.8,18.7,.36,'#677f8b',steel,x,x+.105);
  }
  panel(18.64,19,.24,'#c2d2d5');
});

// The tower backs onto a lighter north service block. The long common
// wall is internal, so only cap the exposed west section below 115 m.
const seam = 1-south[0][0];
function curtain({w,panel,blade},rear,stairwell) {
  const n=Math.max(1,Math.round(w/1.49)), pitch=w/n;
  const hi=rear?115:119;
  panel(19,hi,0,rear?'#3d7083':'#193455',glass);
  for (let row=0;row<(rear?23:24);row++) {
    const y=19+4.1*row;
    const [lo,up] = rear ? ['#407286','#76aab8'] : ['#25486a','#497093'];
    panel(y+.08,y+3.04,.02,lo,glass,0,w,up);
    panel(y+3.06,y+3.96,.025,rear?'#325a6b':'#203d59',glass);
    panel(y+3.98,y+4.1,.067,rear?'#8cafbd':'#587189');
    panel(y+2.35,y+2.43,.057,rear?'#385a69':'#1b334c');
    if (stairwell) {
      // Circulation is visible in the clear corner bay.
      const a=.19, b=w-.19;
      panel(y+.18,y+.58,.09,'#9fb8bd',steel,a,b,'#809fa6',2.95);
      panel(y+.24,y+.38,.11,'#bad1d4',steel,a,b,'#bed3d8',2.95);
      if (row%2===0) panel(y+3.35,y+3.56,.12,'#a2b9bf',lit,0,w*.44);
    } else {
      for (let col=0;col<n;) {
        const next=Math.min(n,col+1+Math.floor(random()*4));
        const r=random(), l=col*pitch+.08, end=next*pitch-.08;
        if (r<.21) panel(y+.24,y+(random()>.36?2.97:2.2),.076,
          r<.08?'#76838a':'#496984',lit,l,end);
        else if (r<.56) panel(y+.12,y+2.25,.07,
          rear?'#598090':'#395875',glass,l,end,rear?'#759eae':'#557792');
        col=next;
      }
    }
  }
  for (let i=0;i<n;i++) {
    const x=pitch*i, tint=rear?'#436777':'#19334b';
    panel(19,hi,.115,tint,steel,x,x+.087);
    if (!(i%4)) blade(x,x+.099,19,hi,.08,.19,rear?'#7d9fae':'#3d5d73');
  }
  panel(hi-.37,hi,.06,rear?'#98b8bf':'#537284');
}
walls(south,(f,i)=>{
  if (i!==0) return curtain(f,false,false);
  curtain(side(south[0],[1,4.4]),false,false);
  f.panel(115,119,0,'#315674',glass,seam,f.w);
  f.panel(118.64,119,.06,'#537284',steel,seam,f.w);
});
walls(north,(f,i)=>{
  if(i!==6) curtain(f,true,i===0);
});
cap(south,119,'#7f919e');
cap(north,115,'#8299a0');
walls(stair,({panel,w})=>{
  panel(115,121,0,'#456379',glass);
  for(let j=0;j<10;j++) panel(115.6+j*.49,115.78+j*.49,.08,'#91a8af',steel,.24,w-.24);
  panel(120.68,121,.07,'#d5dfe0');
});
cap(stair,121,'#b2bfc5');

// The grille at the top has real openings. Vertical members rise to
// different heights and the transverse framing follows the crest.
const crest = [124.6,119.9,120.3,128];
walls(south,({w,p,panel},i)=>{
  const a=crest[i], b=crest[(i+1)%4], n=Math.ceil(w/1.65);
  const at=x=>a+(b-a)*x/w;
  for (let j=0;j<n;j++) {
    const x=j*w/n, r=x+.2;
    panel(119,at(x),0,'#243b52',steel,x,r);
    panel(119,at(x),-.22,'#546478',steel,r,x);
    quad(p(x,119,-.22),p(x,at(x),-.22),p(x,at(x),0),p(x,119,0),'#8093a4');
    quad(p(r,119,0),p(r,at(x),0),p(r,at(x),-.22),p(r,119,-.22),'#566d82');
  }
  for (let j=0;j<=6;j++) {
    const u=119.03+(a-119.34)*j/6, v=119.03+(b-119.34)*j/6;
    panel(u,u+.31,.035,'#243b59',steel,0,w,'#344d63',v-u);
    panel(v,v+.31,-.27,'#344b5b',steel,w,0,'#394b5a',u-v);
    quad(p(0,u+.31,-.27),p(w,v+.31,-.27),p(w,v+.31,.035),p(0,u+.31,.035),'#8b9fab');
    if(j===6) continue;
    for(let k=1;k<n;k+=2) {
      const x=k*w/n;
      if(at(x)>122 && random()<.74) {
        const y=u+(v-u)*x/w;
        panel(y+.03,y+.265,.06,'#b9b28f',lit,x,x+.17);
      }
    }
  }
});

// Low raised ribs on the roof screens match the repeated east-west
// bay rhythm in the aerial view. Keep the landing area flat to within
// 18 centimetres so the deck remains usable by players.
function ribbedBay(x,z,w,d,y,count) {
  cap([[x,z],[x+w,z],[x+w,z+d],[x,z+d]],y+.035,'#3f525c');
  for (let j=0;j<count;j++) {
    const a=x+w/count*(j+.12), b=a+w/count*.62;
    const frame=side([b,z+d],[b,z]);
    frame.blade(0,d,y+.04,y+.18,0,b-a,j%4===2?'#9daeb6':'#8197a0');
    frame.panel(y+.04,y+.18,b-a,'#5b6e79',steel,d,0);
  }
}
ribbedBay(-2.6,6,15,19.7,119,11);
ribbedBay(13.4,6,15,21,119,11);
ribbedBay(11,-15,15,15.5,115,11);
ribbedBay(-2,-10.2,8,6.5,121,12);
// Paved inspection route and flush service grilles by the lift core.
for(let j=0;j<8;j++) {
  const z=6+j*2.35;
  cap([[-6,z],[-3.6,z],[-3.6,z+2.29],[-6,z+2.29]],119.05,'#a3afb5');
}
for (let j=0;j<3;j++) {
  const x=-12+j*1.8;
  ribbedBay(x,7,1.5,5,119,6);
}

const doc=new Document(), buffer=doc.createBuffer(), scene=doc.createScene();
doc.createExtension(KHRMeshQuantization).setRequired(true);
const attr=(a,type='VEC3')=>doc.createAccessor().setBuffer(buffer).setType(type).setArray(a);
const scale=200;
for (const [i,{name,pos,norm,rgb,idx}] of batches.entries()) {
  const mat=doc.createMaterial(name).setRoughnessFactor(i===glass ? .26 : .54).setMetallicFactor(i===glass ? .21 : .11);
  if (i===lit) mat.setEmissiveFactor([.55,.44,.29]);
  if (pos.some(v=>!(Math.abs(v*scale)<32767)) || pos.length/3>65535) throw Error('quantization overflow');
  const primitive=doc.createPrimitive().setMaterial(mat)
    .setIndices(attr(new Uint16Array(idx),'SCALAR'))
    .setAttribute('POSITION',attr(Int16Array.from(pos,v=>Math.round(v*scale))))
    .setAttribute('NORMAL',attr(Int8Array.from(norm,v=>Math.round(v*127))).setNormalized(true))
    .setAttribute('COLOR_0',attr(Uint8Array.from(rgb,v=>Math.round(v*255))).setNormalized(true));
  scene.addChild(doc.createNode(id+'-'+name).setScale([1/scale,1/scale,1/scale])
    .setMesh(doc.createMesh().addPrimitive(primitive)));
}
await new NodeIO().registerExtensions([KHRMeshQuantization]).write('public/models/heroes/'+id+'.glb',doc);
console.log(id,batches.map(b=>b.idx.length/3).join(' + '),'triangles');
