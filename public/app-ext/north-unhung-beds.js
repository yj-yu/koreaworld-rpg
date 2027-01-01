// Low open beds. Concrete dividers stop at the gaps between
// sections, leaving a continuous set of paths in both directions.
import {floor} from './north-unhung-palette.js';
import {panel,edge} from './north-unhung-paving.js';
import {soil,rows} from './north-unhung-paper.js';
import {rod} from './north-moorings.js';

export const sections=[[-121,-67],[-62,-11],[11,69],[75,122],[128,177],[183,234],[240,313]];
const lime=0xe3dbca;
export function* beds(k,block){
  k.place(0,0,0,0);
  const plots=[];
  for(const [i,[l,r]]of sections.entries()){
    for(let j=0;j<8;j++){
      const z=-101+11.49*j,w=8.603,b=z+w;
      const full=(j+i*7)%6!==1;
      plots.push({l,r,z,b,full});
      panel(k,l,z,r,b,.194,full?0x97a754:0xbaa27a,soil);
      edge(k,l,z,l,b,.264,.296,lime);
      edge(k,r,z,r,b,.264,.296,lime);
      for(const a of [z,b])edge(k,l,a,r,a,.191,.263,lime);
      // The solid rim and planting bed stop vehicles short of the
      // crop. The grade is shallow along the length of each row.
      block((l+r)*.5,floor(r)-.127,z+w*.5,r-l+.274,w+.178,.829+floor(l)-floor(r));
      yield;
    }
    const x=r+1.285;
    for(let j=0;j<8;j++){
      const v=-96.624+j*11.49,y=floor(x);
      k.box(x,y+.345,v,.101,.563,.111,0x76645b);
      k.box(x,y+.615,v,.276,.086,.076,0x497568);
      rod(k,[x,y+.423,v],[r-.702,floor(r)+.344,v],.027,0x39463f);
    }
    k.box(x,floor(x)+.215,-55.847,.096,.089,88.127,0x293b37);
    yield;
  }
  return plots;
}

export function* strips(k,plots){
  k.place(0,0,0,0);
  for(const [i,{l,r,z,b,full}]of plots.entries()){
    if(!full)continue;
    const n=Math.round((r-l)/13);
    for(let j=0;j<n;j++){
      const a=l+.391+j*(r-l-.782)/n,u=l+.39+(j+1)*(r-l-.782)/n;
      panel(k,a,z+.289,u,b-.289,.239,[0xdaef8b,0xc2dc77,0xa5cc72,0xc4e4ab][i%4],rows);
    }
    if(i%5===0)yield;
  }
}
