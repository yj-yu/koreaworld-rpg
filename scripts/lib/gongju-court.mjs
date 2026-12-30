import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { Document, NodeIO, VertexLayout } from '@gltf-transform/core';
import { weldPrimitive } from '@gltf-transform/functions';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { PNG } from 'pngjs';
import { markHeritageGlb } from './heritage-watermark.mjs';
import { hexToLinear } from './heritage-park-kit.mjs';
import { BESPOKE_DIR } from './bespoke-sites.mjs';
import { outward, toWorld } from './modern-kit.mjs';

// Local +Z faces the square. All walkable surfaces, including the ramp,
// are cut from this same list in Blender. Keep the survey pivot and yaw.
export const id = 'gongju-national-museum';
const yaw = -2.3518, c = Math.cos(yaw), s = Math.sin(yaw);
const round = n => +n.toFixed(7);
const world = (x,z) => [round(x*c+z*s),round(z*c-x*s)];
// Near the foot of the stairs. This is a relative correction, never an
// absolute altitude in a tile with no DEM. The two contours are stepped to follow the slope.
// All cells stay in 11,122 including its overlap with the adjacent tiles.
const toe = [[11820,122120,6],[11810,122120,1],
  [11810,122130,6],[11800,122130,1],[11800,122140,6]];
const square = [[11800,122120,-4],[11790,122130,-4],
  [11790,122120,-8],[11790,122110,-12],[11780,122130,-8],[11780,122120,-12]];
export const pads = [{nodes:[
  [11830,122120,0], ...toe, ...square,
  [11790,122140,5],
]}, {nodes:[
  [11770,122130,0],
  [11790,122100,-11],[11780,122110,-6],[11770,122120,-8],
]}, {needsDem:true,nodes:[
  [11790,122090,0],
  [11780,122100,8],[11770,122110,8],
  [11760,122120,5],
]}, {needsDem:true,nodes:[
  [11820,122130,0],
  [11810,122140,2],[11820,122150,7],[11820,122140,3],
  [11800,122150,14],[11790,122150,15],[11780,122140,1],
]}];
const walk = [];
function strip(l,r,a,b,h,k=h) {
  walk.push([l,r,a,b,h,k]);
}
function flight(l,r,a,n,h,rise) {
  for(let i=0;i<n;i++)strip(l,r,round(a+.4*i),round(a+.4*(i+1)),round(h-i*rise));
}
// Top landing, two stair flights, the broad middle landing and ramp on the right.
strip(-2.78,11.94,14,19.8,0);
strip(-2.78,8,19.8,22.5,0);
flight(-2.78,8,22.5,5,0,.16);
strip(-7.95,8,24.5,42.2,-.8);
flight(-7.95,8,42.2,7,-.8,.1675);
strip(8.3,11.7,19.8,30.2,0,-.8);
strip(8.3,11.7,30.2,31.2,-.8);
strip(8.3,11.7,31.2,45,-.8,-1.95);
const mat = Array.from({length:24},(_,i)=>{
  const a=i*Math.PI/12;
  return [round(13.5+4.25*Math.cos(a)),round(63.5+4.25*Math.sin(a))];
});
const lawn = {height:-3.085, grade:-.05657, center:63.35};
export const plan = {walk,mat,lawn};

export function access() {
  const plat = walk.map(([a,b,u,v,h,k])=>{
    const m=(k-h)/(v-u);
    // A rounded rotation of two adjoining edges must not leave a zero-width hole.
    const i=u-.00001, j=v+.00001;
    return {pts:[[a,i],[b,i],[b,j],[a,j]].map(p=>world(...p)),
      slope:[round(h-u*m),round(m*c),0,round(m*s)]};
  });
  plat.push({pts:mat.map(p=>world(...p)),slope:[round(lawn.height-lawn.center*lawn.grade),round(lawn.grade*c),0,round(lawn.grade*s)]});
  return {groundOffset:[-11.985906,-37.5033,-2.35], walkSlope:true,plat};
}

const root = path.resolve(import.meta.dirname,'../..');
const model = 'models/heroes/gongju-national-museum.glb';

