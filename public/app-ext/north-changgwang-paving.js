// Follow the same terrain as the existing footway. Finish on its
// raised edge, with no grade changes under the carriageway.
import {walk,granite} from './north-changgwang-art.js';

const {min,max,floor,abs}=Math;
const first=-140,last=144;
const rows=[-16,-14.5,-12,-9.5,-7,-4.5,-2,.5,3,5.5,7.29,7.54,9.594,9.837,10.63];
function height(read,u,v){
  const foot=min(1,max(0,min(u-first,last-u)*.485));
  const edge=min(1,(v+16)*.571);
  const rise=.061+.091*min(1,max(0,(v+3)*.31));
  const y=.035+(rise-.035)*foot*edge;
  const join=min(1,max(0,(v-7)*.358));
  return read(u,v)+y*(1-join)+join*.28;
}
export function* promenade(k,read){
  const lines=[];
  for(let u=first;u<=last;u+=2){
    const row=rows.map(v=>[u,height(read,u,v),v]);
    if(lines.length){
      const p=lines[lines.length-1];
      for(let i=1;i<row.length;i++){
        const band=i===11||i===13;
        const c=band?0xac8174:i===12?0xb49a88:i===14?0xc9bdb1:
          (abs(u/2)+i)%7===2?0xbfada0:0xc7b9ad;
        k.face(p[i-1],p[i],row[i],row[i-1],c,band?granite:walk);
      }
      if(u===last)for(let i=1;i<row.length;i++)side(k,row[i-1],row[i]);
      if(lines.length===1)for(let i=1;i<p.length;i++)side(k,p[i],p[i-1]);
      side(k,p[0],row[0]);side(k,row.at(-1),p.at(-1));
    }
    lines.push(row);
    if(lines.length%12===0)yield;
  }
  return (u,v)=>{
    if(u<first||u>last||v<rows[0]||v>rows.at(-1))return;
    const i=min(lines.length-2,floor((u-first)*.5));
    let j=0;
    while(rows[j+1]<v)j++;
    const p=lines[i],q=lines[i+1];
    const a=(u-p[j][0])*.5,b=(v-rows[j])/(rows[j+1]-rows[j]);
    const lo=p[j][1],hi=q[j+1][1];
    return a>b?lo*(1-a)+hi*b+q[j][1]*(a-b):lo*(1-b)+hi*a+p[j+1][1]*(b-a);
  };
}

function side(k,a,b){
  const low=([x,y,z])=>[x,y-.321,z];
  k.face(a,b,low(b),low(a),0x8d7f73);
}
