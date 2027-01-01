// Ulsan Express Bus Terminal, on the north side of Dalsam-ro.
// node scripts/gen-ulsan-details.mjs terminal-ulsan, Blender 4.3.2 on PATH.
// Same OSM grid as the original terminal. Keep the angle in the GLB, and
// rotate the walk planes into world offsets before writing the one row.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {signText} from '../hangul-mesh.mjs';
import {paint,finishTerminal} from './bus-terminal-light.mjs';

export const id='terminal-ulsan', yaw=Math.atan2(.2419,.9703);
const root=resolve(import.meta.dirname,'../../..');
const c=Math.cos(yaw),s=Math.sin(yaw);
const short=x=>+x.toFixed(7);
export const turn=(x,z)=>[short(c*x+s*z),short(c*z-s*x)];
const P=(x,z,y)=>{const [i,j]=turn(x,z);return [i,y,j];};
export const posts=Array.from({length:8},(_,i)=>short(-50.28+3.92*i));
export const entry={left:-4.45,right:4.45,glass:13.12,level:.49};
const H=entry.level, roof=7.5;
export const rise=.145;
const row=(a,b,z,t,y,Y=y)=>[[a,z,y],[a,t,Y],[b,t,Y],[b,z,y]];

// The two steps end at a flush bypass on the east. Behind the west
// return a low apron runs to the covered bays. The outer skirts descend
// into both game terrains. No fixed elevation or changes to the street.
export function aprons(){
  const parts=[];
  const floor=(face,kind='porch')=>{
    const [[x,z,h],[a,b,t],[u,v,k]]=face;
    const den=(a-x)*(v-z)-(b-z)*(u-x);
    const dx=((t-h)*(v-z)-(b-z)*(k-h))/den,dz=((k-h)*(a-x)-(t-h)*(u-x))/den;
    const slope=dx||dz?[short(h-x*dx-z*dz),short(dz*c-dx*s),0,short(dx*c+dz*s),0]:[short(h),0,0];
    const walk={pts:face.map(([x,z])=>turn(x,z)),slope};
    parts.push({face,kind,walk});
  };
  const split=([a,b,c,d])=>{floor([a,b,c]);floor([a,c,d]);};
  // Level sill at the glass, two 145 mm risers and the street return.
  floor(row(-23,20.5,12.96,14.44,H));
  for(const [a,b] of [[-23,10],[14,20.5]]){
    floor(row(a,b,14.44,15.8,H));
    floor(row(a,b,15.8,16.44,H-rise));
    floor(row(a,b,16.44,17.08,H-2*rise));
    floor(row(a,b,17.08,19.84,H-2*rise,-.105));
  }
  floor(row(10,14,14.44,19.84,H,-.105));
  // East shoulder of the forecourt and its tapered return.
  floor([[20.5,6.58,-.144],[20.5,12.96,H],[26.9,12.96,-.144]]);
  floor([[20.5,12.96,H],[20.5,15.8,H],[26.9,15.8,-.144],[26.9,12.96,-.144]]);
  // The wall seals the back of the raised platform. Carry its slope on
  // the mesh and in platformAt, down to the last post by the bus lane.
  const west=-52, last=-28.6, joint=-23, high=H+.205;
  floor([[west,-12.5,high],[west,-3.38,high],[last,-3.38,H],[last,-12.5,H]],'platform');
  floor(row(last,-20.34,-12.5,-3.38,H),'platform');
  floor([[west,-3.38,high],[west,2.22,high-.59],[last,2.22,H-.59],[last,-3.38,H]],'platform');
  floor([[last,-3.38,H],[last,2.22,H-.59],[joint,-3.38,H]],'platform');
  floor([[last,2.22,H-.59],[joint,2.22,H],[joint,-3.38,H]],'platform');
  floor([[last,2.22,H-.59],[last,15.8,H-.59],[joint,15.8,H],[joint,2.22,H]]);
  floor(row(joint,-20.34,-3.38,12.96,H),'platform');
  // Chamfer the step ends. The outer edge is below both local terrains.
  for(const [a,b] of [[joint,last],[20.5,26.9]]){
    const edge=a===joint?H-.59:-.144;
    for(const [z,Z,h,t] of [[15.8,16.44,H-rise,H-rise],[16.44,17.08,H-2*rise,H-2*rise],[17.08,19.84,H-2*rise,-.105]]){
      const quad=[[a,z,h],[a,Z,t],[b,Z,edge],[b,z,edge]];
      if(a<0)quad.reverse();
      if(t!==h)split(quad);else floor(quad);
    }
  }
  return parts;
}