// Per-strip roughness and metal; lower and upper emission in sRGB. The
// last two columns keep the interior light and the reflected sky distinct.
const palette = [
  [.85,.03,0x000000,0x000000], // stone
  [.26,.12,0x101a24,0x263541], // gallery
  [.29,.14,0x5c4637,0xb68b61], // smaller windows on the old wings
  [.31,.56,0x010306,0x10131a], // aluminium
  [.26,.19,0x372920,0xfbd095], // warm lobby
  [.38,.19,0x223042,0xc38654], // canopy
  [.42,.23,0x000000,0xce9448], // gilding
  [.51,.13,0xfad398,0xffefcd], // lamps
  [.85,.02,0x000000,0x855534], // pools and stone wash
  [.76,.04,0x0d1219,0x263142], // shaded granite
  [.72,.02,0x070808,0x3d3027], // guardian
  [.25,.13,0x14212c,0x496780], // reflection
  [.86,.01,0x000000,0x544638], // stair nosing
  [.31,.16,0x1a2529,0x94745d], // vision band
  [.43,.24,0x070909,0x5d777c], // aluminium close to lamps
  [.26,.16,0x2c251e,0xfde0bb], // upper light
];
function texture(doc,light) {
  const image = new PNG({width:palette.length*4,height:32});
  for(let y=0;y<32;y++) for(let x=0;x<image.width;x++){
    const [r,m,a,b]=palette[x>>2];
    const rgb=light?[16,8,0].map(k=>{
      const u=a>>k&255, v=b>>k&255;
      return Math.round(u+(v-u)*y/31);
    }):[255,Math.round(r*255),Math.round(m*255)];
    image.data.set([...rgb,255],(y*image.width+x)*4);
  }
  return doc.createTexture().setMimeType('image/png').setImage(PNG.sync.write(image));
}
function bakeCourt() {
  const work=fs.mkdtempSync(path.join(os.tmpdir(),'gongju-'));
  try {
    const script=path.join(root,'scripts/blender/gen_hero_gongju_national_museum.py');
    const source=path.join(work,'plan.json'), output=path.join(work,'surfaces.json');
    fs.writeFileSync(source,JSON.stringify(plan));
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1',
      '--python-exit-code','1','-P',script,'--',source,output],{stdio:'inherit'});
    return JSON.parse(fs.readFileSync(output,'utf8'));
  } finally { fs.rmSync(work,{recursive:true,force:true}); }
}
async function pack(raw) {
  const doc=new Document(), buf=doc.createBuffer();
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  const pos=[], norm=[], tint=[], uv=[], parts=[[],[]];
  const gold=hexToLinear('#a98a3c');
  const attr=(data,type,norm=false)=>doc.createAccessor().setBuffer(buf).setType(type).setArray(data).setNormalized(norm);
  function append({p,n,i,c,kind,shade,fine},base=false) {
    const offset=pos.length/3;
    for(let k=0;k<p.length/3;k++) {
      const rgb=base?c.slice(k*3,k*3+3):hexToLinear('#'+c[k]);
      const material=base && kind===0 && rgb.every((v,d)=>Math.abs(v-gold[d])<.001) ? 6 : kind;
      for(let d=0;d<3;d++) {
        pos.push(Math.round(p[3*k+d]*200));
        norm.push(Math.round(n[3*k+d]*127));
        tint.push(Math.round(rgb[d]*255));
      }
      const v=shade?.[k]??(material===6 ? .92 : .48);
      uv.push(Math.round(255*(material+.5)/palette.length),Math.round(255*(.5+31*v)/32));
    }
    for(let k=0;k<i.length;k+=3) {
      const a=i[k], b=i[k+1], c=i[k+2];
      let detail=fine;
      if(base || kind===3 || kind===14) {
        const span=d=>Math.max(p[3*a+d],p[3*b+d],p[3*c+d])-Math.min(p[3*a+d],p[3*b+d],p[3*c+d]);
        // Drop fine roof joints at distance but retain the solar panels.
        const [,width,length]=[span(0),span(1),span(2)].sort((a,b)=>a-b);
        detail=fine || length<1.62 || width<(base ? .67 : .33);
      }
      parts[+detail].push(a+offset,b+offset,c+offset);
    }
  }
  raw.buckets.forEach(({pos,norm,color,idx},kind)=>append({p:pos,n:norm,c:color,i:idx,kind},true));
  for(const layer of bakeCourt()) append(layer);
  if(pos.length/3>65534 || pos.some(v=>!Number.isFinite(v)||Math.abs(v)>32767)) throw Error('Gongju extent');
  const mat=doc.createMaterial(id+'_panel').setDoubleSided(true).setExtras({receiveShadow:true})
    .setEmissiveFactor([1,.98,.95]).setEmissiveTexture(texture(doc,true))
    .setMetallicRoughnessTexture(texture(doc,false));
  for(const info of [mat.getMetallicRoughnessTextureInfo(),mat.getEmissiveTextureInfo()])info.setMinFilter(9729);
  const prim=doc.createPrimitive().setMaterial(mat)
    .setAttribute('POSITION',attr(new Int16Array(pos),'VEC3'))
    .setAttribute('NORMAL',attr(new Int8Array(norm),'VEC3',true))
    .setAttribute('COLOR_0',attr(new Uint8Array(tint),'VEC3',true))
    .setAttribute('TEXCOORD_0',attr(new Uint8Array(uv),'VEC2',true))
    .setIndices(attr(new Uint16Array(parts.flat()),'SCALAR'));
  weldPrimitive(prim,{overwrite:true});
  const standardCount=parts[0].length, full=prim.getIndices().getCount();
  if(full!==standardCount+parts[1].length) throw Error('Gongju detail boundary');
  const node=doc.createNode(id).setScale([.005,.005,.005]).setMesh(doc.createMesh(id).addPrimitive(prim));
  node.setExtras({standardCount,detailWithin:240,everyDevice:true});
  doc.createScene(id).addChild(node);
  const io=new NodeIO().setVertexLayout(VertexLayout.SEPARATE).registerExtensions([KHRMeshQuantization]);
  const dst=path.join(root,'public',model);
  fs.mkdirSync(path.dirname(dst),{recursive:true});
  await io.write(dst,doc);
  const bytes=markHeritageGlb(id,dst);
  console.log(id,{standard:standardCount/3,triangles:full/3,bytes});
  if(bytes>683700 || full/3>10364 || standardCount/3>2458)throw Error('Gongju geometry budget');
}

