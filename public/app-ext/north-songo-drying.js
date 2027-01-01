import {yard,rice} from './north-songo-cloth.js';
import {rod} from './north-moorings.js';
import {source} from './north-kimchaek-kit.js';

const {cos,min}=Math;
const fabric=0x657e79,wood=0x886039;
// Long, shallow furrows let air reach the wet grain. Stop short of the
// edges so a rolled hem shows on either side.
function* drying(k,ground,x,z,w,d,r,i){
  let prev;
  const rows=14,n=24;
  for(let j=0;j<=rows;j++){
    const v=z+d*j/rows,delta=cos(j*.39+i)*.16;
    const row=[];
    for(let a=0;a<=n;a++){
      const side=a===0||a===n,edge=side||j===0||j===rows;
      const s=x+w*a/n+delta+(r()-.5)*.035;
      const depth=.057+(a%2?.043:.012)+.008*r();
      row.push([s,ground(s,v)+(edge?.041:depth),v]);
    }
    if(prev)for(let a=0;a<n;a++){
      const hem=!a||a===n-1||j===1||j===rows;
      const color=hem?fabric:(a%2?0xffdeb0:0xfff7ce);
      k.face(row[a],row[a+1],prev[a+1],prev[a],color,hem?null:rice);
    }
    if(j%2===0)yield;
    prev=row;
  }
  for(const v of [z+.097,z+d-.144]){
    for(let j=0;j<3;j++){
      const u=x+.195+w*.454*j;
      k.box(u,ground(u,v)+.089,v,.221,.096,.124,0x9f8c74,yard);
    }
  }
}
export function* beds(k,ground){
  const r=source(6715);
  for(let i=0;i<4;i++)yield* drying(k,ground,5.181+5.684*i,-8.531+(i%2)*1.013,4.193,12.625-i*.177,r,i);
  const x=3.62,z=-6.512;
  const h=ground(x,z)+.084;
  const end=ground(x-.7,z+1.647)+.046;
  rod(k,[x,h,z],[x-.7,end,z+1.647],.031,wood);
  const low=min(ground(x-.357,z-.117),ground(x+.367,z+.113));
  k.box(x,low+.062,z,.79,.101,.063,wood);
  for(let j=-4;j<=4;j++)k.box(x+.087*j,low+.043,z-.062,.027,.067,.156,0x745434);
}
