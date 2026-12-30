// One venue only. Run after registering the original r3-wonju batch.
// node scripts/gen-terminal-wonju.mjs
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createLeveled,exportLeveled} from './lib/leveled-kit.mjs';
import {registerFiles} from './watermark-assets.mjs';
import {finishPaint} from './regional-landmarks/gangwon/wonju-terminal-light.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const file=p=>join(root,p);
const source=JSON.parse(readFileSync(file('scripts/regional-landmarks/gangwon/r3-wonju.json')));
const id='terminal-wonju';
const {meta:original}=source.landmarks.find(v=>v.hero.id===id);
const path=file('public/data/landmarks-meta.json'), text=readFileSync(path,'utf8');
const [site,...others]=JSON.parse(text).meta.filter(m=>m.id===id);
if (!site||others.length||site.glb!==original.glb||site.ry!==original.ry||site.yOff!==original.yOff)
  throw Error('Review Wonju terminal registration before rebuilding');
const old=JSON.stringify(site);
if(text.split(old).length!==2)throw Error('Expected one compact Wonju row');

const round=v=>+v.toFixed(6);
function platform(face) {
  const c=Math.cos(site.ry),s=Math.sin(site.ry);
  const [[x,z,y],[u,v,h],[a,b,t]]=face, determinant=(u-x)*(b-z)-(v-z)*(a-x);
  const dx=((h-y)*(b-z)-(v-z)*(t-y))/determinant;
  const dz=((u-x)*(t-y)-(a-x)*(h-y))/determinant;
  const slope=dx||dz?[round(y-dx*x-dz*z),round(c*dz-s*dx),0,round(c*dx+s*dz)]:[y,0,0];
  return {pts:face.map(([x,z])=>[round(x*c+z*s),round(z*c-x*s)]),slope};
}

function build() {
  const dir=mkdtempSync(join(tmpdir(),'wonju-terminal-')), out=join(dir,'mesh.json');
  try {
    execFileSync(process.env.BLENDER||'blender',['-b','--factory-startup','-t','1','-noaudio','--python-exit-code','1',
      '-P',file('scripts/blender/gen_hero_terminal_wonju.py'),'--',out,String(site.yOff)],{stdio:'inherit'});
    return JSON.parse(readFileSync(out));
  } finally {rmSync(dir,{recursive:true,force:true});}
}

const {rows,walk,coll,viewColl}=build();
const ramp=original.coll.find(w=>w.pts);
if(!ramp) throw Error('Missing surveyed ramp');
viewColl.push(coll.length);
coll.push(ramp);
// Raised rectangles have both a yaw slot and a lower edge.
for(const wall of coll)if(Array.isArray(wall)&&wall.length===6)wall.splice(5,0,site.ry);
// platformAt() skips all surfaces outside r, including a ramp at the back.
const r=Math.ceil(Math.max(original.r,...walk.flat().map(([u,v])=>Math.hypot(u,v))));
const meta={...site,r,coll:coll.map(w=>Array.isArray(w)?w.map(round):w),
  viewColl,walkSlope:true,plat:walk.map(platform)};

// Preserve the exact Blender palette and seams through the common weld.
// The temporary RGB index is replaced with real colour by finishPaint.
const palette=[], keys=new Map();
const kit=createLeveled({flat:'all',matte:{rough:.64,metal:.06}});
for(const [lod,dst] of [kit.b,kit.d].entries()){
  const target=dst.buckets[0];
  for(const [nx,ny,nz,label,...vertices] of rows[lod]) {
    for(const [x,y,z,color,u,h] of vertices){
      const entry=[color,label,u,h], key=entry.join();
      if(!keys.has(key))keys.set(key,palette.push(entry)-1);
      const i=keys.get(key);
      target.idx.push(target.pos.length/3);
      target.pos.push(x,y,z);
      target.norm.push(nx,ny,nz);
      target.color.push((i>>16)/255,((i>>8)&255)/255,(i&255)/255);
    }
  }
}
const stats=await exportLeveled({...kit,everyDevice:true},id,{
  root:file('public'), finish:doc=>finishPaint(doc,palette),
});
if (stats.drawCalls!==1 || stats.full>14992 || stats.bytes>822320)
  throw Error('Check terminal budget '+JSON.stringify(stats));
registerFiles([file('public/'+site.glb)],{rootDir:root});
writeFileSync(path,text.replace(old,JSON.stringify(meta)));
console.log(stats);