export async function finishCourt(raw,site) {
  if(site.id!==id || +site.ry.toFixed(4)!==yaw)throw Error('Gongju datum');
  await pack(raw);
  const {name,gu,lat,lon,ry,en,enGu,notes}=site;
  const exclusionOutline=outward(site.footprint).map(([x,z])=>toWorld(x,z,ry).map(v=>+v.toFixed(2)));
  const hero={id,name,gu,lat,lon,h:13.9,exclusionRadius:80,exclusionOutline,kr:1,est:1};
  const coll=[...site.coll,
    ...Array.from({length:7},(_,i)=>[-74.85+i*6,-73.15+i*6,18.9,20.4,9.1]),
    [-33,-24,18.9,19.85,9.6],
    [-2.8,12,14,19.9,6.3,null,5.66],
    [-8.95,-7.95,19,45,.45],[-7.95,-2.78,19,24.5,.45],
    ...[8,11.7].flatMap(x=>[[x,x+.3,19.8,30.2,.91],[x,x+.3,30.2,45,.12]]),
    ...[-24.5,-22.5,-20.5].map(x=>[x-.07,x+.07,27.93,28.07,9]),
  ];
  // A local polygon oriented with the horn, including the projecting muzzle.
  coll[8]={pts:[[-.81,-2.39],[.81,-2.39],[1.21,-1.4],[1.21,1.45],[.6,2.61],
    [-.6,2.61],[-1.21,1.45],[-1.21,-1.4]].map(([x,z])=>[round(13.5+.96*x-.28*z),round(63.5+.28*x+.96*z)]), h:.68};
  const meta={id,r:82,far:false,near:1100,pre:300,ev:600,approxFacade:true,
    approxDims:true,emissiveNight:1.2,glb:model,ry:yaw,coll,yOff:0,
    viewColl:coll.map((_,i)=>i),...access()};
  const record={hero,demY:33.45,meta,treeClear:[lat,lon,83,'실제 건물 '+name],pads,
    i18n:{[name]:en,[gu]:enGu}};
  const contribution={id,kind:'landmark',name:en+' ('+name+')',files:[model],license:'CC-BY-SA-4.0',
    attribution:'KO-OP (yj-yu/koreaworld-rpg)',author:'yj-yu',ownWork:true,noBrands:true,
    aiAssisted:true,origin:[lon,lat],notes};
  fs.writeFileSync(path.join(BESPOKE_DIR,id+'.json'),JSON.stringify(record,null,1)+'\n');
  fs.writeFileSync(path.join(root,'contributions/assets',id+'.json'),JSON.stringify(contribution,null,2)+'\n');
}
