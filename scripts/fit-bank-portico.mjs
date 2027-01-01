// Convert the Museum's Blender approach into the two existing scene formats.
// Coordinates/collision remain local to the 0.639 rad museum pivot. The
// walking planes, like other city platforms, are stored in world-axis metres.
// Requires Blender 4.3 and Noto Sans CJK KR Bold (see docs/ASSETS.md).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, lstatSync, readFileSync as read, realpathSync, unlinkSync,
  rmdirSync, writeFileSync as write } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { NodeIO } from '@gltf-transform/core';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import { watermarkGlbBuffer } from './lib/glb-watermark.mjs';

const id='bank-of-korea', file='models/heroes/'+id+'.glb';
const metaFile=resolve('public/data/landmarks-meta.json'), out=resolve('public/'+file);
const src=read(metaFile,'utf8'), meta=JSON.parse(src);
const encode=()=>JSON.stringify(meta,(_,v)=>Object.is(v,-0)?'__negativeZero__':v,
  src.startsWith('{\n')?2:undefined).replaceAll('"__negativeZero__"','-0')+(src.endsWith('\n')?'\n':'');
assert.equal(encode()===src,true,'check source format');
const found=meta.meta.filter(m=>m.id===id||m.glb===file);
assert.equal(found.length,1);
const site=found[0];
assert.ok(site.id===id && site.glb===file && site.ry===.639);
const worldFile=resolve('public/data/world-static.json'), original=read(worldFile,'utf8');
const snapshot=JSON.parse(original);
const anchor=snapshot.heroLandmarks.find(m=>m.id===id);
assert.ok(anchor.lat===37.562066 && anchor.lon===126.980464 &&
  [46.81,46.63].includes(snapshot.landmarkDemY[id]),'recheck museum grade');
// Match the 10 m DEM under the existing pivot to the nearest centimetre.
// Otherwise the first riser is 18 cm higher until the live tile arrives.
const world=original.replace('"bank-of-korea": 46.81','"bank-of-korea": 46.63');
assert.equal(JSON.parse(world).landmarkDemY[id],46.63);
if(!site.walkSlope){
  assert.deepEqual(site.coll,[[-26.8,32.8,-15,26.8,26.8],[-41.6,-18,-28.6,-9.6,16.3]]);
  assert.ok(!site.plat);
} else {
  assert.equal(site.plat.length,24);
  assert.equal(site.coll.length,18);
}

// Day stone and night bounce are two small maps on the existing light
// batch. The 32x20 white swatch preserves the old overhead lamps. The
// only new lettering is the inscribed tablet visible left of the steps.
async function surface(night){
  const pal=(d,n)=>night?n:d;
  let svg='<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">';
  function rect(x,y,w,h,d,n){
    svg+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#'+pal(d,n)+'"/>';
  }
  rect(0,0,256,128,'aba493','15181b');
  rect(0,0,256,48,'625e54','302d2a');
  rect(1,1,254,46,'88837c','302821');
  rect(3,2,249,2,'a8a5a3','423324');
  // Leave dark gutters around granite so mip levels on shallow views
  // cannot turn the letters or the lobby lamp into luminous tile joints.
  rect(0,49,125,79,'c3c0b8','282729');
  for(let y=0;y<3;y++)for(let x=0;x<3;x++)
    rect(8+37*x,74+y*17,36,16,(x+y)%2?'f4efe8':'fffaf4',y?'343333':'3c3933');
  rect(127,48,129,42,'f7f2e9','242223');
  rect(127,48,10,42,'aaa292','191717');
  rect(246,48,10,42,'b1a898','191717');
  rect(127,79,129,11,'a49b8a','121212');
  rect(127,91,61,37,'cdcec1','070706');
  rect(216,104,32,20,'ffffff','ffffff');
  for(let k=0;k<2;k++){
    const words=k?'BANK OF KOREA MONEY MUSEUM':'한국은행 화폐박물관';
    for(const offset of [1,0]){
      const col=offset?pal('353029','55422b'):pal('ead69e','faf8d5');
      svg+='<text text-anchor="middle" x="'+(128+offset)+'" y="'+((k?39:26)+offset)+
        '" font-family="Noto Sans CJK KR, sans-serif" font-size="'+(k?9:20)+
        '" font-weight="700" fill="#'+col+'">'+words+'</text>';
    }
  }
  const data=await sharp(Buffer.from(svg+'</svg>'),{density:144})
    .resize(256,128).removeAlpha().raw().toBuffer();
  // Deterministic variation in natural granite and clipped hedges only.
  if(!night)for(let y=0;y<128;y++)for(let x=0;x<256;x++){
    if(y<48 || (y>=90 && x>=192))continue;
    const hedge=x>=127 && y>=92;
    // A repeatable patch of coarse grain compresses well on mobile.
    const v=Math.sin((x%37)*233+(y%17)*187)*1234.718;
    const diff=(v-Math.floor(v)-.5)*(hedge?84:19);
    for(let k=0;k<3;k++){
      const i=(y*256+x)*3+k;
      data[i]=Math.max(0,Math.min(255,data[i]+Math.round(diff/2)*2));
    }
  }
  return sharp(data,{raw:{width:256,height:128,channels:3}})
    .png({palette:true,colours:night?60:104,dither:0}).toBuffer();
}

