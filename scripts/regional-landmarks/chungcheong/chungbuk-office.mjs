// Run: node scripts/regional-landmarks/chungcheong/cheongju.mjs civic-chungbuk-office
// Then: node scripts/regional-landmarks/register-bespoke.mjs
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createLeveled, exportLeveled} from '../../lib/leveled-kit.mjs';
import {registerFiles} from '../../watermark-assets.mjs';
import {finishPaint} from './chungbuk-light.mjs';

const id='civic-chungbuk-office';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const file=p=>join(root,p);
const round=x=>+x.toFixed(6);

function geometry(){
  const tmp=fs.mkdtempSync(join(tmpdir(),id+'-'));
  const out=join(tmp,'faces.json');
  try{
    execFileSync(process.env.BLENDER||'blender',['-b','--factory-startup','-t','1','-noaudio',
      '--python-exit-code','1','-P',file('scripts/blender/gen_hero_civic_chungbuk_office.py'),'--',out],
      {stdio:'inherit'});
    return JSON.parse(fs.readFileSync(out));
  }finally{
    fs.rmSync(tmp,{force:true,recursive:true});
  }
}

function grounds(meta,{walk,coll,viewColl}){
  const c=Math.cos(meta.ry), s=Math.sin(meta.ry);
  const world=([x,z])=>[round(c*x+s*z),round(c*z-s*x)];
  // Work back from the entrance across both DEM resolutions. The north door
  // opens onto higher ground. The east portal has a ceiling, no floor pad.
  const plat=walk.map(face=>{
    const [[x,z,y],[u,v,h],[a,b,t]]=face;
    const det=(u-x)*(b-z)-(v-z)*(a-x);
    const dx=((h-y)*(b-z)-(v-z)*(t-y))/det;
    const dz=((u-x)*(t-y)-(a-x)*(h-y))/det;
    const slope=dx||dz?[round(y-dx*x-dz*z),round(c*dz-s*dx),0,round(c*dx+s*dz)]:[round(y),0,0];
    return {pts:face.map(world),slope};
  });
  return {...meta,r:50,coll:coll.map(row=>row.length===6?[...row.slice(0,5),meta.ry,row[5]]:row)
    .map(row=>row.map(round)),viewColl,groundOffset:[...world([-1.6,9]),0],walkSlope:true,plat};
}

export async function buildOffice(){
  // Keep the original placement and regional registration in the site's JSON.
  const source=file('scripts/regional-landmarks/bespoke/'+id+'.json');
  const site=JSON.parse(fs.readFileSync(source));
  const mesh=geometry(), kit=createLeveled({flat:'all',matte:{rough:.74,metal:.025}});
  const palette=[], keys=new Map();
  // Protect the material and UV seam during the standard position weld.
  for(const [lod,builder] of [kit.b,kit.d].entries()){
    const batch=builder.buckets[0];
    for(const [nx,ny,nz,name,...verts] of mesh.rows[lod]){
      for(const [x,y,z,rgb,u,v] of verts){
        const entry=[rgb,name,u,v], key=entry.join();
        if(!keys.has(key))keys.set(key,palette.push(entry)-1);
        const index=keys.get(key);
        batch.idx.push(batch.pos.length/3);
        batch.pos.push(x,y,z);
        batch.norm.push(nx,ny,nz);
        batch.color.push((index>>16)/255,((index>>8)&255)/255,(index&255)/255);
      }
    }
  }
  const stats=await exportLeveled({...kit,everyDevice:true},id,
    {root:file('public'),finish:doc=>finishPaint(doc,palette)});
  registerFiles([file('public/'+site.meta.glb)],{rootDir:root});
  site.meta=grounds(site.meta,mesh);
  fs.writeFileSync(source,JSON.stringify(site,null,1)+'\n');
  console.log(stats);
}
