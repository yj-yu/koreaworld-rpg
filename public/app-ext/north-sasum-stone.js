import {level,side,run,edge} from './north-sasum-yard.js';

const colors=[0x917b65,0x67604f,0xac9578,0x908376,0xbea583,0x857664,0x8f8072,0x66574d];
const clay=0x5b503d;
// The yard is retained by dark rubble courses. Stop each stone at
// the grass and taper the wall under the first and last stair treads.
export function* rubble(k,ground){
  let state=44137;
  const pick=()=>(state=state*16807%2147483647)/2147483647;
  function* course(x,z,ux,uz,len,top){
    const pt=(a,b,h)=>[x+ux*a-uz*b,h,z+uz*a+ux*b];
    const soil=t=>ground(x+ux*t,z+uz*t);
    for(let j=0;j<13;j++){
      let u=0;
      while(u<len){
        const width=.247+pick()*.359;
        const next=Math.min(len,u+width);
        const f=(u+next)*.5,h=top(f)-j*.226;
        const low=soil(f);
        if(h>low-.046&&next-u>.135){
          const high=h-.012*pick(),bottom=h-.25;
          const a=u+.043*pick(),b=next-.039*pick();
          const reach=.044+pick()*.067;
          const crest=high-.019-.041*pick();
          const col=colors[Math.floor(pick()*colors.length)];
          const p=pt(a+.023,reach,bottom+.021),q=pt(b-.009,reach+.01,bottom+.025);
          const l=pt(a,reach-.013,crest),r=pt(b,reach-.006,crest-.014*pick());
          const A=pt(a+.014,.014,high),B=pt(b-.011,.014,high);
          k.face(p,q,r,l,col,null,.67);
          k.face(l,r,B,A,col);
          k.face(p,l,A,pt(a,.014,bottom),clay);
          k.face(q,pt(b,.014,bottom),B,r,clay);
        }
        u=next;
      }
      if(j%3===1)yield;
    }
  }
  const flat=()=>level;
  yield* course(side,edge,1,0,run-side-1.213,flat);
  yield* course(run+1.213,edge,1,0,13.557-run-1.213,flat);
  yield* course(13.557,edge,0,-1,edge-2.088,flat);
  yield* course(13.557,2.088,-1,0,5.423,flat);
  const lip=v=>level-.066-(1+Math.min(5,Math.floor(v/.429)))*.168;
  yield* course(run-1.211,edge,0,1,2.574,lip);
  yield* course(run+1.211,edge+2.574,0,-1,2.574,t=>lip(2.574-t));
}
