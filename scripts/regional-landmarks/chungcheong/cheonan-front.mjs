// This module extends the existing terminal only. Both levels use one draw.
// Run cheonan-asan.mjs terminal-cheonan, then register-bespoke.mjs.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {finishSite} from '../../lib/modern-kit.mjs';
import {beds,doors,footprint,high,id,lat,lon,pads,passage,pavement,posts,ry,square,trim,walls} from './cheonan-plan.mjs';
import {finish,paint} from './cheonan-material.mjs';

export async function finishTerminal(b,d,area) {
  const coll=walls();
  const temp=mkdtempSync(join(tmpdir(),'cheonan-build-'));
  try {
    const input=join(temp,'terminal.json'),out=join(temp,'faces.json');
    const source=resolve(import.meta.dirname,'../../blender/cheonan_terminal.py');
    writeFileSync(input,JSON.stringify({high,trim,beds,doors,posts,ry,square,passage,paint,walls:coll}));
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1',
      '--python-exit-code','1','-P',source,'--',input,out],{stdio:['ignore','inherit','inherit']});
    for(const [fine,tint,...points] of JSON.parse(readFileSync(out,'utf8'))) {
      if(!(fine?d:b).pushTri(0,...points,tint))throw Error('Invalid Cheonan face');
    }
  } finally {
    rmSync(temp,{recursive:true,force:true});
  }
  const notes=[
    'Existing Cheonan Bus Terminal in Sinbu-dong. Location, heading and street frontage from the building on OpenStreetMap via Overture (ODbL, 11,919 m2). Roof courts, rear service range and folded blue and white roof follow the existing aerial study. The high block with roof plant retains the mapped height of about 43 m.',
    'The operator diagram at https://www.cheonanterminal.co.kr/page_DrQI92 distinguishes the intercity entrances beside the glass corner of B and through the square to gate 1 of A. The express station is a separate building west of this site. The stop positions on Mannam-ro are from the game.',
    'Facade reference https://www.cheonanterminal.co.kr/files/attach/images/129/24af5a78613ffe07dee75bbf0ee0785b.jpg. Panel walls above a bronze base, banded glass, two-tone paving and rectangular beds. Coach court photographs https://www.arario.com/bbs/content.php?co_id=business04 show striped posts, a deep soffit and tactile paving. The operator map https://www.cheonanterminal.co.kr/files/attach/images/277/277/5ae4f7e50638f878afd4abf186378c80.jpg labels stands 2 to 22.',
    'Original Blender geometry and generated surface maps. Bay positions and widths, remaining heights, vestibule depths, planting, lighting and materials are estimates. Ground fits the two game terrain layers. Exterior only. No advertisements, copied photos, artworks, logos or destinations.',
  ].join(' ');
  await finishSite(b,{id,...area,name:'천안 종합버스터미널',en:'Cheonan Bus Terminal',
    lat,lon,ry,near:1900,h:42.42,footprint,excludeYards:true,coll,pads:pads(),
    viewColl:coll.map((_,i)=>i),plat:pavement(),walkSlope:true,notes},{d,finish});
}
