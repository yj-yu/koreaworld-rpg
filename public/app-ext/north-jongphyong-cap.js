import {source} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';
import {straw} from './north-jongphyong-straw.js';
const {sin}=Math;
const ash=0x9b896c,shade=0x68533c,bleached=0xe6cf9b;
function at(x,z){
  return 1.576-.242*Math.abs(z)+.038*sin(5.08*x+z)+.021*sin(14*x+.331);
}

export function* cover(q){
  const rand=source(262461);
  for(const t of [-1,1]){
    for(let j=0;j<=8;j++){
      const x=-1.312+.328*j;
      rod(q,[x,1.497,0],[x,1.221,t*1.179],.037,shade);
    }
    for(let j=0;j<14;j++){
      const x=-1.412+j*.203,u=x+.206;
      const p=(x,z)=>[x,at(x,z),z];
      const a=p(x,t*1.186),b=p(u,t*1.186),c=p(u,0),d=p(x,0);
      const base=v=>[v[0],v[1]-.101,v[2]];
      q.face(a,b,c,d,0xdac8a7,straw);
      q.face(base(a),base(d),base(c),base(b),ash,straw);
      q.face(base(a),base(b),b,a,bleached,straw);
      if(!j)q.face(base(a),base(d),d,a,shade,straw);
      if(j===13)q.face(base(b),base(c),c,b,ash,straw);
    }
    yield;
    for(let j=0;j<123;j++){
      const x=2.832*rand()-1.407,d=.195*rand(),v=t*1.184;
      const h=at(x,v);
      const a=[x,h-.009,v],b=[x+.112*rand()-.04,h-d-.078,v+t*rand()*.146];
      q.face(a,b,[x+.032+.024*rand(),h-.04,v],null,j%3?ash:bleached);
      if(j%24===23)yield;
    }
    for(let j=0;j<6;j++){
      const x=-1.34+j*.536;
      rod(q,[x,at(x,0)+.044,0],[x,at(x,t*1.192)+.043,t*1.192],.018,shade);
    }
    rod(q,[-1.438,1.411,t*.886],[1.425,1.411,t*.886],.026,ash);
    yield;
  }
  rod(q,[-1.428,1.633,0],[1.462,1.642,0],.04,ash);
}
