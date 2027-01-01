// Urban Hive, Sinnonhyeon Exit 3. Archium, photos by Youngchae Park,
// https://www.archium.co.kr/portfolio-1/어반하이브 and Seoul Institute
// https://data.si.re.kr/node/56092. The offset, hole pitch, reveals, materials
// and lights are visual estimates. The existing terrain and shop walls stay.
// node scripts/gen-urban-hive.mjs then watermark only the resulting GLB.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization, KHRTextureTransform } from '@gltf-transform/extensions';
import sharp from 'sharp';
import { decodeChunk } from '../src/chunk-decode.js';

const { buildings } = decodeChunk(readFileSync('public/chunks/c_8_13.bin'));
const { pts, h } = buildings[398];
assert.equal(h,69.2);
const xy = Array.from({ length:6 }, (_,i)=>[pts[2*i],pts[2*i+1]]);
assert.deepEqual(xy.flat().map(v=>Math.round(v*10)), [
  41454,68392,41229,68479,41144,68256,41200,68234,41367,68169,41392,68234,
]);
const mean = k => xy.reduce((a,p)=>a+p[k],0)/xy.length;
const cx = mean(0), cz = mean(1);
const { sin, cos, PI, abs, min, max, floor, hypot, round } = Math;
const clamp = v => min(1,max(0,v));
const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene();
doc.createExtension(KHRMeshQuantization).setRequired(true);
const transform=doc.createExtension(KHRTextureTransform).setRequired(true);
doc.getRoot().setDefaultScene(scene);
sharp.concurrency(1);

// The top openings clear the roof edge. Exposed concrete and insulated
// glass are separate layers. Offset every second row by half a bay so the
// two half openings also meet around the corner.
const rows = 54, base = 55, cols = 16, top = 70.55, pitch = 1.328, bay = 1.54;
// Corner returns grow by roughly sqrt(2). Even the mitre must fit
// inside the 35 cm player clearance on the existing collision outline.
const face = .218, back = .114, pane = .038, radius = .521;
const row = y => (top-y)/pitch;
function noise(a,b) {
  let n = Math.imul(a,1664525) ^ Math.imul(b,1013904223);
  n = Math.imul(n^(n>>>16), 0x7feb352d);
  return ((n^(n>>>15))>>>0)/4294967296;
}
async function texture(name,w,h,paint) {
  const data = Buffer.alloc(w*h*4);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const [r,g,b,a=255] = paint(x,y);
    data.set([r,g,b,a].map(t=>round(255*clamp(t/255))),4*(x+y*w));
  }
  const image = await sharp(data,{raw:{width:w,height:h,channels:4}})
    .png({palette:true,colours:80,dither:0,effort:7}).toBuffer();
  return doc.createTexture(name).setMimeType('image/png').setImage(image);
}
const mask = await texture('Cast concrete',256,256,(x,y)=>{
  const u=(x+.5)/64, v=(y+.5)/64;
  const dx=(u-Math.floor(u)-.5)*bay, dy=(v-Math.floor(v)-.5)*pitch;
  const dist=hypot(floor(v)%2 ? abs(dx)-bay*.5 : dx,dy);
  const edge=clamp((dist-radius)*44+.5);
  const fleck=4*noise(x,y)+2*noise(x>>3,y>>3)+4*noise(x>>5,y>>5)-5;
  const tie=hypot((x%32)-3,(y%32)-1)<.9;
  const bevel=clamp(1-abs(dist-radius-.016)/.03);
  const pigment=218+fleck*1.2-bevel*(9+28*dy)-18*tie;
  // Tinted transparent texels keep the silhouette legible in the last mips.
  const k=.43+.57*clamp((dist-radius+.075)/.075);
  return [pigment*k,(pigment-2)*k,(pigment-7)*k,4+251*edge];
});
function window(x,y,light) {
  if(y>=488) {
    // Timber and ceiling strips inside the open triangular cuts.
    if (y>505) return light ? [0,0,0] : [245,245,245];
    const s=noise(x>>2,3)*28+sin(.8*x+y*.08)*3;
    const k=x%16 ? 1:.58;
    if(light) return [143*k+s,72*k+s*.55,26*k];
    return [(144+s)*k,(90+s*.81)*k,(50+s*.65)*k];
  }
  const level=floor(y/28), t=y%28, x0=x>>3;
  const bayLight=noise(x0,level), zone=noise(x0>>2,level);
  const under=level>14;
  const mullion=x%8<.65;
  const slab=t<4;
  if(light) {
    if(slab || mullion) return [5,6,8];
    const k=(under ? 1.09 : .58+zone*.58)*(.88+.18*bayLight)*(bayLight<.13 ? .18 : 1)
      * (t>20 ? .58 : 1)*(t===7 ? 1.35:1);
    return (under?[255,198,118]:zone>.72?[244,230,206]:[200,226,248]).map(v=>v*k);
  }
  if(slab) return t===2?[120,129,129]:[48,53,55];
  if(mullion) return [118,133,136];
  const tint=bayLight*24+zone*14+sin(x*.15)*4+10*(t/28);
  const k=(.58+.36*(1-y/488))*(1-.34*(t>20));
  return [(37+tint)*k,(59+tint)*k,(62+tint)*k];
}
const daylight = await texture('Low-E panes',256,512,(x,y)=>window(x/2,y,false));
const lamps = await texture('Room lights',128,512,(x,y)=>window(x,y,true));
// Atlas top: bounce on each sleeve. Bottom: indirect light extending
// from the low lobby up the screen, separate from the tiled mask.
const spillMap = await texture('Soffit and lobby',16,128,(x,y)=>{
  if (y<64) {
    const amber=clamp((y-43)/14), t=x/15;
    return [(24+179*amber)*t,(28+120*amber)*t,(31+31*amber)*t];
  }
  const k=clamp((y-112)/12)**1.6*(.82+.18*sin(PI*x/6)**2);
  return [115*k,82*k,59*k];
});

