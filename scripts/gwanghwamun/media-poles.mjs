// Run after gen_streets.py gangnam and apply_streets_meta.py. The 18
// places come from gangnam.poles in data/gwanghwamun/streets.json (x and z
// from the anchor, height of the top) and are written to the collision
// boxes too. They are estimates: 1.2 m behind the kerb of the game, in the
// row of trees and lamps, clear of the yellow guide strip (2.2 to 2.5 m),
// of the nearest trees and lamps, and of the side street at pole 13. Dimensions,
// original graphics and hardware are estimates from the 2022 photos:
// https://www.veaminteractive.com/portfolio-collections/works/202205-g-light
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import { Vector3 } from 'three';
import { readFileSync, writeFileSync, rmSync } from 'node:fs';

const data = file => JSON.parse(readFileSync(file));
const metaFile = 'public/data/landmarks-meta.json', metaText = readFileSync(metaFile,'utf8');
const site = JSON.parse(metaText).meta.find(m=>m.id==='gangnam-street');
const { pole_h: height, poles } = data('data/gwanghwamun/streets.json').gangnam;
const before = JSON.stringify(site.coll), cm = v => Math.round(v*100)/100;
site.coll = poles.map(([x,z,top])=>[cm(x-.8),cm(x+.8),cm(z-.8),cm(z+.8),top]);
// Only these boxes change. The rest of the file stays as it is written.
if (before !== JSON.stringify(site.coll)) {
  const at = metaText.indexOf(before);
  if (at < 0 || metaText.indexOf(before,at+1) > 0) throw new Error('collision boxes not found once in '+metaFile);
  writeFileSync(metaFile,metaText.replace(before,()=>JSON.stringify(site.coll)));
}
const doc = new Document(), scene = doc.createScene(), buffer = doc.createBuffer();
const body = [], led = [];
// Local +Z faces the road. Winding makes the right edge of a display +U
// when viewed from outside. UV origin is the bottom left, independent of DEM.
for (const [i,box] of site.coll.entries()) {
  const [x0,x1,z0,z1,top] = box;
  const x = (x0+x1)/2, z = (z0+z1)/2, y = top-height;
  // Square to the row on this side: poles across the road are not exactly opposite.
  const from = poles[i<2 ? i : i-2], to = poles[i>15 ? i : i+2], side = i%2 ? -1 : 1;
  const angle = Math.atan2(side*(from[1]-to[1]),side*(to[0]-from[0]));
  const s=Math.sin(angle), c=Math.cos(angle);
  const pt=(u,v,h)=>[x+c*u+s*v, y+h, z-s*u+c*v];
  const face=(dest,color,...p)=>dest.push({color, p:p.map(a=>pt(...a))});
  const graphite=0x626973, frame=0x252a32, aluminium=0x939ba4;
  // Octagonal service plinth with clipped corners, then a flared neck.
  function ring(w,d,h,b=.045) {
    return [[w-b,d],[-w+b,d],[-w,d-b],[-w,-d+b],[-w+b,-d],[w-b,-d],[w,-d+b],[w,d-b]].map(([u,v])=>[u,v,h]);
  }
  function join(a,b,color) {
    for(let k=0;k<a.length;k++){
      const j=(k+1)%a.length;
      face(body,color,a[j],a[k],b[k],b[j]);
    }
  }
  function plate(w,d,lo,hi,color) {
    face(body,color,[-w,-d,lo],[w,-d,lo],[w,-d,hi],[-w,-d,hi]);
  }
  const foot = ring(.455,.376,.083);
  join(ring(.47,.39,-.32),foot,frame);
  const base=ring(.414,.34,.105);
  join(foot,base,aluminium);
  const waist=ring(.414,.34,1.77);
  join(base,waist,graphite);
  // A recessed vent on the street side. Kiosk glazing faces the footway.
  // Back panel hinges and folded louvres, proud of the metal cladding.
  for (let k=0;k<9;k++) {
    const h=.28+k*.038;
    face(body,frame,[-.29,.36,h],[.29,.36,h],[.29,.345,h+.025],[-.29,.345,h+.025]);
  }
  for(const h of [.23,1.48]) {
    face(body,aluminium,[.309,.35,h],[.346,.35,h],[.346,.35,h+.105],[.309,.35,h+.105]);
  }
  plate(.354,.352,.79,1.67,frame);
  face(led,0xe1efff,[.315,-.36,.856],[-.315,-.36,.856],[-.315,-.36,1.616],[.315,-.36,1.616]);
  for (const side of [-1,1]) {
    const u = side*.416;
    face(led,0x719abb,[u,.24,.12],[u,.26,.12],[u,.26,1.76],[u,.24,1.76]);
  }
  // The triangular mast has a narrower face towards traffic. Each edge
  // has a small bevel for the catchlight and a separate LED bezel.
  const profile=[ [.744,.46],[-.744,.46],[-.772,.404],[-.034,-.862],[.034,-.862],[.772,.404] ];
  const rim=(h,scale=1)=>profile.map(([u,v])=>[u*scale,v*scale,h]);
  const throat=ring(.448,.36,1.91);
  join(waist,throat,graphite);
  const lip=ring(.79,.48,2.43,.07);
  join(throat,lip,graphite);
  join(lip,ring(.79,.48,2.47,.07),aluminium);
  // Close both overhangs at the change of section.
  for (const [poly,up] of [[ring(.79,.48,2.47,.07),true],[rim(2.46),false],[rim(height),true]]) {
    for (let k=0;k<poly.length;k++){
      const a=poly[k], b=poly[(k+1)%poly.length];
      face(body,graphite,[0,0,a[2]],up?b:a,up?a:b);
    }
  }
  join(rim(2.46),rim(height-.11),frame);
  join(rim(height-.11),rim(height),graphite);
  for (const k of [0,2,4]) {
    const [a,b]=profile[k], [u,v]=profile[k+1];
    const point=(f,h)=>[(a+(u-a)*f)*1.026,(b+(v-b)*f)*1.026,h];
    face(led,[0x478fee,0x799bfa,0xd38bef][k/2],point(.974,2.53),point(.026,2.53),point(.026,height-.19),point(.974,height-.19));
  }
}

