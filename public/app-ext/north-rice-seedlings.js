import {rod} from './north-moorings.js';
import {series} from './north-rice-ink.js';

export function* seedlings(k,s){
  const rand=series(s+804),size=s>0?14:5;
  for(let i=0;i<size;i++){
    const x=(rand()-.5)*.061,z=(rand()-.5)*.055;
    const u=x+(rand()-.5)*.066,v=z+(rand()-.5)*.098;
    const c=[0x749c2e,0x5e8635,0x9cc348][i%3];
    const a=[x,-.047,z],b=[x,.064,z],d=[u,.131+.084*rand(),v];
    rod(k,[x,-.064,z],a,.005,0x553724);
    rod(k,a,b,.004,0x779441);
    rod(k,b,d,.005,c);
    k.face([d[0]-.009,d[1]-.017,d[2]],[d[0]+.006,d[1]-.014,d[2]],
      [u+(rand()-.43)*.116,d[1]+rand()*.059,v*1.53],null,c);
    if(i%6===5)yield;
  }
  if(s>0)k.barrel(0,0,[[.051,.044,0xcba75a],[.067,.044]],7);
}
