// Daejeon Complex Terminal. Run daejeon-oldtown.mjs terminal-daejeon with
// Blender 4.3.2 on PATH. Coordinates are in the original rotated site grid.
// Only floor vertices and gradients are converted to world offsets here.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {registerFiles} from '../../watermark-assets.mjs';
import {paint,finish} from './terminal-daejeon-light.mjs';

const root=resolve(import.meta.dirname,'../../..');
export const id='terminal-daejeon', yaw=.4076;
const c=Math.cos(yaw),s=Math.sin(yaw);
const turn=(x,z)=>[c*x+s*z,c*z-s*x];
const short=x=>+x.toFixed(6);
const frames={
  west:[0,94,0,1], east:[0,25.5,0,1],
  depart:[-11.4,0,1,0], arrive:[20.52,0,-1,0],
};
export const gates=[
  ['west',-71.6,-1.24],['west',-54,-.79],['west',-36.4,.08],
  ['east',29.4,1.38],['east',51.2,1.85],
  ['depart',-9.7,-.04],['arrive',9.7,1.23],
].map(([wall,t,h])=>({wall,t,h,width:t===51.2?4.8:6,...frame(wall,t,.28)}));
export const posts=[-76,-67.2,-58.4,-49.6,-40.8,-32];
function frame(wall,t,d){
  const [x,z,n,m]=frames[wall];
  return {x:x+m*t+n*d,z:z-n*t+m*d,n,m};
}

// The western door thresholds fall towards the west while the short
// eastern walks end before the road. No earthwork or fixed world height.
// Each strip has a level return, then a ramp merging below both terrains.
export function aprons(){
  const rows=[];
  function strip(wall,landing,end,drop,stops){
    const pt=(t,d,h)=>{const {x,z}=frame(wall,t,d);return [x,z,h];};
    for(let i=1;i<stops.length;i++){
      const [a,y]=stops[i-1],[b,Y]=stops[i];
      for(const [d,D,fall] of [[-.48,landing,0],[landing,end,drop]]){
        const face=[pt(a,d,y),pt(a,D,y-fall),pt(b,D,Y-fall),pt(b,d,Y)];
        // Clip the eastern kerb at the junction. Retain the exact plane
        // across that cut so a jogger can cross it without a curb step.
        if(wall==='east'&&a===39.65&&d>0){
          face[1]=pt(a,1.78,y-fall*(1.78-d)/(D-d));
          face.splice(2,0,pt(46.9,D,y-fall+(Y-y)*(46.9-a)/(b-a)));
        }
        const [x,z]=turn(...face[0]),{n,m}=frame(wall,0,0);
        const along=(Y-y)/(b-a),out=-fall/(D-d);
        const [gx,gz]=turn(along*m+out*n,out*m-along*n);
        const pts=face.map(p=>turn(...p).map(short));
        // Ground-only NPCs also need the horizontal end of each walk.
        const walk={pts,slope:gx||gz?[y,gz,-z,gx,-x].map(short):[y,0,0]};
        rows.push({face,walk});
      }
    }
  }
  strip('west',1.91,20,.94,[[-84.6,-2.62],[-75,-1.24],[-68.2,-1.24],
    [-57.4,-.79],[-50.6,-.79],[-39.8,.08],[-33,.08],[-26,-.6]]);
  strip('east',1,5.32,.5,[[21, .72],[26,1.38],[32.8,1.38],[37.2,.95]]);
  strip('east',.91,5.26,.65,[[39.65,.98],[48.7,1.85],[53.7,1.85],[59,1.46]]);
  strip('depart',1.61,10,.79,[[-23,-.55],[-13.1,-.04],[-6.3,-.04],[2,-.86]]);
  strip('arrive',1.61,13.8,1.1,[[-4,.14],[6.3,1.23],[13.1,1.23],[24,.19]]);
  return rows;
}