function batch(name,roughness) {
  const material=doc.createMaterial(name).setRoughnessFactor(roughness).setMetallicFactor(.02);
  return {name,material,pos:[],norm:[],uv:[],rgb:[],idx:[]};
}
const stone=batch('UrbanHive_Concrete',.86), glass=batch('UrbanHive_Glass_Glow',.24);
const lining=batch('UrbanHive_Soffit_Glow',.78);
stone.material.setBaseColorTexture(mask).setAlphaMode('MASK').setAlphaCutoff(.47);
stone.material.setEmissiveTexture(spillMap).setEmissiveFactor([1,1,1]).setExtras({receiveShadow:true});
glass.material.setBaseColorTexture(daylight).setEmissiveTexture(lamps).setEmissiveFactor([1,1,1]);
lining.material.setEmissiveTexture(spillMap).setEmissiveFactor([1,1,1]).setExtras({receiveShadow:true});
for(const [b,start] of [[lining,.5],[stone,64.5]]) {
  b.material.getEmissiveTextureInfo().setExtension('KHR_texture_transform',
    transform.createTransform().setScale([1,63/128]).setOffset([0,start/128]));
}
function vertex(b,p,n,uv,tint) {
  b.pos.push(...p); b.norm.push(...n); b.uv.push(...uv);
  b.rgb.push(...(Array.isArray(tint)?tint:[tint,tint,tint]));
}
function surface(b,verts,n,uv,tint) {
  const a=b.pos.length/3;
  for(const [i,p] of verts.entries()) vertex(b,p,n,uv[i],tint);
  for(let i=2;i<verts.length;i++) b.idx.push(a,a+i-1,a+i);
}

