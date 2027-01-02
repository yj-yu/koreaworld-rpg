// node tests/pc-canopy-occlusion.mjs --sanitize
// For a national comparison add --pack <Unreal/Visits> --frames <survey-live output> --country.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {Ray,Vector3} from 'three';

const {values:{sanitize,pack,frames,country}}=parseArgs({options:{
  sanitize:{type:'boolean'},pack:{type:'string'},frames:{type:'string'},country:{type:'boolean'}
}});
assert.equal(!!pack,!!frames);
assert(!country || pack);
const temp=mkdtempSync(join(tmpdir(),'koop-canopy-')),exe=join(temp,'test');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const file=name=>fileURLToPath(new URL(name,import.meta.url));
const read=root=>JSON.parse(readFileSync(join(root,'Index.json')));
const snap=v=>8*Math.round(v/8);
const mean=rows=>rows.reduce((sum,v)=>sum+v,0)/rows.length;

// Independent cosine-weighted hemisphere, double-sided ray/triangle
// tests against the source KWR. No use of the compressed field, its
// elevation bins or the renderer. Ground-contact range starts at 30 cm.
function reference(raw,origin) {
  const limit=4000,triangles=[];
  // Fit the independent reference point to the top of the actual
  // pavement. A sloping kerb can sit above the quantized DEM.
  const down=new Ray(origin.clone().add(new Vector3(0,0,120)),new Vector3(0,0,-1));
  const contact=new Vector3();
  let height=origin.z-30;
  let p=16;
  for(let k=0;k<raw.readUInt32LE(12);k++) {
    const kind=raw.readUInt32LE(p),size=raw.readUInt32LE(p+4),head=p+8;
    p=head+size;
    if(kind<=1) continue;
    const n=raw.readUInt32LE(head+4),count=raw.readUInt32LE(head+8);
    const points=new Float32Array(raw.buffer,raw.byteOffset+head+16,14*n);
    const idx=new Uint32Array(raw.buffer,points.byteOffset+points.byteLength,count);
    for(let i=0;i<count;i+=3) {
      const a=idx[i]*14,b=idx[i+1]*14,c=idx[i+2]*14;
      if(Math.min(points[a],points[b],points[c])>origin.x+limit ||
          Math.max(points[a],points[b],points[c])<origin.x-limit ||
          Math.min(points[a+1],points[b+1],points[c+1])>origin.y+limit ||
          Math.max(points[a+1],points[b+1],points[c+1])<origin.y-limit ||
          Math.max(points[a+2],points[b+2],points[c+2])<origin.z-30) continue;
      const tri=[a,b,c].map(o=>new Vector3().fromArray(points,o));
      if(kind===2 && down.intersectTriangle(...tri,false,contact)) height=Math.max(height,contact.z);
      triangles.push(tri);
    }
  }
  assert.equal(p,raw.length);
  origin.z=height+30;
  const ray=new Ray(origin,new Vector3()),hit=new Vector3();
  const samples=512;
  let blocked=0,ceiling=Infinity;
  ray.direction.set(0,0,1);
  for(const [a,b,c] of triangles) if(ray.intersectTriangle(a,b,c,false,hit))
    ceiling=Math.min(ceiling,(hit.z-origin.z)*.01+.3);
  for(let i=0;i<samples;i++) {
    const t=Math.sqrt((i+.5)/samples),w=i*2.399963229728653;
    ray.direction.set(t*Math.cos(w),t*Math.sin(w),Math.sqrt(1-t*t));
    for(const [a,b,c] of triangles) if(ray.intersectTriangle(a,b,c,false,hit) &&
        Math.hypot(hit.x-origin.x,hit.y-origin.y)<=limit) {
      blocked++;
      break;
    }
  }
  return {ratio:blocked/samples,ceiling:Math.min(32,ceiling)};
}

function compare(view,entry) {
  assert.deepEqual(view.tile,entry.tile);
  assert.equal(view.site,entry.site);
  const path=join(pack,'Regions',entry.tile.join('_')+'.kwr');
  const [east,up,south]=view.camera.position,X=snap(east),Z=snap(south),eye=200*Math.round(up/2);
  const file=join(temp,'pixels');
  const args=[path,...entry.tile,X,Z,eye,file].map(String);
  const [readUs,bytes,updateUs,active]=execFileSync(exe,args).toString().trim().split(' ').map(Number);
  assert(readUs>0 && bytes>=20000 && bytes<=12*1024*1024 && updateUs>0 && active>=0);
  const pixels=readFileSync(file),raw=readFileSync(path);
  assert.equal(digest(raw),entry.geometry);
  assert.equal(pixels.length,128*128*4);
  const [x,y,z]=view.player;
  const i=Math.floor(x)-X+64,j=Math.floor(z)-Z+64;
  assert(i>=0 && i<128 && j>=0 && j<128);
  const index=4*(j*128+i),ratio=pixels[index+2]/255;
  const floor=eye*.01+(pixels[index+1]/255-.5)*40;
  const clearance=pixels[index]*32/255;
  // False returns can discard the entire neutral texture.
  if(pixels[index+3]) assert(Math.abs(y-floor)<1,'incorrect ground height at '+entry.key);
  const base=pixels[index+3]?floor:y;
  const sampled=reference(raw,new Vector3(-(Math.floor(z)+.5)*100,(Math.floor(x)+.5)*100,(base+.3)*100));
  const error=Math.abs(ratio-sampled.ratio);
  if(sampled.ceiling>2 && sampled.ceiling<15)
    assert(Math.abs(clearance-sampled.ceiling)<.85,'missed low overhead beam at '+entry.key);
  console.log(entry.key, 'packed KiB',Math.round(bytes/1024),'read ms',(readUs*.001).toFixed(2),
    'update ms',(updateUs*.001).toFixed(2),'field/rays',ratio.toFixed(3),sampled.ratio.toFixed(3),
    'ceiling m',clearance.toFixed(2),sampled.ceiling.toFixed(2));
  return error;
}
try {
  execFileSync(process.env.CXX||'c++',['-std=c++17','-O2','-Wall','-Wextra','-Werror','-Wshadow',
    ...sanitize?['-fsanitize=address,undefined','-fno-omit-frame-pointer','-fno-sanitize-recover=all']:[],
    '-I',file('../apps/unreal/Source/KOOPWorld/Public'),file('./pc-canopy-occlusion.cpp'),'-o',exe],{stdio:'inherit'});
  execFileSync(exe,[],{stdio:'inherit'});
  if(pack) {
    const {places}=read(pack),{views}=read(frames);
    const targets=country?places:places.filter(p=>['busan','seoul','daejeon','gyeonggi','jeju','jeonnam'].includes(p.key));
    assert.equal(targets.length,country?17:6);
    const errors=targets.map(p=>compare(views.find(v=>v.place===p.key),p));
    assert(mean(errors)<.09 && Math.max(...errors)<.2,'indirect occlusion diverged from the source');
    console.log('[PASS]',errors.length,'sites, cosine-weighted reference, mean error',mean(errors).toFixed(3));
  }
} finally {rmSync(temp,{recursive:true,force:true});}
