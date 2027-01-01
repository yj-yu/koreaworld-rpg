// Tall summer maize breaks the white line of the garden fences.
// The stem and curled leaves have separate profiles from either side.
import {plots} from './north-pujon-plots.js';
import {corn,loam} from './north-pujon-paint.js';
const {sin,cos}=Math;

function stalk(k,x,y,z,a,h,near){
  const c=cos(a),s=sin(a),tilt=.096*sin(a*1.91);
  const at=(r,v,w)=>[x+c*r-s*w+tilt*v,y+h*v,z+s*r+c*w];
  k.face(at(-.035,-.055,0),at(.035,-.055,0),at(.011,.977,0),at(-.01,.977,0),0x92b346);
  k.face(at(0,-.061,-.025),at(0,-.061,.025),at(0,1.022,0),null,0x90a442);
  for(let j=0;j<5;j++){
    const t=.246+j*.135,b=a+j*2.97,d=cos(b),e=sin(b);
    const p=(l,v,r)=>at(d*l-e*r,v+t,e*l+d*r);
    const width=.061+.019*sin(j+a),reach=.41-.019*j;
    const lo=p(.007,0,0),u=p(.225,.159,width),v=p(.287,.15,-width);
    const tip=p(reach+.061,.111+.099*sin(b*3),.017);
    const hue=[0x4a772b,0x567b30,0x85a73b,0x8ca848,0x9fb548][j];
    k.face(lo,u,tip,v,hue);
    if(near&&j<4)k.face(u,tip,p(reach+.109,.023,.01),null,hue);
  }
  if(!near)return;
  for(const d of [-1,1]){
    k.face(at(-.013,.89,0),at(.014,.946,.034*d),at(.026*d,1.01,.109*d),null,0xe2ce79);
  }
  k.face(at(.008,.493,0),at(.118,.584,.021),at(.151,.673,0),at(.052,.595,-.067),0xbbc453);
}

export function* maize(k,g,soil=false){
  for(const {u,v,side:s,id}of plots){
    if(![665,666,668,669,670,673,674].includes(id))continue;
    for(let j=0;j<5;j++){
      const x=u-3.29-s*.514+j*1.638,z=v+7.585;
      const p=(i,w,h)=>[x+i,g(x+i,z+w)+h,z+w];
      const t=id+j*4.133,b=.138*cos(t),h=1.39+.26*sin(t*5),a=(j+id)%2?.87:-.87;
      if(!soil){
        const shade=[0xb9dc78,0x98ba63,0x9dce74,0xc3d782][(j+id)%4];
        k.face(p(-a,b,-.076),p(a,-b,-.076),p(a+.031,-b,h+.17),p(-a+.127,b,h),shade,corn,.49);
      }else{
        const r=i=>.559+.173*cos(1.371*(j+i+id));
        k.face(p(-.819,r(0),.043),p(.819,r(1),.043),p(.819,-.249,.051),p(-.819,-.249,.051),
          0xb59e72,loam,.913);
      }
    }
    if(soil){yield;continue;}
    for(let i=0;i<13;i++){
      const t=i*7.37+id;
      if(sin(t*91)>.881)continue;
      const x=u-s*(i*.601-3.17)+.089*sin(t);
      const z=v+(i%3===2?6.75:7.893)+.096*sin(t*4);
      stalk(k,x,g(x,z),z,t,2.026+.355*cos(t*3.891),Math.abs(u)<37);
    }
    yield;
  }
}