function platform(points){
  const c=Math.cos(site.ry), s=Math.sin(site.ry);
  const pts=points.map(([u,v])=>[c*u+s*v,c*v-s*u]);
  const a=points[0][2], b=points[1][2];
  // The midpoint of each side of a fan segment determines its plane.
  // Its grade runs perpendicular to the radial joints, within 3 cm of both diagonals.
  const mid=(i,j,n)=>(pts[i][n]+pts[j][n])/2;
  const x=mid(0,3,0),z=mid(0,3,1),dx=mid(1,2,0)-x,dz=mid(1,2,1)-z;
  if(a===b)return {pts,slope:[a,0,0]};
  const nx=mid(2,3,1)-mid(0,1,1), nz=mid(0,1,0)-mid(2,3,0);
  const k=(b-a)/(dx*nx+dz*nz);
  return {pts,slope:[a-k*(x*nx+z*nz),k*nz,0,k*nx]};
}
const round=(v,n)=>JSON.parse(JSON.stringify(v,(_,x)=>typeof x==='number'?+x.toFixed(n):x));
const scratch=mkdtempSync(resolve(tmpdir(),'kw-museum-'));
const model=resolve(scratch,'museum.glb'), dims=resolve(scratch,'museum.json');
try{
  execFileSync('blender',['-b','-t','1','--factory-startup','--python-exit-code','1',
    '-P','scripts/blender/block_bank.py','--',model],{stdio:'inherit'});
  const layout=JSON.parse(read(dims,'utf8'));
  site.coll=round(layout.coll,3);
  site.walkSlope=1;
  site.plat=layout.walk.map(panel=>{
    const {pts,slope}=platform(panel);
    return {pts:round(pts,4),slope:round(slope,6)};
  });
  await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready]);
  const io=new NodeIO().registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
  const doc=await io.read(model);
  const m=doc.getRoot().listMaterials().find(a=>a.getName()==='Night_Glow_Portico');
  const img=async n=>doc.createTexture(n?'Granite bounce':'Treads and tablet')
    .setImage(await surface(n)).setMimeType('image/png');
  m.setBaseColorTexture(await img(false)).setEmissiveTexture(await img(true));
  await doc.transform(meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:16,
    quantizeNormal:8,quantizeTexcoord:16}));
  const signed=watermarkGlbBuffer(await io.writeBinary(doc),file);
  console.log(id,signed.tris,'triangles',signed.bytes,'bytes',signed.matchedBits,'signed bits');
  assert.ok(signed.bytes<350000 && signed.tris<26000 && signed.matchedBits>0);
  const changes=[[worldFile,Buffer.from(world)],[out,signed.buffer],[metaFile,Buffer.from(encode())]].filter(([p,b])=>!read(p).equals(b));
  for(const [p]of changes){
    const st=lstatSync(p);
    assert.ok(st.isFile()&&st.nlink===1&&realpathSync(p)===p,'need private copy '+p);
  }
  if(process.argv.includes('--write')){
    for(const [p,b] of changes)write(p,b);
  } else assert.deepEqual(changes.map(([p])=>p),[],'Regenerate with --write');
}finally{
  for(const p of [model,dims])if(lstatSync(p,{throwIfNoEntry:false}))unlinkSync(p);
  rmdirSync(scratch);
}
