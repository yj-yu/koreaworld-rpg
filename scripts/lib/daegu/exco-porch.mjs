// node scripts/gen-daegu-details.mjs civic-daegu-exco
// Blender 4.3.2 on PATH. Only the EXCO model calls this module.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {registerFiles} from '../../watermark-assets.mjs';
import {exportLeveled} from '../leveled-kit.mjs';
import {id,worldPoint,aprons,gates,drum,forks,excoMeta,squareClear} from './exco-site.mjs';
import {paint,finish} from './exco-light.mjs';

const root=resolve(import.meta.dirname,'../../..');
function entrance(L){
  const tmp=mkdtempSync(join(tmpdir(),'exco-'));
  try {
    const src=join(tmp,'site.json'),dst=join(tmp,'triangles.json');
    const colors=Object.fromEntries(Object.entries(paint).map(([k,[v]])=>[k,v]));
    writeFileSync(src,JSON.stringify({colors,gates,drum,forks,faces:aprons().map(t=>t.face)}));
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1',
      '--python-exit-code','1','-P',join(root,'scripts/blender/gen_hero_civic_daegu_exco.py'),
      '--',src,dst],{stdio:'inherit'});
    const point=([u,v,h])=>{const [x,z]=worldPoint(u,v);return [x,h,z];};
    for(const [close,colour,a,b,c] of JSON.parse(readFileSync(dst,'utf8')))
      (close?L.d:L.b).pushTri(0,point(a),point(b),point(c),colour);
  } finally {
    rmSync(tmp,{force:true,recursive:true});
  }
}

// This site already owns a model. Preserve the footprint, the original
// unrounded coordinates and every other row in the packed catalogues.
function register(){
  const data=join(root,'public/data');
  function update(name,field,fn){
    const path=join(data,name+'.json'),raw=readFileSync(path,'utf8');
    const matches=JSON.parse(raw)[field].filter(a=>a.id===id);
    if(matches.length!==1)throw Error('EXCO row count in '+name);
    const [row]=matches,prev=JSON.stringify(row),i=raw.indexOf(prev);
    if(i<0||raw.indexOf(prev,i+1)!==-1)throw Error('EXCO formatting in '+name);
    const entry=fn(row),out=raw.slice(0,i)+JSON.stringify(entry)+raw.slice(i+prev.length);
    if(out!==raw)writeFileSync(path,out);
    return entry;
  }
  const hero=update('world-static','heroLandmarks',e=>({...e,excludeYards:true}));
  update('landmarks-meta','meta',excoMeta);
  const {origin}=JSON.parse(readFileSync(join(root,'public/chunks/manifest.json'),'utf8'));
  const path=join(data,'landmark-tree-clear.json'),raw=readFileSync(path,'utf8'),parsed=JSON.parse(raw);
  for(const mark of squareClear(hero,origin)){
    const i=parsed.circles.findIndex(row=>row[3]===mark[3]);
    parsed.circles[i<0?parsed.circles.length:i]=mark;
  }
  const out=JSON.stringify(parsed,null,2)+(raw.endsWith('\n')?'\n':'');
  if(out!==raw)writeFileSync(path,out);
  registerFiles(['public/'+excoMeta().glb]);
}

export async function writeExco(L){
  entrance(L);
  L.everyDevice=true;
  L.b.flat='all';
  const stats=await exportLeveled(L,id,{root:join(root,'public'),finish});
  register();
  return stats;
}
