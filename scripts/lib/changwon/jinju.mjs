// Jinju station and its two lower wings after the town's former guest house.
// https://m.go.seoul.co.kr/news/2011/03/29/20110329014009
// Front and railway elevations, case-sensitive filenames.
// https://commons.wikimedia.org/wiki/File:Jinju_Station.JPG
// https://commons.wikimedia.org/wiki/File:Jinju_station.JPG
// Plaza and three roof lengths checked visually against Esri World Imagery
// tile 18/103700/224364. Heights, spacings, pavement pattern and lights estimated.
// Rebuild with node scripts/gen-changwon-details.mjs station-city-jinju
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {paljak,turn} from './giwa.mjs';
import {lettering} from '../nampo/jamo.mjs';
import {bakeEntryLight} from '../entry-light.mjs';
import {degrees,plan} from './jinju-plan.mjs';

function facades({b,d}) {
  const dir=mkdtempSync(join(tmpdir(),'jinju-'));
  try {
    const input=join(dir,'plan.json'), output=join(dir,'faces.json');
    writeFileSync(input,JSON.stringify(plan));
    const py=resolve(import.meta.dirname,'../../blender/jinju_station.py');
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1',
      '--python-exit-code','1','-P',py,'--',input,output],{stdio:['ignore','inherit','inherit']});
    for(const [fine,col,...points] of JSON.parse(readFileSync(output,'utf8'))) {
      if(!(fine?d:b).pushTri(0,...points,col))throw Error('Invalid Jinju face');
    }
  } finally {
    rmSync(dir,{recursive:true,force:true});
  }
}

export function jinju(L) {
  L.everyDevice=true;
  facades(L);
  // Keep both photographed name boards. Read from the square, +u points left.
  lettering(L.b,'진주역',1.37,(x,y)=>[plan.centre-x,5.62+y,-28.053],0x323638,{gap:.89,weight:.118});
  lettering(L.d,'진주역',.86,(x,y)=>[-12+x,4.66+y,19.672],0x285079,{gap:.24});
  // Keep the three original paljak roofs and ridge construction. Extend the
  // central eaves over the recessed entrance, leave the two wings in place.
  const paint={tile:0x404951,rib:0x64717b,soffit:0x4d3531,rafter:0x427768};
  paljak(L, { ...paint, cx:-13.3, cz:-9, ex:30.5, ez:22.25, gx:24.6, vg:.4, y0:10.5, y1:20.2,
    lift:1.4, bx:27.9, bz:17.27, yb:11.2, nu:16, step:1.23, ridgeW:.75, ridgeH:1.1 });
  const side={...paint,ex:20.8,gx:20.3,vg:.06,y0:6.6,y1:12.4,lift:.35,yb:7.2,nu:12,
    step:1.56,ridgeW:.55,ridgeH:.75,rafters:false};
  paljak(L, {...side,cx:-63.8,cz:-2.2,ez:10.2,bx:18.9,bz:8.2});
  paljak(L, {...side,cx:38.6,cz:-1.35,ez:10.1,bx:18.6,bz:8.1});
  turn(L,degrees);
}

const pool=(t,r)=>Math.exp(-((t/r)**2));
function light(u,y,v,r,g,b) {
  if(y < -2) return [0,0];
  if(r>.95&&g>.75&&b<.68) return [.55,.045]; // recessed lantern strips
  const x=Math.abs(u-plan.centre);
  const pane=g>1.35*r&&b>1.26*r&&r<.2;
  if(v < -22) {
    const lobby=pool(x,10)*pool(v+26,4);
    if(pane&&y>.1&&y<8&&v>-27)
      return [.024+.08*r+(.12+.28*r)*lobby,.009+.18*g];
    if(x<7&&y>4.41&&y<8.33&&v>-28.3&&v<-27.7&&r>.58) return [.158,.021];
    const spot=plan.columns.reduce((a,u)=>Math.max(a,pool(x-u,1.34)),0);
    const eaves=pool(v+28.5,2.9)*(spot*.069+.042)*pool(y-9.45,1.7);
    const court=pool(v+29.2,4.8);
    const red=r>g*1.8&&y>.13;
    return [eaves+court*((red ? .085 : .013)*spot+.06*lobby+.008),court*(.013+.023*spot)];
  }
  if(y>10.35)return [0,0];
  if(pane&&y>1&&y<8&&r<.16)return [.065+.43*r,.019+.1*g];
  return v>8&&v<21?[.034*pool(u+12,10),.013]:[.004,.001];
}
export const jinjuLight=(doc,id)=>bakeEntryLight(doc,id+'_panel',light,degrees);