// Clip a convex strip around a door or a pre-existing sign. The real
// first floor opens to the street. No extra lobby or colliding annex.
const rect=(l,r,t,b)=>[[l,t],[r,t],[r,b],[l,b]];
function split(poly,a,b,sign) {
  const d=p=>sign*((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]));
  const out=[];
  for(let i=0;i<poly.length;i++) {
    const p=poly[i], q=poly[(i+1)%poly.length], u=d(p), v=d(q);
    if(u>=-1e-8) out.push(p);
    if(u>1e-8 && v< -1e-8 || u< -1e-8 && v>1e-8)
      out.push(p.map((x,j)=>x+(q[j]-x)*u/(u-v)));
  }
  return out;
}
function intersect(poly,cut) {
  for(let j=0;j<cut.length;j++) poly=split(poly,cut[j],cut[(j+1)%cut.length],1);
  return poly;
}
function carve(polys,cuts) {
  for(const cut of cuts) {
    const out=[];
    for(let poly of polys) {
      if(intersect(poly,cut).length<3){out.push(poly);continue;}
      for(let i=0;i<cut.length && poly.length>=3;i++) {
        const a=cut[i], b=cut[(i+1)%cut.length], outer=split(poly,a,b,-1);
        if(outer.length>=3) out.push(outer);
        poly=split(poly,a,b,1);
      }
    }
    polys=out;
  }
  return polys;
}
const corners = [1,0,4,2].map(id=>[xy[id][0]-cx,xy[id][1]-cz]);
const sides = corners.map(([x,z],i)=>{
  const [X,Z]=corners[(i+1)%4], length=hypot(X-x,Z-z);
  const tx=(X-x)/length, tz=(Z-z)/length;
  return {x,z,tx,tz,nx:-tz,nz:tx,length};
});
function joint(p,q) {
  const k=1/(1+p.nx*q.nx+p.nz*q.nz);
  p.mx=(p.nx+q.nx)*k; p.mz=(p.nz+q.nz)*k;
}
sides.forEach((s,i)=>joint(s,sides[(i+3)%4]));
function closeTo(p,cuts,r) {
  return cuts.some(cut=>intersect([p],cut).length || cut.some(([x,y],i)=>{
    const next=cut[(i+1)%cut.length];
    const dx=(next[0]-x)*bay, dy=(next[1]-y)*pitch;
    const u=(p[0]-x)*bay, v=(p[1]-y)*pitch;
    const t=clamp((dx*u+dy*v)/(dx*dx+dy*dy));
    return hypot(u-dx*t,v-dy*t)<r;
  }));
}
const screen=rect(0,cols,0,rows);
const plain=[.02,.002];
const spill=(amount,t)=>[amount,clamp((t-30)/24)];
let openings=0;
for(const [side,p] of sides.entries()) {
  const q=sides[(side+1)%4], normal=[p.nx,0,p.nz];
  function xyz([s,t],d) {
    const a=s/cols,b=1-a;
    return [(p.x+d*p.mx)*b+(q.x+d*q.mx)*a,top-pitch*t,(p.z+d*p.mz)*b+(q.z+d*q.mz)*a];
  }
  function plane(b,polys,d,texture,tint) {
    for(const poly of polys) {
      const points=poly.slice().reverse();
      surface(b,points.map(a=>xyz(a,d)),normal,points.map(texture),tint);
    }
  }
  const south=side===0, west=side===3;
  const portals=west ? [[[0,42.5],[6.25,base],[0,base]]] : south ? [
    [[7,48.5],[10.25,base],[3.75,base]],[[16,46.5],[16,base],[11.75,base]],
  ] : [];
  // The packed shop signs sit 2 to 16 cm off the original glass. Allow for
  // the mitre, terrain grade, compressed vertices and both sign budgets.
  const slots=south ? [
    rect(-1,17,row(3.84),row(2.64)),rect(-1,11.04,row(7.15),row(5.83)),
    // The slim vertical board moves between the low and high sign budgets.
    rect(5.26,5.8,row(5.83),row(3.93)),rect(12.87,13.61,row(7.6),row(3.93)),
  ] : west ? [rect(4.5,10.5,51,52)] : [];
  const cuts=[...portals,...slots], skin=carve([screen],cuts);
  const tile=([s,t])=>[s/4,t/4];
  // Finish into the original lettering, never over it. The deep recess
  // returns to a flush skin behind the existing rails. This also closes
  // the empty slot when fewer sign glyphs load on a phone.
  const openingsAtSigns=slots.map(slot=>intersect(screen,slot));
  const rails=carve(openingsAtSigns,portals);
  plane(glass,openingsAtSigns,.007,([s,t])=>[s/16+side*.25,(t-row(68.76))*.885/52],.9);
  plane(stone,rails,.012,tile,.98);
  plane(stone,skin,face,tile,1);
  // A second pierced surface shades the inner wall and narrows the
  // sightline on the upper floors without modelling every window barrel.
  plane(stone,skin,back,tile,.39);
  // At the west storefront the paving falls below the last perforation.
  // A stone sill and the inside glazing follow through to below street grade.
  plane(stone,carve([rect(0,cols,rows,base)],portals),face,()=>plain,.74);
  const windows=carve([rect(0,cols,row(68.76),base)],slots);
  plane(glass,windows,pane,([s,t])=>[s/16+side*.25,(t-row(68.76))*.885/52],1);

  // Return the reveal along each real boundary, not the internal clipping
  // seams. Along the roof the same strip becomes a coping.
  for(const region of skin) for(let i=0;i<region.length;i++) {
    const a=region[i], b=region[(i+1)%region.length];
    const du=(b[0]-a[0])*bay, dv=(b[1]-a[1])*pitch, l=hypot(du,dv);
    if(l<.001) continue;
    const mid=[(a[0]+b[0])/2+.001*dv/l,(a[1]+b[1])/2-.001*du/l];
    if (mid[1]>=0 && !closeTo(mid,cuts,0)) continue;
    const n=[p.tx*dv/l,du/l,p.tz*dv/l], cap=mid[1]<0;
    const end=cap?-.15:.012;
    const points=[xyz(a,face),xyz(b,face),xyz(b,end),xyz(a,end)];
    if(cap) surface(stone,points,n,points.map(()=>plain),.9);
    else surface(lining,points,n,[spill(.4,a[1]),spill(.4,b[1]),spill(.65,b[1]),spill(.65,a[1])],.52);
  }

  // Model the inner cylinders at pavement level, the two open rows of
  // parapet, and the corners. Share vertices around each barrel. The
  // mask remains circular even when the inset uses fewer segments.
  for(let j=0;j<rows;j++) {
    for(let s=j%2?0:.5;s<=cols;s++) {
      const t=j+.5, rim=s===0 || s===cols;
      if(j>0 && j<((west||south)?44:53) && !rim) continue;
      if(closeTo([s,t],cuts,.54)) continue;
      const steps=rim?6:12, start=rim?(s===0?-PI/2:PI/2):0;
      const a=lining.pos.length/3;
      for(let k=0;k<(rim?steps+1:steps);k++) {
        const angle=start+2*PI*k/12, dx=cos(angle), dy=sin(angle);
        const n=[-p.tx*dx,-dy,-p.tz*dx];
        for(const d of [face,pane+.005]) {
          const r=d===face?radius+.004:radius-.01;
          const xyz0=xyz([s+dx*r/(p.length+2*d)*cols,t-dy*r/pitch],d);
          const gain=(d===face ? .95 : .46)*(.82-.16*dy);
          vertex(lining,xyz0,n,spill((d===face ? .54 : .96)*(.8-.13*dy),t),gain);
        }
      }
      for(let k=0;k<steps;k++) {
        const m=a+2*k, o=rim?m+2:a+2*((k+1)%steps);
        lining.idx.push(m,o,o+1,m,o+1,m+1);
      }
      openings++;
    }
  }

  // Bronze returns and a sheltered timber wall flank the existing
  // storefronts. Leave gaps for the active first and second floor signs.
  function clipped(shape) {
    return carve(portals.map(poly=>intersect(poly,shape)).filter(poly=>poly.length>=3),slots);
  }
  const wood=west?rect(0,2.15,40,base):rect(14,16,43,base);
  const inset=clipped(wood);
  plane(glass,inset,.071,([s,t])=>[s*.46,(490+t*.21)/512],1);
  for(let i=0;i<6;i++) {
    const x=west ? .27+.304*i : 14.16+.31*i;
    const trim=clipped(rect(x-.009,x+.009,40,base));
    plane(stone,trim,.08,()=>plain,.07);
  }
  for(let j=west?3:1;j<(south?14:cols);j++) {
    const post=clipped(rect(j-.041,j+.041,39,base));
    plane(stone,post,.09,()=>plain,.13);
    plane(stone,clipped(rect(j-.012,j+.012,39,base)),.098,()=>plain,.5);
  }
  for(const y of [1.2,3.97,7.86,11.75]) {
    plane(stone,clipped(rect(west?2.15:0,south?14:16,row(y+.09),row(y-.09))),.118,()=>plain,.085);
    plane(lining,clipped(rect(west?2.15:0,south?14:16,row(y+.015),row(y-.01))),.127,()=>spill(.95,54),.6);
  }
}