export function layout(site){
  if(site.id!==id||site.ry!==0||site.glb!=='models/heroes/'+id+'.glb')throw Error('Review Ulsan terminal placement');
  const coll=[], viewColl=[];
  function wall(x,X,z,Z,h,low){
    viewColl.push(coll.length);
    const rect=[x,X,z,Z,h,short(yaw)];
    if(low!=null)rect.push(low);
    coll.push(rect);
  }
  // The centre glass is recessed a metre from the two shopfronts.
  wall(-20.62,20.62,-14.26,13.29,roof);
  for(const [a,b] of [[-20.62,entry.left],[entry.right,20.62]])wall(a,b,13.29,14.34,roof);
  wall(entry.left,entry.right,13.29,14.34,roof,3.64);
  wall(-5.94,5.94,14.32,15.54,5.74,3.85);
  wall(-52.18,-20.5,-13.02,-2.08,5.36,4.16);
  wall(-52.15,-20.54,-12.65,-12.31,3.35);
  wall(-52.15,-51.88,-12.35,-3.38,3.35);
  // A continuous bench with a common high back, not an open row of gaps.
  wall(-51.8,-22.28,-12.31,-11.36,1.67);
  for(const u of posts)wall(u-.2,u+.2,-6.45,-6.05,4.95);
  const plat=aprons().map(p=>p.walk);
  return {...site,coll,yOff:0,viewColl,plat,walkSlope:true};
}

export const lightTerminal=doc=>finishTerminal(doc,yaw);
export function terminal(L){
  L.everyDevice=true;
  const {b,d}=L;
  const dir=mkdtempSync(join(tmpdir(),'ulsan-express-'));
  try{
    const src=join(dir,'layout.json'),dst=join(dir,'mesh.json');
    const colors=Object.fromEntries(Object.entries(paint).map(([k,[v]])=>[k,v]));
    writeFileSync(src,JSON.stringify({colors,posts,entry,rise,roof,floors:aprons().map(({face,kind})=>[face,kind])}));
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1','--python-exit-code','1',
      '-P',join(root,'scripts/blender/gen_hero_terminal_ulsan.py'),'--',src,dst],{stdio:'inherit'});
    for(const [near,colour,p,q,r] of JSON.parse(readFileSync(dst,'utf8')))
      (near?d:b).pushTri(0,P(...p),P(...q),P(...r),colour);
  }finally{
    rmSync(dir,{force:true,recursive:true});
  }
  // Only the public terminal name visible over the doors. No retail logos.
  const front=(x,y,d)=>P(x,15.43+d,y);
  signText(d,front,'울산고속버스터미널',.031,4.79,.838,{hex:paint.shadow[0],w:.104,gap:.24,d:.02});
  signText(b,front,'울산고속버스터미널',0,4.82,.838,{hex:paint.letters[0],w:.078,gap:.24,d:.078});
}

// No wholesale reformatting of shared files or writing to another city.
export function registerTerminal(){
  for(const [name,key,make] of [['landmarks-meta','meta',layout],['world-static','heroLandmarks',e=>{
    if(e.lat!==35.53734||e.lon!==129.33936||![14.2,roof].includes(e.h))throw Error('Review terminal footprint');
    return {...e,h:roof};
  }]]){
    const f=join(root,'public/data',name+'.json'),raw=readFileSync(f,'utf8');
    const rows=JSON.parse(raw)[key].filter(e=>e.id===id);
    if(rows.length!==1)throw Error('Expected one Ulsan terminal');
    const old=JSON.stringify(rows[0]),next=JSON.stringify(make(rows[0]));
    if(!raw.includes(old))throw Error('Review '+name+' format');
    if(old!==next)writeFileSync(f,raw.replace(old,next));
  }
}
