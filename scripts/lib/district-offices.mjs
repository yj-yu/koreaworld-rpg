// Parts shared by district offices, courts and the like: stone, a glass hall, roofs and flat topped boxes.
import { hash } from './namsan-hotels.mjs';
import { mix, pair } from './severance-towers.mjs';

const {floor,min}=Math;
export const each=(strip,q,fn)=>q.forEach((p,i)=>fn(strip(p,q[(i+1)%q.length]),i));
export const granite=tone=>(i,j)=>tone.map(c=>c*(i%20===0||j%16===0?.88:.97+.05*hash(floor(i/20),floor(j/16)+3)));

export function parts(k,tone) {
  const {cell,uv,strip,roof,tiled}=k, stone=granite(tone);
  cell('stone',0,0,124,52,(u,v,i,j)=>pair(stone(i,j),[4,4,4]));
  cell('roof',0,56,80,48,(u,v,i,j)=>pair(mix([158,160,156],[182,182,176],hash(i>>2,j>>2)),[4,4,4]));
  // Glass hall: panes of 2 by 2.2 m, 12 m wide.
  cell('hall',0,108,124,72,(u,v,i,j)=>{
    const bar=i%20<1||j%24<1, bay=floor(i/20); let day=mix([92,120,140],[54,74,92],v); if(hash(bay,floor(j/24)+2)>.75)day=mix(day,[142,170,186],.35);
    return pair(bar?[178,188,192]:day,bar?[8,9,10]:hash(bay+4,floor(j/24))>.55?mix([150,142,116],[92,84,64],v):[8,12,17]);
  });
  const tops=uv('roof').slice(0,3);
  const low=(q,y,Y,name,w,h,cap=.6)=>{
    each(strip,q,s=>{for(let b=y;b<Y-cap-.05;b+=h)tiled(s,0,s.length,b,min(Y-cap,b+h),0,name,w,h);tiled(s,0,s.length,Y-cap,Y,.12,'stone',12,5);s.cap(0,s.length,Y-cap,.12,0,uv('soffit'));s.cap(0,s.length,Y,-.35,.12,uv('trim'));});
    roof(q,Y-.5,tops); each(strip,[...q].reverse(),s=>s.surface(0,s.length,Y-.5,Y,.35,uv('grey')));
  };
  return {stone,tops,low};
}