// Signed millimetre-scale positions keep the buffers small without an
// extra decoder. Texture transforms retain the tiled cutout and mipmaps.
function mesh({name,material,pos,norm,uv,rgb,idx}) {
  const scale=850, center=34;
  const packed=pos.map((v,i)=>round(scale*(v-(i%3===1?center:0))));
  assert.ok(pos.length/3<65536 && packed.every(v=>abs(v)<32767));
  const [su,sv]=material===stone.material ? [4,14] : material===glass.material ? [8,1] : [1,1];
  const coords=uv.map((v,i)=>round(v*65535/(i%2===1?sv:su)));
  assert.ok(coords.every(v=>v>=0 && v<=65535));
  if(su!==1 || sv!==1) for(const info of [material.getBaseColorTextureInfo(),material.getEmissiveTextureInfo()]) {
    if(info && !(material===stone.material && info===material.getEmissiveTextureInfo()))
      info.setExtension('KHR_texture_transform',transform.createTransform().setScale([su,sv]));
  }
  const acc = (type,values)=>doc.createAccessor().setType(type).setArray(values).setBuffer(buffer);
  const prim=doc.createPrimitive().setMaterial(material)
    .setAttribute('POSITION',acc('VEC3',Int16Array.from(packed)))
    .setAttribute('NORMAL',acc('VEC3',Int8Array.from(norm,n=>round(127*n))).setNormalized(true))
    .setAttribute('TEXCOORD_0',acc('VEC2',Uint16Array.from(coords)).setNormalized(true))
    .setAttribute('COLOR_0',acc('VEC3',Uint8Array.from(rgb,c=>round(255*c))).setNormalized(true))
    .setIndices(acc('SCALAR',new Uint16Array(idx)));
  scene.addChild(doc.createNode(name).setScale([1/scale,1/scale,1/scale]).setTranslation([0,center,0])
    .setMesh(doc.createMesh(name).addPrimitive(prim)));
}
const batches=[stone,lining,glass], count=batches.reduce((n,b)=>n+b.idx.length/3,0);
assert.ok(count<13000 && openings>400);
batches.forEach(mesh);
await new NodeIO().registerExtensions([KHRMeshQuantization,KHRTextureTransform])
  .write('public/models/heroes/urban-hive.glb',doc);
console.log('Urban Hive, recessed openings',openings,'triangles',count);
