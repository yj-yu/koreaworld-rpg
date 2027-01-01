// Andong Station, opened in 2020. The east elevation, screen, real name,
// pier opening and curved trainshed follow photographs of the new station.
// The articulation and dimensions are estimates. The original two platform
// roof bands span the existing map tracks. railways.js supplies the platforms.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createLeveled} from '../leveled-kit.mjs';
import {place} from './hanok.mjs';
import {registerFiles} from '../../watermark-assets.mjs';
import {SPEC,hall,ROOF,ID,registerStation} from './station-site.mjs';
import {colours,finish} from './station-materials.mjs';

/** Place name in plain strokes. Unit cells, y up. */
const NAME = [
  { ring: [[.32, .72, .2]], bar: [[.68, .8, .38, 1], [.8, .95, .64, .75], [.16, .28, .02, .34], [.16, .84, .02, .13]] },
  { ring: [[.5, .17, .17]], bar: [[.2, .8, .86, .96], [.2, .31, .6, .96], [.2, .8, .6, .7], [.45, .56, .46, .62], [.08, .92, .38, .48]] },
  { ring: [[.32, .72, .2]], bar: [[.7, .82, .4, 1], [.52, .72, .78, .87], [.52, .72, .58, .67], [.2, .82, .24, .34], [.7, .82, 0, .34]] },
];

function parts(){
  const tmp=mkdtempSync(join(tmpdir(),'andong-'));
  try{
    const src=join(tmp,'station.json'),out=join(tmp,'mesh.json');
    writeFileSync(src,JSON.stringify({hall,roof:ROOF,colours}));
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1',
      '--python-exit-code','1','-P',join(import.meta.dirname,'../../blender/andong_hall.py'),
      '--',src,out],{stdio:['ignore','inherit','inherit']});
    return JSON.parse(readFileSync(out,'utf8'));
  }finally{
    rmSync(tmp,{recursive:true,force:true});
  }
}

// The compact export uses 1/256 m cells for this 166 m span.
// A curved glyph sometimes ends in a sub-millimetre triangle. If two
// vertices share a cell they become identical in the final GLB.
function cell([x,y,z]){
  const c=Math.cos(SPEC.ry),s=Math.sin(SPEC.ry);
  return [SPEC.x+x*c+z*s,y,z*c-x*s].map(v=>Math.round(v*256)).join();
}

export function station(){
  const L=createLeveled({flat:'all',seed:9});
  place(L,SPEC,()=>{
    for(const [fine,col,a,b,c] of parts()){
      if(col===colours.title&&new Set([a,b,c].map(cell)).size!==3)continue;
      if(!(fine?L.d:L.b).pushTri(0,a,b,c,col))throw Error('Invalid station face '+JSON.stringify([col,a,b,c]));
    }
    place(L,{x:18.84,z:29.64,ry:Math.PI/2},()=>{
      const {b}=L,u=1.48,yN=3.43;
      NAME.forEach((c, i) => { const x0 = -3.27 + i * 2.54; for (const [a, e, v, w] of c.bar) b.pushQuad(0, [x0 + a * u, yN + v * u, 0], [x0 + e * u, yN + v * u, 0], [x0 + e * u, yN + w * u, 0], [x0 + a * u, yN + w * u, 0], colours.title, [0, 0, 1]);
        for (const [a, v, r] of c.ring) for (let k = 0; k < 12; k++) { const p = (j, q) => [x0 + (a + Math.cos(j * Math.PI / 6) * q) * u, yN + (v + Math.sin(j * Math.PI / 6) * q) * u, .01]; b.pushQuad(0, p(k, r - .09), p(k, r + .01), p(k + 1, r + .01), p(k + 1, r - .09), colours.title, [0, 0, 1]); } }); });
  });
  L.everyDevice=true;
  L.finish=finish;
  L.register=report=>{
    if(report.drawCalls!==1||report.full>10310||report.bytes>656360)
      throw Error('Andong station budget '+JSON.stringify(report));
    registerStation();
    registerFiles(['public/models/heroes/'+ID+'.glb']);
  };
  return {L};
}
