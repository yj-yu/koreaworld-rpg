import homes from './north-homes.js';
import {mason} from './north-rajin-masonry.js';
import {buildings,match} from './north-chilbo-mapped.js';

export default Object.assign(draw,homes);

function draw(...args){
  const i=match(args[0]);
  if(i<0)return homes(...args);
  const [,,,,x,z,w,d,y]=buildings[i];
  const m=mason({x:241650,z:-384650,y,angle:-69.25},args);
  const wall=i?2.74:3.84,rise=i?1.14:3.12,h=wall+rise;
  m.block(x,-2.36,z,w*2+.06,2.376,d*2+.07,0x907970);
  m.block(x,0,z,2*w,wall,2*d,i%3?0xe1d1ba:0xede3ce);
  m.block(x,wall-.46,z,2*w+.1,.391,2*d+.11,i?0x805341:0x58726a);
  m.block(x,wall-.134,z,2*w+1.496,.182,2*d+1.498,0x533e31);
  const sheet=i?[0x625a52,0x71594e,0x686359][i%3]:0x568482;
  for(const s of [-1,1]){
    const a=w+.804,b=d+.812;
    const corner=(k,l)=>[x+k*a,wall,z+l*b];
    const tip=(k,l)=>[x+k*(i?.147:a-b+1.6),h,z+l*(i?b-a+.84:.141)];
    m.face([corner(-s,s),corner(s,s),tip(s,s),tip(-s,s)],sheet);
    m.face([corner(s,s),corner(s,-s),tip(s,-s),tip(s,s)],sheet);
    for(let j=i?0:-4;j<=(i?0:4);j++){
      const door=j===0&&s>0,u=x+2.96*j,v=z+s*(d+.049);
      const size=door?(i?1.23:3.16):1.876,l=door?.03:.832;
      m.block(u,l-.03,v-s*.023,size+.185,2.348-l,.107,0x8a6642);
      m.pane(u,l,v+s*.076,size,2.21-l,0x4a5154,s,0);
      if(!i)m.block(u,l,v+s*.116,.097,2.25-l,.064,0xb48958);
    }
    const n=i?(d>7?5:3):7;
    for(let j=0;j<n;j++){
      const u=x+s*(w+.071),v=z+(j-(n-1)*.5)*2.34;
      m.block(u,.709,v,.12,1.566,1.572,0xa07850);
      m.pane(u+s*.091,.834,v,1.368,1.325,0x505859,0,-s);
    }
  }
  m.block(x,h-.036,z,i?.36:2*(w-d+1.778),.222,i?2*(d-w+1):.365,i?0x453938:0x365657);
  m.hit(x,z,2*w+.154,2*d+.15,h+.19);
  return true;
}