for (const [faces,name,glow] of [[body,'Street_Stone',false],[led,'Street_Glow_Emissive',true]]) {
  const mat=doc.createMaterial(name).setMetallicFactor(glow ? .03 : .36).setRoughnessFactor(glow ? .34 : .43).setDoubleSided(true);
  if (glow) mat.setEmissiveFactor([1,.94,.86]);
  const position=[], normal=[], color=[], uv=[], indices=[];
  for(const {color:rgb,p} of faces){
    const o=position.length/3;
    const [a,b,c]=p.map(v=>new Vector3(...v));
    const n=b.sub(a).cross(c.sub(a)).normalize();
    for(const [j,q] of p.entries()){
      position.push(...q); normal.push(...n.toArray());
      for(const shift of [16,8,0]) color.push(((rgb>>shift&255)/255)**2.2);
      uv.push(j===1||j===2?1:0,j>1?1:0);
    }
    indices.push(o,o+1,o+2);
    if(p.length===4)indices.push(o,o+2,o+3);
  }
  const attr=(values,type)=>doc.createAccessor().setType(type).setArray(values).setBuffer(buffer);
  const prim=doc.createPrimitive().setMaterial(mat).setIndices(attr(new Uint16Array(indices),'SCALAR'));
  for (const [key,values] of [['POSITION',position],['NORMAL',normal],['COLOR_0',color],['TEXCOORD_0',uv]])
    prim.setAttribute(key,attr(new Float32Array(values),key==='TEXCOORD_0'?'VEC2':'VEC3'));
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)));
}
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder': MeshoptEncoder});
if (process.argv[2]) await io.write(process.argv[2],doc);
await MeshoptEncoder.ready;
await doc.transform(meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:16}));
rmSync('public/'+site.glb,{force:true});
await io.write('public/'+site.glb,doc);