export function walls({M,N,E,EW,G,rotunda}){
  const poly=(pts,h,low)=>({pts,h,...(low!=null&&{low})});
  const cap=(x,X,z,Z,low,h)=>poly([[x,z],[x,Z],[X,Z],[X,z]],h,low);
  const coll=[poly(M,24),poly(N,26),poly(E,21),poly(EW,17.5),poly(G,28.5),[-25.4,-12,102,111,6],
    poly(rotunda,24),poly([[27,-97],[27,-106],[36,-112],[42,-97]],22.5),
    [-84.8,-26,87.54,94.18,4.6],cap(-84.8,-26,88,97,4.6,24.6),
    cap(-78,-30,93.8,102.5,3.93,4.94),
    cap(-12.1,21.1,-6.2,2.4,6.62,12.05),[-9.6,-8.4,-3,-1,6.7],[16.4,17.6,-3,-1,6.7],
    cap(21,56.5,24.8,28.95,5.81,6.44),
    cap(-11.5,-7.5,-22,78,4.27,4.88),cap(17.12,21.9,-18,24,5.46,6.03),
    cap(-120.1,-115.6,-21,77,2.38,3.14),cap(56.6,61,-78,6,8.54,9.23),
    // Thin fascia returns project past the sloping plan of the halls.
    // Keep bus windows and the short east wing outside the player.
    [-116.45,-115.6,-21,77,24],[56.5,57.41,-78,6,21],
    [-115.73,-90.42,106.62,107.16,24],[20.6,56.5,24.9,25.66,6.32],
    [56.5,91.81,25.34,25.97,6.32],cap(20.55,91.83,25.1,26.12,6.3,17.74),
    [-11.52,-11.21,77.86,102,28.5],[-25.4,-12,110.94,111.21,6]];
  for(const x of posts)coll.push([x-.28,x+.28,101.32,101.88,4]);
  for(const {x,z,n,m,h,width} of gates){
    const a=m*(width/2+.13),b=n*(width/2+.13);
    coll.push(poly([[x-a+n*.23,z+b+m*.23],[x+a+n*.23,z-b+m*.23],
      [x+a-n*.88,z-b-m*.88],[x-a-n*.88,z+b-m*.88]],h+3.9));
  }
  return {coll,viewColl:coll.map((_,i)=>i),walkSlope:true,plat:aprons().map(r=>r.walk)};
}

export function terminal(b,d){
  const dir=mkdtempSync(join(tmpdir(),'terminal-daejeon-'));
  try {
    const src=join(dir,'plan.json'),dst=join(dir,'triangles.json');
    const colors=Object.fromEntries(Object.entries(paint).map(([k,[v]])=>[k,v]));
    writeFileSync(src,JSON.stringify({colors,gates,posts,faces:aprons().map(t=>t.face)}));
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1',
      '--python-exit-code','1','-P',join(root,'scripts/blender/gen_hero_terminal_daejeon.py'),
      '--',src,dst],{stdio:'inherit'});
    const point=([x,z,h])=>[x,h,z];
    for(const [near,colour,p,q,r] of JSON.parse(readFileSync(dst,'utf8')))
      (near?d:b).pushTri(0,point(p),point(q),point(r),colour);
  } finally {
    rmSync(dir,{force:true,recursive:true});
  }
  return {d,finish:doc=>finish(doc,gates)};
}

// Keep the existing hero, roof height, exclusion outline, DEM datum and
// clear radius. Change only this row when baking the terminal in isolation.
export function register(entry){
  if(entry.meta.id!==id||entry.hero.id!==id||!entry.hero.excludeYards)throw Error('Terminal placement');
  if(!entry.meta.walkSlope)throw Error('Keep the concourse walkable for pedestrians');
  const meta=entry.meta;
  const path=join(root,'public/data/landmarks-meta.json'),raw=readFileSync(path,'utf8');
  const matches=JSON.parse(raw).meta.filter(a=>a.id===id);
  if(matches.length!==1)throw Error('Terminal metadata row count');
  const before=JSON.stringify(matches[0]),i=raw.indexOf(before);
  if(i<0||raw.indexOf(before,i+1)!==-1)throw Error('Terminal metadata row formatting');
  const out=raw.slice(0,i)+JSON.stringify(meta)+raw.slice(i+before.length);
  if(out!==raw)writeFileSync(path,out);
  registerFiles(['public/'+meta.glb]);
}
